// The proof and the table of PLAN.md. Each answer of a model is a file; what is missing is written as a prompt, to be asked outside, or asked here to a model on this computer.
//   node evidence/cause/run.ts --model qwen --examples transport,cleaning --arms one,again,turns [--ask http://127.0.0.1:18080/v1 --most 20]
// Files, in the folder CAUSE (or --dir): prompts/<model>/<arm>/<example>/<turn>.txt · answers/<model>/<arm>/<example>/<turn>.txt · out/<model>.json
// The first question is the same in the three arms and for every model: prompts/one/<example>/1.txt, answers/<model>/one/<example>/1.txt.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { causes, ownKey, type Message, type Provider } from '../../ai/src/index.ts';

const { values: arg } = parseArgs({ options: { model: { type: 'string', default: 'qwen' }, examples: { type: 'string', default: 'transport,cleaning' }, arms: { type: 'string', default: 'one,again,turns' }, ask: { type: 'string' }, most: { type: 'string', default: '20' }, dir: { type: 'string', default: process.env.CAUSE ?? 'cause' } } });
const core: any = await import(new URL('../../core/src/index.ts', import.meta.url).href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href);
const put = (file: string, text: string) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); }, plain = (m: Message[]) => m.map((x) => x.content).join('\n\n---\n\n') + '\n';
const local = arg.ask ? ownKey({ id: arg.model!, baseUrl: arg.ask, timeoutMs: 170_000, allowed: ['company'], extra: { chat_template_kwargs: { enable_thinking: false } } }) : null;
// what was judged before for other examples and arms stays
const file = join(arg.dir!, 'out', `${arg.model}.json`), out: any = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { model: arg.model, arms: {} };
let asked = 0; const missing: string[] = [];
for (const arm of arg.arms!.split(',')) for (const id of arg.examples!.split(',')) {
  const e = EXAMPLES.find((x: any) => x.file === id + '.json'), context = { channels: [], in_place: [], ...e.context };
  const r = core.runNow(e.company, context, { sales, years: 300, parts: ['average', 'years', 'blows'], ...(e.about?.focus ? { focus: e.about.focus } : {}) }), port = core.portFromCore(e.company, context, sales, e.about?.focus ? { focus: e.about.focus } : {});
  let turn = 0; const answers: string[] = [];
  const provider: Provider = {
    id: arg.model!, where: 'this-computer', says: '',
    async ask(messages, o) {
      turn++; const at = turn === 1 ? 'one' : arm, answer = join(arg.dir!, 'answers', arg.model!, at, id, `${turn}.txt`);
      if (!existsSync(answer)) {
        const prompt = join(arg.dir!, 'prompts', turn === 1 ? 'one' : `${arg.model}/${arm}`, id, `${turn}.txt`); put(prompt, plain(messages));
        if (!local || asked >= Number(arg.most)) { missing.push(prompt); throw new Error('no answer yet'); }
        asked++; const t = Date.now(), said = await local.ask(messages, { ...o, temperature: 0 }); put(answer, said); console.log(`asked ${id} ${at} ${turn}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
      }
      const said = readFileSync(answer, 'utf8'); answers.push(said); return said;
    },
  };
  try {
    const x = await causes(e.company, context, port, r, provider, { turns: arm === 'one' ? 1 : 3, feedback: arm === 'turns' }), date = (d: number | null) => (d === null ? null : core.dateOf(e.company.start_day, d));
    (out.arms[arm] ??= {})[id] = { pairs: x.pairs, turns: x.turns, refused: x.refused, judged: x.judged.map((c) => ({ id: c.id, turn: c.turn, pair: c.pair.names, cause: c.proposal.story.text, labels: c.proposal.told, fact: c.proposal.fact.text, why: c.why, question: c.question, fatal: c.fatal, ...(c.legal_wage ? { legal_wage: true } : {}), least: c.least, longest: c.longest, out: date(c.year.broke), missing: c.year.missing, room: Math.round(c.year.min_room) })), answers };
    console.log(`== ${arg.model} ${arm} ${id}: ${x.turns} question(s), ${x.judged.length} played, ${x.judged.filter((c) => c.fatal).length} fatal alone, refused ${x.refused.map((q) => q.reason).join(', ') || 'none'}`);
    for (const c of x.judged) console.log(`   ${c.fatal ? 'FATAL' : 'through'} t${c.turn} [${c.pair.names.join(' + ')}] ${c.least ? `from ${c.least.days} days${c.least.late ? ' late' : ''}, out ${date(c.year.broke)}` : c.fatal ? `out ${date(c.year.broke)}` : `left ${Math.round(c.year.min_room)}`} | ${c.proposal.story.text}`);
    for (const q of x.refused) console.log(`   refused ${q.reason}: ${String((q.said as any)?.cause).slice(0, 190)}`);
  } catch (error) { if (!missing.length) throw error; console.log(`== ${arg.model} ${arm} ${id}: waits for an answer`); }
}
put(file, JSON.stringify(out, null, 1) + '\n');
console.log(`${asked} asked here. ${missing.length ? 'Prompts without an answer:\n' + missing.join('\n') : 'Nothing missing.'}\n${file}`);
