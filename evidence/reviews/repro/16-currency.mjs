// Mixed currencies are silently added at parity
import {assert, sales, readAs, num, build} from './helpers.mjs'
const q='Sales USD 50000 per month'
const r=await readAs(q+'. Cash 5000 EUR.',{cash:num(5000,'5000'),sales:num(50000,q,'month'),currency:'USD'})
const b=build(r)
assert.ok(b.company.cash!==5000 || b.company.currency!=='USD' || r.doubts.length || b.checks.some(x=>x.blocking))
