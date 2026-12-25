// The twelve questions of the library: one for each trade, the same for every model.
//   node evidence/cause/library/ask.ts [--dir <folder>]      -> prompts/<trade>.txt
//   node evidence/cause/library/ask.ts --second              -> prompts2/<trade>.txt and second.json: the kinds with the bank, and the ones without a cause that the engine finds most
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { LISTED } from '../../../ai/src/adversary.ts';
import { firstKindsOf, kindsOf, type Kind } from '../../../ai/src/cause-kinds.ts';
const { values: arg } = parseArgs({ options: { dir: { type: 'string', default: import.meta.dirname }, second: { type: 'boolean' } } }), prompt = readFileSync(new URL('../../../ai/prompts/cause-library.md', import.meta.url), 'utf8').trim(), sectors = JSON.parse(readFileSync(new URL('../../../data/sectors.json', import.meta.url), 'utf8')).sectors;
export const EXAMPLES_OF: Record<string, string> = {
  food: 'bakeries, restaurants, bars, caterers and kitchens that cook for others', retail: 'shops of books, gifts, clothes, furniture or tools, on a street or on line', software: 'small makers of software, web agencies and computer services', manufacturing: 'workshops and factories of furniture, metal parts, clothes, packaging or machines',
  construction: 'builders, roofers, electricians and plumbers', transport: 'hauliers, couriers, removals and small warehouses', 'health services': 'clinics, dentists, physiotherapists, opticians and laboratories', education: 'nurseries, private schools, language schools and training centres',
  tourism: 'guesthouses, small hotels, campsites, tour guides and boat trips', farming: 'farms of fruit, vegetables, milk, eggs or grain', 'professional services': 'cleaning companies, accountants, architects, surveyors, designers and staff agencies', repairs: 'garages, repairers of lifts, machines, phones or household appliances',
};
const second: Record<string, string[]> = {}, folder = arg.second ? 'prompts2' : 'prompts'; mkdirSync(join(arg.dir!, folder), { recursive: true });
/** The bank, whose rule changed; and up to four of the kinds that have no cause yet, those that the engine finds in more companies of the trade first. */
async function missing(trade: string): Promise<Kind[]> {
  const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), have = new Set<string>((read('./library.json').trades[trade] ?? []).map((w: any) => w.kind)), found = read('../../../ai/tests/made-pairs.json');
  const { madeCompanies } = await import('../../../ai/tests/made-companies.ts'), { rolesOn } = await import('../../../ai/src/cause.ts'), { pairsOf } = await import('../../../ai/src/index.ts'), n = new Map<string, number>();
  for (const m of madeCompanies(4).filter((x) => x.trade === trade)) { const mine = new Set<string>(); for (const p of pairsOf(found[m.id], m.company, m.context)) { const k = kindsOf(trade).find((q) => rolesOn(q, p.blows)); if (k && !have.has(k.key)) mine.add(k.key); } for (const k of mine) n.set(k, (n.get(k) ?? 0) + 1); }
  const bank = kindsOf(trade).filter((k) => k.key.endsWith('+credit_cut') && !have.has(k.key)); return [...bank, ...firstKindsOf(trade).filter((k) => n.has(k.key) && !bank.includes(k)).sort((a, b) => n.get(b.key)! - n.get(a.key)!).slice(0, 4)];
}
const BANK_RULE = 'The bank only belongs in the kind that has it, and a minimum wage', bankToo = prompt.replace(BANK_RULE, 'The bank only belongs in the kinds that have it. Some banks lend on the invoices of a company, and lend less when there are fewer invoices: in those kinds the second blow comes by that way and by no other. Say it with these words: «and the bank, which lends on the invoices, lends less because there are fewer of them» (or, where the kind is a customer that pays late, «and the bank, which lends on the invoices, lends nothing on those that grow old»). There the sentence may have forty-five words, and the question to the owner asks whether the credit line depends on the invoices. A minimum wage').replace(', the bank lends nothing on invoices that old.', '.');
if (arg.second && bankToo === prompt) throw new Error('the rule of the bank was not found');
for (const [trade, about] of Object.entries(EXAMPLES_OF)) {
  const kinds = arg.second ? await missing(trade) : firstKindsOf(trade), say = (b: { type: keyof typeof LISTED; target: string | null }) => `${LISTED[b.type]}${b.target ? ` (${b.target})` : ''}`;
  if (arg.second) second[trade] = kinds.map((k) => k.key);
  // what was written the first time for these kinds and did not pass: not to be written again
  const rows = arg.second ? (JSON.parse(readFileSync(join(arg.dir!, 'rules.json'), 'utf8')) as any[]).filter((r) => r.trade === trade && r.cause && kinds.some((k) => k.key === r.kind)) : [];
  writeFileSync(join(arg.dir!, folder, trade.replace(' ', '_') + '.txt'), `${arg.second ? bankToo : prompt}\n\n---\n\nThe trade: ${sectors[trade].label.toLowerCase()}. For example: ${about}. Companies of two to a hundred people.\n\nThe kinds of pair. Neither blow alone leaves the company without cash; the two together do:\n${kinds.map((k, i) => `- K${i + 1}: ${say(k.blows[0])} + ${say(k.blows[1])}`).join('\n')}\n${rows.length ? `\nThese were written before for some of these kinds, and a sceptical reader of the trade did not believe them. Look for another, or write null:\n${rows.map((r) => `- K${kinds.findIndex((k) => k.key === r.kind) + 1}: ${r.cause}`).join('\n')}\n` : ''}`);
}
if (arg.second) writeFileSync(join(arg.dir!, 'second.json'), JSON.stringify(second, null, 1) + '\n');
console.log('12 prompts,', Object.keys(EXAMPLES_OF).reduce((n, t) => n + (arg.second ? second[t].length : firstKindsOf(t).length), 0), 'kinds in all');
