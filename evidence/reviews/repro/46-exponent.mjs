// The evidence check accepts the leading digit of scientific notation
import {assert, readAs, num} from './helpers.mjs'
const r=await readAs('Cash 1e6',{cash:num(1,'Cash 1e6')})
assert.ok(r.draft.cash?.v!==1 || r.doubts.length>0,JSON.stringify(r.evidence.cash))
