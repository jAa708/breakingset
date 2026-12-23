// Reordering simultaneous stoppages flips survival
import {assert, bad, tiny, make, row, simulate} from './helpers.mjs'
const insurance={...tiny().insurance,interruption_cover:1,cyber_interruption_cover:0}
const k=make(tiny({cash:1e6,insurance,scheduled:[{day:200,amount:1180000}]}),{systems_share:1,premises_share:1})
const es=['cyberattack','premises_stop'].map(id=>bad(row(k,id),0))
assert.equal(simulate(k,es).broke,simulate(k,es.toReversed()).broke)
