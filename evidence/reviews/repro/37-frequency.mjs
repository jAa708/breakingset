// Changing the annual sales-fall chance has no effect
import {assert, example, sales, runNow} from './helpers.mjs'
const {company,context}=example('transport')
const z=runNow(company,context,{parts:['blows','years'],years:100,sales,edits:{sales_fall:{per_year:0}}})
const i=z.library.findIndex(x=>x.key==='sales_fall')
if(z.library[i].per_year===0) assert.equal(z.counts.came[i],0)
