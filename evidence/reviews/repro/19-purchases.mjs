// The importer adds estimates on top of total purchases
import {assert, useCsv} from './helpers.mjs'
const a=await useCsv('Name,Monthly\nSales,100000\nPurchases,1000')
const rate=a?.company.suppliers.reduce((v,s)=>v+s.cost_rate,0)
if(a) assert.ok(Math.abs(rate-.01)<1e-9,String(rate))
