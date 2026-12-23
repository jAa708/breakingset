import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftToCompany, numberPaths, type BuildOptions } from '../src/draft-to-company.ts';
import { emptyDraft, type Draft, type Num, type Unit } from '../src/types.ts';
import { read } from '../src/reader.ts';
import { noAI } from '../src/providers.ts';
import { wordsSource } from '../src/tables.ts';
import { SECTORS } from '../src/verify.ts';
import { SECTORS_FILE } from './helpers.ts';

const O: BuildOptions = { sectors: SECTORS_FILE, today: new Date(2026, 11, 23) };
const n = (v: number, unit: Unit, quote = String(v)): Num => ({ v, unit, quote });
const draft = (d: Partial<Draft>): Draft => ({ ...emptyDraft(), ...d });
const near = (a: number, b: number, t = 1e-9) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

/** What the engine demands: finite, not negative, shares that add up to one, twelve months of mean one. */
function whole(d: Draft, options = O) {
  const b = draftToCompany(d, options);
  const c = b.company;
  for (const p of numberPaths(c, b.context)) assert.ok(b.origins[p], `the number ${p} has no origin`);
  JSON.stringify([c, b.context], (_k, x) => { if (typeof x === 'number') assert.ok(Number.isFinite(x) && x >= 0, 'finite and not negative'); return x; });
  near(c.customers.reduce((t, x) => t + x.share, 0), 1, 1e-6);
  assert.equal(c.season.length, 12); near(c.season.reduce((t, x) => t + x, 0) / 12, 1, 1e-9);
  assert.ok(c.start_day >= 0 && c.start_day <= 364 && Number.isInteger(c.start_day));
  assert.ok(c.revenue_per_day > 0 && c.suppliers.length > 0);
  for (const x of c.customers) assert.ok(Number.isInteger(x.pays_in_days));
  for (const x of c.suppliers) assert.ok(Number.isInteger(x.paid_in_days) && Number.isInteger(x.buffer_days) && x.stops_share <= 1);
  return b;
}

test('an empty Draft still gives a whole Company, all of it marked as typical', () => {
  const b = whole(emptyDraft());
  assert.ok(Object.values(b.origins).every((o) => o.from === 'typical'));
  assert.ok(b.checks.some((c) => c.id === 'no-amounts'), 'and says that the money means nothing yet');
});
test('without AI: the reader gives an empty Draft and the Company is whole', async () => {
  const r = await read([wordsSource('I repair bicycles. Rent is 750 a month in EUR.')], noAI());
  assert.equal(r.by, 'none'); assert.equal(r.calls, 0);
  whole(r.draft, { ...O, read: r });
  const b = whole(draft({ sector: 'repairs', rent: n(750, 'month') }), O);
  near(b.company.rent_month, 750);
  near(b.company.revenue_per_day * 30.4375, 750 / SECTORS_FILE.sectors.repairs.rent.typical, 1e-6);
  assert.match((b.origins.revenue_per_day as { source: string }).source, /worked out from your rent/);
});
test('every sector gives a whole Company that does not lose money by itself', () => {
  for (const sector of SECTORS) {
    const c = whole(draft({ sector, sales: n(90000, 'month') })).company;
    const costs = c.suppliers.reduce((t, s) => t + s.cost_rate, 0) + c.other_variable_rate + (c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month) / (c.revenue_per_day * 30.4375);
    assert.ok(costs < 1 && costs > 0.6, `${sector}: costs are ${costs.toFixed(3)} of sales`);
  }
});

test('periods become days, and a year is twelve months', () => {
  near(whole(draft({ sales: n(365.25, 'year') })).company.revenue_per_day, 1);
  near(whole(draft({ sales: n(30437.5, 'month') })).company.revenue_per_day, 1000);
  near(whole(draft({ sales: n(7000, 'week') })).company.revenue_per_day, 1000);
  near(whole(draft({ sales: n(91312.5, 'quarter') })).company.revenue_per_day, 1000);
  const c = whole(draft({ sales: n(120000, 'year'), payroll: n(36000, 'year'), rent: n(10, 'percent') })).company;
  near(c.payroll_month, 3000); near(c.rent_month, 1000);
});
test('customers: percent or money, the rest is the crowd', () => {
  const b = whole(draft({ sales: n(100000, 'month'), customers: [{ name: 'A', amount: n(20, 'percent'), pays_in: n(2, 'months') }, { name: 'B', amount: n(360000, 'year') }], small_customers: { pays_in: n(5, 'days') } }));
  const [a, second, crowd] = b.company.customers;
  near(a.share, 0.2); assert.equal(a.pays_in_days, 61); near(second.share, 0.3); near(crowd.share, 0.5);
  assert.equal(crowd.crowd, true); assert.equal(crowd.pays_in_days, 5);
  assert.equal(b.origins['customers.0.share'].from, 'said'); assert.equal(b.origins['customers.1.pays_in_days'].from, 'typical');
});
test('customers that add up to more than the sales: it asks, and the Company is still whole', () => {
  const b = whole(draft({ sales: n(100, 'month', '100 a month'), customers: [{ name: 'A', amount: n(70, 'percent', '70 %') }, { name: 'B', amount: n(50, 'percent', '50 %') }] }));
  const c = b.checks.find((x) => x.id === 'customers-over-sales')!;
  assert.equal(c.blocking, true); assert.match(c.text, /120 %/); assert.deepEqual(c.quotes, ['100 a month', '70 %', '50 %']);
  assert.equal(b.company.customers.some((x) => x.crowd), false);
});
test('no sales but money of customers: sales are never less than what they buy', () => {
  assert.ok(whole(draft({ customers: [{ name: 'A', amount: n(60000, 'month') }], rent: n(10, 'month') })).company.revenue_per_day * 30.4375 >= 60000 - 1e-6);
});
test('typical costs give way when what was said leaves no room, and say so', () => {
  const b = whole(draft({ sector: 'food', sales: n(10000, 'month'), payroll: n(6000, 'month'), rent: n(1500, 'month') }));
  const c = b.company;
  const costs = c.suppliers.reduce((t, s) => t + s.cost_rate, 0) + c.other_variable_rate + (c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month) / 10000;
  assert.ok(costs <= 0.96, `costs are ${costs}`);
  assert.match(String((b.origins.other_fixed_month as { note?: string }).note), /lowered/);
  assert.ok(whole(draft({ sales: n(10000, 'month'), payroll: n(12000, 'month') })).checks.some((x) => x.id === 'costs-over-sales'));
});
test('suppliers: a share of purchases is not a share of sales', () => {
  const typical = SECTORS_FILE.sectors.food.inputs.typical;
  const b = whole(draft({ sector: 'food', sales: n(100000, 'month'), suppliers: [{ name: 'Mill', amount: n(50, 'percent', '50 % of what we buy'), only_source: true, paid_in: n(14, 'days') }] })).company;
  near(b.suppliers[0].cost_rate, typical / 2); assert.ok(b.suppliers[0].stops_share >= 0.5); assert.equal(b.suppliers[0].paid_in_days, 14);
  near(b.suppliers[1].cost_rate, typical / 2, 1e-6);
  near(whole(draft({ sector: 'food', sales: n(100000, 'month'), suppliers: [{ name: 'Mill', amount: n(10, 'percent', '10 % of sales') }] })).company.suppliers[0].cost_rate, 0.1);
});
test('loans and line', () => {
  const b = whole(draft({ sales: n(100000, 'month'), loans: [{ payment: n(1000, 'month'), balance: n(12500, 'money') }, { payment: n(500, 'month'), months_left: n(14, 'months') }], line: { drawn: n(3000, 'money'), limit: n(2000, 'money'), rate: n(2, 'percent', '2 % a month') } }));
  assert.equal(b.company.loans[0].months_left, 13); near(b.company.loans[1].balance, 7000);
  assert.equal(b.company.line.limit, 3000); near(b.company.line.rate_year, 0.24); assert.ok(b.checks.some((c) => c.id === 'drawn-over-limit'));
});
test('season: the months are those of the owner, their size is typical; the south turns it round', () => {
  const s = whole(draft({ sector: 'retail', sales: n(1, 'month'), best_months: [8], worst_months: [1, 2] })).company.season;
  assert.equal(Math.max(...s), s[7]); assert.equal(Math.min(...s), s[0]); near(s[0], s[1]);
  const north = whole(draft({ sector: 'tourism' })).company.season, south = whole(draft({ sector: 'tourism' }), { ...O, south: true }).company.season;
  near(south[0], north[6]);
});
test('protections in place reach the engine; answers and edits have the last word', () => {
  const b = whole(draft({ sales: n(1000, 'month'), existing_protections: [{ id: 'credit_insurance', quote: 'we insure our invoices' }] }), {
    ...O, answers: { cash: { v: 777, quote: 'about 777' }, biggest_customer: { v: 0.4, quote: 'forty percent' } }, edits: { payroll_month: 123, 'suppliers.0.paid_in_days': 9, 'nothing.here': 5, 'customers.0.name': 4 },
  });
  assert.ok(b.company.insurance.credit_cover > 0.5); assert.equal(b.company.cash, 777); assert.equal(b.origins.cash.from, 'said');
  near(b.company.customers[0].share, 0.4); assert.equal(b.company.payroll_month, 123); assert.equal(b.origins.payroll_month.from, 'edited'); assert.equal(b.company.suppliers[0].paid_in_days, 9);
  assert.equal(b.company.customers[0].name, 'Your largest customer');
});
test('doubts of the reading become checks', () => {
  const b = draftToCompany(draft({ sales: n(1, 'month') }), { ...O, read: { evidence: { sales: { source: 'words', start: 0, end: 1, number: '1', quote: 'we sell 1', how: 'digits', period: 'assumed' } }, conflicts: [{ field: 'rent', quotes: ['a', 'b'], values: [1, 2] }], mentioned: [] } });
  assert.deepEqual(b.checks.map((c) => [c.id, c.blocking]), [['two-figures', true], ['period-assumed', false]]);
});
test('the figures of a file say which cell they come from', () => {
  const b = draftToCompany(draft({ payroll: n(4150, 'month', '4150'), sales: n(9000, 'month') }), { ...O, read: { evidence: { payroll: { source: 'book.csv', cell: 'B3', start: 0, end: 4, number: '4150', quote: '4150', how: 'digits', period: 'said' } }, conflicts: [], mentioned: [] } });
  assert.deepEqual(b.origins.payroll_month, { from: 'file', quote: '4150', file: 'book.csv', cell: 'B3' });
});

test('data/sectors.json: twelve sectors, each value with a source that exists or marked as an assumption', () => {
  assert.deepEqual(Object.keys(SECTORS_FILE.sectors).sort(), [...SECTORS].sort());
  for (const [id, s] of Object.entries(SECTORS_FILE.sectors)) {
    for (const [field, x] of Object.entries(s)) {
      if (typeof x !== 'object') continue;
      const t = x as { typical: number | number[]; low?: number; high?: number; source?: string; assumption?: boolean; how?: string };
      assert.ok(t.source ? SECTORS_FILE.sources[t.source] : t.assumption === true, `${id}.${field} has neither source nor the mark of an assumption`);
      assert.ok(t.how, `${id}.${field} does not say how it was worked out`);
      if (typeof t.typical === 'number') assert.ok(t.low! <= t.typical && t.typical <= t.high!, `${id}.${field} is out of its own range`);
      else assert.equal(t.typical.length, 12);
    }
  }
  for (const s of Object.values(SECTORS_FILE.sources)) { assert.match(s.url, /^https:\/\//); assert.ok(s.year >= 2015 && s.geography); }
});
