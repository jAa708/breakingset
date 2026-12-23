import { buildBlows, createSampler } from './blows.ts'
import type { Company, Context, Event, Options, Progress } from './types.ts'
import { validateOptions } from './types.ts'
import { createRunner } from './simulate.ts'

export interface Cause {
  blows: Pick<Event, 'type' | 'target'>[]
  count: number
  share: number
}
export interface WhyResult {
  examined: number
  broken: number
  shares: Float64Array
  causes: Cause[]
}

export function* whySteps(c: Company, context: Context = {},
                         opts: Options = {}): Generator<Progress, WhyResult, void> {
  validateOptions(opts)
  const {paths = 10000, seed = 1, H = 365} = opts
  const sample = createSampler(buildBlows(c, context, opts.library), H, seed, undefined, opts.salesPath)
  const run = createRunner(c, H, opts)
  const shares = new Float64Array(4)
  const bySet = new Map<string, Cause>()
  let broken = 0, examined = 0, work = 0
  for (; examined < paths && broken < 600; examined++) {
    const {events, salesPath} = sample(examined)
    if (++work % 16 === 0) yield {done: examined, total: paths}
    if (run(events, salesPath).broke === null) continue
    broken++
    // The sampler orders by (day, index). A deletion may change an earlier reaction.
    const kept = events.slice()
    let previous: number
    do {
      previous = kept.length
      for (let i = kept.length - 1; i >= 0; i--) {
        const [removed] = kept.splice(i, 1)
        if (run(kept, salesPath).broke === null) kept.splice(i, 0, removed)
        if (++work % 16 === 0) yield {done: examined, total: paths}
      }
    } while (kept.length < previous && kept.length > 0)
    // Repeated rows can represent the same (type, target) in a cause.
    const members = new Map<string, Pick<Event, 'type' | 'target'>>()
    for (const {type, target} of kept) members.set(JSON.stringify([type, target]), {type, target})
    const blows = [...members.keys()].sort().map(key => members.get(key)!)
    shares[Math.min(3, kept.length)]++
    const key = JSON.stringify(blows)
    const cause = bySet.get(key) ?? {blows, count: 0, share: 0}
    cause.count++
    bySet.set(key, cause)
  }
  if (broken) for (let i = 0; i < shares.length; i++) shares[i] /= broken
  const causes = [...bySet.values()].sort((a, b) => b.count - a.count)
  for (const cause of causes) cause.share = cause.count / broken
  yield {done: paths, total: paths}
  return {examined, broken, shares, causes}
}

export function why(c: Company, context: Context = {}, opts: Options = {}): WhyResult {
  const steps = whySteps(c, context, opts)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}
