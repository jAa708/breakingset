// What the page shows of all this: evidence/cause/recorded.json, made from the raw answers and never by hand.
//   node evidence/cause/record.ts
// A cause goes on the page only if it is fatal alone for the engine, BOTH blind readers believed it, and a public page documents its link, whole or in part.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Source } from '../../ai/src/index.ts';
const dir = process.env.CAUSE ?? import.meta.dirname, at = (...p: string[]) => join(dir, ...p), parse = (t: string) => JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1));
const MODEL: Record<string, string> = { opus: 'Claude Opus 5.6', gpt: 'GPT-6.3 Astra', qwen: 'Qwen4-35B-A3B' };
const OCC = 'https://www.occ.treas.gov/publications-and-resources/publications/comptrollers-handbook/files/asset-based-lending/pub-ch-asset-based-lending.pdf';
const CHOSEN: { example: string; cause: string; source: Source }[] = [
  { example: 'transport', cause: 'A river floods the industrial estate', source: { standing: 'happened', says: 'In 2011, floods in Thailand put several large industrial estates under water, and several factories were closed.', lasted: 'For more than a month.', title: 'UN Trade and Development, case of the port of Laem Chabang', url: 'https://resilientmaritimelogistics.unctad.org/node/318' } },
  { example: 'transport', cause: 'The haulier', source: { standing: 'partly', says: 'Under one food-safety scheme, a critical finding suspends the certificate for up to six months, and most large food buyers are said to ask for a certificate like it.', but: 'We found no haulier that it happened to. The nearest case is a poultry plant in 2017: four supermarkets stopped its deliveries together, over hygiene, for some weeks.', title: 'TÜV NORD, rules of the FSSC 22000 scheme', url: 'https://www.tuev-nord.de/fileadmin/Content/TUEV_NORD_DE/zertifizierung/service_description/tuev-nord-cert-fssc-22000-version-6-service-description.pdf',
    also: [{ title: 'DNV, which sells the certificate, on who asks for it', url: 'https://www.dnv.com/ca/services-from-dnv/brcgs-global-standard-for-storage--distribution---service/' }, { title: 'Just Food, the poultry plant', url: 'https://www.just-food.com/news/under-scrutiny-2-sisters-poultry-plant-to-resume-production' }] } },
  { example: 'cleaning', cause: 'C1 moves to a new accounts system', source: { standing: 'rule', says: 'Bank supervisors in the United States say that an invoice normally stops counting for the bank when it is past due by three times its payment terms.', but: 'How many days your own bank allows is written in the contract of your credit line.', title: 'Office of the Comptroller of the Currency, handbook on asset-based lending', url: OCC } },
  { example: 'cleaning', cause: 'The legal minimum wage goes up', source: { standing: 'happened', says: "In a 2023 study for the United Kingdom's Low Pay Commission, a cleaning employer told how it lost sites after raising its prices to cover higher wages.", but: 'It is one interview, and it does not say how long it lasted.', title: 'National Institute of Economic and Social Research, for the Low Pay Commission', url: 'https://assets.publishing.service.gov.uk/media/65e709657bc329020bb8c2bc/NIESR_LPC_pay_setting_report_FINAL.pdf' } },
  { example: 'seller', cause: 'A fire destroys the lamp assembly line', source: { standing: 'happened', says: 'After the floods of 2011 in Thailand stopped its factories, a large maker of hard drives sold 45 % fewer than a year before, and its average price went from 47 to 69 dollars.', lasted: 'It expected the shortage to go on through the next year.', but: 'It was a flood and not a fire, and hard drives and not lamps.', title: 'Its report for the last quarter of 2011, filed with the regulator of the United States', url: 'https://www.sec.gov/Archives/edgar/data/0000106040/000119312512026854/d275388d10q.htm' } },
];
const key = parse(readFileSync(at('blind/all/list.key.json'), 'utf8')), readers = ['gpt', 'opus'].map((r) => new Map<number, any>(parse(readFileSync(at(`blind/all/list.read_by_${r}.json`), 'utf8')).map((x: any) => [x.n, x]))), believed = (n: number) => readers.every((r) => r.get(n).happens === 'yes' && r.get(n).both === 'yes');
const outs = Object.fromEntries(['opus', 'gpt', 'qwen'].map((m) => [m, JSON.parse(readFileSync(at('out', m + '.json'), 'utf8'))]));
/** What the engine of today says, and not what it said when the list for the readers was written. */
const fatalNow = new Set(Object.values(outs).flatMap((o: any) => Object.values<any>(o.arms).flatMap((a) => Object.values<any>(a).flatMap((r) => r.judged.filter((c: any) => c.fatal).map((c: any) => c.cause)))));
/** Every raw answer that enters the table: Qwen's second and third questions served only to look at the turns. */
const answers = (example: string) => ['opus', 'gpt', 'qwen'].flatMap((m) => (m === 'qwen' ? ['one'] : ['one', 'again', 'turns']).flatMap((arm) => { let files: string[] = []; try { files = readdirSync(at('answers', m, arm, example)); } catch { /* it was not asked */ } return files.map((f) => ({ m, arm, said: parse(readFileSync(at('answers', m, arm, example, f), 'utf8')) as any[] })); }));
const recorded: Record<string, object> = {};
for (const example of ['transport', 'cleaning', 'restaurant', 'seller', 'bookshop', 'laboratory']) {
  const all = answers(example), pairs = outs.opus.arms.one[example].pairs, mine = key.filter((k: any) => k.example === example && !['happened', 'false'].includes(k.writer)), isFatal = (k: any) => fatalNow.has(k.cause), good = mine.filter((k: any) => isFatal(k) && believed(k.n));
  const chosen = CHOSEN.filter((c) => c.example === example).map((c) => {
    const found = all.flatMap(({ m, said }) => said.filter((x) => x.cause.startsWith(c.cause)).map((x) => ({ m, x }))); if (found.length !== 1) throw new Error(`${found.length} causes begin like «${c.cause}»`);
    // the readers saw the names and the model wrote the labels: the words that both have in common say which one it is
    const start = c.cause.replace(/^C1 /, 'The hospital group ').slice(0, 30); if (!good.some((k: any) => k.writer === found[0].m && k.cause.replace(/^the/, 'The').startsWith(start))) throw new Error(`not fatal, or not believed by both: ${c.cause}`);
    return { ...found[0], source: c.source };
  });
  recorded[example] = {
    on: '2026-12-25', pairs, answers: chosen.length ? [JSON.stringify(chosen.map((c) => c.x))] : [], known: chosen.map((c) => ({ cause: c.x.cause.slice(0, 40), model: MODEL[c.m], source: c.source })),
    // for the sentence of the page: how many times it was asked, and what was left at each step
    counts: { questions: all.length, written: all.reduce((n, a) => n + a.said.length, 0), played: mine.length, fatal: mine.filter(isFatal).length, believed_by_both: good.length, shown: chosen.length },
    ...(pairs.length === 0 ? { nothing_to_ask: true } : chosen.length === 0 ? { none: 'The AI found no single cause that we would show here.' } : {}),
  };
}
writeFileSync(at('recorded.json'), JSON.stringify(recorded, null, 1) + '\n');
for (const [k, v] of Object.entries<any>(recorded)) console.log(k, JSON.stringify(v.counts), v.none ?? (v.nothing_to_ask ? 'nothing to ask' : v.known.map((x: any) => `${x.model}: ${x.cause}`).join(' | ')));
