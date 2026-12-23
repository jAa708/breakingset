// Tries jobs 2 and 3 with a real model and the real engine on the companies read from a folder of Drafts,
// and counts how often code had to refuse what the model wrote.
//
//   node ai/run-jobs.ts --drafts <folder of Drafts> --ids e02,e04 --job adversary|suggest [--max 30]
//   node ai/run-jobs.ts --job adversary --ids cleaning,transport        (the examples of the page, without --drafts)
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { adversary, draftToCompany, ownKey, suggest, type Company, type CompanyContext, type CoreModule, type Draft, type EnginePort, type LetterId, type WriteLang } from './src/index.ts';
import { LETTER_IDS } from './src/letters.ts';
import { recorded } from './recorder.ts';

const { values: arg } = parseArgs({ options: {
  drafts: { type: 'string' }, ids: { type: 'string', default: '' }, job: { type: 'string' }, url: { type: 'string', default: 'http://127.0.0.1:18080/v1' }, max: { type: 'string', default: '30' }, langs: { type: 'string', default: 'en,es' }, tasks: { type: 'string' },
} });
const read = (u: URL) => JSON.parse(readFileSync(u, 'utf8'));
const core = (await import(new URL('../core/src/index.ts', import.meta.url).href)) as CoreModule;
const sectors = read(new URL('../data/sectors.json', import.meta.url));
const model = recorded(ownKey({ id: 'local', baseUrl: arg.url!, timeoutMs: 120_000, extra: { chat_template_kwargs: { enable_thinking: false } } }), resolve('ai/recorded'), Number(arg.max));
const langs = arg.langs!.split(',') as WriteLang[];

if (arg.job === 'suggest') {
  const tasks = (arg.tasks?.split(',') as LetterId[]) ?? LETTER_IDS, count = { first: 0, second: 0, none: 0 };
  for (const lang of langs) for (const task of tasks) {
    const s = await suggest(task, model, lang, undefined, 'manufacturing');
    count[s.paragraph === null ? 'none' : s.tries === 1 ? 'first' : 'second']++;
    console.log(`--- ${lang} ${task}: tries ${s.tries}${s.breaches.length ? ' refused for ' + JSON.stringify(s.breaches.map((b) => b.map((x) => `${x.what}:${x.piece}`))) : ''}\n${s.paragraph}`);
  }
  console.log('SUGGEST', JSON.stringify(count));
}
for (const id of arg.ids!.split(',').filter(Boolean)) {
  if (!arg.drafts) { const e = read(new URL(`../data/examples/${id}.json`, import.meta.url)), x = { channels: [], in_place: [], ...e.context }; await attack(id, e.company, x, core.portFromCore(e.company, x)); continue; }
  const draft = JSON.parse(readFileSync(join(arg.drafts, id + '.json'), 'utf8')) as Draft;
  const options = { sectors, today: new Date(2026, 11, 23), currency: 'EUR' };
  const { company, context } = draftToCompany(draft, options);
  const engine = core.portFromCore(company, context);
  if (arg.job === 'adversary') await attack(id, company, context, engine);
}
async function attack(id: string, company: Company, context: CompanyContext, engine: EnginePort) {
  const r = await adversary(company, context, engine, model), shown = new Set(r.found.map((f) => f.proposal.id));
  console.log(`--- ${id}: ${r.rounds} rounds, ${r.judged.length} judged, ${r.judged.filter((f) => f.lethal).length} leave it without cash, refused ${JSON.stringify(r.refused.map((x) => x.reason))}`);
  for (const f of r.judged) console.log(`${shown.has(f.proposal.id) ? '*' : ' '} ${f.lethal ? `day ${f.lethal.broke}${f.lethal.with.length ? ' with ' + f.lethal.with[0].name : ' alone'}, enough with ${f.needed ?? 'any'}` : `gets through with ${Math.round(f.alone.min_room)}`} | ${f.proposal.fact.text} | ${f.proposal.story.text}`);
}
