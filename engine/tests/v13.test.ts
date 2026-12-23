import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRunner, simulate } from '../src/simulate.ts'
import { simulateReference } from '../src/simulate_reference.ts'
import * as browser from '../browser/index.js'
import type { Company, Event, EventInput, EventType, SimOptions } from '../src/types.ts'

const buyer = { id: 'A', name: 'A', share: 1, pays_in_days: 0, crowd: false }
const supplier = { id: 'S', name: 'S', cost_rate: .2, paid_in_days: 0, stops_share: 0,
  buffer_days: 0, replace_days: 0 }
const base: Company = {
  name: 'Example', sector: 'Trade', currency: 'USD', start_day: 0, cash: 1000,
  revenue_per_day: 100, season: Array(12).fill(1), customers: [buyer], suppliers: [],
  payroll_month: 0, other_fixed_month: 0, owner_month: 0, rent_month: 0, loans: [],
  other_variable_rate: 0, line: { limit: 0, drawn: 0, rate_year: 0 },
  can_cut: { payroll: 0, other: 0, lag_days: 0 },
  insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 }
}

function hit(type: EventType, fields: Partial<Event> = {}): Event {
  return { type, day: 0, target: null, duration: 1, size: 0, share: 0, ...fields }
}

function run(H: number, changes: Partial<Company>, events: EventInput[] = [], opts: SimOptions = {},
             path = Array(Math.ceil(H / 30.4375)).fill(1)) {
  const c = { ...base, ...changes }
  const result = simulate(c, events, path, H, opts)
  assert.deepEqual(result, simulateReference(c, events, path, H, opts))
  assert.deepEqual(result, browser.simulate(c, events, path, H, opts))
  assert.deepEqual(result, browser.simulateReference(c, events, path, H, opts))
  return result
}

function close(actual: number, expected: number, label: string) {
  assert.ok(Math.abs(actual - expected) < 1e-8, label + ': ' + actual + ' vs ' + expected)
}

test('10.1 stock wraps both opening bills and new orders, with current shocks and buyers', () => {
  const r = run(4, {
    start_day: 363, season: [3, ...Array(10).fill(2), 1],
    customers: [buyer, { ...buyer, id: 'B' }],
    suppliers: [{ ...supplier, stock_days: 3, paid_in_days: 2 }]
  }, [
    hit('customer_lost', { target: 'B' }), hit('demand_fall', { size: .5 }),
    hit('key_person', { share: .5 }), hit('input_price', { size: 1 })
  ], {}, [2])
  assert.deepEqual([...r.cash], [1002.5, 1022.5, 1157.5, 1277.5])
  assert.equal(r.sales_total, 362.5)
})

test('10.2 prepayments ignore delays and leave no insurable debt even in a zero season', () => {
  const r = run(5, {
    start_day: 30, season: [0, 2, ...Array(10).fill(1)],
    customers: [{ ...buyer, pays_in_days: -1 }], suppliers: [{ ...supplier, stock_days: 1 }],
    insurance: { ...base.insurance, credit_cover: 1, credit_wait_days: 0 }
  }, [
    hit('customer_late', { target: 'A', size: 12, duration: 5 }),
    hit('customer_lost', { target: 'A', day: 2, size: 1, regain: .25, regain_days: 1 }),
    hit('demand_fall', { size: .5 }), hit('key_person', { share: .5 })
  ], {}, [2])
  assert.deepEqual([...r.cash], [1080, 1400, 1400, 1480, 1560])
  assert.equal(r.sales_total, 600)
})

test('10.1–2 the calendar moves but the sales multiplier stays in the current month', () => {
  const r = run(32, { customers: [{ ...buyer, pays_in_days: -180 }],
    suppliers: [{ ...supplier, stock_days: 365 }] }, [], {}, [2, .5])
  assert.deepEqual([r.cash[30], r.cash[31], r.sales_total], [5960, 6000, 6250])
})

test('10.3 each notice expires separately and only management pays severance', () => {
  const changes = { revenue_per_day: 0, payroll_month: 400,
    customers: [{ ...buyer, payroll_share: .5 }, { ...buyer, id: 'B', payroll_share: .25 }] }
  const events = [hit('customer_lost', { target: 'A' }), hit('customer_lost', { target: 'B', day: 1 })]
  const r = run(60, { ...changes, can_cut: { ...base.can_cut, payroll: .25, notice_days: 29 },
    scheduled: [{ day: 0, amount: 650 }] }, events)
  assert.deepEqual([r.reacted, r.cash[0], r.cash[1], r.cash[29], r.cash[59]], [1, 350, 250, 100, 25])
  const defaults = run(90, changes, events)
  assert.deepEqual([defaults.cash[29], defaults.cash[59], defaults.cash[89]], [600, 200, 100])
})

test('10.4 a replacement restores its share of wages and uses the original collection terms', () => {
  const r = run(60, {
    customers: [{ ...buyer, pays_in_days: 2, payroll_share: .6 }], payroll_month: 200,
    can_cut: { ...base.can_cut, notice_days: 0 }
  }, [hit('customer_lost', { target: 'A', size: .5, regain: .5, regain_days: 30 })])
  assert.deepEqual([r.cash[0], r.cash[1], r.cash[29], r.cash[31], r.cash[32], r.cash[59]],
    [1050, 1100, 1020, 1020, 1070, 2280])
  assert.equal(r.sales_total, 1500)
  const nextYear = run(366, {}, [hit('customer_lost', { target: 'A', regain: .25 })])
  assert.deepEqual([nextYear.cash[364], nextYear.cash[365]], [1000, 1025])
})

test('§11 losing a replacement after notice removes its wages immediately', () => {
  const r = run(90, {
    revenue_per_day: 0, payroll_month: 200, customers: [{ ...buyer, payroll_share: 1 }],
    can_cut: { ...base.can_cut, notice_days: 30 }
  }, [
    hit('customer_lost', { target: 'A', regain: .5, regain_days: 0 }),
    hit('customer_lost', { target: 'A', day: 59, regain: .25, regain_days: 20 })
  ])
  assert.deepEqual([r.cash[29], r.cash[59], r.cash[89]], [800, 800, 750])
})

test('§11 a second loss before notice cancels the old return but preserves the first deadline', () => {
  const r = run(60, {
    payroll_month: 400, customers: [{ ...buyer, payroll_share: .5 }],
    can_cut: { ...base.can_cut, notice_days: 29 }
  }, [
    hit('customer_lost', { day: 10, target: 'A', regain: .25, regain_days: 30 }),
    hit('customer_lost', { day: 0, target: 'A', regain: 1, regain_days: 20 })
  ])
  assert.deepEqual([r.cash[20], r.cash[29], r.cash[39], r.cash[40], r.cash[59], r.sales_total],
    [1000, 800, 800, 825, 1050, 500])
})

test('§11 simultaneous losses compound outstanding invoices and only the last one restores sales', () => {
  const first = hit('customer_lost', {target: 'A', size: .5, regain: 1, regain_days: 0})
  const second = hit('customer_lost', {target: 'A', size: .25, regain: .5, regain_days: 1})
  const c = {customers: [{...buyer, pays_in_days: 2}],
    insurance: {...base.insurance, credit_cover: .5, credit_wait_days: 2}}
  const r = run(4, c, [first, second])
  assert.deepEqual([...r.cash], [1037.5, 1075, 1137.5, 1187.5])
  assert.equal(r.sales_total, 150)
  assert.equal(run(4, c, [second, first]).sales_total, 400)
})

test('§11 an earlier credit maturity cannot restore capacity removed by a later cut', () => {
  const r = run(62, {cash: 0, revenue_per_day: 0, line: {...base.line, limit: 1000},
    scheduled: [{day: 60, amount: 300}]}, [
    hit('credit_cut', {size: .5}), hit('credit_cut', {day: 1, size: .5})
  ])
  assert.deepEqual([r.cash[60], r.drawn[60], r.cash[61], r.drawn[61]], [-50, 250, -50, 250])
})

test('§11 advances stay collected and recovery starts after the last negative close', () => {
  const c = {cash: 0, customers: [{...buyer, pays_in_days: -30}],
    scheduled: [{day: 2, amount: 200}, {day: 5, amount: 100}]}
  const events = [hit('customer_lost', {day: 1, target: 'A', size: 1, regain: .5, regain_days: 2})]
  const opts = {keep_going: true, grace_days: 1}
  const r = run(7, c, events, opts)
  assert.deepEqual([...r.cash], [100, 100, -100, -50, 0, -50, 0])
  assert.deepEqual([r.broke, r.short_days, r.recovered], [2, 3, 6])
  assert.equal(run(6, c, events, opts).recovered, null)
  assert.equal(run(2, c, events, opts).recovered, 0)
})

test('§11 invalid scheduled refunds and unknown channel IDs fail before settlement', () => {
  const context = {channels: [{id: 'web', share: .5}]}
  for (const sim of [simulate, simulateReference, browser.simulate, browser.simulateReference]) {
    assert.throws(() => sim({...base, scheduled: [{day: 9, amount: -1}]}, [], [1], 1), /scheduled amount/)
    const unknown = hit('channel_closed', {target: 'store', share: .5})
    assert.throws(() => sim(base, [unknown], [1], 1, {context}), /Unknown channel/)
    assert.equal(sim(base, [{...unknown, target: 'web'}], [1], 1, {context}).cash[0], 1050)
  }
})

test('10.5 only the excess above 1.1 grows payroll and other fixed expenses', () => {
  const r = run(90, { revenue_per_day: 0, payroll_month: 100, other_fixed_month: 100,
    rent_month: 10, owner_month: 20, grow_costs: .5 },
    [hit('staff_cost', { day: 59, size: 1 })], {}, [1.1, 2.1, .5])
  assert.deepEqual([r.cash[29], r.cash[59], r.cash[89]], [770, 290, 60])
})

test('10.6 tax affects the trigger and stops on reaction day, scheduled charges add', () => {
  const r = run(60, { revenue_per_day: 0, tax_month: 200, can_cut: { ...base.can_cut, lag_days: 2 },
    scheduled: [{ day: 0, amount: 150 }, { day: 60, amount: 999 },
      { day: 57, amount: 210 }, { day: 0, amount: 250 }] })
  assert.deepEqual([r.cash[0], r.cash[29], r.cash[57], r.cash[59], r.reacted], [600, 400, 190, 190, 59])
})

test('10.7 the first confirmed failure stays fixed and recovery follows the final deficit', () => {
  const c = { cash: 0, revenue_per_day: 1, scheduled: [{ day: 0, amount: 3 }, { day: 3, amount: 5 }] }
  const opts = { keep_going: true, grace_days: 2 }
  const r = run(9, c, [], opts)
  assert.deepEqual([...r.cash], [-2, -1, 0, -4, -3, -2, -1, 0, 1])
  assert.ok(r.drawn.every(Number.isFinite))
  assert.deepEqual([r.broke, r.short_days, r.deepest, r.recovered, r.min_cash_day], [0, 6, -4, 7, 3])
  const stopped = run(9, c, [], { grace_days: 2 })
  assert.equal(stopped.broke, r.broke)
  assert.ok(Number.isNaN(stopped.cash[2]) && !('short_days' in stopped))
  assert.equal(run(7, c, [], opts).recovered, null)
  const temporary = run(3, c, [], { keep_going: true })
  assert.deepEqual([temporary.broke, temporary.short_days, temporary.recovered], [null, 2, 2])
  const safe = run(3, {}, [], opts)
  assert.deepEqual([safe.broke, safe.short_days, safe.deepest, safe.recovered], [null, 0, 0, 0])
  const boundary = run(2, { cash: 0, revenue_per_day: 0,
    scheduled: [{ day: 0, amount: 1e-9 }, { day: 1, amount: 1e-10 }] }, [], opts)
  assert.deepEqual([boundary.broke, boundary.short_days, boundary.recovered], [null, 1, null])
})

test('same-day invoices settle per customer before testing recovery at zero', () => {
  const r = run(2, {cash: 0, revenue_per_day: 600, scheduled: [{day: 1, amount: 1200}],
    customers: [{...buyer, share: 31}, {...buyer, id: 'B', share: 69}]
  }, [hit('customer_late', {target: 'B', size: 1})], {keep_going: true})
  const b = 600 * .69
  assert.deepEqual([...r.cash], [186, 186 + (186 + (b + b) - 1200)])
  assert.deepEqual([r.short_days, r.recovered], [0, null])
})

test('10.1 importer collects 60% in September–December, paying 100 days early', () => {
  const r = run(365, { revenue_per_day: 608, season: [...Array(8).fill(363), ...Array(4).fill(1098)],
    suppliers: [{ ...supplier, cost_rate: .75, stock_days: 100 }] }, [], { keep_going: true })
  // Independent calendar blocks from hand.md, including the next year's purchases.
  let cash = 1000, t = 0
  for (const [days, daily] of [[144, 90.75], [100, -460.5], [21, 274.5], [100, 825.75]]) {
    for (let i = 0; i < days; i++, t++) {
      cash += daily
      close(r.cash[t], cash, 'importer day ' + t)
    }
  }
  assert.equal(t, 365)
  close(r.sales_total, 221430, 'annual sales')
  close(r.sales_total * .6, 121 * 1098, 'peak season')
  close(r.min_cash, -31982, 'lowest cash')
  assert.deepEqual([r.min_cash_day, r.broke, r.short_days, r.recovered], [243, 174, 122, 296])
})

test('credit insurance uses the loss date even with zero wait and invoices beyond H', () => {
  const receipts = (days: number) => run(4, {
    customers: [{ ...buyer, pays_in_days: 4 }],
    insurance: { ...base.insurance, credit_cover: .75, credit_wait_days: days }
  }, [hit('customer_lost', { target: 'A', day: 1, size: .5 })]).cash
  assert.deepEqual([...receipts(2)], [1100, 1150, 1200, 1400])
  assert.deepEqual([...receipts(0)], [1100, 1300, 1350, 1400])
})

test('same-day claims preserve the original addition order at the absolute failure threshold', () => {
  const r = run(47, {
    cash: 1e7, revenue_per_day: 1,
    customers: [{...buyer, pays_in_days: 2}, {...buyer, pays_in_days: 2, id: 'B'}],
    scheduled: [{day: 46, amount: 1e7 + .06}],
    insurance: {...base.insurance, credit_cover: .03, credit_wait_days: 46, cyber_cover: 1}
  }, [hit('customer_lost', {target: 'A', size: 1}), hit('customer_lost', {target: 'B', size: 1}),
    hit('cyberattack', {day: 1, size: 1e7})], {grace_days: 1})
  assert.equal(r.cash[46], (1e7 + .03 + .03) - (1e7 + .06))
  assert.equal(r.broke, 46)
})

test('unindexed interruption claims use input order for equal start days', () => {
  const cyber = hit('cyberattack', { duration: 3, share: .25 })
  const site = hit('premises_stop', { duration: 3, share: .5 })
  function payouts(first: Event, second: Event, premises = .8, systems = .4) {
    const r = run(48, { other_variable_rate: .25, insurance: { ...base.insurance,
      interruption_wait_days: 1, interruption_cover: premises, cyber_interruption_cover: systems }
    }, [first, second, hit('key_person', { duration: 3, share: .2 })])
    return [45, 46, 47].map(t => r.cash[t] - r.cash[t - 1] - 75)
  }
  assert.deepEqual(payouts({ ...site, day: 1 }, cyber), [0, 3, 24])
  assert.deepEqual(payouts(cyber, site), [0, 24, 24])
  assert.deepEqual(payouts(site, cyber), [0, 27, 27])
  assert.deepEqual(payouts(cyber, site, 0), [0, 6, 6])
  assert.deepEqual(payouts(site, cyber, .8, 0), [0, 24, 24])
})

test('§12 start day takes priority, then the original blow index determines the insured loss', () => {
  const cyber = hit('cyberattack', { duration: 3, share: .25, blow_index: 9 })
  const site = hit('premises_stop', { duration: 3, share: .5, blow_index: 13 })
  const c = { other_variable_rate: .25, insurance: { ...base.insurance,
    interruption_wait_days: 1, interruption_cover: .8, cyber_interruption_cover: .4 } }
  function claim(events: Event[]) {
    const {cash} = run(48, c, [...events, hit('key_person', { duration: 3, share: .2 })])
    return cash[47] - cash[46] - 75
  }
  assert.equal(claim([site, cyber]), 24)
  assert.equal(claim([cyber, site]), 24)
  assert.equal(claim([cyber, {...site, blow_index: 0}]), 27)
  assert.equal(claim([{...cyber, day: 1}, site]), 27)
  for (const blow_index of [-1, .5, Infinity]) {
    for (const sim of [simulate, simulateReference, browser.simulate, browser.simulateReference])
      assert.throws(() => sim(base, [{...cyber, blow_index}], [1], 1), /blow_index/)
  }
})

test('partial credit cuts preserve outstanding debt until day + 60 and call only the excess', () => {
  const c = { cash: 100, revenue_per_day: 0, line: { limit: 1000, drawn: 800, rate_year: 0 } }
  const cut = { type: 'credit_cut' as const, day: 2, target: null, duration: 0, share: 0 }
  const r = run(63, c, [{ ...cut, size: .5 }])
  assert.deepEqual([r.cash[61], r.drawn[61], r.cash[62], r.drawn[62]], [100, 800, -200, 500])
  const full = run(63, c, [{ ...cut, size: 1 }])
  assert.deepEqual([full.cash[62], full.drawn[62]], [-700, 0])
  assert.deepEqual(run(63, c, [cut]), full)
  const over = { ...c, line: { ...c.line, drawn: 1200 } }
  const excess = run(63, over, [{ ...cut, size: 0 }])
  assert.deepEqual([excess.cash[61], excess.drawn[61], excess.cash[62], excess.drawn[62]],
    [100, 1200, -100, 1000])
  assert.deepEqual(run(63, over, [{ ...cut, size: null }]), excess)
  const low = { ...c, line: { ...c.line, drawn: 100 }, scheduled: [{ day: 2, amount: 600 }] }
  const limited = run(3, low, [{ ...cut, size: .5 }])
  assert.deepEqual([limited.cash[2], limited.drawn[2]], [-100, 500])
  assert.deepEqual(run(3, low, [{ ...cut, size: 0 }]), run(3, low))
  const twice = [{ ...cut, size: .5 }, { ...cut, day: 3, size: .5 }]
  const overlapping = run(64, c, twice)
  assert.deepEqual([overlapping.cash[62], overlapping.drawn[62], overlapping.cash[63], overlapping.drawn[63]],
    [-200, 500, -300, 400])
  const smaller = run(64, { ...low, scheduled: [{ day: 62, amount: 500 }] }, twice)
  assert.deepEqual([smaller.cash[62], smaller.drawn[62]], [-250, 250])
})

test('10.1–7 combined reconciliation accounts for every receipt, payment and movement of the line', () => {
  const r = run(91, {
    revenue_per_day: 120, season: [1, 1, 1, 2, 0, ...Array(7).fill(1)],
    customers: [{ ...buyer, share: 2, pays_in_days: -10 },
      { ...buyer, id: 'B', pays_in_days: 2, payroll_share: .5 }],
    suppliers: [{ ...supplier, cost_rate: .25, stock_days: 10 }], other_variable_rate: .25,
    line: { limit: 2000, drawn: 0, rate_year: .12 },
    payroll_month: 400, other_fixed_month: 100, rent_month: 20, owner_month: 10,
    can_cut: { payroll: .25, other: .5, lag_days: 1, notice_days: 29 }, grow_costs: .5,
    loans: [{ id: 'L', balance: 50, payment_month: 50, months_left: 1 }], tax_month: 50,
    scheduled: [{ day: 29, amount: 4000 }, { day: 89, amount: 4300 }],
    insurance: { credit_cover: .5, credit_wait_days: 3, interruption_wait_days: 0,
      interruption_cover: .8, cyber_interruption_cover: .4, cyber_cover: .5 }
  }, [
    hit('customer_lost', { target: 'B', size: 1, regain: .5, regain_days: 30 }),
    hit('premises_stop', { day: 1, share: .5 }), hit('cyberattack', { day: 1, share: .5, size: 2 }),
    hit('credit_cut', { day: 30, size: .5 })
  ], { keep_going: true, grace_days: 2, protection_yearly: 120, protection_one_off: 20 }, [1.5, 1.5, 1.5])

  // Fixed amounts from the independent ledger in hand.md.
  const charges: Record<number, number> = { 0: 20, 1: 240, 29: 4500, 30: 100, 59: 368, 89: 4660 }
  const credit: Record<number, number> = { 29: 1965, 45: -40, 46: -225, 63: -7, 74: -43, 89: 1843, 90: -843 }
  let cash = 1000, debt = 0
  for (let day = 0; day < 91; day++) {
    const sales = day === 1 ? 30 : day < 30 ? 120 : 150
    const receipts = day === 1 ? 30 : day < 32 ? 120 : day < 82 ? 150 : 270
    const claims = day === 3 ? 40 : day === 46 ? 150 : 0
    const payments = sales / 4 + (day >= 82 ? 75 : sales / 4) + (charges[day] ?? 0)
    const regular = (day >= 47 && day <= 58) || (day >= 64 && day <= 73)
    const change = regular ? -75 : credit[day] ?? 0
    cash += receipts + claims - payments + change
    debt += change
    close(r.cash[day], cash, 'cash day ' + day)
    close(r.drawn[day], debt, 'drawn day ' + day)
  }
  assert.deepEqual([cash, debt, r.sales_total], [-685.5, 1000, 12660])
  assert.deepEqual([r.reacted, r.broke, r.short_days, r.recovered], [30, 30, 3, null])
  close(r.deepest!, cash, 'deepest cash')
})

test('a reused runner restores deficits before a later blow and clears prior replacements and cuts', () => {
  const c = { ...base, cash: 0, customers: [{ ...buyer, pays_in_days: -15, payroll_share: .8 }],
    payroll_month: 100, suppliers: [{ ...supplier, stock_days: 35 }],
    scheduled: [{ day: 0, amount: 2000 }, { day: 140, amount: 4000 }],
    line: { ...base.line, limit: 200 } }
  const path = Array(8).fill(1), H = 220, opts = { keep_going: true, grace_days: 3 }
  const batch = createRunner(c, H, opts, true)
  batch([], path)
  for (const day of [120, 60, 0, 180, 90, 120]) {
    const events = [hit('customer_lost', { day, target: 'A', regain: .2, regain_days: 15 }),
      hit('credit_cut', { day, size: .75 })]
    assert.deepEqual(batch(events, path), simulate(c, events, path, H, opts))
  }
})

test('v1.3 rejects invalid fields before day zero even when the affected day is outside H', () => {
  const invalid: Partial<Company>[] = [
    { customers: [{ ...buyer, pays_in_days: -181 }] }, { customers: [{ ...buyer, pays_in_days: -.5 }] },
    { customers: [{ ...buyer, payroll_share: -.1 }] },
    { customers: [{ ...buyer, payroll_share: .6 }, { ...buyer, id: 'B', payroll_share: .41 }] },
    ...[-1, .5, 366].map(stock_days => ({ suppliers: [{ ...supplier, stock_days }] })),
    { can_cut: { ...base.can_cut, notice_days: .5 } }, { can_cut: { ...base.can_cut, notice_days: -1 } },
    { grow_costs: 1.1 }, { grow_costs: -.1 }, { tax_month: -1 }, { tax_month: Infinity },
    { scheduled: [{ day: 1.5, amount: 1 }] }, { scheduled: [{ day: -1, amount: 0 }] },
    { scheduled: [{ day: 1, amount: NaN }] }, { scheduled: [{ day: 1, amount: -2 }] },
    { insurance: { ...base.insurance, credit_wait_days: -.5 } },
    { insurance: { ...base.insurance, cyber_interruption_cover: 1.01 } }
  ]
  for (const sim of [simulate, simulateReference]) {
    for (const update of invalid) assert.throws(() => sim({ ...base, ...update }, [], [1], 1))
    for (const fields of [{ regain: -1 }, { regain: 1.1 }, { regain_days: -1 }, { regain_days: 1.2 }])
      assert.throws(() => sim(base, [hit('customer_lost', { day: 2, target: 'A', ...fields })], [1], 1))
    assert.throws(() => sim(base, [], [1], 1, { keep_going: 1 as unknown as boolean }))
  }
})
