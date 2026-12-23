// The AI referee and the ledger disagree on survival
import {assert, bad, tiny, ctx, make, row, simulate} from './helpers.mjs'
import {portFromCore} from '../../../core/src/port.ts'
const c=tiny({cash:20000,rent_month:10000}),o={regain:{part:1,days:30}}
const k=make(c,{},o), e=bad(row(k,'customer_loss:A'),0)
const port=portFromCore(c,ctx,undefined,o)
assert.equal(port.simulate(c,[e],ctx).broke,simulate(k,[e]).broke)
