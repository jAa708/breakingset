// A negative credit limit creates borrowing capacity
import {assert, useCsv} from './helpers.mjs'
const a=await useCsv('Name,Monthly\nSales,100000\nCredit line,-30000')
assert.notEqual(a?.company.line.limit,30000)
