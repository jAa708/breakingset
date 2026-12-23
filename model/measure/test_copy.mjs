// The copy rule never blocks a right answer: every target line of N examples is written through it, piece by piece. Then the same with a hostile
// model that always prefers a random piece inside quotes: whatever comes out must still be in the text. usage: READER_FILES=folder node test_copy.mjs set.jsonl [N]
import fs from 'node:fs'; import { Copier, pieces } from '../src/copy.js'; import { userText } from '../src/prompt.js'; import { tokenizer } from './tokens.mjs';
const tok = await tokenizer(), N = Math.max(...tok.get_vocab().values()) + 1, V = pieces(tok.get_vocab(), N), stop = tok.convert_tokens_to_ids('<|im_end|>');
const rows = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).slice(0, +process.argv[3] || 200).map(l => JSON.parse(l)); let steps = 0, changed = 0, ms = 0; const seen = []; const D = new Float32Array(N);
for (const r of rows) {
  const ids = tok.encode(r.lines, { add_special_tokens: false }), c = new Copier(userText(r), V, stop); D.fill(0);
  for (const id of ids) { D[id] = 9; const t = performance.now(), k = c.choose(D); ms += performance.now() - t; D[id] = 0; steps++; if (k !== id) { changed++; if (seen.length < 12) seen.push([r.id, r.lang, tok.decode([id]), tok.decode([k]), new TextDecoder().decode(new Uint8Array(c.line)).slice(-60)]); } c.push(id); }
}
console.log(`right answers: ${steps} pieces, ${changed} changed by the rule, ${(ms / steps).toFixed(2)} ms a piece`); for (const s of seen) console.log('  ', JSON.stringify(s));
let quotes = 0, out = 0; let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const r of rows.slice(0, 25)) for (const head of ['rent | month | ', 'customer | ', 'cash | money | ']) {
  const src = userText(r), c = new Copier(src, V, stop); for (const id of tok.encode(head.trimEnd(), { add_special_tokens: false })) c.push(id); let got = '';
  for (let n = 0; n < 12; n++) { for (let i = 0; i < D.length; i++) D[i] = rnd(); const k = c.choose(D); if (k === stop || c.bytesOf[k]?.includes(10)) { c.push(k); break; } c.push(k); got = new TextDecoder().decode(new Uint8Array(c.line)).split('|').pop(); }
  quotes++; if (!src.includes(got.trim().replace(/\uFFFD+$/, ''))) { out++; console.log('NOT IN THE TEXT', JSON.stringify(got)); }
}
console.log(`hostile model: ${quotes} quotes, ${out} not in the text`);
