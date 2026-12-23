// A remedy promises a year even when cash runs out immediately
import {assert, averageYear, tiny, make, simulate} from './helpers.mjs'
const c=tiny({rent_month:35000,scheduled:[{day:0,amount:100000}]})
const m=averageYear(make(c)).repair.remedies.find(x=>x.id==='owner_money')
if(m && /buys a year/i.test(m.text))
  assert.equal(simulate(make({...c,cash:c.cash+m.amount})).broke,null)
