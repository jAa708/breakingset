// Invented durations survive the figure guard
import {assert, advise, model} from './helpers.mjs'
const t='The company gets through {{S1}} simulated years. The company needs two more months of cash.'
const a=await advise('summary',[{id:'S1',value:'62 of 100',text:'survival'}],model(t))
assert.doesNotMatch(a.text,/two more months/)
