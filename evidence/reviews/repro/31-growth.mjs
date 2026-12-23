// Restored monthly costs omit sales growth
import {assert, prepare, tiny, make} from './helpers.mjs'
const k=make(tiny({cash:0,scheduled:[{day:0,amount:2600}],grow_costs:.5,
 other_fixed_month:1000,can_cut:{payroll:0,other:1,lag_days:1}}))
const r=prepare(k.state,{keep:true}), f=new Float64Array(12).fill(1.5)
const {sim,back}=r.settle([],f,r.run([],f))
assert.equal(sim.cash[back]-sim.cash[back-1],300)
