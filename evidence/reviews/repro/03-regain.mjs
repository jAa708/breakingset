// The second event of a blow loses customer replacement
import {extra, assert, bad, tiny, make, row, simulate} from './helpers.mjs'
const pair={...extra('staff_cost',0),also:{...extra('customer_lost',0,'A'),later:0}}
const k=make(tiny(),{},{regain:{part:1,days:30},extra_blows:[pair]})
const end=id=>simulate(k,[bad(row(k,id),0)]).cash[364]
assert.equal(end('ai_staff_cost'),end('customer_loss:A'))
