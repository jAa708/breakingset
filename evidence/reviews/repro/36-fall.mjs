// The editor can report twice the entire revenue as lost
import {assert, tiny, make, play} from './helpers.mjs'
let k
try{k=make(tiny({cash:1e6}),{},{edits:{sales_fall:{size_bad:2}}})}
catch(e){if(!(e instanceof RangeError)) throw e}
if(k){
 const f=play(k,['sales_fall',0]).story.find(x=>x.kind==='blow')
 assert.ok(f.amount<=30437.5,f.text)
}
