// The door of the web worker. Messages: Job and Reply of types.ts. One job at a time: a new one cancels the one before.
// The second round (every pair of blows on every combination of the dates) is shared among helpers: this same file, started again by itself. They get plain data, so
// they need neither the sales nor the company. Where a worker cannot start others, it is done here, piece by piece.

import type { Helpers, Job, Options, Progress, Reply } from './types.ts'
import { CancelledError } from './types.ts'
import { gridTask, type Cell, type GridTask } from './sets.ts'
import { anyPlan, inSlices, oneSet, oneYear, runStressTest, sensitivity, yearsWithPlan } from './run.ts'
import { guessSteps } from './guesses.ts'
import { loadSales } from './sales.ts'

interface Port { onmessage: ((m: { data: Job }) => void) | null; postMessage(message: unknown, transfer?: ArrayBuffer[]): void }

function buffers(value: unknown, found = new Set<ArrayBuffer>()): Set<ArrayBuffer> {
  if (ArrayBuffer.isView(value)) { if (value.buffer instanceof ArrayBuffer && value.byteLength > 0) found.add(value.buffer) }
  else if (value && typeof value === 'object') for (const v of Object.values(value)) buffers(v, found)
  return found
}

interface Piece { task: GridTask; at: number; turn: number }
/** Helpers over anything that looks like a worker. They stay for the next question. */
export function helpersOver(make: () => { postMessage(m: unknown): void; onmessage: ((m: { data: any }) => void) | null; onerror?: ((e: unknown) => void) | null }, count: number): Helpers {
  type One = { worker: ReturnType<typeof make>; piece: Piece | null }
  let team: One[] | null = null, turn = 0
  return {
    run: (tasks, done, cancelled) => new Promise((yes, no) => {
      const mine = ++turn, out = new Array<Cell[]>(tasks.length), queue: Piece[] = tasks.map((task, at) => ({ task, at, turn: mine }))
      let left = tasks.length, over = false
      const end = (f: () => void) => { if (!over) { over = true; f() } }
      const give = (o: One) => {
        if (over || mine !== turn) return
        if (cancelled?.()) { end(() => no(new CancelledError())); return }
        o.piece = queue.shift() ?? null
        if (o.piece) o.worker.postMessage({ op: 'grid', turn: mine, at: o.piece.at, task: o.piece.task })
      }
      // A helper that fails leaves its piece to this thread.
      const here = (p: Piece) => { out[p.at] = gridTask(p.task); left--; done(tasks.length - left); if (!left) end(() => yes(out)) }
      team ??= Array.from({ length: count }, () => ({ worker: make(), piece: null }))
      for (const o of team) {
        o.worker.onmessage = ({ data }) => { if (over || data.turn !== mine) return; out[data.at] = data.cells; o.piece = null; left--; done(tasks.length - left); if (!left) end(() => yes(out)); else give(o) }
        o.worker.onerror = () => { const p = o.piece; o.piece = null; team = team!.filter((x) => x !== o); if (p && !over && p.turn === mine) here(p); if (!team.length) { team = null; while (queue.length && !over) here(queue.shift()!) } }
        give(o)
      }
      if (!tasks.length) end(() => yes(out))
    }),
  }
}
const browserHelpers = (): Helpers | undefined => {
  const W = (globalThis as { Worker?: new (url: string, o: object) => any }).Worker, cores = (globalThis as { navigator?: { hardwareConcurrency?: number } }).navigator?.hardwareConcurrency ?? 4
  if (typeof W !== 'function') return undefined
  // two workers of the page ask at the same time: each takes a part of the machine, and one core is left for the screen
  return helpersOver(() => new W(import.meta.url, { type: 'module', name: 'grid' }), Math.max(1, Math.min(6, Math.floor((cores - 1) / 2))))
}

export function attach(port: Port, helpers: Helpers | undefined = undefined): void {
  let sales: Options['sales'], turn = 0, running: number | null = null
  const send = (r: Reply, copy = false) => {
    // the core still reads the parts it has sent (the years, for the plans): those are copied, the rest is handed over
    if (copy) port.postMessage(r)
    else port.postMessage(r, [...buffers(r)])
  }
  port.onmessage = async ({ data }) => {
    const piece = data as unknown as { op: string; turn: number; at: number; task: GridTask }
    if (piece.op === 'grid') { port.postMessage({ turn: piece.turn, at: piece.at, cells: gridTask(piece.task) }); return }
    const job = data
    if (job.op === 'cancel') { if (running === job.id) { turn++; running = null; send({ id: job.id, type: 'cancelled' }) } return }
    if (running !== null) { const old = running; turn++; running = null; send({ id: old, type: 'cancelled' }) }
    const mine = ++turn, { id } = job
    try {
      if (job.op === 'load') { sales = loadSales(job.sales); send({ id, type: 'loaded' }); return }
      const options: Options = { ...job.options, sales, helpers }
      switch (job.op) {
        case 'run': {
          running = id
          const again = new Set(['average', 'years', 'range', 'blows', 'counts', 'why', 'plans']), twice = new Set(['years-chunk', 'looking', 'plans-working'])
          const r = await runStressTest(job.company, job.context, { ...options, cancelled: () => turn !== mine }, (p: Progress) => { if (turn === mine) send({ id, type: 'progress', progress: p }, !twice.has(p.kind)) })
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
        case 'plan': {
          running = id
          const p = await inSlices(anyPlan(job.company, job.context, options, job.plan, (q) => { if (turn === mine) send({ id, type: 'progress', progress: q }, true) }), () => turn !== mine, helpers)
          if (turn !== mine) return
          running = null
          send({ id, type: 'result', result: p })
          break
        }
        case 'guesses': {
          running = id
          const g = await inSlices(guessSteps(job.company, job.context, options), () => turn !== mine)
          if (turn !== mine) return
          running = null
          send({ id, type: 'result', result: g })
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
if (typeof scope.postMessage === 'function' && scope.document === undefined && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') attach(scope, (globalThis as { name?: string }).name === 'grid' ? undefined : browserHelpers())
