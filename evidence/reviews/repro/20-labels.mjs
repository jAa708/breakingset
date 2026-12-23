// Loan principal is imported as a recurring payment
import {assert, useCsv} from './helpers.mjs'
const a=await useCsv('Name,Monthly\nSales,100000\nLoan balance,120000')
assert.ok(!a?.company.loans.some(l=>l.payment_month===120000),JSON.stringify(a?.company.loans))
