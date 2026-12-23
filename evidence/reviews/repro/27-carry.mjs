// A new company inherits the last company’s risk edits
import {assert, useCsv} from './helpers.mjs'
const a=await useCsv('Name,Monthly\nSales,100000')
a.options={edits:{lawsuit:{per_year:0}}}
const b=await useCsv('Name,Monthly\nSales,200000')
assert.equal(b.options?.edits?.lawsuit,undefined)
