import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { comparisonPlans, crossCase, daily, randomCase, stressCase } from '../cli.ts'
import { buildBlows, drawPath, protect, reverse, simulate, simulateReference } from '../src/index.ts'
import * as browser from '../browser/index.js'
import { createRunner } from '../src/simulate.ts'

function scaled(a: number, b: number, revenue: number) {
  return a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), revenue)
}

for (const mode of ['defaults', 'v1.3']) test(mode + ' vs independent ledger on 2,000 random horizons', t => {
  let relative = 0, absolute = 0, days = 0, broken = 0, worstCase = -1
  let other = 0, continued = 0
  const types = new Set<string>()
  for (let p = 0; p < 2000; p++) {
    // Include all three exported v1.3 seeds and a fourth independent batch.
    const seed = mode === 'defaults' ? 7 : 11 + Math.floor(p / 500)
    const index = seed === 7 ? p : p % 500
    const {company, events, salesPath, H, opts} = randomCase(seed, index)
    for (const event of events) types.add(event.type)
    const fast = simulate(company, events, salesPath, H, opts)
    const slow = simulateReference(company, events, salesPath, H, opts)
    for (const key of ['broke', 'reacted', 'min_cash_day', 'min_room_day', 'short_days', 'recovered'] as const)
      assert.equal(fast[key], slow[key], key + ' at seed ' + seed + ', case ' + index)
    if (fast.broke !== null) broken++
    for (const key of ['min_cash', 'min_room', 'sales_total'] as const)
      other = Math.max(other, scaled(fast[key], slow[key], company.revenue_per_day))
    if (opts.keep_going) {
      continued++
      other = Math.max(other, scaled(fast.deepest!, slow.deepest!, company.revenue_per_day))
      const stopped = simulate(company, events, salesPath, H, {...opts, keep_going: false})
      assert.equal(stopped.broke, fast.broke)
      const end = stopped.broke === null ? H : stopped.broke + opts.grace_days
      for (const key of ['cash', 'drawn'] as const)
        assert.deepEqual(stopped[key].subarray(0, end), fast[key].subarray(0, end))
    }
    const stop = opts.keep_going || slow.broke === null ? H : slow.broke + opts.grace_days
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
  t.diagnostic(`${mode} fast vs reference: 2000 cases, ${days} daily balances, ${broken} failures, ` +
    `largest relative cash difference ${relative} (case ${worstCase}), absolute ${absolute}, other fields ${other}`)
  assert.equal(continued, mode === 'defaults' ? 0 : 1000)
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

// Cases copied, never recalculated, from the files that both programs agreed on
// before v1.4. The whole files (41 MB) stay out of the repository: the last test
// here reads them where they exist.
const pinned = (name: string) => JSON.parse(gunzipSync(readFileSync(new URL('./pinned/' + name, import.meta.url))).toString())
const batches: Record<string, {p: number; item: any}[]> = pinned('batches.json.gz')
const saved: Record<string, {p: number; item: any}[]> = pinned('stress.json.gz')

/** The only answers of the saved searches that §13.8 changes. Two sizes that were «none breaks it»
 *  because only the worst start of the bad size was tried, and one pair whose two starts leave the
 *  same room but for the last bit. Each entry says what was saved and what comes out now. */
const changed: Record<string, [path: (string | number)[], was: unknown, now: unknown][]> = {
  '22 0': [[['reverse', 'alone', 4, 'limit'], null, 0.6595867574214936]],
  '22 4': [[['reverse', 'alone', 16, 'limit'], null, 0.6038419270515442],
    [['reverse', 'pairs', 3, 'events', 1, 'day'], 30, 0],
    [['reverse', 'pairs', 3, 'min_room'], -5199.8294153389725, -5199.829415338972]]
}
/** A whole search as it was saved, with those answers and no other put as they are today. */
function today(seed: number, p: number, item: any) {
  const copy = structuredClone(item)
  for (const [path, was, now] of changed[seed + ' ' + p] ?? []) {
    let at = copy
    for (const key of path.slice(0, -1)) at = at[key]
    assert.equal(at[path.at(-1)!], was)
    at[path.at(-1)!] = now
  }
  return copy
}

/** What v1.4 adds to a result, taken off to compare it with an older one. */
function older(value: any) {
  const {limit, payroll_cut, ...result} = value.result
  assert.equal(limit.length, value.opts.H)
  assert.equal(payroll_cut, result.reacted === null ? null : value.company.can_cut.payroll)
  return {...value, result}
}

test('§12 seed 22 case 0 uses the expanded blow order throughout the triple search', () => {
  const {company, context, library, opts} = saved[22][0].item
  const sales = Array(12).fill(1)
  for (const search of [reverse, browser.reverse]) {
    const {triples, alone} = search(company, context, {...opts, library})
    const trio = triples.find(group => [1, 9, 13].every(i => group.indices.includes(i)))!
    assert.deepEqual(trio.indices, [13, 1, 9])
    assert.deepEqual(trio.events.map(e => e.day), [0, 0, 60])
    assert.equal(trio.broke, 89)
    assert.equal(trio.min_room_day, 89)
    assert.ok(Math.abs(trio.min_room + 10189.136120241848) < 1e-8)
    const tied = [13, 9, 1].map(i => ({...alone[i].event, day: i === 1 ? 60 : 0, blow_index: i}))
    for (const run of [simulate, simulateReference, browser.simulate, browser.simulateReference]) {
      const other = run(company, tied, sales, opts.H, opts)
      assert.ok(Math.abs(other.min_room + 9538.796734082698) < 1e-8)
      assert.ok(Math.abs(run(company, trio.events, sales, opts.H, opts).min_room - trio.min_room) < 1e-8)
    }
  }
})

test('§12 seed 22 case 1 keeps the cheaper plan that saves 196 of 200 paths', () => {
  const {company, context, library, protections, opts} = saved[22][1].item
  const cheaper = {levels: [1, 2, 0, 1, 0, 0], cost: 3666, survival: 196 / 200}
  for (const search of [protect, browser.protect]) {
    const result = search(company, context, protections, {...opts, library, target: .98})
    assert.deepEqual(result.best, cheaper)
    assert.deepEqual(result.frontier.filter(p => p.survival === .98), [cheaper])
  }
  // Replay the more expensive alternative with all other choices disabled.
  const levels = [2, 2, 0, 0, 2, 0]
  const subset = levels.flatMap((k, i) => k ? [{id: protections[i].id,
    levels: [protections[i].levels[k - 1]]}] : [])
  assert.deepEqual(browser.exact(company, context, subset, {...opts, library}).best,
    {levels: [1, 1, 1], cost: 4348, survival: cheaper.survival})
})

test('six exported batches replay 500 cases each with the requested stop policy, and the saved ones are the same', t => {
  for (const seed of [7, 8, 9, 11, 12, 13]) {
    const modern = seed >= 11
    const kept = new Map(batches[seed].map(({p, item}) => [p, item]))
    assert.equal(kept.size, 20)
    const horizons = new Set<number>(), receivable = new Set<number>(), payable = new Set<number>()
    const types = new Set<string>()
    let over = false, sameDay = false, repeated = false, delays = false, insured = false
    let continued = 0, resumed = 0, partialCuts = 0, stock = 0, advances = 0, balances = 0
    for (let p = 0; p < 500; p++) {
      const expected = crossCase(seed, p)
      const item = older(JSON.parse(JSON.stringify(expected)))
      if (kept.has(p)) assert.deepEqual(item, kept.get(p))
      assert.deepEqual(Object.keys(item).sort(), ['company', 'events', 'opts', 'result', 'sales_path'])
      const {company, events, opts} = expected
      const js = browser.simulate(company, events, expected.sales_path, opts.H, opts)
      assert.deepEqual({...js, cash: [...js.cash], drawn: [...js.drawn], limit: [...js.limit]}, expected.result)
      assert.deepEqual(Object.keys(item.opts).sort(), modern ? ['H', 'grace_days', 'keep_going'] : ['H', 'grace_days'])
      const fields = ['broke', 'cash', 'drawn', 'min_cash', 'min_cash_day', 'min_room', 'min_room_day',
        'reacted', 'sales_total']
      if (opts.keep_going) {
        continued++
        fields.push('short_days', 'deepest', 'recovered')
        const cash: number[] = item.result.cash
        const short = cash.filter(x => x < -1e-9).length
        const last = cash.findLastIndex(x => x < 0)
        assert.equal(item.result.short_days, short)
        assert.equal(item.result.deepest, Math.min(0, ...cash))
        assert.equal(item.result.recovered, last === opts.H - 1 ? null : short === 0 ? 0 : last + 1)
      }
      assert.deepEqual(Object.keys(item.result).sort(), fields.sort())
      assert.deepEqual(JSON.parse(JSON.stringify(daily(item.company, item))), item.result.cash)
      assert.equal(item.result.cash.length, item.opts.H)
      assert.equal(item.result.drawn.length, item.opts.H)
      const stop = opts.keep_going || item.result.broke === null ? opts.H : item.result.broke + opts.grace_days
      balances += stop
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
      if (modern) {
        assert.equal(typeof opts.keep_going, 'boolean')
        assert.ok(company.scheduled?.length && company.tax_month !== undefined && company.grow_costs !== undefined)
        assert.ok(company.can_cut.notice_days !== undefined && policy.credit_wait_days !== undefined)
        assert.ok(policy.cyber_interruption_cover !== undefined)
        assert.ok(company.customers.every(c => c.payroll_share !== undefined))
        assert.ok(company.suppliers.every(s => s.stock_days !== undefined))
        stock += company.suppliers.filter(s => s.stock_days! > 0).length
        advances += company.customers.filter(c => c.pays_in_days < 0).length
      }
      insured ||= policy.cyber_cover > 0 && policy.interruption_cover > 0 && policy.credit_cover > 0
      over ||= company.line.drawn > company.line.limit
      for (const a of events) {
        types.add(a.type)
        if (a.type === 'credit_cut') {
          if (!modern) assert.equal(a.size, 1)
          if (a.size > 0 && a.size < 1) partialCuts++
        }
        if (modern && a.type === 'customer_lost') {
          assert.ok(a.regain !== undefined && a.regain_days !== undefined)
          if (a.regain > 0 && a.day + a.regain_days < stop) resumed++
        }
        sameDay ||= events.filter(b => a.day === b.day).length >= 3
        if (a.type === 'supplier_fails')
          repeated ||= events.some(b => b !== a && b.type === a.type && b.target === a.target)
        if (a.type === 'customer_late')
          delays ||= events.some(b => b !== a && b.type === a.type && b.target === a.target && b.day === a.day)
      }
    }
    assert.ok(over && sameDay && repeated && delays && insured)
    assert.equal(continued, modern ? 250 : 0)
    if (modern) assert.ok(resumed && partialCuts && stock && advances)
    t.diagnostic(`seed ${seed}: ${balances} balances, ${continued} continued, ${partialCuts} partial cuts, ` +
      `${stock} stock terms and ${advances} advance terms`)
    assert.equal(types.size, 14)
    assert.ok(horizons.has(60) && horizons.has(400))
    assert.equal(Math.min(...receivable), modern ? -180 : 0)
    assert.equal(Math.min(...payable), 0)
    assert.equal(Math.max(...receivable), 150)
    assert.equal(Math.max(...payable), 150)
  }
})

for (const seeds of [[7], [21, 22]]) test('stress replay for seeds ' + seeds.join(', '), t => {
  const library = readJSON('./fixtures/blows.json')
  let paths = 0, events = 0, failures = 0, maxError = 0, closes = 0
  for (const seed of seeds) {
    for (const {p, item} of saved[seed]) {
      const expected = stressCase(seed, p, library)
      assert.deepEqual(JSON.parse(JSON.stringify(expected,
        (_, x) => x instanceof Float64Array ? Array.from(x) : x)), today(seed, p, item))
      const {break_days, blows, brokeByDay, examples} = item.stress
      assert.equal(break_days.length, 200)
      assert.equal(blows.length, 200)
      assert.equal(item.why.broken, break_days.filter((b: number | null) => b !== null).length)
      const {company, context, opts} = expected
      const list = buildBlows(company, context, expected.library)
      if (seed >= 21) {
        assert.deepEqual(Object.keys(item).sort(),
          ['company','context','library','opts','protect','protections','reverse','stress','why'])
        assert.equal(opts.paths, 200)
        assert.equal(opts.keep_going, true)
        assert.ok([2, 3].includes(company.suppliers.length))
        assert.ok(company.suppliers.every(s => s.stock_days! > 0))
        assert.ok(company.customers.some(c => c.pays_in_days < 0))
        assert.ok(company.customers.every(c => c.payroll_share! > 0))
        assert.ok(company.tax_month && company.scheduled?.length && company.grow_costs && company.can_cut.notice_days)
        assert.ok(company.insurance.credit_wait_days && company.insurance.cyber_interruption_cover)
        assert.ok(list.length >= 14 && list.length <= 18)
        assert.equal(item.reverse.alone.length, list.length)
        assert.ok(list.some(b => b.type === 'customer_lost' && b.regain && b.regain_days))
        const keys = ['systems_share', 'premises_share', 'key_person_share']
        const missing = keys.filter(k => !(k in context))
        assert.equal(missing.length, 1)
        const type = ['cyberattack', 'premises_stop', 'key_person'][keys.indexOf(missing[0])]
        assert.equal(list.find(b => b.type === type)!.share, expected.library.find(b => b.type === type)!.share)
        assert.equal(item.protections.length, 6)
        for (const group of item.protections) assert.equal(group.levels.length, 2)
        assert.equal(item.protect.frontier[0].survival, (200 - item.why.broken) / 200)
      }
      for (let path = 0; path < opts.paths; path++) {
        const trial = drawPath(list, path, seed, opts.H)
        assert.deepEqual(blows[path], trial.events)
        const reference = simulateReference(company, trial.events, trial.salesPath, opts.H, {...opts, context})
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

test('§11 exported frontiers settle independently without fee bounds or pruning', t => {
  let count = 0, paths = 0
  for (const seed of [21, 22]) {
    for (const {item} of saved[seed]) {
      const {opts, protections, protect: result} = item
      assert.deepEqual(result.best, result.frontier.at(-1))
      let previousCost = -1, previousSurvival = -1
      for (const plan of result.frontier) {
        const {company, context, library} = structuredClone({
          company: item.company, context: item.context, library: item.library
        })
        let annual = 0, once = 0
        assert.equal(plan.levels.length, protections.length)
        for (const [i, k] of plan.levels.entries()) {
          if (!k) continue
          const level = protections[i].levels[k-1]
          annual += level.cost
          once += level.one_off ?? 0
          const [{value}] = level.changes
          switch (protections[i].id) {
            case 'reserve': company.cash += value; break
            case 'line': company.line.limit += value; break
            case 'cover': company.insurance.credit_cover = value; break
            case 'backup': context.systems_share = value; break
            case 'screening': case 'legal': {
              const type = protections[i].id === 'legal' ? 'lawsuit' : 'customer_lost'
              library.find((b: {type: string}) => b.type === type).r *= value
              break
            }
            default: assert.fail('Unexpected protection')
          }
        }
        assert.equal(plan.cost, annual + once)
        assert.ok(plan.cost > previousCost && plan.survival > previousSurvival)
        previousCost = plan.cost
        previousSurvival = plan.survival
        const direct = browser.stress(company, context, {...opts, library,
          protection_yearly: annual, protection_one_off: once})
        assert.equal(plan.survival, direct.survival.at(-1))
        count++
        paths += direct.paths
      }
    }
  }
  t.diagnostic('browser replays: ' + count + ' frontier plans, ' + paths + ' paths')
})

test('§11 the export includes exact through 512 plans, counting omission as an option', () => {
  const {company} = randomCase(21, 0)
  const opts = {paths: 1, H: 1, seed: 21, library: []}
  const groups = Array.from({length: 9}, (_, i) => ({id: String(i), levels: [{cost: 1, changes: []}]}))
  const small = comparisonPlans(company, {}, groups, opts)
  assert.equal(small.exact!.evaluated, 512)
  assert.deepEqual(small.protect.frontier, small.exact!.frontier)
  const larger = [{id: 'x', levels: Array.from({length: 512}, () => ({cost: 1, changes: []}))}]
  assert.ok(!('exact' in comparisonPlans(company, {}, larger, opts)))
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

test('the whole saved files, where they exist', t => {
  const file = (name: string) => new URL('./cross/' + name, import.meta.url)
  if (!existsSync(file('ts_7.json'))) return t.skip('only the pinned cases travel with the repository')
  const library = readJSON('./fixtures/blows.json')
  for (const seed of [7, 8, 9, 11, 12, 13]) for (const [p, item] of readJSON('./cross/ts_' + seed + '.json').entries())
    assert.deepEqual(older(JSON.parse(JSON.stringify(crossCase(seed, p)))), item, seed + ' ' + p)
  for (const seed of [7, 8, 9, 21, 22]) for (const [p, item] of readJSON('./cross/ts_stress_' + seed + '.json').entries())
    assert.deepEqual(JSON.parse(JSON.stringify(stressCase(seed, p, library),
      (_, x) => x instanceof Float64Array ? Array.from(x) : x)), today(seed, p, item), seed + ' ' + p)
})
