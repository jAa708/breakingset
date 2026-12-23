// M03: a real quote that proves another thing. The step after the reader can take away and mark, never add.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterReader } from '../src/after-reader.ts';
import { prepare, verifyDraft } from '../src/verify.ts';
import { flat } from '../measure.ts';
import { tableSource, wordsSource } from '../src/tables.ts';
import type { ReadResult, Source } from '../src/types.ts';

const num = (v: number, unit: string, quote: string, cell?: string) => ({ v, unit, quote, ...(cell ? { cell } : {}) });
const run = (raw: object, ...sources: Source[]) => { const alone: ReadResult = { ...verifyDraft(raw, prepare(sources)), calls: 1, by: 'x' }; return { alone, r: afterReader(alone, sources) }; };
const protection = (id: string, text: string, quote = text) => run({ existing_protections: [{ id, quote }] }, wordsSource(text));

test('the case of the review: insurance denied and sales taken for cash', () => {
  const { alone, r } = run({ existing_protections: [{ id: 'credit_insurance', quote: 'We have no credit insurance' }], cash: num(50000, 'money', 'Monthly sales are 50000') }, wordsSource('We have no credit insurance. Monthly sales are 50000. Cash is 1200.'));
  assert.equal(alone.draft.existing_protections.length, 1, 'the reader alone lets it through'); assert.equal(alone.draft.cash!.v, 50000);
  assert.equal(r.draft.existing_protections.length, 0); assert.equal(r.draft.cash, undefined);
  assert.deepEqual(r.doubts!.map((d) => [d.field, d.why, d.about, d.out]), [['credit_insurance', 'denied', undefined, true], ['cash', 'speaks-of-something-else', 'sales', true]]);
});

const NO: [string, string][] = [
  ['en', 'We never took credit insurance.'], ['en', 'Our credit insurance lapsed in March.'], ['en', 'We work without credit insurance.'], ['es', 'No tenemos seguro de crédito.'], ['es', 'El seguro de crédito lo cancelamos el año pasado.'], ['pt', 'Não temos seguro de crédito.'], ['pt', 'Trabalhamos sem seguro de crédito.'],
  ['fr', "Nous n'avons pas d'assurance crédit."], ['fr', 'Aucune assurance crédit chez nous.'], ['de', 'Wir haben keine Kreditversicherung.'], ['de', 'Die Kreditversicherung haben wir gekündigt.'], ['hi', 'Humne credit insurance nahi liya.'], ['hi', 'हमारे पास क्रेडिट बीमा नहीं है।'],
  ['en', 'We are thinking about credit insurance.'], ['en', 'A broker offered us credit insurance.'], ['es', 'Queremos tomar un seguro de crédito.'], ['pt', 'Gostaríamos de ter seguro de crédito.'], ['fr', 'Nous envisageons une assurance crédit.'], ['de', 'Wir möchten eine Kreditversicherung.'], ['hi', 'Humein credit insurance lena hai, soch rahe hain.'],
];
for (const [lang, text] of NO) test(`a protection denied or only planned does not count (${lang}): ${text}`, () => { const { r } = protection('credit_insurance', text); assert.equal(r.draft.existing_protections.length, 0); assert.ok(['denied', 'not-in-force'].includes(r.doubts![0].why)); });

const YES: [string, string, string][] = [
  ['credit_insurance', 'Our invoices are insured with a credit policy.', 'Our invoices are insured with a credit policy'], ['credit_insurance', 'Tenemos póliza de seguro de crédito con la aseguradora de siempre.', 'Tenemos póliza de seguro de crédito'], ['business_interruption', 'Temos seguro que cobre a paragem do negócio.', 'Temos seguro que cobre a paragem do negócio'],
  ['business_interruption', "L'assurance couvre l'arrêt de l'activité.", "L'assurance couvre l'arrêt de l'activité"], ['business_interruption', 'Eine Betriebsunterbrechungsversicherung läuft seit Jahren.', 'Eine Betriebsunterbrechungsversicherung läuft seit Jahren'], ['business_interruption', 'Aag aur kaam rukne ka beema humne le rakha hai.', 'kaam rukne ka beema'],
  ['second_supplier', 'We have a second mill for the same flour.', 'We have a second mill'], ['credit_insurance', 'We have no debts at all with anybody in this town or the next one, and our invoices have credit insurance.', 'our invoices have credit insurance'], ['business_interruption', 'The insurance pays us if we have to close.', 'The insurance pays us if we have to close'],
];
for (const [id, text, quote] of YES) test(`one in force stays: ${text.slice(0, 60)}`, () => { const { r } = protection(id, text, quote); assert.deepEqual(r.draft.existing_protections.map((p) => p.id), [id]); assert.deepEqual(r.doubts, []); });

test('backups are not a policy: they pay nothing', () => {
  for (const t of ['We have tested backups of our computers.', 'Hacemos copias de seguridad cada noche.', 'Nous avons des sauvegardes testées.', 'Wir haben geprüfte Sicherungen.']) { const { r } = protection('cyber_cover', t); assert.equal(r.draft.existing_protections.length, 0, t); assert.equal(r.doubts![0].why, 'copies-are-not-a-policy'); }
  assert.equal(protection('cyber_cover', 'We have cyber insurance and tested backups.').r.draft.existing_protections.length, 1);
});

const ELSEWHERE: [string, object, string][] = [
  ['Ventas del mes: 50.000. En caja hay 1.200.', { cash: num(50000, 'money', 'Ventas del mes: 50.000') }, 'cash'], ['The rent is 900 a month.', { payroll: num(900, 'month', 'The rent is 900 a month') }, 'payroll'], ['Os salários são 9.000 por mês.', { rent: num(9000, 'month', 'Os salários são 9.000 por mês') }, 'rent'],
  ['Le loyer est de 900 par mois.', { sales: num(900, 'month', 'Le loyer est de 900 par mois') }, 'sales'], ['Die Miete ist 900 im Monat.', { cash: num(900, 'money', 'Die Miete ist 900 im Monat') }, 'cash'], ['किराया नब्बे हजार महीना है।', { payroll: num(90000, 'month', 'किराया नब्बे हजार महीना है') }, 'payroll'],
];
for (const [text, raw, field] of ELSEWHERE) test(`a figure of another thing goes away: ${text} as ${field}`, () => { const { alone, r } = run(raw, wordsSource(text)); assert.ok(field in alone.draft); assert.ok(!(field in r.draft)); assert.equal(r.evidence[field], undefined); assert.equal(r.doubts![0].out, true); });

test('words that nobody would call by the name of the field stay as they are', () => {
  for (const [text, raw] of [['Meinen Leuten zahle ich 9.000 im Monat.', { payroll: num(9000, 'month', 'Meinen Leuten zahle ich 9.000 im Monat') }], ['There are 12,000 left to work with.', { cash: num(12000, 'money', 'There are 12,000 left to work with') }], ['The shop does 30,000 a month.', { sales: num(30000, 'month', 'The shop does 30,000 a month') }], ['Staff ko 2.4 lakh har mahine jaata hai.', { payroll: num(240000, 'month', 'Staff ko 2.4 lakh har mahine jaata hai') }]] as [string, object][]) {
    const { alone, r } = run(raw, wordsSource(text)); assert.deepEqual(r.draft, alone.draft, text); assert.deepEqual(r.doubts, []);
  }
});
test('in a table the label of the row decides', () => {
  const t = tableSource('book.csv', 'Item,Amount\nCost of sales,75000\nSales,100000\nWages,-8000\nRent,(900)\nCash,1200');
  const { r } = run({ sales: num(100000, 'month', '100000', 'B3'), rent: num(900, 'month', '900', 'B5'), payroll: num(8000, 'month', '8000', 'B4'), cash: num(1200, 'money', '1200', 'B6') }, t);
  assert.equal(r.draft.sales!.v, 100000); assert.equal(r.draft.cash!.v, 1200);
  assert.equal(r.draft.payroll, undefined, 'a negative figure is not turned into a positive one'); assert.equal(r.draft.rent, undefined); assert.deepEqual(r.doubts!.map((d) => d.why).sort(), ['negative', 'negative']);
  assert.equal(run({ cash: num(100000, 'money', '100000', 'B3') }, t).r.draft.cash, undefined, 'the cell of the sales is not cash');
});
test('an overdraft is not money in the bank', () => { const { alone, r } = run({ cash: num(4000, 'money', 'the account is at -4,000') }, wordsSource('Today the account is at -4,000.')); assert.equal(alone.draft.cash!.v, 4000); assert.equal(r.draft.cash, undefined); });
test('a range or a date is not a minus sign', () => { const { r } = run({ rent: num(900, 'month', 'rent - 900 a month') }, wordsSource('Our rent - 900 a month - went up.')); assert.equal(r.draft.rent!.v, 900); });
test('a customer whose amount goes away goes with it, and the evidence of the others keeps its place', () => {
  const text = 'Hotel Sol buys -20 % of what we sell. Bar Mar buys 30 % and pays in 15 days.';
  const { r } = run({ customers: [{ name: 'Hotel Sol', amount: num(20, 'percent', 'buys -20 %') }, { name: 'Bar Mar', amount: num(30, 'percent', 'buys 30 %'), pays_in: num(15, 'days', 'pays in 15 days') }] }, wordsSource(text));
  assert.deepEqual(r.draft.customers.map((c) => c.name), ['Bar Mar']); assert.equal(r.evidence['customers.0.amount'].number, '30 %'); assert.equal(r.evidence['customers.1.amount'], undefined);
});
test('it never adds and never changes: over 200 random readings, what is left was already there', () => {
  let seed = 3; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32, pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const text = 'Sales are 58k a month. Rent is 3,400 a month and wages are 9,000 a month. There are 12,000 in the bank. We have no cyber insurance. Bramble Inns buys a third.', parts = text.split(/(?<=\.) /);
  const any = () => num(pick([58000, 3400, 9000, 12000, 33]), pick(['month', 'money', 'percent']), pick(parts));
  let less = 0;
  for (let i = 0; i < 200; i++) {
    const { alone, r } = run({ sales: any(), cash: any(), rent: any(), payroll: any(), owner: any(), customers: [{ name: 'Bramble Inns', amount: any() }], existing_protections: [{ id: 'cyber_cover', quote: 'We have no cyber insurance' }] }, wordsSource(text));
    const before = flat(alone.draft as never), after = flat(r.draft as never);
    for (const [p, v] of after) assert.deepEqual(v, before.get(p), p);
    if (after.size < before.size) less++;
  }
  assert.ok(less > 100, String(less));
});
test('how many people work there travels with the evidence', () => {
  const { r } = run({}, wordsSource('We have 42 employees.')); assert.equal(r.people!.v, 42); assert.equal(r.evidence.people.v, 42);
});
