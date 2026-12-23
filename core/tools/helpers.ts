// The helpers of the second round for Node: threads that do pieces of the grid. In the page the worker starts its own (core/src/worker.ts).
// import { nodeHelpers } from './helpers.ts'; const h = nodeHelpers(6); await runStressTest(company, context, { sales, helpers: h }); h.close()
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { gridTask } from '../src/sets.ts'
import { helpersOver } from '../src/worker.ts'
import type { Helpers } from '../src/types.ts'

export function nodeHelpers(count: number): Helpers & { close(): void } {
  const threads: Worker[] = []
  const make = () => {
    const w = new Worker(new URL(import.meta.url)), like = { postMessage: (m: unknown) => w.postMessage(m), onmessage: null as ((m: { data: any }) => void) | null, onerror: null as ((e: unknown) => void) | null }
    w.on('message', (data) => like.onmessage?.({ data })); w.on('error', (e) => like.onerror?.(e)); threads.push(w)
    return like
  }
  return { ...helpersOver(make, count), close() { for (const w of threads) void w.terminate() } }
}
if (!isMainThread && parentPort) parentPort.on('message', (m) => parentPort!.postMessage({ turn: m.turn, at: m.at, cells: gridTask(m.task) }))
