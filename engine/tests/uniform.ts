import { writeFileSync } from 'node:fs'
import { u } from '../src/rng.ts'

// Keep the original 20 counters first, then exercise each model stream and the unsigned boundary.
const blocks = [
  [1, 0, 0, 0],
  [0, 1, 1, 0],
  [7, 199, 2, 0],
  [8, 9999, 3, 0],
  [9, 2, 4, 4096],
  [9, 2, 5, 4096],
  [1, 0, 6, 0],
  [0x80000000, 0x7fffffff, 1, 0x7ffffff8],
  [42, 0xffffffff, 4, 4095 * 4096],
  [0xffffffff, 0x80000000, 0xffffffff, 0xffffffff - 19]
]
const vectors = blocks.flatMap(([seed, path, stream, start]) =>
  Array.from({length: 20}, (_, i) => {
    const k = start + i
    return {seed, path, stream, k, u: u(seed, path, stream, k)}
  }))
const json = '[\n  ' + vectors.map(x => JSON.stringify(x)).join(',\n  ') + '\n]\n'
writeFileSync(new URL('./uniform.json', import.meta.url), json)
