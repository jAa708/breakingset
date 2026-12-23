// What the page uses: new Reader({ model, lib }). It has the shape of a worker (postMessage, addEventListener), so it can also be given to browserModel() of ai/src/providers.ts.
// If the graphics card is lost (the computer slept, the driver restarted, another program took it), that worker cannot be used again. This starts a new one, loads the model
// from the copy the browser keeps, and repeats the reading that was in course, once. The page sees a message { type: 'restarted' } and then the answer.
export class Reader {
  constructor({ model, lib, worker = new URL('./reader-worker.js', import.meta.url) }) { this.where = { model, lib }; this.url = worker; this.heard = new Set(); this.open = new Map(); this.loaded = false; this.start(); }
  start() { this.worker = new Worker(this.url, { type: 'module' }); this.worker.onmessage = e => this.hear(e.data); this.worker.onerror = e => this.tell({ type: 'error', code: 'failed', message: e.message || 'The reader could not start.' }); }
  tell(data) { for (const f of [...this.heard]) f({ data }); }
  hear(m) {
    const p = m.id !== undefined && this.open.get(m.id), over = m.type === 'draft' || m.type === 'error' || (!m.type && (m.text !== undefined || m.error));
    const broken = m.type === 'error' || (!m.type && m.error);                              // the words of the error change with the browser and the card, so they are not read
    if (p && broken && this.loaded && !p.again) { p.again = true; return this.restart(); }
    if (p && over) this.open.delete(m.id); if (m.type === 'ready') { const back = this.waiting; this.waiting = null; this.loaded = true; if (back) { this.tell({ type: 'restarted', seconds: m.seconds }); for (const q of back) this.worker.postMessage(q); return; } }
    if (this.waiting && m.type === 'progress') return; if (this.waiting && m.type === 'error') { const w = this.waiting; this.waiting = null; this.loaded = false; for (const q of w) { this.open.delete(q.id); this.tell(q.type ? { ...m, id: q.id } : { id: q.id, error: m.message }); } return; }
    this.tell(m);
  }
  restart() { this.worker.terminate(); this.waiting = [...this.open.values()].map(p => p.message); this.start(); this.worker.postMessage({ type: 'load', ...this.where }); }
  postMessage(m) {
    if (m.type === 'load') m = { ...this.where, ...m }; if (m.id !== undefined && !m.stop && m.type !== 'stop') this.open.set(m.id, { message: m, again: false });
    if (m.type === 'free') this.loaded = false; if (this.waiting && m.id !== undefined && !m.stop) return void this.waiting.push(m); this.worker.postMessage(m);
  }
  addEventListener(type, f) { if (type === 'message') this.heard.add(f); } removeEventListener(type, f) { this.heard.delete(f); }
  end() { this.worker.terminate(); this.open.clear(); this.loaded = false; }
}
