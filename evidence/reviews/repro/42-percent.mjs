// Parentheses turn a purchase percentage into money
import {assert, readLabels, readNumber} from './helpers.mjs'
const [r]=readLabels([['Item','Monthly'],['Purchases','(25%)']],readNumber)
if(r && !r.doubt) assert.equal(r.unit,'percent')
