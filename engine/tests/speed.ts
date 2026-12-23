import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { buildBlows, stress } from '../src/index.ts'
import { fillSales } from '../src/blows.ts'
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

const modern = structuredClone(company)
modern.customers[0].pays_in_days = -30
for (const buyer of modern.customers) buyer.payroll_share = .12
modern.suppliers.forEach((s, i) => { s.stock_days = 10 + i * 30 })
modern.grow_costs = .4
modern.tax_month = 1560
modern.can_cut.notice_days = 30
Object.assign(modern.insurance, {credit_cover: .8, credit_wait_days: 25, cyber_cover: .5,
  cyber_interruption_cover: .25, interruption_cover: .8})
modern.scheduled = [{day: 0, amount: 680}, {day: 150, amount: 12000}]
const active = {...structuredClone(options), keep_going: true,
  salesPath: (p: number, out: Float64Array) => fillSales(out, options.seed, p)}
Object.assign(active.library.find(x => x.type === 'customer_lost')!, {regain: .4, regain_days: 30})
active.library.find(x => x.type === 'credit_cut')!.size = {median: .3, bad: .8, max: 1}

const timings = [[], []] as number[][]
for (let i = 0; i < 3; i++) {
  for (const mode of [0, 1]) {
    const start = performance.now()
    const result = stress(mode ? modern : company, context, mode ? active : options)
    timings[mode].push(performance.now() - start)
    assert.equal(result.survival[364], 1)
    assert.equal(result.examples.length, 60)
    assert.ok(result.bands[50][364] > 0)
    assert.equal(result.examples[0].short_days, mode ? 0 : undefined)
  }
}
for (const [mode, times] of timings.entries()) {
  console.log(mode ? 'v1.3 active' : 'defaults', 'runs (ms):', times.map(t => t.toFixed(1)).join(', '))
  const median = times.sort((a,b) => a-b)[1]
  console.log('median (ms):', median.toFixed(1), 'target < 1500')
  assert.ok(median < 1500)
}
