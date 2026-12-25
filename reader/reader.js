// What the page uses: new Reader(). Works in a page and inside another worker. It has the shape of a worker (postMessage, addEventListener), so it can also be given to browserModel() of ai/src/providers.ts.
// If the graphics card is lost (the computer slept, the driver restarted, another program took it), that worker cannot be used again. This starts a new one, loads the model
// from the copy the browser keeps, and repeats the reading that was in course, once. The page sees a message { type: 'restarted' } and then the answer.
// Loading is also tried twice before the page is told that it failed. And the files that the browser refused to keep are held here, so that a new worker does not download them again.
const LASTING = new Set(['download', 'no-webgpu', 'no-f16', 'small-gpu', 'small-device']), REST = 1500;      // what trying again does not change; the time that a graphics card takes to give its memory back
export class Reader {
  constructor({ files, worker = new URL('./reader-worker.js', import.meta.url) } = {}) { this.where = files ? { files: new URL(files, self.location.href).href } : {};      // «/breakingset-reader/» is enough when it is another folder of the same site
    this.url = worker; this.heard = new Set(); this.open = new Map(); this.worker = null; this.waiting = null; this.loaded = false; this.ran = false; this.loading = null; this.held = new Map(); }
  // only when it is needed: a page without network can still end a worker. Never called «start»: a MessagePort has a start(), browserModel() calls it on whatever it is given, and each reading launched an empty worker
  launch() {
    this.worker?.terminate(); const w = this.worker = new Worker(this.url, { type: 'module' }); w.onmessage = e => { if (w === this.worker) this.hear(e.data); };
    w.onerror = () => { if (w === this.worker) { this.worker = null; this.hear({ type: 'error', code: 'failed', message: 'The reader could not start.' }); } }; if (this.held.size) w.postMessage({ type: 'held', held: this.held }); return w;
  }
  end() { this.worker?.terminate(); this.worker = null; this.loaded = false; }
  tell(data) { for (const f of [...this.heard]) f({ data }); }
  fail(q, m) { this.open.delete(q.id); this.tell(q.type ? { type: 'error', code: m.code, message: m.message, id: q.id } : { id: q.id, error: m.message }); }
  hear(m) {
    if (m.type === 'held') return void this.held.set(m.name, m.blob);
    const l = this.loading; if (m.type === 'ready') this.ran = true; if (m.type === 'ready' || m.type === 'paused') this.loading = null;
    if (m.type === 'error' && m.id === undefined && l && !this.waiting) {
      if (!l.again && !LASTING.has(m.code) && (m.code !== 'no-adapter' || this.ran)) { l.again = true; this.end(); setTimeout(() => { if (this.loading === l) (this.worker ?? this.launch()).postMessage(l.message); }, REST); return; }
      this.loading = null;
    }
    const p = m.id !== undefined && this.open.get(m.id), broken = m.type === 'error' || (!m.type && m.error);        // the words of the error change with the browser and the card, so they are not read
    if (p && broken && this.loaded && !p.again) { p.again = true; return this.restart(); }
    if (this.waiting) {                                                 // starting again: the page only hears how it ended
      if (m.type === 'progress' || m.type === 'preparing') return;
      const back = this.waiting; if (m.type === 'ready') { this.waiting = null; this.loaded = true; this.tell({ type: 'restarted', seconds: m.seconds }); for (const q of back) this.worker.postMessage(q); return; }
      if (m.type === 'error') { this.waiting = null; this.end(); for (const q of back) this.fail(q, m); return; }
    }
    if (m.type === 'ready') this.loaded = true; if (p && (broken || m.type === 'draft' || m.text !== undefined && !m.type)) this.open.delete(m.id); this.tell(m);
  }
  restart() { this.end(); this.waiting = [...this.open.values()].map(p => p.message); this.launch().postMessage({ type: 'load', ...this.where }); }
  postMessage(m) {
    if (m.type === 'free' || m.type === 'forget') {                     // only the end of a worker gives all its memory back
      this.end(); this.waiting = this.loading = null; if (m.type === 'forget') this.held.clear(); for (const p of [...this.open.values()]) this.fail(p.message, { code: 'failed', message: 'Stopped.' }); if (m.type === 'free') return void this.tell({ type: 'freed' });
    }
    if (m.type === 'load') { m = { ...this.where, ...m }; this.loading = { message: m, again: false }; } const reading = m.id !== undefined && !m.stop && m.type !== 'stop'; if (reading) this.open.set(m.id, { message: m, again: false });
    if (this.waiting && reading) return void this.waiting.push(m); (this.worker ?? this.launch()).postMessage(m);
  }
  addEventListener(type, f) { if (type === 'message') this.heard.add(f); } removeEventListener(type, f) { this.heard.delete(f); }
}
