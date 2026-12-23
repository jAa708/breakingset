// The last invoice date is a day late
import {assert, tiny, buyer, make, play} from './helpers.mjs'
const k=make(tiny({customers:[buyer('A',1,30)]}))
const y=play(k,['customer_loss:A',30])
assert.equal(y.story.find(f=>f.kind==='invoices-late')?.day,59)
