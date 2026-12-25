// Who gets something, with what the engine found in each company (ai/tests/made-pairs.json and fresh-pairs.json) and with the library of the first question alone or of the two.
//   node evidence/cause/library/reach.ts      -> reach.json and the table of RESULTS.md
// Three groups: the 48 companies made by program that were looked at while the second question was being written, the seven of the reviewers, and 48 more of another seed that nobody had looked at. The figure that is said is the one of the last.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { causesFor, type CauseLibrary } from '../../../ai/src/index.ts';
import { freshCompanies, madeCompanies, visitors, type Made } from '../../../ai/tests/made-companies.ts';
const core: any = await import(new URL('../../../core/src/index.ts', import.meta.url).href), { sales }: any = await import(new URL('../../../core/tests/helpers.ts', import.meta.url).href);
const here = (f: string) => new URL(f, import.meta.url), read = (f: string) => JSON.parse(readFileSync(here(f), 'utf8')), both: CauseLibrary = read('./library.json'), later = new Set((read('./rules2.json') as any[]).map((r) => `${r.kind}|${r.cause}`)), rows: any[] = [];
const first: CauseLibrary = { ...both, trades: Object.fromEntries(Object.entries(both.trades).map(([t, x]) => [t, x.filter((w) => !later.has(`${w.kind}|${w.cause}`))])) };
const groups: [string, Made[], string][] = [['looked at', madeCompanies(4), '../../../ai/tests/made-pairs.json'], ['of the reviewers', await visitors(), '../../../ai/tests/made-pairs.json'], ...(existsSync(here('../../../ai/tests/fresh-pairs.json')) ? [['not looked at', freshCompanies(), '../../../ai/tests/fresh-pairs.json'] as [string, Made[], string]] : [])];
for (const [group, companies, file] of groups) { const pairs = read(file); for (const m of companies.filter((x) => pairs[x.id])) {
  const port = core.portFromCore(m.company, m.context, sales), row: any = { group, id: m.id, trade: m.trade, out_of_cash: port.simulate(m.company, [], m.context).broke !== null };
  for (const [name, library] of [['first', first], ['both', both]] as const) { const t = performance.now(), o = await causesFor(m.company, m.context, port, pairs[m.id], library); row.pairs = o.pairs; row[name] = { with_cause: o.with_cause, played: o.judged.length, shown: o.causes.length, longer: o.longer.length, days: o.causes.map((c) => c.least?.days ?? null), other_kind: o.other_kind, ms: Math.round(performance.now() - t), says: [...o.causes, ...o.longer].map((c) => c.proposal.story.text) }; }
  rows.push(row);
} }
writeFileSync(here('./reach.json'), JSON.stringify(rows, null, 1) + '\n');
console.log('| Companies | How many | With a pair to ask about | First question: a cause | …or one that needs longer | Both questions: a cause | …or one that needs longer |\n|---|---|---|---|---|---|---|');
for (const [group] of groups) { const x = rows.filter((r) => r.group === group), n = (f: (r: any) => unknown) => x.filter(f).length; console.log(`| ${group} | ${x.length} | ${n((r) => r.pairs > 0)} | ${n((r) => r.first.shown)} | ${n((r) => r.first.shown || r.first.longer)} | **${n((r) => r.both.shown)}** | ${n((r) => r.both.shown || r.both.longer)} |`); }
for (const [group] of groups) { const x = rows.filter((r) => r.group === group); console.log(`${group}: slowest ${Math.max(...x.map((r) => r.both.ms))} ms; by trade ${[...new Set(x.map((r) => r.trade))].map((t) => `${t} ${x.filter((r) => r.trade === t && r.both.shown).length}/${x.filter((r) => r.trade === t).length}`).join(', ')}`); }
