// The reader that runs inside the page. Module worker, normally started through reader.js, which also starts it again if the graphics card is lost.
// It downloads the model once (the browser keeps it), reads the words on the visitor's graphics card and never sends them anywhere:
// after loading, this file makes no request at all.
//
// in : { type: 'check' }                                    -> { type: 'check', ok, code?, message?, gpu? }
//      { type: 'load', model, lib }                         -> { type: 'progress', loaded, total } … then { type: 'ready', seconds } or { type: 'error', code, message }
//      { type: 'read', id, words, table, copy = true }      -> { type: 'line', id, text, tokens } … then { type: 'draft', id, draft, conflicts, rejected, origin, lines, tokens, seconds }
//      { type: 'stop' }                                     -> the reading in course ends with what it has
//      { type: 'free' }                                     -> { type: 'freed' }
//      { id, messages, … } (what ai/src/providers.ts sends) -> { id, text }   text: the Draft as JSON, with the narrow quotes, so that ai/src/verify.ts checks it again
//      { id, stop: true }                                    -> the same as stop
// codes: no-webgpu, no-adapter, no-f16, small-gpu, download, memory, lost, failed. reader.js starts again by itself, once, after any reading that fails
import { messages, userText } from './prompt.js';
import { toDraft } from './draft.js';
import { copyRule } from './copy.js';

let T = null, tok = null, model = null, stopper = null, busy = Promise.resolve();
const say = (type, o = {}) => postMessage({ type, ...o });
const NEED = 128 * 1024 * 1024;                                       // largest single piece the graphics card must accept

async function check() {
  if (!('gpu' in navigator)) return { ok: false, code: 'no-webgpu', message: 'This browser cannot use the graphics card (WebGPU). Chrome, Edge or a recent Safari can.' };
  const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!a) return { ok: false, code: 'no-adapter', message: 'The browser has WebGPU but found no graphics card it can use.' };
  const gpu = { vendor: a.info?.vendor || '', architecture: a.info?.architecture || '', software: !!a.info?.isFallbackAdapter };
  if (!a.features.has('shader-f16')) return { ok: false, code: 'no-f16', message: 'This graphics card does not do half precision, which the model needs.', gpu };
  if (a.limits.maxStorageBufferBindingSize < NEED || a.limits.maxBufferSize < NEED) return { ok: false, code: 'small-gpu', message: 'This graphics card is too small for the model.', gpu };
  return { ok: true, gpu };
}
const codeOf = e => /device.{0,20}lost|lost.{0,20}device|MapAsync|GPUDevice|instance dropped|external Instance|OrtRun/i.test(String(e?.message || e)) ? 'lost' : /memory|allocat|createBuffer/i.test(String(e?.message || e)) ? 'memory' : /fetch|network|404|load.*file|locate/i.test(String(e?.message || e)) ? 'download' : 'failed';

async function load({ model: url, lib }) {
  const c = await check(); if (!c.ok) return say('error', c);
  const t0 = performance.now();
  try {
    T ??= await import(new URL('transformers.min.js', lib).href);
    const full = new URL(url.endsWith('/') ? url : url + '/', self.location.href), id = full.pathname.replace(/\/$/, '').split('/').pop();
    const here = full.origin === self.location.origin, folder = full.pathname.replace(/[^/]+\/$/, '');
    T.env.allowLocalModels = here; T.env.allowRemoteModels = !here; if (here) T.env.localModelPath = folder; else { T.env.remoteHost = full.origin; T.env.remotePathTemplate = folder.slice(1) + '{model}/'; }
    T.env.backends.onnx.wasm.wasmPaths = lib;
    const seen = {}; const progress_callback = p => { if (p.status === 'progress' && p.file) { seen[p.file] = [p.loaded || 0, p.total || 0]; const v = Object.values(seen); say('progress', { loaded: v.reduce((a, x) => a + x[0], 0), total: v.reduce((a, x) => a + x[1], 0) }); } };
    tok = await T.AutoTokenizer.from_pretrained(id, { progress_callback });
    model = await T.AutoModelForCausalLM.from_pretrained(id, { device: 'webgpu', dtype: 'q4f16', progress_callback });
    await model.generate({ ...tok('ok'), max_new_tokens: 1 });        // prepares the graphics card now, not during the first reading
    say('ready', { seconds: (performance.now() - t0) / 1000, gpu: c.gpu });
  } catch (e) { await free(); say('error', { code: codeOf(e), message: String(e?.message || e).slice(0, 400) }); }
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
  try { const r = await write(src, copy, (text, tokens) => say('line', { id, text, tokens })); say('draft', { id, ...toDraft(r.text, src), steered: r.steered, lines: r.text, tokens: r.tokens, seconds: (performance.now() - t0) / 1000 }); }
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
  try { const { text } = await write({ words, table }, true); const r = toDraft(text, { words, table }, { wide: false });
    for (const x of r.draft.suppliers) if ('only_source' in x) { const q = r.origin[`suppliers/${x.name}/only_source`]; if (q) x.only_source = { is: x.only_source, quote: q.exact }; else delete x.only_source; }
    postMessage({ id, text: JSON.stringify({ ...r.draft, conflicts: r.conflicts.map(c => ({ field: c.field, quotes: c.options.map(o => o.quote) })) }), lines: text }); }
  catch (e) { postMessage({ id, error: String(e?.message || e).slice(0, 300), code: codeOf(e) }); }
}
async function free() { try { await model?.dispose(); } catch { /* already gone */ } model = tok = null; }

onmessage = ({ data }) => {
  if (data.type === 'stop' || data.stop) return stopper?.interrupt();
  busy = busy.then(async () => { if (data.type === 'check') say('check', await check()); else if (data.type === 'load') await load(data); else if (data.type === 'read') await read(data); else if (!data.type && Array.isArray(data.messages)) await answer(data); else if (data.type === 'free') { await free(); say('freed'); } });
};
