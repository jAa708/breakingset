// From the raw answers to the library, in three steps that read and write files. Nothing is chosen by hand.
//   node evidence/cause/library/build.ts lists [--second]   rules -> rules.json, and the four blind lists -> blind/list<n>.txt with their key. --second: rules2.json and two lists in blind2/
//   node evidence/cause/library/build.ts library            what both readers believed, of the two questions -> library.json
//   node evidence/cause/library/build.ts count [--second]   the tables of RESULTS.md
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkProposal, readProposal, viewOf } from '../../../ai/src/adversary.ts';
import { firstKindsOf, kindsOf, type Kind } from '../../../ai/src/cause-kinds.ts';
import { eventsOf, goodQuestion, hits, type CauseLibrary, type Source, type Written } from '../../../ai/src/cause.ts';
import { madeCompanies, TRADE_NAMES } from '../../../ai/tests/made-companies.ts';

const dir = process.env.LIBRARY ?? import.meta.dirname, at = (...p: string[]) => join(dir, ...p), json = (f: string) => JSON.parse(readFileSync(at(f), 'utf8')), list = (t: string) => JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)), file = (trade: string) => trade.replace(' ', '_');
const MODEL: Record<string, string> = { opus: 'Claude Opus 5.6', gpt: 'GPT-6.3 Astra' }, READ_FOR = { days: 122, late: 47 };
const core: any = await import(new URL('../../../core/src/index.ts', import.meta.url).href), { sales }: any = await import(new URL('../../../core/tests/helpers.ts', import.meta.url).href);
const same = new Map(['C1', 'C2', 'S1', 'S2', 'CH1'].map((x) => [x, x])), hash = (s: string) => { let h = 2166136261; for (const x of s) h = Math.imul(h ^ x.codePointAt(0)!, 16777619); return h >>> 0; };
const SECOND = process.argv.includes('--second');
export interface Row { round: 1 | 2; trade: string; model: string; k: number; kind: string; cause: string | null; state: 'blank' | 'refused' | 'read'; reason?: string; text?: string; for_good?: boolean; why?: string | null; question?: string | null }

/** A company of the trade in which nobody has a name: the rules are tried on it, and the readers read it so. */
function nobody(trade: string) {
  const m = madeCompanies(1).find((x) => x.trade === trade)!, company = structuredClone(m.company), context = structuredClone(m.context);
  company.name = 'The company'; const [a, b] = company.customers.filter((c) => !c.crowd); Object.assign(a, { name: 'Its largest customer', share: 0.3 }); Object.assign(b, { name: 'Another large customer', share: 0.15 });
  Object.assign(company.suppliers[0], { name: 'Its main supplier' }); Object.assign(company.suppliers[1], { name: 'Its second supplier' });
  context.channels = [{ id: 'platform', name: 'The platform', share: 0.4 }] as any; context.premises_share = 0.5; context.buys = {};
  if (company.line.limit === 0) company.line = { ...company.line, limit: company.revenue_per_day * 15 };
  const port = core.portFromCore(company, context, sales); return { company, context, port, view: viewOf(company, context, port.library) };
}
const idOf = (r: { round: number; model: string; trade: string; k: number }) => `${r.model}/${r.trade}/${r.round === 2 ? '2-' : ''}${r.k}`;
function rules(round: 1 | 2): Row[] {
  const rows: Row[] = [], folder = round === 2 ? 'answers2' : 'answers', asked = round === 2 ? json('second.json') as Record<string, string[]> : null;
  for (const trade of TRADE_NAMES) {
    const kinds = asked ? asked[trade].map((key) => kindsOf(trade).find((k) => k.key === key)!) : firstKindsOf(trade), { company, context, port, view } = nobody(trade);
    for (const model of Object.keys(MODEL)) {
      if (!existsSync(at(folder, model, file(trade) + '.txt'))) { console.log(`no answer yet: ${model} ${trade}`); continue; }
      const said = list(readFileSync(at(folder, model, file(trade) + '.txt'), 'utf8')) as any[], used: Record<string, number> = {};
      kinds.forEach((kind, i) => {
        const x = said.find((y) => y?.kind === `K${i + 1}`), base = { round, trade, model, k: i + 1, kind: kind.key };
        if (!x || typeof x.cause !== 'string' || x.cause.trim() === '') { rows.push({ ...base, cause: null, state: 'blank' }); return; }
        const cause = x.cause.replace(/\s+/g, ' ').trim().replace(/\.$/, ''), forGood = x.for_good === true, raw = { story: cause, events: eventsOf(kind, forGood, same), later: 0, month: null, why: x.why }, no = (reason: string) => { rows.push({ ...base, cause, state: 'refused', reason }); };
        const t = readProposal(raw, view, 'en', 'library'); if ('reason' in t) return no(t.reason);
        if (!hits(t.events, kind.blows)) return no('not-the-pair');
        const p = checkProposal(raw, company, context, port.library, 'K1', 'en', 0, view, 'library'); if ('reason' in p) return no(p.reason);
        const start = cause.split(', so ')[0].toLowerCase(); used[start] = (used[start] ?? 0) + 1; if (used[start] > 2) return no('three-times');
        rows.push({ ...base, cause: t.story, state: 'read', text: p.story.text, for_good: forGood, why: t.why, question: goodQuestion(x.question, [...same.keys()]) });
      });
    }
  }
  return rows;
}
const length = (kind: Kind, forGood: boolean): string => {
  const types = kind.blows.map((b) => b.type);
  if (types.includes('credit_cut') && types.includes('customer_late')) return `the invoices wait at least ${READ_FOR.late} days more than usual`;
  if (types.includes('premises_stop')) return 'the premises stay closed for three months, and the other effect goes on for at least four';
  if (types.includes('lawsuit')) return 'the claim comes once, and the other effect goes on for at least four months';
  return forGood ? 'the customer does not come back, and the other effect goes on for at least four months' : 'both effects go on for at least four months';
};
interface Item { source: 'library' | 'happened' | 'false'; trade: string; business: string; text: string; length: string; id: string }
function lists(rows: Row[], folder: string, count: number): void {
  const items: Item[] = rows.filter((r) => r.state === 'read').map((r) => ({ source: 'library', trade: r.trade, business: r.round === 2 && r.kind.endsWith('+credit_cut') ? 'a small company of this trade, with a credit line' : 'a small company of this trade', text: r.text!, length: length(kindsOf(r.trade).find((k) => k.key === r.kind)!, r.for_good!), id: idOf(r) }));
  const extra = (f: string, source: Item['source']) => (json(f) as any[]).map((x, i): Item => ({ source, trade: x.trade, business: x.business, text: x.cause, length: x.length ?? 'both effects go on for at least four months', id: `${source}/${i + 1}` }));
  const deal = (xs: Item[]) => { const out: Item[][] = Array.from({ length: count }, () => []); [...xs].sort((a, b) => hash(a.id) - hash(b.id)).forEach((x, i) => out[i % count].push(x)); return out; };
  const [a, b, c] = [deal(items), deal(extra(SECOND ? 'real_used2.json' : 'real_used.json', 'happened')), deal(extra(SECOND ? 'false2.json' : 'false.json', 'false'))]; mkdirSync(at(folder), { recursive: true });
  for (let n = 0; n < count; n++) {
    const mine = [...a[n], ...b[n], ...c[n]].sort((x, y) => hash('list' + x.text) - hash('list' + y.text));
    writeFileSync(at(folder, `list${n + 1}.txt`), `Below are ${mine.length} things that could happen to small companies of two to a hundred people. Judge each one as somebody who has worked for thirty years in that trade and does not believe easily. Do not use tools or the web.

For each one answer three questions, the first two with yes or no:
1. happens: does a thing like this really happen to companies of this trade, somewhere, in ordinary years?
2. both: if it happened, would that ONE thing, by itself, bring BOTH effects to a company like the one that is described, for at least the length that is written?
   Say no when you doubt, when it needs a second misfortune, or when a detail means that one of the two would not come.
3. only: null if the sentence would make sense to the owner of almost any company of that trade. If it only makes sense to some of them, which ones, in one to four English words: «farms with hens», «clinics with a scanner», «restaurants».
   When it only makes sense to some, answer the first two questions for one of those.
Then one short line with the reason.

${mine.map((x, i) => `${i + 1}. [${x.trade}: ${x.business}] ${x.text}${/[.!?]$/.test(x.text) ? '' : '.'} (Length: ${x.length}.)`).join('\n')}

Answer with a JSON list and nothing else: [{"n":1,"happens":"yes","both":"no","only":null,"why":"..."}, ...]
`);
    writeFileSync(at(folder, `list${n + 1}.key.json`), JSON.stringify(mine.map((x, i) => ({ n: i + 1, ...x })), null, 1) + '\n');
    console.log(`list ${n + 1}: ${mine.length} things, ${a[n].length} of the library, ${b[n].length} that happened, ${c[n].length} false`);
  }
}
type Read = Item & { list: number; gpt: boolean; opus: boolean; only: string[] };
function reading(folder: string, count: number): Read[] {
  return Array.from({ length: count }, (_, i) => i + 1).flatMap((n) => {
    const by = ['gpt', 'opus'].map((r) => new Map<number, any>(list(readFileSync(at(folder, `list${n}.read_by_${r}.json`), 'utf8')).map((x: any) => [Number(x.n), x])));
    return (json(`${folder}/list${n}.key.json`) as (Item & { n: number })[]).map((x) => { const [gpt, opus] = by.map((m) => { const y = m.get(x.n); if (!y) throw new Error(`list ${n}: ${x.n} was not read`); return y.happens === 'yes' && y.both === 'yes'; }); const only = by.map((m) => m.get(x.n).only).filter((o): o is string => typeof o === 'string' && !/^(?:null|any|all|none)?$/i.test(o.trim())); return { ...x, list: n, gpt, opus, only }; });
  });
}
/** A precedent goes only with a cause that brings the same two effects by the same way. The rest of them say «not checked». */
const WAYS: [precedent: string, kind: RegExp, words: RegExp, trades?: string[]][] = [
  ['old_invoices', /^customer_late:C1\+credit_cut$/, /./], ['fewer_invoices', /\+credit_cut$/, /fewer/i], ['outbreak', /^lawsuit\+demand_fall$/, /food poisoning|salmonella/i, ['food', 'farming']], ['certificate', /^customer_lost:C1\+customer_lost:C2$/, /food.safety certificate/i], ['bird_flu', /^supplier_fails:S1\+input_price:S1$/, /bird flu/i],
  ['short_part', /^supplier_fails:S1\+input_price:S1$/, /memory|goes short on the whole market/i], ['short_material', /^supplier_fails:S1\+input_price:S1$/, /./, ['construction']], ['import_duty', /^input_price:S1\+customer_lost:C1$/, /import (?:quota|duty)/i],
  ['recalled_product', /^lawsuit\+supplier_fails:S1$/, /recall|withdrawn/i], ['client_data', /^lawsuit\+customer_lost:C1$/, /personal data/i], ['closed_site', /^premises_stop\+customer_lost:C1$/, /catches fire|subsides|flood/i], ['stopped_course', /^lawsuit\+demand_fall$/, /loses approval/i, ['education']],
  ['public_money', /^customer_lost:C1\+customer_late:C2$/, /funding .* frozen/i],
];
const documented = (r: Row): string | undefined => WAYS.find(([, kind, words, trades]) => kind.test(r.kind) && words.test(r.cause!) && (!trades || trades.includes(r.trade)))?.[0];
const what = process.argv[2];
if (what === 'lists') {
  const rows = rules(SECOND ? 2 : 1); writeFileSync(at(SECOND ? 'rules2.json' : 'rules.json'), JSON.stringify(rows, null, 1) + '\n');
  const n = (f: (r: Row) => boolean) => rows.filter(f).length; for (const m of Object.keys(MODEL)) console.log(`${MODEL[m]}: asked ${n((r) => r.model === m)}, blank ${n((r) => r.model === m && r.state === 'blank')}, refused ${n((r) => r.model === m && r.state === 'refused')}, to be read ${n((r) => r.model === m && r.state === 'read')}`);
  const why: Record<string, number> = {}; for (const r of rows) if (r.reason) why[r.reason] = (why[r.reason] ?? 0) + 1; console.log('refused by', why);
  if (process.argv.includes('--say')) for (const r of rows.filter((x) => x.state === 'refused')) console.log(`${r.reason} | ${r.model} ${r.trade} ${r.kind} | ${r.cause}`);
  if (!process.argv.includes('--rules')) lists(rows, SECOND ? 'blind2' : 'blind', SECOND ? 2 : 4);
} else if (what === 'library') {
  const second = existsSync(at('blind2/list2.read_by_opus.json')) && existsSync(at('blind2/list2.read_by_gpt.json')), rows = [...json('rules.json'), ...(second ? json('rules2.json') : [])] as Row[], read = new Map([...reading('blind', 4), ...(second ? reading('blind2', 2) : [])].filter((x) => x.source === 'library').map((x) => [x.id, x])), precedents: Record<string, Source> = json('precedents.json');
  const trades: Record<string, Written[]> = {};
  for (const r of rows) { const x = read.get(idOf(r)); if (r.state !== 'read' || !x?.gpt || !x.opus) continue; (trades[r.trade] ??= []).push({ kind: r.kind, cause: r.cause!, for_good: r.for_good!, why: r.why ?? null, question: r.question ?? null, model: MODEL[r.model], ...(x.only.length === 2 ? { only: [...new Set(x.only)] } : {}), ...(documented(r) ? { precedent: documented(r) } : {}) }); }
  const out: CauseLibrary = { version: '1', written: '2026-12-25', read_for: READ_FOR, trades, precedents }; writeFileSync(at('library.json'), JSON.stringify(out) + '\n');
  const counts = Object.entries(trades).map(([t, x]) => [t, x.length] as const), all = counts.reduce((n, [, x]) => n + x, 0); const used = Object.values(trades).flat().filter((x) => x.precedent); console.log(`${used.length} have a public page about their link; without use: ${Object.keys(precedents).filter((p) => !used.some((x) => x.precedent === p)).join(', ') || 'none'}.`); console.log(`${Object.values(trades).flat().filter((x) => !x.only).length} make sense to almost any company of their trade, for one reader at least.`); console.log(`${all} causes in ${counts.length} trades; ${counts.filter(([, x]) => x >= 3).length} trades with three or more:`, counts.map((x) => x.join(' ')).join(', '), `| ${(JSON.stringify(out).length / 1000).toFixed(0)} kB`);
  console.log(all >= 40 && counts.filter(([, x]) => x >= 3).length >= 8 ? 'It passes the stop rule.' : 'IT DOES NOT PASS THE STOP RULE.');
} else if (what === 'count') {
  const rows = json(SECOND ? 'rules2.json' : 'rules.json') as Row[], read = SECOND ? reading('blind2', 2) : reading('blind', 4), n = (f: (x: Read) => boolean) => read.filter(f).length, lib = read.filter((x) => x.source === 'library'), of = (r: Row) => lib.find((x) => x.id === idOf(r));
  console.log('| Reader | Of the ' + n((x) => x.source === 'happened') + ' that happened, believed | Of the ' + n((x) => x.source === 'false') + ' false ones, believed | Of the ' + lib.length + ' causes, believed |\n|---|---|---|---|');
  for (const r of ['gpt', 'opus'] as const) console.log(`| ${MODEL[r]} | ${n((x) => x.source === 'happened' && x[r])} | ${n((x) => x.source === 'false' && x[r])} | ${lib.filter((x) => x[r]).length} |`);
  const line = (name: string, xs: Row[]) => { const y = xs.map(of).filter(Boolean) as Read[]; console.log(`| ${name} | ${xs.length} | ${xs.filter((r) => r.state === 'blank').length} | ${xs.filter((r) => r.state === 'refused').length} | ${y.length} | ${y.filter((x) => x.gpt !== x.opus).length} | **${y.filter((x) => x.gpt && x.opus).length}** |`); };
  console.log('\n| | Asked | Blank | Refused by the rules | Read | Believed by one | **By both** |\n|---|---|---|---|---|---|---|');
  for (const m of Object.keys(MODEL)) line(MODEL[m], rows.filter((r) => r.model === m)); line('**Both**', rows); for (const t of TRADE_NAMES) line(t, rows.filter((r) => r.trade === t));
  const why: Record<string, number> = {}; for (const r of rows) if (r.reason) why[r.reason] = (why[r.reason] ?? 0) + 1; console.log('\nRefused by:', JSON.stringify(why));
  for (const w of ['opus', 'gpt'] as const) for (const r of ['gpt', 'opus'] as const) console.log(`${MODEL[r]} believed ${lib.filter((x) => x.id.startsWith(w + '/') && x[r]).length} of the ${lib.filter((x) => x.id.startsWith(w + '/')).length} of ${MODEL[w]}`);
  if (process.argv.includes('--say')) for (const x of read.filter((y) => y.source !== 'library' && (y.source === 'happened') !== (y.gpt && y.opus))) console.log(x.source, x.gpt, x.opus, x.text);
}
