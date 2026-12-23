import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { Worker } from 'node:worker_threads'
import { stress, why, reverse, protect } from '../src/index.ts'
import type { Request } from '../src/worker.ts'

const fixture = (name: string) => JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'))

// Emulate the two Web Worker message methods on a real isolated JS thread.
const bridge = `
  const {parentPort, workerData} = require('node:worker_threads')
  globalThis.postMessage = (message, buffers = []) => {
    parentPort.postMessage({...message, buffers: buffers.length, time: performance.now()}, buffers)
    if (buffers.some(b => !b.detached)) throw new Error('Transfer did not detach source buffer')
  }
  import(workerData).then(() => {
    parentPort.on('message', data => globalThis.onmessage({data}))
  })
`

interface Reply {
  type: string
  id: number
  result?: unknown
  message?: string
  done: number
  total: number
  time: number
  buffers: number
}

function launch() {
  return new Worker(bridge, {eval:true, workerData:new URL('../browser/worker.js', import.meta.url).href})
}

function submit(worker: Worker, request: Request, cancel = false) {
  const updates: Reply[] = []
  return new Promise<{updates: Reply[]; reply: Reply}>((resolve, reject) => {
    function receive(msg: Reply) {
      if (msg.id !== request.id) return
      if (msg.type === 'progress') {
        updates.push(msg)
        if (cancel && updates.length === 2) worker.postMessage({id:request.id,op:'cancel'})
        return
      }
      worker.off('message', receive)
      worker.off('error', reject)
      resolve({updates, reply:msg})
    }
    worker.on('message', receive)
    worker.on('error', reject)
    worker.postMessage(request)
  })
}

test('browser modules return identical results for all jobs and transfer the buffers', {timeout:15000}, async t => {
  const worker = launch()
  t.after(async () => { await worker.terminate() })
  const company = fixture('bakery'), library = fixture('blows'), protections = fixture('protections')
  const options = {paths:12, seed:2, H:65, library}
  const jobs = [
    ['stress', () => stress(company, {}, options)],
    ['why', () => why(company, {}, options)],
    ['protect', () => protect(company, {}, protections, options)],
    ['reverse', () => reverse(company, {}, {...options, library: library.slice(0,3)})]
  ] as const
  for (const [i,[op, run]] of jobs.entries()) {
    const req = {op, id:i+1, company, context:{}, protections,
      options:op === 'reverse' ? {...options,library:library.slice(0,3)} : options}
    const {updates,reply} = await submit(worker, req)
    assert.equal(reply.type, 'result', reply.message)
    assert.deepEqual(reply.result, run())
    assert.equal(updates[0].done, 0)
    assert.equal(updates.at(-1)?.done, updates.at(-1)?.total)
    if (op === 'stress') assert.equal(reply.buffers, 8 + 3 * options.paths)
    else if (op === 'why') assert.equal(reply.buffers, 1)
    else assert.equal(reply.buffers, 0)
  }
})

test('a running job reports progress, cancels and releases the worker for reuse', {timeout:15000}, async t => {
  const worker = launch()
  t.after(async () => { await worker.terminate() })
  const company = fixture('factory')
  const {updates,reply} = await submit(worker, {
    op:'protect',id:1,company,options:{paths:100000,library:fixture('blows')}, protections:[]
  }, true)
  assert.equal(reply.type, 'cancelled')
  assert.ok(updates.length >= 2)
  assert.ok(updates[1].done > 0 && updates[1].done < updates[1].total)
  const gap = updates[1].time - updates[0].time
  t.diagnostic('first in-flight progress after ' + gap.toFixed(1) + ' ms')
  assert.ok(gap <= 100, 'progress took ' + gap + ' ms')
  const failed = await submit(worker, {op:'why',id:2,company,options:{paths:0}})
  assert.equal(failed.reply.type, 'error')
  assert.match(failed.reply.message!, /paths/)
  const again = await submit(worker, {op:'why',id:3,company,options:{paths:2}})
  assert.equal(again.reply.type, 'result')
  assert.deepEqual(again.reply.result, why(company, {}, {paths:2}))
})
