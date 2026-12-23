import test from 'node:test'
import assert from 'node:assert/strict'
import { reverse, reverseSteps } from '../src/reverse.ts'
import { simulate } from '../src/simulate.ts'
import { simulateReference } from '../src/simulate_reference.ts'
import * as browser from '../browser/index.js'
import type { BlowSpec, Company, EventType } from '../src/types.ts'

// With variable cost equal to sales, only the shocks move cash.
function firm(changes: Partial<Company> = {}): Company {
  return {
    name: 'Example', sector: 'Example', currency: 'USD',
    revenue_per_day: 10, cash: 100, start_day: 0, season: Array(12).fill(1),
    customers: [{ id: 'A', name: 'A', share: 1, pays_in_days: 0, crowd: false }],
    suppliers: [], loans: [], other_variable_rate: 1, payroll_month: 0,
    rent_month: 0, other_fixed_month: 0, owner_month: 0,
    line: { limit: 0, drawn: 0, rate_year: 0 },
    can_cut: { payroll: 0, other: 0, lag_days: 0 },
    insurance: { credit_cover: 0, cyber_cover: 0, interruption_cover: 0, interruption_wait_days: 0 },
    ...changes
  }
}

function blow(type: EventType, bad: number, duration = 1, share = 0, max = bad): BlowSpec {
  return { type, r: 0.2, size: { median: bad, bad, max },
    duration: { median: duration, bad: duration }, share }
}

test('§12 a tied triple keeps the original claim order after JSON export and replay', () => {
  const c = firm({other_variable_rate: 0, season: [2, 0, ...Array(10).fill(1)],
    insurance: {...firm().insurance, cyber_interruption_cover: 1},
    scheduled: [{day: 45, amount: 300}]})
  const library = [blow('cyberattack', 0, 31, .25), blow('premises_stop', 0, 31, .5), blow('lawsuit', 5)]
  const opts = {library, H: 46, grace_days: 1}
  for (const search of [reverse, browser.reverse]) {
    const [group] = search(c, {}, opts).triples
    assert.deepEqual(group.events.map(e => e.day), [0, 0, 0])
    assert.equal(group.min_room, 100 + 31 * 20 * .75 * .5 - 50 + 5 - 300)
    assert.equal(group.broke, 45)
    const events = JSON.parse(JSON.stringify(group.events))
    for (const run of [simulate, simulateReference, browser.simulate, browser.simulateReference])
      assert.equal(run(c, events, [1, 1], 46, opts).min_room, group.min_room)
  }
})

test('reverse brackets the first lethal size whether bad fails or survives', () => {
  const library = [blow('cyberattack', 11, 2.6, 0, 15), blow('lawsuit', 6, 1, 0, 20),
    blow('staff_cost', 1)]
  const { without_blows, baseline, alone, pairs } = reverse(firm(), {}, { library })
  assert.equal(without_blows, false)
  assert.deepEqual(baseline, { broke: null, min_room: 100, min_room_day: 0 })
  assert.deepEqual(alone.map(a => a.broke), [0, null, null])
  assert.equal(alone[0].event.duration, 3)
  assert.equal(alone[0].event.day, 0)
  assert.equal(alone[0].event.size, 11)
  for (const { limit } of alone.slice(0, 2)) {
    assert.ok(limit !== null && limit > 10 && limit <= 10 + 1e-10 + 20 / 2 ** 24)
  }
  // First failing grid point in [0,11] and [6,20], respectively.
  assert.equal(alone[0].limit, (Math.floor(10 * 2**24 / 11) + 1) * 11 / 2**24)
  assert.equal(alone[1].limit, 6 + (Math.floor(4 * 2**24 / 14) + 1) * 14 / 2**24)
  assert.equal(alone[2].limit, null)
  assert.deepEqual(pairs, [])
})

test('reverse finds the worst surviving start and considers zero-size failures', () => {
  const company = firm({ other_variable_rate: 0, cash: 250, rent_month: 100,
    season: [0, 12, ...Array(10).fill(0)] })
  const options = { H: 60, grace_days: 1, library: [blow('demand_fall', 0.99, 30, 0, 1)] }
  const [survivor] = reverse(company, {}, options).alone
  assert.equal(survivor.event.day, 30)
  assert.equal(survivor.min_room_day, 59)
  assert.ok(Math.abs(survivor.min_room - (250 - 200 + 29 * 120 * 0.01)) < 1e-9)
  assert.equal(survivor.limit, null)
  const [failure] = reverse({ ...company, cash: 130 }, { premises_share: 1 },
    { ...options, library: [blow('premises_stop', 1, 30)] }).alone
  assert.equal(failure.event.day, 30)
  assert.equal(failure.broke, 59)
  assert.equal(failure.limit, 0)
})

test('the smaller remaining credit decides a tie in minimum cash', () => {
  const company = firm({ other_variable_rate: 0, cash: 50, rent_month: 100,
    line: { limit: 200, drawn: 0, rate_year: 0 }, season: [0, 12, ...Array(10).fill(0)] })
  const [worst] = reverse(company, {}, { H: 60, library: [blow('demand_fall', 0.99, 30)] }).alone
  for (const day of [0, 30]) {
    assert.equal(simulate(company, [{ ...worst.event, day }], [1, 1], 60).min_cash, 0)
  }
  assert.equal(worst.event.day, 30)
  assert.equal(worst.min_room_day, 59)
  assert.ok(Math.abs(worst.min_room - (50 + 200 + 29 * 120 * 0.01 - 200)) < 1e-9)
})

test('a mechanism independent of size has no lethal size limit', () => {
  const company = firm({ cash: 0, other_variable_rate: 0, rent_month: 100, suppliers: [{
    id: 's', name: 's', cost_rate: 0, paid_in_days: 0, stops_share: 1, buffer_days: 0, replace_days: 30
  }] })
  const context = { channels: [{ id: 'web', name: 'Web', share: 1 }] }
  const library = [blow('supplier_fails', 2), blow('channel_closed', 2, 30)]
  const options = { H: 30, grace_days: 1, library }
  const { alone } = reverse(company, context, options)
  assert.deepEqual(alone.map(x => [x.broke, x.limit]), [[29, null], [29, null]])
})

test('the smallest lethal credit cut leaves slightly less than the 20 due', () => {
  const credit = firm({ cash: 0, rent_month: 20, line: { limit: 25, drawn: 0, rate_year: 0 } })
  const library = [{type: 'credit_cut' as const, r: 1, duration: {median: 1, bad: 1}}]
  const [cut] = reverse(credit, {}, { H: 30, grace_days: 1, library }).alone
  assert.equal(cut.event.size, 1)
  assert.equal(cut.broke, 29)
  assert.equal(cut.limit, (Math.floor(0.2 * 2**24) + 1) / 2**24)
})

test('reverse reuses the supplied sales path at index zero and includes regained business', () => {
  const c = firm({ other_variable_rate: 0, scheduled: [{day: 120, amount: 406}] })
  const library = [{...blow('customer_lost', 1), regain: .5, regain_days: 30}]
  const calls: number[] = []
  const result = reverse(c, {}, {H: 125, grace_days: 1, library, keep_going: true,
    salesPath(p, out) { calls.push(p); out.fill(.5) }})
  assert.deepEqual(calls, [0])
  assert.equal(result.baseline.broke, null)
  const [single] = result.alone
  assert.equal(single.event.regain, .5)
  assert.equal(single.event.regain_days, 30)
  assert.equal(single.event.day, 0)
  assert.equal(single.broke, 120)
  assert.equal(single.min_room, 100 + 91 * 2.5 - 406)
  assert.equal(reverse(c, {}, {H: 125, grace_days: 1, library}).alone[0].broke, null)
})

test('reverse explores the opposite order and a 30-day gap', () => {
  const company = firm({ cash: 130, rent_month: 100, other_variable_rate: 0,
    season: [2, 0.25, ...Array(9).fill(1), 0.75] })
  const library = [blow('key_person', 1, 10, 1), blow('premises_stop', 1, 30, 1)]
  const { pairs } = reverse(company, {}, { library, H: 60, grace_days: 1 })
  assert.equal(pairs.length, 1)
  const [pair] = pairs
  assert.deepEqual(pair.indices, [1, 0])
  assert.deepEqual(pair.events.map(e => e.day), [0, 30])
  assert.equal(pair.broke, 59)
  assert.equal(pair.min_room, 130 + 20 * 2.5 - 200 - 20)
})

test('reverse includes the last single start and the 90-day pair gap', () => {
  const december = firm({ cash: 1100, rent_month: 100, other_variable_rate: 0,
    season: [...Array(11).fill(0), 12] })
  const result = reverse(december, {}, { grace_days: 1, library: [blow('demand_fall', 1, 30)] })
  assert.equal(result.alone[0].event.day, 330)
  assert.equal(result.alone[0].broke, 359)
  const twoPeaks = firm({ cash: 450, rent_month: 120, other_variable_rate: 0,
    season: [2, 0, 0, 2, ...Array(8).fill(1)] })
  const library = [blow('key_person', 1, 30, 1), blow('premises_stop', 1, 30, 1)]
  const { pairs } = reverse(twoPeaks, {}, { library, H: 120, grace_days: 1 })
  assert.deepEqual(pairs[0].events.map(e => e.day), [0, 90])
  assert.equal(pairs[0].broke, 119)
})

test('reverse corrects pair chances in both directions and caps them', () => {
  const library = [
    { ...blow('cyberattack', 6), travels_with: { lawsuit: 0.05, key_person: 1 } },
    { ...blow('lawsuit', 6), r: 0.5, travels_with: { cyberattack: 0.07 } },
    { ...blow('key_person', 6), r: 0.9, travels_with: { cyberattack: 1 } },
    blow('premises_stop', 12)
  ]
  const { pairs, triples } = reverse(firm(), {}, { library })
  assert.deepEqual(pairs.map(p => p.indices), [[0,1], [0,2], [1,2]])
  const a = 1 - Math.exp(-0.2), b = 1 - Math.exp(-0.5)
  assert.ok(Math.abs(pairs[0].chance - (a*b + a*0.05*(1-b) + b*0.07*(1-a))) < 1e-14)
  assert.ok(Math.abs(pairs[1].chance - a) < 1e-14)
  assert.deepEqual(triples, [])
})

test('reverse retains a minimal triple, excludes lethal pairs and respects zero rates', () => {
  const library = [
    { ...blow('lawsuit', 4), travels_with: { key_person: 0.1 } },
    blow('key_person', 4), blow('cyberattack', 4), blow('premises_stop', 7)
  ]
  const { triples, pairs } = reverse(firm(), {}, { library })
  assert.equal(pairs.length, 3)
  assert.equal(triples.length, 1)
  assert.deepEqual(triples[0].indices, [0, 1, 2])
  assert.deepEqual(triples[0].events.map(e => e.day), [0, 0, 0])
  assert.equal(triples[0].min_room, -20)
  const p = 1 - Math.exp(-0.2)
  assert.ok(Math.abs(triples[0].chance - (p*p + p*0.1*(1-p)) * p) < 1e-14)
  library[2].r = 0
  assert.equal(reverse(firm(), {}, { library }).triples[0].chance, 0)
})

test('triple chance applies all three pair corrections and the tightest pair cap', () => {
  const library = [
    { ...blow('lawsuit', 4), r: 0.2, travels_with: { key_person: 0.01 } },
    { ...blow('key_person', 4), r: 0.4, travels_with: { cyberattack: 0.02 } },
    { ...blow('cyberattack', 4), r: 0.6, travels_with: { lawsuit: 0.03 } }
  ]
  const [a,b,c] = library.map(x => 1 - Math.exp(-x.r))
  const expected = a*b*c * (a*b + a*0.01*(1-b))/(a*b) *
    (b*c + b*0.02*(1-c))/(b*c) * (c*a + c*0.03*(1-a))/(c*a)
  const chance = () => reverse(firm(), {}, { library, H: 10 }).triples[0].chance
  assert.ok(Math.abs(chance() - expected) < 1e-14)
  library[0].travels_with.key_person = 1
  library[1].travels_with.cyberattack = 1
  library[2].travels_with.lawsuit = 1
  assert.ok(Math.abs(chance() - a) < 1e-14)
})

test('a redundant third event cannot smuggle in an off-grid lethal pair', () => {
  // A stop on days 30..59 followed by one on 60..89 is lethal by itself.
  const company = firm({ cash: 230, rent_month: 100, other_variable_rate: 0,
    season: [0, ...Array(10).fill(1), 2] })
  const library = [blow('staff_cost', 1), blow('key_person', 1, 30, 1), blow('premises_stop', 1, 30, 1)]
  const { pairs, triples } = reverse(company, {}, { library, H: 90, grace_days: 1 })
  assert.deepEqual(pairs, [])
  assert.deepEqual(triples, [])
})

test('three separate shutdowns exhaust the reserve when no pair can', () => {
  const company = firm({ cash: 300, rent_month: 100, other_variable_rate: 0 })
  const library = [blow('cyberattack', 1, 30, 1), blow('key_person', 1, 30, 1),
    blow('premises_stop', 1, 30, 1)]
  const { pairs, triples } = reverse(company, {}, { library, H: 90, grace_days: 1 })
  assert.deepEqual(pairs, [])
  assert.deepEqual(triples[0].events.map(e => e.day), [0, 30, 60])
  assert.equal(triples[0].broke, 89)
  assert.equal(triples[0].min_room, -30)
})

test('a third blow 120 days from the first falls outside the triple grid', () => {
  const company = firm({ cash: 400, rent_month: 100, other_variable_rate: 0,
    season: [2, 0, 2, 0, 2, 0, ...Array(6).fill(1)] })
  const library = [blow('cyberattack', 0, 30, 1), blow('key_person', 0, 30, 1),
    blow('premises_stop', 0, 30, 1)]
  const { alone, pairs, triples } = reverse(company, {}, { library, H: 150, grace_days: 1 })
  const events = alone.map(({ event }, i) => ({ ...event, day: 60 * i }))
  assert.equal(simulate(company, events, Array(5).fill(1), 150, { grace_days: 1 }).broke, 149)
  assert.deepEqual(pairs, [])
  assert.deepEqual(triples, [])
})

test('the last shortlisted blow can lead with the other two 90 and 60 days later', () => {
  const company = firm({ start_day: 2, cash: 500, rent_month: 100, other_variable_rate: 0,
    season: [0, 0, 0.5, 0, 1, 1.5, ...Array(6).fill(1.5)] })
  const library = [blow('cyberattack', 0, 30, 1), blow('key_person', 0, 30, 0.9),
    blow('premises_stop', 0, 30, 0.8)]
  const { alone, pairs, triples } = reverse(company, {}, { library, H: 180, grace_days: 1 })
  assert.deepEqual(alone.map(x => x.min_room), [105, 120, 135])
  assert.deepEqual(pairs, [])
  assert.equal(triples.length, 1)
  const [worst] = triples
  assert.deepEqual(worst.indices, [2, 1, 0])
  assert.deepEqual(worst.events.map(x => x.day), [60, 120, 150])
  assert.equal(worst.min_room, 500 + 5 + 30 * 1 + 30 * 1 - 6 * 100)
  assert.equal(worst.broke, 179)
  const replay = simulate(company, worst.events, Array(6).fill(1), 180, { grace_days: 1 })
  assert.equal(replay.broke, worst.broke)
  assert.equal(replay.min_room, worst.min_room)
  assert.equal(replay.min_room_day, worst.min_room_day)
})

test('reverse limits triples to 12 surviving exposures and yields within searches', () => {
  const customers = Array.from({ length: 13 }, (_, i) => ({
    id: String(i), name: String(i), share: i === 0 ? 0.88 : 1.01, pays_in_days: 0, crowd: false
  }))
  // Every single ends with zero cash. Losing three large buyers leaves 299.1 + 55 < 370.
  const company = firm({ customers, cash: 0, rent_month: 370, revenue_per_day: 13, other_variable_rate: 0,
    line: { limit: 55, drawn: 0, rate_year: 0 } })
  const options = { library: [blow('customer_lost', 1)], H: 30, grace_days: 1 }
  const before = structuredClone(company)
  const steps = reverseSteps(company, {}, options)
  let step = steps.next(), count = 0, last = 0, total = 0
  while (!step.done) {
    total ||= step.value.total
    assert.equal(step.value.total, total)
    assert.ok(last <= step.value.done && step.value.done <= total)
    last = step.value.done
    count++
    step = steps.next()
  }
  assert.equal(last, total)
  assert.ok(count > 220)
  assert.deepEqual(company, before)
  assert.equal(step.value.alone.length, 13)
  assert.ok(step.value.alone[0].min_room > step.value.alone[1].min_room)
  assert.equal(step.value.triples.length, 12 * 11 * 10 / 6)
  const chosen = new Set(step.value.triples.flatMap(t => t.indices))
  assert.equal(chosen.size, 12)
  assert.ok(!chosen.has(0))
  assert.ok(step.value.triples.every(t => t.broke === 29))
})

test('a failing baseline precludes minimal pairs and triples', () => {
  const company = firm({ cash: 0, rent_month: 1 })
  const result = reverse(company, {}, { library: [blow('lawsuit', 1), blow('cyberattack', 1)] })
  assert.equal(result.without_blows, true)
  assert.equal(result.baseline.broke, 29)
  assert.deepEqual(result.pairs, [])
  assert.deepEqual(result.triples, [])
  assert.deepEqual(reverse(firm()).alone, [])
})

test('a tie for twelfth place keeps the lower exposure index', () => {
  const library = Array.from({length: 13}, () => blow('lawsuit', 4))
  const result = reverse(firm(), {}, {H: 1, grace_days: 1, library})
  assert.equal(result.triples.length, 12 * 11 * 10 / 6)
  const selected = new Set(result.triples.flatMap(t => t.indices))
  assert.deepEqual([...selected].sort((a,b) => a-b), Array.from({length: 12}, (_, i) => i))
})
