// A future sales fall can trigger a cash failure on day zero
import {assert, tiny, make, simulate, play} from './helpers.mjs'
const k=make(tiny({cash:0,payroll_month:25000,can_cut:{payroll:.5,other:0,lag_days:1},scheduled:[{day:0,amount:1001}]}))
assert.equal(simulate(k).broke,null)
const y=play(k,['sales_fall',100])
assert.ok(y.ran_out===-1 || y.ran_out>=100,y.text)
