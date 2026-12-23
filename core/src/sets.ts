// The search with no luck: which blows, alone or together, bring the company down. First the calendar of `reverse` of the engine (ENGINE_SPEC sections 6, 8
// and 9), over the rows of core/src/library.ts, with its order and its ties: tests/engine.test.ts checks both against each other. Then, for what gets through
// on that calendar, the days around its worst ones, until nothing worsens (`refine`). It is a search and not a proof: what it does not find is said as «none
// found on the dates tried».
// Two shortcuts of its own: triples only when nothing smaller breaks it, and, while plans are being looked for, pairs that cannot break it are skipped.

import type { Simulation } from '../../engine/src/types.ts'
import { prepare, type Runner, type State } from './model.ts'
import { impossible, type Row } from './library.ts'
import { bad, type Played } from './draw.ts'

export interface Outcome { broke: number | null; min_room: number }
export interface Alone extends Outcome { row: number; event: Played; breaks_at: number | null; breaks_day: number }
export interface Lethal extends Outcome { rows: number[]; events: Played[]; broke: number }
export interface Search { base: Outcome; alone: (Alone | null)[]; pairs: Lethal[]; triples: Lethal[]; lowest: Map<number, number>; tested: { single: number; pairs: number; triples: number } }

export const pairKey = (a: number, b: number) => (Math.max(a, b) << 12) | Math.min(a, b)
const cutOff = (s: Simulation): Outcome => ({ broke: s.broke, min_room: s.min_room })

/** ENGINE_SPEC 13.8. Starts and gaps are tried earliest first, and of two rooms that differ by rounding the first one stays. */
export const lower = (room: number, best: number, revenue: number): boolean => best === Infinity ? room < best : room < best - 1e-9 * Math.max(Math.abs(best), revenue)
export function worse(next: Outcome, best: Outcome, revenue: number): boolean {
  if (next.broke !== best.broke) return (next.broke ?? Infinity) < (best.broke ?? Infinity)
  return lower(next.min_room, best.min_room, revenue)
}

export const active = (b: Row) => !b.off && (b.r > 0 || !b.in_years)

/** The dates of the search: every 15 days, and the paydays, when wages, rent and loans go out. */
export const DATES: readonly number[] = [...new Set([...Array.from({ length: 25 }, (_, i) => 15 * i), ...Array.from({ length: 12 }, (_, i) => 30 * i + 29)])].sort((a, b) => a - b)
const TRIED = new Set(DATES)

/** One blow alone, on every date of `starts`: its worst one and the least room of each day over all of them. The triangle, the plans and the referee of the AI
 *  ask here, so that none has a calendar of its own. */
export function single(run: Runner, b: Row, starts: readonly number[] = DATES, limits = false): { alone: Alone; low: Float64Array } {
  const probe = [bad(b, starts[0])], first = run.run(probe, run.state.flat), left = new Float64Array(365).fill(Infinity), revenue = run.state.company.revenue_per_day
  let event = { ...probe[0] }, best = cutOff(first)
  run.lower(first, left)
  for (const day of starts.slice(1)) {
    probe[0].day = day
    const sim = run.run(probe, run.state.flat), next = cutOff(sim)
    run.lower(sim, left)
    if (worse(next, best, revenue)) { event = { ...probe[0] }; best = next }
  }
  const size = limits ? limit(run, b, event, best.broke !== null, starts) : null
  return { alone: { row: b.index, event, ...best, breaks_at: size ? size.at : null, breaks_day: size ? size.day : event.day }, low: left }
}
/** The least room of each day with no blow. */
export function plainOf(run: Runner): { base: Outcome; plain: Float64Array } { const none = run.run([], run.state.flat), plain = new Float64Array(365).fill(Infinity); run.lower(none, plain); return { base: cutOff(none), plain } }

export function* searchSingles(run: Runner, rows: readonly Row[], limits: boolean, fine = false): Generator<void, { base: Outcome; alone: (Alone | null)[]; tested: number; low: (Float64Array | null)[]; plain: Float64Array }> {
  const { base, plain } = plainOf(run), alone: (Alone | null)[] = [], low: (Float64Array | null)[] = [], starts = fine ? DATES : [0, ...GRID]
  let tested = 0
  for (const b of rows) {
    if (!active(b)) { alone.push(null); low.push(null); continue }
    const one = single(run, b, starts, limits)
    tested += starts.length
    low.push(one.low); alone.push(one.alone)
    yield
  }
  return { base, alone, tested, low, plain }
}

/** The smallest size, length or share that breaks it on its worst day; when the largest does not on that day, on the first day on which it does. null: on none. */
function limit(run: Runner, b: Row, worst: Played, breaks: boolean, starts: readonly number[]): { at: number; day: number } | null {
  if (!b.dial) return null
  const max = b.dial === 'size' ? b.size.max : b.dial === 'duration' ? 365 : 1, whole = b.dial === 'duration'
  const probe = [{ ...worst, day: worst.day }]
  const tries = (v: number) => { probe[0][b.dial!] = whole ? Math.round(v) : v; return run.run(probe, run.state.flat).broke !== null }
  if (tries(0)) return { at: 0, day: worst.day }
  let lo = 0, hi = breaks ? worst[b.dial] : max
  if (!breaks) {
    if (hi <= worst[b.dial]) return null
    if (!tries(hi)) { const day = starts.find((d) => { if (d === worst.day) return false; probe[0].day = d; return tries(hi) }); if (day === undefined) return null; probe[0].day = day }
    lo = worst[b.dial]
  }
  for (let i = 0; i < (whole ? 10 : 24) && (!whole || hi - lo > 1); i++) { const mid = whole ? Math.round((lo + hi) / 2) : lo + (hi - lo) / 2; if (tries(mid)) hi = mid; else lo = mid }
  return { at: hi, day: probe[0].day }
}

const STARTS = [0, 60, 120, 180, 240, 300], GAPS = [0, 30, 60, 90], GRID = Array.from({ length: 11 }, (_, i) => 30 * (i + 1))
/** Every schedule of a set: each blow first in turn, the others 0 to 90 days after it. In the order of ENGINE_SPEC 13.8, with the blows given by index:
 *  earliest start, smallest gaps, then which one goes first. */
export function schedules(make: readonly ((day: number) => Played)[]): Played[][] {
  const rows = make
  const out: Played[][] = [], seen = new Set<string>()
  const orders = rows.length === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [1, 0, 2], [2, 0, 1]]
  for (const s of STARTS) for (const g of GAPS) for (const h of rows.length === 3 ? GAPS : [0]) for (const o of orders) {
    const days = new Array<number>(rows.length)
    days[o[0]] = s; days[o[1]] = s + g; if (rows.length === 3) days[o[2]] = s + h
    if (days.some((d) => d >= 365)) continue
    const key = days.join()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(make.map((f, i) => f(days[i])).sort((a, b) => a.day - b.day))
  }
  return out
}

function minimal(run: Runner, events: Played[]): boolean {
  if (events.some((e) => (e.day > 330 || e.day % 30) && !TRIED.has(e.day) && run.run([e], run.state.flat).broke !== null)) return false
  if (events.some((e) => e.day > 330 && run.run([e], run.state.flat).broke !== null)) return false
  if (events.length === 3) for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) {
    const a = events[i], b = events[j]
    if (a.day <= 300 && a.day % 60 === 0 && b.day - a.day <= 90) continue
    if (run.run([a, b], run.state.flat).broke !== null) return false
  }
  return true
}

/** The dates of a pair are looked at more closely unless, adding up what each blow takes alone on its worst dates, more than this many days of sales are
 *  left. In 66 companies, 81 pairs of 6,676 broke only on the finer dates, and that sum was at least four days of sales short in every one. */
export const NEAR = 10
/** Sets of three whose dates are looked at more closely. */
export const CLOSE = 20
export interface SearchOptions { limits?: boolean; first?: boolean; skip?: number; skipThree?: number; triples?: boolean; pairs?: boolean; stop?: number; refine?: boolean; reach?: number }
/** first: stop at the first schedule that breaks (which sets, not their worst day), and at the first set of three. skip: a pair is not tried when the room it would leave at the end
 *  of every month, adding up the most that each blow takes alone by then, is over this amount. pairs: false = one blow at a time. stop: enough after this many pairs that break it.
 *  refine: after the calendar, the dates around the worst ones, for the pairs that can come close (NEAR). reach: another margin; Infinity = every pair. */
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

/** What the search of a set gives: the schedule that breaks it first or, if none does, the one that leaves least room. */
export interface Worst { lethal: Lethal | null; events: Played[]; low: number }
/** From the schedule that leaves least money: each blow, or all of them, moved to the dates around, while that leaves less. Every date it can reach was
 *  tried with each blow alone, so a pair that breaks here is a pair. */
export function around(run: Runner, set: Row[], from: Played[], least: number, tried: () => void = () => {}): Worst {
  const revenue = run.state.company.revenue_per_day, days = set.map((b) => from.find((e) => e.row === b.index)!.day), seen = new Set([days.join()]), step = (d: number, by: number) => by === 0 ? Math.min(...DATES.filter((v) => v > d && v % 30 === 29), 1e9) : by === 1 ? Math.max(...DATES.filter((v) => v < d && v % 30 === 29), -1) : d + by
  let now = days, low = least, worst = from
  for (;;) {
    let next: number[] | null = null
    const tries: number[][] = []
    for (const by of [-30, -15, 15, 30, 0, 1]) { for (let i = 0; i < set.length; i++) tries.push(now.map((d, j) => i === j ? step(d, by) : d)); tries.push(now.map((d) => step(d, by))) }
    for (const t of tries) {
      const key = t.join()
      if (seen.has(key) || t.some((d) => d < 0 || d > 364 || !TRIED.has(d))) continue
      seen.add(key)
      const events = set.map((b, i) => bad(b, t[i])).sort((a, b) => a.day - b.day), sim = run.run(events, run.state.flat)
      tried()
      if (sim.broke !== null) { if (!minimal(run, events)) continue; return { lethal: { broke: sim.broke, min_room: sim.min_room, rows: events.map((e) => e.row), events }, events, low: sim.min_room } }
      if (lower(sim.min_room, low, revenue)) { low = sim.min_room; next = t; worst = events }
    }
    if (!next) return { lethal: null, events: worst, low }
    now = next
  }
}
/** Blows that come together (given by index), on the calendar. first: enough with the first schedule that breaks. */
function* calendar(run: Runner, set: Row[], first: boolean, tried: () => void): Generator<void, Worst> {
  const revenue = run.state.company.revenue_per_day
  let best: Lethal | null = null, low = Infinity, n = 0, least: Played[] = []
  for (const events of schedules(set.map((b) => (day: number) => bad(b, day)))) {
    const r = run.run(events, run.state.flat)
    tried()
    if (r.broke === null) { if (lower(r.min_room, low, revenue)) { low = r.min_room; least = events } continue }
    const next = { broke: r.broke, min_room: r.min_room }
    if ((!best || worse(next, best, revenue)) && minimal(run, events)) {
      best = { ...next, rows: events.map((e) => e.row), events: events.map((e) => ({ ...e })) }
      if (first) break
    }
    if (++n % 64 === 0) yield
  }
  return best ? { lethal: best, events: best.events, low: best.min_room } : { lethal: null, events: least, low }
}
/** A pair, whole: the calendar and, if it gets through, the dates around its worst ones when it can come close (`reach`, see NEAR). `low`: what `single`
 *  gave of each one; `fine`: false = the calendar only. */
export function* pairOf(run: Runner, set: [Row, Row], low: [Float64Array, Float64Array], plain: Float64Array, o: { fine?: boolean; first?: boolean; reach?: number; tried?: () => void } = {}): Generator<void, Worst> {
  const tried = o.tried ?? (() => {}), w = yield* calendar(run, set, o.first ?? false, tried)
  return w.lethal || !(o.fine ?? true) || !w.events.length || apart(low[0], low[1], plain, o.reach ?? NEAR * run.state.company.revenue_per_day) ? w : around(run, set, w.events, w.low, tried)
}

/** What the whole grid says of a pair: its worst dates of the 37 x 37 and, there, the day on which cash runs out or the least room. a < b, by index. */
export interface Cell { a: number; b: number; days: [number, number]; broke: number | null; min_room: number }
/** A piece of the grid, made of plain data: whoever runs it needs neither the company nor the sales. `first`: enough with the first dates that break. */
export interface GridTask { state: State; pairs: [number, number][]; first?: boolean }

/** Two blows on every combination of the 37 dates, both orders. In the order of ENGINE_SPEC 13.8: earliest start, smallest gap, the lower index first. */
export function gridPair(run: Runner, a: Row, b: Row, first = false): Cell {
  const { flat } = run.state, revenue = run.state.company.revenue_per_day, A = DATES.map((d) => bad(a, d)), B = DATES.map((d) => bad(b, d)), n = DATES.length
  let best: Outcome | null = null, days: [number, number] = [0, 0]
  const on = (i: number, j: number): boolean => {
    const s = run.run(i <= j ? [A[i], B[j]] : [B[j], A[i]], flat)
    if (best && !(s.broke !== best.broke ? (s.broke ?? Infinity) < (best.broke ?? Infinity) : lower(s.min_room, best.min_room, revenue))) return false
    best = { broke: s.broke, min_room: s.min_room }; days = [DATES[i], DATES[j]]
    return first && s.broke !== null
  }
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) if (on(i, j) || (j > i && on(j, i))) i = j = n
  return { a: a.index, b: b.index, days, broke: best!.broke, min_room: best!.min_room }
}
export function gridTask(t: GridTask): Cell[] {
  const run = prepare(t.state, { fixedSales: true })
  run.run([], t.state.flat)                             // the engine keeps the start of the year without blows
  return t.pairs.map(([a, b]) => gridPair(run, t.state.rows[a], t.state.rows[b], t.first))
}
/** The pairs of a state that the grid has to try: both blows are possible, they can come together, and neither is enough alone. */
export function pairsToTry(state: State, alone: Search['alone']): [number, number][] {
  const live = state.rows.filter((b) => active(b) && alone[b.index]?.broke === null), out: [number, number][] = []
  for (let j = 1; j < live.length; j++) for (let i = 0; i < j; i++) if (!impossible(live[i], live[j])) out.push([live[i].index, live[j].index])
  return out
}
/** The first round with what the grid found in the place of its pairs. */
export function withGrid(found: Search, rows: readonly Row[], cells: readonly Cell[]): Search {
  const out: Search = { ...found, pairs: [], triples: [], lowest: new Map(), tested: { ...found.tested, pairs: cells.length * DATES.length ** 2 } }
  for (const c of cells) if (c.broke === null) out.lowest.set(pairKey(c.a, c.b), c.min_room); else { const events = [bad(rows[c.a], c.days[0]), bad(rows[c.b], c.days[1])].sort((x, y) => x.day - y.day); out.pairs.push({ broke: c.broke, min_room: c.min_room, rows: events.map((e) => e.row), events }) }
  if (!out.pairs.length) out.triples = found.triples
  return out
}

export function* search(run: Runner, rows: readonly Row[], o: SearchOptions = {}): Generator<void, Search> {
  const fine = o.refine ?? false, { base, alone, tested, low, plain } = yield* searchSingles(run, rows, o.limits ?? false, fine)
  const out: Search = { base, alone, pairs: [], triples: [], lowest: new Map(), tested: { single: tested, pairs: 0, triples: 0 } }
  if (base.broke !== null || o.pairs === false) return out
  const left = alone.filter((a): a is Alone => a !== null && a.broke === null)
  const lethal = new Set<number>(), close: { set: Row[]; least: Played[]; low: number }[] = []
  for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) {
    const a = left[i], b = left[j]
    if (o.stop !== undefined && out.pairs.length >= o.stop) return out
    if (impossible(rows[a.row], rows[b.row])) continue
    if (o.skip !== undefined && apart(low[a.row]!, low[b.row]!, plain, o.skip)) continue
    const { lethal: best, low: room } = yield* pairOf(run, [rows[a.row], rows[b.row]], [low[a.row]!, low[b.row]!], plain, { fine, first: o.first, reach: o.reach, tried: () => { out.tested.pairs++ } })
    if (best) { out.pairs.push(best); lethal.add(pairKey(a.row, b.row)) } else if (room < Infinity) out.lowest.set(pairKey(a.row, b.row), room)
    yield
  }
  const three = () => { out.tested.triples++ }
  if (o.triples && !alone.some((a) => a?.broke != null) && !out.pairs.length) {
    const short = [...left].sort((a, b) => a.min_room - b.min_room || a.row - b.row).slice(0, 12)
    for (let i = 0; i < short.length; i++) for (let j = i + 1; j < short.length; j++) for (let k = j + 1; k < short.length; k++) {
      const [a, b, c] = [short[i].row, short[j].row, short[k].row]
      if (o.first && out.triples.length) return out
      if (impossible(rows[a], rows[b]) || impossible(rows[a], rows[c]) || impossible(rows[b], rows[c])) continue
      if (o.skipThree !== undefined && low[a]!.every((v, m) => v + low[b]![m] + low[c]![m] - 2 * plain[m] > 2 * o.skipThree!)) continue
      const set = [a, b, c].sort((x, y) => x - y).map((v) => rows[v]), w = yield* calendar(run, set, o.first ?? false, three)
      if (w.lethal) out.triples.push(w.lethal); else if (w.events.length) close.push({ set, least: w.events, low: w.low })
      yield
    }
    // Sets of three: the dates around only for the ones that leave least money.
    if (fine && !out.triples.length) for (const t of close.sort((a, b) => a.low - b.low).slice(0, CLOSE)) { const more = around(run, t.set, t.least, t.low, three); if (more.lethal) { out.triples.push(more.lethal); if (o.first) break } yield }
  }
  return out
}
