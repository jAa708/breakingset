// The discount letter goes to a customer already paying immediately
import {assert, facts, tiny, buyer, make, level, advise, model} from './helpers.mjs'
const k=make(tiny({customers:[buyer('A',.7,0),buyer('B',.3,60)]}))
const l=level(k,'faster_collection')
const p={items:[{...l,protection:'faster_collection',level:1}],price:l.price,price_next:l.price_next}
const f=facts({company:k.company,context:k.context,plans:{plans:[{},p],protections:[]}},1)
const letter=await advise('customer_shorter_terms',f,model(''))
assert.doesNotMatch(letter.text,/Dear A,[\s\S]*2%/)
