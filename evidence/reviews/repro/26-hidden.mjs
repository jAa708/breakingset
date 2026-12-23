// Hidden workbook contents reach the model
import {model, assert, read, tableSource, nodes, jobs, door, upload} from './helpers.mjs'
import {book} from './workbook.mjs'
door.kind='hosted'
await upload(book)
const button=nodes.fileAfter.children.at(-1)?.children?.at(-1)
if(button?.handlers?.click) await button.handlers.click()
const job=jobs.find(j=>j.op==='read'), calls=[]
if(job){
  const sources=job.sources.map(s=>tableSource(s.id,s.text))
  await read(sources,{...model({}),ask:async(...args)=>{calls.push(args);return '{}'}})
  const sent=JSON.stringify(calls)
  assert.match(sent,/100000/)
  assert.doesNotMatch(sent,/PrivateRow|PrivateSheet|765432[12]/)
}
