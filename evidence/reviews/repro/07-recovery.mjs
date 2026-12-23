// A recovered year returns a stopped ledger
import {assert, averageYear, tiny, make} from './helpers.mjs'
const y=averageYear(make(tiny({cash:40,scheduled:[{day:29,amount:100000}]})))
assert.equal(y.cash[364]-y.drawn[364],40+y.yearly_result)
