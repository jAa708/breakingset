import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { buildBlows, stress } from '../src/index.ts'
import type { Company, BlowSpec } from '../src/index.ts'

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'))
const company: Company = fixture('factory')
const library: BlowSpec[] = fixture('blows')
// Prevent early exits so every timed run actually settles 3,650,000 days.
company.cash = 5_000_000
company.customers = Array.from({length: 6}, (_, i) => ({
  ...company.customers[1], share: 1/6, id: 'customer' + i, pays_in_days: i * 10
}))
company.suppliers = Array.from({length: 4}, (_, i) => ({
  ...company.suppliers[i % 2], cost_rate: 0.1, id: 'supplier' + i
}))
const context = {channels: [{id: 'shop', share: 0.25}]}
const options = {library, paths: 10000, H: 365, seed: 1}
console.log(process.version, cpus()[0].model, 'one synchronous stress call per run,',
  buildBlows(company, context, library).length, 'exposures, 10000 × 365, 6 customers, 4 suppliers')
const times: number[] = []
for (let i = 0; i < 3; i++) {
  const start = performance.now()
  const result = stress(company, context, options)
  times.push(performance.now() - start)
  assert.equal(result.survival[364], 1)
  assert.equal(result.examples.length, 60)
  assert.ok(result.bands[50][364] > 0)
}
console.log('runs (ms):', times.map(t => t.toFixed(1)).join(', '))
const median = times.sort((a,b) => a-b)[1]
console.log('median (ms):', median.toFixed(1), 'target < 1500')
assert.ok(median < 1500)
