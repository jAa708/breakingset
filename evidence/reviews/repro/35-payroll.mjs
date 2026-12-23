// A valid 100% allocation fails validation
import {buyer, assert, tiny, make} from './helpers.mjs'
const customers=[.33,.56,.11].map((v,i)=>({...buyer(String(i),v),payroll_share:v}))
assert.doesNotThrow(()=>make(tiny({customers})))
