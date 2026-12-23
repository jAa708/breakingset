// The interviewer accepts a fragment as the entire amount
import {assert, readAnswer, readNumber} from './helpers.mjs'
for(const s of ['1,5 millones','1e6']){
 const r=readAnswer(s,'money')
 if(r.ok) assert.equal(r.answer.v,readNumber(s))
}
const hi=readAnswer('१२ लाख','money')
if(hi.ok) assert.equal(hi.answer.v,1200000)
