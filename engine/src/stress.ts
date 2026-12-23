import type { Company, Context, Event, Options, Progress } from './types.ts'
import { validateOptions } from './types.ts'
import { createRunner } from './simulate.ts'
import { buildBlows, createSampler } from './blows.ts'

export interface Example {
  path: number
  events: Event[]
  salesPath: Float64Array
  cash: Float64Array
  drawn: Float64Array
  broke: number | null
  short_days?: number
  deepest?: number
  recovered?: number | null
}

export interface StressResult {
  paths: number
  brokeByDay: Float64Array
  survival: Float64Array
  bands: Record<5 | 25 | 50 | 75 | 95, Float64Array>
  medianBreakDay: number | null
  examples: Example[]
  blowShares: Float64Array
}

function percentile(sorted: Float64Array, p: number): number {
  const i = p * (sorted.length - 1), lo = Math.floor(i)
  if (i === lo) return sorted[lo]
  return sorted[lo] + (i - lo) * (sorted[lo + 1] - sorted[lo])
}

// Only the two neighbors of each quantile are needed. Skip all other partitions.
function selectRanks(row: Float64Array, ranks: Uint32Array, first: number, last: number,
                     lo: number, hi: number, depth: number): void {
  if (lo >= hi || first > last) return
  if (hi - lo < 16) {
    for (let i = lo + 1; i <= hi; i++) {
      const x = row[i]
      let j = i
      while (j > lo && row[j-1] > x) {
        row[j] = row[j-1]
        j--
      }
      row[j] = x
    }
    return
  }
  if (!depth) {
    row.subarray(lo, hi + 1).sort()
    return
  }
  const a = row[lo], b = row[(lo + hi) >>> 1], c = row[hi]
  const pivot = Math.max(Math.min(a, b), Math.min(c, Math.max(a, b)))
  let i = lo, j = hi
  while (i <= j) {
    while (row[i] < pivot) i++
    while (row[j] > pivot) j--
    if (i <= j) {
      const x = row[i]
      row[i++] = row[j]
      row[j--] = x
    }
  }
  let split = first
  while (split <= last && ranks[split] <= j) split++
  if (first < split) selectRanks(row, ranks, first, split - 1, lo, j, depth - 1)
  while (split <= last && ranks[split] < i) split++
  if (split <= last) selectRanks(row, ranks, split, last, i, hi, depth - 1)
}

export function* stressSteps(c: Company, context: Context = {},
                            opts: Options = {}): Generator<Progress, StressResult, void> {
  validateOptions(opts)
  const {paths = 10000, seed = 1, H = 365} = opts
  const blows = buildBlows(c, context, opts.library)
  const sample = createSampler(blows, H, seed, undefined, opts.salesPath)
  const run = createRunner(c, H, opts)
  const examples: Example[] = []
  const blowShares = new Float64Array(blows.length + 1)
  const brokeByDay = new Float64Array(H), survival = new Float64Array(H)
  const bands = {5: new Float64Array(H), 25: new Float64Array(H), 50: new Float64Array(H),
    75: new Float64Array(H), 95: new Float64Array(H)}
  // Each row can be partitioned in place. Unwritten cells are already zero.
  const rows = Array.from({length: H}, () => new Float64Array(paths))
  const ranks = Uint32Array.from([0.05, 0.25, 0.5, 0.75, 0.95].flatMap(p => {
    const x = p * (paths - 1)
    return [Math.floor(x), Math.ceil(x)]
  }))
  const total = paths + H
  let deaths = 0
  for (let p = 0; p < paths; p++) {
    const {events, salesPath} = sample(p)
    const result = run(events, salesPath)
    const {cash, drawn, broke} = result
    if (p < 60) {
      const example: Example = {path: p, events: events.slice(), salesPath: salesPath.slice(),
        broke, cash: cash.slice(), drawn: drawn.slice()}
      if (opts.keep_going) {
        example.short_days = result.short_days
        example.deepest = result.deepest
        example.recovered = result.recovered
      }
      examples.push(example)
    }
    blowShares[events.length]++
    if (broke !== null) {
      deaths++
      brokeByDay[broke]++
    }
    // The bands still use zero after failure, even when examples continue.
    const end = broke ?? H
    for (let t = 0; t < end; t++) rows[t][p] = cash[t]
    if ((p + 1) % 16 === 0) yield {done: p + 1, total}
  }
  for (let k = 0; k < blowShares.length; k++) blowShares[k] /= paths
  let cumulative = 0, left = -1, right = -1
  for (let day = 0; day < H; day++) {
    cumulative += brokeByDay[day]
    if (left === -1 && cumulative * 2 >= deaths) left = day
    if (right === -1 && cumulative * 2 > deaths) right = day
    brokeByDay[day] = cumulative / paths
    survival[day] = (paths - cumulative) / paths
    const row = rows[day]
    selectRanks(row, ranks, 0, ranks.length - 1, 0, paths - 1, 40)
    bands[5][day] = percentile(row, 0.05)
    bands[25][day] = percentile(row, 0.25)
    bands[50][day] = percentile(row, 0.5)
    bands[75][day] = percentile(row, 0.75)
    bands[95][day] = percentile(row, 0.95)
    yield {done: paths + day + 1, total}
  }
  return {paths, brokeByDay, survival, bands, medianBreakDay: deaths ? (left + right) / 2 : null,
    examples, blowShares}
}

export function stress(c: Company, context: Context = {}, opts: Options = {}): StressResult {
  const steps = stressSteps(c, context, opts)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}
