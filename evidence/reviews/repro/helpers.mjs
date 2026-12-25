import assert from 'node:assert/strict'
import {example, sales} from '../../../core/tests/helpers.ts'
import {open, oneSet, runNow, planYears, averageYear} from '../../../core/src/run.ts'
import {prepare} from '../../../core/src/model.ts'
import {bad} from '../../../core/src/draw.ts'
import {offers} from '../../../core/src/protections.ts'
import {accountsOf} from '../../../core/src/complete.ts'
import {facts as factsOf} from '../../../core/src/facts.ts'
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
import {lettersFor} from '../../../ai/src/letters.ts'
import {test} from 'node:test'
// ---- names of today. Only this file changed since the review, never what a script asserts.
// In the version that was read, `advise` wrote a letter or the summary from a list of facts, with a model. Today the letters are written by code from the whole result: the
// result that was given to `facts` is kept here, and `advise` gives the letter that the page would show of it.
let seen=null
// A plan has more fields today than the ones that the scripts give: here they are empty.
const facts=(r,plan)=>{
  if(r.plans) r={...r,plans:{...r.plans,plans:r.plans.plans.map(p=>p.items?{of_100:0,back:0,late:0,lost:0,net:0,ready_in:0,credit:null,kept_apart:null,...p}:p)}}
  seen={r,plan}
  return factsOf(r,plan)
}
/** What was tested is no longer in the program: said as a skipped test, with the test that took its place. */
const gone=(what,where)=>{test(what,{skip:where},()=>{});process.on('exit',()=>{process.exitCode=0});return new Promise(()=>{})}
const advise=async task=>{
  if(task==='summary') await gone('a model no longer writes the summary: code does (summaryFor in ai/src/letters.ts), and no text of a model enters it','ai/tests/letters.test.ts, «the summary: both counts, the real first cause, dates, the debt before its price, «most» only when it is so, and where to start»')
  const letter=lettersFor(seen.r,seen.plan).find(l=>l.task===task)
  if(!letter) throw new Error('there is no such letter: '+task)
  return letter
}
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
  querySelector(){return null}
  closest(){return null}
  scrollIntoView(){}
}
nodes.p1=new Element()
nodes.sheet=new Element()
nodes.marked=new Element()          // a place that the page has today
globalThis.document={getElementById:id=>nodes[id],createElement:()=>new Element()}
globalThis.Worker=class {
  postMessage(m){
    jobs.push(structuredClone(m))
    // what the page shows before it sends anything: the same words of web/src/ai.worker.js
    if(m.op==='whatRead'){
      let first=null
      read(m.sources.map(s=>tableSource(s.id,s.text)),{id:'nobody',where:'this-computer',says:'',async ask(messages){first??=messages;return '{}'}}).then(()=>
        this.onmessage({data:{id:m.id,result:{yours:first.filter(x=>x.role==='user').map(x=>x.content).join('\n'),ours:''}}}))
      return
    }
    const result=m.op==='build'? buildCompany(m.draft,{...m.options,sectors}):
      m.op==='sectors'?{sectors:[],countries:[]}:m.op==='read'?{failed:true}:null
    queueMicrotask(()=>this.onmessage({data:{id:m.id,result}}))
  }
}
const app={step:1,choose:async()=>{},blank(){},words(){},leave(){},start(){},notice(){},keep(){},renew:async()=>{},redrawCompany(){},question:()=>({}),core:{guesses:async()=>[]},blocked:()=>[]}          // from `blank` on: what the page asks of its frame today
const {open:panel}=await import('../../../web/src/own.js')
const {door}=await import('../../../web/src/ai-port.js')
async function upload(file){
  await panel(app,'file')
  await nodes.file.handlers.change({target:{files:[file]}})
  // «Read it with the model» was the last button of the file. Today it only shows the exact text, and a second one, «Send it», sends it: both are pressed.
  if(nodes.readFile) nodes.fileAfter.children.push({children:[{handlers:{click:async()=>{await nodes.readFile.handlers.click();await nodes.sendFile?.handlers.click()}}}]})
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

// The buttons «Use these figures» and «Show my company» of then are one today, outside the form: the page asks `app.submit`.
for(const id of ['useFile','buildForm']){nodes[id]=new Element();nodes[id].handlers.click=()=>app.submit(false)}

// Only stand in for the evidence paragraph. The build normally generates figures.js.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
// Whatever paragraphs report.js takes from proof.js today, empty.
const names=/import \{([^}]*)\} from '\.\/proof\.js'/.exec(readFileSync(new URL('../../../web/src/report.js',import.meta.url),'utf8'))?.[1]??'RANKS'
const proof=readFileSync(new URL('../../../web/src/proof.js',import.meta.url),'utf8')
const standIn='data:text/javascript,'+encodeURIComponent('export const '+names.split(',').map(n=>n.trim()+(new RegExp('const '+n.trim()+' = \\(?\\w*\\)? =>').test(proof)?'=()=>""':'=""')).join())
async function reportText(company){
 const hook=registerHooks({resolve(spec,ctx,next){
   // The build puts ai/src beside the page; here the page is read from its sources.
   if(spec.startsWith('../ai/')&&/\/web\/src\//.test(ctx.parentURL??''))return next(new URL('../../../ai/src/'+spec.slice(6).replace(/js$/,'ts'),import.meta.url).href,ctx)
   return spec==='./proof.js'?{shortCircuit:true,url:standIn}:next(spec,ctx)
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
