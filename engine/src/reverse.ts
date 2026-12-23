import type { Blow, Company, Context, Event, Options, Progress } from './types.ts'
import { validateOptions } from './types.ts'
import { buildBlows, fillSales, travelProbability } from './blows.ts'
import { createRunner } from './simulate.ts'

export interface ReverseOutcome {
  broke: number | null
  min_room: number
  min_room_day: number
}
export interface SingleResult extends ReverseOutcome {
  index: number
  event: Event
  chance: number
  limit: number | null
}
export interface LethalGroup extends ReverseOutcome {
  indices: number[]
  events: Event[]
  chance: number
  broke: number
}
export interface ReverseResult {
  without_blows: boolean
  baseline: ReverseOutcome
  alone: SingleResult[]
  pairs: LethalGroup[]
  triples: LethalGroup[]
}

function adverse(b: Blow): Event {
  const event: Event = {
    type: b.type, target: b.target, day: 0, share: b.share,
    size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad))
  }
  if (b.type === 'customer_lost') {
    if (b.regain !== undefined) event.regain = b.regain
    if (b.regain_days !== undefined) event.regain_days = b.regain_days
  }
  return event
}

// Whether two events of one day give another result in the other order.
const stops = (e: Event) => e.type === 'cyberattack' || e.type === 'premises_stop'
const buyer = (e: Event) => e.type === 'customer_lost' || e.type === 'customer_late'
const ordered = (a: Event, b: Event) => (stops(a) && stops(b)) || (buyer(a) && buyer(b) && a.target === b.target) ||
  (a.type === 'credit_cut' && b.type === 'credit_cut')

function snapshotEvents(events: (Event & {blow_index: number})[]): Event[] {
  // Keep the usual wire format unless a replay needs the original tie-breaker.
  for (let i = 1; i < events.length; i++) for (let j = 0; j < i; j++) {
    const a = events[j], b = events[i]
    if (a.day === b.day && a.blow_index > b.blow_index && ordered(a, b)) return events.map(event => ({...event}))
  }
  return events.map(({blow_index, ...event}) => event)
}

// Never retain the runner's reusable cash or credit buffers.
function outcome({ broke, min_room, min_room_day }: ReverseOutcome): ReverseOutcome {
  return { broke, min_room, min_room_day }
}

// 13.8. Schedules are tried earliest start first, then the smallest gaps. The first
// of two rooms that differ by rounding stays, so the last bit never decides.
function worse(next: ReverseOutcome, best: ReverseOutcome, revenue: number): boolean {
  if (next.broke !== best.broke) return (next.broke ?? Infinity) < (best.broke ?? Infinity)
  return next.min_room < best.min_room - 1e-9 * Math.max(Math.abs(best.min_room), revenue)
}

function joint(indices: readonly number[], blows: Blow[], alone: SingleResult[]): number {
  function pair(a: number, b: number) {
    const pa = alone[a].chance, pb = alone[b].chance
    return Math.min(pa, pb, pa * pb +
      pa * travelProbability(blows[a], blows[b]) * (1 - pb) +
      pb * travelProbability(blows[b], blows[a]) * (1 - pa))
  }
  const [a, b, c] = indices
  const ab = pair(a, b)
  if (indices.length === 2 || !ab) return ab
  const ac = pair(a, c), bc = pair(b, c)
  if (!ac || !bc) return 0
  // V5 reduces to ab * ac * bc / (pa * pb * pc). Keep each ratio bounded.
  return Math.min(ab, ac, bc, (ab / alone[a].chance) * (bc / alone[b].chance) * (ac / alone[c].chance))
}

export function* reverseSteps(company: Company, context: Context = {},
                             options: Options = {}): Generator<Progress, ReverseResult, void> {
  validateOptions(options)
  const H = options.H ?? 365
  const blows = buildBlows(company, context, options.library)
  // All schedules use the same deterministic path, including the baseline.
  const run = createRunner(company, H, options, true)
  const sales = new Float64Array(Math.ceil(H / 30.4375)).fill(1)
  if (options.salesPath) fillSales(sales, options.seed ?? 1, 0, options.salesPath)
  const baseline = outcome(run([], sales))
  const alone: SingleResult[] = [], pairs: LethalGroup[] = [], triples: LethalGroup[] = []
  const survivors: number[] = []
  const n = blows.length, k = Math.min(12, n)
  // Reserve work for every schedule, including those later ruled out by a subset.
  const singleSlots = 12 + 2 + 24
  const pairStart = 1 + n * singleSlots
  const tripleStart = pairStart + n * (n - 1) / 2 * 48
  const tripleSlots = 3 * 6 * 4 * 4
  const total = tripleStart + k * (k - 1) * (k - 2) / 6 * tripleSlots
  let done = 1

  const starts = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].filter(day => day < H)

  function limit(worst: Event, max: number, badLethal: boolean): number | null {
    // These mechanisms never read the size field, even for a lethal blow.
    if (worst.type === 'supplier_fails' || worst.type === 'channel_closed') return null
    if (worst.type === 'customer_late' &&
        company.customers.some(c => c.id === worst.target && c.pays_in_days < 0)) return null
    const probe = [{ ...worst, size: 0 }]
    if (run(probe, sales).broke !== null) return 0
    let lo = badLethal ? 0 : worst.size, hi = badLethal ? worst.size : max
    probe[0].size = hi
    if (!badLethal && run(probe, sales).broke === null) {
      // The worst day of the bad size does not have to be the one of the largest.
      let found = false
      for (const day of starts) {
        if (day === worst.day) continue
        probe[0].day = day
        if (run(probe, sales).broke !== null) { found = true; break }
      }
      if (!found) return null
    }
    // Keep a witnessed failure as the upper bound, even for integer delays.
    for (let step = 0; step < 24; step++) {
      const mid = lo + (hi - lo) / 2
      probe[0].size = mid
      if (run(probe, sales).broke === null) lo = mid
      else hi = mid
    }
    return hi
  }

  for (const [index, b] of blows.entries()) {
    const probe = [adverse(b)]
    const event = { ...probe[0] }
    let worst = outcome(run(probe, sales))
    for (const day of starts.slice(1)) {
      probe[0].day = day
      const trial = run(probe, sales)
      if (worse(trial, worst, company.revenue_per_day)) {
        event.day = day
        worst = outcome(trial)
      }
    }
    if (worst.broke === null) survivors.push(index)
    alone.push({ index, event, ...worst, chance: -Math.expm1(-b.r),
      limit: limit(event, b.size.max, worst.broke !== null) })
    done += singleSlots
    yield { done, total }
  }

  // A triple can put a subset outside the smaller search's calendar.
  function minimal(events: Event[]): boolean {
    for (const e of events) {
      if (e.day > 330 && run([e], sales).broke !== null) return false
    }
    if (events.length === 3) {
      for (let i = 0; i < 2; i++) {
        for (let j = i + 1; j < 3; j++) {
          const a = events[i], b = events[j]
          if (a.day <= 300 && a.day % 60 === 0 && b.day - a.day <= 90) continue
          if (run([a, b], sales).broke !== null) return false
        }
      }
    }
    return true
  }

  // One of them first, the others after it.
  const turns = (set: number[]) => set.map(i => [i, ...set.filter(j => j !== i)])

  function* search(names: number[]): Generator<Progress, LethalGroup | null, void> {
    let best: LethalGroup | null = null
    // Tried in the order of 13.8, by index; listed by day, and those of one day as named.
    const orders = turns([...names].sort((a, b) => a - b)), triple = names.length === 3
    const set = names.map(i => ({...adverse(blows[i]), blow_index: i}))
    const tried = new Set<number>()
    for (let start = 0; start <= 300; start += 60) {
      for (let gap = 0; gap <= 90; gap += 30) {
        for (let last = 0; last <= (triple ? 90 : 0); last += 30) {
          for (const indices of orders) {
            if (++done % 32 === 0) yield { done, total }
            if (start + Math.max(gap, last) >= H) continue
            // Both offsets are measured from the first blow. The engine puts the blows
            // of one day in order of index: the same days are the same schedule.
            let key = 0
            for (const event of set) {
              const place = indices.indexOf(event.blow_index)
              event.day = start + (place === 0 ? 0 : place === 1 ? gap : last)
              key = key * 512 + event.day
            }
            if (tried.has(key)) continue
            tried.add(key)
            const events = [...set].sort((a, b) => a.day - b.day)
            const trial = run(events, sales)
            if (trial.broke === null || (best && !worse(trial, best, company.revenue_per_day))) continue
            const snapshot = { ...outcome(trial), broke: trial.broke }
            if (!minimal(events)) continue
            best = { ...snapshot, indices: events.map(e => e.blow_index),
              events: snapshotEvents(events), chance: joint(turns(names)[set.indexOf(events[0])], blows, alone) }
          }
        }
      }
    }
    return best
  }

  if (baseline.broke === null) {
    const lethal = new Set<number>()
    for (let i = 0; i < survivors.length; i++) {
      for (let j = i + 1; j < survivors.length; j++) {
        const a = survivors[i], b = survivors[j]
        const best = yield* search([a, b])
        if (best) {
          pairs.push(best)
          lethal.add(a * n + b)
          lethal.add(b * n + a)
        }
      }
    }
    done = tripleStart
    const shortlist = survivors.sort((a, b) => alone[a].min_room - alone[b].min_room || a - b).slice(0, 12)
    for (let i = 0; i < shortlist.length; i++) {
      for (let j = i + 1; j < shortlist.length; j++) {
        for (let l = j + 1; l < shortlist.length; l++) {
          const a = shortlist[i], b = shortlist[j], c = shortlist[l]
          if (lethal.has(a * n + b) || lethal.has(a * n + c) || lethal.has(b * n + c)) {
            done += tripleSlots
            continue
          }
          const best = yield* search([a, b, c])
          if (best) triples.push(best)
        }
      }
    }
  }
  yield { done: total, total }
  return { without_blows: baseline.broke !== null, baseline, alone, pairs, triples }
}

export function reverse(company: Company, context: Context = {}, options: Options = {}): ReverseResult {
  const steps = reverseSteps(company, context, options)
  let next = steps.next()
  while (!next.done) next = steps.next()
  return next.value
}
