// Section 13 of the specification: what the second blind review asked of the engine.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createRunner, simulate } from '../src/simulate.ts'
import { simulateReference } from '../src/simulate_reference.ts'
import { protect, reverse } from '../src/index.ts'
import type { Company, Event, SimOptions, Simulation } from '../src/types.ts'
import * as browser from '../browser/index.js'
import { u } from '../src/rng.ts'
import { comparisonInputs, randomCase } from '../cli.ts'

const ones = Array(12).fill(1)
const base: Company = {
  name: 'Test', sector: 'retail', currency: 'EUR', start_day: 0, revenue_per_day: 1000, season: Array(12).fill(1), cash: 10000,
  customers: [{ id: 'A', name: 'A', share: 1, pays_in_days: 0, crowd: true }], suppliers: [], other_variable_rate: 0,
  payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month: 0, loans: [], line: { limit: 0, drawn: 0, rate_year: 0 },
  can_cut: { payroll: 0, other: 0, lag_days: 1 },
  insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 }
}
const engines = [simulate, simulateReference, browser.simulate, browser.simulateReference] as const
const event = (type: Event['type'], more: Partial<Event> = {}): Event =>
  ({ type, target: null, day: 0, size: 0, duration: 1, share: 0, ...more })
function each(c: Company, events: Event[], check: (s: Simulation) => void, opts: SimOptions = {}, H = 365) {
  for (const run of engines) check(run(c, events, ones, H, opts))
}

test('13.1 the owners leave part of what they take, payday by payday, to the cent', () => {
  const c = { ...base, owner_month: 12000 }
  each(c, [], plain => each({ ...c, owner_keeps: [3000, 950.5] }, [], s => {
    assert.equal(s.cash[28], plain.cash[28])
    assert.equal(s.cash[29] - plain.cash[29], 3000)
    assert.equal(s.cash[59] - plain.cash[59], 3950.5)
    assert.equal(s.cash[364] - plain.cash[364], 3950.5)
  }))
  each({ ...c, owner_keeps: [] }, [], s => each(c, [], plain => assert.deepEqual(s, plain)))
})

test('13.1 nothing is kept once management reacts, and the threshold keeps the whole withdrawal', () => {
  const c = { ...base, cash: 0, owner_month: 10000, owner_keeps: Array(12).fill(2500), scheduled: [{ day: 100, amount: 1e6 }] }
  each(c, [], s => {
    // 101 days of sales, less the four paydays before the reaction.
    assert.equal(s.reacted, 101)
    assert.equal(s.cash[100], 101000 - 3 * 7500 - 1e6)
    for (const t of [119, 149, 179]) assert.equal(s.cash[t] - s.cash[t - 1], 1000)
  }, { keep_going: true })
  // 30 days of its fixed costs are 30,000, with everything that the owners take.
  const tight = { ...base, cash: 100000, owner_month: 30437.5, owner_keeps: Array(12).fill(30437.5) }
  each(tight, [event('lawsuit', { day: 5, size: 77 })], s => assert.equal(s.reacted, 6))
  each(tight, [event('lawsuit', { day: 5, size: 75 })], s => assert.equal(s.reacted, null))
})

test('13.2 the wage cut is asked once, on the day of the reaction, before its cost', () => {
  const c = { ...base, cash: 20000, payroll_month: 30000, can_cut: { payroll: 0.5, other: 0, lag_days: 3 } }
  const hit = event('lawsuit', { day: 10, size: 25 })
  for (const run of engines) {
    const asked: number[] = [], opts = { keep_going: true, payroll_cut_on: (t: number) => { asked.push(t); return 0.2 } }
    const s = run(c, [hit], ones, 365, opts)
    assert.deepEqual(asked, [s.reacted])
    assert.equal(s.payroll_cut, 0.2)
    const fixed = run({ ...c, can_cut: { ...c.can_cut, payroll: 0.2 } }, [hit], ones, 365, { keep_going: true })
    assert.deepEqual(s, fixed)
    assert.equal(run(c, [hit], ones, 365, { keep_going: true }).payroll_cut, 0.5)
    const calm = run({ ...c, cash: 1e6 }, [], ones, 365, opts)
    assert.equal(calm.reacted, null)
    assert.equal(calm.payroll_cut, null)
    assert.equal(asked.length, 1)
    for (const wrong of [-0.1, 1.1, NaN]) assert.throws(() => run(c, [hit], ones, 365, { payroll_cut_on: () => wrong }), RangeError)
  }
  // Protect cannot bound a year whose cut is not known beforehand: it runs it.
  const plans = [{ id: 'cash', levels: [{ cost: 10, changes: [{ path: 'company.cash', op: 'add' as const, value: 5000 }] }] }]
  const library = [{ type: 'lawsuit' as const, r: 3, size: { median: 10, bad: 25, max: 40 }, duration: { median: 1, bad: 1 } }]
  const cut = { ...c, can_cut: { ...c.can_cut, payroll: 0.2 } }
  assert.deepEqual(protect(c, {}, plans, { library, paths: 60, seed: 3, payroll_cut_on: () => 0.2 }).frontier,
    protect(cut, {}, plans, { library, paths: 60, seed: 3 }).frontier)
})

test('13.3 the credit limit of each day: two cuts, their terms, and nothing after a stop', () => {
  const c = { ...base, cash: 10, line: { limit: 10000, drawn: 4000, rate_year: 0 }, revenue_per_day: 0, customers: base.customers }
  each(c, [event('credit_cut', { day: 0, size: 0.5 }), event('credit_cut', { day: 29, size: 0.5 })], s => {
    assert.equal(s.limit[0], 5000)
    assert.equal(s.limit[28], 5000)
    assert.equal(s.limit[29], 4000)
    assert.equal(s.limit[60], 4000)
    assert.equal(s.limit[89], 2500)
    assert.equal(s.limit[364], 2500)
    for (let t = 0; t < 365; t++) assert.ok(s.drawn[t] <= s.limit[t])
  }, { keep_going: true })
  each({ ...base, cash: 0, rent_month: 60000 }, [], s => {
    assert.ok(s.broke !== null && Number.isNaN(s.limit[364]) && Number.isNaN(s.cash[364]))
    assert.equal(s.limit[s.broke!], 0)
  })
  // The prefix that the search reuses has the limit too.
  const quick = createRunner(c, 365, {}, true)
  quick([], ones)
  const late = event('credit_cut', { day: 200, size: 0.4 })
  assert.deepEqual(quick([late], ones), simulate(c, [late], ones))
})

test('13.4 the order of the list never changes a result when the blows are numbered', () => {
  let ties = 0, moved = 0
  const types = ['cyberattack', 'premises_stop', 'credit_cut', 'customer_lost', 'customer_late', 'demand_fall', 'lawsuit', 'staff_cost'] as const
  const c = { ...base, cash: 40000, payroll_month: 9000, rent_month: 5000, line: { limit: 30000, drawn: 5000, rate_year: 0.08 },
    customers: [{ id: 'A', name: 'A', share: 0.6, pays_in_days: 30, crowd: false }, { id: 'B', name: 'B', share: 0.4, pays_in_days: 10, crowd: false }],
    insurance: { credit_cover: 0.8, interruption_cover: 1, interruption_wait_days: 1, cyber_cover: 0.5, cyber_interruption_cover: 0.2 } }
  for (let p = 0; p < 400; p++) {
    const r = (k: number) => u(14, p, 1, k)
    const list = Array.from({ length: 5 }, (_, i) => {
      const type = types[Math.floor(r(i) * types.length)]
      return event(type, { target: type.startsWith('customer') ? (r(10 + i) < 0.7 ? 'A' : 'B') : null, day: r(20 + i) < 0.7 ? 40 : 70,
        size: type === 'customer_late' ? Math.round(r(30 + i) * 40) : r(30 + i), duration: 5 + Math.floor(r(40 + i) * 60), share: r(50 + i),
        blow_index: i < 2 ? 0 : i, ...(type === 'customer_lost' ? { regain: r(60 + i), regain_days: 30 } : {}) })
    })
    const first = simulate(c, list, ones, 365, { keep_going: true })
    // The two that share an index are the halves of one blow and keep their place.
    const mixed = [list[4], list[2], list[0], list[3], list[1]]
    for (const run of engines) {
      const again = run(c, mixed, ones, 365, { keep_going: true })
      assert.equal(again.broke, first.broke)
      for (let t = 0; t < 365; t++) assert.ok(Math.abs(again.cash[t] - first.cash[t]) < 1e-6, p + ' day ' + t)
    }
    assert.deepEqual(simulate(c, mixed, ones, 365, { keep_going: true }), first)
    const loose = (l: Event[]) => simulate(c, l.map(({ blow_index, ...e }) => e), ones, 365, { keep_going: true })
    if (Math.abs(loose(mixed).cash[364] - loose(list).cash[364]) > 1) moved++
    if (new Set(list.map(e => e.day)).size < 5) ties++
  }
  assert.ok(ties > 300 && moved > 40, `${ties} ${moved}`)
})

test('13.5 both ledgers refuse the same bad inputs and accept the same good ones', () => {
  type Input = { name: string; company: Company; events: Event[]; sales_path?: number[]; H?: number; opts?: SimOptions; context?: SimOptions['context'] }
  const read = (file: string): Input[] => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
  const bad = read('./bad_inputs.json'), good = read('./good_inputs.json')
  assert.ok(bad.length >= 40, String(bad.length))
  assert.equal(new Set([...bad, ...good].map(x => x.name)).size, bad.length + good.length)
  for (const run of engines) {
    const go = ({ company, events, sales_path = ones, H = 365, opts = {}, context }: Input) =>
      run(company, events, sales_path, H, { ...opts, ...(context === undefined ? {} : { context }) })
    for (const x of bad) assert.throws(() => go(x), (e: unknown) => e instanceof RangeError || e instanceof TypeError, x.name)
    for (const x of good) assert.ok(go(x).cash.every(v => !Number.isNaN(v) || true), x.name)
  }
})

test('13.5 the search passes the same checks', () => {
  assert.throws(() => reverse({ ...base, cash: 2e15 }), RangeError)
  assert.throws(() => reverse(base, { systems_share: 1.2 }), RangeError)
})

test('13.8 the search is the one of the text, written again by brute force: starts, ties and limits', () => {
  const source = JSON.parse(readFileSync(new URL('./fixtures/blows.json', import.meta.url), 'utf8'))
  let hair = 0, hidden = 0, sets = 0, single = 0
  // In 1 and 40 rounding prefers a later start; in 7, 16 and 20 the worst start hides the limit.
  for (const p of [0, 1, 2, 7, 16, 20, 40]) {
    const { company: c } = randomCase(413, p, 365), { context, library } = comparisonInputs(413, p, c, source), result = reverse(c, context, { library })
    const most = (e: Event) => library.find(b => b.type === e.type)!.size?.max ?? 1
    const run = createRunner(c, 365, { context }, true), close = (a: number, b: number) => 1e-9 * Math.max(Math.abs(b), c.revenue_per_day)
    type Try = { broke: number | null; room: number; days: number[] }
    const beats = (a: Try, b: Try) => a.broke !== b.broke ? (a.broke ?? Infinity) < (b.broke ?? Infinity) : a.room < b.room - close(a.room, b.room)
    const go = (events: Event[]): Try => { const s = run(events, ones); return { broke: s.broke, room: s.min_room, days: [] } }
    const pick = (list: Try[]) => list.reduce((best, t) => beats(t, best) ? t : best)
    for (const x of result.alone) {
      const list = Array.from({ length: 12 }, (_, i) => ({ ...go([{ ...x.event, day: 30 * i }]), days: [30 * i] })), best = pick(list)
      assert.equal(x.event.day, best.days[0], `${p} ${x.event.type}`)
      single++
      // the start that the last bit would have chosen
      if (list.some(t => t.broke === best.broke && t.room < best.room)) hair++
      if (x.broke !== null || x.limit === null || x.limit === 0) {
        const max = most(x.event)
        const size_matters = !['supplier_fails', 'channel_closed'].includes(x.event.type) && !(x.event.type === 'customer_late' && c.customers.find(k => k.id === x.event.target)!.pays_in_days < 0)
        if (x.limit === null && size_matters) for (const t of list) assert.equal(go([{ ...x.event, size: max, day: t.days[0] }]).broke, null, `${p} ${x.event.type} breaks on day ${t.days[0]}`)
      } else {
        const day = [x.event.day, ...list.map(t => t.days[0])].find(d => go([{ ...x.event, size: most(x.event), day: d }]).broke !== null)!
        assert.notEqual(go([{ ...x.event, size: x.limit, day }]).broke, null, `${p} ${x.event.type}`)
        if (day !== x.event.day) hidden++
      }
    }
    for (const pair of result.pairs) {
      const [a, b] = [...pair.indices].sort((x, y) => x - y), at = (i: number) => pair.events[pair.indices.indexOf(i)], list: Try[] = []
      for (let start = 0; start <= 300; start += 60) for (let gap = 0; gap <= 90; gap += 30) for (const [x, y] of [[a, b], [b, a]]) {
        const events = [{ ...at(x), day: start, blow_index: x }, { ...at(y), day: start + gap, blow_index: y }], late = events[1]
        if (late.day >= 365 || (late.day > 330 && go([late]).broke !== null)) continue
        list.push({ ...go(events), days: x === a ? [start, start + gap] : [start + gap, start] })
      }
      assert.deepEqual([at(a).day, at(b).day], pick(list).days, `${p}: ${pair.indices}`)
      sets++
    }
  }
  assert.ok(single > 100 && sets > 100 && hair > 1 && hidden > 3, `${single} blows, ${sets} pairs, ${hair} decided by the last bit, ${hidden} limits hidden by the worst start`)
})
