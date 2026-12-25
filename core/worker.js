// The door of the web worker. Messages: Job and Reply of types.ts. One job at a time: a new one cancels the one before.
// The second round (every pair of blows on every combination of the dates) is shared among helpers: this same file, started again by itself. They get plain data, so
// they need neither the sales nor the company. Where a worker cannot start others, it is done here, piece by piece.

import { CancelledError } from './types.js'
import { gridTask,                          } from './sets.js'
import { anyPlan, inSlices, oneSet, oneYear, runStressTest, sensitivity, yearsWithPlan } from './run.js'
import { guessSteps } from './guesses.js'
import { loadSales } from './sales.js'

function buffers(value         , found = new Set             ())                   {
  if (ArrayBuffer.isView(value)) { if (value.buffer instanceof ArrayBuffer && value.byteLength > 0) found.add(value.buffer) }
  else if (value && typeof value === 'object') for (const v of Object.values(value)) buffers(v, found)
  return found
}

/** Helpers over anything that looks like a worker. They stay for the next question. */
export function helpersOver(make                                                                                                                                  , count        )          {

  let team               = null, turn = 0
  return {
    run: (tasks, done, cancelled) => new Promise((yes, no) => {
      const mine = ++turn, out = new Array        (tasks.length), queue          = tasks.map((task, at) => ({ task, at, turn: mine }))
      let left = tasks.length, over = false
      const end = (f            ) => { if (!over) { over = true; f() } }
      const give = (o     ) => {
        if (over || mine !== turn) return
        if (cancelled?.()) { end(() => no(new CancelledError())); return }
        o.piece = queue.shift() ?? null
        if (o.piece) o.worker.postMessage({ op: 'grid', turn: mine, at: o.piece.at, task: o.piece.task })
      }
      // A helper that fails leaves its piece to this thread.
      const here = (p       ) => { out[p.at] = gridTask(p.task); left--; done(tasks.length - left); if (!left) end(() => yes(out)) }
      team ??= Array.from({ length: count }, () => ({ worker: make(), piece: null }))
      for (const o of team) {
        o.worker.onmessage = ({ data }) => { if (over || data.turn !== mine) return; out[data.at] = data.cells; o.piece = null; left--; done(tasks.length - left); if (!left) end(() => yes(out)); else give(o) }
        o.worker.onerror = () => { const p = o.piece; o.piece = null; team = team .filter((x) => x !== o); if (p && !over && p.turn === mine) here(p); if (!team.length) { team = null; while (queue.length && !over) here(queue.shift() ) } }
        give(o)
      }
      if (!tasks.length) end(() => yes(out))
    }),
  }
}
const browserHelpers = ()                      => {
  const W = (globalThis                                                    ).Worker, cores = (globalThis                                                    ).navigator?.hardwareConcurrency ?? 4
  if (typeof W !== 'function') return undefined
  // two workers of the page ask at the same time: each takes a part of the machine, and one core is left for the screen
  return helpersOver(() => new W(import.meta.url, { type: 'module', name: 'grid' }), Math.max(1, Math.min(6, Math.floor((cores - 1) / 2))))
}

export function attach(port      , helpers                      = undefined)       {
  let sales                  , turn = 0, running                = null
  const send = (r       , copy = false) => {
    // the core still reads the parts it has sent (the years, for the plans): those are copied, the rest is handed over
    if (copy) port.postMessage(r)
    else port.postMessage(r, [...buffers(r)])
  }
  port.onmessage = async ({ data }) => {
    const piece = data
    if (piece.op === 'grid') { port.postMessage({ turn: piece.turn, at: piece.at, cells: gridTask(piece.task) }); return }
    const job = data
    if (job.op === 'cancel') { if (running === job.id) { turn++; running = null; send({ id: job.id, type: 'cancelled' }) } return }
    if (running !== null) { const old = running; turn++; running = null; send({ id: old, type: 'cancelled' }) }
    const mine = ++turn, { id } = job
    try {
      if (job.op === 'load') { sales = loadSales(job.sales); send({ id, type: 'loaded' }); return }
      const options          = { ...job.options, sales, helpers }
      switch (job.op) {
        case 'run': {
          running = id
          const again = new Set(['average', 'years', 'range', 'blows', 'counts', 'why', 'plans']), twice = new Set(['years-chunk', 'looking', 'plans-working'])
          const r = await runStressTest(job.company, job.context, { ...options, cancelled: () => turn !== mine }, (p          ) => { if (turn === mine) send({ id, type: 'progress', progress: p }, !twice.has(p.kind)) })
          if (turn !== mine) return
          running = null
          send({ id, type: 'result', result: Object.fromEntries(Object.entries(r).filter(([k]) => !again.has(k)))             }, true)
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
const scope = globalThis
if (typeof scope.postMessage === 'function' && scope.document === undefined && typeof (globalThis                                   ).WorkerGlobalScope !== 'undefined') attach(scope, (globalThis                     ).name === 'grid' ? undefined : browserHelpers())
