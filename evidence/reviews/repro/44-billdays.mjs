// A company with no bills gets an invalid cash runway
import {assert, tiny, reportText} from './helpers.mjs'
const text=await reportText(tiny({cash:0}))
assert.doesNotMatch(text,/NaN days|∞ days/)
