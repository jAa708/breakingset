import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exact, protect, protectSteps } from '../src/protect.ts'
import type { Change, Plan, Protection } from '../src/protect.ts'
import type { BlowSpec, Company, EventType } from '../src/types.ts'
import { u } from '../src/rng.ts'

// Immediate collection with 100% variable expenses isolates the one-off charges.
function firm(): Company {
  return {
    name: 'Example', sector: 'Services', currency: 'USD', start_day: 0, cash: 0,
    revenue_per_day: 100, season: Array(12).fill(1),
    customers: [{ id: 'A', name: 'A', share: 1, pays_in_days: 0, crowd: false }],
    suppliers: [], other_variable_rate: 1,
    payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month: 0,
    loans: [], line: { limit: 0, drawn: 0, rate_year: 0 },
    can_cut: { payroll: 0, other: 0, lag_days: 0 },
    insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 0, cyber_cover: 0 }
  }
}

function shock(type: EventType, r: number, median: number, bad = median, max = bad): BlowSpec {
  return { type, r, size: { median, bad, max }, duration: { median: 12, bad: 30 } }
}

function level(cost: number, path: string, value: number, op: Change['op'] = 'add') {
  return { cost, changes: [{ path, value, op }] }
}

const charge = { H: 2, paths: 3, grace_days: 1, library: [shock('lawsuit', 1e6, 2)] }

test('a free cash reserve never lowers survival with fixed policy and no debt', () => {
  const group = { id: 'free', levels: [level(0, 'company.cash', 200)] }
  for (let seed = 0; seed < 10; seed++) {
    const opts = { ...charge, paths: 50, seed, library: [shock('lawsuit', 150, 1, 2, 3)] }
    const initial = protect(firm(), {}, [], opts).best!
    const available = protect(firm(), {}, [group], opts).best!
    const applied = protect({ ...firm(), cash: 200 }, {}, [], opts).best!
    assert.ok(applied.survival >= initial.survival)
    assert.equal(available.survival, applied.survival)
    assert.equal(available.cost, 0)
  }
  const harmful: Protection = { id: 'free', levels: [level(0, 'company.cash', 0, 'set')] }
  assert.deepEqual(protect({ ...firm(), cash: 200 }, {}, [harmful], charge).best?.levels, [0])
})

test('a swap replaces the greedy choice with a cheaper combination across a flat gain', () => {
  const groups = [
    { id: 'cash', levels: [level(3, 'company.cash', 100), level(9, 'company.cash', 200)] },
    { id: 'credit', levels: [level(4, 'company.line.limit', 100)] }
  ]
  const expected = [{ cost: 0, survival: 0, levels: [0, 0] }, { cost: 7, survival: 1, levels: [1, 1] }]
  for (const search of [protect, exact]) {
    assert.deepEqual(search(firm(), {}, groups, charge).frontier, expected)
    assert.equal(search(firm(), {}, groups, { ...charge, budget: 6, target: 1 }).best, null)
    assert.deepEqual(search(firm(), {}, groups, { ...charge, target: 0 }).best, expected[0])
    assert.deepEqual(search(firm(), {}, groups, { ...charge, budget: 7, target: 1 }).best, expected[1])
  }
})

test('P1 includes one-off costs in the budget and never advances a monthly charge', () => {
  const paid = [{id: 'reserve', levels: [{...level(120, 'company.cash', 225), one_off: 15}]}]
  for (const search of [protect, exact]) {
    const run = (H: number, budget = 135) => search(firm(), {}, paid, {...charge, H, budget}).best!
    assert.equal(run(1, 134).survival, 0)
    assert.deepEqual(run(59), {levels: [1], cost: 135, survival: 1})
    assert.equal(run(60).survival, 0)
    const upfront = [{id: 'upfront', levels: [{...level(0, 'company.cash', 200), one_off: 1}]}]
    assert.equal(search(firm(), {}, upfront, charge).best!.survival, 0)
    assert.throws(() => search(firm(), {}, [{id:'bad', levels:[{cost:0, one_off:-1, changes:[]}]}], charge))
  }
})

test('P3 retains the cheapest winner at each of twelve equal steps plus zero', () => {
  const library = [shock('lawsuit', 1e6, 0.01, 3, 10)]
  const levels = Array.from({length: 24}, (_, i) => level(i + 1, 'company.cash', (i + 1) * 10))
  const opts = {H:1, paths:500, grace_days:1, library, budget:24}
  const groups = [{id:'cash', levels}]
  const oracle = exact(firm(), {}, groups, opts)
  const found = protect(firm(), {}, groups, opts)
  assert.deepEqual(found.frontier, oracle.frontier)
  assert.ok(found.frontier.length > 2 && found.frontier.length <= 13)
  for (const [i, plan] of found.frontier.entries()) {
    if (!i) assert.equal(plan.cost, 0)
    else {
      assert.ok(plan.cost > found.frontier[i - 1].cost)
      assert.ok(plan.survival > found.frontier[i - 1].survival)
    }
  }
  for (let cap = 0; cap <= 24; cap += 2) {
    const survival = exact(firm(), {}, groups, {...opts, budget: cap}).best!.survival
    assert.equal(survivalAt(found.frontier, cap), survival)
  }
})

test('P4 the blow phase sees all company and context changes even from later groups', () => {
  const groups: Protection[] = [
    {id:'legal', levels:[{cost:1, phase:'blows', apply(state) {
      if (state.company.cash === 50 && state.context.systems_share === .1) state.blows[0].r = 0
    }}]},
    {id:'access', levels:[{cost:1, changes:[
      {path:'company.cash', op:'set', value:50}, {path:'context.systems_share', op:'set', value:.1}
    ]}]}
  ]
  for (const search of [protect, exact])
    assert.deepEqual(search(firm(), {}, groups, charge).best, {survival:1, cost:2, levels:[1,1]})
  assert.throws(() => protect(firm(), {}, [{id:'bad', levels:[{cost:0, apply(state) {
    state.blows.pop()
  }}]}], charge), /Preserve library/)
})

test('serializable changes and callbacks each get private company, context and library data', () => {
  const c = firm()
  const context = { systems_share: 1 }
  const options = structuredClone(charge)
  const plans: Protection[] = [{
    id: 'rate', levels: [level(5, 'blows.lawsuit.r', 0, 'multiply'), {
      cost: 7,
      apply(state) {
        assert.equal(state.blows[0].r, 1e6)
        state.company.cash = 500
        state.context.systems_share = 0
        state.blows[0].r = 1
      }
    }]
  }]
  assert.equal(protect(c, context, plans, options).best?.cost, 5)
  assert.deepEqual(c, firm())
  assert.deepEqual(context, { systems_share: 1 })
  assert.deepEqual(options, charge)
})

test('removing an exposure leaves the next blow on its original random stream', () => {
  const c = firm()
  c.loans.push({ id: 'L', balance: 1, payment_month: 1, months_left: 1 })
  const options = { H: 90, paths: 123, seed: 4, grace_days: 1,
    library: [shock('customer_lost', 1, 1), shock('lawsuit', 3, 1)] }
  const group: Protection = {
    id: 'shift', levels: [{ cost: 5, apply({ company }) {
      company.customers[0].crowd = true
      company.cash = 3
    } }]
  }
  let wins = 0
  for (let p = 0; p < options.paths; p++) {
    if (-Math.log(1 - u(options.seed, p, 1, 1)) / 3 * 365 >= options.H) wins++
  }
  const result = protect(c, {}, [group], options)
  assert.deepEqual(result.best, { levels: [1], cost: 5, survival: wins / options.paths })
})

test('an ineligible customer cannot be pulled into the path by a linked blow', () => {
  const trigger = { ...shock('demand_fall', 1e6, 0.1), travels_with: { customer_late: 1 } }
  const options = { H: 100, paths: 10, grace_days: 1, library: [trigger, shock('customer_late', 1e-12, 10)] }
  const group: Protection = {
    id: 'spread', levels: [{ cost: 1, apply({ company }) { company.customers[0].crowd = true; company.cash = 1 } }]
  }
  assert.deepEqual(protect(firm(), {}, [group], options).frontier.map(x => x.survival), [0, 1])
})

test('repeated library entries retain separate streams and receive type-wide changes', () => {
  const options = {...charge, library: [shock('lawsuit', 1e6, 2), shock('lawsuit', 1e6, 3)]}
  const groups = [
    {id:'cash', levels:[level(1, 'company.cash', 400)]},
    {id:'legal', levels:[level(2, 'blows.lawsuit.r', 0, 'set')]}
  ]
  for (const search of [protect, exact]) {
    assert.deepEqual(search(firm(), {}, groups, options).best, {cost:2, levels:[0,1], survival:1})
  }
})

test('a single long plan yields partway through for worker cancellation', () => {
  const it = protectSteps(firm(), {}, [], { paths: 33, H: 2 })
  assert.deepEqual([...it], [16, 32, 33].map(done => ({ done, total: 33 })))
})

test('a tight budget still lets the worker pause between skipped plans', () => {
  const levels = Array.from({ length: 64 }, (_, k) => level(k + 1, 'company.cash', k + 1))
  const steps = [...protectSteps(firm(), {}, [{ id: 'credit', levels }], { ...charge, budget: 0 })]
  assert.ok(steps.length >= 3)
  assert.ok(steps.every(p => p.done === charge.paths))
})

test('exact accepts 4096 plans including no protection and rejects larger searches', () => {
  const groups = Array.from({ length: 12 }, (_, i) => ({ id: String(i), levels: [level(1, 'company.cash', 1)] }))
  const options = { H: 1, paths: 1 }
  assert.equal(exact(firm(), {}, groups, options).evaluated, 4096)
  assert.throws(() => exact(firm(), {}, [...groups, { ...groups[0], id: '12' }], options), /4096/)
})

test('invalid protections and inherited fields are rejected', () => {
  const c = firm()
  const getPlan = (path: string, cost: number) => protect(c, {}, [{ id: 'X', levels: [level(cost, path, 1)] }], charge)
  assert.throws(() => getPlan('company.cash', -1))
  assert.throws(() => getPlan('company.customers.length', 0))
  assert.throws(() => getPlan('company.__proto__.cash', 0))
  assert.throws(() => getPlan('blows.unknown.r', 0))
  assert.throws(() => protect(c, {}, [], { target: 1.1 }))
  assert.throws(() => protect(c, {}, [], { budget: NaN }))
})

function problem(seed: number) {
  const pick = (k: number, low: number, high: number) => low + Math.floor(u(seed, 0, 9, k) * (high - low + 1))
  const c = firm()
  c.cash = pick(1, 300, 1500)
  c.customers[0].share = 0.6
  c.customers[0].pays_in_days = 15
  c.customers.push({ id: 'B', name: 'B', share: 0.4, pays_in_days: 3, crowd: false })
  c.suppliers.push({ id: 'S', name: 'S', cost_rate: 0.25, paid_in_days: 12, stops_share: 0.7,
    buffer_days: 4, replace_days: 20 })
  c.other_variable_rate = 0.18
  c.payroll_month = pick(2, 850, 1400)
  c.rent_month = 200
  c.other_fixed_month = 100
  c.owner_month = 120
  c.line.limit = pick(3, 0, 400)
  c.can_cut = { payroll: 0.1, other: 0.5, lag_days: 7 }
  const options = { seed, paths: 64, H: 120, grace_days: 6, library: [
    shock('customer_lost', 0.9, 0.35, 0.95, 1),
    shock('customer_late', 1.8, 10, 30, 45),
    { ...shock('cyberattack', 1.2, 5, 12, 20), share: 0.8 },
    shock('demand_fall', 2, 0.25, 0.6, 0.9),
    shock('supplier_fails', 1.4, 1), shock('lawsuit', 0.8, 6, 20, 30)
  ] }
  const groups = [
    { id: 'cash', levels: [level(pick(4, 60, 100), 'company.cash', 500), level(pick(5, 135, 200), 'company.cash', 1200)] },
    { id: 'line', levels: [level(pick(6, 95, 160), 'company.line.limit', 950)] },
    { id: 'policy', levels: [level(pick(7, 15, 80), 'company.insurance.credit_cover', 0.8)] },
    { id: 'systems', levels: [level(pick(8, 20, 100), 'context.systems_share', 0.2, 'set')] },
    { id: 'stock', levels: [level(pick(9, 20, 90), 'company.suppliers.0.buffer_days', 15)] },
    { id: 'screening', levels: [level(pick(10, 40, 100), 'blows.customer_lost.r', 0.4, 'multiply')] }
  ]
  return { c, options, groups }
}

function survivalAt(frontier: Plan[], budget: number) {
  return frontier.filter(plan => plan.cost <= budget).at(-1)!.survival
}

test('check 30 searches against exact at all 13 budgets', t => {
  let gaps = 0, worst = 0, evaluated = 0, compared = 0, missed = 0
  for (let seed = 1; seed <= 30; seed++) {
    const { c, options, groups } = problem(seed)
    const found = protect(c, {}, groups, options)
    const oracle = exact(c, {}, groups, options)
    assert.equal(oracle.evaluated, 96)
    assert.ok(found.evaluated <= oracle.evaluated)
    evaluated += found.evaluated
    const ceiling = groups.reduce((s,g) => s + Math.max(...g.levels.map(l => l.cost)), 0)
    for (let slot = 0; slot <= 12; slot++) {
      const budget = ceiling * slot / 12
      const gap = survivalAt(oracle.frontier, budget) - survivalAt(found.frontier, budget)
      assert.ok(gap >= 0)
      if (gap > 0) {
        missed++
        const choice = found.frontier.filter(p => p.cost <= budget).at(-1)!
        const point = oracle.frontier.filter(p => p.cost <= budget).at(-1)!
        t.diagnostic(`seed ${seed}, budget ${budget}: [${choice.levels}] vs [${point.levels}], ${gap*100} pp`)
      }
      worst = Math.max(worst, gap)
      gaps += gap
      compared++
    }
  }
  assert.ok(worst <= 1/64, 'lost more than one surviving path at a tested budget')
  t.diagnostic('protect vs exact: 30 problems, 96 plans each, 64 paths, 120 days; ' +
    evaluated + '/2880 plans evaluated; ' + missed + '/' + compared + ' budgets missed; ' +
    'mean gap ' + (gaps / compared * 100).toFixed(4) + ' pp, worst ' + worst * 100 + ' pp')
})
