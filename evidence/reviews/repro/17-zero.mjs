// An explicit zero for sales is replaced with estimated sales
import {assert, sales, readAs, num, build} from './helpers.mjs'
const q='Sales USD 0 per month'
const r=await readAs(q+'. Cash 5000.',{cash:num(5000,'5000'),sales:num(0,q,'month'),currency:'USD'})
const b=build(r)
assert.ok(!(b.company.revenue_per_day>0) || b.checks.some(x=>x.blocking),String(b.company.revenue_per_day))
