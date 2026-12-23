// The form builds a company the engine rejects
import {assert, sales, make, form} from './helpers.mjs'
const a=await form({currency:'USD',sales:60000,pays:-240,share:30})
if(a) assert.doesNotThrow(()=>make(a.company,a.context))
