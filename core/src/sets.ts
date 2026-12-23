// The search with no luck: which blows, alone or together, bring the company down. Same calendar, same order and same ties as `reverse` of the
// engine (ENGINE_SPEC sections 6, 8 and 9), over the rows of core/src/library.ts. tests/sets.test.ts checks both against each other.
// Two shortcuts of its own: triples only when nothing smaller breaks it, and, for plans, pairs that cannot break it are skipped.

import type { Simulation } from '../../engine/src/types.ts'
import type { Runner } from './model.ts'
import { impossible, type Row } from './library.ts'
import { bad, type Played } from './draw.ts'

export interface Outcome { broke: number | null; min_room: number }
export interface Alone extends Outcome { row: number; event: Played; breaks_at: number | null }
export interface Lethal extends Outcome { rows: number[]; events: Played[]; broke: number }
export interface Search { base: Outcome; alone: (Alone | null)[]; pairs: Lethal[]; triples: Lethal[]; lowest: Map<number, number>; tested: { single: number; pairs: number; triples: number } }

export const pairKey = (a: number, b: number) => (Math.max(a, b) << 12) | Math.min(a, b)
const cutOff = (s: Simulation): Outcome => ({ broke: s.broke, min_room: s.min_room })

function worse(next: Outcome, best: Outcome, day: number, bestDay: number): boolean {
  if (next.broke !== best.broke) return (next.broke ?? Infinity) < (best.broke ?? Infinity)
  return next.min_room < best.min_room || (next.min_room === best.min_room && day < bestDay)
}

export const active = (b: Row) => !b.off && (b.r > 0 || !b.in_years)

export function* searchSingles(run: Runner, rows: readonly Row[], limits: boolean): Generator<void, { base: Outcome; alone: (Alone | null)[]; tested: number; low: (Float64Array | null)[]; plain: Float64Array }> {
  const none = run.run([], run.state.flat), base = cutOff(none), alone: (Alone | null)[] = [], low: (Float64Array | null)[] = [], plain = new Float64Array(365).fill(Infinity)
  run.lower([], none, plain)
  let tested = 0
  for (const b of rows) {
    if (!active(b)) { alone.push(null); low.push(null); continue }
    const probe = [bad(b, 0)], first = run.run(probe, run.state.flat), left = new Float64Array(365).fill(Infinity)
    let event = { ...probe[0] }, best = cutOff(first)
    run.lower(probe, first, left)
    for (let day = 30; day <= 330; day += 30) {
      probe[0].day = day
      const sim = run.run(probe, run.state.flat), next = cutOff(sim)
      run.lower(probe, sim, left)
      if (worse(next, best, day, event.day)) { event = { ...probe[0] }; best = next }
    }
    tested += 12
    low.push(left)
    alone.push({ row: b.index, event, ...best, breaks_at: limits ? limit(run, b, event, best.broke !== null) : null })
    yield
  }
  return { base, alone, tested, low, plain }
}

/** The smallest size, length or share that breaks it on its worst day. */
function limit(run: Runner, b: Row, worst: Played, breaks: boolean): number | null {
  if (!b.dial) return null
  const max = b.dial === 'size' ? b.size.max : b.dial === 'duration' ? 365 : 1, whole = b.dial === 'duration'
  const probe = [{ ...worst, day: worst.day }]
  const tries = (v: number) => { probe[0][b.dial!] = whole ? Math.round(v) : v; return run.run(probe, run.state.flat).broke !== null }
  if (tries(0)) return 0
  let lo = 0, hi = breaks ? worst[b.dial] : max
  if (!breaks) { if (hi <= worst[b.dial] || !tries(hi)) return null; lo = worst[b.dial] }
  for (let i = 0; i < (whole ? 10 : 24) && (!whole || hi - lo > 1); i++) { const mid = whole ? Math.round((lo + hi) / 2) : lo + (hi - lo) / 2; if (tries(mid)) hi = mid; else lo = mid }
  return hi
}

const STARTS = [0, 60, 120, 180, 240, 300], GAPS = [0, 30, 60, 90]
/** Every schedule of a set: each blow first in turn, the others 0 to 90 days after it. The first schedule of a tie is the one kept. */
export function schedules(make: readonly ((day: number) => Played)[]): Played[][] {
  const rows = make
  const out: Played[][] = [], seen = new Set<string>()
  const orders = rows.length === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [1, 0, 2], [2, 0, 1]]
  for (const o of orders) for (const s of STARTS) for (const g of GAPS) for (const h of rows.length === 3 ? GAPS : [0]) {
    const days = new Array<number>(rows.length)
    days[o[0]] = s; days[o[1]] = s + g; if (rows.length === 3) days[o[2]] = s + h
    if (days.some((d) => d >= 365)) continue
    const key = days.join()
    if (seen.has(key)) continue
    seen.add(key)
    const list = o.map((i) => make[i](days[i]))
    out.push(rows.length === 3 && h < g ? [list[0], list[2], list[1]] : list)
  }
  return out
}

function minimal(run: Runner, events: Played[]): boolean {
  if (events.some((e) => e.day > 330 && run.run([e], run.state.flat).broke !== null)) return false
  if (events.length === 3) for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) {
    const a = events[i], b = events[j]
    if (a.day <= 300 && a.day % 60 === 0 && b.day - a.day <= 90) continue
    if (run.run([a, b], run.state.flat).broke !== null) return false
  }
  return true
}

export interface SearchOptions { limits?: boolean; first?: boolean; skip?: number; skipThree?: number; triples?: boolean; pairs?: boolean; stop?: number }
/** first: stop at the first schedule that breaks (which sets, not their worst day), and at the first set of three. skip: a pair is not tried when the room it would leave at the end
 *  of every month, adding up the most that each blow takes alone by then, is over this amount. pairs: false = one blow at a time. stop: enough after this many pairs that break it. */
/** Adding up, day by day, what each blow takes alone on its worst start leaves this much room: the pair is not searched. A saving of time for the search
 *  of plans only. What is published is always searched whole. */
const apart = (a: Float64Array, b: Float64Array, plain: Float64Array, skip: number) => { for (let t = 0; t < a.length; t++) if (!(a[t] + b[t] - plain[t] > skip)) return false; return true }

/** Every pair of the triangle that ends without cash: the two together break it, whether or not one is enough. The one definition of «pair» for the
 *  triangle, the first step and the plans. */
export function pairsOut(found: Search, rows: readonly Row[]): [number, number][] {
  const one = new Set(found.alone.filter((a) => a?.broke != null).map((a) => a!.row)), two = new Set(found.pairs.map((p) => pairKey(p.rows[0], p.rows[1]))), live = rows.filter(active), out: [number, number][] = []
  for (let j = 1; j < live.length; j++) for (let i = 0; i < j; i++) { const a = live[i], b = live[j]; if (!impossible(a, b) && (found.base.broke !== null || one.has(a.index) || one.has(b.index) || two.has(pairKey(a.index, b.index)))) out.push([a.index, b.index]) }
  return out
}

export function* search(run: Runner, rows: readonly Row[], o: SearchOptions = {}): Generator<void, Search> {
  const { base, alone, tested, low, plain } = yield* searchSingles(run, rows, o.limits ?? false)
  const out: Search = { base, alone, pairs: [], triples: [], lowest: new Map(), tested: { single: tested, pairs: 0, triples: 0 } }
  if (base.broke !== null || o.pairs === false) return out
  const left = alone.filter((a): a is Alone => a !== null && a.broke === null)
  function* worst(set: Row[], count: 'pairs' | 'triples'): Generator<void, Lethal | null> {
    let best: Lethal | null = null, low = Infinity, n = 0
    for (const events of schedules(set.map((b) => (day: number) => bad(b, day)))) {
      const r = run.run(events, run.state.flat)
      out.tested[count]++
      if (r.broke === null) { low = Math.min(low, r.min_room); continue }
      const next = { broke: r.broke, min_room: r.min_room }
      if ((!best || worse(next, best, events[0].day, best.events[0].day)) && minimal(run, events)) {
        best = { ...next, rows: events.map((e) => e.row), events: events.map((e) => ({ ...e })) }
        if (o.first) return best
      }
      if (++n % 64 === 0) yield
    }
    if (!best && set.length === 2) out.lowest.set(pairKey(set[0].index, set[1].index), low)
    return best
  }
  const lethal = new Set<number>()
  for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) {
    const a = left[i], b = left[j]
    if (o.stop !== undefined && out.pairs.length >= o.stop) return out
    if (impossible(rows[a.row], rows[b.row])) continue
    if (o.skip !== undefined && apart(low[a.row]!, low[b.row]!, plain, o.skip)) continue
    const best = yield* worst([rows[a.row], rows[b.row]], 'pairs')
    if (best) { out.pairs.push(best); lethal.add(pairKey(a.row, b.row)) }
    yield
  }
  const single = alone.some((a) => a?.broke != null)
  if (o.triples && !single && !out.pairs.length) {
    const short = [...left].sort((a, b) => a.min_room - b.min_room || a.row - b.row).slice(0, 12)
    for (let i = 0; i < short.length; i++) for (let j = i + 1; j < short.length; j++) for (let k = j + 1; k < short.length; k++) {
      const [a, b, c] = [short[i].row, short[j].row, short[k].row]
      if (o.first && out.triples.length) return out
      if (impossible(rows[a], rows[b]) || impossible(rows[a], rows[c]) || impossible(rows[b], rows[c])) continue
      if (o.skipThree !== undefined && low[a]!.every((v, m) => v + low[b]![m] + low[c]![m] - 2 * plain[m] > 2 * o.skipThree!)) continue
      const best = yield* worst([rows[short[i].row], rows[short[j].row], rows[short[k].row]], 'triples')
      if (best) out.triples.push(best)
      yield
    }
  }
  return out
}
