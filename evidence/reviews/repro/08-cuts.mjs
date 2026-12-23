// The graph forgets a second credit cut
import {assert, tiny, make, extra, play} from './helpers.mjs'
const k=make(tiny({line:{limit:10000,drawn:0,rate_year:0},cash:10}),{},
 {extra_blows:[extra('credit_cut',.5)],edits:{credit_cut:{size_bad:.5}}})
assert.equal(play(k,['credit_cut',0],['ai_credit_cut',29]).money[29],32510)
