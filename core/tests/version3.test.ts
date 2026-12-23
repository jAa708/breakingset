// The second blind review of the code (23-Dec-2026): one test for each finding that belongs to core, by its number. Each one was run on the core of before
// (commit 8716635) and fails there.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXAMPLES, company as random, example, json, sales, near } from './helpers.ts'
import type { Company, Context, ExtraBlow, Options } from '../src/types.ts'
import { averageYear, blowsNeeded, oneSet, open, planYears, runNow, stepsOf, verdictOf } from '../src/run.ts'
import { prepare, type State } from '../src/model.ts'
import { bad, createDraw, throwLuck, type Played } from '../src/draw.ts'
import { copy, offers } from '../src/protections.ts'
import { Workshop } from '../src/plans.ts'
import { accountsOf } from '../src/complete.ts'
import { impossible } from '../src/library.ts'
import { DATES, search } from '../src/sets.ts'
import { portFromCore } from '../src/port.ts'
import { facts } from '../src/facts.ts'
import { runPlain } from '../src/plain.ts'
import { oneBlow } from '../src/library.ts'
import { adversary, toExtraBlows } from '../../ai/src/adversary.ts'
import { moneyIn } from '../src/format.ts'

const buyer = (id: string, share: number, days = 0, crowd = false) => ({ id, name: id, share, pays_in_days: days, crowd })
const base: Company = {
  name: 'Test', sector: 'transport', currency: 'USD', start_day: 0, revenue_per_day: 1000, season: Array(12).fill(1), cash: 10000, customers: [buyer('A', 1)], suppliers: [], other_variable_rate: 0, payroll_month: 0, rent_month: 0,
  other_fixed_month: 0, owner_month: 0, tax_month: 0, loans: [], line: { limit: 0, drawn: 0, rate_year: 0 }, can_cut: { payroll: 0, other: 0, lag_days: 1 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 },
}
const make = (c: Partial<Company>, x: Context = {}, o: Options = {}) => open({ ...base, ...c }, { equipment_year: 0, taxes_owed: 0, ...x }, o)
type K = ReturnType<typeof open>
const row = (k: K, key: string) => k.rows.find((b) => b.key === key)!
const menu = (k: K, c = k.company) => offers(c, k.context, accountsOf(c, k.context)).offers
const level = (k: K, id: string, i = 1) => menu(k).find((o) => o.entry.id === id)!.levels[i - 1]
const ledger = (k: K, events: Played[] = [], state: State = k.state) => prepare(state, { keep: true }).run(events, state.flat)
const play = (k: K, ...items: [string, number][]) => oneSet(k.given.company, k.given.context, k.options, items.map(([key, day]) => ({ blow: row(k, key).index, day })))
const extra = (type: ExtraBlow['type'], size = 1, target: string | null = null, more: Partial<ExtraBlow> = {}): ExtraBlow => ({ id: 'ai_' + type, name: type, sentence: type, type, target, per_year: 0.5, size: { median: size, bad: size, max: size }, duration: { median: 20, bad: 20 }, ...more })
const finish = <T>(g: Generator<unknown, T>) => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
const flat = (v = 1) => new Float64Array(12).fill(v)

test('1. no day before a blow depends on it: every blow and every pair of the library, in the six examples', () => {
  let pairs = 0, cut = 0, between = 0
  for (const e of EXAMPLES) {
    const k = open(e.company, e.context, { sales }), r = prepare(k.state, { keep: true }), none = r.run([], k.state.flat).cash.slice()
    const same = (a: Float64Array, b: Float64Array, day: number, what: string) => { for (let t = 0; t < day; t++) if (a[t] !== b[t]) assert.fail(`${e.file}: ${what}, day ${t} of ${day}: ${a[t]} and ${b[t]}`) }
    for (const day of [0, 60, 130, 230]) for (const a of k.rows) {
      const alone = r.run([bad(a, day)], k.state.flat), was = alone.cash.slice()
      const alone_at = alone.reacted
      if (alone_at !== null) cut++
      same(none, was, day, a.key)
      for (const b of k.rows) if (b !== a) { const later = day + 130; if (alone_at !== null && alone_at < later) between++; same(was, r.run([bad(a, day), bad(b, later)], k.state.flat).cash, later, `${a.key} and ${b.key}`); pairs++ }
    }
  }
  // with costs already cut when the second blow comes: there the cut could know of it
  assert.ok(pairs > 3000 && cut > 50 && between > 500, `${pairs} ${cut} ${between}`)
})
test('1. the cut is decided with what is known on the day: later months are taken like the current one', () => {
  const k = make({ cash: 0, payroll_month: 25000, can_cut: { payroll: 0.5, other: 0, lag_days: 1 }, scheduled: [{ day: 0, amount: 1001 }] })
  assert.equal(ledger(k, [bad(row(k, 'sales_fall'), 100)]).payroll_cut, 0)
  const falls = flat(); falls.fill(0.5, 6)                   // sales fall in July: nobody knows it on day 1, and on day 200 everybody does
  const r = prepare(k.state)
  assert.equal(r.cutOf([], falls, 1), 0); assert.ok(near(r.cutOf([], falls, 200), 0.5))
  assert.match(k.settings.costs_note, /with what is known that day/)
})
test('2. two blows of one day give the same accounts in any order', () => {
  const k = make({ cash: 1e6, insurance: { ...base.insurance, interruption_cover: 1, cyber_interruption_cover: 0 }, scheduled: [{ day: 200, amount: 1180000 }] }, { systems_share: 1, premises_share: 1 })
  const two = ['cyberattack', 'premises_stop'].map((id) => bad(row(k, id), 0)), a = ledger(k, two), kept = a.cash.slice()
  assert.deepEqual(ledger(k, two.toReversed()).cash, kept)
  assert.ok(two.every((e) => e.blow_index === e.row))
})
test('3 and 29. a lost customer that somebody replaces: alone, as the second half of a blow, and for the referee', () => {
  const o: Options = { regain: { part: 1, days: 30 }, extra_blows: [extra('staff_cost', 0, null, { also: { type: 'customer_lost', target: 'A', size: { median: 0, bad: 0, max: 0 }, duration: { median: 1, bad: 1 }, later: 0 } })] }, k = make({}, {}, o)
  assert.equal(ledger(k, [bad(row(k, 'customer_loss:A'), 0)]).cash[364], 345000)
  assert.equal(ledger(k, [bad(row(k, 'ai_staff_cost'), 0)]).cash[364], 345000)
  const c = { ...base, cash: 20000, rent_month: 10000 }, x = { equipment_year: 0, taxes_owed: 0 }, port = portFromCore(c, x, undefined, { regain: { part: 1, days: 30 } })
  assert.equal(port.simulate(c, [{ type: 'customer_lost', target: 'A', day: 0, size: 0, duration: 1, share: 0 } as any], x).broke, null)
})
test('4 and 5. the reserve: its words, its price and the books are one schedule, to the cent, and only while the owners are paid', () => {
  for (const owner of [12000, 5000, 800]) for (const i of [1, 2, 3]) {
    const k = make({ owner_month: owner, other_fixed_month: 9000 }), o = menu(k).find((v) => v.entry.id === 'cash_reserve')?.levels[i - 1]
    if (!o) continue
    const without = ledger(k).cash[364]
    o.apply(k.state)
    assert.ok(near(ledger(k).cash[364] - without, o.kept!.first_year), `${owner} ${i}`); assert.ok(o.kept!.first_year <= o.kept!.target)
  }
  const k = make({ cash: 0, owner_month: 10000, scheduled: [{ day: 100, amount: 1e6 }] })
  level(k, 'cash_reserve').apply(k.state)
  const s = ledger(k); assert.equal(s.cash[149] - s.cash[148], 1000)
})
test('6. the line on the screen never shows more than cash and unused credit', () => {
  const y = averageYear(make({ cash: 40, scheduled: [{ day: 29, amount: 100000 }] }))
  assert.ok(y.money[28] <= y.cash[28] + 1e-3)
  for (const e of EXAMPLES) {
    const k = open(e.company, e.context, { sales }), r = prepare(k.state, { keep: true }), m = new Float32Array(365)
    for (const b of k.rows) for (const day of [10, 200]) { const ev = [bad(b, day)], s = r.run(ev, k.state.flat); r.money(ev, k.state.flat, s, m); for (let t = 0; t < 365; t++) assert.ok(m[t] <= Math.max(0, s.cash[t] + s.limit[t] - s.drawn[t]) * (1 + 1e-6) + 1e-3, `${e.file} ${b.key} ${t}`) }
  }
})
test('7, 39 and 40. the result of the year is the one of its last day, also when it runs out before, and its recovery is told', () => {
  for (const c of [{ cash: 40, scheduled: [{ day: 29, amount: 100000 }] }, { rent_month: 35000 }, { cash: 0, owner_month: 50000 }]) { const y = averageYear(make(c)); assert.ok(near(y.cash[364] - y.drawn[364], (c.cash ?? 10000) + y.yearly_result, 1e-6)) }
  assert.equal(averageYear(make({ rent_month: 35000 })).yearly_result, 365 * 1000 - 12 * 35000)
  const y = averageYear(make({ cash: 0, owner_month: 50000 }))
  // short in January and, when the owners are paid again, in August: both are told, with the day from which it has money for good
  const s = ledger(make({ cash: 0, owner_month: 50000 }))
  assert.ok(y.repair && y.hole && y.hole.recovers === s.recovered && y.hole.times === 2 && /for 30 days in all\./.test(y.text) && /it recovers, from 7 September/.test(y.text), y.text)
})
test('8. two cuts of the credit line on the screen: the limit is the one of the engine', () => {
  const k = make({ line: { limit: 10000, drawn: 0, rate_year: 0 }, cash: 10 }, {}, { extra_blows: [extra('credit_cut', 0.5)], edits: { credit_cut: { size_bad: 0.5 } } }), y = play(k, ['credit_cut', 0], ['ai_credit_cut', 29])
  assert.equal(y.money[29], 32510); assert.match(y.story.filter((f) => f.kind === 'blow')[1].text, /from \$5,000 to \$2,500/)
})
test('9 and 70. each customer that leaves takes its own sales, and the sentence and its figure are one number', () => {
  const k = make({ cash: 1e6, customers: [buyer('A', 0.6, 30), buyer('B', 0.4, 30)] })
  assert.equal(play(k, ['customer_loss:A', 0], ['customer_loss:B', 30]).story.filter((f) => f.kind === 'blow')[1].amount, 12175)
  const w = make({}, { channels: [{ id: 'web', name: 'The web', share: 0.4 }] }), fall = row(w, 'sales_fall').size.bad, f = play(w, ['sales_fall', 0], ['platform_closed:web', 5]).story.filter((v) => v.kind === 'blow')[1]
  assert.ok(near(f.amount!, 30437.5 * (1 - fall) * 0.4, 1e-6), String(f.amount)); assert.match(f.text, /\$6,090|\$6,100/)
})
test('10 and 49. the last invoice and the claim of the insurer follow the invoices as they are paid', () => {
  const k = make({ customers: [buyer('A', 1, 30)] })
  assert.equal(play(k, ['customer_loss:A', 30]).story.find((f) => f.kind === 'invoices-late')?.day, 59)
  // a platform keeps its payments from day 0; its payer goes bust on day 10, wholly insured: what the story says is what comes into the account
  const h = make({ customers: [buyer('A', 0.6, 30), buyer('B', 0.4)], insurance: { ...base.insurance, credit_cover: 1, credit_wait_days: 20 } }, { channels: [{ id: 'web', name: 'The web', share: 0.6, paid_by: 'A' }] }), days = [['platform_closed:web', 0], ['customer_fails:A', 10]] as [string, number][]
  const paid = play(h, ...days).story.find((f) => f.kind === 'insurance')!, s = ledger(h, days.map(([key, d]) => bad(row(h, key), d))), size = row(h, 'customer_fails:A').size.bad
  assert.equal(paid.day, 30); assert.ok(near(paid.amount!, s.cash[30] - s.cash[29] - 400 * 0.4, 1e-6) && paid.amount! > 0.5 * size * 18000, `${paid.amount} ${s.cash[30] - s.cash[29]}`)
})
test('11. the sentence on the owners’ money says what came out of putting it in', () => {
  const c = { rent_month: 35000, scheduled: [{ day: 0, amount: 100000 }] }, y = averageYear(make(c)), m = y.repair!.remedies.find((v) => v.id === 'owner_money')!, then = ledger(make({ ...c, cash: base.cash + m.amount })).broke
  assert.notEqual(then, null); assert.match(m.text, /Even so, cash runs out on/); assert.equal(m.enough, false)
  const slow = averageYear(make({ rent_month: 32000 })).repair!.remedies.find((v) => v.id === 'owner_money')!
  assert.match(slow.text, /cash would run out in about \d+ months|enough for the three years/)
})
test('12. «never without money» is said only when it is so', () => {
  const y = play(make({ cash: 0, scheduled: [{ day: 0, amount: 2500 }] }), ['staff_cost_jump', 30])
  assert.equal(y.ran_out, -1); assert.equal(y.hole.missing[0], 1500); assert.equal(y.hole.days, 2); assert.equal(y.hole.deepest, 1500); assert.match(y.hole.text, /Fewer than ten in a row/)
  assert.ok(y.story.some((f) => f.kind === 'short')); assert.ok(!y.story.some((f) => /gets through the year/.test(f.text) && /lowest/i.test(f.kind)))
  assert.equal(play(make({}), ['staff_cost_jump', 30]).hole.text, 'It is never without money.')
})
test('28. two blows that cannot come together never come together in a random year', () => {
  const e = example('transport'), k = open(e.company, { ...e.context, imports_share: 1 }, { sales, edits: { input_price: { per_year: 0.9 }, currency_move: { per_year: 0.9 } } }), draw = createDraw(k.rows, throwLuck(k.rows, 1, 400)), path = new Float64Array(12)
  let either = 0
  for (let p = 0; p < 400; p++) {
    k.paths.fill(p, path)
    const found = draw(p, k.paths.slump(path), Infinity)
    if (found.some((v) => v.type === 'currency')) either++
    for (const a of found) for (const b of found) if (a !== b) assert.ok(!impossible(k.rows[a.row], k.rows[b.row]), `${p}: ${k.rows[a.row].key}, ${k.rows[b.row].key}`)
  }
  assert.ok(either > 50, String(either))
})
test('30. no protection makes a blow longer or larger', () => {
  const s = { ...example('transport').company.suppliers[1], replace_days: 1, buffer_days: 0 }, k = make({ suppliers: [s] }, {}, { edits: { [`supplier_fails:${s.id}`]: { days_median: 1, days_bad: 1 } } })
  level(k, 'second_supplier').apply(k.state)
  assert.ok(row({ ...k, rows: k.state.rows } as K, `supplier_fails:${s.id}`).duration.bad <= 1)
  for (const e of EXAMPLES) for (const short of [false, true]) {
    const fresh = () => { const v = open(e.company, e.context, { sales }); v.state = copy(v.state); if (short) for (const b of v.state.rows) b.duration = { median: 1, bad: 1 }; return v }
    menu(fresh()).forEach((o, i) => o.levels.forEach((_, j) => { const v = fresh(), was = v.state.rows.map((b) => ({ ...b.duration, size: b.size.bad })); menu(v)[i].levels[j].apply(v.state); v.state.rows.forEach((b, n) => assert.ok(b.duration.bad <= was[n].bad && b.duration.median <= was[n].median && b.size.bad <= was[n].size + 1e-12, `${e.file} ${o.entry.id} ${j} ${b.key}`)) }))
  }
})
test('31. the costs that come back are the ones of that payday, grown with the sales', () => {
  const k = make({ cash: 0, scheduled: [{ day: 0, amount: 2600 }], grow_costs: 0.5, other_fixed_month: 1000, can_cut: { payroll: 0, other: 1, lag_days: 1 } }), r = prepare(k.state, { keep: true }), f = flat(1.5), { sim, back } = r.settle([], f, r.run([], f))
  assert.ok(back !== null); assert.equal(sim.cash[back] - sim.cash[back - 1], 1500 - 1000 * (1 + 0.5 * (1.5 - 1.1)))
})
test('32. a protection on its own is judged by every year: what it saves, what it sinks and the difference', () => {
  const { company, context } = example('bookshop'), o = { sales, years: 3000 }, z = runNow(company, context, { ...o, parts: ['years', 'blows', 'plans'] }), judged = z.plans!.protections.filter((p) => p.judged)
  assert.ok(judged.length > 3)
  for (const p of judged) {
    const j = p.judged!, again = planYears(company, context, o, [{ protection: p.id, level: j.level }]), was = z.years!
    let saved = 0, sunk = 0
    again.ran_out.forEach((d, y) => { if (d < 0 && was.ran_out[y] >= 0) saved++; if (d >= 0 && was.ran_out[y] < 0) sunk++ })
    assert.deepEqual([j.saved, j.sunk, j.got_through], [saved, sunk, again.got_through], p.id)
    if (p.verdict !== 'beyond-a-year') assert.equal(p.verdict, verdictOf(saved, sunk), p.id)
    if (saved || sunk) { assert.doesNotMatch(p.reason, /changes nothing/i); assert.match(p.reason, new RegExp(`saves ${saved.toLocaleString('en-US')} years? and sinks ${sunk.toLocaleString('en-US')} years?`)) }
  }
  assert.ok(judged.some((p) => p.verdict === 'harms'))
})
test('32. «helps» and «harms» only over two standard deviations of the years that change, at each side of the limit', () => {
  // 2 x sqrt(25) = 10: 17 against 8 is under it, 18 against 7 is over; 2 x sqrt(4) = 4: exactly on the limit it is still little
  const cases: [number, number, ReturnType<typeof verdictOf>][] = [[17, 8, 'changes-little'], [18, 7, 'helps'], [8, 17, 'changes-little'], [7, 18, 'harms'], [4, 0, 'changes-little'], [5, 0, 'helps'], [0, 4, 'changes-little'], [0, 5, 'harms'], [3, 5, 'changes-little'], [50, 50, 'changes-little'], [1, 0, 'changes-little'], [0, 0, 'changes-nothing']]
  for (const [saved, sunk, word] of cases) assert.equal(verdictOf(saved, sunk), word, `${saved} ${sunk}`)
})
test('32. what helps and costs more than the plans go up to is said as such, not as «nothing helps»', () => {
  const { company, context } = example('laboratory'), P = runNow(company, context, { sales, parts: ['years', 'plans'] }).plans!, v = P.protections.find((p) => p.id === 'variable_costs')!
  assert.equal(v.verdict, 'helps'); assert.match(v.reason, /in the first year, over the \$260,000 \(2\.5% of a year's sales\) that the plans go up to/); assert.match(P.text, /^No plan of up to \$260,000 a year, 2\.5% of its sales, gets even 15 more of the 10,000 years through\./)
})
test('36. nobody loses more than all of its sales', () => {
  const k = make({}, {}, { edits: { sales_fall: { size_bad: 2 }, credit_cut: { size_bad: 5 } } })
  assert.equal(row(k, 'sales_fall').size.bad, 1); assert.equal(row(k, 'credit_cut').size.bad, 1)
  assert.equal(play(k, ['sales_fall', 0]).story.find((f) => f.kind === 'blow')!.amount, 30437.5)
})
test('37. how often sales fall is read off the sales: an edit changes nothing and says nothing', () => {
  const e = example('transport'), of = (v: number) => open(e.company, e.context, { sales, edits: { sales_fall: { per_year: v } } }), a = of(0), b = of(0.99), i = row(a, 'sales_fall').index
  assert.equal(a.infos[i].per_year, b.infos[i].per_year); assert.equal(b.infos[i].per_year_from, 'sales'); assert.equal(b.infos[i].edited, false)
  assert.equal(open(e.company, e.context, { sales, edits: { credit_cut: { per_year: 0.3 } } }).infos.find((v) => v.id === 'credit_cut')!.per_year_from, 'person')
})
test('38. the pairs are looked for around their worst dates, and what is not found is said as such', () => {
  let more = 0
  for (const name of ['transport', 'cleaning', 'seller']) {
    const e = example(name), k = open(e.company, e.context, { sales }), run = () => prepare(k.state, { fixedSales: true }), grid = finish(search(run(), k.rows, {})), fine = finish(search(run(), k.rows, { refine: true })), key = (p: { rows: number[] }) => p.rows.toSorted().join()
    const has = new Set(fine.pairs.map(key)), alone = new Set(fine.alone.filter((a) => a?.broke != null).map((a) => a!.row))
    for (const p of grid.pairs) assert.ok(has.has(key(p)) || p.rows.some((r) => alone.has(r)), `${name}: the refined search loses ${key(p)}`)
    for (const p of fine.pairs) assert.notEqual(prepare(k.state).run(p.events, k.state.flat).broke, null)
    more += fine.pairs.length - grid.pairs.length
  }
  assert.ok(more > 3, String(more))
  const e = example('laboratory'), k = open(e.company, e.context, { sales, years: 50 }), b = finish(blowsNeeded(k, null)).blows
  assert.equal(b.needed, 4); assert.match(b.text, /on the dates tried/); assert.match(b.how, /not a proof/)
  assert.match(facts(runNow(e.company, e.context, { sales, years: 50, parts: ['average', 'years', 'blows'] })).find((f) => f.id === 'NEEDED')!.value, /on the dates tried/)
})
// Not a finding: what must stay true now that the search looks at more dates.
test('38. the triangle and the search with a plan use the same dates as the page and the plain run', () => {
  for (const e of EXAMPLES) { const r = runNow(e.company, e.context, { sales, years: 60, parts: ['blows'] }), p = runPlain(e.company, e.context, { sales, years: 1 }); assert.equal(p.blows_needed, Math.min(3, r.blows!.needed), e.file) }
})
test('41. «weak sales» is not said of a company that runs short in a normal year', () => {
  const k = runNow({ ...base, rent_month: 80000 }, { equipment_year: 0, taxes_owed: 0 }, { sales, trend: 0.5, years: 50, parts: ['years', 'why'] }).why!
  assert.equal(k.own, true); assert.doesNotMatch(JSON.stringify(k), /weak sales/i)
  const e = example('cleaning'), w = runNow(e.company, e.context, { sales, years: 400, parts: ['years', 'why'] }).why!
  assert.equal(w.own, false); assert.equal(w.behind[0].name, 'Weak sales, no blow')
})
test('44 and 45. a company without bills has no days of bills, and shares are shown as they are used', () => {
  assert.equal(accountsOf({ ...base, cash: 0 }, { equipment_year: 0 }).cash_days, null)
  const k = make({ customers: [buyer('A', 0.2), buyer('B', 0.2)] })
  assert.deepEqual(k.company.customers.map((a) => a.share), [0.5, 0.5])
})
test('47. an accepted proposal closes the channel it names, with the share of that one', () => {
  const x: Context = { channels: [{ id: 'a', name: 'A', share: 0.1 }, { id: 'b', name: 'B', share: 0.8 }] }, k = make({ rent_month: 18000 }, x, { extra_blows: [extra('channel_closed', 0, 'b')] })
  assert.equal(row(k, 'ai_channel_closed:b').bad_share, 0.8)
})
test('48. a fee on invoices is paid on the invoices that the rest of the plan leaves: searched, charged and shown', () => {
  const k = make({ customers: [buyer('A', 1, 30)] }), os = menu(k), w = new Workshop(k.state, os, {} as any, k.paths, {} as any), pick = (cap: number, fin: number) => Uint8Array.from(os, (o) => ({ customer_cap: cap, faster_collection: fin } as Record<string, number>)[o.entry.id] ?? 0)
  const both = pick(1, 2), capped = w.build(pick(1, 0)), price = menu(k, capped.company).find((o) => o.entry.id === 'faster_collection')!.levels[1].price
  assert.equal(w.cost(both) - w.cost(pick(1, 0)), price); assert.ok(price < level(k, 'faster_collection', 2).price)
  assert.ok(near(w.build(both).yearly + w.build(both).one_off, capped.yearly + capped.one_off + price))
})
test('60. a set without blows is the year without blows', () => {
  const s = oneSet({ ...base, rent_month: 40000 }, { equipment_year: 0, taxes_owed: 0 }, {}, [])
  assert.ok(s.ran_out > 0); assert.equal(s.ran_out, averageYear(make({ rent_month: 40000 })).ran_out); assert.match(s.text, /^No blow/)
})
test('61 and 62. a number of years or an amount that means nothing is refused with a sentence', () => {
  for (const years of [0, -1, 1.5, NaN, Infinity, 1e9]) assert.throws(() => runNow(base, {}, { years, parts: ['years'] }), RangeError)
  for (const c of [{ scheduled: [{ day: 0, amount: 1e50 }] }, { tax_month: 1e50 }, { loans: [{ id: 'l', balance: 1e50, payment_month: 1, months_left: 2 }] }]) assert.throws(() => averageYear(make(c)), /too large/)
})
test('63. a blow made of two is never likelier than its rarer half, also after an edit of the kind; only an edit of itself counts, and is said', () => {
  const two = extra('cyberattack', 1, null, { per_year: 0.5, share: 1, also: { type: 'lawsuit', target: null, size: { median: 5, bad: 5, max: 5 }, duration: { median: 1, bad: 1 }, later: 5 } }), rare = (o: Options) => { const k = make({}, { systems_share: 1 }, { extra_blows: [two], ...o }), i = k.infos.find((v) => v.key === 'ai_cyberattack')!; return { i, most: Math.min(...['cyberattack', 'lawsuit'].map((id) => k.infos.find((v) => v.id === id)!.per_year)) } }
  const plain = rare({}); assert.ok(plain.i.per_year <= plain.most + 1e-12 && plain.i.per_year_from === 'ai')
  const kind = rare({ edits: { cyberattack: { per_year: 0.001 } } }); assert.ok(kind.i.per_year <= 0.001 + 1e-12)
  const own = rare({ edits: { ai_cyberattack: { per_year: 0.9 } } }); assert.equal(own.i.per_year, 0.9); assert.equal(own.i.per_year_from, 'person'); assert.match(own.i.assumptions.join(' '), /You wrote how often/); assert.doesNotMatch(own.i.assumptions.join(' '), /as rare in a year/)
})
test('64. a proposal of a kind that this company does not have is held to the published case all the same', () => {
  const port = portFromCore(base, { systems_share: 0, equipment_year: 0, taxes_owed: 0 }), t = port.tryBlow({ type: 'cyberattack', target: null, day: 0, size: 200, duration: 900, share: 1 } as any)
  assert.equal(t.cut, true); assert.ok(t.used.size <= 60 && t.used.duration < 200 && t.used.share === 0, JSON.stringify(t.used))
})
test('65. nothing to finance, nothing offered; a price that is not a number stops', () => {
  const k = make({ customers: [buyer('A', 0, 30), buyer('all', 1, 30, true)] }), o = menu(k).find((v) => v.entry.id === 'faster_collection')
  assert.ok(!o || o.levels.every((l) => l.price > 0 && Number.isFinite(l.price)), JSON.stringify(o?.levels.map((l) => l.price))); assert.ok(!o?.levels.some((l) => l.name.match(/finance/i)))
  for (const e of EXAMPLES) { const v = open(e.company, e.context, { sales }); for (const f of menu(v)) for (const l of f.levels) assert.ok(l.price > 0 || l.kept || !l.invoices, `${e.file} ${f.entry.id} is free`) }
})
test('letters: the discount goes to the customer that qualifies for it, and without one nothing is said of a discount', () => {
  const slow = { ...base, customers: [buyer('Big', 0.6, 5), buyer('Slow', 0.4, 60)] }, r = runNow(slow, { equipment_year: 0, taxes_owed: 0 }, { sales, years: 200, parts: ['average', 'years', 'blows', 'plans'] })
  const plan = (level: number) => ({ ...r, plans: { ...r.plans!, plans: [r.plans!.plans[0], { ...r.plans!.plans[0], items: [{ protection: 'faster_collection', level, name: '', what: 'x', price: 1, price_next: 1, amount: null, monday: 'Call Slow.', talk_to: '', limit: '' }] }], slider: [0, 1] } }), get = (v: ReturnType<typeof plan>, id: string) => facts(v as any, 1).find((f) => f.id === id)?.value
  assert.equal(get(plan(1), 'CUSTOMER'), 'Slow'); assert.equal(get(plan(1), 'DAYS_NOW'), '60'); assert.ok(get(plan(1), 'DISCOUNT')); assert.equal(get(plan(1), 'S6'), 'Call Slow.')
  for (const id of ['DISCOUNT', 'DISCOUNT_DAYS', 'DAYS_WANTED']) assert.equal(get(plan(2), id), undefined, id)
})
test('13.8. of two starts that leave the same room the first one stays, and «no size breaks it» is said only when no start does', () => {
  let hidden = 0, ties = 0
  for (const e of EXAMPLES) {
    const k = open(e.company, e.context, { sales }), r = prepare(k.state, { fixedSales: true }), { alone, pairs } = finish(search(r, k.rows, { limits: true, refine: true })), near_ = 1e-9 * k.company.revenue_per_day
    if (r.run([], k.state.flat).broke !== null) continue
    for (const a of alone) {
      if (!a) continue
      const b = k.rows[a.row], rooms = DATES.map((d) => { const s = r.run([bad(b, d)], k.state.flat); return { d, broke: s.broke, room: s.min_room } }), same = rooms.filter((s) => s.broke === a.broke && Math.abs(s.room - a.min_room) <= Math.max(near_, 1e-9 * Math.abs(a.min_room)))
      assert.equal(a.event.day, same[0].d, `${e.file} ${b.key}`); if (same.length > 1) ties++
      const most = b.dial === 'size' ? b.size.max : b.dial === 'duration' ? 365 : 1, breaks = (d: number, v = most) => r.run([{ ...bad(b, d), [b.dial!]: v }], k.state.flat).broke !== null
      if (b.dial && a.breaks_at === null) for (const d of DATES) assert.ok(most <= a.event[b.dial] || !breaks(d), `${e.file} ${b.key}: day ${d}`)
      if (b.dial && a.breaks_at !== null) { assert.ok(breaks(a.breaks_day, a.breaks_at), `${e.file} ${b.key}`); if (a.breaks_day !== a.event.day) hidden++ }
    }
    for (const p of pairs) assert.ok(p.events[0].day <= p.events[1].day)
  }
  assert.ok(ties > 5 && hidden > 0, `${ties} ${hidden}`)
})
test('the slider: two steps that print the same price are one, and what is only in the one taken out is not said to be in a plan', () => {
  const print = moneyIn('GBP'), step = (money: number, got_through: number) => ({ money, got_through }), run = (xs: [number, number][], keep?: number) => { const all = xs.map(([m, g]) => step(m, g)); return stepsOf(all, print, keep === undefined ? undefined : all[keep]).map((p) => p.money) }
  assert.deepEqual(run([[0, 10], [26960, 20], [27000, 30]]), [0, 27000]); assert.deepEqual(run([[0, 10], [26960, 30], [27000, 20]]), [0, 26960])          // more years
  assert.deepEqual(run([[0, 10], [26960, 20], [27000, 20]]), [0, 26960])                                                                                // a tie: the cheaper
  assert.deepEqual(run([[0, 10], [26900, 20], [27000, 30]]), [0, 26900, 27000])                                                                         // £26,900 and £27,000 are two prices
  assert.deepEqual(run([[0, 10], [26960, 20], [27000, 30], [27040, 40], [30000, 50]]), [0, 27040, 30000]); assert.deepEqual(run([[0, 10], [0.2, 20]]), [0, 0.2])
  assert.deepEqual(run([[0, 10], [26960, 20], [27000, 30]], 1), [0, 26960])                                                                             // where to start is always on the slider
  const list = [...EXAMPLES.map((e) => [e.file, e.company, e.context, 10000] as const), ...Array.from({ length: 12 }, (_, i) => { const c = random(40 + i); return [`random ${40 + i}`, c.company, c.context, 1500] as const })]
  for (const [name, c, x, years] of list) {
    const P = runNow(c, x, { sales, years, parts: ['average', 'years', 'blows', 'plans'] }).plans!, printed = P.slider.slice(1).map((i) => moneyIn(c.currency)(P.plans[i].money)), offered = new Set([...P.slider, P.no_pair, P.no_single, P.first_step?.plan].flatMap((i) => i == null ? [] : P.plans[i].items.map((t) => t.protection)))
    assert.equal(new Set(printed).size, printed.length, `${name}: ${printed}`); assert.equal(P.plans[P.slider[0]].items.length, 0, name)
    if (P.first_step) assert.ok(P.slider.includes(P.first_step.plan), name)
    for (const p of P.protections) assert.equal(p.verdict === 'in-a-plan', offered.has(p.id), `${name} ${p.id}`)
  }
})
test('one search for everybody: an idea of the AI is judged on the dates of the triangle, and its row plays that very year', async () => {
  const recorded = json('web/recorded.json').examples, replay = (texts: string[]) => { let k = 0; return { id: 'recorded', where: 'this-computer', says: '', async ask() { if (k >= texts.length) throw new Error('nothing more was recorded'); return texts[k++] } } as any }
  let ideas = 0, pairs = 0, broke = 0, screen = 0
  for (const e of EXAMPLES) {
    const known: any = { channels: [], in_place: [], ...e.context }, port = portFromCore(e.company, known, sales), out = await adversary(e.company, known, port, replay(recorded[e.file.replace('.json', '')].adversary), { lang: 'en' }), shown = new Set(out.found.map((f) => f.proposal.id))
    for (const f of out.judged) {
      const p = f.proposal, parts = toExtraBlows(p, port.library), blow = oneBlow(parts, p.later, p.fact.text), said = port.judge(parts, p.later), o: Options = { sales, years: 1, extra_blows: [blow] }, r = runNow(e.company, known, { ...o, parts: ['average', 'blows'] }), B = r.blows!, me = r.library.length - 1, what = `${e.file} ${p.id}`
      const playedYear = (events: { blow: number; day: number }[]) => oneSet(e.company, known, o, events), agrees = (v: typeof said.alone, s: ReturnType<typeof playedYear>, who: string) => { assert.equal(v.ran_out ?? -1, s.ran_out, who); assert.equal(v.ran_out_date ?? '', s.ran_out_date, who); assert.ok(near(v.missing, s.hole.deepest), who) }
      ideas++
      assert.equal(said.without.ran_out, r.average!.ran_out, what)
      // alone: the entry of the blow in the list of the page, and that year played
      assert.equal(said.alone.day, B.alone[me].start, what); assert.equal(said.alone.ran_out, B.alone[me].ran_out, what); agrees(said.alone, playedYear([{ blow: me, day: said.alone.day }]), what)
      const own = B.sets.find((s) => s.blows.length === 1 && s.blows[0] === me)
      if (r.average!.ran_out === null && said.alone.ran_out !== null) { assert.ok(own, what); agrees(said.alone, own!, what) }
      // with each blow of the library: the cell, its set and the year that is played
      for (const c of B.pairs.filter((c) => c.a === me || c.b === me)) {
        const other = c.a === me ? c.b : c.a, w = said.with_each.find((v) => v.id === r.library[other].key), who = `${what} with ${r.library[other].key}`
        if (c.state === 'one-is-enough' || c.state === 'impossible') { assert.equal(w, undefined, who); continue }
        pairs++
        assert.ok(w, who); assert.equal(c.state === 'breaks', w!.ran_out !== null, who)
        const row = playedYear([{ blow: me, day: w!.days[0] }, { blow: other, day: w!.days[1] }]); agrees(w!, row, who)
        if (c.set !== null) { broke++; const s = B.sets[c.set]; assert.deepEqual([me, other].map((b) => s.events.find((v) => v.blow === b)!.day), w!.days, who); agrees(w!, s, who); assert.equal(s.text, row.text, who) } else assert.ok(Math.abs(c.lowest! - w!.min_room) <= 1e-6 * Math.max(1, Math.abs(c.lowest!)), who)
      }
      // and what the AI side says on the screen is that same year
      if (!shown.has(p.id) || !f.lethal) continue
      screen++
      assert.equal(f.lethal.broke, f.lethal.with.length ? said.with_each.find((w) => w.id === f.lethal!.with[0].id)?.ran_out : said.alone.ran_out, `${what}: the sentence of the AI`)
    }
  }
  assert.ok(ideas > 15 && pairs > 150 && broke > 10 && screen > 4, `${ideas} ideas, ${pairs} pairs, ${broke} break, ${screen} on the screen`)
})
test('one search for everybody: the referee gives the triangle back for the blows of the library, also with ideas already accepted and edits', () => {
  let cells = 0
  for (const name of ['transport', 'cleaning', 'seller']) {
    const e = example(name), kept: ExtraBlow = extra('demand_fall', 0.2, null, { id: 'ai_kept' }), o: Options = { extra_blows: [kept], edits: { credit_cut: { size_bad: 0.5 } }, regain: { part: 0.5, days: 60 } }, port = portFromCore(e.company, e.context, sales, o), r = runNow(e.company, e.context, { ...o, sales, years: 1, parts: ['blows'] }), i = r.library.findIndex((b) => b.id === 'ai_kept'), said = port.judge(kept)
    assert.equal(said.alone.ran_out, r.blows!.alone[i].ran_out); assert.equal(said.alone.day, r.blows!.alone[i].start)
    for (const c of r.blows!.pairs.filter((v) => v.a === i || v.b === i)) { const w = said.with_each.find((v) => v.id === r.library[c.a === i ? c.b : c.a].key); if (c.state !== 'breaks' && c.state !== 'gets-through') continue; cells++; assert.equal(w!.ran_out, c.set === null ? null : r.blows!.sets[c.set].ran_out, `${name} ${w!.id}`) }
    for (const s of port.singles()) { const j = r.library.findIndex((b) => b.key === s.id), a = r.blows!.alone[j]; assert.deepEqual([s.day, s.ran_out], [a.start, a.ran_out], `${name} ${s.id}`) }
    assert.deepEqual(port.judge(kept, 0, null).with_each, []); assert.deepEqual(port.judge(kept, 0, 'credit_cut').with_each, said.with_each.filter((w) => w.id === 'credit_cut'))
  }
  assert.ok(cells > 30, String(cells))
})
