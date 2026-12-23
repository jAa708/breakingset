// A link passes validation and restores an unusable company
import {assert, tiny, buyer, make, linkOf, companyFromLink} from './helpers.mjs'
for(const diff of [{currency:''},{scheduled:[{day:0,amount:-1}]},{season:Array(12).fill(0)},{customers:[buyer('A',.5),buyer('A',.5)]}]){
 let a
 try{a=await companyFromLink(new URL(await linkOf({company:tiny(diff),context:{}})).hash)}
 catch(e){if(e.constructor.name==='LinkProblem') continue; throw e}
 if(a) assert.doesNotThrow(()=>make(a.company,a.context))
}
