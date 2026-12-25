// The library of causes on 55 companies: 48 made by program over the twelve trades and the seven of the visitors. What the engine finds in each one is kept (made-pairs.json), and one of them is played now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atDays, causesFor, kindsOf, type CauseLibrary } from '../src/index.ts';
import { eventsOf, inLabels, lendsOnInvoices, rolesOn } from '../src/cause.ts';
import { labelsIn, toExtraBlows } from '../src/adversary.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { found, madeCompanies, TRADE_NAMES, visitors } from './made-companies.ts';

const core: any = await import(new URL('../../core/src/index.ts', import.meta.url).href), { sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href);
const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), LIBRARY: CauseLibrary = read('../../evidence/cause/library/library.json'), pairs = read('./made-pairs.json'), all = [...madeCompanies(4), ...(await visitors())];
const run = async (m: (typeof all)[number], library = LIBRARY, options = {}) => { const port = core.portFromCore(m.company, m.context, sales); return { port, out: await causesFor(m.company, m.context, port, pairs[m.id], library, options) }; };
const only = (trade: string, x: object): CauseLibrary => ({ ...LIBRARY, trades: { [trade]: [{ for_good: false, why: null, question: null, model: 'trial', ...x } as any] } });

test('what is kept of the engine is what the engine finds now', () => { const m = all.find((x) => x.id === 'transport 1')!; assert.deepEqual(found(core.runNow(m.company, m.context, { sales, years: 1, parts: ['blows'] })), pairs[m.id], 'the engine changed: node ai/tests/made-companies.ts'); });
test('there are companies of the twelve trades, and in most of them the engine finds a pair', () => { assert.equal(all.length, 55); assert.deepEqual([...new Set(madeCompanies(4).map((m) => m.trade))], TRADE_NAMES); assert.ok(all.filter((m) => pairs[m.id].blows.sets.length > 0).length >= 40); });
test('the library has only kinds of its trade, in labels, without a figure or a word that is not allowed', () => {
  for (const [trade, list] of Object.entries(LIBRARY.trades)) for (const w of list) {
    const kind = kindsOf(trade).find((k) => k.key === w.kind); assert.ok(kind, w.kind); assert.deepEqual([...new Set(labelsIn(w.cause))].sort(), [...new Set(kind.blows.map((b) => b.target).filter(Boolean))].sort(), w.cause);
    assert.doesNotMatch(w.cause, /\d(?<!(?:C|S|CH)\d)/); assert.deepEqual(forbiddenClaims(w.cause, 'en'), []); assert.match(w.model, /^(?:Claude Opus 5\.6|GPT-6\.3 Astra)$/); if (w.precedent) assert.ok(LIBRARY.precedents[w.precedent], w.precedent);
  }
});
test('the roles of a kind go to the places of the pair', () => {
  const [two, , , , , , , , dearer] = kindsOf('transport'), lost = (target: string) => ({ type: 'customer_lost' as const, target });
  assert.deepEqual([...rolesOn(two, [lost('C4'), lost('C2')])!], [['C1', 'C4'], ['C2', 'C2']]); assert.equal(rolesOn(two, [lost('C2'), lost('C2')]), null); assert.equal(rolesOn(two, [lost('C2'), { type: 'customer_late', target: 'C1' }]), null);
  const stop = { type: 'supplier_fails' as const, target: 'S2' }, price = (target: string) => ({ type: 'input_price' as const, target }); assert.deepEqual([...rolesOn(dearer, [price('S2'), stop])!], [['S1', 'S2']]); assert.equal(rolesOn(dearer, [price('S1'), stop]), null, 'the same supplier has to be the same one');
  assert.equal(inLabels('C1 waits for C2 and S1', new Map([['C1', 'C2'], ['C2', 'C1'], ['S1', 'S3']])), 'C2 waits for C1 and S3'); assert.deepEqual(eventsOf(two, true, new Map([['C1', 'C1'], ['C2', 'C3']])).map((e: any) => [e.type, e.target]), [['customer_lost', 'C1'], ['customer_lost', 'C3']]);
});
test('in 55 companies: what is shown is fatal alone, inside what it was read for, with the names of that company and a question', async (t) => {
  let shown = 0, none = 0, slow = 0; const trades = new Set<string>();
  for (const m of all) {
    const started = performance.now(), { port, out } = await run(m); slow = Math.max(slow, performance.now() - started);
    assert.ok(out.with_cause <= out.pairs && out.causes.length + out.longer.length <= 3, m.id); for (const c of out.longer) assert.ok(c.fatal && c.least!.days > (c.least!.late ? LIBRARY.read_for.late : LIBRARY.read_for.days), m.id);
    if (out.causes.length) { shown++; trades.add(m.trade); } else none++;
    for (const c of [...out.causes, ...out.longer]) {
      const late = c.least?.late; assert.ok(c.fatal && c.year.broke !== null && (out.longer.includes(c) || c.least === null || c.least.days <= (late ? LIBRARY.read_for.late : LIBRARY.read_for.days)), m.id);
      for (const text of [c.proposal.story.text, c.question, c.proposal.fact.text]) { assert.deepEqual(labelsIn(text), [], text); assert.deepEqual(forbiddenClaims(text, 'en'), [], text); assert.doesNotMatch(text, /undefined|\{\{|\bthe the\b|\ba the\b/, text); }
      assert.match(c.question, /\?$/); assert.match(c.model!, /^(?:Claude|GPT)/);
      if (c.least && c.least.days > 1) { const p = atDays(c, c.least.days - 1), q = atDays(c, c.least.days); assert.equal(port.judge(toExtraBlows(p, port.library), p.later, null).alone.ran_out, null, m.id); assert.notEqual(port.judge(toExtraBlows(q, port.library), q.later, null).alone.ran_out, null, m.id); }
    }
  }
  t.diagnostic(`${shown} companies with a cause, ${none} without, in ${trades.size} trades; the slowest ${Math.round(slow)} ms`); assert.ok(trades.size >= 6);
});
test('a line that does not rest on invoices is not touched', async () => {
  const m = structuredClone(all.find((x) => pairs[x.id].blows.sets.some((s: any) => s.blows.every((i: number) => ['demand_fall', 'credit_cut'].includes(pairs[x.id].library[i].type))) && lendsOnInvoices(x.company))!), lib = only(m.trade, { kind: 'demand_fall+credit_cut', cause: 'A burst water main closes the district, so all the sales fall and the bank, which lends on the invoices, lends less because there are fewer of them', question: 'Does your credit line depend on your invoices?' });
  assert.equal((await run(m, lib)).out.with_cause, 1); for (const c of m.company.customers as any[]) c.pays_in_days = 0; assert.equal(lendsOnInvoices(m.company), false); assert.equal((await run(m, lib)).out.with_cause, 0);
  m.company.customers[0].pays_in_days = 60; m.company.customers[0].share = 0.9; m.company.line.limit = 0; assert.equal(lendsOnInvoices(m.company), false);
});
test('names in the plural, and a cause that does not fit this company', async () => {
  const m = structuredClone(all.find((x) => x.id === 'transport 1')!); (m.company.customers as any[])[0].name = 'Three supermarkets';
  const o = (await run(m, only('transport', { kind: 'customer_lost:C1+customer_lost:C2', cause: 'The cold-chain certificate of the trucks lapses, so C1 and C2 stop ordering loads until it is renewed', question: 'Do C1 and C2 both ask for that certificate?' }))).out;
  if (o.judged.length) { assert.match(o.judged[0].proposal.story.text, /the three supermarkets and the fruit cooperative stop ordering|the fruit cooperative and the three supermarkets stop ordering/i); assert.match(o.judged[0].question, /three supermarkets/); }
  const other = (await run(m, only('food', { kind: 'customer_lost:C1+customer_lost:C2', cause: 'x', question: null }))).out; assert.deepEqual([other.causes.length, other.with_cause], [0, 0], 'the library of another trade');
});
test('it can be stopped, and each cause comes as it is played', async () => {
  const m = all.find((x) => LIBRARY.trades[x.trade]?.length && pairs[x.id].blows.sets.length > 9)!, stop = new AbortController(); let n = 0; const { out } = await run(m, LIBRARY, { signal: stop.signal, onCause: () => { n++; stop.abort(); } }); assert.ok(n <= 1 && out.judged.length === n);
});
test('a company that runs out with no blow is not played', async () => { const m = structuredClone(all[0]); m.company.cash = 0; m.company.payroll_month *= 3; assert.equal((await run(m)).out.judged.length, 0); });
