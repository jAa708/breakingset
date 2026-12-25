// Version 2: one test for each point of CHANGES_V2 (A1 to A16), and one for each finding of the blind review that is core's (REVIEW.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import type { Company, Context, ExtraBlow, Plan, Plans, Progress, StressResult } from '../src/types.ts'
import { accountsOf, complete, facts, oneBlow, oneSet, planYears, runNow, runPlain, survival } from '../src/index.ts'
import { averageYear, countsOf, open, randomYears } from '../src/run.ts'
import { createDraw, throwLuck, type Played, bad } from '../src/draw.ts'
import { prepare } from '../src/model.ts'
import { offers } from '../src/protections.ts'
import { Workshop, skipOver } from '../src/plans.ts'
import { pairsOut, search } from '../src/sets.ts'
import { impossible, inRange } from '../src/library.ts'
import { EXAMPLES, company, example, json, near, sales, sentences } from './helpers.ts'

const done = <T>(g: Generator<unknown, T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
const kept = new Map<string, StressResult>(), YEARS = 3000
const result = (name: string) => { let r = kept.get(name); if (!r) { const e = example(name); r = runNow(e.company, e.context, { sales, search: 'first', years: YEARS, focus: e.about.focus ?? undefined }); kept.set(name, r) } return r }
const all = () => EXAMPLES.map((e) => [e, result(e.file.replace('.json', ''))] as const)
const flat = new Float64Array(12).fill(1), off = (keep: string[] = []) => Object.fromEntries((json('data/blows.json').blows as any[]).filter((b) => !keep.includes(b.id)).map((b) => [b.id, { per_year: 0, off: true }]))
const plan = (c: Company, x: Context, items: [string, number][]) => {
  const k = open(c, x, { sales }), o = offers(k.company, k.context, accountsOf(k.company, k.context)).offers, w = new Workshop(k.state, o, { first: new Float64Array(0), count: 0, years: 0, seed: 1 }, k.paths, {} as any), choice = new Uint8Array(o.length)
  for (const [id, level] of items) { const i = o.findIndex((v) => v.entry.id === id); assert.ok(i >= 0, id); choice[i] = level }
  return { k, o, w, state: w.build(choice), choice }
}
/** One customer that pays at once, no costs but what the test puts. */
const tiny = (o: Partial<Company> = {}): Company => ({ name: 'Tiny', sector: 'software', currency: 'EUR', start_day: 0, revenue_per_day: 1000, season: Array(12).fill(1), cash: 10500, customers: [{ id: 'all', name: 'Everybody', share: 1, pays_in_days: 0, crowd: true }], suppliers: [], other_variable_rate: 0, payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month: 0, loans: [], line: { limit: 0, drawn: 0, rate_year: 0 }, can_cut: { payroll: 0, other: 0, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 }, tax_month: 0, grow_costs: 0, ...o })

test('A1. what nobody gave is filled in, with its source, and what was given is not touched', () => {
  const c = structuredClone(example('transport').company), x: Context = { people: 18, country: 'PL' }
  const a = complete(c, x), tax = a.filled.find((f) => f.field === 'tax_month')!, equipment = a.filled.find((f) => f.field === 'context.equipment_year')!
  assert.ok(near(equipment.value, 0.056 * c.revenue_per_day * 365, 1e-3) && equipment.source!.publisher.includes('Internal Revenue')); assert.match(tax.why, /^19% of the profit/); assert.ok(tax.source!.url.startsWith('https://') && !tax.assumption)
  assert.ok(near(a.company.tax_month! * 12, 0.19 * accountsOf({ ...a.company, tax_month: 0 }, a.context).profit, 0.01))
  const given = complete({ ...c, tax_month: 1234, grow_costs: 0.2 }, { ...x, equipment_year: 7, taxes_owed: 5000 }); assert.equal(given.company.tax_month, 1234); assert.equal(given.context.equipment_year, 7); assert.deepEqual(given.company.scheduled, [{ day: 20, amount: 5000 }]); assert.ok(!given.filled.some((f) => /tax_month|equipment|grow/.test(f.field)))
  assert.match(complete(c, { tax_rate: 0.1 }).filled.find((f) => f.field === 'tax_month')!.why, /^10% .* the rate you gave/); assert.match(complete({ ...c, currency: 'EUR' }, {}).filled.find((f) => f.field === 'tax_month')!.why, /average of the OECD/)
  for (const f of a.filled) assert.ok(f.name && f.why && (f.assumption || f.source), f.field)
  // taxes owed really leave on day 20, and machines are bought every month
  const k = open(tiny({ cash: 50000 }), { taxes_owed: 8000, equipment_year: 12000 }), s = prepare(k.state).run([], flat); assert.ok(near(s.cash[20] - s.cash[19], 1000 - 8000)); assert.ok(near(s.cash[364], 50000 + 365000 - 8000 - 12000, 1e-6))
  // the accounts add up, and the year of the engine agrees with them
  for (const [e, r] of all()) { const v = r.average!.accounts; assert.ok(near(v.profit, v.sales - v.purchases - v.wages - v.other_costs - v.owner - v.interest - v.equipment)); assert.match(v.text, /Does it match your last accounts\?$/); if (r.average!.ran_out === null && e.file !== 'seller.json') assert.ok(Math.abs(r.average!.yearly_result - v.left) < 0.012 * v.sales, `${e.file} ${r.average!.yearly_result} ${v.left}`) }
})

test('A2. costs follow a rise of sales; a lost customer is replaced only by the dial', () => {
  const k = open(tiny({ cash: 50000, payroll_month: 10000, grow_costs: undefined }), { equipment_year: 0 }); assert.equal(k.company.grow_costs, 0.5)
  const up = { cash: prepare(k.state).run([], new Float64Array(12).fill(1.5)).cash.slice() }, same = prepare(open(tiny({ cash: 50000, payroll_month: 10000 }), { equipment_year: 0 }).state).run([], new Float64Array(12).fill(1.5))
  assert.ok(near(same.cash[29] - up.cash[29], 30 / 30 * 10000 * 0.5 * 0.4, 0.02))
  // (a cleaning company does not gain: its people leave with the customer, and a new contract asks for wages before it pays)
  const e = example('transport'), never = survival(e.company, e.context, { sales, years: 1500 }), half = survival(e.company, e.context, { sales, years: 1500, regain: { part: 0.8, days: 30 } }); assert.ok(half > never, `${half} ${never}`)
  const story = result('transport').blows!.sets.flatMap((s) => s.story).filter((f) => f.kind === 'blow' && /stops buying/.test(f.text)); assert.ok(story.length && story.every((f) => /nobody takes its place in twelve months/.test(f.text)))
  const again = runNow(example('transport').company, example('transport').context, { sales, search: 'first', years: 200, parts: ['blows'], regain: { part: 0.5, days: 90 } }).blows!.sets.flatMap((s) => s.story).filter((f) => /stops buying/.test(f.text)); assert.ok(again.every((f) => /Somebody else takes 50% of them after 90 days/.test(f.text)))
})

test('A3. every set tells its hole, and a hole that passes gets a bridge that is enough', () => {
  let passes = 0, stays = 0
  for (const [e, r] of all()) for (const s of r.blows!.sets.slice(0, 12)) {
    assert.ok(s.hole.deepest > 0 && s.hole.days >= 10 && s.hole.from <= s.ran_out)
    if (s.hole.recovers === null) { stays++; assert.equal(s.bridge, null); assert.match(s.hole.text, /does not recover within the year/); continue }
    passes++
    assert.match(s.hole.text, new RegExp(`from ${s.hole.from_date} to ${s.hole.recovers_date}, with ${s.hole.days} days under zero`)); assert.ok(s.bridge!.amount > s.hole.deepest && s.bridge!.amount < 1.25 * s.hole.deepest && s.money[s.hole.recovers] > 0)
    // with that money from the first day of the hole to the last of the bridge, and the costs of the story, not one day is short
    const k = open(e.company, e.context, { sales }), run = prepare(k.state, { keep: true }).run(s.events.map((v) => bad(k.rows[v.blow], v.day)), flat), to = s.hole.from + s.bridge!.days; for (let d = 0; d < 365; d++) assert.ok(run.cash[d] + (d >= s.hole.from && d < to ? s.bridge!.amount : 0) > -1e-6, `${e.file} day ${d}`); assert.equal(/counts on cutting costs on/.test(s.bridge!.text), run.reacted !== null && run.reacted > s.hole.from)
  }
  assert.ok(passes > 5 && stays > 10, `${passes} ${stays}`)
})

test('A4. how often a pair comes is counted in the years, not multiplied', () => {
  for (const [e, r] of all()) {
    const m = r.library.length, c = r.counts!; assert.equal(c.n, YEARS); assert.equal('per_year' in (r.blows!.sets[0] ?? {}), false)
    for (const s of r.blows!.sets) if (s.blows.length === 2) assert.equal(s.came, c.pair_came[s.blows[0] * m + s.blows[1]]); else if (s.blows.length === 1) assert.equal(s.came, c.came[s.blows[0]])
    for (let a = 0; a < m; a++) { assert.ok(c.ran_out[a] <= c.came[a]); for (let b = 0; b < m; b++) assert.ok(c.pair_came[a * m + b] === c.pair_came[b * m + a] && c.pair_came[a * m + b] <= Math.min(c.came[a], c.came[b])) }
    void e
  }
  // by hand, on one company
  const e = example('cleaning'), k = open(e.company, e.context, { sales, years: 800 }), luck = throwLuck(k.rows, 1, 800), { base } = done(randomYears(k, luck)), c = countsOf(k, base), draw = createDraw(k.rows, luck), path = new Float64Array(12), i = k.rows.findIndex((b) => b.id === 'credit_cut'), f = k.rows.findIndex((b) => b.id === 'sales_fall')
  let one = 0, both = 0
  for (let y = 0; y < 800; y++) { k.paths.fill(y, path); const cut = draw(y, k.paths.slump(path), Infinity).some((v) => v.row === i), fell = path.reduce((a, b) => a + b, 0) / 12 <= 0.9; if (cut) one++; if (cut && fell) both++ }
  assert.equal(c.came[i], one); assert.equal(c.pair_came[i * k.rows.length + f], both)
})

test('A5 and A6. each blow says whether its chance and its size measure the same thing; late payment does; claims are paid 300 days later', () => {
  const B = json('data/blows.json').blows as any[], late = B.find((b) => b.id === 'late_payment'); assert.equal(B.length, 15); for (const b of B) assert.ok(b.same_measure.length > 30, b.id)
  assert.ok(near(late.per_year.typical, 0.04247, 1e-3) && late.size.median === 22 && late.size.bad === 47 && late.duration.median === 180 && late.duration.bad === 365); assert.ok(late.conversions.some((t: string) => /quoted, not used/.test(t)))
  const k = open(tiny({ cash: 100000 }), { equipment_year: 0 }, { sales }), i = k.rows.findIndex((b) => b.type === 'lawsuit'), claim = bad(k.rows[i], 10), run = prepare(k.state), a = run.run([claim], flat).cash.slice(), b = run.run([], flat).cash.slice(); assert.equal(a[309], b[309]); assert.ok(near(b[310] - a[310], claim.size * 1000)); assert.equal(run.run([{ ...claim, day: 80 }], flat).cash[364], b[364], 'after the year')
  const line = open(tiny({ line: { limit: 9000, drawn: 0, rate_year: 0.1 } }), {}, { sales }).rows.find((r) => r.type === 'credit_cut')!; assert.deepEqual([line.size.median, line.size.bad], [0.5, 1])
})

test('A7. the reserve is the company’s own savings: nothing is borrowed, it fills payday by payday, and its cost is money kept apart', () => {
  let seen = 0
  for (const [e] of all()) {
    if (!(e.company.owner_month > 0)) continue
    const { o, k, w } = plan(e.company, e.context, []), i = o.findIndex((v) => v.entry.id === 'cash_reserve'); if (i < 0) continue
    o[i].levels.forEach((l, j) => {
      const s = w.build(new Uint8Array(o.length).with(i, j + 1)), a = l.kept!; seen++
      assert.ok(l.price === 0 && l.price_next === 0 && l.money === a.first_year); assert.equal(s.company.cash, k.company.cash, 'nothing arrives on day 0'); assert.equal(s.company.loans.length, k.company.loans.length)
      assert.ok(a.days_of_bills <= 30 && a.month <= e.company.owner_month && a.months === Math.ceil(a.target / a.month - 1e-9) && near(a.first_year, Math.min(a.target, 12 * a.month))); assert.match(a.text, /a month that the owners do not take/)
      const with_ = prepare(s).run([], flat), plain = prepare(k.state).run([], flat), t = 209; if (with_.reacted === null && plain.reacted === null && plain.broke === null) assert.ok(with_.cash[t] - with_.drawn[t] - plain.cash[t] + plain.drawn[t] <= Math.min(a.target, a.month * 7) + 1e-6)
    })
  }
  assert.ok(seen >= 8, String(seen)); assert.ok(!/borrow/i.test(JSON.stringify((json('data/protections.json').protections as any[]).find((p) => p.id === 'cash_reserve'))))
})

test('A8. the credit line: agreed in advance, its ceiling, its price, its rate, and who does not get one', () => {
  for (const [e, r] of all()) {
    const c = r.company, owed = c.revenue_per_day * c.customers.reduce((s, a) => s + a.share * Math.max(0, a.pays_in_days), 0), most = Math.min(0.8 * owed, 36.5 * c.revenue_per_day)
    for (const p of r.plans!.plans) { const t = p.items.find((v) => v.protection === 'credit_line'); if (!t) { assert.equal(p.back_with_debt, 0); continue } assert.ok(t.amount! <= most * 1.01, e.file); const more = t.amount! - c.line.limit; assert.ok(t.price >= 0.002 * more * 0.97 && t.price <= Math.max(0.0101 * more, 200)); assert.ok(p.back_with_debt <= p.back) }
    assert.ok(!sentences(r).some(([, s]) => /committed/i.test(s)))
  }
  const used = structuredClone(example('cleaning').company); used.line.drawn = 0.7 * used.line.limit
  const r = runNow(used, example('cleaning').context, { sales, search: 'first', years: 400 }), no = r.plans!.protections.find((p) => p.id === 'credit_line')!; assert.equal(no.verdict, 'cannot-be-used'); assert.match(no.reason, /already uses 70% of the line/); assert.ok(!r.plans!.plans.some((p) => p.items.some((t) => t.protection === 'credit_line')))
  // M27: the rate that is said is the one that is charged
  const { o, w } = plan(example('cleaning').company, example('cleaning').context, []), i = o.findIndex((v) => v.entry.id === 'credit_line'); o[i].levels.forEach((l, j) => { const s = w.build(new Uint8Array(o.length).with(i, j + 1)); assert.ok(l.what.includes(`costs ${Number((s.company.line.rate_year * 100).toFixed(1))}% a year`), l.what) })
})

test('A9 and A10. longer terms cost nothing inside the usual term; what one year does not show says so', () => {
  const c = structuredClone(example('laboratory').company); c.suppliers.forEach((s) => { s.paid_in_days = 10 }); const a = plan(c, {}, []).o.find((v) => v.entry.id === 'supplier_terms')!; assert.equal(a.levels[0].price, 0); assert.match(a.levels[0].what, /still inside the usual term/)
  c.suppliers.forEach((s) => { s.paid_in_days = 45 }); assert.ok(plan(c, {}, []).o.find((v) => v.entry.id === 'supplier_terms')!.levels[0].price > 0)
  const P = json('data/protections.json').protections as any[]; assert.ok(P.every((p) => p.limits.length > 0)); assert.ok(P.find((p) => p.id === 'credit_insurance').assumptions.some((t: string) => /when all customers are insured/.test(t)))
  let beyond = 0
  for (const [, r] of all()) for (const p of r.plans!.protections) { assert.ok(p.limit && p.limits.includes(p.limit)); if (p.verdict === 'beyond-a-year') { beyond++; assert.match(p.reason, /pays in later years/); assert.ok(!p.judged || p.judged.saved - p.judged.sunk <= 2 * Math.sqrt(p.judged.saved + p.judged.sunk), 'what helps already this year is not among the things of later years') } if (['customer_cap', 'second_supplier'].includes(p.id)) assert.ok(['beyond-a-year', 'in-a-plan', 'cannot-be-used', 'helps', 'harms'].includes(p.verdict)); if (p.verdict === 'harms') assert.ok(p.judged!.sunk > p.judged!.saved) }
  assert.ok(beyond >= 3)
})

test('A11. a company that runs out with no blow gets its gap and four remedies, each checked with the engine', () => {
  const e = example('bookshop'), r = result('bookshop'), p = r.average!.repair!; assert.ok(p.gap_month > 0 && near(p.gap_month, -r.average!.accounts.left / 12, 0.02)); assert.deepEqual(p.remedies.map((v) => v.id).sort(), ['dearest_cost', 'longer_loan', 'owner_money', 'prices']); assert.match(p.urgent!, /accountant this week/); assert.match(r.plans!.text, /^Nothing of this list closes the gap/)
  const prices = p.remedies.find((v) => v.id === 'prices')!; assert.ok(prices.enough); const c = structuredClone(e.company), up = 1 + prices.amount; c.revenue_per_day *= up; c.suppliers.forEach((s) => { s.cost_rate /= up }); c.other_variable_rate /= up; assert.equal(averageYear(open(c, { ...e.context, equipment_year: r.context.equipment_year }, { sales })).ran_out, null)
  assert.ok(!p.remedies.some((v) => /^Wages/.test(v.text)), 'its owner said that wages cannot be cut'); for (const [f, q] of all()) if (f.file !== 'bookshop.json') assert.equal(q.average!.repair, null)
})

test('A1 and A11. the companies of the reviewer in the role of a finance director: staff that leaves with the contract, a line half used, goods paid before the season', () => {
  const F = json('core/tests/fixtures/finance.json').companies as any[], go = (id: string, o = {}) => { const e = F.find((v) => v.id === id); return runNow(e.company, e.context, { sales, search: 'first', years: 2000, ...o }) }
  // the importer: by hand the reviewer found €52,000 missing at the end of September with 400,000 in cash, and none with 700,000
  const short = go('toys_400', { parts: ['average'] }).average!, fine = go('toys', { parts: ['average'] }).average!
  assert.ok(short.repair === null && short.hole !== null && short.hole.deepest > 50000 && /September$/.test(short.hole.from_date) && short.hole.recovers !== null); assert.ok(short.bridge!.amount > short.hole.deepest); assert.match(short.text, /Over the whole year it earns money: what is wrong is the calendar/); assert.equal(fine.ran_out, null)
  // with the assumptions of that calculation (no tax, no machines, freight paid after the sale, nobody cuts costs) it is the same figure: €51,962 on day 269
  const hers = structuredClone(F.find((v) => v.id === 'toys_400')); hers.company.suppliers[1].stock_days = 0; Object.assign(hers.company, { tax_month: 0, grow_costs: 0, can_cut: { payroll: 0, other: 0, lag_days: 365 } }); const h = runNow(hers.company, { ...hers.context, equipment_year: 0 }, { sales, search: 'first', parts: ['average'] }).average!, low = Math.min(...h.cash); assert.equal(Math.round(-low), 51962); assert.equal(h.cash.indexOf(low), 269); assert.equal(h.cash.filter((v) => v < 0).length, 9)
  const late = structuredClone(F.find((v) => v.id === 'toys_400')); late.company.suppliers.forEach((s: any) => { s.stock_days = 0 }); assert.equal(runNow(late.company, late.context, { sales, search: 'first', parts: ['average'] }).average!.ran_out, null, 'paid as they are sold: the hole is not seen')
  // the installer uses 52% of its line: nobody tells it to borrow, and Builder A is enough
  const i = go('installer'); assert.equal(i.plans!.protections.find((p) => p.id === 'credit_line')!.verdict, 'cannot-be-used'); assert.ok(!i.plans!.plans.some((p) => p.items.some((t) => t.protection === 'credit_line'))); assert.ok(i.blows!.alone.some((a) => a.breaks && i.library[a.blow].key === 'customer_fails:a')); assert.ok(i.why!.behind.slice(0, 3).some((v) => /Bank cuts credit/.test(v.name)))
  // the contractor with its own steady sales: 99 of 100 and two or three pairs. Without the staff tied to the contract, more
  const e = F.find((v) => v.id === 'cleaning'), steady = { month: 12, values: Array.from({ length: 24 }, (_, m) => Math.round(e.company.revenue_per_day * 30.4 * (1 + 0.015 * Math.sin(m * 2.4)))) }, c = go('cleaning', { history: steady }); assert.ok(c.years!.of_100 >= 98 && c.blows!.pairs_out.length <= 3, `${c.years!.of_100} ${c.blows!.pairs_out.length}`)
  const loose = structuredClone(e); loose.company.customers.forEach((a: any) => { a.payroll_share = 0 }); assert.ok(runNow(loose.company, loose.context, { sales, search: 'first', years: 2000, history: steady, parts: ['blows'] }).blows!.pairs_out.length >= c.blows!.pairs_out.length)
})

test('A12 and A13. the large figure carries its range, weak sales go first, and the year 2020 is said', () => {
  for (const [e, r] of all()) {
    const g = r.range!, y = r.years!, only = (frequency: 'low' | 'high') => Math.round(survival(e.company, e.context, { sales, years: YEARS, frequency }) * YEARS); if (e.file === 'restaurant.json') { assert.equal(g.low, only('low')); assert.equal(g.high, only('high')) }
    assert.ok(g.of_100[0] <= y.of_100 && y.of_100 <= g.of_100[1]); assert.match(g.text, /^\d+, (between \d+ and \d+|also with the low and with the high chances)$/)
    const w = r.why!; if (w.need[0] > 0) assert.ok(w.behind[0].blow === null && w.behind[0].name === (e.file === 'bookshop.json' ? 'Short in a normal year, no blow' : 'Weak sales, no blow') && near(w.behind[0].share, w.need[0]))
    assert.equal(r.settings.crisis_note, 'Years like 2020 are not among them.'); assert.match(r.blows!.text, /^With steady sales/)
  }
  const e = example('transport'), c = runNow(e.company, e.context, { sales, search: 'first', years: 800, crisis: {}, parts: ['years'] }); assert.match(c.settings.crisis_note, /^One year in 19 is like 2020/); assert.ok(c.years!.got_through < survival(e.company, e.context, { sales, search: 'first', years: 800 }) * 800)
})

test('A14. each example answers «does this profit match these accounts?»', () => {
  assert.equal(EXAMPLES[0].file, 'transport.json'); assert.notEqual(EXAMPLES[0].context.country, 'ES')
  for (const [e, r] of all()) { const a = r.average!.accounts, share = a.profit / a.sales; if (e.file === 'bookshop.json') { assert.ok(share < 0); continue } assert.ok(share > 0.02 && share < 0.16, `${e.file} ${share}`); assert.ok(a.left > 0 && a.tax > 0 && a.equipment > 0 && a.owner > 0); assert.ok(a.wages / Math.max(1, e.context.people! - 1) > 0) }
  const c = example('cleaning').company; assert.ok(c.customers.some((k) => k.payroll_share! > 0.2)); const s = example('seller').company; assert.ok(s.suppliers.some((k) => k.stock_days! >= 90 && k.paid_in_days === 0))
})

test('A15. a proposal of the AI never goes beyond one in ten of the library, nor a claim beyond a month of sales', () => {
  const e = example('transport'), k = open(e.company, e.context, { sales }), late = k.rows.find((b) => b.key === 'late_payment:supermarket')!, big = (v: number) => ({ median: v, bad: v, max: v })
  const cut = inRange(k.rows, 'customer_late', 'supermarket', big(200), { median: 900, bad: 900 }); assert.ok(cut.cut && cut.size.bad === late.size.bad && cut.duration.bad === late.duration.bad); assert.equal(inRange(k.rows, 'customer_late', 'supermarket', big(20), { median: 90, bad: 90 }).cut, false)
  assert.ok(inRange(k.rows, 'lawsuit', null, big(300), { median: 1, bad: 1 }).size.bad <= 30.4375)
  const r = runNow(e.company, e.context, { sales, search: 'first', years: 200, parts: ['years'], extra_blows: [{ id: 'ai', name: 'Late', sentence: 'x', type: 'customer_late', target: 'supermarket', per_year: 0.1, size: big(200), duration: { median: 900, bad: 900 } }] }).library.at(-1)!; assert.equal(r.size.bad, late.size.bad); assert.match(r.assumptions[0], /^Size and days proposed by the AI, inside the range of the library/)
})

test('wages are cut only as far as there is less work, and costs come back when the money does', () => {
  const e = example('cleaning'), k = open(e.company, e.context, { sales }), r = prepare(k.state), row = (id: string) => k.rows.find((b) => b.key === id)!
  assert.equal(r.cutOf([bad(row('late_payment:hospital'), 0), bad(row('credit_cut'), 0)], flat, 40), 0); assert.ok(near(r.cutOf([bad(row('sales_fall'), 0)], flat, 40), Math.min(k.company.can_cut.payroll, k.rows.find((b) => b.id === 'sales_fall')!.size.bad))); assert.equal(r.cutOf([], new Float64Array(12).fill(1.2), 40), 0)
  let back = 0
  for (const [x, q] of all()) for (const s of q.blows!.sets) { const n = s.story.find((f) => f.kind === 'normal'); if (n) { back++; assert.ok(s.hole.ends_with < q.average!.yearly_result + x.company.cash + 0.35 * x.company.revenue_per_day * 365, `${x.file}: ends the bad year richer than a normal one`) } }
  assert.ok(back > 0)
  // Costs come back only when the company can pay a month of them: in few years does bringing them back make the difference.
  const luck = throwLuck(k.rows, 1, 600), draw = createDraw(k.rows, luck), path = new Float64Array(12), stays = prepare(k.state, { returns: false }); let moved = 0, worse = 0
  for (let y = 0; y < 600; y++) { k.paths.fill(y, path); const ev = draw(y, k.paths.slump(path), Infinity), s = r.run(ev, path), t = stays.run(ev, path); if (s.cuts[0]?.back != null) moved++; if (s.broke !== null && t.broke === null) worse++ }
  assert.ok(moved > 10 && worse <= 3, `${moved} ${worse}`)
})

test('runPlain gives the numbers of the page, without a text', () => {
  for (const [e] of all()) { const a = runPlain(e.company, e.context, { sales, search: 'first', years: 400 }), r = runNow(e.company, e.context, { sales, search: 'first', years: 400, parts: ['average', 'years', 'blows'] }); assert.deepEqual([a.average_runs_out_day, a.through_share, a.blows_needed], [r.average!.ran_out, r.years!.got_through / 400, Math.min(3, r.blows!.needed)], e.file) }
  assert.equal(runPlain(example('transport').company, {}, { sales, years: 50, parts: ['years'] }).blows_needed, null)
})

// ----------------------------------------------------------------------------------------- the blind review

test('M01 and M23. a mark is searched whole, on the days that are used, both blows on the same day included', () => {
  const c = tiny({ cash: 6000 }), o = { sales, search: 'first', years: 300, edits: { ...off(['cyberattack', 'lawsuit']), cyberattack: { per_year: 0.1, days_bad: 20, size_bad: 20 }, lawsuit: { per_year: 0.1, size_bad: 5 } } }, r = runNow(c, { systems_share: 1, equipment_year: 0 }, o), p = r.plans!
  for (const i of [p.no_pair, p.first_step?.plan ?? null]) if (i !== null && i > 0) for (const a of r.library.keys()) for (const b of r.library.keys()) if (a < b && r.blows!.alone[a].money.length && r.blows!.alone[b].money.length && i === p.no_pair) for (const day of [0, 60, 120]) assert.equal(oneSet(c, { systems_share: 1, equipment_year: 0 }, o, [{ blow: a, day }, { blow: b, day }], p.plans[i].items).ran_out, -1)
  // the control of the review: no pair missed by the short cut, day by day
  const k = open(tiny({ cash: 10500 }), { systems_share: 1, equipment_year: 0 }, { sales, edits: { ...off(['cyberattack', 'lawsuit']), cyberattack: { days_bad: 10, size_bad: 6 }, lawsuit: { size_bad: 5 } } }); for (const b of k.rows) if (b.type === 'lawsuit') b.wait = 0
  const key = (skip?: number) => done(search(prepare(k.state, { fixedSales: true }), k.rows, { first: true, skip })).pairs.map((v) => v.rows.join()); assert.deepEqual(key(skipOver(k.state)), key())
  for (const [e, q] of all()) { const i = q.plans!.no_pair; if (i === null) continue; const v = q.plans!.plans[i], choice = plan(e.company, e.context, v.items.map((t) => [t.protection, t.level])); assert.equal(pairsOut(done(search(prepare(choice.state, { fixedSales: true }), choice.state.rows, { first: true })), choice.state.rows).length, 0, e.file); assert.ok(v.needed > 2 && !v.pairs_left.length) }
  for (const [, q] of all()) { assert.match(q.blows!.how, /Pairs on forty dates/); if (q.blows!.needed === 4) assert.match(q.blows!.text, /we found no set/); assert.doesNotMatch(q.plans!.text, /\bsafe\b/) }
})

test('M02, M07, M08. insurers and finance companies move only money that exists', () => {
  const e = example('transport'), base = structuredClone(e.company); base.cash = 1e6; base.season = Array(12).fill(1)
  const row = (s: any, id: string) => s.rows.find((b: any) => b.key === id || b.id === id)
  { const { state: s } = plan(base, e.context, [['credit_insurance', 1]]), r = prepare(s), leave = bad(row(s, 'customer_loss:supermarket'), 0), fail = bad(row(s, 'customer_fails:supermarket'), 90); assert.ok(near(r.run([leave, fail], flat).cash[364], r.run([leave], flat).cash[364])) }
  { const net = (items: [string, number][]) => { const { state: s } = plan(base, e.context, items), r = prepare(s), shut = bad(row(s, 'premises_stop'), 0); return r.run([shut], flat).cash[60] - r.run([], flat).cash[60] }; assert.ok(near(net([['business_interruption', 1]]), net([['business_interruption', 1], ['cyber_cover', 3]]), 1e-6)) }
  { const { state: s, k } = plan(base, e.context, [['faster_collection', 2]]), r = prepare(s), fail = bad(row(s, 'customer_fails:supermarket'), 0), gone = prepare(s).run([{ ...fail, size: 0 }], flat), bust = r.run([fail], flat), all_ = 60 * 0.3 * k.company.revenue_per_day; assert.ok(near(gone.cash[120] - bust.cash[120], all_, 1e-3), `the whole of what it owed and not more: ${gone.cash[120] - bust.cash[120]} ${all_}`) }
})

test('M06, M20, M21, M22. the plans: the least money we found, more money never fewer years, two counts apart', () => {
  for (const [e, r] of all()) {
    const p = r.plans!; if (p.no_pair) assert.match(p.text, /The least money we found/); assert.doesNotMatch(p.text, /cheapest/i)
    for (const q of p.plans) assert.ok(q.credited <= q.got_through && q.got_through - q.credited < 0.004 * YEARS, `${e.file} ${q.got_through} ${q.credited}`)
    for (let i = 1; i < p.slider.length; i++) assert.ok(p.plans[p.slider[i]].got_through > p.plans[p.slider[i - 1]].got_through)
  }
  // no change of one part for another gives a cheaper plan with the same mark (M06, on the company of the review)
  const c = structuredClone(example('seller').company), x = example('seller').context, r = runNow(c, x, { sales, search: 'first', years: 300 }), i = r.plans!.no_pair!; if (i) {
    const { o, w } = plan(c, x, []), best = new Uint8Array(o.length); for (const t of r.plans!.plans[i].items) best[o.findIndex((v) => v.entry.id === t.protection)] = t.level
    for (let a = 0; a < o.length; a++) if (best[a]) for (let b = 0; b < o.length; b++) if (!best[b] && !o[b].levels[0].bank) for (let l = 1; l <= o[b].levels.length; l++) { const t = best.with(a, 0).with(b, l); if (w.price(t) < w.price(best)) { const s = w.build(t), f = done(search(prepare(s, { fixedSales: true }), s.rows, { first: true, stop: 1 })); assert.ok(f.pairs.length || f.alone.some((v) => v?.broke != null), `${o[a].entry.id} for ${o[b].entry.id} ${l}`) } }
  }
})

test('M09, M11, H14. zero sales, no currency and huge figures stop with a sentence; a currency without a rate prices nothing', () => {
  const c = example('transport').company; for (const [v, m] of [[{ revenue_per_day: 0 }, /without sales/], [{ currency: '' }, /currency/], [{ cash: 1e40 }, /too large/]] as const) assert.throws(() => open({ ...c, ...v }), (e: Error) => e instanceof RangeError && m.test(e.message))
  const r = runNow({ ...c, currency: 'XYZ' }, example('transport').context, { sales, search: 'first', years: 200 }), no = r.plans!.protections.filter((p) => /no exchange rate for XYZ/.test(p.reason)); assert.ok(no.length >= 4 && no.every((p) => p.verdict === 'cannot-be-used' && !p.levels.length)); assert.ok(!r.plans!.plans.some((p) => p.items.some((t) => no.some((q) => q.id === t.protection))))
})

test('M24 and M25. one count of pairs for the triangle, the first step and the plans; the curves carry the new day', () => {
  for (const [e, r] of all()) {
    const b = r.blows!, p = r.plans!, key = ([x, y]: number[]) => `${Math.min(x, y)},${Math.max(x, y)}`, cells = new Set(b.pairs.filter((c) => c.state === 'breaks' || c.state === 'one-is-enough').map((c) => key([c.a, c.b])))
    assert.deepEqual(new Set(b.pairs_out.map(key)), cells, e.file); assert.deepEqual(new Set(p.plans[0].pairs_left.map(key)), cells)
    for (const q of p.plans) assert.deepEqual(q.pairs_new.map(key).sort(), q.pairs_left.map(key).filter((v) => !cells.has(v)).sort())
    for (const c of b.pairs) if (c.state === 'impossible') { const k = open(e.company, e.context, { sales }); assert.ok(impossible(k.rows[c.a], k.rows[c.b])) }
  }
  const r = result('transport'), q = r.plans!.plans[r.plans!.slider[1]], other = [...q.changed].filter((y, i) => r.years!.ran_out[y] >= 0 && q.changed_ran_out[i] >= 0); assert.ok(other.length > 0, 'years that still run out, on another day')
})

test('M26 and R03. the story tells what the books settled', () => {
  const e = example('transport'), set = (list: [string, number][], c = e.company, edits = {}) => { const o = { sales, edits }, k = open(c, e.context, o); return { k, s: oneSet(c, e.context, o, list.map(([key, day]) => ({ blow: k.rows.findIndex((b) => b.key === key), day }))) } }
  { const { k, s } = set([['late_payment:supermarket', 0], ['customer_fails:supermarket', 30]]), r = prepare({ ...k.state, company: { ...k.state.company, cash: 1e7 } }), row = (key: string) => k.rows.find((b) => b.key === key)!, fail = bad(row('customer_fails:supermarket'), 30), late = bad(row('late_payment:supermarket'), 0); assert.ok(near(s.story.find((f) => f.kind === 'unpaid')!.amount!, r.run([late, { ...fail, size: 0 }], flat).cash[250] - r.run([late, fail], flat).cash[250], 1e-6)) }
  { const c = structuredClone(e.company); c.insurance.interruption_cover = 0.8; assert.ok(!set([['premises_stop', 0]], c, { premises_stop: { days_bad: 2, days_median: 1 } }).s.story.some((f) => f.kind === 'insurance')) }
  { const c = structuredClone(e.company); c.line.drawn = 30000; for (const f of set([['credit_cut', 0]], c).s.story) if (f.kind === 'credit-due') assert.ok(f.amount! > 0) }
  // the bills of the day cash runs out are what leaves the books that day
  for (const [x, r] of all()) for (const s of r.blows!.sets.slice(0, 6)) { const f = s.story.find((v) => v.kind === 'ran-out')!, m = f.text.match(/come to (?:[^\d]*)([\d,]+)/); if (m) assert.ok(Number(m[1].replaceAll(',', '')) > f.amount! * 0.2 && Number(m[1].replaceAll(',', '')) < 2.2 * (x.company.payroll_month + x.company.rent_month + x.company.other_fixed_month + x.company.owner_month + 60000), f.text) }
  const money = sentences(result('seller')).map(([, s]) => s).join('\n'); assert.doesNotMatch(money, /imports get/i); assert.match(money, /all it buys costs 30% more/)
})

test('M28, H01, H02, H03. prices without an invented yield, estimates that say so, no dead loans, terms that stay', () => {
  const c = structuredClone(example('transport').company), with_ = structuredClone(c); with_.loans.push({ id: 'dead', balance: 0, payment_month: 6500, months_left: 0 }); assert.equal(accountsOf(complete(with_, {}).company, {}).bills_day, accountsOf(complete(c, {}).company, {}).bills_day)
  const { state } = plan(c, example('transport').context, [['customer_cap', 1]]); assert.equal(state.company.customers.find((a) => a.id === 'others')!.pays_in_days, 25)
  for (const [e, r] of all()) for (const p of r.plans!.protections) for (const [j, l] of p.levels.entries()) { const same = r.plans!.plans.find((q) => q.items.length === 1 && q.items[0].protection === p.id && q.items[0].level === j + 1); if (same) assert.ok(!l.estimated && l.got_through_alone === same.credited, `${e.file} ${p.id}`) }
})

test('H04 and H05. a history with holes keeps its variety, and one bad month is not a slump', () => {
  const e = example('transport'), k = open(e.company, e.context, { sales, history: { values: [100, 104, 97, 101, 99, 103, 100, 98, 102, null, null, null], month: 12 } }), y = new Float64Array(12), first = new Set<number>(); for (let i = 0; i < 100; i++) { k.paths.fill(i, y); first.add(y[0]) } assert.ok(first.size > 10, String(first.size)); assert.match(k.paths.note, /3 of your last 12 months are missing/)
  assert.equal(k.paths.slump(Float64Array.from([1, 1, 0.3, 1, 1, 1, 1, 1, 1, 1, 1, 1])), Infinity); assert.equal(k.paths.slump(Float64Array.from([1, 0.79, 0.7, 0.5, 1, 1, 1, 1, 1, 1, 1, 1])), Math.ceil(4 * 30.4375))
})

test('R02 and R04. a threshold is printed on the side that breaks; the median day is the first by which half had run out', () => {
  let n = 0
  for (const [e, r] of all()) for (const a of r.blows!.alone) if (a.breaks_at_text && /less sales|dearer|days late|of the line/.test(a.breaks_at_text)) {
    const v = Number(a.breaks_at_text.match(/[\d.]+/)![0]), b = r.library[a.blow], size = b.bad_unit === 'days late' ? v : v / 100, k = open(e.company, e.context, { sales }), ev: Played = { ...bad(k.rows[a.blow], a.breaks_day), size }; assert.notEqual(prepare(k.state).run([ev], flat).broke, null, `${e.file} ${b.name} ${a.breaks_at_text}`); n++
  }
  assert.ok(n > 3, String(n))
  for (const [, r] of all()) { const d = [...r.years!.ran_out].filter((v) => v >= 0).sort((a, b) => a - b); if (d.length) assert.equal(r.years!.median_day, d[Math.ceil(d.length / 2) - 1]) }
})

test('the facts name the hole, the bridge, the range and the profit', () => {
  const f = Object.fromEntries(facts(result('cleaning')).map((v) => [v.id, v.value])); assert.match(f.HOLE, /^£/); assert.equal(f.HOLE_DAYS, '35'); assert.match(f.BRIDGE, /^£/); assert.match(f.RANGE, /between/); assert.match(f.PROFIT, /^£/); assert.match(facts(result('bookshop')).find((v) => v.id === 'GAP')!.value, /^\$/)
})

// ------------------------------------------------------------------------------------------------ the last list

test('the first step and the remedy come before the rest, and are the same that the plans bring', () => {
  for (const [e, r] of all()) {
    const order: string[] = []; let early: Extract<Progress, { kind: 'first-step' }> | null = null, remedy: Plans['for_main'] | undefined
    runNow(e.company, e.context, { sales, search: 'first', years: YEARS, focus: e.about.focus ?? undefined, parts: ['plans'] }, (p) => { if (p.kind === 'start') assert.deepEqual(p.context, r.context); if (order.at(-1) !== p.kind) order.push(p.kind); if (p.kind === 'first-step') early = structuredClone(p); if (p.kind === 'remedy') remedy = p.for_main })
    assert.ok(order.indexOf('remedy') < order.indexOf('first-step') && order.indexOf('first-step') < order.indexOf('plans'))
    const f = r.plans!.first_step, got = early! as { first_step: Plans['first_step']; plan: Plan | null }; assert.deepEqual(remedy, r.plans!.for_main)
    if (!f) { assert.equal(got.first_step, null); assert.equal(got.plan, null); continue }
    const { on_frontier: _, ...mine } = got.plan!, { on_frontier: __, ...last } = r.plans!.plans[f.plan]; assert.deepEqual(mine, last, e.file); assert.equal(got.first_step!.plan, -1); assert.deepEqual({ ...got.first_step!, plan: f.plan }, f); assert.ok(r.plans!.slider.includes(f.plan))
  }
})

test('a first step that takes more than a tenth of the profit goes after the bridge, when the story recovers by itself', () => {
  let bridges = 0, plans = 0
  for (const [e, r] of all()) {
    const f = r.plans!.first_step; if (!f) continue
    const p = r.plans!.plans[f.plan], main = r.blows!.sets[r.blows!.main!], dear = p.price > 0.1 * r.average!.accounts.profit
    assert.equal(f.first, dear && main.bridge ? 'bridge' : 'plan', e.file)
    if (f.first === 'bridge') { bridges++; assert.deepEqual(f.bridge, main.bridge); assert.match(f.bridge_text!, new RegExp(`^Where to start: agree a bridge before you need it\\. A bridge of .+, ${main.bridge!.days} days: an estimate`)); assert.match(f.plan_text, /^The yearly plan comes after: .*% of what it earns before tax/); assert.equal(f.text, f.bridge_text + ' ' + f.plan_text) }
    else { plans++; assert.equal(f.bridge, null); assert.equal(f.text, f.plan_text); assert.match(f.text, /^Where to start: /) }
  }
  assert.ok(bridges >= 1 && plans >= 1); assert.equal(result('cleaning').plans!.first_step!.first, 'bridge'); assert.equal(result('transport').plans!.first_step!.first, 'plan')
})

test('the years with a plan are the same 10,000, living with it', () => {
  for (const name of ['transport', 'cleaning']) {
    const e = example(name), r = result(name), p = r.plans!.plans[r.plans!.slider.at(-1)!], y = planYears(e.company, e.context, { sales, years: YEARS }, p.items), P = y.bands.days.length
    assert.equal(y.got_through, p.got_through); assert.equal(y.money.length, r.years!.money.length); y.ran_out.forEach((d, i) => assert.equal(d < 0 ? 1 : 0, p.through[i], `${name} year ${i}`))
    p.changed.forEach((i, j) => { assert.equal(y.ran_out[i], p.changed_ran_out[j]); for (let k = 0; k < P; k++) assert.equal(y.money[i * P + k], p.changed_money[j * P + k]) })
    const none = planYears(e.company, e.context, { sales, search: 'first', years: 400 }, []), plain = runNow(e.company, e.context, { sales, search: 'first', years: 400, parts: ['years'] }).years!; assert.deepEqual(none.money, plain.money); assert.deepEqual(none.ran_out, plain.ran_out)
  }
})

test('the hole says what is missing each day, and the story what is lost at the sales that are left', () => {
  for (const [e, r] of all()) for (const s of r.blows!.sets.slice(0, 8)) {
    const m = s.hole.missing; assert.equal(m.length, 365); assert.ok(near(Math.max(...m), s.hole.deepest, 1e-6)); assert.equal(m.filter((v) => v > 0).length, s.hole.days); assert.ok(m[s.hole.from] > 0); for (let t = 0; t < 365; t++) if (m[t] > 0) assert.equal(s.money[t], 0, `${e.file} ${t}`)
  }
  const r = result('transport'), main = r.blows!.sets[r.blows!.main!], fuel = main.story.find((f) => f.kind === 'blow' && /fuel/.test(f.text))!, c = r.company, size = main.events.find((v) => r.library[v.blow].type === 'input_price')!.size, fall = main.events.find((v) => r.library[v.blow].type === 'demand_fall')!.size
  assert.ok(near(fuel.amount!, c.revenue_per_day * 30.4375 * c.suppliers[0].cost_rate * size * (1 - fall))); assert.match(fuel.text, /gets 48% dearer .* After putting 47% of that rise into its own prices, the company pays 26% more: €[\d,]+ a month, at the sales it has left/); assert.ok(near(size / (1 - 0.473), 0.484, 0.01))
})

test('what to do on Monday belongs to the level that is bought', () => {
  const p = result('cleaning').plans!.plans.flatMap((q) => q.items).find((t) => t.protection === 'faster_collection' && t.level === 1)!; assert.doesNotMatch(p.monday + p.limit + p.talk_to, /finance company|recourse/); assert.match(p.monday, /2% off/); for (const [, r] of all()) for (const q of r.plans!.plans) for (const t of q.items) assert.ok(t.monday && t.talk_to && t.limit, t.protection)
})

// ------------------------------------------------------------------------------------------------ blows made of two events

const TWO = [{ id: 'ai_p1', name: 'The truck workshop cannot deliver', sentence: 'The truck workshop cannot deliver for 4 months.', type: 'supplier_fails', target: 'workshop', per_year: 0.1, size: { median: 0, bad: 0, max: 0 }, duration: { median: 30, bad: 120 } },
  { id: 'ai_p1_b', name: 'Sales fall', sentence: 'Sales fall 27% for 5 months.', type: 'demand_fall', target: null, per_year: 0.3, size: { median: 0.12, bad: 0.27, max: 0.27 }, duration: { median: 60, bad: 150 } }] as ExtraBlow[]

test('a proposal of two events is one blow: one chance, one draw, one line, one count', () => {
  const e = example('transport'), one = oneBlow(TWO, 30), o = { sales, search: 'first', years: YEARS, extra_blows: [one] }, r = runNow(e.company, e.context, o), m = r.library.length, i = m - 1, b = r.library[i], plain = result('transport')
  assert.equal(m, plain.library.length + 1); assert.ok(b.proposed_by_ai && b.made_of!.length === 2 && b.made_of![1].later === 30); assert.match(b.bad_case, /^one blow made of two\. The truck workshop: no deliveries for 120 days\. 30 days later, 27% less sales for 150 days$/); assert.ok(b.assumptions.some((t) => /count as one blow/.test(t)))
  assert.equal(b.per_year, Math.min(0.1, plain.library.find((v) => v.key === 'supplier_fails:workshop')!.per_year, plain.library.find((v) => v.id === 'sales_fall')!.per_year), 'as rare as the rarer of the two')
  assert.equal(oneBlow([TWO[0]]).also, undefined); assert.ok(plain.library.every((v) => v.made_of === null))
  // in the years: both events always, on their days, and it counts as one
  const k = open(e.company, e.context, o), draw = createDraw(k.rows, throwLuck(k.rows, 1, YEARS)), path = new Float64Array(12), base = createDraw(k.rows.slice(0, -1), throwLuck(k.rows.slice(0, -1), 1, YEARS)); let came = 0
  for (let y = 0; y < YEARS; y++) { k.paths.fill(y, path); const ev = draw(y, k.paths.slump(path), Infinity), mine = ev.filter((v) => v.row === i); assert.ok(mine.length <= 1); if (!mine.length) continue; came++; assert.ok(mine[0].also && mine[0].also.later === 30 && mine[0].also.type === 'demand_fall' && mine[0].also.size <= 0.27); if (y < 400) assert.ok(base(y, k.paths.slump(path), Infinity).length <= ev.length) }
  assert.equal(r.counts!.came[i], came); assert.ok(Math.abs(came / YEARS - b.per_year) < 0.02, `${came / YEARS} ${b.per_year}`)
  // on the triangle and in the stories: one line, one cell with each other blow, one place in a set
  const live = r.blows!.alone.filter((a) => a.money.length).length; assert.equal(r.blows!.pairs.length, live * (live - 1) / 2); assert.ok(r.blows!.alone[i].breaks_at === null)
  const set = r.blows!.sets.find((s) => s.blows.includes(i))!; assert.ok(set.blows.length <= 2 && set.events.length === set.blows.length && set.proposed_by_ai); assert.match(set.text, /[Tt]he truck workshop cannot deliver and sales fall/)
  const told = set.story.filter((f) => f.kind === 'blow' && f.blow === i); assert.equal(told.length, 2); assert.match(told[0].text, /one blow made of two\. The truck workshop stops delivering/); assert.match(told[1].text, /the second part\. Sales fall 27%/); assert.equal(told[1].day - told[0].day, 30)
  const played_ = set.events.find((v) => v.blow === i)!; assert.equal(played_.also!.day, played_.day + 30); assert.match(played_.also!.date, /^\d+ [A-Z]/)
  for (const x of r.why!.causes) assert.equal(new Set(x.blows).size, x.blows.length); assert.ok(near(r.why!.need.reduce((a, c) => a + c, 0), 1))
  assert.equal(r.blows!.pairs.find((c) => [c.a, c.b].includes(i) && [c.a, c.b].includes(r.library.findIndex((v) => v.key === 'supplier_fails:workshop')))!.state, 'impossible', 'the workshop cannot stop twice at once')
})

test('the books of a blow made of two are those of its two events, with and without a plan', () => {
  const e = example('transport'), k = open(e.company, e.context, { sales, extra_blows: [oneBlow(TWO, 45)] }), b = k.rows.at(-1)!, r = prepare(k.state, { keep: true })
  for (const day of [0, 100, 330]) {
    const whole = bad(b, day), { also, ...first } = whole, second = { row: b.index, type: also!.type, target: also!.target, size: also!.size, duration: also!.duration, share: also!.share, day: day + 45 }, a = r.run([whole], flat), cash = a.cash.slice(), broke = a.broke, z = r.run(day + 45 < 365 ? [first, second] : [first], flat)
    assert.equal(broke, z.broke); assert.deepEqual(cash, z.cash)
  }
  const cured = plan(e.company, e.context, [['second_supplier', 3]]), o = { sales, extra_blows: [oneBlow(TWO, 45)] }, k2 = open(e.company, e.context, o), of = offers(k2.company, k2.context, accountsOf(k2.company, k2.context)).offers, w = new Workshop(k2.state, of, { first: new Float64Array(0), count: 0, years: 0, seed: 1 }, k2.paths, {} as any), c = new Uint8Array(of.length); c[of.findIndex((v) => v.entry.id === 'second_supplier')] = 3
  const s = w.build(c); assert.ok(s.rows.at(-1)!.duration.bad < b.duration.bad, 'a second supplier shortens its half'); assert.equal(s.rows.at(-1)!.also!.size.bad, b.also!.size.bad); assert.equal(k2.rows.at(-1)!.duration.bad, b.duration.bad, 'the company as it is, untouched'); void cured
  assert.deepEqual([...w.idsOf([bad(b, 0)])].sort(), ['sales_fall', 'supplier_fails'])
  // the whole run, with its plans, and its page through a message
  const all_ = runNow(e.company, e.context, { ...o, years: 600 }); assert.ok(all_.plans!.plans.length > 1); structuredClone(all_); assert.ok(!sentences(all_).some(([, t]) => /undefined|NaN/.test(t)))
})

test('a rise of prices with no supplier is of all that it buys; an unknown target stops with a sentence', () => {
  const e = example('transport'), x = { id: 'ai_all', name: 'Everything gets dearer', sentence: 'All it buys costs more.', type: 'input_price', target: null, per_year: 0.1, size: { median: 0.1, bad: 0.2, max: 0.2 }, duration: { median: 200, bad: 365 } } as ExtraBlow
  const r = runNow(e.company, e.context, { sales, search: 'first', years: 300, extra_blows: [x] }), i = r.library.length - 1, size = r.library[i].size.bad, set = oneSet(e.company, e.context, { sales, extra_blows: [x] }, [{ blow: i, day: 0 }]), f = set.story.find((v) => v.kind === 'blow')!
  assert.match(f.text, /All it buys gets \d+% dearer/); assert.ok(near(f.amount!, size * r.company.revenue_per_day * 30.4375 * r.company.suppliers.reduce((a, s) => a + s.cost_rate, 0)))
  const k = open(e.company, e.context, { sales, extra_blows: [x] }), run = prepare(k.state), a = run.run([bad(k.rows[i], 0)], flat).cash[25], z = run.run([], flat).cash[25]; assert.ok(a < z, 'it costs money in the books too')
  assert.ok(runNow(e.company, e.context, { sales, search: 'first', years: 200, extra_blows: [oneBlow([x, TWO[1]], 0)] }).library.at(-1)!.made_of)
  for (const [type, target] of [['input_price', 'nobody'], ['supplier_fails', null], ['customer_lost', 'workshop'], ['channel_closed', null]] as const) assert.throws(() => open(e.company, e.context, { extra_blows: [{ ...x, type, target }] }), /Unknown target of the added blow/)
})
