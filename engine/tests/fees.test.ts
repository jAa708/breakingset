import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomCase } from '../cli.ts'
import { feeRange } from '../src/fees.ts'
import { createRunner, simulate } from '../src/simulate.ts'
import { u } from '../src/rng.ts'

test('a certified price range agrees with independent settlements at both ends and inside', t => {
  let passed = 0, failed = 0, fallback = 0
  for (let p = 0; p < 1000; p++) {
    const {company, events, salesPath, H, opts} = randomCase(19, p)
    const high = 8 * company.revenue_per_day * u(19, p, 29, 0)
    const options = {...opts, protection_yearly: high / 2, protection_one_off: p % 500}
    const trace = {flow:new Float64Array(H), rates:new Float64Array(H), staff:new Float64Array(H),
      freeze:Infinity, valid:true}
    const result = createRunner(company, H, options, false, trace)(events, salesPath)
    const survives = result.broke === null
    const stop = result.broke === null ? H : result.broke + opts.grace_days
    if (!feeRange(company, H, options, trace)(0, high, stop, survives)) {
      fallback++
      continue
    }
    if (survives) passed++
    else failed++
    for (let i = 0; i <= 6; i++) {
      const actual = simulate(company, events, salesPath, H,
        {...options, protection_yearly: i === 6 ? high : high * i / 6})
      assert.equal(actual.broke === null, survives, 'case ' + p + ', price index ' + i)
    }
  }
  t.diagnostic(`fee ranges: ${passed} survived, ${failed} failed, ${fallback} need exact prices, ${7*(passed+failed)} replays`)
  assert.ok(passed && failed && fallback)
})
