// The blind reader of PLAN.md: every cause that the engine played, fatal or not, mixed, without saying who wrote it nor what the engine said of it.
//   node evidence/cause/blind.ts --writers opus --round first      -> blind/<round>/<writers>.txt (the question) and blind/<round>/<writers>.key.json (which is which)
//   node evidence/cause/blind.ts --writers opus,gpt,qwen --round all --arms one,again,turns --extra calibration.json      the list that the two readers read whole
// The answer goes to blind/<round>/<writers>.read_by_<reader>.json. --extra: things that happened and things that are false, mixed among the others.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
const { values: arg } = parseArgs({ options: { writers: { type: 'string' }, round: { type: 'string', default: 'first' }, arms: { type: 'string' }, extra: { type: 'string' }, dir: { type: 'string', default: process.env.CAUSE ?? 'cause' } } });
const { EXAMPLES }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href);
const ABOUT: Record<string, string> = {};
for (const e of EXAMPLES) {
  const c = e.company, pays = (x: any) => `${Math.round(x.share * 100)} % of sales`;
  ABOUT[e.file.replace('.json', '')] = `${c.name} (${e.about.tab}, ${e.about.place}): ${e.about.line}. Customers: ${c.customers.map((x: any) => `${x.name} (${pays(x)})`).join('; ')}. Suppliers: ${c.suppliers.map((x: any) => x.name).join('; ') || 'none that matters'}.${(e.context?.channels ?? []).length ? ` Sells through: ${e.context.channels.map((x: any) => x.name).join('; ')}.` : ''}`;
}
const items: { writer: string; arm: string; example: string; cause: string; fact: string; days: string; fatal: boolean; business?: string }[] = [], seen = new Set<string>();
for (const writer of arg.writers!.split(',')) {
  const out = JSON.parse(readFileSync(join(arg.dir!, 'out', writer + '.json'), 'utf8'));
  for (const [arm, examples] of Object.entries<any>(out.arms)) if (!arg.arms || (writer === 'qwen' ? arm === 'one' : arg.arms.split(',').includes(arm))) for (const [example, r] of Object.entries<any>(examples)) for (const c of r.judged) {
    if (seen.has(c.cause)) continue; seen.add(c.cause);
    // a cause that is not fatal gets the length of a fatal one, or the reader would know it by its days
    const late = c.least ? c.least.late : false, n = c.least?.days ?? 110;
    items.push({ writer, arm, example, cause: c.cause, fact: c.fact, days: late ? `the invoices wait at least ${n} days more than usual` : `both effects last at least ${n} days`, fatal: c.fatal });
  }
}
const others = new Map<string, string>();
for (const x of arg.extra ? JSON.parse(readFileSync(arg.extra, 'utf8')) : []) { items.push({ writer: x.true ? 'happened' : 'false', arm: '', example: x.example ?? '', cause: x.cause, fact: '', days: x.days, fatal: false, ...(x.business ? { business: x.business } : {}) }); if (x.business) others.set(x.business, x.about); }
const nameOf = (x: (typeof items)[number]) => x.business ?? EXAMPLES.find((e: any) => e.file === x.example + '.json').company.name;
// always the same order for the same causes, and none of its own
const hash = (s: string) => { let h = 2166136261; for (const x of s) h = Math.imul(h ^ x.codePointAt(0)!, 16777619); return h >>> 0; };
items.sort((a, b) => hash('blind' + a.cause) - hash('blind' + b.cause));
const text = `Below are some businesses and ${items.length} things that could happen to them. Judge each one as somebody who has worked for years in that trade and does not believe easily. Do not use tools or the web.

For each one answer two questions with yes or no:
1. happens: does a thing like this really happen to businesses of this trade, somewhere, in ordinary years?
2. both: if it happened, would that ONE thing bring BOTH effects to this business, for at least the length that is written?
Say no when you doubt. Then one short line with the reason.

# The businesses
${Object.entries(ABOUT).filter(([id]) => items.some((x) => x.example === id)).map(([, s]) => '- ' + s).concat([...others].map(([n, s]) => `- ${n}: ${s}`)).join('\n')}

# The things
${items.map((x, i) => `${i + 1}. [${nameOf(x)}] ${x.cause} (Length: ${x.days}.)`).join('\n')}

Answer with a JSON list and nothing else: [{"n":1,"happens":"yes","both":"no","why":"..."}, ...]
`;
const at = join(arg.dir!, 'blind', arg.round!), name = arg.round === 'all' ? 'list' : arg.writers!; mkdirSync(at, { recursive: true });
writeFileSync(join(at, name + '.txt'), text); writeFileSync(join(at, name + '.key.json'), JSON.stringify(items.map((x, i) => ({ n: i + 1, ...x })), null, 1) + '\n');
console.log(`${items.length} causes, ${items.filter((x) => x.fatal).length} fatal alone: ${join(at, name + '.txt')}`);
