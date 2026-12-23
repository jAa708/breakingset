// Checks every example with the same code the page uses: the target lines must rebuild exactly the drawn figures, every quote must be
// in the text, and the text must carry no other amount or share. usage: node check_data.mjs in.jsonl out.jsonl
import fs from 'node:fs'; import { toDraft, bare } from '../src/draft.js'; import { readNumbers, detectLanguage } from '../src/numbers.js';
const [, , inp, outp] = process.argv, why = {}, keep = []; let n = 0; const bad = (r, w) => { (why[w.split(':')[0]] ??= []).push(r.id + ' ' + w); };
const sq = s => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
function same(a, b, path) {
  if (Array.isArray(a) || Array.isArray(b)) { a ??= []; b ??= []; if (a.length !== b.length) return `${path}: ${a.length} instead of ${b.length}`; if (typeof b[0] === 'number') return String(a) === String(b) ? null : `${path}: ${a} instead of ${b}`;
    const id = x => sq(x.name ?? x.id ?? ''); for (const y of b) { const x = a.find(z => id(z) === id(y)); if (!x) return `${path}: ${id(y)} is missing`; const e = same(x, y, path + '/' + id(y)); if (e) return e; } return null; }
  if (a && b && typeof b === 'object') { if ('v' in b) return a.unit === b.unit && Math.abs(a.v - b.v) <= Math.abs(b.v) * .004 + 1e-9 ? null : `${path}: ${a.v} ${a.unit} instead of ${b.v} ${b.unit} «${b.quote}»`;
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k === 'quote' || k === 'missing' || k === 'traps') continue; const e = same(a[k], b[k], path + '/' + k); if (e) return e; } return null; }
  return a === b || typeof a === 'string' && typeof b === 'string' && sq(a) === sq(b) ? null : `${path}: ${JSON.stringify(a)} instead of ${JSON.stringify(b)}`;
}
for (const l of fs.readFileSync(inp, 'utf8').split('\n')) {
  if (!l.trim()) continue; n++; const r = JSON.parse(l), d = toDraft(r.lines, { words: r.words, table: r.table }, { strict: process.env.STRICT === "1" });
  if (d.rejected.length) { bad(r, `rejected: ${JSON.stringify(d.rejected[0])}`); continue; }
  for (const g of ['customers', 'suppliers']) r.key[g] = r.key[g].filter(x => x.amount);
  for (const c of r.key.channels) c.name = bare(c.name, d.language); for (const s of r.key.suppliers) if (s.what) s.what = bare(s.what, d.language); if (r.key.key_person) r.key.key_person.role = bare(r.key.key_person.role, d.language);      // the page drops the article too
  const e = same(d.draft, r.key, ''); if (e) { bad(r, 'value: ' + e); continue; }
  let rest = r.words; for (const t of [...r.allowed].sort((a, b) => b.length - a.length)) { const i = rest.toLowerCase().indexOf(t.toLowerCase()); if (i >= 0) rest = rest.slice(0, i) + ' … ' + rest.slice(i + t.length); }
  // the same amount twice in a text: a balance or a limit that quotes «20.000 a month» is pointing at another figure
  const lost = r.lines.split('\n').map(l => l.split(' | ')).find(p => p[1] === 'money' && p[2] && readNumbers(p[2], detectLanguage(r.words)).some(n => n.time && n.timeAt < 6));
  if (lost && !process.env.KEEP_LOST) { bad(r, 'place: ' + lost.join(' | ')); continue; }
  const PAY = /pay|paid|invoic|terms|pag|cobr|factur|plazo|prazo|fatura|r[èe]gl|vers|d[ée]lai|zahl|rechnung|frist|rate|भुगतान|पैसा|चुका|paisa|payment|dete|udhaar|credit|loan|repla|reempl|substit|rempla|ersetz|बदल/i;
  const extra = readNumbers(rest, detectLanguage(r.words)).filter(x => x.percent ? x.v >= 1 : x.time && x.timeAt < 12 && !x.weak ? (x.v >= 200 || x.time !== 'year' && x.v > 1 && PAY.test(rest.slice(Math.max(0, x.start - 70), x.end + 60))) : x.v >= 3000);
  if (r.author !== 'composed' && extra.length) { bad(r, `extra figure: ${extra.map(x => x.text + (x.time ? ' ' + x.time : '')).join(' ; ')}`); continue; }
  if (r.author !== 'composed' && detectLanguage(r.words) !== r.lang) { bad(r, `language: ${detectLanguage(r.words)} instead of ${r.lang}`); continue; }
  const w = r.words.trim().split(/\s+/).length; if (w < 25 || w > 420) { bad(r, 'length: ' + w); continue; }
  delete r.allowed; keep.push(JSON.stringify(r));
}
fs.writeFileSync(outp, keep.join('\n') + (keep.length ? '\n' : '')); console.log(`${keep.length} of ${n} examples pass`);
for (const k in why) { console.log(`  ${k}: ${why[k].length}`); for (const x of why[k].slice(0, +process.env.SHOW || 4)) console.log('     ' + x.slice(0, 260)); }
