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

function worse(next: ReverseOutcome, best: ReverseOutcome, start: number, bestStart: number): boolean {
  if (next.broke !== best.broke) return (next.broke ?? Infinity) < (best.broke ?? Infinity)
  return next.min_room < best.min_room || (next.min_room === best.min_room && start < bestStart)
}

// Tied starts can be reordered only if they update disjoint books or factors.
// Keep overlapping writes in both orders, including floating-point sums.
function writes(e: Event): number {
  const invoices = 1, claims = 2, charges = 4, operations = 8, prices = 16
  switch (e.type) {
    case 'customer_late': return invoices
    case 'customer_lost': return invoices | claims
    case 'cyberattack': return operations | charges | claims
    case 'key_person': case 'premises_stop': return operations | charges
    case 'lawsuit': return charges
    case 'channel_closed': return operations
    case 'supplier_fails': return operations | prices
    case 'currency': case 'input_price': return prices
    case 'credit_cut': return 32
    case 'rates_up': return 64
    case 'staff_cost': return 128
    case 'demand_fall': return 256
  }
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

  function limit(worst: Event, max: number, badLethal: boolean): number | null {
    // These mechanisms never read the size field, even for a lethal blow.
    if (worst.type === 'supplier_fails' || worst.type === 'channel_closed') return null
    if (worst.type === 'customer_late' &&
        company.customers.some(c => c.id === worst.target && c.pays_in_days < 0)) return null
    const probe = [{ ...worst, size: 0 }]
    if (run(probe, sales).broke !== null) return 0
    let lo = badLethal ? 0 : worst.size, hi = badLethal ? worst.size : max
    probe[0].size = hi
    if (!badLethal && run(probe, sales).broke === null) return null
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
    for (let day = 30; day <= 330 && day < H; day += 30) {
      probe[0].day = day
      const trial = run(probe, sales)
      if (worse(trial, worst, day, event.day)) {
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

  function* search(orders: number[][]): Generator<Progress, LethalGroup | null, void> {
    let best: LethalGroup | null = null
    for (const [order, indices] of orders.entries()) {
      const events = indices.map(i => ({...adverse(blows[i]), blow_index: i}))
      const triple = events.length === 3
      const second = events[1], third = events[2]
      // In [b,a,c], a tied a was covered by [a,b,c]. In [c,a,b] either
      // of the two other blows could already have occupied the first slot.
      const swapSecond = order > 0 && !(writes(events[0]) & writes(second))
      const swapThird = order === 2 && !(writes(events[0]) & writes(third))
      const swapBoth = swapSecond && (order === 1 || swapThird)
      for (let start = 0; start <= 300; start += 60) {
        events[0].day = start
        for (let gap = 0; gap <= 90; gap += 30) {
          second.day = start + gap
          for (let last = 0; last <= (triple ? 90 : 0); last += 30) {
            // Both offsets are measured from the first blow. Keep the output chronological.
            if (triple) {
              third.day = start + last
              events[1] = last < gap ? third : second
              events[2] = last < gap ? second : third
            }
            const duplicate = gap === 0 ? (last === 0 ? swapBoth : swapSecond) : last === 0 && swapThird
            if (!duplicate && start + Math.max(gap, last) < H) {
              const trial = run(events, sales)
              if (trial.broke !== null && (!best || worse(trial, best, start, best.events[0].day))) {
                const snapshot = { ...outcome(trial), broke: trial.broke }
                if (minimal(events)) {
                  best = { ...snapshot, indices: events.map(e => e.blow_index),
                    events: snapshotEvents(events),
                    chance: joint(indices, blows, alone) }
                }
              }
            }
            if (++done % 32 === 0) yield { done, total }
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
        const best = yield* search([[a, b], [b, a]])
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
          const best = yield* search([[a,b,c], [b,a,c], [c,a,b]])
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
