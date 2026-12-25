// The files of the model: downloaded once, when the person asks, and kept by the browser (Cache Storage) for the next visit.
// A cut download goes on from the byte where it stopped; what is complete is kept even if the page is closed. Every file is checked against its hash before it is used.
import { FILES, BYTES, VERSION } from './manifest.js';
const PREFIX = 'reader-files ', NAME = PREFIX + VERSION, key = f => `https://reader.local/${VERSION}/${f.name}`;
const half = new Map(), memory = new Map();                            // what came of a file so far; whole files that the browser refused to keep (Blob: reader.js holds the same ones, so they outlive this worker)
/** The files that an earlier worker of this page could not leave in the browser. */
export const hold = held => { for (const [name, blob] of held) memory.set(name, blob); };
const store = async () => { try { return await caches.open(NAME); } catch { return null; } };
const ended = () => new DOMException('stopped', 'AbortError'), goOn = signal => { if (signal?.aborted) throw ended(); };             // a signal that is already off never tells: it has to be looked at
const wait = (ms, signal) => new Promise((ok, no) => { if (signal?.aborted) return no(ended()); const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(ended()); }, { once: true }); });

/** What is already on this computer. */
export async function kept() {
  let c = null; try { if (await caches.has(NAME)) c = await store(); } catch { /* this browser keeps nothing */ }                 // asking must not create the store
   let bytes = 0; for (const f of FILES) if (memory.has(f.name) || (c && await c.match(key(f)))) bytes += f.bytes;
  const complete = bytes === BYTES; for (const h of half.values()) bytes += h.got; return { bytes, total: BYTES, complete, inMemory: memory.size > 0 };
}
/** Takes the files out of this computer: this version and any older one. */
export async function forget() { half.clear(); memory.clear(); try { for (const n of await caches.keys()) if (n.startsWith(PREFIX)) await caches.delete(n); } catch { /* nothing kept */ } }

async function arrive(f, at, signal, moved) {                          // the bytes of one file, as many attempts as it takes while something new comes
  const h = half.get(f.name) ?? { parts: [], got: 0 }; half.set(f.name, h); let dry = 0;
  while (h.got < f.bytes || !h.done) {
    goOn(signal); const before = h.got, one = new AbortController(), stop = () => one.abort(); signal?.addEventListener('abort', stop); let quiet;
    const alive = () => { clearTimeout(quiet); quiet = setTimeout(stop, 30_000); };                      // thirty seconds without a byte: that connection is dead
    try {
      alive(); const r = await fetch(new URL(f.file, at), { signal: one.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: h.got ? { Range: `bytes=${h.got}-` } : {} });
      if (r.status === 404 || r.status === 403 || r.status === 410) throw Object.assign(new Error(`${f.file} is not there (${r.status})`), { code: 'download', final: true });
      if (r.status === 416) { h.parts = []; h.got = 0; continue; } if (!r.ok) throw new Error('status ' + r.status);
      if (h.got && !(r.status === 206 && +(/bytes (\d+)-/.exec(r.headers.get('content-range') ?? '')?.[1] ?? -1) === h.got)) { h.parts = []; h.got = 0; }        // this host starts again
      for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; alive(); h.parts.push(value); h.got += value.length; moved(Math.min(h.got, f.bytes)); }
      h.done = h.got >= f.bytes || !(h.parts[0]?.[0] === 0x1f && h.parts[0]?.[1] === 0x8b);                                                                      // some hosts open the file on the way: then it is whole when it ends
      if (h.done) break; throw new Error('cut');
    } catch (e) {
      goOn(signal); if (e.final) throw e;
      dry = h.got > before ? 0 : dry + 1; if (dry > 4) throw Object.assign(new Error('The download stopped. What arrived is kept, and it goes on from there.'), { code: 'download' });
      await wait(Math.min(8000, 500 * 2 ** dry), signal);
    } finally { clearTimeout(quiet); signal?.removeEventListener('abort', stop); }
  }
  half.delete(f.name); return new Blob(h.parts);
}
async function whole(f, at, signal, moved) {
  for (let again = 0; ; again++) {
    const b = await arrive(f, at, signal, moved), zipped = new Uint8Array(await b.slice(0, 2).arrayBuffer()); let open;
    try { open = await new Response(zipped[0] === 0x1f && zipped[1] === 0x8b ? b.stream().pipeThrough(new DecompressionStream('gzip')) : b).arrayBuffer(); } catch { open = new ArrayBuffer(0); }
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', open))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (hash === f.sha256) return open; moved(0); if (again) throw Object.assign(new Error(`${f.file} arrived damaged twice.`), { code: 'download' });
  }
}
/** Brings what is missing. told({ loaded, total, kept }) while it moves. Answers a store for transformers.js and whether the browser kept the files. */
export async function bring(at, { signal: outside, told = () => {}, refused = () => {} } = {}) {
  const all = new AbortController(), { signal } = all, stop = () => all.abort(); if (outside?.aborted) stop(); outside?.addEventListener('abort', stop);
  const c = await store(), have = {}, todo = []; let stays = !!c && memory.size === 0;
  const say = () => told({ loaded: Object.values(have).reduce((a, x) => a + x, 0), total: BYTES });
  for (const f of FILES) if (memory.has(f.name) || (c && await c.match(key(f)))) have[f.name] = f.bytes; else todo.push(f); say();
  const one = async () => { for (let f; goOn(signal), (f = todo.shift());) { const open = await whole(f, at, signal, n => { have[f.name] = n; say(); }); have[f.name] = f.bytes; say();
    try { if (!c) throw 0; await c.put(key(f), new Response(open, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(open.byteLength) } })); } catch { stays = false; const blob = new Blob([open]); memory.set(f.name, blob); refused(f.name, blob); } } };
  // two at a time. If one ends badly the other is stopped and waited for: nobody goes on alone, writing in the same half file as the next attempt
  let why; const first = e => { why ??= e; stop(); }; try { await Promise.all([one().catch(first), one().catch(first)]); } finally { outside?.removeEventListener('abort', stop); } if (why) throw why; goOn(signal);
  try { for (const n of await caches.keys()) if (n.startsWith(PREFIX) && n !== NAME) await caches.delete(n); } catch { /* older versions stay, no harm */ }
  const find = async name => memory.has(name) ? new Response(memory.get(name), { headers: { 'content-length': String(memory.get(name).size) } }) : c?.match(key({ name }));
  return { stays, find };
}
