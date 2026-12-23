// The adviser adds a discount to a finance-only plan
import {assert, offers, accountsOf, facts, tiny, buyer, make, level} from './helpers.mjs'
const k=make(tiny({customers:[buyer('A',1,30)]}))
const id='faster_collection', l=level(k,id,2)
const entry=offers(k.company,k.context,accountsOf(k.company,k.context)).offers.find(o=>o.entry.id===id).entry
const p={items:[{...l,protection:id,level:2}],price:l.price,price_next:l.price_next}
const f=facts({company:k.company,context:k.context,plans:{plans:[{},p],protections:[entry]}},1)
assert.doesNotMatch(f.find(x=>x.id==='S6')?.value??'',/2%/)
