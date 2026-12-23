// The insurance story drops invoices frozen by a platform
import {assert,tiny,buyer,make,play} from './helpers.mjs'
const c=tiny({customers:[buyer('A',1,30)],cash:100000,
 insurance:{...tiny().insurance,credit_cover:1,credit_wait_days:20}})
const k=make(c,{channels:[{id:'web',name:'Shop',share:.4,paid_by:'A'}]})
const y=play(k,['platform_closed:web',0],['customer_fails:A',10])
const f=y.story.find(f=>f.kind==='insurance')
assert.equal(Math.round(f.amount),f.cash-c.cash)
