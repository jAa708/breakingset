import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../src/simulate.ts'
import { simulateReference } from '../src/simulate_reference.ts'
import { createRunner } from '../src/simulate.ts'
import type { Company, Event, EventInput, EventType } from '../src/types.ts'

const customer = (pays_in_days = 0) => ({ id: 'C', name: 'C', share: 1, pays_in_days, crowd: false })
const supplier = (id = 'S', cost_rate = .2, paid_in_days = 0) => ({
  id, name: id, cost_rate, paid_in_days, stops_share: .5, buffer_days: 1, replace_days: 3
})
const cover = { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 }
const base: Company = {
  name: 'Illustration', sector: 'Services', currency: 'USD', start_day: 0,
  revenue_per_day: 100, season: Array(12).fill(1), cash: 1000,
  customers: [customer()], suppliers: [], other_variable_rate: 0, loans: [],
  payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month: 0,
  line: { limit: 0, drawn: 0, rate_year: 0 },
  can_cut: { payroll: 0, other: 0, lag_days: 0 }, insurance: cover
}

function blow(type: EventType, changes: Partial<Event> = {}): Event {
  return { type, target: null, day: 0, size: type === 'credit_cut' ? 1 : 0, duration: 1, share: 0, ...changes }
}

// Each expected amount in hand.md checks both implementations.
function run(H: number, changes: Partial<Company>, events: EventInput[] = [],
             grace = 10, path = Array(Math.ceil(H / 30.4375)).fill(1)) {
  const c = { ...base, ...changes }
  const result = simulate(c, events, path, H, { grace_days: grace })
  assert.deepEqual(result, simulateReference(c, events, path, H, { grace_days: grace }))
  return result
}

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `Expected ${expected}, got ${actual}`)
}

test('cash conservation with two borrowings, monthly interest and an insurance receipt', () => {
  const { cash, drawn } = run(46, {
    cash: 100, customers: [customer(1)], suppliers: [supplier('S', .2, 1)],
    other_variable_rate: .1, rent_month: 100, line: { limit: 500, drawn: 0, rate_year: .12 },
    insurance: { ...cover, cyber_cover: .5 }
  }, [blow('cyberattack', { size: 3 }), blow('lawsuit', { day: 28, size: 20 })])
  const advances: Record<number, number> = { 0: 130, 28: 170, 29: 31.7 }
  const repayments: Record<number, number> = { 2: 40, 3: 70, 4: 20, 31: 40, 32: 70, 33: 70, 34: 21.7 }
  const charges: Record<number, number> = { 0: 300, 28: 2000, 29: 101.7 }
  let money = 100, debt = 0
  for (let t = 0; t < cash.length; t++) {
    const netCredit = (advances[t] ?? 0) - (repayments[t] ?? 0)
    debt += netCredit
    money += 100 - 20 - 10 - (charges[t] ?? 0) + (t === 45 ? 150 : 0) + netCredit
    close(cash[t], money)
    close(drawn[t], debt)
  }
  close(cash[45], 1068.3)
})

test('a normal year with equal seven-day terms and one remaining installment', () => {
  const r = run(365, {
    customers: [customer(7)], suppliers: [supplier('S', .2, 7)], other_variable_rate: .1,
    payroll_month: 300, rent_month: 20, other_fixed_month: 10, owner_month: 10,
    loans: [{ id: 'L', balance: 20, payment_month: 60, months_left: 1 }]
  })
  assert.deepEqual([r.cash[0], r.cash[29], r.cash[59], r.cash[364]], [1070, 2700, 4460, 22410])
  assert.equal(r.sales_total, 36500)
  assert.equal(r.reacted, null)
})

test('customer_lost erases only outstanding balances and ends sales permanently', () => {
  const r = run(92, { customers: [customer(2)], insurance: { ...cover, credit_cover: .5 } },
    [blow('customer_lost', { day: 1, target: 'C', size: .25 })])
  assert.deepEqual([...r.cash.slice(0, 4)], [1100, 1175, 1250, 1250])
  assert.deepEqual([r.cash[90], r.cash[91], r.sales_total], [1250, 1275, 100])
})

test('customer_late moves existing receivables once, including those due today', () => {
  const r = run(7, { customers: [customer(2)] },
    [blow('customer_late', { target: 'C', day: 1, size: 1.5, duration: 2 })])
  assert.deepEqual([...r.cash], [1100, 1100, 1100, 1200, 1300, 1500, 1700])
  assert.equal(r.sales_total, 700)
})

test('demand_fall compounds and clamps each factor at zero', () => {
  const r = run(6, {}, [
    blow('demand_fall', { day: 1, size: .2, duration: 2 }),
    blow('demand_fall', { day: 2, size: .5, duration: 2 }),
    blow('demand_fall', { day: 4, size: 1.2 })
  ])
  assert.deepEqual([...r.cash], [1100, 1180, 1220, 1270, 1270, 1370])
})

test('supplier_fails raises costs through replacement and consumes the buffer first', () => {
  const r = run(4, { suppliers: [supplier()] }, [blow('supplier_fails', { target: 'S', duration: 2 })])
  assert.deepEqual([...r.cash], [1077, 1115.5, 1154, 1234])
  assert.equal(r.sales_total, 300)
})

test('input_price can target one supplier or all, with payment deferred', () => {
  const r = run(4, { suppliers: [supplier('S', .2, 1), supplier('T', .1, 1)] },
    [blow('input_price', { target: 'S', size: .5 }), blow('input_price', { day: 1, size: 1 })])
  assert.deepEqual([...r.cash], [1070, 1130, 1170, 1240])
})

test('cyberattack incurs one charge, then insurance pays on day 45', () => {
  const { cash } = run(46, { insurance: { ...cover, cyber_cover: .75 } },
    [blow('cyberattack', { size: 2, share: .5, duration: 2 })])
  assert.deepEqual([cash[0], cash[1], cash[44], cash[45]], [850, 900, 5200, 5450])
})

test('key_person incurs a charge and a partial sales loss', () => {
  const r = run(3, {}, [blow('key_person', { size: 3, share: .25, duration: 2 })])
  assert.deepEqual([...r.cash], [775, 850, 950])
})

test('credit_cut immediately freezes unused capacity and calls the debt on day 60', () => {
  const { cash, drawn } = run(62, {
    revenue_per_day: 0, cash: 150, line: { limit: 500, drawn: 120, rate_year: 0 },
    loans: [{ id: 'L', balance: 170, payment_month: 170, months_left: 1 }]
  }, [blow('credit_cut')], 70)
  assert.deepEqual([cash[29], cash[59], drawn[59], cash[60], drawn[60], cash[61]], [-20, -20, 120, -140, 0, -140])
})

test('rates_up adds only increments active at the interest date', () => {
  const { cash } = run(60, { revenue_per_day: 0, line: { limit: 1200, drawn: 1200, rate_year: .12 } },
    [blow('rates_up', { size: .06, duration: 30 }), blow('rates_up', { day: 29, size: .03 })])
  assert.deepEqual([cash[28], cash[29], cash[59]], [1000, 979, 967])
})

test('premises_stop shuts sales for its full interval', () => {
  const r = run(3, {}, [blow('premises_stop', { size: 1, share: 1, duration: 2 })])
  assert.deepEqual([...r.cash], [900, 900, 1000])
})

test('lawsuit charges once and ignores starts beyond the horizon', () => {
  const r = run(3, {}, [blow('lawsuit', { size: 4, duration: 10 }), blow('lawsuit', { day: 3, size: 100 })])
  assert.deepEqual([...r.cash], [700, 800, 900])
})

test('channel_closed reduces only sales, regardless of size', () => {
  const r = run(3, {}, [blow('channel_closed', { target: 'web', size: 3, share: .4, duration: 2 })])
  assert.deepEqual([...r.cash], [1060, 1120, 1220])
})

test('§9 direct simulations reject channels outside a supplied context', () => {
  const event = blow('channel_closed', {target: 'shop', share: .5})
  const context = {channels: [{id: 'shop', share: .5}]}
  for (const sim of [simulate, simulateReference]) {
    assert.equal(sim(base, [event], [1], 1, {context}).cash[0], 1050)
    assert.throws(() => sim(base, [{...event, target: 'web'}], [1], 1, {context}), /Unknown channel/)
    assert.throws(() => sim(base, [event], [1], 1, {context: {}}), /Unknown channel/)
  }
})

test('staff_cost affects only the payroll falling inside its interval', () => {
  const { cash } = run(60, { payroll_month: 200 }, [blow('staff_cost', { day: 29, size: .5 })])
  assert.deepEqual([cash[29], cash[59]], [3700, 6500])
})

test('currency multiplies the rates of every supplier', () => {
  const r = run(2, { suppliers: [supplier(), supplier('T', .1)] },
    [blow('currency', { size: .5 }), blow('currency', { size: 1 })])
  assert.deepEqual([...r.cash], [1010, 1080])
})

test('free cyber coverage and extra cash never accelerate failure under a fixed policy', () => {
  const events = [blow('cyberattack', { size: 1 }), blow('lawsuit', { day: 46, size: 2 })]
  const previous = Array(5).fill(-1)
  for (let cash = 0; cash <= 400; cash += 25) {
    let last = -1
    for (let i = 0; i <= 4; i++) {
      const insurance = { ...cover, cyber_cover: i / 4 }
      const r = run(60, { cash, insurance, other_variable_rate: 1 }, events)
      const when = r.broke ?? Infinity
      assert.ok(when >= last && when >= previous[i])
      if (cash === 200) assert.equal(r.broke, i === 4 ? null : 46)
      previous[i] = last = when
    }
  }
})

test('counterexample to unconditional monotonicity when cash postpones cuts', () => {
  const low = { cash: 90, other_variable_rate: 1, owner_month: 100,
    loans: [{ id: 'L', balance: 10, payment_month: 10, months_left: 1 }] }
  const hit = [blow('lawsuit', {size: .5})]
  const a = run(40, low, hit)
  const b = run(40, { ...low, cash: 105 }, hit)
  assert.deepEqual([a.reacted, a.cash[29], a.broke], [1, 30, null])
  assert.deepEqual([b.reacted, b.cash[29], b.broke], [30, -55, 29])
  assert.ok(Number.isNaN(b.cash[39]))
})

test('overlapping interruptions pay only the marginal loss after each waiting period', () => {
  const { cash } = run(50, {
    suppliers: [supplier()], other_variable_rate: .1,
    insurance: { ...cover, interruption_cover: .8, interruption_wait_days: 1 }
  }, [
    blow('cyberattack', { share: .5, duration: 5 }),
    blow('premises_stop', { day: 1, share: .5, duration: 3 }),
    blow('key_person', { share: .1, duration: 5 })
  ])
  const lost = [0, 22.5, 67.5, 67.5, 45]
  for (let i = 0; i < lost.length; i++) close(cash[45 + i] - cash[44 + i], 70 + .8 * lost[i] * .7)
})

test('late invoices due beyond the horizon remain insurable, including long opening terms', () => {
  const { cash } = run(92, { customers: [customer(900)], insurance: { ...cover, credit_cover: .5 } },
    [blow('customer_late', { target: 'C', size: 2000 }), blow('customer_lost', { day: 1, target: 'C', size: 1 })])
  assert.deepEqual([cash[90], cash[91]], [1000, 46050])
})

test('overlapping delays add and a second start moves the first delayed invoice again', () => {
  const { cash } = run(8, {}, [
    blow('customer_late', { target: 'C', size: 2, duration: 3 }),
    blow('customer_late', { target: 'C', day: 1, size: 3, duration: 2 })
  ])
  assert.deepEqual([...cash], [1000, 1000, 1000, 1100, 1200, 1400, 1600, 1800])
})

test('calendar wraps before day zero and the sales path applies only to new invoices', () => {
  const { cash } = run(33, {
    season: [3, ...Array(10).fill(2), 1], customers: [customer(1)], suppliers: [supplier('S', .2, 1)]
  }, [], 10, [2, 1])
  assert.deepEqual([cash[0], cash[1], cash[31], cash[32]], [1040, 1280, 8480, 8560])
})

test('a positive subnormal sum still normalizes when its mean underflows', () => {
  const r = run(1, {season: [Number.MIN_VALUE, ...Array(11).fill(0)]})
  assert.equal(r.cash[0], 1000 + 12 * 100)
})

test('P1 the invoice for a plan is paid on day zero and every 30th day even after cuts', () => {
  const c = {...base, cash: 300, other_variable_rate: 1, other_fixed_month: 200, owner_month: 50,
    can_cut: {payroll: 0, other: 1, lag_days: 0}}
  const opts = {protection_yearly: 240, protection_one_off: 180}
  for (const sim of [simulate, simulateReference]) {
    const r = sim(c, [], [1, 1], 60, opts)
    assert.deepEqual([r.reacted, r.cash[0], r.cash[28], r.cash[29], r.cash[59]], [1, 120, 120, 100, 80])
    assert.throws(() => sim(c, [], [1], 1, {protection_yearly: -1}))
    assert.throws(() => sim(c, [], [1], 1, {protection_one_off: NaN}))
  }
})

test('management pays severance once on implementation and stops owner withdrawals', () => {
  const r = run(40, {
    cash: 550, other_variable_rate: 1, payroll_month: 200, rent_month: 50, other_fixed_month: 100,
    owner_month: 100, can_cut: { payroll: .25, other: .5, lag_days: 2 }
  }, [blow('lawsuit', {size: 3})])
  assert.deepEqual([r.reacted, r.cash[1], r.cash[2], r.cash[28], r.cash[29]], [2, 250, 200, 200, -50])
  assert.deepEqual([r.min_cash, r.min_cash_day, r.broke], [-50, 29, 29])
})

test('room uses the closing line, keeps its first minimum and triggers strictly below half', () => {
  const c = {cash: 100, other_variable_rate: 1, rent_month: 500,
    line: {limit: 300, drawn: 0, rate_year: 0}}
  const r = run(5, c, [blow('lawsuit', {size: 2}), blow('lawsuit', {size: 1, day: 2})])
  assert.deepEqual([r.min_cash, r.min_cash_day, r.min_room, r.min_room_day, r.reacted], [0, 0, 100, 2, 3])
  assert.equal(run(3, c, [blow('lawsuit', {size: 2})]).reacted, null)
  assert.equal(run(3, {...c, rent_month: 50}, [blow('lawsuit', {size: 3})]).reacted, null)
})

test('S9 and S12 over-limit opening debt cannot force a negative advance', () => {
  const r = run(3, {cash: 0, other_variable_rate: 1, line: {limit: 50, drawn: 75, rate_year: 0}},
    [blow('lawsuit', {size: 1})])
  assert.deepEqual([...r.drawn], [75, 75, 75])
  assert.deepEqual([r.cash[0], r.min_room, r.min_room_day, r.broke], [-100, -125, 0, null])
})

test('S10 a frozen limit is available again after repayment until maturity', () => {
  const r = run(61, {cash: 100, line: {limit: 500, drawn: 100, rate_year: 0}},
    [blow('credit_cut'), blow('lawsuit', {size: 3, day: 1})])
  assert.deepEqual([r.drawn[0], r.drawn[1], r.cash[1], r.min_room, r.min_room_day], [0, 100, 0, 0, 1])
})

test('S3–4 null fields are zeros, while zero-day starts can still charge or move invoices', () => {
  const r = run(3, {customers: [customer(1)]}, [
    {...blow('customer_late', {target:'C', size: 2}), duration: null},
    {...blow('lawsuit', {size: 2}), duration: null, share: null},
    {...blow('premises_stop'), size: null, duration: null, share: null}
  ])
  assert.deepEqual([...r.cash], [800, 900, 1100])
  for (const sim of [simulate, simulateReference]) {
    assert.throws(() => sim(base, [blow('lawsuit', {target:'unknown'})], [1], 1))
    assert.throws(() => sim(base, [blow('channel_closed')], [1], 1))
    assert.throws(() => sim({...base, customers:[customer(), customer()]}, [], [1], 1))
    assert.throws(() => sim({...base, customers:[customer(1.5)]}, [], [1], 1))
    assert.throws(() => sim({...base, loans:[{id:'L', balance:0, payment_month:0, months_left:1.5}]}, [], [1], 1))
  }
})

test('S8 two supplier failures multiply only until their respective first normal days', () => {
  const hits = [blow('supplier_fails', {target: 'S', duration: 0}),
    blow('supplier_fails', {target: 'S', day: 1, duration: 4})]
  const r = run(6, {suppliers: [supplier()]}, hits)
  const sales = [100, 50, 25, 50, 50, 100], counts = [1, 2, 2, 1, 1, 0]
  let cash = 1000
  for (let t = 0; t < sales.length; t++) {
    cash += sales[t] * (1 - .2 * 1.15 ** counts[t])
    close(r.cash[t], cash)
  }
  assert.equal(r.sales_total, 375)
  const buffered = run(4, {suppliers: [{...supplier(), buffer_days: 3}]}, hits.slice(0,1))
  assert.equal(buffered.sales_total, 400)
  close(buffered.cash[3], 1000 + 3 * 77 + 80)
})

test('S15 a negative base margin never debits insurance', () => {
  const r = run(46, {suppliers: [supplier()], other_variable_rate: .9,
    insurance: {...cover, interruption_cover: 1}}, [blow('premises_stop', {share: 1})])
  close(r.cash[45], 1000 - 45 * 10)
})

test('S13, S16 and S17 use absolute tolerance, stop on confirmation and ignore pending cuts', () => {
  const c = {cash: 0, other_variable_rate: 1, revenue_per_day: 1, can_cut: {...base.can_cut, lag_days: 3}}
  const r = run(6, c, [blow('lawsuit', {size: 1e-9}), blow('lawsuit', {day: 1, size: 1e-10})], 2)
  assert.deepEqual([r.broke, r.reacted, r.min_room_day], [1, null, 1])
  assert.ok(Number.isFinite(r.cash[2]) && Number.isFinite(r.drawn[2]))
  assert.ok(Number.isNaN(r.cash[3]) && Number.isNaN(r.drawn[3]))
})

test('resuming the reverse calendar preserves invoices, pending cuts, minima and grace', () => {
  const c = {...base, cash: 200, rent_month: 130, other_variable_rate: 1,
    customers: [customer(30)], can_cut: {...base.can_cut, lag_days: 45},
    line: {limit: 50, drawn: 0, rate_year: .1}, insurance: {...cover, credit_cover: .5}}
  const H = 220, path = Array(8).fill(1), opts = {grace_days: 80}
  const batch = createRunner(c, H, opts, true)
  batch([], path)
  for (const day of [120, 60, 0, 180, 90, 120]) {
    const events = [blow('customer_lost', {target: 'C', day, size:.4}), blow('credit_cut', {day})]
    assert.deepEqual(batch(events, path), simulate(c, events, path, H, opts))
  }
})

test('a recovery resets grace, then failure dates back to the first day of the new deficit', () => {
  const r = run(7, { revenue_per_day: 1, cash: 0 },
    [blow('lawsuit', { size: 2.5 }), blow('lawsuit', { day: 3, size: 5 })], 3)
  assert.deepEqual([...r.cash], [-1.5, -.5, .5, -3.5, -2.5, -1.5, NaN])
  assert.equal(r.broke, 3)
  assert.ok(Number.isNaN(r.drawn[6]))
  assert.equal(r.sales_total, 6)
})
