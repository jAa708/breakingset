// An early stop is reported as the full-year result
import {assert, averageYear, tiny, make, simulate} from './helpers.mjs'
const k=make(tiny({rent_month:35000})), y=averageYear(k)
if(y.yearly_result!=null) assert.equal(y.yearly_result,simulate(k).cash[364]-k.company.cash)
