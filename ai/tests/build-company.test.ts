// The company of version 2: the doubts of the step after the reader, and the inputs that the reader does not fill.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_KEYS, buildCompany, forBuild, NEW_KEYS, type AnyKey, type BuildOptions } from '../src/build-company.ts';
import { nextField, QUESTIONS, readAnswer } from '../src/interviewer.ts';
import { read } from '../src/read.ts';
import { tableSource, wordsSource } from '../src/tables.ts';
import { emptyDraft, type Draft } from '../src/types.ts';
import { fakeEngine, scripted, SECTORS_FILE } from './helpers.ts';

const O: BuildOptions = { sectors: SECTORS_FILE, today: new Date(2026, 0, 10), currency: 'EUR' };
const num = (v: number, unit: any, quote = String(v)) => ({ v, unit, quote });
const D: Draft = { ...emptyDraft(), sector: 'food', sales: num(100000, 'month'), customers: [{ name: 'Hotel', amount: num(30, 'percent') }], suppliers: [{ name: 'Mill', amount: num(10000, 'month') }], line: { limit: num(20000, 'money') } };

test('H06: how many people work there arrives, also when the page hands over only three of the fields', async () => {
  const r = await read([wordsSource('We have 42 employees. Sales are 50,000 a month in EUR.')], scripted('{"sales":{"v":50000,"unit":"month","quote":"Sales are 50,000 a month"}}'));
  const three = { evidence: r.evidence, conflicts: r.conflicts, mentioned: r.mentioned };
  for (const given of [three, forBuild(r), JSON.parse(JSON.stringify(three))]) { const b = buildCompany(r.draft, { ...O, read: given }); assert.equal(b.context.people, 42); assert.equal(b.origins['context.people'].from, 'said'); }
});
test('M03: what was taken away is asked about, and pays nothing', async () => {
  const text = 'We have no credit insurance. Monthly sales are 50000. Cash is 1200.';
  const r = await read([wordsSource(text)], scripted(JSON.stringify({ existing_protections: [{ id: 'credit_insurance', quote: 'We have no credit insurance' }], cash: num(50000, 'money', 'Monthly sales are 50000') })), { again: false });
  const b = buildCompany(r.draft, { ...O, read: forBuild(r) });
  assert.equal(b.company.insurance.credit_cover, 0); assert.notEqual(b.company.cash, 50000); assert.equal(b.origins.cash.from, 'typical'); assert.deepEqual(b.context.in_place, []);
  assert.deepEqual(b.checks.filter((c) => c.id === 'doubt').map((c) => [c.fields[0], c.quotes![0]]), [['credit_insurance', 'We have no credit insurance'], ['cash', 'Monthly sales are 50000']]);
  assert.match(b.checks.find((c) => c.fields[0] === 'cash')!.text, /speaks of your sales, not of the cash you have/);
});
test('without a currency it asks, and the one chosen on the page is used', () => {
  assert.ok(buildCompany(D, { ...O, currency: undefined }).checks.some((c) => c.id === 'no-currency' && c.blocking)); assert.equal(buildCompany(D, O).company.currency, 'EUR');
  assert.equal(buildCompany({ ...D, currency: 'PLN' }, O).company.currency, 'PLN', 'what was said comes first');
});
test('A1: the new inputs are open until somebody answers, and nothing is made up for them', () => {
  const b = buildCompany(D, O);
  for (const k of NEW_KEYS) assert.ok(b.open.some((f) => f.key === k), k);
  assert.equal(b.company.tax_month, undefined); assert.equal(b.context.taxes_owed, undefined); assert.equal(b.context.equipment_year, undefined); assert.equal(b.company.suppliers[0].stock_days, undefined); assert.equal(b.company.customers[0].payroll_share, undefined);
  for (const f of b.open) assert.ok(Number.isFinite(f.low) && f.low <= f.typical && f.typical <= f.high, f.key);
});
test('each answer goes to its place, with the words of the person as its origin', () => {
  const said = (v: number) => ({ v, quote: `about ${v}` });
  const b = buildCompany(D, { ...O, answers: { tax_year: said(24000), taxes_owed: said(9000), stock_days: said(45), payroll_with_customer: said(0.4), line_drawn: said(26000), equipment_year: said(12000) } });
  assert.equal(b.company.tax_month, 2000); assert.equal(b.context.taxes_owed, 9000); assert.ok(b.company.suppliers.every((s) => s.stock_days === 45 && s.buffer_days === 45)); assert.equal(b.company.customers[0].payroll_share, 0.4); assert.equal(b.context.equipment_year, 12000);
  assert.equal(b.company.line.drawn, 26000); assert.equal(b.company.line.limit, 26000); assert.ok(b.checks.some((c) => c.id === 'drawn-over-limit'));
  for (const p of ['tax_month', 'context.taxes_owed', 'suppliers.0.stock_days', 'customers.0.payroll_share', 'line.drawn', 'context.equipment_year']) assert.equal(b.origins[p].from, 'said', p);
  assert.ok(!b.open.some((f) => (NEW_KEYS as readonly string[]).includes(f.key)));
});
test('it does not ask what makes no sense for the company', () => {
  const open = (d: Draft) => buildCompany(d, O).open.map((f) => f.key);
  assert.ok(!open({ ...D, customers: [] }).includes('payroll_with_customer'), 'no large customer'); assert.ok(!open({ ...D, line: undefined }).includes('line_drawn'), 'no credit line'); assert.ok(!open({ ...D, line: { limit: num(20000, 'money'), drawn: num(500, 'money') } }).includes('line_drawn'), 'already said');
});
test('C6: a new input is asked when it is the one that moves the result', async () => {
  const engine = { ...fakeEngine, survival: (c: any) => 0.5 - 0.3 * ((c.tax_month ?? 1000) / 4000) };
  assert.equal((await nextField(D, O, engine, { asked: [] }))!.key, 'tax_year');
});
test('questions and answers for the new inputs, in six languages', () => {
  for (const q of Object.values(QUESTIONS)) for (const k of ALL_KEYS as readonly AnyKey[]) assert.ok(q[k].length > 10, k);
  assert.match(QUESTIONS.en.payroll, /social security and taxes/);
  const v = (t: string, unit: any) => { const r = readAnswer(t, unit, 1000); return r.ok ? Math.round(r.answer.v * 100) / 100 : r.reason; };
  assert.equal(v('24,000', 'money_year'), 24000); assert.equal(v('2,000 a month', 'money_year'), 24000); assert.equal(v('ten percent of what we sell', 'money_year'), 36525); assert.equal(v('none', 'money_year'), 0); assert.equal(v('a third', 'share'), 0.33);
});
test('M04: the name of a file or of a sheet does not travel, and comes back here', async () => {
  const model = scripted('{"payroll":{"v":9000,"unit":"month","quote":"9000","cell":"B2"}}', '{}');
  const r = await read([wordsSource('See the tables, all in EUR.'), tableSource('Cierre privado.csv, Nómina', 'Item,Monthly\nWages,9000'), tableSource('Otro secreto.xlsx', 'Item,Monthly\nRent,900')], model);
  const sent = JSON.stringify(model.asked); assert.ok(!/privado|Nómina|secreto/.test(sent)); assert.match(sent, /table\.csv/); assert.match(sent, /table2\.csv/);
  assert.equal(r.evidence.payroll.source, 'Cierre privado.csv, Nómina'); assert.ok(r.unused.some((u) => u.source === 'Otro secreto.xlsx'));
});
