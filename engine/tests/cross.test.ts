import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { crossCase, daily, randomCase, stressCase } from '../cli.ts'
import { buildBlows, drawPath, simulate, simulateReference } from '../src/index.ts'
import { createRunner } from '../src/simulate.ts'

function scaled(a: number, b: number, revenue: number) {
  return a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), revenue)
}

test('fast vs independent invoice ledger on 2,000 random horizons', t => {
  let relative = 0, absolute = 0, days = 0, broken = 0, worstCase = -1
  let other = 0
  const types = new Set<string>()
  for (let p = 0; p < 2000; p++) {
    const {company, events, salesPath, H, opts} = randomCase(7, p)
    for (const event of events) types.add(event.type)
    const fast = simulate(company, events, salesPath, H, opts)
    const slow = simulateReference(company, events, salesPath, H, opts)
    for (const key of ['broke', 'reacted', 'min_cash_day', 'min_room_day'] as const)
      assert.equal(fast[key], slow[key], key + ' at case ' + p)
    if (fast.broke !== null) broken++
    for (const key of ['min_cash', 'min_room', 'sales_total'] as const)
      other = Math.max(other, scaled(fast[key], slow[key], company.revenue_per_day))
    const stop = slow.broke === null ? H : slow.broke + opts.grace_days
    for (let d = 0; d < H; d++) {
      if (d >= stop) {
        assert.ok(Number.isNaN(fast.cash[d]) && Number.isNaN(slow.cash[d]))
        assert.ok(Number.isNaN(fast.drawn[d]) && Number.isNaN(slow.drawn[d]))
        continue
      }
      days++
      const delta = Math.abs(fast.cash[d] - slow.cash[d])
      const diff = scaled(fast.cash[d], slow.cash[d], company.revenue_per_day)
      if (diff > relative) worstCase = p
      relative = Math.max(relative, diff)
      absolute = Math.max(absolute, delta)
      other = Math.max(other, scaled(fast.drawn[d], slow.drawn[d], company.revenue_per_day))
    }
  }
  t.diagnostic(`cross-check fast vs reference: 2000 cases, ${days} daily balances, ${broken} failures, ` +
    `largest relative cash difference ${relative} (case ${worstCase}), absolute ${absolute}, other fields ${other}`)
  assert.equal(types.size, 14)
  assert.ok(broken > 0 && broken < 2000)
  assert.ok(relative < 1e-6 && other < 1e-6)
})

test('batch reuse clears previous events, insurance, debt and failure tails', () => {
  const {company, events, salesPath, opts} = randomCase(7, 0, 365)
  const many = Array.from({length: 18}, () => events).flat()
  const runner = createRunner(company, 365, opts)
  for (const batch of [many, [], events, [], many]) {
    assert.deepEqual(runner(batch, salesPath), simulate(company, batch, salesPath, 365, opts))
  }
})

function readJSON(name: string) {
  return JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
}

test('all three batches replay 500 exported cases with nulls after confirmation', () => {
  for (const seed of [7, 8, 9]) {
    const data = readJSON('./cross/ts_' + seed + '.json')
    assert.equal(data.length, 500)
    const horizons = new Set<number>(), receivable = new Set<number>(), payable = new Set<number>()
    const types = new Set<string>()
    let over = false, sameDay = false, repeated = false, delays = false, insured = false
    for (const [p, item] of data.entries()) {
      const expected = crossCase(seed, p)
      assert.deepEqual(item, JSON.parse(JSON.stringify(expected)))
      assert.deepEqual(Object.keys(item).sort(), ['company', 'events', 'opts', 'result', 'sales_path'])
      assert.deepEqual(Object.keys(item.opts).sort(), ['H', 'grace_days'])
      assert.deepEqual(Object.keys(item.result).sort(), ['broke', 'cash', 'drawn', 'min_cash', 'min_cash_day',
        'min_room', 'min_room_day', 'reacted', 'sales_total'])
      assert.deepEqual(JSON.parse(JSON.stringify(daily(item.company, item))), item.result.cash)
      assert.equal(item.result.cash.length, item.opts.H)
      assert.equal(item.result.drawn.length, item.opts.H)
      const {company, events, opts} = expected
      const stop = item.result.broke === null ? opts.H : item.result.broke + opts.grace_days
      for (const key of ['cash', 'drawn']) {
        const values = item.result[key]
        assert.ok(values.slice(0, stop).every(Number.isFinite))
        assert.ok(values.slice(stop).every((v: unknown) => v === null))
      }
      assert.ok(opts.H >= 60 && opts.H <= 400)
      horizons.add(opts.H)
      for (const c of company.customers) receivable.add(c.pays_in_days)
      for (const s of company.suppliers) payable.add(s.paid_in_days)
      const policy = company.insurance
      insured ||= policy.cyber_cover > 0 && policy.interruption_cover > 0 && policy.credit_cover > 0
      over ||= company.line.drawn > company.line.limit
      for (const a of events) {
        types.add(a.type)
        sameDay ||= events.filter(b => a.day === b.day).length >= 3
        if (a.type === 'supplier_fails')
          repeated ||= events.some(b => b !== a && b.type === a.type && b.target === a.target)
        if (a.type === 'customer_late')
          delays ||= events.some(b => b !== a && b.type === a.type && b.target === a.target && b.day === a.day)
      }
    }
    assert.ok(over && sameDay && repeated && delays && insured)
    assert.equal(types.size, 14)
    assert.ok(horizons.has(60) && horizons.has(400))
    for (const terms of [receivable, payable]) {
      assert.equal(Math.min(...terms), 0)
      assert.equal(Math.max(...terms), 150)
    }
  }
})

test('all exported stress cases replay 200 paths, reverse schedules and causes', t => {
  const library = readJSON('./fixtures/blows.json')
  let paths = 0, events = 0, failures = 0, maxError = 0, closes = 0
  for (const seed of [7, 8, 9]) {
    const data = readJSON('./cross/ts_stress_' + seed + '.json')
    assert.equal(data.length, 6)
    for (const [p, item] of data.entries()) {
      const expected = stressCase(seed, p, library)
      assert.deepEqual(item, JSON.parse(JSON.stringify(expected,
        (_, x) => x instanceof Float64Array ? Array.from(x) : x)))
      const {break_days, blows, brokeByDay, examples} = item.stress
      assert.equal(break_days.length, 200)
      assert.equal(blows.length, 200)
      assert.equal(item.why.broken, break_days.filter((b: number | null) => b !== null).length)
      const {company, context, opts} = expected
      const list = buildBlows(company, context, expected.library)
      for (let path = 0; path < opts.paths; path++) {
        const trial = drawPath(list, path, seed, opts.H)
        assert.deepEqual(blows[path], trial.events)
        const reference = simulateReference(company, trial.events, trial.salesPath, opts.H, opts)
        assert.equal(break_days[path], reference.broke)
        paths++
        events += trial.events.length
        if (reference.broke !== null) failures++
        if (path >= examples.length) continue
        const example = examples[path]
        assert.equal(example.path, path)
        assert.equal(example.broke, reference.broke)
        assert.deepEqual(example.events, trial.events)
        for (const [d, balance] of reference.cash.entries()) {
          if (Number.isNaN(balance)) assert.equal(example.cash[d], null)
          else {
            closes++
            maxError = Math.max(maxError, scaled(example.cash[d], balance, company.revenue_per_day))
          }
        }
      }
      for (const [day, share] of brokeByDay.entries()) {
        const count = break_days.filter((b: number | null) => b !== null && b <= day).length
        assert.equal(share, count / 200)
      }
    }
  }
  t.diagnostic(`stress replay: ${paths} paths, ${events} blows, ${failures} failures, ` +
    `${closes} example balances, largest relative cash difference ${maxError}`)
  assert.ok(maxError < 1e-6)
})

test('invalid numbers, fields, lengths, targets and fractions fail before day zero', () => {
  const {company, salesPath} = randomCase(1, 0, 365)
  for (const run of [simulate, simulateReference]) {
    for (const cash of [-1, Infinity, NaN]) assert.throws(() => run({...company, cash}, [], salesPath))
    assert.throws(() => run({...company, season: Array(12).fill(0)}, [], salesPath))
    assert.throws(() => run({...company, customers: []}, [], salesPath))
    assert.throws(() => run({...company, start_day: 365}, [], salesPath))
    assert.doesNotThrow(() => run({...company, line: {...company.line, limit: 0, drawn: 1}}, [], salesPath))
    const buyer = company.customers[0]
    assert.throws(() => run({...company, customers: [buyer, buyer]}, [], salesPath))
    assert.throws(() => run({...company, customers: [{...buyer, share: 0}]}, [], salesPath))
    assert.throws(() => run({...company, customers: [{...buyer, pays_in_days: 0.5}]}, [], salesPath))
    const loan = {id: 'L', balance: 1, payment_month: 1, months_left: 1.25}
    assert.throws(() => run({...company, loans: [loan]}, [], salesPath))
    assert.throws(() => run(company, [], salesPath, 0))
    assert.throws(() => run(company, [], salesPath, 365, {grace_days: 0}))
    assert.throws(() => run(company, [], [1]))
    assert.throws(() => run(company, [], [...salesPath, NaN]))
    const event = {type: 'customer_late' as const, target: '?', day: 0, size: 1, duration: 2, share: 0}
    assert.throws(() => run(company, [event], salesPath))
    assert.throws(() => run(company, [{...event, type: 'supplier_fails'}], salesPath))
    assert.throws(() => run(company, [{...event, type: 'credit_cut', target: null, size: -1}], salesPath))
    assert.throws(() => run(company, [{...event, type: 'lawsuit', target: null, duration: 1.5}], salesPath))
    assert.throws(() => run({...company, insurance: {...company.insurance, credit_cover: 1.1}}, [], salesPath))
  }
})
