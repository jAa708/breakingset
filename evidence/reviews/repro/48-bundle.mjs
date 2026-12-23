// A customer cap reduces the financed invoices but leaves the full fee
import {assert,tiny,buyer,make,offers,accountsOf} from './helpers.mjs'
import {Workshop} from '../../../core/src/plans.ts'
const k=make(tiny({customers:[buyer('A',1,30)]}))
const menu=c=>offers(c,k.context,accountsOf(c,k.context)).offers
const os=menu(k.company), w=new Workshop(k.state,os,{},k.paths,{})
const pick=(cap,fin)=>Uint8Array.from(os,o=>({customer_cap:cap,faster_collection:fin})[o.entry.id]??0)
const capped=w.build(pick(1,0)).company
const price=menu(capped).find(o=>o.entry.id==='faster_collection').levels[1].price
const charged=w.cost(pick(1,2))-w.cost(pick(1,0))
assert.equal(charged,price)
