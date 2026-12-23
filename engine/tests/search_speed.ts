import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { buildBlows, reverse, protect } from '../src/index.ts'
import { createRunner } from '../src/simulate.ts'
import { createSampler } from '../src/blows.ts'
import type { Company, BlowSpec, Protection } from '../src/index.ts'

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'))
const factory: Company = fixture('factory'), bakery: Company = fixture('bakery')
const library: BlowSpec[] = fixture('blows')
const context = {channels: [{id: 'web', name: 'Web', share: .4}]}
factory.customers = [0, 1, 2].map(i => ({
  ...factory.customers[i % 2], share: 1, id: 'C' + i, crowd: false
}))
assert.equal(buildBlows(factory, context, library).length, 20)

// One fictional mitigation per risk. Each offers three mutually exclusive levels.
const groups: Protection[] = library.map(({type}, i) => ({
  id: type,
  levels: [1, 2, 3].map(k => {
    const keys = type === 'credit_cut' ? ['r'] :
      ['channel_closed', 'supplier_fails'].includes(type) ? ['duration.median', 'duration.bad'] :
      ['key_person', 'cyberattack', 'premises_stop'].includes(type) ? ['share'] :
      ['size.median', 'size.bad', 'size.max']
    return {cost: (50 + 10 * (i % 5)) * k, changes: keys.map(key => ({
      path: 'blows.' + type + '.' + key, op: 'multiply' as const, value: 1 - k / 4
    }))}
  })
}))
assert.equal(groups.length, 14)

// Settle each published plan afresh without shared paths, fee ranges or pruning.
function replay(result: ReturnType<typeof protect>) {
  for (const plan of result.frontier) {
    const rows = structuredClone(library)
    let cost = 0
    for (const [i, k] of plan.levels.entries()) {
      if (!k) continue
      const level = groups[i].levels[k - 1]
      cost += level.cost
      for (const change of level.changes!) {
        const [, , key, field] = change.path.split('.')
        const row = rows[i]
        if (key === 'r') row.r *= change.value
        else if (key === 'share') row.share! *= change.value
        else if (key === 'size') row.size[field as keyof typeof row.size] *= change.value
        else row.duration[field as keyof typeof row.duration] *= change.value
      }
    }
    const draw = createSampler(buildBlows(bakery, context, rows), 365, 1)
    const run = createRunner(bakery, 365, {protection_yearly: cost})
    let wins = 0
    for (let p = 0; p < 2000; p++) {
      const {events, salesPath} = draw(p)
      if (run(events, salesPath).broke === null) wins++
    }
    assert.equal(cost, plan.cost)
    assert.equal(wins / 2000, plan.survival)
  }
}

console.log(process.version, cpus()[0].model)
for (const task of ['reverse', 'reverse-all', 'protect']) {
  if (process.argv[2] && !task.startsWith(process.argv[2])) continue
  const times: number[] = []
  const limit = task === 'protect' ? 8000 : 2000
  // The larger reserve forces all 220 triples to be searched.
  factory.cash = task === 'reverse' ? 90_000 : 190_000
  let first: ReturnType<typeof protect> | undefined
  for (let i = 0; i < 3; i++) {
    const start = performance.now()
    if (task !== 'protect') {
      const r = reverse(factory, context, {library})
      times.push(performance.now() - start)
      assert.equal(r.alone.filter(x => x.broke === null).length, 20)
      assert.equal(r.pairs.length > 0, task === 'reverse')
      assert.ok(r.triples.length > 0)
      if (!i) console.log('cash', factory.cash, 'lethal pairs', r.pairs.length, 'lethal triples', r.triples.length)
    } else {
      const r = protect(bakery, context, groups, {library, paths: 2000, seed: 1})
      times.push(performance.now() - start)
      if (!first) {
        first = r
        console.log(r.evaluated, 'plans', r.frontier.map(p => [p.cost, p.survival]))
      } else assert.deepEqual(r, first)
      assert.ok(r.frontier.length > 1)
    }
    console.log(task, 'ms', times[i].toFixed(1))
  }
  const median = times.sort((a,b) => a-b)[1]
  console.log(task, 'median (ms)', median.toFixed(1), 'target <', limit)
  if (first) {
    replay(first)
    console.log('replayed', first.frontier.length * 2000, 'paths')
  }
  assert.ok(median < limit)
}
