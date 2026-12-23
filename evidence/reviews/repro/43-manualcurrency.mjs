// The short form silently relabels a foreign amount
import {assert, sales, form} from './helpers.mjs'
const a=await form({currency:'USD',sales:'100000',cash:'EUR 5000'})
assert.ok(!a || a.company.currency!=='USD' || a.company.cash!==5000 || a.checks.some(x=>x.blocking))
