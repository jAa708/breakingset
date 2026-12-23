// An earlier file can replace a later selection
import {assert,nodes,app,panel} from './helpers.mjs'
await panel(app,'file')
let release
const wait=new Promise(resolve=>{release=resolve})
const a=new File(['Sales,35000'],'first.csv'), b=new File(['Sales,65000'],'second.csv')
a.arrayBuffer=async()=>{await wait;return Blob.prototype.arrayBuffer.call(a)}
const pick=file=>nodes.file.handlers.change({target:{files:[file]}})
const first=pick(a)
await pick(b)
release()
await first
nodes.fileCurrency.value='USD'
await nodes.useFile.handlers.click()
assert.equal(Math.round(app.own.company.revenue_per_day*30.4375),65000)
