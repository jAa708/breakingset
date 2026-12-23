// Two customers taking all sales leave phantom revenue in the story
import {assert, tiny, buyer, make, play} from './helpers.mjs'
const k=make(tiny({cash:1e6,customers:[buyer('A',.6,30),buyer('B',.4,30)]}))
const y=play(k,['customer_loss:A',0],['customer_loss:B',30])
assert.equal(y.story.filter(f=>f.kind==='blow')[1].amount,12175)
