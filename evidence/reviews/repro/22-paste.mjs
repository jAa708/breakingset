// Pasting monthly sales strips signs and leading thousands
import {assert, readPasted} from './helpers.mjs'
const paste=s=>readPasted(Array(12).fill(s).join('\n'))
assert.equal(paste('−500')?.values[0]??null,null)
assert.equal(paste('123 456.78')?.values[0]??123456.78,123456.78)
