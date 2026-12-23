// Accepting a platform closure changes which sales are lost
import {assert,tiny,ctx,make,bad,simulate} from './helpers.mjs'
import {portFromCore} from '../../../core/src/port.ts'
import {toEvents,toExtraBlows} from '../../../ai/src/adversary.ts'
const c=tiny({rent_month:18000,cash:10000})
const x={...ctx,channels:[{id:'a',name:'A',share:.1},{id:'b',name:'B',share:.8}]}
const port=portFromCore(c,x), p={id:'Test',fact:{text:'B closes'},later:0,lang:'en',
 events:[{like:'platform_closed',type:'channel_closed',target:'b',target_name:'B',size:0,duration:180}]}
const judged=toEvents(p,0,c,x,port.library)
const extra_blows=toExtraBlows(p,port.library)
const k=make(c,x,{extra_blows}), accepted=bad(k.rows.at(-1),0)
assert.equal(simulate(k,[accepted]).broke,port.simulate(c,judged,x).broke)
