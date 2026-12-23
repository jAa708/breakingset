// The report understates customer concentration
import {assert, sales, tiny, buyer, ctx, linkOf, companyFromLink, reportText} from './helpers.mjs'
const company=tiny({customers:[buyer('A',.2),buyer('B',.2)]})
let a
try{a=await companyFromLink(new URL(await linkOf({company,context:ctx})).hash)}
catch(e){if(e.constructor.name!=='LinkProblem') throw e}
if(a) assert.match(await reportText(a.company),/A\s+50% of sales/)
