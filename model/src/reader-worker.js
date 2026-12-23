// The reader that runs inside the page. Module worker: new Worker('reader-worker.js', { type: 'module' }).
// It downloads the model once (the browser keeps it), reads the words on the visitor's graphics card and never sends them anywhere:
// after loading, this file makes no request at all.
//
// in : { type: 'check' }                                    -> { type: 'check', ok, code?, message?, gpu? }
//      { type: 'load', model, lib }                         -> { type: 'progress', loaded, total } … then { type: 'ready', seconds } or { type: 'error', code, message }
//      { type: 'read', id, words, table }                   -> { type: 'line', id, text, tokens } … then { type: 'draft', id, draft, conflicts, rejected, origin, lines, tokens, seconds }
//      { type: 'stop' }                                     -> the reading in course ends with what it has
//      { type: 'free' }                                     -> { type: 'freed' }
// codes: no-webgpu, no-adapter, no-f16, small-gpu, download, memory, failed
import { messages } from './prompt.js';
import { toDraft } from './draft.js';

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
const codeOf = e => /memory|allocat|device.*lost|createBuffer/i.test(String(e?.message || e)) ? 'memory' : /fetch|network|404|load.*file|locate/i.test(String(e?.message || e)) ? 'download' : 'failed';

async function load({ model: url, lib }) {
  const c = await check(); if (!c.ok) return say('error', c);
  const t0 = performance.now();
  try {
    T ??= await import(new URL('transformers.min.js', lib).href);
    const full = new URL(url.endsWith('/') ? url : url + '/', self.location.href), id = full.pathname.replace(/\/$/, '').split('/').pop();
    T.env.allowRemoteModels = false; T.env.allowLocalModels = true; T.env.localModelPath = full.href.replace(/[^/]+\/$/, ''); T.env.backends.onnx.wasm.wasmPaths = lib;
    const seen = {}; const progress_callback = p => { if (p.status === 'progress' && p.file) { seen[p.file] = [p.loaded || 0, p.total || 0]; const v = Object.values(seen); say('progress', { loaded: v.reduce((a, x) => a + x[0], 0), total: v.reduce((a, x) => a + x[1], 0) }); } };
    tok = await T.AutoTokenizer.from_pretrained(id, { progress_callback });
    model = await T.AutoModelForCausalLM.from_pretrained(id, { device: 'webgpu', dtype: 'q4f16', progress_callback });
    await model.generate({ ...tok('ok'), max_new_tokens: 1 });        // prepares the graphics card now, not during the first reading
    say('ready', { seconds: (performance.now() - t0) / 1000, gpu: c.gpu });
  } catch (e) { await free(); say('error', { code: codeOf(e), message: String(e?.message || e).slice(0, 400) }); }
}

async function read({ id, words = '', table = '' }) {
  if (!model) return say('error', { id, code: 'failed', message: 'The model is not loaded.' });
  const src = { words, table }, t0 = performance.now(); let text = '', n = 0;
  try {
    const inputs = tok.apply_chat_template(messages(src), { add_generation_prompt: true, return_dict: true, enable_thinking: false });
    stopper = new T.InterruptableStoppingCriteria();
    const streamer = new T.TextStreamer(tok, { skip_prompt: true, skip_special_tokens: true, callback_function: s => { text += s; say('line', { id, text, tokens: n }); }, token_callback_function: () => { n++; } });
    await model.generate({ ...inputs, max_new_tokens: 700, do_sample: false, streamer, stopping_criteria: stopper });
    say('draft', { id, ...toDraft(text, src), lines: text, tokens: n, seconds: (performance.now() - t0) / 1000 });
  } catch (e) { say('error', { id, code: codeOf(e), message: String(e?.message || e).slice(0, 400) }); }
}
async function free() { try { await model?.dispose(); } catch { /* already gone */ } model = tok = null; }

onmessage = ({ data }) => {
  if (data.type === 'stop') return stopper?.interrupt();
  busy = busy.then(async () => { if (data.type === 'check') say('check', await check()); else if (data.type === 'load') await load(data); else if (data.type === 'read') await read(data); else if (data.type === 'free') { await free(); say('freed'); } });
};
