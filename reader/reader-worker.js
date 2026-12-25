// The reader that runs inside the page. Module worker, normally started through reader.js, which also starts it again if the graphics card is lost.
// It downloads the model once, when it is asked to, and reads the words on the visitor's graphics card. The words are never sent anywhere: the library that runs the model is
// given a network function that always fails, and this file only asks for the files of manifest.js.
//
// in : { type: 'check' }                                    -> { type: 'check', ok, code?, message?, gpu?, kept: { bytes, total, complete, inMemory } }   inMemory: the browser did not keep every file, and they are here only while the page is open
//      { type: 'load', files }                              -> { type: 'progress', loaded, total } … { type: 'preparing' } … { type: 'ready', seconds, stays } or { type: 'error', code, message }
//      { type: 'pause' }                                    -> { type: 'paused' }: the download stops, what arrived is kept, 'load' goes on
//      { type: 'read', id, words, table, copy = true }      -> { type: 'line', id, text, tokens, seconds } … then { type: 'draft', id, draft, conflicts, rejected, origin, lines, tokens, seconds }
//      { type: 'stop' }                                     -> the reading in course ends with what it has
//      { type: 'free' }                                     -> { type: 'freed' }: the memory; the files stay on the computer
//      { type: 'forget' }                                   -> { type: 'forgotten' }: the files too
//      { id, messages, … } (what ai/src/providers.ts sends) -> { type: 'writing', tokens, seconds } … then { id, text }   text: the Draft as JSON, with the narrow quotes, so that ai/src/verify.ts checks it again
//      { id, stop: true }                                    -> the same as stop
// codes (sentences in texts.js): no-webgpu, no-adapter, no-f16, small-gpu, small-device, download, memory, lost, failed. reader.js starts again by itself, once, after any reading or any loading that fails
import { bring, forget, hold, kept } from './files.js';
import { FILES_AT } from './where.js';
import { WHY } from './texts.js';
import { messages, userText } from './prompt.js';
import { toDraft } from './draft.js';
import { copyRule } from './copy.js';

let T = null, tok = null, model = null, stopper = null, busy = Promise.resolve();
const say = (type, o = {}) => postMessage({ type, ...o });   // o may not carry a field called type
const NEED = 128 * 1024 * 1024;                                       // largest single piece the graphics card must accept

async function check() {
  const no = (code, gpu) => ({ ok: false, code, message: WHY[code], ...(gpu ? { gpu } : {}) });
  if (navigator.userAgentData?.mobile || /iPhone|iPad|Android/.test(navigator.userAgent) || navigator.deviceMemory < 4) return no('small-device');
  if (!navigator.gpu) return no('no-webgpu');
  const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null); if (!a) return no('no-adapter');
  const gpu = { vendor: a.info?.vendor || '', architecture: a.info?.architecture || '', software: !!a.info?.isFallbackAdapter };
  if (gpu.software) return no('no-adapter', gpu); if (!a.features.has('shader-f16')) return no('no-f16', gpu);
  if (a.limits.maxStorageBufferBindingSize < NEED || a.limits.maxBufferSize < NEED) return no('small-gpu', gpu);
  return { ok: true, gpu };
}
const codeOf = e => /device.{0,20}lost|lost.{0,20}device|MapAsync|GPUDevice|instance dropped|external Instance|OrtRun/i.test(String(e?.message || e)) ? 'lost' : /memory|allocat|createBuffer/i.test(String(e?.message || e)) ? 'memory' : /fetch|network|404|load.*file|locate/i.test(String(e?.message || e)) ? 'download' : 'failed';

let download = null;
async function load({ files = FILES_AT }) {
  const mine = download = new AbortController(), c = await check(); if (!c.ok || model) download = null; if (!c.ok) return say('error', c); if (model) return say('ready', { seconds: 0, stays: !(await kept()).inMemory, gpu: c.gpu });   // a pause can come before the check ends
  const t0 = performance.now(); let last = 0;
  try {
    const box = await bring(files, { signal: mine.signal, told: p => { const now = performance.now(); if (now - last > 100 || p.loaded === p.total) { last = now; say('progress', p); } }, refused: (name, blob) => say('held', { name, blob }) }); download = null; say('preparing');
    T ??= await import('./lib/transformers.min.js'); const E = T.env;
    E.allowLocalModels = true; E.allowRemoteModels = false; E.localModelPath = '/'; E.useBrowserCache = false; E.useWasmCache = false; E.useCustomCache = true; E.fetch = async () => new Response(null, { status: 404 });
    E.customCache = { put: async () => {}, match: async u => { const n = /\/?reader-model\/(.+)$/.exec(String(u?.url ?? u))?.[1]; return n ? await box.find(n) : undefined; } };
    E.backends.onnx.wasm.wasmPaths = new URL('./lib/', import.meta.url).href; E.backends.onnx.wasm.wasmBinary ??= await (await box.find('ort.wasm')).arrayBuffer();
    tok = await T.AutoTokenizer.from_pretrained('reader-model'); model = await T.AutoModelForCausalLM.from_pretrained('reader-model', { device: 'webgpu', dtype: 'q4f16' });
    await model.generate({ ...tok('ok'), max_new_tokens: 1 });        // prepares the graphics card now, not during the first reading
    say('ready', { seconds: (performance.now() - t0) / 1000, stays: box.stays, gpu: c.gpu });
  } catch (e) { const paused = e?.name === 'AbortError'; download = null; await free(); if (paused) say('paused'); else say('error', { code: e?.code === 'download' ? 'download' : codeOf(e), message: String(e?.message || e).slice(0, 400) }); }
}

async function write(src, copy, heard = () => {}) {
  let text = '', n = 0; const inputs = tok.apply_chat_template(messages(src), { add_generation_prompt: true, return_dict: true, enable_thinking: false });
  stopper = new T.InterruptableStoppingCriteria(); const rule = copy ? copyRule(T, tok, userText(src)) : null;
  const streamer = new T.TextStreamer(tok, { skip_prompt: true, skip_special_tokens: true, callback_function: s => { text += s; heard(text, n); }, token_callback_function: () => { n++; } });
  await model.generate({ ...inputs, max_new_tokens: 900, do_sample: false, streamer, stopping_criteria: stopper, ...(rule ? { logits_processor: rule } : {}) });
  return { text, tokens: n, steered: rule?.copier.changed ?? 0 };
}
async function read({ id, words = '', table = '', copy = true }) {
  if (!model) return say('error', { id, code: 'failed', message: 'The model is not loaded.' });
  const src = { words, table }, t0 = performance.now();
  try { const r = await write(src, copy, (text, tokens) => say('line', { id, text, tokens, seconds: (performance.now() - t0) / 1000 })); say('draft', { id, ...toDraft(r.text, src), steered: r.steered, lines: r.text, tokens: r.tokens, seconds: (performance.now() - t0) / 1000 }); }
  catch (e) { say('error', { id, code: codeOf(e), message: String(e?.message || e).slice(0, 400) }); }
}
// The door of ai/src: it sends its own instructions and the owner's words between marks. This model has its own instructions, so only the words are taken.
const unbox = (t, name) => [...t.matchAll(new RegExp(`<${name}[^>]*>\\n?([\\s\\S]*?)\\n?</${name}>`, 'g'))].map(m => m[1]).join('\n');
const untable = t => {                                                 // «row 2: Item = "Wages" | Amount = "21,750"» back to a table with its header
  const rows = t.split('\n').map(l => [...l.replace(/^row \d+: /, '').matchAll(/(?:^| \| )(.*?) = "(.*?)"(?= \| |$)/g)].map(m => [m[1], m[2]])).filter(r => r.length), heads = [...new Set(rows.flatMap(r => r.map(c => c[0])))];
  const cell = c => /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; return rows.length ? [heads, ...rows.map(r => heads.map(h => r.find(c => c[0] === h)?.[1] ?? ''))].map(r => r.map(cell).join(',')).join('\n') : '';
};
async function answer({ id, messages: m }) {
  const user = m.filter(x => x.role === 'user'); if (user.length > 1) return postMessage({ id, text: '{}' });               // no second look: it would read the same
  if (!model) return postMessage({ id, error: 'The model is not loaded.' });
  const words = unbox(user[0].content, 'owner_text') || user[0].content, table = untable(unbox(user[0].content, 'owner_table'));
  const t0 = performance.now();
  try { const { text } = await write({ words, table }, true, (_, tokens) => say('writing', { tokens, seconds: (performance.now() - t0) / 1000 })); const r = toDraft(text, { words, table }, { wide: false });
    for (const x of r.draft.suppliers) if ('only_source' in x) { const q = r.origin[`suppliers/${x.name}/only_source`]; if (q) x.only_source = { is: x.only_source, quote: q.exact }; else delete x.only_source; }
    const list = { customer: 'customers', supplier: 'suppliers', loan: 'loans', channel: 'channels' };                       // named without their figure: ai/ turns them into a question
    for (const { kind, lacks, name, ...rest } of r.mentioned) if (name && name !== '-') r.draft[list[kind]]?.push({ name, ...rest });
    postMessage({ id, text: JSON.stringify({ ...r.draft, conflicts: r.conflicts.map(c => ({ field: c.field, quotes: c.options.map(o => o.quote) })) }), lines: text }); }
  catch (e) { postMessage({ id, error: String(e?.message || e).slice(0, 300), code: codeOf(e) }); }
}
async function free() { try { await model?.dispose(); } catch { /* already gone */ } model = tok = null; }

onmessage = ({ data }) => {
  if (data.type === 'held') return hold(data.held);
  if (data.type === 'stop' || data.stop) return stopper?.interrupt(); if (data.type === 'pause') return download?.abort();
  busy = busy.then(async () => { if (data.type === 'check') say('check', { ...await check(), kept: await kept() }); else if (data.type === 'load') await load(data); else if (data.type === 'read') await read(data); else if (!data.type && Array.isArray(data.messages)) await answer(data); else if (data.type === 'free') { await free(); say('freed'); } else if (data.type === 'forget') { await free(); await forget(); say('forgotten'); } });
};
