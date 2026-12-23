// The letters and the summary: only what is so, in money, dates and reasons, whole in English and in Spanish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { lettersFor, NOTE, summaryFor, type ForLetters } from '../src/letters.ts';
import type { WriteLang } from '../src/types.ts';
import { bought, dateIn, firstStep, holds, ifIt, lasting, money, named, nameOfBlow, percent } from '../src/words.ts';

const LANGS: WriteLang[] = ['en', 'es'];
const base: ForLetters = {
  company: {
    name: 'Marsh Joinery', sector: 'manufacturing', currency: 'GBP', start_day: 0, revenue_per_day: 2600, season: new Array(12).fill(1), cash: 40000,
    customers: [{ id: 'hotel', name: 'Northgate Hotels', share: 0.45, pays_in_days: 60, crowd: false }, { id: 'rest', name: 'The others', share: 0.55, pays_in_days: 30, crowd: true }],
    suppliers: [{ id: 'wood', name: 'North Mill', cost_rate: 0.35, paid_in_days: 30, stops_share: 0.3, buffer_days: 14, replace_days: 21 }], other_variable_rate: 0.05, payroll_month: 28000, rent_month: 3000, other_fixed_month: 5000, owner_month: 4000,
    loans: [], line: { limit: 25000, drawn: 0, rate_year: 0.09 }, can_cut: { payroll: 0.3, other: 0.3, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 },
  },
  context: { buys: { wood: 'oak boards' } },
  library: [{ id: 'customer_fails', type: 'customer_lost', target: 'hotel' }, { id: 'credit_cut', type: 'credit_cut', target: null }, { id: 'late_payment', type: 'customer_late', target: 'hotel' }, { id: 'sales_fall', type: 'demand_fall', target: null }],
  average: { ran_out_date: null, hole: null, bridge: null, repair: null }, years: { of_100: 97, n: 10000 }, why: { own: false, behind: [{ blow: null, share: 0.2 }, { blow: 0, share: 0.51 }] },
  blows: { main: 0, sets: [{ events: [{ blow: 0, day: 30, size: 1, duration: 365, share: 0 }], hole: { days: 80, from_date: '18 September', recovers_date: null, deepest: 31000, dates: { first_short: { date: '18 September', missing: 4200 }, worst: { date: '26 December', missing: 31000 } } }, bridge: null }] },
  plans: { plans: [{ items: [], price: 0, price_next: 0, kept_apart: null }, { items: [{ protection: 'credit_line', level: 3, what: '', monday: 'Ask your bank how much it would lend.', amount: 84300 }], price: 540, price_next: 540, kept_apart: null, back: 120, lost: 0, credit: { more: 59300, owed: 41000, interest_year: 3690 } }] },
};
const cut: ForLetters = { ...base, average: { ...base.average! }, blows: { main: 0, sets: [{ events: [{ blow: 2, day: 0, size: 47, duration: 365, share: 0 }, { blow: 1, day: 0, size: 1, duration: 365, share: 0 }], hole: { days: 25, from_date: '1 March', recovers_date: '2 June', deepest: 56338 }, bridge: { amount: 62000, days: 93, from_date: '1 March', to_date: '2 June', ask: ['another-bank', 'supplier', 'customer'] } }] } };
const normal: ForLetters = { ...base, average: { ran_out_date: '20 February', hole: { days: 40, from_date: '20 February', recovers_date: '4 April', deepest: 9000 }, waits: { from_date: '1 March', owner: 4000, machines: 0, tax_owed: 2350 }, bridge: { amount: 9900, days: 43, from_date: '20 February', to_date: '4 April', ask: ['bank', 'supplier'] }, repair: null } };
const one = (r: ForLetters, plan: number, task: string, lang: WriteLang = 'en') => lettersFor(r, plan, { lang }).find((l) => l.task === task)!;

test('to the bank: the line of today, the amount wanted, the reason with its figures and dates, and what would still be owed', () => {
  const t = one(base, 1, 'bank_credit_line').text;
  assert.match(t, /Today we have a credit line of £25,000\. We would like to ask about raising it to £84,300/); assert.match(t, /Our largest customer is 45% of our sales and usually owes us about £70,200\. If it closed without paying what it owes us, the first payment that we could not make in full would be on 18 September, with £4,200 missing\. On the worst day, 26 December, about £31,000 would be missing\./);
  assert.match(t, /we would usually still owe about £41,000 at the end of the year/); assert.ok(!/Northgate/.test(t), 'the name of a customer is not for the bank'); assert.ok(!/of 100|simulated years|rest of the plan/.test(t));
  const s = one(base, 1, 'bank_credit_line', 'es').text; assert.match(s, /Hoy tenemos una línea de crédito de £25\.000\. Queremos preguntar si sería posible subirla a £84\.300/); assert.match(s, /Nuestro cliente más grande hace el 45 % de nuestras ventas y suele debernos unos £70\.200\. Si cerrara sin pagar lo que nos debe, el primer pago que no podríamos hacer completo sería el 18 de septiembre, y faltarían £4\.200/);
  const without = one({ ...base, company: { ...base.company, line: { limit: 0, drawn: 0, rate_year: 0 } } }, 1, 'bank_credit_line').text; assert.match(without, /We would like to ask about a credit line of £84,300/); assert.ok(!/Today we have/.test(without));
  assert.match(one({ ...base, company: { ...base.company, line: { limit: 25000, drawn: 8000, rate_year: 0 } } }, 1, 'bank_credit_line').text, /£25,000, and we are using £8,000 of it/);
});
test('a hole of the normal year is told as one, and never as something that is not expected', () => {
  for (const l of [...lettersFor(normal, 1), summaryFor(normal, 1)] as { text: string; task?: string }[]) if (l.task === undefined || /bank|bridge/.test(l.task)) { assert.match(l.text, /normal year/, l.text); assert.ok(!/hard year|not something that we expect|simulat(?:ion|ed) year that/.test(l.text.replace(/In the hard years that we tested[^.]*\./, '')), l.text); }
  const t = one(normal, 0, 'bridge_bank').text; assert.match(t, /The reason is our normal year, with our usual sales, and not an accident\. The first payment that we cannot make in full is on 20 February\. On the worst day about £9,000 is missing\. From 4 April we have money of our own again\. This assumes that costs are cut from 1 March, with £4,000 not paid to the owners and £2,350 of tax still owed/);
  const s = one(normal, 0, 'bridge_bank', 'es').text; assert.match(s, /La razón es nuestro año normal[\s\S]*El primer pago que no podemos hacer completo es el 20 de febrero/); assert.match(one(normal, 0, 'bridge_supplier').text, /In a normal year our sales are slow for a time, and we are short of money from 20 February to 4 April/);
  const losing: ForLetters = { ...normal, average: { ...normal.average!, hole: { ...normal.average!.hole!, recovers_date: null }, bridge: null, repair: { gap_month: 4100 } } }; assert.match(one(losing, 1, 'bank_credit_line').text, /about £4,100 more goes out than comes in every month\. A credit does not correct that by itself/);
});
test('the bank that cuts the line is not the one that is asked, neither for the bridge nor with that reason', () => {
  const l = one(cut, 0, 'bridge_bank'); assert.equal(l.title, 'To another bank, about a bridge'); assert.match(l.warn!, /not to the one that gives you the credit line today/); assert.match(l.text, /we do not want to depend only on the bank that gives us our credit line today/); assert.match(l.text, /If it paid us 47 days later than usual and, in the same year, our bank cancelled our credit line/);
  assert.equal(one({ ...cut, blows: { ...cut.blows!, sets: [{ ...cut.blows!.sets[0], bridge: { ...cut.blows!.sets[0].bridge!, ask: undefined } }] } }, 0, 'bridge_bank').title, 'To another bank, about a bridge', 'also when core does not say whom to ask');
  assert.ok(!/cancelled our credit line/.test(one(cut, 1, 'bank_credit_line').text)); assert.equal(one({ ...normal }, 0, 'bridge_bank').title, 'To the bank, about a bridge');
  const other: ForLetters = { ...cut, library: [...cut.library], blows: { main: 0, sets: [...cut.blows!.sets, ...base.blows!.sets] } }; assert.match(one(other, 1, 'bank_credit_line').text, /If it closed without paying/, 'another story of the company, that says nothing of the bank');
});
test('the owner is warned before writing to a customer or a supplier, and to check every letter', () => {
  const c = one(cut, 0, 'bridge_customer'); assert.match(c.warn!, /Think twice/); assert.ok(!/short|run out|47 days|missing/.test(c.text), 'the letter does not say that it would be left without money'); assert.match(one(cut, 0, 'bridge_supplier').warn!, /Think twice/);
  for (const lang of LANGS) for (const r of [base, cut, normal]) for (const l of lettersFor(r, 1, { lang })) { assert.ok(l.check.startsWith(lang === 'en' ? 'Check that everything is true before you sign it.' : 'Revise que todo sea cierto antes de firmarla.')); assert.equal(/serious consequences|consecuencias graves/.test(l.check), /bank|finance|insurance/.test(l.task)); assert.equal(l.draft, lang === 'en' ? null : 'Draft: have somebody who speaks Spanish read it.'); assert.ok(!l.text.includes(l.check)); }
});
test('33 and M15: nobody asks a customer that already pays in time, and a supplier paid before is not told the contrary', () => {
  const plan = (what: string, protection = 'faster_collection') => ({ plans: [base.plans!.plans[0], { items: [{ protection, level: 1, what, monday: 'x', amount: null }], price: 1, price_next: 1, kept_apart: null }] });
  const off = '2% off for invoices paid in 10 days; half of them take it', pays = (d: number): ForLetters => ({ ...base, company: { ...base.company, customers: [{ ...base.company.customers[0], pays_in_days: d }, base.company.customers[1]] }, plans: plan(off) });
  for (const lang of LANGS) for (const d of [0, 7, 10, 12]) assert.equal(one(pays(d), 1, 'customer_shorter_terms', lang), undefined, `${d} days`);
  assert.match(one(pays(60), 1, 'customer_shorter_terms').text, /^Dear Northgate Hotels,[\s\S]*about 60 days[\s\S]*Would 10 days be possible for the next orders\? We could take 2% off each invoice/);
  const later = 'Agree with your large suppliers to pay 15 days later', s = (d: number, name = 'North Mill'): ForLetters => ({ ...base, company: { ...base.company, suppliers: [{ ...base.company.suppliers[0], paid_in_days: d, name }] }, plans: plan(later, 'supplier_terms') });
  assert.match(one(s(30), 1, 'supplier_longer_terms').text, /^Dear North Mill,[\s\S]*today we pay in 30 days[\s\S]*would 45 days be possible/); assert.ok(!/\b15\b|\b0\b|-30/.test(one(s(-30), 1, 'supplier_longer_terms').text));
  for (const name of ['The butcher', 'Your suppliers', 'Timber yard', 'Forty farms', 'Los agricultores']) for (const lang of LANGS) assert.ok(one(s(30, name), 1, 'supplier_longer_terms', lang).text.startsWith(lang === 'en' ? 'Dear Sir or Madam,' : 'Estimados señores:'), name);
});
test('the summary: the real first cause, dates and not days, the plan with its debt beside its price, and where to start', () => {
  const t = summaryFor(base, 1).text; assert.match(t, /gets through 97 of 100 simulated years/); assert.match(t, /most often behind the years in which it runs out of cash is Northgate Hotels closing without paying: 51% of them\. After that comes weak sales, without any blow: 20%/); assert.match(t, /on 18 September, with £4,200 missing/); assert.ok(!/around day|day \d/.test(t));
  assert.match(t, /The plan on the screen: a larger credit line, agreed in advance\. It costs about £540 in the first year, and it needs your bank to agree to £59,300 more credit: in the years that it saves, you usually end the year owing about £41,000, with about £3,690 a year of interest\./); assert.match(t, /Of 10,000 simulated years, it saves 120\./); assert.match(t, /Where to start: ask your bank how much it would lend\./);
  assert.ok(!/The plan/.test(summaryFor(base, 0).text)); assert.ok(!/The plan/.test(summaryFor({ ...base, plans: null }, null).text), 'before there are plans'); assert.match(summaryFor(cut, 0).text, /A bridge of £62,000 from 1 March to 2 June would close that hole/);
  const s = summaryFor(base, 1, { lang: 'es' }).text; assert.match(s, /que «Northgate Hotels» cierre sin pagar \(51 % de ellos\)/, 'the name of a visitor, as it was written'); for (const lang of LANGS) assert.ok(summaryFor(base, 1, { lang }).note === NOTE[lang]);
});
test('a first shortfall under a tenth of the worst one is not a figure to give: only since when, and the worst day', () => {
  const small = (missing: number, recovers: number | null = null): ForLetters => ({ ...base, blows: { main: 0, sets: [{ ...base.blows!.sets[0], hole: { ...base.blows!.sets[0].hole, recovers, recovers_date: recovers === null ? null : '31 December', dates: { first_short: { date: '30 April', missing }, worst: { date: '30 May', missing: 61300 } } } }] } });
  const t = one(small(483), 1, 'bank_credit_line').text; assert.match(t, /If it closed without paying what it owes us, we would be short of money from 30 April, and on the worst day, 30 May, about £61,300 would be missing\. We would not recover before the end of the year\./); assert.ok(!/£483/.test(t));
  assert.match(one(small(483), 1, 'bank_credit_line', 'es').text, /Si cerrara sin pagar lo que nos debe, nos faltaría dinero desde el 30 de abril, y el peor día, el 30 de mayo, faltarían unos £61\.300\./);
  assert.match(one(small(6200), 1, 'bank_credit_line').text, /in full would be on 30 April, with £6,200 missing\. On the worst day, 30 May,/); assert.match(summaryFor(small(483), 1, { lang: 'es' }).text, /le faltaría dinero desde el 30 de abril/);
  assert.match(one(small(6200, 364), 1, 'bank_credit_line').text, /Only in the last days of the year would we have money of our own again/); assert.match(one(small(6200, 364), 1, 'bank_credit_line', 'es').text, /Solo en los últimos días del año volveríamos a tener dinero propio/);
});
test('names in Spanish: those of the examples in Spanish, those of a visitor as they were written, without the English article', () => {
  assert.deepEqual(['The supermarket', 'The Corner Shop', 'Harbour Hotel', 'El Mercadito', 'A Friend'].map((n) => named(n, 'es')), ['el supermercado', '«Corner Shop»', '«Harbour Hotel»', '«El Mercadito»', '«Friend»']); assert.equal(named('The supermarket', 'en'), 'the supermarket'); assert.deepEqual([bought('meat', 'es'), bought('oak boards', 'es'), bought('meat', 'en')], ['carne', 'oak boards', 'meat']);
  const e = (id: string, type: any, who: string) => ({ id, type, who, size: type === 'customer_late' ? 30 : 0.4, duration: 60, share: 0, amount: null });
  assert.equal(ifIt(e('x', 'demand_fall', 'los lectores'), 'you', 'es', 'CAD'), 'los lectores le compraran un 40 % menos durante unos 2 meses'); assert.equal(ifIt(e('x', 'input_price', 'el mercado'), 'you', 'es', 'MXN'), 'lo que compra al mercado costara un 40 % más'); assert.equal(ifIt(e('customer_fails', 'customer_lost', 'las setenta oficinas'), 'you', 'es', 'GBP'), 'las setenta oficinas cerraran sin pagar lo que le deben');
  assert.equal(nameOfBlow({ id: 'x', type: 'demand_fall' }, 'los comensales', 'es'), 'que los comensales compren menos'); assert.equal(nameOfBlow({ id: 'x', type: 'input_price' }, 'el proveedor de reactivos', 'es'), 'compras más caras al proveedor de reactivos');
});
test('figures and dates in the format of the language and of the currency', () => {
  assert.deepEqual([money(81200, 'EUR', 'en'), money(81200, 'EUR', 'es'), money(1250000, 'MXN', 'es'), money(84300000, 'COP', 'es'), money(7123, 'PLN', 'es')], ['€81,200', '€81.200', '$1,250,000', 'COP 84.300.000'.replace('COP ', money(1, 'COP', 'es').replace('1', '')), 'PLN 7.120']);
  assert.deepEqual([percent(0.45, 'en'), percent(0.45, 'es'), percent(0.004, 'es')], ['45%', '45 %', '0,4 %']); assert.deepEqual([dateIn('1 March', 'es'), dateIn('26 December', 'es'), dateIn('1 March', 'en')], ['1 de marzo', '26 de diciembre', '1 March']);
  assert.deepEqual([lasting(45, 'en'), lasting(1, 'es'), lasting(61, 'es'), lasting(365, 'en')], ['for 45 days', 'durante 1 día', 'durante unos 2 meses', 'for the rest of the year']);
});

// ---- with the real core -----------------------------------------------------------------------------------------------------------------

const here = new URL('../../core/src/index.ts', import.meta.url), skip = existsSync(here) ? false : 'core is not in this copy';
const ENGLISH = /(?<![\p{L}])(?:the|and|of|with|your|our|you|we|to|for|from|days?|years?|months?|largest|customers?|suppliers?|bank|pays?|sales|supermarket|library|fuel|company|dearer|leaves|closed|falls)(?![\p{L}])/iu, SPANISH = /(?<![\p{L}])(?:el|los|las|del|que|con|para|su|sus|nuestr[oa]s?|día|días|año|ventas|banco|cliente|proveedor)(?![\p{L}])/iu;
test('every letter and summary of the six examples: whole, in one language, with its figures and with the dates of its story', { skip }, async () => {
  const core: any = await import(here.href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href), seen = new Set<string>(); let read = 0;
  for (const e of EXAMPLES) {
    // every word of the names and purchases of this example that is not a Spanish word too («a» is one: it cannot be looked for)
    const own = [...e.company.customers, ...e.company.suppliers, ...(e.context?.channels ?? [])].map((x: any) => x.name).concat(Object.values(e.context?.buys ?? {}) as string[]);
    for (const n of own) assert.ok(!named(n, 'es').startsWith('«') && bought(n, 'es') !== n, `${e.file}: «${n}» has no Spanish`);
    const theirs = new RegExp(`(?<!\\p{L})(?:${[...new Set(own.flatMap((n: string) => n.toLowerCase().split(/[^\p{L}]+/u)).filter((w: string) => w.length > 1 && !['an', 'its', 'in', 'web', 'diesel', 'hospital'].includes(w)))].join('|')}|an|its|in|of|web)(?!\\p{L})`, 'iu');
    const r = { ...core.runNow(e.company, e.context, { sales, years: 400, search: 'first', parts: ['average', 'years', 'blows', 'plans', 'why'], ...(e.about?.focus ? { focus: e.about.focus } : {}) }), company: e.company, context: e.context ?? {} }, P = r.plans;
    for (const lang of LANGS) for (const at of new Set<number>([0, ...P.slider])) {
      const texts = [...lettersFor(r, at, { lang }), { ...summaryFor(r, at, { lang }), task: 'summary' }];
      for (const { text, task } of texts) {
        const what = `${e.file} ${lang} plan ${at} ${task}:\n${text}`, body = text.replaceAll(e.company.name, ''); seen.add(`${lang} ${task}`); read++;
        assert.ok(!/undefined|NaN|null|Infinity|\{\{|\s{3}|\.\.|,,|\( |: ;|;\s*\./.test(body), what); assert.ok(!(lang === 'es' ? ENGLISH : SPANISH).test(body.replace(/COP|PLN|NZD/g, '')), `${(lang === 'es' ? ENGLISH : SPANISH).exec(body)?.[0]} in ${what}`); if (lang === 'es') assert.ok(!theirs.test(body), `${theirs.exec(body)?.[0]} in ${what}`);
        if (task !== 'summary') assert.ok(!/ 100 |rest of the plan|resto del plan|not something that we expect/.test(body), what); if (lang === 'es') assert.ok(!/\d,\d{3}(?!\d)/.test(body) || ['MXN', 'USD'].includes(e.company.currency), what);
      }
      const set = r.blows.main === null ? null : r.blows.sets[r.blows.main], bank = texts.find((l) => l.task === 'bridge_bank');
      if (bank && !r.average.hole) { assert.ok(bank.text.includes(dateIn(set.bridge.from_date, lang)) && bank.text.includes(money(set.bridge.amount, e.company.currency, lang))); }
      for (const i of P.plans[at].items) { assert.ok(holds(i, lang), `${lang} ${i.protection}`); assert.ok(firstStep(i, lang), `${lang} ${i.protection}`); }
    }
  }
  assert.ok(read > 60, String(read)); for (const lang of LANGS) for (const t of ['summary', 'bank_credit_line', 'bridge_bank', 'bridge_supplier', 'supplier_longer_terms', 'insurance_quote']) assert.ok(seen.has(`${lang} ${t}`), `${lang} ${t}`);
});
test('every blow and every protection of the library has its words in both languages', { skip }, async () => {
  const core: any = await import(here.href);
  for (const lang of LANGS) {
    for (const b of core.LIBRARY) for (const who of [null, 'X']) for (const voice of ['we', 'you'] as const) { const s = ifIt({ id: b.id, type: b.engine, who: who ?? (lang === 'en' ? 'a customer' : 'un cliente'), size: 0.3, duration: 60, share: 0.3, amount: 5000 }, voice, lang, 'EUR') + ' ' + nameOfBlow({ id: b.id, type: b.engine }, who, lang); assert.ok(s.length > 15 && !/undefined|null|NaN/.test(s) && !(lang === 'es' ? ENGLISH : SPANISH).test(s), s); if (voice === 'you') assert.ok(!(lang === 'en' ? /\b(?:our|we)\b/ : /nuestr|(?<!\p{L})nos(?!\p{L})|\p{L}mos(?!\p{L})/u).test(s), s); else assert.ok(!(lang === 'en' ? /\byour?\b/ : /(?<!\p{L})(?:le|su|sus)(?!\p{L})/u).test(s), s); }
    for (const p of core.PROTECTIONS) p.levels.forEach((l: any, i: number) => { const it = { protection: p.id, level: i + 1, what: l.what, monday: l.monday ?? p.monday }; assert.ok(holds(it, lang) && firstStep(it, lang), `${lang} ${p.id}`); });
  }
});
