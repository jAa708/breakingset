// The table of PLAN.md, out of the files: what each model wrote (out/), and what the two readers said of it without knowing who wrote it (blind/all/).
//   node evidence/cause/count.ts [--list]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
const { values: arg } = parseArgs({ options: { dir: { type: 'string', default: process.env.CAUSE ?? import.meta.dirname }, list: { type: 'boolean' } } });
const at = (...p: string[]) => join(arg.dir!, ...p), parse = (t: string) => JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1));
type Row = { n: number; writer: string; arm: string; example: string; cause: string; fatal: boolean; gpt: boolean; opus: boolean; both: boolean };
const key = parse(readFileSync(at('blind/all/list.key.json'), 'utf8')), by = Object.fromEntries(['gpt', 'opus'].map((r) => [r, new Map<number, any>(parse(readFileSync(at(`blind/all/list.read_by_${r}.json`), 'utf8')).map((x: any) => [x.n, x]))]));
const yes = (r: string, n: number) => { const x = by[r].get(n); if (!x) throw new Error(`${r} did not read ${n}`); return x.happens === 'yes' && x.both === 'yes'; };
// what the engine of today says, and not what it said when the list for the readers was written
const outs = Object.fromEntries(['opus', 'gpt', 'qwen'].map((w) => [w, JSON.parse(readFileSync(at('out', w + '.json'), 'utf8'))])), fatalNow = new Set(Object.values<any>(outs).flatMap((o) => Object.values<any>(o.arms).flatMap((x) => Object.values<any>(x).flatMap((r) => r.judged.filter((c: any) => c.fatal).map((c: any) => c.cause)))));
const rows: Row[] = key.map((k: any) => ({ ...k, fatal: fatalNow.has(k.cause), gpt: yes('gpt', k.n), opus: yes('opus', k.n), both: yes('gpt', k.n) && yes('opus', k.n) })), n = (f: (r: Row) => unknown) => rows.filter(f).length;
console.log(`Calibration. Happened: ${n((r) => r.writer === 'happened')}, believed by GPT ${n((r) => r.writer === 'happened' && r.gpt)}, by Claude ${n((r) => r.writer === 'happened' && r.opus)}. False: ${n((r) => r.writer === 'false')}, believed by GPT ${n((r) => r.writer === 'false' && r.gpt)}, by Claude ${n((r) => r.writer === 'false' && r.opus)}.`);
console.log(`The readers disagree in ${n((r) => r.gpt !== r.opus)} of ${rows.length}: only Claude believes ${n((r) => r.opus && !r.gpt)}, only GPT ${n((r) => r.gpt && !r.opus)}.`);
const EX = ['transport', 'cleaning', 'restaurant', 'seller'];
console.log('\n| Model | Question | Example | Wrote | Refused by the rules | Played | Fatal alone | Fatal, believed by GPT | by Claude | **by both** |\n|---|---|---|---|---|---|---|---|---|---|');
const total: Record<string, number[]> = {};
for (const w of ['opus', 'gpt', 'qwen']) {
  const out = outs[w];
  for (const arm of ['one', 'again', 'turns']) for (const ex of EX) {
    const r = out.arms[arm]?.[ex]; if (!r || (w === 'qwen' && arm !== 'one')) continue;
    // the first question is the same in the three arms, and it is counted once
    const mine = r.judged.filter((c: any) => arm === 'one' || c.turn > 1).map((c: any) => ({ c, row: rows.find((x) => x.cause === c.cause && x.writer === w) })), refused = r.refused.length - (arm === 'one' ? 0 : out.arms.one[ex].refused.length);
    const lost = mine.filter((x: any) => !x.row); if (lost.length) throw new Error(`${w} ${arm} ${ex}: not read: ${lost[0].c.cause}`);
    const f = mine.filter((x: any) => x.c.fatal), v = [mine.length + refused, refused, mine.length, f.length, f.filter((x: any) => x.row.gpt).length, f.filter((x: any) => x.row.opus).length, f.filter((x: any) => x.row.both).length];
    console.log(`| ${w} | ${arm === 'one' ? 'first' : 'second, ' + arm} | ${ex} | ${v.join(' | ')} |`); const t = (total[`${w} ${arm === 'one' ? 'first question' : arm}`] ??= [0, 0, 0, 0, 0, 0, 0]); v.forEach((x, i) => (t[i] += x));
  }
}
for (const [k, v] of Object.entries(total)) console.log(`| ${k} | | all | ${v.join(' | ')} |`);
const wages = ['opus', 'gpt', 'qwen'].flatMap((w) => Object.values<any>(outs[w].arms.one).flatMap((r) => r.judged.filter((c: any) => c.legal_wage).map((c: any) => ({ w, fatal: c.fatal, both: rows.find((x) => x.cause === c.cause)?.both }))));
console.log(`\nWithout the exception of the legal minimum wage these go out: ${JSON.stringify(wages)}`);
console.log('Fatal and believed by both, by example:', JSON.stringify(Object.fromEntries(EX.map((ex) => [ex, n((r) => r.example === ex && r.fatal && r.both && !['happened', 'false'].includes(r.writer))]))));
if (existsSync(at('blind/first'))) for (const [w, r] of [['opus', 'gpt'], ['gpt', 'opus']]) { const k = parse(readFileSync(at('blind/first', w + '.key.json'), 'utf8')), a = parse(readFileSync(at('blind/first', `${w}.read_by_${r}.json`), 'utf8')), again = k.map((x: any) => [a.find((y: any) => y.n === x.n), rows.find((y) => y.cause === x.cause)]).filter((x: any) => x[1]); console.log(`First reading, ${w} read by ${r}: believed ${a.filter((x: any) => x.happens === 'yes' && x.both === 'yes').length} of ${a.length}; of the ${again.length} read twice by ${r}, the answer changed in ${again.filter(([x, y]: any) => (x.happens === 'yes' && x.both === 'yes') !== y[r]).length}`); }
if (arg.list) for (const r of rows.filter((x) => x.fatal)) console.log(`${r.both ? 'BOTH ' : r.opus ? 'claude' : r.gpt ? 'gpt' : 'none '} ${r.writer} ${r.arm} ${r.example} | ${r.cause} | GPT: ${by.gpt.get(r.n).why}`);
