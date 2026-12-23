// A protection that loses 322 successful years is described as unchanged
import {assert, example, sales, runNow, planYears, level} from './helpers.mjs'
const {company,context}=example('bookshop'), o={sales,years:10000}
const z=runNow(company,context,o), id='credit_insurance'
const v=z.plans.protections.find(p=>p.id===id)
const got=planYears(company,context,o,[{protection:id,level:1}]).got_through
if(/changes nothing/i.test(v.reason)) assert.equal(got,z.years.got_through)
