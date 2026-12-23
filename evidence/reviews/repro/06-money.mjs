// A looming bill creates spendable money on the chart
import {assert, averageYear, tiny, make} from './helpers.mjs'
const y=averageYear(make(tiny({cash:40,scheduled:[{day:29,amount:100000}]})))
assert.ok(y.money[28]<=y.cash[28],JSON.stringify([y.money[28],y.cash[28]]))
