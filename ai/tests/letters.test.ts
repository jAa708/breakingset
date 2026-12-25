// The letters and the summary. A letter that asks for money tells a year that the money closes; it hides no debt, gives no date of a year that has not
// happened, and leaves a marked blank where something is not known. Whole, in English and in Spanish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BLANKS, buysOf, lettersFor, NOTE, notWritten, onMonday, summaryFor, type Closes, type ForLetters } from '../src/letters.ts';
import { EVENT_TYPES } from '../src/engine-port.ts';
import { emptyDraft, type WriteLang } from '../src/types.ts';
import { around, bought, dateIn, firstStep, holds, ifIt, lasting, money, named, nameOfBlow, ofOurs, percent, taxName } from '../src/words.ts';

const LANGS: WriteLang[] = ['en', 'es'], DATE = /\b\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)\b|\b\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/;
const fails = { events: [{ blow: 0, day: 30, size: 1, duration: 365, share: 0 }], hole: { from: 260, from_date: '18 September', recovers: null, recovers_date: null, deepest: 31000, dates: { first_short: { date: '18 September', missing: 4200 }, worst: { date: '26 December', missing: 31000 } }, waits: { from_date: '1 June', owner: 4000, machines: 0, tax_owed: 2350 } }, came: 466, came_of: 10000, came_as_hard: 40 };
const closes: Closes = { ...fails, with_plan: { lowest: 5200, owed: 48000, cash: 3100 } };
const base: ForLetters = {
  company: {
    name: 'Marsh Joinery', sector: 'manufacturing', currency: 'GBP', start_day: 0, revenue_per_day: 2600, season: new Array(12).fill(1), cash: 40000,
    customers: [{ id: 'hotel', name: 'Northgate Hotels', share: 0.45, pays_in_days: 60, crowd: false }, { id: 'rest', name: 'The others', share: 0.55, pays_in_days: 30, crowd: true }],
    suppliers: [{ id: 'wood', name: 'North Mill', cost_rate: 0.3, paid_in_days: 30, stops_share: 0.3, buffer_days: 14, replace_days: 21 }, { id: 'glue', name: 'Glue & Co', cost_rate: 0.05, paid_in_days: 30, stops_share: 0.1, buffer_days: 14, replace_days: 21 }], other_variable_rate: 0.05, payroll_month: 28000, rent_month: 3000, other_fixed_month: 5000, owner_month: 4000,
    loans: [{ id: 'van', balance: 21000, payment_month: 650, months_left: 34 }], line: { limit: 25000, drawn: 8000, rate_year: 0.09 }, can_cut: { payroll: 0.3, other: 0.3, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 },
  },
  context: { buys: { wood: 'oak boards' }, country: 'GB' },
  library: [{ id: 'customer_fails', type: 'customer_lost', target: 'hotel' }, { id: 'credit_cut', type: 'credit_cut', target: null }, { id: 'late_payment', type: 'customer_late', target: 'hotel' }, { id: 'sales_fall', type: 'demand_fall', target: null }],
  average: { ran_out_date: null, hole: null, bridge: null, repair: null, accounts: { sales: 949000, profit: 61000 } }, years: { of_100: 97, n: 10000, got_through: 9700, all_paid: 9110 }, why: { own: false, behind: [{ blow: null, share: 0.2 }, { blow: 0, share: 0.51 }] },
  blows: { main: 0, sets: [{ ...fails, bridge: null }] },
  plans: { plans: [{ items: [], price: 0, price_next: 0, kept_apart: null }, { items: [{ protection: 'credit_line', level: 3, what: '', monday: 'Ask your bank how much it would lend.', amount: 84300 }], price: 540, price_next: 540, kept_apart: null, back: 120, lost: 0, credit: { more: 59300, owed: 41000, interest_year: 3690 }, closes }] },
};
const late = { events: [{ blow: 2, day: 0, size: 47, duration: 365, share: 0 }, { blow: 1, day: 0, size: 1, duration: 365, share: 0 }], hole: { from: 59, from_date: '1 March', recovers: 152, recovers_date: '2 June', deepest: 56338 }, bridge: { amount: 62000, days: 93, from_date: '1 March', to_date: '2 June', ask: ['another-bank', 'supplier', 'customer'] as ('another-bank' | 'supplier' | 'customer')[] } };
const cut: ForLetters = { ...base, blows: { main: 0, sets: [late] } };
const normal: ForLetters = { ...base, average: { ...base.average!, ran_out_date: '20 February', hole: { from: 50, from_date: '20 February', recovers: 93, recovers_date: '4 April', deepest: 9000 }, bridge: { amount: 9900, days: 43, from_date: '20 February', to_date: '4 April', ask: ['bank', 'supplier'] } } };
const one = (r: ForLetters, plan: number, task: string, lang: WriteLang = 'en') => lettersFor(r, plan, { lang }).find((l) => l.task === task)!;
const planned = (r: ForLetters, more: object): ForLetters => ({ ...r, plans: { plans: [r.plans!.plans[0], { ...r.plans!.plans[1], ...more }] } });
const company = (more: object): ForLetters => ({ ...base, company: { ...base.company, ...more } });

test('F14: the letter for a credit tells the year that the plan closes, with what is left on its worst day; without one it is not written, and it is said why', () => {
  const t = one(base, 1, 'bank_credit_line').text;
  assert.match(t, /raising it to £84,300, to have it agreed before we need it\./); assert.match(t, /Our largest customer is 45% of our sales and usually owes us about £70,200\. If it closed without paying what it owes us, we would be short of money for the rest of that year: up to £31,000, tax included, even after cutting our own costs\. This has not happened\. In our test it came in 466 of 10,000 years, almost always weaker than this\. With £84,300 agreed beforehand every payment of that year would be made on its day, and on the worst one we would still have £5,200 within reach\. At the end of that year we would owe £48,000 on the line, with £3,100 in the bank\./);
  const none = planned(base, { closes: null }); assert.equal(one(none, 1, 'bank_credit_line'), undefined); const [n] = notWritten(none, 1); assert.equal(n.task, 'bank_credit_line'); assert.match(n.why, /we did not find a hard year that comes often enough and that this credit closes with every payment made on its day, on every date that we tried/); assert.match(notWritten(none, 1, { lang: 'es' })[0].why, /no encontramos un año difícil/);
  const short: ForLetters = { ...normal, plans: none.plans }; assert.match(notWritten(short, 1)[0].why, /your normal year is already short of money[\s\S]*The letter to use is the one about a bridge/); assert.ok(one(short, 1, 'bridge_bank')); assert.match(summaryFor(none, 1).text, /It buys time more than it solves/); assert.ok(!/buys time/.test(summaryFor(base, 1).text)); assert.deepEqual([notWritten(base, 1), notWritten(none, 0), notWritten(planned(base, { closes: undefined }), 1)], [[], [], []], 'a core that does not say it yet says nothing false');
  const still: ForLetters = { ...none, plans: { ...none.plans!, final: false } }; assert.match(notWritten(still, 1)[0].why, /is not ready: we are still trying every pair/); assert.match(notWritten(still, 1, { lang: 'es' })[0].why, /todavía estamos probando/); assert.ok(!/buys time|did not find/.test(summaryFor(still, 1).text + notWritten(still, 1)[0].why), 'while core tries pairs, nothing is said that is not known yet');
  const more = planned(base, { items: [...base.plans!.plans[1].items, { protection: 'supplier_terms', level: 2, what: 'x', monday: 'x', amount: null }] }); assert.match(one(more, 1, 'bank_credit_line').text, /With £84,300 agreed beforehand and the other steps that we want to take \(paying our large suppliers 15 days later\), every payment/, 'the years are those of the whole plan');
});
test('what came fewer than 10 times in 10,000 is said to be rare, never «0 of 10,000», and nothing of how strong it was', () => {
  const rare = (came: number, events = fails.events) => planned(base, { closes: { ...closes, events, came } }), two = [...fails.events, { blow: 3, day: 0, size: 0.2, duration: 90, share: 0 }];
  for (const came of [0, 9]) { const t = one(rare(came), 1, 'bank_credit_line').text, s = one(rare(came, two), 1, 'bank_credit_line', 'es').text; assert.match(t, /In our test it came in fewer than 10 of 10,000 years\./); assert.match(s, /las dos cosas pasaron juntas en menos de 10 de 10\.000 años\./); assert.ok(!/weaker|strong|fuerza|(?<![\d.,])\d (?:of|de) 10[.,]000/.test(t + s)); }
  assert.match(one({ ...rare(10), plans: { plans: rare(10).plans!.plans.map((p) => (p.closes ? { ...p, closes: { ...p.closes, came_as_hard: 0 } } : p)) } }, 1, 'bank_credit_line').text, /in 10 of 10,000 years, always weaker than this/);
});
test('how strong it was the times that it came is what the engine counted, with the rule of the page, and nothing when it is not known', () => {
  const says = (came_as_hard: number | undefined, lang: WriteLang = 'en') => one(planned(base, { closes: { ...closes, came: 1216, came_as_hard } }), 1, 'bank_credit_line', lang).text;
  for (const [hard, en, es] of [[1216, ', always as strong as this', ', siempre con la misma fuerza'], [0, ', always weaker than this', ', siempre con menos fuerza'], [121, ', almost always weaker than this', ', casi siempre con menos fuerza'], [122, ', and as strong as this in 122 of them', ', y en 122 de ellos con la misma fuerza'], [undefined, '', '']] as const) {
    assert.ok(says(hard).includes(`in 1,216 of 10,000 years${en}. `), String(hard)); assert.ok(says(hard, 'es').includes(`en 1.216 de 10.000 años${es}. `), String(hard));
  }
});
test('with loans, what it earns is said to be before paying them back; without them, not', () => {
  const lossOf = { ...base, average: { ...base.average!, accounts: { sales: 949000, profit: -12000 } } }, none = company({ loans: [] });
  assert.match(one(base, 1, 'bank_credit_line').text, /we earn about £61,000 before tax and before paying back what we borrowed\. Today/); assert.match(one(base, 1, 'bank_credit_line', 'es').text, /ganamos unos £61\.000 antes de impuestos y antes de devolver lo que nos prestaron\. Hoy/);
  assert.match(one(lossOf, 1, 'bank_credit_line').text, /we lose about £12,000 before tax and before paying back what we borrowed\. /); for (const lang of LANGS) assert.ok(!/paying back|devolver/.test(one(none, 1, 'bank_credit_line', lang).text));
});
test('a company without a name is a blank in the whole letter, in both languages', () => {
  for (const name of ['My company', 'Mi empresa', 'Your company', '', '  ']) for (const l of lettersFor(company({ name }), 1)) assert.ok(!/my company|your company(?!\])/i.test(l.text) && l.text.includes('[name of your company]'), l.text.slice(0, 200));
  const s = one(company({ name: 'My company' }), 1, 'bank_credit_line', 'es').text; assert.match(s, /Somos \[nombre de su empresa\] y trabajamos con ustedes/); assert.ok(!/My company/.test(s)); assert.match(one(company({ name: 'My company' }), 1, 'bank_credit_line').text, /We are \[name of your company\], and we have been with you/);
});
test('F15: a letter to a lender opens with what is good, says every debt and what is not counted, and the owner is warned', () => {
  const l = one(base, 1, 'bank_credit_line'), body = l.text.split('\n\n'); assert.match(body[2], /^We are Marsh Joinery, and we have been with you for \[how many\] years\. We sell about £949,000 a year, without VAT, and in a normal year we earn about £61,000 before tax and before paying back what we borrowed\. Today we have £40,000 in the bank\. We have tested the company against 10,000 possible years: as it is today it gets through 97 of every 100, and in 91 it does not miss a single payment\.$/);
  assert.match(l.text, /Today we have an overdraft of £25,000 with you, and we use £8,000 of it\./); assert.match(l.text, /Besides that, today we have: a loan of £650 a month, with 34 months left\. These figures are without VAT, and the payments of VAT and of wage taxes are not counted in them\./); assert.equal(l.warn, 'Your bank can also use this letter to review the overdraft that you have. Show it to your accountant first.');
  assert.match(one(cut, 0, 'bridge_bank').text, /What we owe or have agreed today: an overdraft of £25,000 with another bank, with £8,000 of it in use; a loan of £650 a month/, 'the new bank is told of the other one');
  const debts = { ...base, company: { ...base.company, line: { limit: 0, drawn: 0, rate_year: 0 }, loans: [] } }; assert.match(one(debts, 1, 'bank_credit_line').text, /ask about an overdraft of £84,300[\s\S]*Today we have no loans and no credit line\./); assert.match(one({ ...base, context: { ...base.context, taxes_owed: 5000 } }, 1, 'bank_credit_line').text, /£5,000 of taxes that we have collected and not paid yet/);
  assert.match(one({ ...base, average: { ...base.average!, accounts: { sales: 949000, profit: -12000 } } }, 1, 'bank_credit_line').text, /in a normal year we lose about £12,000 before tax/, 'a loss is not left out');
  for (const lang of LANGS) for (const x of lettersFor(cut, 1, { lang })) { const lends = /bank|finance/.test(x.task); assert.ok(x.check.startsWith(lang === 'en' ? 'Check that everything is true, and fill in the blanks' : 'Revise que todo sea cierto, y llene los espacios')); assert.equal(/serious consequences|consecuencias graves/.test(x.check), lends || x.task === 'insurance_quote'); if (lends) assert.match(x.warn!, /accountant first|contador/); assert.equal(x.draft, lang === 'en' ? null : 'Borrador: ninguna persona que hable español la ha revisado todavía.'); }
});
test('F16: no date of a year that has not happened; the hole of the normal year only says about when', () => {
  for (const r of [base, cut]) for (const lang of LANGS) for (const l of lettersFor(r, 1, { lang })) { assert.ok(!DATE.test(l.text), DATE.exec(l.text)?.[0]); if (/bridge_bank|credit_line|bridge_supplier/.test(l.task)) assert.match(l.text, /This has not happened|Esto no ha pasado/); }
  assert.match(one(cut, 0, 'bridge_bank').text, /a credit of £62,000 for about 3 months, to use only if it were ever needed\./);
  const t = one(normal, 0, 'bridge_bank').text; assert.ok(!DATE.test(t)); assert.match(t, /The reason is our normal year: our slow months leave us short from about the middle of February to the beginning of April, up to £9,000 on the worst day, tax included\./); assert.ok(!/has not happened|hard year|gets through/.test(t), 'that one does happen'); assert.match(one(normal, 0, 'bridge_bank', 'es').text, /desde mediados de febrero hasta comienzos de abril/);
  assert.deepEqual(['10 March', '11 March', '21 March'].map((d) => around(d, 'en')), ['the beginning of March', 'the middle of March', 'the end of March']); assert.match(summaryFor(base, 0).text, /on 18 September, with £4,200 missing\. On the worst day, 26 December, about £31,000 would be missing, tax included/, 'the owner does get them');
});
test('F17: when the letter tells another year than the page, the owner is told which and why', () => {
  assert.equal(one(base, 1, 'bank_credit_line').story, null); const r = planned(cut, {}), l = one(r, 1, 'bank_credit_line'); assert.equal(l.story, 'This letter tells another hard year than the one of the page: Northgate Hotels closing without paying. It is one that this amount closes, with every payment made on its day.'); assert.match(one(r, 1, 'bank_credit_line', 'es').story!, /^Esta carta cuenta otro año difícil que el de la página: que «Northgate Hotels» cierre sin pagar\./); assert.equal(one(cut, 0, 'bridge_bank').story, null);
});
test('F18: what is not known is a marked blank, and nobody gets two letters', () => {
  const t = one(base, 1, 'bank_credit_line').text; assert.deepEqual(t.match(BLANKS), ['[date]', '[name of your contact at the bank]', '[how many]', '[your name and position]', '[telephone]', '[company number]']);
  const terms = { items: [{ protection: 'supplier_terms', level: 2, what: 'Agree with your large suppliers to pay 15 days later', monday: 'x', amount: null }], credit: null }, all = planned(company({ suppliers: [{ ...base.company.suppliers[0], name: 'Your suppliers' }] }), terms);
  assert.match(one(planned(base, terms), 1, 'supplier_longer_terms').text, /Dear North Mill,\n\nWe buy about £23,700 a month from you, and today we pay in 30 days[\s\S]*would 45 days be possible\?\n\nIn return we can offer you \[what you can offer/); assert.match(one(all, 1, 'supplier_longer_terms').text, /Dear \[name\],\n\nWe buy about \[what you buy from them\] a month from you, and today we pay in \[how many\] days/); assert.match(one(all, 1, 'supplier_longer_terms', 'es').text, /Les compramos cerca de \[lo que le compra a este proveedor\] al mes/);
  assert.equal(one(all, 1, 'bridge_supplier'), undefined, 'of a line that stands for several nobody knows whether it sells enough');
  const both: ForLetters = { ...normal, plans: base.plans }; assert.ok(one(both, 1, 'bank_credit_line')); assert.equal(one(both, 1, 'bridge_bank'), undefined, 'one bank, one letter: the one of the plan'); assert.ok(one(both, 0, 'bridge_bank'));
  assert.ok(one(planned(cut, {}), 1, 'bank_credit_line') && one(planned(cut, {}), 1, 'bridge_bank'), 'another bank is another one'); assert.ok(one(cut, 0, 'customer_on_time')); assert.equal(one(cut, 0, 'bridge_customer'), undefined, 'that customer already gets one');
  const soon = { ...cut, company: { ...cut.company, customers: [{ ...cut.company.customers[0], pays_in_days: 34, share: 0.9 }, cut.company.customers[1]] } }; assert.match(one(soon, 0, 'bridge_customer').warn!, /Think twice/);
});
test('F19: the letter to the largest customer that pays late, and one free thing for Monday under each fear', () => {
  assert.match(one(base, 0, 'customer_on_time').text, /Dear Northgate Hotels,\n\nThank you for working with us\. Today you pay our invoices in about 60 days[\s\S]*to pay at 30 days, or to pay \[a half\] on delivery and the rest as until now\. Which one would be easier for you\?/); assert.match(one(base, 0, 'customer_on_time', 'es').text, /pagar a 30 días, o pagar \[la mitad\] a la entrega/);
  for (const d of [0, 30, 35]) assert.equal(one(company({ customers: [{ ...base.company.customers[0], pays_in_days: d }, base.company.customers[1]] }), 0, 'customer_on_time'), undefined, `${d} days`);
  const off = planned(base, { items: [{ protection: 'faster_collection', level: 1, what: '2% off for invoices paid in 10 days; half of them take it', monday: 'x', amount: null }], credit: null }); assert.equal(one(off, 1, 'customer_on_time'), undefined); assert.match(one(off, 1, 'customer_shorter_terms').text, /Would 10 days be possible for the next orders\? We could take 2% off/);
  for (const type of EVENT_TYPES) for (const lang of LANGS) assert.ok(onMonday(type, lang).length > 30 && /\.$/.test(onMonday(type, lang)), `${type} ${lang}`); assert.match(onMonday('customer_late'), /letter that asks for payment at 30 days, or a part on delivery/);
});
test('F20: the tax that waited is not in any letter; the owner is told to pay it first', () => { for (const lang of LANGS) for (const l of lettersFor(base, 1, { lang })) assert.ok(!/2[.,]350/.test(l.text)); assert.match(summaryFor(base, 0).text, /£2,350 of tax would have waited: pay it first, as soon as there is money again\./); });
test('the bank that cuts the line is not the one that is asked for the bridge', () => {
  const l = one(cut, 0, 'bridge_bank'); assert.equal(l.title, 'To another bank, about a bridge'); assert.match(l.warn!, /not to the one that gives you the credit line today/); assert.ok(!/we have been with you/.test(l.text)); assert.match(l.text, /our bank cancelled our overdraft/); assert.match(one({ ...cut, company: { ...cut.company, currency: 'EUR' }, context: { country: 'ES' } }, 0, 'bridge_bank').text, /our bank cancelled our credit line/); assert.match(l.text, /After that time we would have money of our own again to pay it back\. The amount is our estimate, before your fees and interest\./);
  assert.equal(one({ ...cut, blows: { main: 0, sets: [{ ...late, bridge: { ...late.bridge, ask: undefined } }] } }, 0, 'bridge_bank').title, 'To another bank, about a bridge', 'also when core does not say whom to ask'); assert.equal(one(normal, 0, 'bridge_bank').title, 'To the bank, about a bridge');
});
test('F14: the amount of a bridge covers the whole hole, and the letter says that it counts on the cuts of that year', () => {
  const waits = { from_date: '30 May', owner: 1, machines: 0, tax_owed: 0 }, r: ForLetters = { ...cut, blows: { main: 0, sets: [{ ...late, hole: { ...late.hole, waits } }] } };
  assert.match(one(r, 0, 'bridge_bank').text, /The amount counts on us cutting our own costs as early as in that test, and it is our estimate, before your fees and interest\./); assert.match(one(r, 0, 'bridge_bank', 'es').text, /recortemos nuestros propios costos tan pronto como en esa prueba/); assert.ok(!/cutting our own costs/.test(one(cut, 0, 'bridge_bank').text), 'no cuts, nothing to say');
});
test('names in a letter are nobody else’s business, and a description is not greeted by name', () => {
  for (const l of lettersFor(base, 1)) if (l.task !== 'customer_on_time') assert.ok(!/Northgate/.test(l.text), l.task);
  const s = (name: string) => planned(company({ suppliers: [{ ...base.company.suppliers[0], name }, base.company.suppliers[1]] }), { items: [{ protection: 'supplier_terms', level: 2, what: 'pay 15 days later', monday: 'x', amount: null }], credit: null });
  for (const name of ['The butcher', 'Timber yard', 'Los agricultores']) for (const lang of LANGS) assert.match(one(s(name), 1, 'supplier_longer_terms', lang).text, lang === 'en' ? /Dear \[name\],/ : /Estimados señores de \[nombre\]:/, name);
});
test('the summary: both counts, the real first cause, dates, the debt before its price, «most» only when it is so, and where to start', () => {
  const t = summaryFor(base, 1).text; assert.match(t, /gets through 97 of 100 simulated years, and in 91 it does not miss a single payment\. In the others that it gets through it misses some, never for ten days in a row\./); assert.match(t, /most often behind the years in which it runs out of cash is Northgate Hotels closing without paying: 51% of them\. After that comes weak sales, without any blow: 20%/);
  assert.match(t, /The plan: a larger credit line, agreed in advance\. It means £59,300 more credit, if your bank says yes\. In most of the years that it saves you end the year owing money, about £41,000 on average, with about £3,690 a year of interest\. It costs about £540 in the first year\. These are published prices/); assert.match(t, /Where to start: ask your bank how much it would lend\./); assert.ok(!/on the screen/.test(t), 'it is printed too');
  for (const [credit, en, es] of [[{ owed_years: 41 }, 'some', 'algunos'], [{ owed_years: 223 }, 'most', 'la mayoría'], [{ owed_years: 1, usually: true }, 'most', 'la mayoría']] as [object, string, string][]) { const r = planned(base, { back: 228, saved_short: 76, late: 41, ready_in: 45, credit: { more: 1, owed: 5, ...credit } }); assert.match(summaryFor(r, 1).text, new RegExp(`In ${en} of the years that it saves you end the year owing`)); assert.match(summaryFor(r, 1, { lang: 'es' }).text, new RegExp(`En ${es} de los años que salva`)); assert.match(summaryFor(r, 1).text, /76 still miss a payment on some day\. It takes about 45 days to have it: 41 more would run short before that/); }
  assert.ok(!/The plan/.test(summaryFor({ ...base, plans: null }, null).text), 'before there are plans'); assert.match(summaryFor(cut, 0).text, /A bridge of about £62,000 from 1 March to 2 June, before fees and interest, would close that hole/); for (const lang of LANGS) assert.equal(summaryFor(base, 1, { lang }).note, NOTE[lang]);
  const small = (missing: number, recovers: number | null = null): ForLetters => ({ ...base, blows: { main: 0, sets: [{ ...fails, bridge: null, hole: { ...fails.hole, recovers, recovers_date: recovers === null ? null : '31 December', dates: { first_short: { date: '30 April', missing }, worst: { date: '30 May', missing: 61300 } } } }] } });
  assert.match(summaryFor(small(483), 0).text, /you would be short of money from 30 April, and on the worst day, 30 May, about £61,300 would be missing, tax included\./); assert.match(summaryFor(small(6200, 364), 0, { lang: 'es' }).text, /Solo en los últimos días del año volvería a tener dinero propio/);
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
  assert.deepEqual([lasting(45, 'en'), lasting(1, 'es'), lasting(61, 'es'), lasting(365, 'en')], ['for 45 days', 'durante 1 día', 'durante unos 2 meses', 'for the rest of the year']); assert.deepEqual([taxName('GBP', 'en'), taxName('NZD', 'en'), taxName('USD', 'en'), taxName('MXN', 'es')], ['VAT', 'GST', 'sales tax', 'IVA']);
});
test('what each supplier sells goes to the context by its id', () => {
  const n = { v: 1, unit: 'month' as const, quote: '1' };
  assert.deepEqual(buysOf({ ...emptyDraft(), suppliers: [{ name: 'North Mill', what: 'flour', amount: n }, { name: 'Ice Co', amount: n }] }, { suppliers: [{ id: 's1', name: 'North Mill' }, { id: 's2', name: 'Ice Co' }, { id: 'rest', name: 'Other suppliers' }] }), { s1: 'flour' });
});

// ---- with the real core -----------------------------------------------------------------------------------------------------------------

const here = new URL('../../core/src/index.ts', import.meta.url), skip = existsSync(here) ? false : 'core is not in this copy';
const ENGLISH = /(?<![\p{L}])(?:the|and|of|with|your|our|you|we|to|for|from|days?|years?|months?|largest|customers?|suppliers?|bank|pays?|sales|dearer|leaves|closed|falls)(?![\p{L}])/iu, SPANISH = /(?<![\p{L}])(?:el|los|las|del|que|con|para|su|sus|nuestr[oa]s?|día|días|año|ventas|banco|cliente|proveedor)(?![\p{L}])/iu;
test('the six examples and seven companies of the judges and a visitor: every text is whole and in one language, and no letter for a credit before every pair is tried', { skip }, async () => {
  const core: any = await import(here.href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href), judges = JSON.parse(readFileSync(new URL('./judges-companies.json', import.meta.url), 'utf8')); let waiting = 0, read = 0;
  for (const e of [...EXAMPLES, ...judges]) {
    // every word of the names and purchases of an example that is not a Spanish word too («a» is one: it cannot be looked for)
    const own = EXAMPLES.includes(e) ? [...e.company.customers, ...e.company.suppliers, ...(e.context?.channels ?? [])].map((x: any) => x.name).concat(Object.values(e.context?.buys ?? {}) as string[]) : [];
    for (const n of own) assert.ok(!named(n, 'es').startsWith('«') && bought(n, 'es') !== n, `${e.file}: «${n}» has no Spanish`);
    const theirs = new RegExp(`(?<!\\p{L})(?:${[...new Set(own.flatMap((n: string) => n.toLowerCase().split(/[^\p{L}]+/u)).filter((w: string) => w.length > 1 && !['an', 'its', 'in', 'web', 'diesel', 'hospital'].includes(w)))].join('|') || 'of'}|an|its|in|of|web)(?!\\p{L})`, 'iu');
    const o = { sales, years: 300, search: 'first', ...(e.about?.focus ? { focus: e.about.focus } : {}) }, r = { ...core.runNow(e.company, e.context ?? {}, { ...o, parts: ['average', 'years', 'blows', 'plans', 'why'] }), company: e.company, context: e.context ?? {} }, P = r.plans;
    const main = r.blows.main === null ? null : r.blows.sets[r.blows.main], gap = r.average.hole ? r.average : main; if (gap?.bridge) assert.ok(gap.bridge.amount >= Math.max(...gap.hole.missing), `${e.file}: the bridge covers its worst day`);
    for (const at of new Set<number>([0, ...P.slider])) {
      const p = P.plans[at], asks = p.items.some((i: any) => i.protection === 'credit_line');
      if (asks) {
        waiting++; if (p.closes === null) { assert.equal(one(r, at, 'bank_credit_line'), undefined); if (!r.average.hole) assert.match(notWritten(r, at)[0].why, /still trying every pair/); }
      }
      for (const lang of LANGS) for (const { text, task, story } of [...lettersFor(r, at, { lang }), { ...summaryFor(r, at, { lang }), task: 'summary', story: null }]) {
        const what = `${e.file} ${lang} plan ${at} ${task}:\n${text}`, body = `${text}\n${story ?? ''}`.replaceAll(e.company.name, '').replace(/«[^»]*»/g, ''); read++;
        assert.ok(!/undefined|NaN|null|Infinity|\{\{|\s{3}|\.\.|,,|\( |: ;|;\s*\./.test(body), what); if (own.length || lang === 'en') assert.ok(!(lang === 'es' ? ENGLISH : SPANISH).test(body), `${(lang === 'es' ? ENGLISH : SPANISH).exec(body)?.[0]} in ${what}`); if (lang === 'es' && own.length) assert.ok(!theirs.test(body), `${theirs.exec(body)?.[0]} in ${what}`);
        if (task !== 'summary') { assert.ok(!DATE.test(body), what); assert.ok(BLANKS.test(text), what); BLANKS.lastIndex = 0; assert.ok(text.split(/\s+/).length < 340, `${text.split(/\s+/).length} words: ${what}`); }
        if (lang === 'es') assert.ok(!/\d,\d{3}(?!\d)/.test(body) || ['MXN', 'USD'].includes(e.company.currency), what);
      }
      for (const i of p.items) for (const lang of LANGS) assert.ok(holds(i, lang) && firstStep(i, lang), `${lang} ${i.protection}`);
    }
  }
  assert.ok(waiting >= 8 && read > 120, `${waiting} plans with a credit, ${read} texts`);
});
test('F14 with the whole search: the year of each letter for a credit misses no payment with the plan, is not a rare one, and what is not written has its reason', { skip }, async () => {
  const core: any = await import(here.href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href), judges = JSON.parse(readFileSync(new URL('./judges-companies.json', import.meta.url), 'utf8')); let credits = 0, refused = 0; const strengths = new Set<string>();
  // the others are in letters-table.ts, that plays all of them with the 10,000 years of the page
  for (const e of [...EXAMPLES, ...judges].filter((x) => /cleaning|studio_ca|inn_pt|dental_lab/.test(x.file))) {
    const o = { sales, years: 2000, ...(e.about?.focus ? { focus: e.about.focus } : {}) }, r = { ...core.runNow(e.company, e.context ?? {}, { ...o, parts: ['average', 'years', 'blows', 'plans', 'why'] }), company: e.company, context: e.context ?? {} }, P = r.plans;
    for (const at of P.slider) {
      const p = P.plans[at]; if (!p.items.some((i: any) => i.protection === 'credit_line')) continue;
      const l = one(r, at, 'bank_credit_line'), why = notWritten(r, at); assert.equal(!!l, !!p.closes, `${e.file} plan ${at}`); assert.equal(why.length, p.closes ? 0 : 1); if (!p.closes) { refused++; assert.ok(why[0].why.length > 60 && !/still trying/.test(why[0].why)); continue; }
      credits++; const s = core.oneSet(e.company, e.context ?? {}, o, p.closes.events.map((x: any) => ({ blow: x.blow, day: x.day })), p.items.map((i: any) => ({ protection: i.protection, level: i.level })));
      assert.equal(s.hole.days, 0, `${e.file} plan ${at}: ${s.text}`); assert.ok(!p.closes.blows.some((b: number) => r.library[b].type === 'credit_cut')); assert.ok(p.closes.came >= p.closes.came_of / 1000, `${p.closes.came} of ${p.closes.came_of}`);
      // how strong it was: what the engine says of that same set, and never left out
      const set = r.blows.sets[p.closes.set], strong = /always as strong/.test(set.came_text) ? 'always as strong as this' : /almost always weaker/.test(set.came_text) ? 'almost always weaker than this' : /always weaker/.test(set.came_text) ? 'always weaker than this' : `as strong as this in ${set.came_as_hard.toLocaleString('en-US')} of them`; if (p.closes.came < 10) assert.ok(!/as strong|weaker/.test(l.text), l.text); else { assert.ok(l.text.includes(strong), `${strong} | ${set.came_text} | ${l.text}`); strengths.add(strong.replace(/\d[\d,]*/, 'N')); }
      for (const lang of LANGS) for (const x of lettersFor(r, at, { lang })) assert.ok(!/(?<![\d.,])\d (?:of|de) (?:2|10)[.,]000|My company/.test(x.text), x.text);
    }
  }
  assert.ok(credits >= 3 && refused >= 1, `${credits} letters, ${refused} not written`); assert.ok(strengths.size >= 1, [...strengths].join());
});
test('every blow and every protection of the library has its words in both languages, said by the company and to the owner', { skip }, async () => {
  const core: any = await import(here.href);
  for (const lang of LANGS) {
    for (const b of core.LIBRARY) for (const who of [null, 'X']) for (const voice of ['we', 'you'] as const) { const s = ifIt({ id: b.id, type: b.engine, who: who ?? (lang === 'en' ? 'a customer' : 'un cliente'), size: 0.3, duration: 60, share: 0.3, amount: 5000 }, voice, lang, 'EUR') + ' ' + nameOfBlow({ id: b.id, type: b.engine }, who, lang); assert.ok(s.length > 15 && !/undefined|null|NaN/.test(s) && !(lang === 'es' ? ENGLISH : SPANISH).test(s), s); if (voice === 'you') assert.ok(!(lang === 'en' ? /\b(?:our|we)\b/ : /nuestr|(?<!\p{L})nos(?!\p{L})|\p{L}mos(?!\p{L})/u).test(s), s); else assert.ok(!(lang === 'en' ? /\byour?\b/ : /(?<!\p{L})(?:le|su|sus)(?!\p{L})/u).test(s), s); }
    for (const p of core.PROTECTIONS) p.levels.forEach((l: any, i: number) => { const it = { protection: p.id, level: i + 1, what: l.what, monday: l.monday ?? p.monday }, said = holds(it, lang)!; assert.ok(said && firstStep(it, lang), `${lang} ${p.id}`); assert.ok(!(lang === 'en' ? /\byou(?:r|rself)?\b/ : /(?<!\p{L})(?:usted|su|sus|compra)(?!\p{L})/u).test(ofOurs(said, lang)), ofOurs(said, lang)); });
  }
});
