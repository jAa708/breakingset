import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { why } from '../src/why.ts'
import { u } from '../src/rng.ts'
import type { BlowSpec, Company, EventType } from '../src/types.ts'

// Collections and variable costs cancel, leaving only charges and owner payments.
function firm(owner_month: number): Company {
  const bakery = JSON.parse(readFileSync(new URL('./fixtures/bakery.json', import.meta.url), 'utf8'))
  return { ...bakery, cash: 100, revenue_per_day: 1, other_variable_rate: 1,
    customers: [{ id: 'A', name: 'A', share: 1, pays_in_days: 0, crowd: false }],
    suppliers: [], loans: [], payroll_month: 0, rent_month: 0, other_fixed_month: 0, owner_month,
    line: { limit: 0, drawn: 0, rate_year: 0 }, can_cut: { payroll: 0, other: 0, lag_days: 0 } }
}

function charge(type: EventType, size: number, r = 1e10): BlowSpec {
  return { type, r, size: { median: size, bad: size, max: size }, duration: { median: 1, bad: 1 } }
}

test('why revisits a rejected removal after another deletion changes the cuts', () => {
  // A+B leave 45 and trigger the cut. A+C leave -10. C alone leaves 20 and triggers
  // the cut. A alone leaves 70, pays the owner 80 and breaks, so C goes on pass two.
  const library = [charge('lawsuit', 30), charge('cyberattack', 25), charge('key_person', 80)]
  const result = why(firm(80), {}, { paths: 1, H: 40, library })
  assert.deepEqual([...result.shares], [0, 1, 0, 0])
  assert.deepEqual(result.causes[0].blows, [{ type: 'lawsuit', target: null }])
})

test('why tests one deletion at a time even when the unshocked path breaks', () => {
  // Either single charge triggers the owner cut and saves the company.
  const library = [charge('lawsuit', 60), charge('cyberattack', 60)]
  const solo = why(firm(105), {}, { paths: 1, H: 40 })
  assert.deepEqual([...solo.shares], [1, 0, 0, 0])
  const result = why(firm(105), {}, { paths: 1, H: 40, library })
  assert.deepEqual([...result.shares], [0, 0, 1, 0])
  assert.equal(result.causes[0].blows.length, 2)
})

test('latest day precedes highest index during deletion', () => {
  const delayed = -Math.log(1 - u(1, 0, 1, 0)) * 365 / 3.5
  const library = [charge('lawsuit', 120, delayed), charge('cyberattack', 120)]
  const result = why(firm(0), {}, { paths: 1, H: 40, library })
  assert.deepEqual(result.causes[0].blows, [{ type: 'cyberattack', target: null }])
})

test('repeated blows count as events but each cause is a set of type and target', () => {
  const library = [charge('lawsuit', 60), charge('lawsuit', 60)]
  const result = why(firm(0), {}, { paths: 1, H: 40, library })
  assert.deepEqual([...result.shares], [0, 0, 1, 0])
  assert.deepEqual(result.causes[0].blows, [{ type: 'lawsuit', target: null }])
})

test('why keeps each custom path unchanged through all removals and after recovery', () => {
  const c = {...firm(0), cash: 0, other_variable_rate: 0, season: Array(12).fill(1),
    scheduled: [{day: 0, amount: 1}]}
  const calls: number[] = []
  const result = why(c, {}, {library: [charge('lawsuit', 1)], paths: 3, H: 3,
    keep_going: true, grace_days: 1, salesPath(p, out) { calls.push(p); out.fill(p) }})
  assert.deepEqual(calls, [0, 1, 2])
  assert.equal(result.broken, 2)
  assert.deepEqual([...result.shares], [.5, .5, 0, 0])
  assert.deepEqual(result.causes.map(x => x.blows), [[], [{type: 'lawsuit', target: null}]])
})
