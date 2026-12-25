// The exam of a hosted model, before anybody sees it: the same questions that the page will send, through the published function.
//   node api/exam.ts --url https://<name>.workers.dev --model gemma [--jobs cause,adversary] [--runs 2]
// It says how many answered, in how many seconds and what the engine makes of them, and leaves the causes in evidence/cause/answers/<model>/, where run.ts and blind.ts take them to the two blind readers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { adversary, causes, hosted, type Provider } from '../ai/src/index.ts';
const { values: arg } = parseArgs({ options: { url: { type: 'string' }, model: { type: 'string', default: 'hosted' }, jobs: { type: 'string', default: 'cause,adversary' }, runs: { type: 'string', default: '2' }, origin: { type: 'string', default: 'https://jaa708.github.io' }, out: { type: 'string', default: join(import.meta.dirname, '../evidence/cause/answers') }, pause: { type: 'string', default: '6' } } });
if (!arg.url) throw new Error('--url <address of the function>');
const core: any = await import(new URL('../core/src/index.ts', import.meta.url).href), { EXAMPLES, sales }: any = await import(new URL('../core/tests/helpers.ts', import.meta.url).href);
console.log('Is it on?', await (await fetch(arg.url)).text());
const wait = (s: number) => new Promise((ok) => setTimeout(ok, s * 1000)), seconds: number[] = [], table: string[] = [];
let asked = 0, failed = 0;
const door = hosted(arg.url, { allowed: ['company'], fetch: (u, i) => fetch(u, { ...i, headers: { ...i.headers, origin: arg.origin! } }) });
/** The function takes twelve requests of one visitor in a minute. */
const provider = (keep?: (text: string) => void): Provider => ({ ...door, async ask(m, o) {
  if (asked++ > 0) await wait(Number(arg.pause)); const t = Date.now();
  try { const text = await door.ask(m, o); seconds.push((Date.now() - t) / 1000); keep?.(text); return text; } catch (e) { failed++; console.log(`   no answer in ${((Date.now() - t) / 1000).toFixed(1)} s: ${(e as any).code} ${(e as Error).message}`); throw e; }
} });
for (let run = 1; run <= Number(arg.runs); run++) for (const e of EXAMPLES) {
  const id = e.file.replace('.json', ''), context = { channels: [], in_place: [], ...e.context }, focus = e.about?.focus ? { focus: e.about.focus } : {}, port = core.portFromCore(e.company, context, sales, focus);
  if (arg.jobs!.includes('cause')) {
    const from = core.runNow(e.company, context, { sales, years: 300, parts: ['average', 'years', 'blows'], ...focus });
    try {
      const x = await causes(e.company, context, port, from, provider((text) => { const at = join(arg.out!, arg.model! + (run > 1 ? `_${run}` : ''), 'one', id); mkdirSync(at, { recursive: true }); writeFileSync(join(at, '1.txt'), text); }));
      table.push(`cause ${run} ${id}: ${x.turns === 0 ? 'nothing to ask' : `${x.judged.length} played, ${x.judged.filter((c) => c.fatal).length} fatal alone, refused ${x.refused.map((r) => r.reason).join(', ') || 'none'}`}`);
      for (const c of x.judged) console.log(`   ${c.fatal ? 'FATAL' : 'through'} ${c.proposal.story.text}`);
    } catch { table.push(`cause ${run} ${id}: NO ANSWER`); }
    console.log(table.at(-1));
  }
  // one run of two rounds: a day of the free plan does not hold more, with everything else
  if (run === 1 && arg.jobs!.includes('adversary')) {
    try { const x = await adversary(e.company, context, port, provider(), { rounds: 2 }); table.push(`adversary ${id}: ${x.judged.length} judged, ${x.refused.length} refused`); } catch { table.push(`adversary ${id}: NO ANSWER`); }
    console.log(table.at(-1));
  }
}
seconds.sort((a, b) => a - b);
console.log(`\n${table.join('\n')}\n\n${arg.model}: ${asked} requests, ${failed} without an answer; seconds: middle ${seconds[seconds.length >> 1]?.toFixed(1)}, slowest ${seconds.at(-1)?.toFixed(1)}`);
