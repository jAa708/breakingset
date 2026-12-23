// While the model writes a quote or a name, it may only copy: the next piece must continue something that is in the person's text, letter by letter.
// It also may only open lines that exist. So a quote that is not in the text is not «filtered later»: it cannot be written.
const COLS = { sector: 1, currency: 2, sales: 2, best_months: 2, worst_months: 2, payroll: 2, rent: 2, other_fixed: 2, owner: 2, cash: 2, systems_share: 2, premises_share: 2, protection: 2, customer: 1, supplier: 1, loan: 1, key_person: 1, channel: 1,
  '- what': 1, '- amount': 2, '- pays_in': 2, '- paid_in': 2, '- replace_in': 2, '- payment': 2, '- months_left': 2, '- balance': 2, '- limit': 2, '- drawn': 2, '- rate': 2, '- share': 2 };
const NOT_COPIED = new Set(['sector', 'currency']);                   // chosen from a list or checked apart
const enc = new TextEncoder();

// pieces of the tokenizer are written with one visible letter per byte; this gives the bytes back
function byteTable() { const t = new Map(); let n = 0; for (let b = 0; b < 256; b++) { const ok = (b >= 33 && b <= 126) || (b >= 161 && b <= 172) || (b >= 174 && b <= 255); t.set(String.fromCodePoint(ok ? b : 256 + n++), b); } return t; }
export function pieces(vocab, size) {                                 // vocab: { piece: id }
  const table = byteTable(), out = new Array(size); for (const [p, id] of vocab) { const b = new Uint8Array([...p].length); let ok = true, i = 0; for (const c of p) { const x = table.get(c); if (x === undefined) { ok = false; break; } b[i++] = x; } if (ok) out[id] = b; } return out;
}
export class Copier {
  constructor(source, bytesOf, stop) { this.src = enc.encode(source); this.bytesOf = bytesOf; this.line = []; this.stop = stop; this.changed = 0;
    this.word = new Uint8Array(this.src.length + 1); let i = 0; for (const c of source) { const n = enc.encode(c).length, w = /[\p{L}\p{M}\d]/u.test(c) ? 1 : 0; for (let j = 0; j < n; j++) this.word[i++] = w; } }     // which bytes belong to a word
  // what is being written now: null when it is free, otherwise the bytes already copied
  state() {
    const s = new TextDecoder().decode(new Uint8Array(this.line)), p = s.split('|'), k = p[0].trim(), c = COLS[k]; if (!c || NOT_COPIED.has(k) || p.length - 1 !== c) return null;
    const cut = this.line.lastIndexOf(124) + 1; let b = this.line.slice(cut); let i = 0; while (i < b.length && b[i] === 32) i++; return { got: b.slice(i), key: k, space: i > 0 };
  }
  starts(got) { const S = this.src, r = []; if (!got.length) return null; outer: for (let i = 0; i + got.length <= S.length; i++) { for (let j = 0; j < got.length; j++) if (S[i + j] !== got[j]) continue outer; r.push(i + got.length); } return r; }
  ok(id, st, ends) {
    const S = this.src, t = this.bytesOf[id], done = st.got.length > 0; if (id === this.stop) return false;
    if (!t) return false; let i = 0; if (!done) while (i < t.length && t[i] === 32) i++;                    // the space after the bar
    const nl = t.indexOf(10, i), body = nl < 0 ? t.slice(i) : t.slice(i, nl);
    if (nl >= 0 && !done && !body.length) return false; if (!body.length && nl < 0) return !done && !st.space;
    if (st.key === 'loan' && !done && body.length === 1 && body[0] === 45) return true; if (st.key === 'loan' && done && st.got[0] === 45 && st.got.length === 1) return nl >= 0 && !body.length;
    const fits = e => { for (let j = 0; j < body.length; j++) if (S[e + j] !== body[j]) return false; return nl < 0 || !(this.word[e + body.length] && this.word[e + body.length - 1]); };       // a quote ends where a word ends
    if (ends) return ends.some(fits);
    for (let e = 0; e < S.length; e++) if (S[e] === body[0] && !(this.word[e - 1] && this.word[e]) && fits(e)) return true; return false;
  }
  choose(data) {                                                      // data: the score of every piece; returns the piece that must follow, or -1 to leave it alone
    const st = this.state(); let best = 0; for (let i = 1; i < data.length; i++) if (data[i] > data[best]) best = i; if (!st) return best;
    const ends = this.starts(st.got); if (this.ok(best, st, ends)) return best;
    const seen = new Set([best]); for (let k = 0; k < 60; k++) { let b = -1; for (let i = 0; i < data.length; i++) if (!seen.has(i) && (b < 0 || data[i] > data[b])) b = i; if (this.ok(b, st, ends)) { this.changed++; return b; } seen.add(b); }
    let top = -1; for (let i = 0; i < data.length; i++) if (this.bytesOf[i] && (top < 0 || data[i] > data[top]) && this.ok(i, st, ends)) top = i;
    if (top < 0) return best; this.changed++; return top;
  }
  push(id) { const t = this.bytesOf[id]; if (!t) return; for (const b of t) if (b === 10) this.line = []; else this.line.push(b); }
}
export function copyRule(T, tok, source) {                             // for transformers.js: generate({ logits_processor: copyRule(...) })
  const vocab = tok.__pieces ??= pieces(tok.get_vocab(), 200000), c = new Copier(source, vocab, tok.eos_token_id ?? tok.convert_tokens_to_ids?.('<|im_end|>')); let n = -1;
  class Rule extends T.LogitsProcessor { _call(ids, logits) { const row = ids[0]; if (n >= 0) for (let i = n; i < row.length; i++) c.push(Number(row[i])); n = row.length; const d = logits[0].data, k = c.choose(d); const v = d[k]; d.fill(-Infinity); d[k] = v; return logits; } }
  const L = new T.LogitsProcessorList(); L.push(new Rule()); L.copier = c; return L;
}
