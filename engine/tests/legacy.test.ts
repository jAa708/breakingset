import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { crossCase } from '../cli.ts'
import { simulate } from '../src/simulate.ts'
import type { Company, Event, SimOptions } from '../src/types.ts'

// Captured before the upgrade. Only the old ignored credit-cut size is
// normalized in the input hash. The original output bytes are unmodified.
const fingerprints = [
  [7, '8a015a027592e72667a38db5f9ff8de4c4693f2432688c74d986156cfc60bf1e',
    '6f2804a0a624418ab8615042e1b2425dd04abb1f64dfba48bf6761f6a2f9b00f'],
  [8, '04677978f3a568d86f4783d4bc54ac51d13f91c1cef66d9a62e18c81422b0d9b',
    'c0602c6fd6f3a2b00c30bb2104cc92a839a8534119cf1c8eb751cc6036217c32'],
  [9, '6f9e29cb42d870bd2a274cb5385d94148c2da9f473dfb6420384295deb4dfa39',
    '67cde430302079f83930eb15a7cea58441756bdac6bbc7d8e80c1d90ea1c65f5']
] as const

type LegacyCase = {company: Company; events: Event[]; sales_path: number[]; opts: SimOptions & {H: number}}

test('1,500 pre-upgrade ledgers match bit for bit with implicit and explicit defaults', t => {
  let closes = 0, count = 0, cuts = 0
  for (const [seed, before, expected] of fingerprints) {
    const inputs = createHash('sha256'), outputs = createHash('sha256')
    // The inputs come out of their seed. The first fingerprint proves that they
    // are the ones of the saved files, and the second that so are the ledgers.
    const cases: LegacyCase[] = Array.from({length: 500}, (_, p) => JSON.parse(JSON.stringify(crossCase(seed, p))))
    for (const {company, events, sales_path: salesPath, opts: {H, ...opts}} of cases) {
      inputs.update(JSON.stringify({company, events, salesPath, H, opts}) + '\n')
      const s = simulate(company, events, salesPath, H, opts)
      outputs.update(new Float64Array([s.broke ?? -1, s.reacted ?? -1, s.min_cash, s.min_cash_day,
        s.min_room, s.min_room_day, s.sales_total]))
      outputs.update(s.cash).update(s.drawn)
      closes += s.broke === null ? H : s.broke + opts.grace_days!
      count++
      for (const buyer of company.customers) buyer.payroll_share = 0
      for (const supplier of company.suppliers) supplier.stock_days = 0
      company.can_cut.notice_days = 60
      company.insurance.credit_wait_days = 90
      company.insurance.cyber_interruption_cover = company.insurance.interruption_cover
      company.grow_costs = company.tax_month = 0
      company.scheduled = []
      const defaults = events.map(e => {
        if (e.type === 'customer_lost') return {...e, regain: 0, regain_days: 365}
        if (e.type !== 'credit_cut') return e
        cuts++
        assert.equal(e.size, 1)
        const {size, ...cut} = e
        return {...cut, type: 'credit_cut' as const}
      })
      assert.deepEqual(simulate(company, defaults, salesPath, H, {...opts, keep_going: false}), s)
    }
    assert.equal(inputs.digest('hex'), before, 'input drift at seed ' + seed)
    assert.equal(outputs.digest('hex'), expected, 'binary drift at seed ' + seed)
  }
  t.diagnostic(`${count} unchanged results, ${closes} observed cash balances, ${cuts} full credit cuts`)
})
