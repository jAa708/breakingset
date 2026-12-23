// A two-year gap becomes consecutive months
import {assert, readHistory, readNumber} from './helpers.mjs'
const rows=Array.from({length:12},(_,i)=>[(i<11?'2024':'2026')+'-'+String(i+1).padStart(2,'0'),'1000'])
const h=readHistory([['Date','Sales'],...rows],readNumber)
assert.notEqual(h?.values.length,12)
