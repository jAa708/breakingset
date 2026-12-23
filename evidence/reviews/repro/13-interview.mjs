// Negative interview answers become positive
import {assert, readAnswer} from './helpers.mjs'
for(const s of ['-500','−500','(500)']){
 const r=readAnswer(s,'money')
 assert.ok(!r.ok || r.answer.v===-500,JSON.stringify(r))
}
