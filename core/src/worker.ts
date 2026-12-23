// The door of the web worker. Messages: Job and Reply of types.ts. One job at a time: a new one cancels the one before.

import type { Job, Options, Progress, Reply } from './types.ts'
import { CancelledError } from './types.ts'
import { inSlices, oneSet, oneYear, runStressTest, sensitivity, yearsWithPlan } from './run.ts'
import { loadSales } from './sales.ts'

interface Port { onmessage: ((m: { data: Job }) => void) | null; postMessage(message: unknown, transfer?: ArrayBuffer[]): void }

function buffers(value: unknown, found = new Set<ArrayBuffer>()): Set<ArrayBuffer> {
  if (ArrayBuffer.isView(value)) { if (value.buffer instanceof ArrayBuffer && value.byteLength > 0) found.add(value.buffer) }
  else if (value && typeof value === 'object') for (const v of Object.values(value)) buffers(v, found)
  return found
}

export function attach(port: Port): void {
  let sales: Options['sales'], turn = 0, running: number | null = null
  const send = (r: Reply, copy = false) => {
    // the core still reads the parts it has sent (the years, for the plans): those are copied, the rest is handed over
    if (copy) port.postMessage(r)
    else port.postMessage(r, [...buffers(r)])
  }
  port.onmessage = async ({ data: job }) => {
    if (job.op === 'cancel') { if (running === job.id) { turn++; running = null; send({ id: job.id, type: 'cancelled' }) } return }
    if (running !== null) { const old = running; turn++; running = null; send({ id: old, type: 'cancelled' }) }
    const mine = ++turn, { id } = job
    try {
      if (job.op === 'load') { sales = loadSales(job.sales); send({ id, type: 'loaded' }); return }
      const options: Options = { ...job.options, sales }
      switch (job.op) {
        case 'run': {
          running = id
          const again = new Set(['average', 'years', 'range', 'blows', 'counts', 'why', 'plans'])
          const r = await runStressTest(job.company, job.context, { ...options, cancelled: () => turn !== mine }, (p: Progress) => { if (turn === mine) send({ id, type: 'progress', progress: p }, p.kind !== 'years-chunk') })
          if (turn !== mine) return
          running = null
          send({ id, type: 'result', result: Object.fromEntries(Object.entries(r).filter(([k]) => !again.has(k))) as typeof r }, true)
          break
        }
        case 'plan-years': {
          running = id
          const y = await inSlices(yearsWithPlan(job.company, job.context, options, job.plan, (p) => { if (turn === mine) send({ id, type: 'progress', progress: p }, p.kind !== 'years-chunk') }), () => turn !== mine)
          if (turn !== mine) return
          running = null
          send({ id, type: 'result', result: { got_through: y.got_through, of_100: y.of_100, n: y.n } })
          break
        }
        case 'set': send({ id, type: 'result', result: oneSet(job.company, job.context, options, job.events, job.plan) }); break
        case 'year': send({ id, type: 'result', result: oneYear(job.company, job.context, options, job.year, job.plan) }); break
        case 'sensitivity': send({ id, type: 'result', result: sensitivity(job.company, job.field, { context: job.context, options, values: job.values }) }); break
        default: throw new TypeError('Unknown job')
      }
    } catch (e) {
      if (turn === mine) running = null
      if (e instanceof CancelledError) return
      send({ id, type: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }
}
const scope = globalThis as unknown as Port & { document?: unknown }
if (typeof scope.postMessage === 'function' && scope.document === undefined && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') attach(scope)
