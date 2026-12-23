// answers of a model -> Drafts, with the same code as the page. usage: node drafts.mjs cases.jsonl answers.jsonl outdir [--exact]
import fs from 'node:fs'; import path from 'node:path'; import { toDraft } from '../src/draft.js';
const [, , cases, answers, out, ...flags] = process.argv; const rd = f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (f.endsWith('.json')) fs.unlinkSync(path.join(out, f));
const A = Object.fromEntries(rd(answers).map(a => [a.id, a.out])), notes = []; let thrown = 0;
for (const c of rd(cases)) { const d = toDraft(A[c.id] || '', { words: c.words, table: c.table ?? c.table_csv }, { wide: !flags.includes('--exact'), strict: flags.includes('--strict') }); thrown += d.rejected.length; notes.push({ id: c.id, rejected: d.rejected, conflicts: d.conflicts, language: d.language }); fs.writeFileSync(path.join(out, c.id + '.json'), JSON.stringify(d.draft)); }
fs.writeFileSync(path.join(out, '_notes.jsonl'), notes.map(n => JSON.stringify(n)).join('\n')); console.log('lines thrown away by the checks:', thrown);
