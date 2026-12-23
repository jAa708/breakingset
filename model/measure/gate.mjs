// Second gate: do the drafts of the small model pass the checker of the page (ai/src/verify.ts)? Two number readers written apart look at the same words.
// usage: node gate.mjs cases.jsonl [answers.jsonl]   without answers it uses the target lines of the cases
import fs from 'node:fs'; import { toDraft } from '../src/draft.js'; import { prepare, verifyDraft } from '../../ai/src/verify.ts'; import { tableSource, wordsSource } from '../../ai/src/tables.ts';
const rd = f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l)); const A = process.argv[3] && Object.fromEntries(rd(process.argv[3]).map(a => [a.id, a.out])); let nums = 0, pass = 0; const why = {}, ex = [];
const leaves = (d, p = '') => d && typeof d === 'object' ? 'v' in d ? [[p, d]] : Object.entries(d).flatMap(([k, v]) => leaves(v, p ? p + '.' + k : k)) : [];
for (const c of rd(process.argv[2])) {
  const src = [wordsSource(c.words), ...(c.table ? [tableSource('table', c.table)] : [])], r = toDraft(A ? A[c.id] || '' : c.lines, { words: c.words, table: c.table }, { wide: false }), v = verifyDraft({ ...r.draft, conflicts: r.conflicts.map(x => ({ field: x.field, quotes: x.options.map(o => o.quote) })) }, prepare(src), { protections: ['credit_insurance', 'business_interruption', 'cyber_cover', 'price_contracts', 'cross_training', 'spare_equipment'] });
  const mine = leaves(r.draft), theirs = new Map(leaves(v.draft).map(([p, n]) => [n.v + '|' + n.unit, p])); for (const [p, n] of mine) { nums++; if (theirs.has(n.v + '|' + n.unit)) pass++; }
  for (const x of v.refused) { why[x.reason] = (why[x.reason] || 0) + 1; if (ex.length < 14) ex.push(`${c.id} ${x.path} ${x.reason} «${x.quote}» ${JSON.stringify(x.said ?? '')}`); }
}
console.log(`figures ${nums}, the page's own checker keeps ${pass} (${(100 * pass / nums).toFixed(1)} %)`, why); for (const e of ex) console.log('  ', e.slice(0, 200));
