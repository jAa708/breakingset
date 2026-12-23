// A reserve keeps paying owners after drawings stop
import {assert, tiny, make, level, simulate} from './helpers.mjs'
const k=make(tiny({cash:0,owner_month:10000,scheduled:[{day:100,amount:1e6}]}))
level(k,'cash_reserve').apply(k.state)
const s=simulate(k)
assert.equal(s.cash[149]-s.cash[148],1000)
