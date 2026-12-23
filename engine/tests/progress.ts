import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { attachWorker } from '../src/worker.ts'

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8'))
const company = fixture('factory'), library = fixture('blows'), protections = fixture('protections')

// Measure dispatch gaps on the worker side, independent of receiver latency.
for (const op of ['stress', 'why', 'reverse', 'protect'] as const) {
  const gaps = await new Promise<number[]>((resolve, reject) => {
    const intervals: number[] = []
    let last = 0
    const port: Parameters<typeof attachWorker>[0] = {
      onmessage: null,
      postMessage(message, transfer = []) {
        const reply = structuredClone(message, {transfer}) as {type: string; message?: string}
        if (reply.type === 'error') reject(new Error(reply.message))
        if (reply.type === 'progress') {
          const time = performance.now()
          if (last) intervals.push(time - last)
          last = time
        }
        if (reply.type === 'result') resolve(intervals)
      }
    }
    attachWorker(port)
    const options = {library, paths: op === 'protect' ? 120 : 10000}
    port.onmessage!({data: {id:1, op, company, options, protections}})
  })
  const max = Math.max(...gaps)
  console.log(op, gaps.length + 1, 'updates, longest interval (ms)', max.toFixed(2))
  assert.ok(gaps.length && max <= 100)
}
