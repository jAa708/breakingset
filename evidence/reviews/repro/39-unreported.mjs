// A loss-making company’s recovery disappears
import {assert, averageYear, tiny, make, simulate} from './helpers.mjs'
const k=make(tiny({cash:0,owner_month:50000})), y=averageYear(k)
assert.equal(y.hole?.recovers,simulate(k).recovered,y.text)
