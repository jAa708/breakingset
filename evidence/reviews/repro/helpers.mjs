import assert from 'node:assert/strict'
import {example, sales} from '../../../core/tests/helpers.ts'
import {open, oneSet, runNow, planYears, averageYear} from '../../../core/src/run.ts'
import {prepare} from '../../../core/src/model.ts'
import {bad} from '../../../core/src/draw.ts'
import {offers} from '../../../core/src/protections.ts'
import {accountsOf} from '../../../core/src/complete.ts'
import {facts} from '../../../core/src/facts.ts'
const tiny=(over={})=>({...example('transport').company, name:'Test', currency:'USD',revenue_per_day:1000,cash:10000,season:Array(12).fill(1), customers:[buyer('A',1)],suppliers:[], loans:[],line:{limit:0,drawn:0,rate_year:0},rent_month:0,payroll_month:0,other_variable_rate:0,other_fixed_month:0,owner_month:0,tax_month:0,can_cut:{payroll:0,other:0,lag_days:1},...over})
const buyer=(id,share,days=0)=>({id,name:id,share,pays_in_days:days,crowd:false})
const ctx={equipment_year:0,taxes_owed:0}
const make=(c,x={},o={})=>open(c,{...ctx,...x},o)
const row=(k,key)=>k.rows.find(r=>r.key===key)
const level=(k,id,i=1)=>offers(k.company,k.context,accountsOf(k.company,k.context)).offers.find(o=>o.entry.id===id).levels[i-1]
const simulate=(k,events=[],keep=true)=>prepare(k.state,{keep}).run(events,k.state.flat)
const extra=(type,size=1,target=null,share=0)=>({id:'ai_'+type,name:type,sentence:type,type,target,per_year:0.5,size:{median:size,bad:size,max:size},duration:{median:20,bad:20},share})
const play=(k,...items)=>oneSet(k.given.company,k.given.context,k.options,items.map(([key,day])=>({blow:row(k,key).index,day})))


import {read} from '../../../ai/src/read.ts'
import {wordsSource,tableSource} from '../../../ai/src/tables.ts'
import {buildCompany,forBuild} from '../../../ai/src/build-company.ts'
import sectors from '../../../data/sectors.json' with {type:'json'}
import {readAnswer} from '../../../ai/src/interviewer.ts'
import {advise} from '../../../ai/src/adviser.ts'
const model=answer=>({where:'this-computer',id:'stub',ask:async()=>typeof answer==='string'?answer:JSON.stringify(answer)})
const readAs=(s,raw)=>read([typeof s==='string'?wordsSource(s):s],model(raw))
const num=(v,quote,unit='money')=>({v,quote,unit})
const build=r=>buildCompany(r.draft,{sectors,read:forBuild(r)})


import {readCsv,readLabels,readPasted,readHistory} from '../../../web/src/files.js'
import {readNumber} from '../../../web/src/numbers.js'
import {linkOf,companyFromLink} from '../../../web/src/link.js'
globalThis.location={href:'https://example.invalid/'}
globalThis.matchMedia=()=>({matches:true})
globalThis.innerWidth=1440


// Minimal DOM and worker boundary for the actual form and file handlers. No browser or network.
const nodes={}, jobs=[]
class Element {
  children=[]; handlers={}; style={}; classList={add(){},remove(){}}
  setAttribute(k,v){this[k]=v;if(k==='id')nodes[v]=this}
  addEventListener(k,f){this.handlers[k]=f}
  append(...v){this.children.push(...v)}
  replaceChildren(...v){this.children=v}
  querySelectorAll(){return []}
  scrollIntoView(){}
}
nodes.p1=new Element()
nodes.sheet=new Element()
globalThis.document={getElementById:id=>nodes[id],createElement:()=>new Element()}
globalThis.Worker=class {
  postMessage(m){
    jobs.push(structuredClone(m))
    const result=m.op==='build'? buildCompany(m.draft,{...m.options,sectors}):
      m.op==='sectors'?{sectors:[],countries:[]}:m.op==='read'?{failed:true}:null
    queueMicrotask(()=>this.onmessage({data:{id:m.id,result}}))
  }
}
const app={step:1,choose:async()=>{}}
const {open:panel}=await import('../../../web/src/own.js')
const {door}=await import('../../../web/src/ai-port.js')
async function upload(file){
  await panel(app,'file')
  await nodes.file.handlers.change({target:{files:[file]}})
}
async function useCsv(s){
  await upload(new File([s],'test.csv'))
  nodes.fileCurrency.value='USD'
  await nodes.useFile.handlers.click()
  return app.own
}
async function form(data){
  await panel(app,'form')
  for(const [k,v] of Object.entries(data)){
    const el=nodes['f_'+k]
    ;(el.handlers.input??el.handlers.change)({target:{value:String(v)}})
  }
  await nodes.buildForm.handlers.click()
  return app.own
}

// Only stand in for the evidence paragraph. The build normally generates figures.js.
import {registerHooks} from 'node:module'
async function reportText(company){
 const hook=registerHooks({resolve(spec,ctx,next){
   return spec==='./proof.js'?{shortCircuit:true,url:'data:text/javascript,export const RANKS=""'}:next(spec,ctx)
 }})
 const {print}=await import('../../../web/src/report.js')
 hook.deregister()
 nodes.report=new Element()
 document.querySelector=()=>({sheet:{cssRules:[1]}})
 document.createElementNS=()=>new Element()
 globalThis.requestAnimationFrame=f=>f()
 globalThis.window={print(){}}
 const result=runNow(company,ctx,{years:100,parts:['average','years','blows']})
 result.plans={plans:[{items:[]}],slider:[0],text:'No plan'}
 await print({result,company,context:ctx,run:{company},scope:{top:500000}})
 const words=n=>typeof n==='string'?n:[n?.textContent,...(n?.children??[]).map(words)].join(' ')
 return words(nodes.report)
}

export {app, panel, assert, example, sales, oneSet, runNow, planYears, averageYear, prepare, bad, offers, accountsOf, facts, tiny, buyer, ctx, make, row, level, simulate, extra, play, read, tableSource, readAnswer, advise, model, readAs, num, build, readCsv, readLabels, readPasted, readHistory, readNumber, linkOf, companyFromLink, nodes, jobs, door, upload, useCsv, form, reportText}
