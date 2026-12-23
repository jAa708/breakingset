// A missed two-blow failure becomes a claim that more than three are needed
import {buyer, ctx, assert, runNow, facts, tiny, make, play} from './helpers.mjs'
const c=tiny({cash:0,season:[0,1,0,...Array(9).fill(1)],scheduled:[{day:59,amount:17000}],customers:[{...buyer('A',1),crowd:true}]})
const x={...ctx,systems_share:.4,premises_share:.4}
const edits=Object.fromEntries(make(c,x).rows.map(b=>[b.key,['cyberattack','premises_stop'].includes(b.key)?{size_bad:0,days_bad:30}:{off:true}]))
const k=make(c,x,{edits}), z=runNow(c,x,{years:50,parts:['blows'],edits})
const y=play(k,['cyberattack',30],['premises_stop',30])
assert.ok(y.ran_out<0 || z.blows.needed<=2 || facts(z).find(f=>f.id==='NEEDED')?.value!=='more than three',y.text)
