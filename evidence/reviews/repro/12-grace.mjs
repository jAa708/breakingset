// A short cash deficit is described as uninterrupted liquidity
import {assert, tiny, make, play} from './helpers.mjs'
const k=make(tiny({cash:0,scheduled:[{day:0,amount:2500}]}))
const y=play(k,['staff_cost_jump',30])
assert.equal(y.hole.missing[0],1500,y.hole.text)
