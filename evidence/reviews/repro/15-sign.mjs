// The source check endorses positive cash from a negative quote
import {assert, readAs, num} from './helpers.mjs'
const s='Cash $-500', r=await readAs(s,{cash:num(500,s)})
assert.ok(r.draft.cash?.v!==500 || r.doubts.length>0,JSON.stringify(r.draft.cash))
