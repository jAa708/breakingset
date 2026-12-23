// The random years contain a pair the search calls impossible
import {ctx, assert, example, runNow} from './helpers.mjs'
const c=example('transport').company
const edits={'input_price:fuel':{per_year:.9},currency_move:{per_year:.9}}
const z=runNow(c,{...ctx,imports_share:1},{years:50,parts:['blows'],edits})
const ix=id=>z.library.findIndex(b=>b.key===id)
const a=ix('input_price:fuel'), b=ix('currency_move')
if(z.blows.pairs.find(p=>p.a===a && p.b===b)?.state==='impossible')
 assert.equal(z.counts.pair_came[a*z.library.length+b],0)
