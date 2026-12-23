import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { u, z, quantile, buildBlows, drawPath, travelProbability, simulate,
  stress, why, reverse, protect, exact } from '../src/index.ts'
import { createSampler, createTable, createPlanSampler } from '../src/blows.ts'
import type { BlowSpec, Company, EventType, Protection } from '../src/index.ts'

const fixture = (name: string) => JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'))
const bakery: Company = fixture('bakery')
const library: BlowSpec[] = fixture('blows')
const context = {channels: [{id: 'web', share: 0.25}]}

function shock(type: EventType, size: number, r = 1e10): BlowSpec {
  return {type, r, size: {median: size, bad: size, max: size}, duration: {median: 1, bad: 1}}
}

function flat(cash: number): Company {
  return {...bakery, revenue_per_day: 1, cash, suppliers: [], other_variable_rate: 1,
    payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month: 0,
    customers: [{...bakery.customers[0], share: 1, pays_in_days: 0}],
    line: {limit: 0, drawn: 0, rate_year: 0}, can_cut: {payroll: 0, other: 0, lag_days: 0}}
}

test('all 200 uniform vectors match independent unsigned BigInt arithmetic', () => {
  const fixture = JSON.parse(readFileSync(new URL('./uniform.json', import.meta.url), 'utf8'))
  const mask = 0xffffffffn
  const hash = (x: bigint) => {
    x &= mask
    x = ((x ^ (x >> 16n)) * 0x85ebca6bn) & mask
    x = ((x ^ (x >> 13n)) * 0xc2b2ae35n) & mask
    return x ^ (x >> 16n)
  }
  assert.equal(fixture.length, 200)
  assert.equal(new Set(fixture.map((v: object) => JSON.stringify(v))).size, 200)
  for (const field of ['seed', 'path', 'stream'])
    assert.ok(new Set(fixture.map((v: Record<string, number>) => v[field])).size > 1)
  for (let k = 0; k < 20; k++) {
    assert.deepEqual(fixture[k], {seed: 1, path: 0, stream: 0, k, u: u(1, 0, 0, k)})
    assert.equal(u(2**32+1, -1, 4, k), u(1, 0xffffffff, 4, k))
  }
  for (const {seed, path, stream, k, u: published} of fixture) {
    let h = hash(BigInt(seed) ^ 0x9e3779b9n)
    h = hash((h ^ BigInt(path)) * 0x9e3779b1n)
    h = hash((h ^ BigInt(stream)) * 0x85ebca77n)
    h = hash((h ^ BigInt(k)) * 0xc2b2ae3dn)
    assert.equal(published, (Number(h) + 0.5) / 2**32)
    assert.equal(published, u(seed, path, stream, k))
  }
})

test('inverse normal center, tails, quantiles and saturation', () => {
  assert.equal(z(0.5), 0)
  assert.ok(Math.abs(z(0.9) - 1.2815515655446004) < 3e-9)
  assert.ok(Math.abs(z(0.001) + 3.090232306167813) < 3e-8)
  assert.ok(Math.abs(z(0.999) + z(0.001)) < 1e-12)
  assert.throws(() => z(0))
  assert.equal(quantile(4, 16, 40, 0), 4)
  assert.equal(quantile(4, 16, 40, 5), 40)
  assert.equal(quantile(0, 0, 0, 1), 0)
  assert.ok(Math.abs(quantile(4, 16, 40, 1.2815515655446004) - 16) < 1e-12)
})

test('eligibility uses normalized weights, inclusive cutoffs and context over defaults', () => {
  const c = structuredClone(bakery)
  c.customers = [5, 4, 91].map((share, i) => ({...c.customers[0], id: ''+i, share, crowd: i === 2}))
  c.suppliers = [[.05, .01], [.01, .1], [.049, .099]].map(([cost_rate, stops_share], i) =>
    ({...c.suppliers[0], id: 's'+i, cost_rate, stops_share}))
  const ctx = {systems_share: 0, premises_share: 0.3, channels: [{id:'1',share:0.1},{id:'2',share:.099}]}
  const list = buildBlows(c, ctx, library)
  const forType = (type: EventType) => list.filter(a => a.type === type)
  for (const type of ['customer_late', 'customer_lost'] as const)
    assert.deepEqual(forType(type).map(a => a.target), ['0'])
  for (const type of ['supplier_fails', 'input_price'] as const)
    assert.deepEqual(forType(type).map(a => a.target), ['s0','s1'])
  assert.deepEqual(forType('channel_closed').map(a => [a.target, a.share]), [['1',.1]])
  assert.equal(forType('cyberattack')[0].share, 0)
  assert.equal(forType('premises_stop')[0].share, .3)
  assert.equal(forType('key_person')[0].share, .4)
})

test('S2 uses the left-to-right sum once and never rounds a share up to a cutoff', () => {
  const c = structuredClone(bakery)
  const lost = [shock('customer_lost', 1)]
  // As integers the sum is 100. As doubles the normalized shares sum to 1.0000000000000002.
  c.customers = [5, 16, 68, 11].map((share, i) => ({...c.customers[0], id: String(i), share}))
  assert.deepEqual(buildBlows(c, {}, lost).map(b => b.target), ['0', '1', '2', '3'])
  for (const a of c.customers) a.share /= 100
  assert.deepEqual(buildBlows(c, {}, lost).map(b => b.target), ['1', '2', '3'])
  c.customers = Array.from({length: 20}, (_, i) => ({...c.customers[0], id: String(i), share: 0.05}))
  assert.equal(buildBlows(c, {}, lost).length, 0)
  c.suppliers[0].cost_rate = 0.049999999999999996
  c.suppliers[0].stops_share = 0.09999999999999999
  const channels = [{id: 'site', name: 'Shop', share: 0.09999999999999999}]
  assert.deepEqual(buildBlows(c, {channels}, [shock('supplier_fails', 1), shock('channel_closed', 1)]), [])
})

test('jump times propagate to otherwise absent blows, in re-sorted order, only once', () => {
  const specs = [
    {...shock('cyberattack', 1), travels_with: {lawsuit: 1, key_person: 1}},
    {...shock('lawsuit', 1, 1e-12), travels_with: {premises_stop: 1}},
    {...shock('key_person', 1, 1e-12), travels_with: {cyberattack: 1}},
    shock('premises_stop', 1, 1e-12)
  ]
  const list = buildBlows(bakery, {}, specs)
  for (let p = 0; p < 20; p++) {
    const {events} = drawPath(list, p)
    const gap = (a: number,b: number) => 1 + Math.floor(90*u(1,p,5,a*4096+b))
    const expected = [0, gap(0,1), gap(0,2), gap(0,1)+gap(1,3)]
    assert.equal(events.length, 4)
    assert.deepEqual(events.map(e => e.day), [...expected].sort((a,b) => a-b))
    for (const e of events) assert.equal(e.day, expected[list.findIndex(a => a.type === e.type)])
    assert.equal(drawPath(list, p, 1, 1).events.length, 1)
  }
})

test('B3 uses a * 4096 + b in both the travel test and the day draw', () => {
  const list = buildBlows(bakery, {}, [
    shock('lawsuit', 2, 1e-12), shock('key_person', 2, 1e-12),
    {...shock('cyberattack', 1), travels_with: {key_person: .5}}
  ])
  const k = 2 * 4096 + 1
  for (let p = 0; p < 40; p++) {
    const expected = u(7,p,4,k) < .5 ? [0, 1 + Math.floor(90*u(7,p,5,k))] : [0]
    assert.deepEqual(drawPath(list, p, 7).events.map(e => e.day), expected)
  }
})

test('B4 a zero median gives zero, durations have a floor of one and zero rates cannot travel', () => {
  const list = buildBlows(bakery, {}, [
    {...shock('cyberattack', 1), size: {median: 0, bad: 1, max: 2},
      duration: {median: 0, bad: 10}, travels_with: {lawsuit: 1}},
    shock('lawsuit', 1, 0)
  ])
  assert.deepEqual(drawPath(list, 0).events, [
    {type: 'cyberattack', day: 0, target: null, size: 0, duration: 1, share: 0}
  ])
})

test('B7 only links between customer events need the same target', () => {
  const customers = buildBlows(fixture('agency'), {}, [
    {...shock('customer_late', 4), travels_with:{customer_lost:1, demand_fall:.3}},
    shock('customer_lost', .4, 1e-12), {...shock('demand_fall', 1), travels_with:{customer_lost:.5}}
  ])
  assert.equal(travelProbability(customers[0], customers[4]), 1)
  assert.equal(travelProbability(customers[0], customers[5]), 0)
  assert.equal(travelProbability(customers[0], customers[8]), .3)
  assert.equal(travelProbability(customers[8], customers[5]), .5)
  const suppliers = buildBlows(fixture('factory'), {}, [
    {...shock('supplier_fails', 1), travels_with: {input_price: .75}}, shock('input_price', .5)
  ])
  assert.equal(travelProbability(suppliers[0], suppliers[3]), .75)
})

test('arrival, severity and autocorrelated sales use separate random streams', () => {
  const spec = {...shock('demand_fall', .2, 50), size:{median:.2,bad:.45,max:.8},duration:{median:5,bad:12}}
  const list = buildBlows(bakery, {}, [spec])
  const path = drawPath(list, 7, 4)
  const [e] = path.events
  assert.equal(e.day, Math.floor(-Math.log(1-u(4,7,1,0))/50*365))
  assert.equal(e.size, quantile(.2,.45,.8,z(u(4,7,2,0))))
  assert.equal(e.duration, Math.max(1, Math.round(quantile(5,12,Infinity,z(u(4,7,3,0))))))
  assert.equal(path.salesPath.length, 12)
  const s0 = .1*z(u(4,7,6,0))*.6
  const s1 = .75*s0 + .1*z(u(4,7,6,1))*.66
  assert.ok(Math.abs(path.salesPath[0] - Math.exp(s0-.005)) < 1e-14)
  assert.ok(Math.abs(path.salesPath[1] - Math.exp(s1-.005)) < 1e-14)
  assert.deepEqual(path.salesPath, drawPath([], 7, 4).salesPath)
  assert.deepEqual(drawPath(list, 7, 4), path)
})

test('shared random inputs agree exactly with uncached draws across changes and revisits', () => {
  const list = buildBlows(bakery, context, library)
  const cache = createTable(list.length + 2, 400, 9, 100)
  assert.ok(cache)
  const edited = structuredClone(list)
  edited[0].r = 0
  edited[1].disabled = true
  edited[3].r = 10
  edited[4].size.median = 0
  edited[5].duration.bad = 115
  for (const [H, seed] of [[400, 9], [365, 9], [400, 8]]) {
    for (const blows of [list, edited, list]) {
      const sample = createSampler(blows, H, seed, cache)
      for (let p = 101; p >= 0; p--) {
        const sampled = sample(p)
        assert.deepEqual(sampled, drawPath(blows, p, seed, H))
        sampled.salesPath.fill(1)
      }
    }
  }
  assert.equal(createTable(20000, 365, 9, 10000), undefined)
})

test('plan sampling reuses exactly identical paths across rates, targets and rounded severities', () => {
  const list = buildBlows(bakery, context, library)
  const H = 365, seed = 9, paths = 70
  const compile = createPlanSampler(list.length, H, seed, paths)
  const original = compile(list)
  const byPath = Array.from({length: paths}, (_, p) => original(p))
  const changed = structuredClone(list)
  changed[2].share += .1
  changed[3].duration = {median: 1.2, bad: 1.2}
  changed[4].r = 0
  changed[5].size.median = 0
  changed[6].target = 'another'
  changed[7].disabled = true
  const sampled = compile(changed)
  let hits = 0
  const revisit = compile(structuredClone(list))
  for (let p = 0; p < paths; p++) {
    const previous = byPath[p]
    const next = sampled(p)
    assert.deepEqual(next, drawPath(changed, p, seed, H))
    const equal = JSON.stringify(next.events) === JSON.stringify(previous.events)
    assert.equal(next === previous, equal)
    if (equal) hits++
    assert.equal(revisit(p), previous)
    assert.deepEqual(previous, drawPath(list, p, seed, H))
  }
  assert.ok(hits > 0 && hits < paths)
  const tiny = buildBlows(bakery, {}, [shock('lawsuit', 1)])
  const first = compile(tiny)(0)
  tiny[0].duration = {median: 1.4, bad: 1.4}
  assert.equal(compile(tiny)(0), first)
})

test('plan sampling stays exact after cache eviction and when large inputs bypass caching', () => {
  const list = buildBlows(fixture('factory'), context, library)
  const H = 400, seed = 7, paths = 32
  const compile = createPlanSampler(list.length + 1, H, seed, paths)
  for (let j = 0; j < 80; j++) {
    const changed = structuredClone(list)
    for (let k = 0; k < changed.length; k++) {
      const b = changed[k]
      if (j < 40) {
        b.r = 5 * u(seed, j, 20, k)
        b.disabled = u(seed, j, 21, k) < .1
        b.travels_with = {demand_fall: u(seed, j, 22, k), supplier_fails: .7}
      }
      b.share *= u(seed, j, 23, k)
      b.duration.median *= u(seed, j, 24, k)
      b.size.median *= u(seed, j, 25, k)
    }
    const sample = compile(changed)
    const check = createSampler(changed, H, seed)
    for (let p = paths - 1; p >= 0; p--) assert.deepEqual(sample(p), check(p))
  }
  const uncached = createPlanSampler(20000, H, seed, 10000)(list)
  const first = uncached(0)
  assert.deepEqual(uncached(1), drawPath(list, 1, seed, H))
  assert.deepEqual(first, drawPath(list, 0, seed, H))
})

test('compact plan keys and event buckets cannot merge distinct shocks', () => {
  const list = buildBlows(bakery, {}, Array.from({length: 17}, () => shock('lawsuit', 1)))
  const plan = createPlanSampler(list.length, 60, 7, 1)
  for (const n of [16, 17]) {
    const initial = list.slice(0, n)
    const before = plan(initial)(0)
    for (let j = 1; j <= 5; j++) {
      const after = structuredClone(initial)
      // The last charge changes by less than the precision of the hash bucket.
      const size = 1 + j * 1e-8
      after[n-1].size = {median: size, bad: size, max: size}
      const next = plan(after)(0)
      assert.notEqual(next, before)
      assert.deepEqual(next, drawPath(after, 0, 7, 60))
    }
    assert.equal(plan(initial)(0), before)
  }
})

test('stress matches a full sort, backdated failures, raw examples and blow counts', () => {
  const blows = buildBlows(bakery, context, library)
  const seed = 11, H = 365
  for (const paths of [1, 10, 61, 96, 513]) {
    const result = stress(bakery, context, {paths, H, seed, library})
    const cases = Array.from({length: paths}, (_, p) => {
      const {events, salesPath} = drawPath(blows, p, seed, H)
      const {cash, drawn, broke} = simulate(bakery, events, salesPath, H)
      return {path:p, events, salesPath, cash, drawn, broke}
    })
    assert.deepEqual(result.examples, cases.slice(0,60))
    const deaths = cases.flatMap(a => a.broke === null ? [] : [a.broke]).sort((a,b) => a-b)
    const n = deaths.length
    const middle = n ? (deaths[Math.floor((n-1)/2)] + deaths[Math.floor(n/2)]) / 2 : null
    assert.equal(result.medianBreakDay, middle)
    if (paths === 513) assert.ok(n > 0 && n < paths)
    result.blowShares.forEach((v,k) => assert.equal(v, cases.filter(a => a.events.length === k).length/paths))
    for (let t = 0; t < H; t++) {
      const gone = deaths.filter(day => day <= t).length
      assert.equal(result.brokeByDay[t], gone / paths)
      assert.equal(result.survival[t], (paths - gone) / paths)
      const sorted = cases.map(a => (a.broke ?? H) <= t ? 0 : a.cash[t]).sort((a,b) => a-b)
      for (const q of [5,25,50,75,95] as const) {
        const pos = (q/100)*(paths-1), i = Math.floor(pos)
        const expected = sorted[i] + (pos-i)*(sorted[Math.ceil(pos)]-sorted[i])
        assert.equal(result.bands[q][t], expected)
      }
    }
  }
})

test('zero convention starts on the first short day and leaves examples unaltered', () => {
  const options = {paths:80, H:10, library: [shock('lawsuit', 2)]}
  const result = stress(flat(1), {}, options)
  assert.equal(result.brokeByDay[0], 1)
  assert.equal(result.medianBreakDay, 0)
  assert.equal(result.examples[0].cash[0], -1)
  assert.equal(result.bands[5][0], 0)
  assert.deepEqual([...result.blowShares], [0,1])
})

test('custom sales and keep_going keep raw examples but zero out broken paths in bands', () => {
  const c = {...flat(0), other_variable_rate: 0, season: Array(12).fill(1),
    scheduled: [{day: 0, amount: 2}]}
  const result = stress(c, {}, {paths: 3, H: 5, grace_days: 1, keep_going: true,
    salesPath(p, out) { out.fill(p) }})
  assert.deepEqual(result.examples.map(e => [...e.salesPath]), [[0], [1], [2]])
  assert.deepEqual(result.examples.map(e => [e.broke, e.short_days, e.deepest, e.recovered]),
    [[0, 5, -2, null], [0, 1, -1, 1], [null, 0, 0, 0]])
  assert.deepEqual([...result.examples[1].cash], [-1, 0, 1, 2, 3])
  assert.equal(result.survival[4], 1/3)
  assert.equal(result.bands[50][4], 0)
})

test('all four operations and exact reject unfilled or invalid custom months', () => {
  for (const x of [NaN, -1, Infinity]) {
    const opts = {H: 31, paths: 2, salesPath(p: number, out: Float64Array) {
      assert.equal(out.length, 2)
      out[0] = p
      if (!Number.isNaN(x)) out[1] = x
    }}
    for (const run of [stress, why, reverse]) assert.throws(() => run(bakery, {}, opts), /salesPath/)
    for (const run of [exact, protect]) assert.throws(() => run(bakery, {}, [], opts), /salesPath/)
  }
})

test('changes of regain, regain_days and credit size create distinct paths even after cache hits', () => {
  const compile = createPlanSampler(2, 100, 1, 1)
  const initial = buildBlows(bakery, {}, [shock('customer_lost', 1), shock('credit_cut', .6)])
  const before = compile(initial)(0)
  for (const [regain, regain_days, size] of [[.5, 0, .6], [.5, 30, .6], [.5, 30, .5]]) {
    const updated = buildBlows(bakery, {}, [{...shock('customer_lost', 1), regain, regain_days},
      shock('credit_cut', size)])
    const path = compile(updated)(0)
    assert.notEqual(path, before)
    assert.deepEqual(path, drawPath(updated, 0, 1, 100))
    assert.equal(path.events[0].regain, regain)
    assert.equal(path.events[0].regain_days, regain_days)
    assert.equal(path.events[1].size, size)
    assert.equal(compile(initial)(0), before)
  }
})

test('T3 counts events scheduled after confirmed failure', () => {
  const library = [
    {...shock('lawsuit', 2), travels_with: {cyberattack: 1}},
    shock('cyberattack', 1, 1e-12)
  ]
  const result = stress(flat(1), {}, {paths: 50, H: 91, grace_days: 1, library})
  assert.equal(result.brokeByDay[0], 1)
  assert.deepEqual([...result.blowShares], [0, 0, 1])
  assert.ok(result.examples.every(e => e.events[1].day > 0))
})

test('why removes latest first, reports 0, 1, 2, 3+ and stops at 600 failures', () => {
  const library = [shock('lawsuit', 5), shock('key_person', 5), shock('cyberattack', 5), shock('premises_stop', 5)]
  for (const n of [1,2,3,4]) {
    const r = why(flat(5*n-1), {}, {paths:3, H: 10, library})
    assert.equal(r.broken, 3)
    assert.equal(r.shares[Math.min(n,3)], 1)
    assert.equal(r.causes[0].blows.length, n)
    assert.equal(r.causes[0].share, 1)
    assert.ok(r.causes[0].blows.every(b => library.slice(0,n).some(x => x.type === b.type)))
  }
  const c = flat(105)
  c.owner_month = 100
  c.loans = [{id:'loan', balance:10, payment_month:10, months_left:1}]
  const r = why(c, {}, {paths:800, H:40, library:[shock('lawsuit',10),shock('cyberattack',100)]})
  assert.deepEqual([r.examined, r.broken], [600, 600])
  assert.deepEqual([...r.shares], [1,0,0,0])
  assert.deepEqual(r.causes, [{blows:[], count:600, share:1}])
  assert.deepEqual(why(flat(1), {}, {paths:2, H:40}), {
    examined:2, broken:0, shares:new Float64Array(4), causes:[]})
})

test('same luck across stress, why and protect, with serializable example levels', () => {
  const options = {paths:120, seed:13, H:365, library}
  const a = stress(bakery, context, options)
  const b = why(bakery, context, options)
  assert.equal(b.broken / options.paths, a.brokeByDay[364])
  assert.equal(b.causes.reduce((n,c) => n+c.count,0), b.broken)
  assert.ok(b.causes.every((c,i) => !i || c.count <= b.causes[i-1].count))
  assert.equal(protect(bakery, context, [], options).best?.survival, a.survival[364])
  const groups: Protection[] = fixture('protections')
  for (const c of [bakery, fixture('factory'), fixture('agency')]) {
    const result = protect(c, context, groups, {...options, paths:4})
    assert.ok(result.frontier.length > 0 && result.best)
  }
})

test('invalid distributions, probabilities and path counts are rejected', () => {
  const s = shock('cyberattack',1)
  assert.throws(() => buildBlows(bakery, {}, [{...s,r:-1}]))
  assert.throws(() => buildBlows(bakery, {}, [{...s,travels_with:{lawsuit:1.1}}]))
  assert.throws(() => buildBlows(bakery, {}, [{...s,size:{median:2,bad:1,max:1}}]))
  assert.throws(() => buildBlows(bakery, {premises_share:NaN}, []))
  const misspelt = {systems_share: 0.7, premise_share: 0.1}
  assert.throws(() => buildBlows(bakery, misspelt, []), /premise_share/)
  const channels = [{id:'web', share:0.4, weight:1}]
  assert.throws(() => buildBlows(bakery, {channels}, []), /weight/)
  assert.throws(() => buildBlows(bakery, {channels:[...context.channels,...context.channels]}, []), /duplicate/)
  assert.throws(() => stress(bakery, {}, {paths:0}))
  assert.throws(() => why(bakery, {}, {seed:Infinity}))
})
