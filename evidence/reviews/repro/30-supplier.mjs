// A backup supplier lengthens a short outage
import {example, assert, tiny, make, row, level} from './helpers.mjs'
const s={...example('transport').company.suppliers[1],replace_days:1,buffer_days:0}
const id='supplier_fails:workshop'
const k=make(tiny({suppliers:[s]}),{},{edits:{[id]:{days_median:1,days_bad:1}}})
level(k,'second_supplier').apply(k.state)
assert.ok(row(k.state,id).duration.bad<=1,JSON.stringify(row(k.state,id).duration))
