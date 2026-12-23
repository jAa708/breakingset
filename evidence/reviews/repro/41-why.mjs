// The explanation blames weak sales even when every month beats normal
import {assert, sales, runNow, tiny, ctx} from './helpers.mjs'
const z=runNow(tiny({rent_month:80000}),ctx,{years:50,parts:['why','years'],trend:.5})
assert.ok(z.years.examples.every(y=>y.sales.every(v=>v>1)))
assert.doesNotMatch(z.why.text,/weak sales were enough/i)
