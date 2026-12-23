// Tries jobs 2, 3 and 4 with a real model and the real engine on the companies read from a folder of Drafts,
// and counts how often code had to refuse what the model wrote.
//
//   node ai/run-jobs.ts --drafts <folder of Drafts> --ids e02,e04 --job interviewer|adversary|adviser [--max 30]
//   node ai/run-jobs.ts --job adversary --ids cleaning,transport        (the examples of the page, without --drafts)
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { adversary, advise, draftToCompany, FACT_MEANING, nextQuestion, ownKey, QUESTIONS, type Company, type CompanyContext, type CoreModule, type Draft, type EnginePort, type Fact, type FieldKey, type Lang, type TaskId } from './src/index.ts';
import { recorded } from './recorder.ts';

const { values: arg } = parseArgs({ options: {
  drafts: { type: 'string' }, ids: { type: 'string', default: '' }, job: { type: 'string' }, url: { type: 'string', default: 'http://127.0.0.1:18080/v1' }, max: { type: 'string', default: '30' }, langs: { type: 'string', default: 'en,es' }, tasks: { type: 'string' },
} });
const read = (u: URL) => JSON.parse(readFileSync(u, 'utf8'));
const core = (await import(new URL('../core/src/index.ts', import.meta.url).href)) as CoreModule;
const sectors = read(new URL('../data/sectors.json', import.meta.url));
const model = recorded(ownKey({ id: 'local', baseUrl: arg.url!, timeoutMs: 120_000, extra: { chat_template_kwargs: { enable_thinking: false } } }), resolve('ai/recorded'), Number(arg.max));
const langs = arg.langs!.split(',') as Lang[];

if (arg.job === 'adviser') {
  const facts: Fact[] = Object.entries({ S1: '71 of 100', S2: '212', S3: 'a large customer pays late', S4: '91 of 100', S5: '2,100 NZD', S6: 'Ask the bank for a credit line now.', HOLE: '25,000 NZD', HOLE_DAYS: '22', APART: '400 NZD', APART_WEEKS: '20', SALES_MONTH: '58,000 NZD', INSURED: 'Harbour Hotel, 200,000 NZD a year, 60 days', DISCOUNT_DAYS: '10', COMPANY: 'Pinfold Lamps', CUSTOMER: 'Harbour Hotel', SUPPLIER: 'Osk Chemicals', INPUT: 'wax', LIMIT: '25,000 NZD',
    DAYS_NOW: '60', DAYS_WANTED: '30', SUPPLIER_DAYS_NOW: '30', SUPPLIER_DAYS_WANTED: '60', DISCOUNT: '2 %', COVER: 'a stop of the shop', AMOUNT: '80,000 NZD', BOUGHT: '9,300 NZD', RENT: '2,900 NZD' }).map(([id, value]) => ({ id, text: FACT_MEANING[id], value }));
  const tasks = (arg.tasks?.split(',') as TaskId[]) ?? ['summary', 'bank_credit_line', 'customer_shorter_terms', 'invoice_finance', 'second_supplier', 'insurance_quote', 'landlord_terms', 'supplier_longer_terms', 'bridge_bank', 'bridge_customer', 'bridge_supplier'] as TaskId[];
  const count = { first: 0, second: 0, hand: 0 };
  for (const lang of langs) for (const task of tasks) {
    const r = await advise(task, facts, model, lang, undefined, 'manufacturing');
    count[r.by === 'hand' ? 'hand' : r.tries === 1 ? 'first' : 'second']++;
    console.log(`--- ${lang} ${task}: ${r.by}, tries ${r.tries}${r.breaches.length ? ' refused for ' + JSON.stringify(r.breaches.map((b) => b.map((x) => `${x.what}:${x.piece}`))) : ''}\n${r.paragraph ?? r.text}`);
  }
  console.log('ADVISER', JSON.stringify(count));
}
for (const id of arg.ids!.split(',').filter(Boolean)) {
  if (!arg.drafts) { const e = read(new URL(`../data/examples/${id}.json`, import.meta.url)), x = { channels: [], in_place: [], ...e.context }; await attack(id, e.company, x, core.portFromCore(e.company, x)); continue; }
  const draft = JSON.parse(readFileSync(join(arg.drafts, id + '.json'), 'utf8')) as Draft;
  const options = { sectors, today: new Date(2026, 11, 23), currency: 'EUR' };
  const { company, context } = draftToCompany(draft, options);
  const engine = core.portFromCore(company, context);
  if (arg.job === 'interviewer') {
    const asked: FieldKey[] = [];
    for (const lang of langs) {
      const q = await nextQuestion(draft, options, engine, { asked }, model, lang);
      if (!q) { console.log(`--- ${id}: nothing left to ask`); break; }
      asked.push(q.key);
      console.log(`--- ${id} ${lang} ${q.key} ${(q.points * 100).toFixed(1)} points, by ${q.by}: ${q.text}\n    by hand: ${QUESTIONS[lang][q.key]}`);
    }
  }
  if (arg.job === 'adversary') await attack(id, company, context, engine);
}
async function attack(id: string, company: Company, context: CompanyContext, engine: EnginePort) {
  const r = await adversary(company, context, engine, model), shown = new Set(r.found.map((f) => f.proposal.id));
  console.log(`--- ${id}: ${r.rounds} rounds, ${r.judged.length} judged, ${r.judged.filter((f) => f.lethal).length} leave it without cash, refused ${JSON.stringify(r.refused.map((x) => x.reason))}`);
  for (const f of r.judged) console.log(`${shown.has(f.proposal.id) ? '*' : ' '} ${f.lethal ? `day ${f.lethal.broke}${f.lethal.with.length ? ' with ' + f.lethal.with[0].name : ' alone'}, enough with ${f.needed ?? 'any'}` : `gets through with ${Math.round(f.alone.min_room)}`} | ${f.proposal.fact.text} | ${f.proposal.story.text}`);
}
