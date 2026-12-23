// runStressTest: everything the page shows, each part as soon as it is ready. The contract is types.ts.

import type {
  AverageYear, BlowAlone, BlowInfo, BlowsNeeded, BreakingSet, Bridge, Company, Context, Counts, ExampleYear, Filled, Hole, KeptApart, LeftOut, Options, PairCell, Part, Plan, PlanItem, PlayedBlow, Plans, Progress, ProtectionInfo, RandomYears, Range, Sensitivity, Settings, StressResult, Why, YearsChunk, ExtraBlow,
} from './types.ts'
import { CancelledError } from './types.ts'
import { validateCompany } from '../../engine/src/types.ts'
import { u } from '../../engine/src/rng.ts'
import { H, POINTS, STEP, forDays, holeOf, prepare, start, type Runner, type State } from './model.ts'
import { buildPaths, seasonOf, type SalesPaths } from './sales.ts'
import { CRISIS, aim, impossible, regionOf, sizeClass, type Row } from './library.ts'
import { bad, createDraw, throwLuck, type Luck, type Played } from './draw.ts'
import { CLOSE, DATES, active, pairKey, pairsOut, search, type Search } from './sets.ts'
import { offers as offersFor, PROTECTIONS } from './protections.ts'
import { CEILING, Workshop, frontier, skipOver, tryYears, unbroken, type Base, type Choice } from './plans.ts'
import { phrase, sentence, tell } from './story.ts'
import { accountsOf, complete } from './complete.ts'
import { repairOf } from './repair.ts'
import { dateOf, list, moneyIn, onceIn, percent, upper, word } from './format.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }

const SHOWN = 6                                        // plans on the slider, the marks apart
const ALL: Part[] = ['average', 'years', 'range', 'blows', 'plans', 'why']
type Steps<T> = Generator<void, T>
const pause = function* <T>(g: Generator<unknown, T>): Steps<T> { let n = g.next(); while (!n.done) { yield; n = g.next() } return n.value }

/** A company, its blows and its luck, ready for any question. */
export interface Case { given: { company: Company; context: Context }; company: Company; context: Context; filled: Filled[]; options: Options; state: State; rows: Row[]; infos: BlowInfo[]; left_out: LeftOut[]; paths: SalesPaths; settings: Settings; names: (string | undefined)[] }

/** What the engine cannot run, said before it starts. */
function sane(c: Company): void {
  if (!(c.revenue_per_day > 0)) throw new RangeError('Say how much the company sells: without sales there is nothing to simulate.')
  if (!/^[A-Z]{3}$/.test(c.currency)) throw new RangeError('Choose the currency of the company.')
  const amounts = [c.cash, c.revenue_per_day, c.payroll_month, c.rent_month, c.other_fixed_month, c.owner_month, c.tax_month, c.line?.limit, c.line?.drawn, ...(c.loans ?? []).flatMap((l) => [l.balance, l.payment_month]), ...(c.scheduled ?? []).map((q) => q.amount)]
  if (amounts.some((v) => typeof v === 'number' && Math.abs(v) > 1e15)) throw new RangeError('An amount is too large. Look for zeros too many.')
}
export function open(company: Company, context: Context = {}, options: Options = {}): Case {
  sane(company)
  validateCompany(company)
  const many = options.years ?? 10000
  if (!Number.isSafeInteger(many) || many < 1 || many > 200000) throw new RangeError('The number of simulated years has to be between 1 and 200,000.')
  const o = options, common = (SECTORS.sectors as Record<string, { season: { typical: number[] } }>)[company.sector]?.season.typical
  const { company: c, context: x, filled } = complete(o.history ? { ...company, season: seasonOf(o.history, common ?? company.season) } : company, context)
  const crisis = o.crisis ? Math.min(0.999, Math.max(0, o.crisis.per_year ?? CRISIS.per_year)) : 0, on = o.sales ? crisis : 0
  const paths = buildPaths(c, { lib: o.sales, history: o.history, seed: o.seed ?? 1, crisis, trend: o.trend ?? 0 })
  const { rows, infos, left_out } = aim(c, x, o, paths.fall)
  const settings: Settings = {
    days: 365, step: STEP, points: POINTS, years: o.years ?? 10000, seed: o.seed ?? 1, grace_days: 10, links: o.links ?? 'all', frequency: o.frequency ?? 'by-company', crisis_per_year: on,
    costs_note: 'When cash runs short, costs are cut once, days later. Wages, only as far as there is less work, with what is known that day: a blow that comes later does not make that cut larger, which can be a little pessimistic.',
    crisis_note: on > 0 ? `One year in ${Math.round(1 / on)} is like 2020.` : 'Years like 2020 are not among them.', regain: { part: Math.min(1, Math.max(0, o.regain?.part ?? 0)), days: Math.max(1, Math.round(o.regain?.days ?? 365)) },
    sales_from: paths.from, sales_note: paths.note, start_date: dateOf(c.start_day, 0), size: sizeClass(x), region: regionOf(c, x),
  }
  return { given: { company, context }, company: c, context: x, filled, options, state: start(c, rows, o.trend ?? 0, x.equipment_year ?? 0), rows, infos, left_out, paths, settings, names: rows.map((_, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

/** The same company with one more accepted blow, last in the library as when the page adds it. The rest is not worked out again. */
export function withBlow(k: Case, blow: ExtraBlow): Case {
  const options = { ...k.options, extra_blows: [...(k.options.extra_blows ?? []).filter((b) => b.id !== blow.id), blow] }, { rows, infos, left_out } = aim(k.company, k.context, options, k.paths.fall)
  return { ...k, options, state: start(k.company, rows, options.trend ?? 0, k.context.equipment_year ?? 0), rows, infos, left_out, names: rows.map((_, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

const lowest = (m: Float32Array): [number, number] => { let k = 0; for (let t = 1; t < m.length; t++) if (m[t] < m[k]) k = t; return [m[k], k] }
const daily = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { const sim = r.run(events, sales), m = new Float32Array(H); r.money(events, sales, sim, m); return { sim, money: m } }
const shown = (c: Company, e: Played): PlayedBlow => ({ blow: e.row, day: e.day, date: dateOf(c.start_day, e.day), size: e.size, duration: e.duration, share: e.share, ...(e.also ? { also: { type: e.also.type, target: e.also.target, day: e.day + e.also.later, date: dateOf(c.start_day, e.day + e.also.later), size: e.also.size, duration: e.also.duration, share: e.also.share } } : {}) })
const played = (rows: readonly Row[], blow: number, day: number): Played => { const b = rows[blow]; if (!b) throw new RangeError('Unknown blow'); return bad(b, day) }

// ------------------------------------------------------------------------------------------------- average

export function averageYear(k: Case): AverageYear {
  // One run to the end of the year: the line, the lowest point, the hole and the result are the same ledger.
  const { sim, money: m } = daily(prepare(k.state, { keep: true }), [], k.state.flat), c = k.company, long = new Float64Array(37).fill(k.state.flat[0])
  if (!sim.cash.every(Number.isFinite)) throw new RangeError('The figures of the company give no result: look for zeros too many, or too few.')
  const cash = Float32Array.from(sim.cash), drawn = Float32Array.from(sim.drawn), [low, day] = lowest(m), money = moneyIn(c.currency), date = (d: number) => dateOf(c.start_day, d), whole = holeOf(c, sim), hole = whole.days ? whole : null, bridge = hole && hole.recovers !== null ? bridgeOf(c, hole, sim.reacted) : null
  const { broke } = sim, result = whole.ends_with - (c.cash - c.line.drawn), when = broke === null ? null : date(broke), three = (co: Company) => prepare(start(co, k.rows, k.options.trend ?? 0, k.context.equipment_year ?? 0), { days: 1095 }).run([], long)
  const later = broke === null ? three(c).broke : null, accounts = accountsOf(c, k.context), repair = repairOf(c, accounts, broke, three)
  const ends = later ? `it gets through this year, but cash runs out in about ${Math.round(later / 30.4375)} months` : result >= 0 ? 'it gets through the year and ends with more money than it started' : 'it gets through the year, but ends with less money than it started'
  return {
    ran_out: broke, ran_out_date: when, later, money: m, cash, drawn, lowest: low, lowest_day: day, yearly_result: result, accounts, repair, hole, bridge,
    text: broke === null ? `If nothing changes, ${ends}.${hole ? ` It is short of up to ${money(hole.deepest)} ${forDays(hole)}, from ${hole.from_date}: fewer than ten in a row.` : ''}`
      : !hole || hole.recovers === null ? `If nothing changes, cash runs out on ${when}.`
      : repair ? `If nothing changes, cash runs out on ${when}: ${money(hole.deepest)} is missing at worst, ${forDays(hole)}. The owners stop being paid, costs are cut and it recovers, from ${hole.recovers_date}. The business still does not pay for itself.`
      : `If nothing changes, it earns money over the year but runs short on ${when}: ${money(hole.deepest)} is missing at worst, ${forDays(hole)}. Then it recovers, from ${hole.recovers_date}.`,
  }
}

// --------------------------------------------------------------------------------------------- random years

/** Whether the sales of a year were a tenth under normal, or worse, as a whole. */
const fellIn = (sales: Float64Array) => { let s = 0; for (const v of sales) s += v; return s / sales.length <= 0.9 ? 1 : 0 }

/** The largest part of the wages that would be cut on any day of a year: a plan can bring the day of the reaction forward, or put it off. */
const mostCut = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { let most = 0; if (!(r.state.company.can_cut.payroll > 0)) return 0; for (let m = 0; m < 12; m++) most = Math.max(most, r.cutOf(events, sales, Math.min(H - 1, Math.floor(30.4375 * (m + 1))))); return most }

export function* randomYears(k: Case, luck: Luck, chunk?: (c: YearsChunk) => void, state = k.state): Steps<{ years: RandomYears; base: Base }> {
  const n = k.settings.years, r = prepare(state), after = prepare(state, { keep: true }), draw = createDraw(state.rows, luck), sales = new Float64Array(12)
  const all = new Float32Array(n * POINTS), ran_out = new Int16Array(n).fill(-1), recovers = new Uint8Array(n), room = new Float32Array(n), cut = new Uint8Array(n), fire = new Float32Array(n), gain = new Float32Array(n), go = new Float32Array(n), fell = new Uint8Array(n), events: Base['events'] = new Array(n)
  const quiet = new Map<number, number>(), examples: ExampleYear[] = [], hist: number[] = []
  let got = 0, sent = 0, passing = 0
  const send = (to: number) => { if (chunk && to > sent) { chunk({ from: sent, count: to - sent, money: all.slice(sent * POINTS, to * POINTS), ran_out: ran_out.slice(sent, to), done: to, total: n, got_through: got }); sent = to } }
  for (let p = 0; p < n; p++) {
    const i = k.paths.fill(p, sales), found = draw(p, k.paths.slump(sales), k.paths.crisisDay(p))
    fell[p] = fellIn(sales); events[p] = found.length ? found : null; hist[found.length] = (hist[found.length] ?? 0) + 1
    const same = found.length || i < 0 ? undefined : quiet.get(i)
    if (same !== undefined && p >= 60) { all.copyWithin(p * POINTS, same * POINTS, (same + 1) * POINTS); ran_out[p] = ran_out[same]; recovers[p] = recovers[same]; room[p] = room[same]; cut[p] = cut[same]; fire[p] = fire[same]; go[p] = go[same]; gain[p] = gain[same] }     // same sales, no blow: the same year
    else {
      const sim = r.run(found, sales)
      r.money(found, sales, sim, all, p * POINTS, STEP)
      room[p] = sim.min_room; cut[p] = sim.reacted === null ? 0 : 1; const most = k.company.payroll_month * mostCut(r, found, sales); fire[p] = go[p] = most
      if (sim.reacted !== null && sim.broke === null) {
        const part = sim.payroll_cut!
        gain[p] = most
        // Brought forward, the cut is decided when less is known and can be smaller: the wages it saves are at stake too.
        let wages = go[p] = sim.cuts.length === 1 && sim.cuts[0].back === null ? Math.max(0, most - k.company.payroll_month * part) : most
        for (const c of sim.cuts) for (let d = c.from - c.from % 30 + 29; d < (c.back ?? H); d += 30) { const all_ = r.savings(found, sales, d, part); gain[p] += all_; wages += all_ - r.savings(found, sales, d, 0) }
        fire[p] = wages
      }
      const { broke } = sim
      if (p < 60) { const m = new Float32Array(H); r.money(found, sales, sim, m); examples.push({ year: p, ran_out: broke, events: found.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), money: m }) }
      if (broke !== null) { ran_out[p] = broke; const day = after.run(found, sales).recovered; recovers[p] = day !== null && day !== undefined && day < H ? 1 : 0 }
      if (!found.length && i >= 0 && same === undefined) quiet.set(i, p)
    }
    if (ran_out[p] < 0) got++; else passing += recovers[p]
    if (p % 32 === 31) yield
    if (p + 1 === 200 || (p + 1) % 500 === 0) send(p + 1)
  }
  send(n)
  const left = new Float32Array(H), days = new Float64Array(H)
  for (let p = 0; p < n; p++) if (ran_out[p] >= 0) days[ran_out[p]]++
  let out = 0, median: number | null = null
  for (let t = 0; t < H; t++) { out += days[t]; left[t] = (n - out) / n; if (median === null && n > got && out * 2 >= n - got) median = t }
  const bands = { days: Int16Array.from({ length: POINTS }, (_, i) => i * STEP), p5: new Float32Array(POINTS), p25: new Float32Array(POINTS), p50: new Float32Array(POINTS), p75: new Float32Array(POINTS), p95: new Float32Array(POINTS) }
  const column = new Float32Array(n)
  for (let i = 0; i < POINTS; i++) {
    for (let p = 0; p < n; p++) column[p] = all[p * POINTS + i]
    column.sort()
    const at = (q: number) => { const v = q * (n - 1), a = Math.floor(v); return column[a] + (v - a) * ((column[a + 1] ?? column[a]) - column[a]) }
    bands.p5[i] = at(0.05); bands.p25[i] = at(0.25); bands.p50[i] = at(0.5); bands.p75[i] = at(0.75); bands.p95[i] = at(0.95)
    if (i % 8 === 7) yield
  }
  return {
    years: { n, got_through: got, of_100: hundred(got, n), recovers, passing, money: all, ran_out, still_going: left, bands, median_day: median, examples, blows_per_year: Float32Array.from({ length: hist.length }, (_, i) => (hist[i] ?? 0) / n) },
    base: { n, ran_out, room, cut, fire, go, gain, fell, events },
  }
}
/** 9,990 of 10,000 is not «100 of 100», and 3 of 10,000 is not «0 of 100». */
export const hundred = (got: number, n: number) => got === n ? 100 : got === 0 ? 0 : Math.min(99, Math.max(1, Math.round(got / n * 100)))

/** A12. The same luck with every blow at its low and at its high yearly chance. */
export function* rangeOf(k: Case, luck: Luck, got: number): Steps<Range> {
  const n = k.settings.years, one = function* (frequency: 'low' | 'high'): Steps<number> {
    const o = open(k.given.company, k.given.context, { ...k.options, frequency }), r = prepare(o.state), draw = createDraw(o.rows, luck), sales = new Float64Array(12), quiet = new Map<number, number>()
    let ok = 0
    for (let p = 0; p < n; p++) {
      const i = o.paths.fill(p, sales), events = draw(p, o.paths.slump(sales), o.paths.crisisDay(p))
      let v = events.length || i < 0 ? undefined : quiet.get(i)
      if (v === undefined) { v = r.run(events, sales).broke === null ? 1 : 0; if (!events.length && i >= 0) quiet.set(i, v) }
      ok += v
      if (p % 64 === 63) yield
    }
    return ok
  }
  const kind = yield* one('low'), hard = yield* one('high'), of_100: [number, number] = [hundred(Math.min(kind, hard, got), n), hundred(Math.max(kind, hard, got), n)]
  return { low: kind, high: hard, of_100, n, text: of_100[0] === of_100[1] ? `${hundred(got, n)}, also with the low and with the high chances` : `${hundred(got, n)}, between ${of_100[0]} and ${of_100[1]}` }
}

// ------------------------------------------------------------------------------------------------- blows

/** Years in which a blow came. «Sales fall» = the sales of the whole year were a tenth under normal, or worse. */
const cameIn = (base: Base, rows: readonly Row[], p: number): number[] => {
  const out = [...new Set((base.events[p] ?? []).map((e) => e.row))]
  if (base.fell[p]) { const f = rows.findIndex((b) => b.type === 'demand_fall' && !b.in_years); if (f >= 0) out.push(f) }
  return out
}
export function countsOf(k: Case, base: Base): Counts {
  const m = k.rows.length, came = new Int32Array(m), ran_out = new Int32Array(m), pair_came = new Int32Array(m * m), pair_ran_out = new Int32Array(m * m)
  for (let p = 0; p < base.n; p++) {
    const list = cameIn(base, k.rows, p), out = base.ran_out[p] >= 0 ? 1 : 0
    for (const a of list) { came[a]++; ran_out[a] += out; for (const b of list) if (a !== b) { pair_came[a * m + b]++; pair_ran_out[a * m + b] += out } }
  }
  return { n: base.n, came, ran_out, pair_came, pair_ran_out }
}

/** The full story of a set of blows on given days. `came`: years of the random ones in which all of them came. */
export function playSet(k: Case, state: State, events: Played[], came = 0, came_of = 0): BreakingSet {
  const r = prepare(state, { keep: true }), { sim, money: m } = daily(r, events, state.flat), names = events.map((e) => k.names[e.row]), c = k.company, money = moneyIn(c.currency), { broke, reacted } = sim
  const hole = holeOf(c, sim), first = events.length ? events[0].day : 0, story = tell(r, k.context, events, sim, m, names, hole), text = sentence(r, k.context, events, broke, names) + (hole.days ? ' ' + hole.text : '')
  return {
    blows: events.map((e) => e.row), events: events.map((e) => shown(c, e)), ran_out: broke ?? -1, ran_out_date: broke === null ? '' : dateOf(c.start_day, broke), lasts: broke === null ? -1 : broke - first, came, came_of,
    hole, bridge: hole.recovers !== null ? bridgeOf(c, hole, reacted) : null, proposed_by_ai: names.some(Boolean), story, money: m,
    only: events.length < 2 ? [] : events.map((e, i) => {
      const o = daily(prepare(state, { keep: true }), [e], state.flat), [low, day] = lowest(o.money), back = o.sim.cuts[0]?.back ?? null
      return { blow: e.row, money: o.money, lowest: low, lowest_day: day, text: `Only this: ${phrase(state, k.context, e, names[i])}. Lowest point, ${money(low)} on ${dateOf(c.start_day, day)}.${o.sim.reacted !== null ? ` Costs are cut on ${dateOf(c.start_day, o.sim.reacted)}${back !== null ? `, and go back to normal on ${dateOf(c.start_day, back)}` : ''}.` : ''}` }
    }),
    text,
  }
}
/** Two significant figures, upwards. */
const roundUp = (x: number) => { if (!(x > 0)) return 0; const k = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.ceil(x / k) * k }
/** The bridge of a hole that passes: what is missing on the worst day and a tenth more, from the first day short to the day on which the company has
 *  money again without it. It counts on costs being cut on the same day as in the story: with money in the account an owner waits longer to cut. */
function bridgeOf(c: Company, hole: Hole, reacted: number | null): Bridge {
  const money = moneyIn(c.currency), amount = roundUp(hole.deepest * 1.1), days = hole.recovers! - hole.from
  return { amount, days, from_date: hole.from_date, to_date: hole.recovers_date!, text: `A bridge of ${money(amount)} from ${hole.from_date} to ${hole.recovers_date}: ${days} days. Agree it before, with the bank, with a large supplier or with the customer that owes you.${reacted !== null && reacted > hole.from ? ` It counts on cutting costs on ${dateOf(c.start_day, reacted)} all the same.` : ''}` }
}

export function* blowsNeeded(k: Case, base: Base | null): Steps<{ blows: BlowsNeeded; found: Search }> {
  const r = prepare(k.state, { fixedSales: true }), found = yield* pause(search(r, k.rows, { limits: true, triples: true, refine: true })), plain = prepare(k.state), n = base?.n ?? 0
  const came = new Int32Array(k.rows.length ** 2), triple = (rows: number[]) => { let v = 0; for (let p = 0; p < n; p++) { const l = cameIn(base!, k.rows, p); if (rows.every((b) => l.includes(b))) v++ } return v }
  if (base) for (let p = 0; p < n; p++) { const l = cameIn(base, k.rows, p); for (const a of l) for (const b of l) came[a * k.rows.length + b]++ }
  const alone: BlowAlone[] = []
  for (const b of k.rows) {
    const a = found.alone[b.index]
    if (!a) { alone.push({ blow: b.index, breaks: false, start: 0, ran_out: null, lasts: null, lowest: 0, lowest_day: 0, breaks_at: null, breaks_day: 0, breaks_at_text: null, money: new Float32Array(0) }); continue }
    const m = daily(plain, [a.event], k.state.flat).money, [low, day] = lowest(m)
    const size = found.base.broke === null ? from(b, a.breaks_at, k.company, (v) => plain.run([{ ...a.event, day: a.breaks_day, [b.dial!]: v }], k.state.flat).broke !== null) : null
    alone.push({ blow: b.index, breaks: a.broke !== null, start: a.event.day, ran_out: a.broke, lasts: a.broke === null ? null : a.broke - a.event.day, lowest: low, lowest_day: day, breaks_at: a.breaks_at, breaks_day: a.breaks_day, breaks_at_text: size && a.breaks_day !== a.event.day ? `${size}, starting on ${dateOf(k.company.start_day, a.breaks_day)}` : size, money: m })
    yield
  }
  const sets: BreakingSet[] = [], size = k.rows.length
  // A company that runs out with no blow has no smallest set: the empty one is enough.
  if (found.base.broke === null) for (const a of found.alone) if (a?.broke != null) sets.push(playSet(k, k.state, [a.event], came[a.row * size + a.row], n))
  for (const p of found.pairs) { sets.push(playSet(k, k.state, p.events, came[p.rows[0] * size + p.rows[1]], n)); yield }
  for (const p of found.triples) { sets.push(playSet(k, k.state, p.events, n ? triple(p.rows) : 0, n)); yield }
  // Smallest first; then the ones that came together in more of the random years; among equals, the one that lasts less.
  sets.sort((a, b) => a.blows.length - b.blows.length || b.came - a.came || a.lasts - b.lasts)
  const where = new Map(sets.flatMap((s, i) => s.blows.length === 2 ? [[pairKey(s.blows[0], s.blows[1]), i] as const] : []))
  const pairs: PairCell[] = [], live = k.rows.filter(active)
  for (let j = 1; j < live.length; j++) for (let i = 0; i < j; i++) {
    const a = live[i].index, b = live[j].index, s = where.get(pairKey(a, b)) ?? null, one = alone[a].breaks || alone[b].breaks || found.base.broke !== null, no = impossible(live[i], live[j])
    pairs.push({ a, b, state: no ? 'impossible' : s !== null ? 'breaks' : one ? 'one-is-enough' : 'gets-through', set: s, lowest: s === null && !one && !no ? found.lowest.get(pairKey(a, b)) ?? null : null })
  }
  const needed = (found.base.broke !== null ? 0 : sets.length ? sets[0].blows.length : 4) as BlowsNeeded['needed'], wanted = k.options.focus
  const text = ['With normal sales it runs out of cash without any blow.', 'With normal sales, one blow is enough to leave it without cash.', 'With normal sales it takes two blows to leave it without cash.', 'With normal sales it takes three blows to leave it without cash.', 'With normal sales, we found no set of up to three blows that leaves it without cash, on the dates tried.'][needed]
  const how = `Each blow at the size that one in ten goes over, or the closest to it that has a source, starting on ${DATES.length} days of the year: every 15 days and every payday. Pairs start on 6 days of the year, the second blow 0, 30, 60 or 90 days after the first, in both orders; then, for the pairs that can come close, both blows are moved to the days around the worst ones until nothing worsens.${needed > 2 ? ` Threes only among the 12 blows that leave least money, and the days around only for the ${CLOSE} sets that came closest.` : ''} It is a search, not a proof: other days could give other results.`
  return { blows: { needed, pairs_out: pairsOut(found, k.rows), how, text, alone, pairs, sets, main: sets.length ? Math.max(0, wanted ? sets.findIndex((s) => s.blows.length === wanted.length && s.blows.every((b) => wanted.includes(k.infos[b].key))) : 0) : null, tested: found.tested }, found }
}
/** From which size it breaks, rounded to the side that breaks and tried again with the figure that is printed. */
function from(b: Row, v: number | null, c: Company, breaks: (v: number) => boolean): string | null {
  if (v === null || !b.dial) return null
  if (v === 0) return 'at any size'
  const up = (x: number, step: number) => Math.ceil(x / step - 1e-9) * step, say = (shown_: number, text: string) => breaks(shown_) ? text : null
  switch (b.type) {
    case 'customer_late': { const d = Math.ceil(v); return say(d, `from ${d} days late`) }
    case 'lawsuit': { const m = roundUp(v * c.revenue_per_day); return say(m / c.revenue_per_day, `from ${moneyIn(c.currency)(m)}`) }
    case 'rates_up': { const d = up(v, 0.001); return say(d, `from ${(d * 100).toFixed(1)} points more`) }
    case 'demand_fall': { const d = up(v, 0.01); return say(d, `from ${percent(d)} less sales`) }
    case 'key_person': { const d = up(v, 0.01); return say(d, `from ${percent(d)} of sales`) }
    case 'credit_cut': { const d = up(v, 0.01); return say(d, `from ${percent(d)} of the line`) }
    case 'input_price': case 'currency': case 'staff_cost': { const d = up(v, 0.01); return say(d, `from ${percent(d)} dearer`) }
    default: { const d = Math.ceil(v); return say(d, `from ${d} days`) }
  }
}

// ------------------------------------------------------------------------------------------------- plans

const mainOf = (b: BlowsNeeded): BreakingSet | null => b.main === null ? null : b.sets[b.main]
/** A measure as it is inside this plan: its price and its amount with the others in place. */
const itemOf = (w: Workshop, choice: Choice, i: number): PlanItem => { const v = choice[i], o = w.offers[i], l = o.levels[v - 1], q = w.quotes(choice)[i]!; return { protection: o.entry.id, level: v, name: o.entry.name, price: q.price, price_next: q.price_next, what: q.what, amount: q.amount, monday: l.monday, talk_to: l.talk_to, limit: l.limit } }
const keptOf = (w: Workshop, choice: Choice): KeptApart | null => { for (let i = 0; i < choice.length; i++) if (choice[i]) { const k = w.offers[i].levels[choice[i] - 1].kept; if (k) return k } return null }
const SHORT: Record<string, string> = {
  cash_reserve: 'your own reserve', credit_line: 'a credit line', customer_cap: 'less weight of the largest customer', second_supplier: 'a second supplier', supplier_terms: 'more days to pay suppliers', faster_collection: 'getting paid sooner', credit_insurance: 'credit insurance',
  business_interruption: 'insurance for the days closed', cyber_cover: 'tested backups', price_contracts: 'fixed prices', variable_costs: 'costs that follow sales', cross_training: 'a trained second person', spare_equipment: 'a service contract for the key machine', second_channel: 'a second sales channel', liability_insurance: 'liability insurance',
}
type Words = { money: (x: number) => string; names: (items: PlanItem[]) => string; cost: (p: { price: number; kept_apart: KeptApart | null }) => string }
const wordsOf = (c: Company): Words => {
  const money = moneyIn(c.currency)
  return {
    money, names: (items) => list(items.map((t) => `${SHORT[t.protection] ?? t.name.toLowerCase()}${t.amount ? ` of ${money(t.amount)}${t.protection === 'credit_line' ? ' in all' : ''}` : ''}`)),
    cost: ({ price, kept_apart: k }) => [price > 0 ? `${money(price)} in the first year` : k ? '' : 'nothing', k ? `${money(k.month)} a month kept apart for ${k.months} month${k.months === 1 ? '' : 's'}` : ''].filter(Boolean).join(', and '),
  }
}

/** Two steps that print the same price are one: the one that gets more years through stays and, if they tie, the cheaper. The first of the list is the company
 *  as it is today, which is never taken out, and `keep` is the first step of the advice: it has to be found on the slider. */
export function stepsOf<T extends { money: number; got_through: number }>(steps: readonly T[], print: (x: number) => string, keep?: T): T[] {
  const out = steps.slice(0, 1)
  for (const p of steps.slice(1)) {
    const last = out[out.length - 1]
    if (out.length < 2 || print(p.money) !== print(last.money)) { out.push(p); continue }
    if (last !== keep && (p === keep || p.got_through > last.got_through || (p.got_through === last.got_through && p.money < last.money))) out[out.length - 1] = p
  }
  return out
}

/** What a protection does on its own, from the years it saves and the ones it sinks. They are the same years with and without it, so when it does nothing each
 *  one that changes is as likely to be of either kind: a difference under two standard deviations, 2 x sqrt(saved + sunk), is not told from chance. */
export function verdictOf(saved: number, sunk: number): 'helps' | 'harms' | 'changes-little' | 'changes-nothing' {
  if (!saved && !sunk) return 'changes-nothing'
  return Math.abs(saved - sunk) <= 2 * Math.sqrt(saved + sunk) ? 'changes-little' : saved > sunk ? 'helps' : 'harms'
}

export function* planning(k: Case, luck: Luck, base: Base, years: RandomYears, found: Search, main: BreakingSet | null, tick: (done: number, total: number) => void, sent: (p: Progress) => void = () => {}): Steps<Plans> {
  const { offers, cannot } = offersFor(k.company, k.context, accountsOf(k.company, k.context), k.options.ready_within), say = wordsOf(k.company)
  const w = new Workshop(k.state, offers, luck, k.paths, base), zero = new Uint8Array(offers.length), TOTAL = 100, alone = new Map<string, number>(), counted = new Map<string, Tally>()
  // A plan on the years that ran out (on 1,500 of them, evenly spread, when there are more): enough to choose with. What is published is counted on all.
  const every = Array.from(base.ran_out.keys()).filter((p) => base.ran_out[p] >= 0), out_ = every.length <= 1500 ? every : Array.from({ length: 1500 }, (_, i) => every[Math.floor((i + 0.5) * every.length / 1500)]), weight = every.length / Math.max(1, out_.length)
  const quick = function* (c: Choice): Steps<{ choice: Choice; money: number; score: number }> { let v = 0; if (c.some((x) => x)) yield* tryYears(w, w.build(c), out_, (_i, p, _r, _e, sim) => { if (sim.broke === null && w.relevant(c, w.idsOf(base.events[p])).some((x) => x)) v++ }); return { choice: c, money: w.price(c), score: years.got_through + v * weight } }
  const count = function* (c: Choice): Steps<Tally> { const key = c.join(), old = counted.get(key); if (old) return old; const t = yield* tally(w, c, years); counted.set(key, t); return t }
  // 0. the remedy of the story: it does not need any of the rest
  const for_main = forMain(k, w, main, say)
  sent({ kind: 'remedy', for_main }); yield
  // 1. the frontier on a sample, then its plans and the ones close to them on every year
  const g = frontier(w, undefined, alone)
  let n = g.next()
  while (!n.done) { tick(Math.min(40, 40 * n.value / 15000), TOTAL); yield; n = g.next() }
  // First, every year that ran out with each of them; then, whole, the ones that are left.
  const list: { choice: Choice; money: number; score: number }[] = []
  for (const x of [...n.value.best, ...n.value.close]) { list.push(yield* quick(x.choice)); tick(40 + 5 * list.length / (n.value.best.length + n.value.close.length), TOTAL); yield }
  const step = Math.max(2, 0.0015 * base.n), line = [yield* quick(zero)]      // under fifteen years of every ten thousand, a plan is not worth another step
  for (const t of list.sort((a, b) => a.money - b.money || b.score - a.score)) {
    const last = line[line.length - 1]
    if (t.score < last.score + step) continue
    line.push(t)
  }
  let chosen = line
  if (chosen.length > SHOWN) chosen = chosen.filter((_, i) => i === 0 || i === chosen.length - 1 || Math.floor(i * (SHOWN - 1) / (chosen.length - 1)) !== Math.floor((i - 1) * (SHOWN - 1) / (chosen.length - 1)))
  // 2. the cheapest found with which one blow, or two, are not enough
  const known = [...(found.base.broke !== null ? [[]] : []), ...found.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...found.pairs.map((p) => p.events)], marks: (Choice | null)[] = []
  for (const size of [1, 2] as const) {
    if (!known.some((s) => s.length <= size)) { marks.push(zero); continue }
    if (!offers.length) { marks.push(null); continue }
    // Neither mark counts on the bank: three in four credit lines of small firms last a year or less, and the lender keeps the last word.
    const u_ = unbroken(w, size, known.filter((s) => s.length <= size), (i) => !offers[i].levels[0].bank)
    let s = u_.next()
    while (!s.done) { tick(45 + (size - 1) * 10 + Math.min(9, s.value / 2000), TOTAL); yield; s = u_.next() }
    marks.push(s.value?.choice ?? null)
  }
  // 3. the triangle again with every plan that is shown, whole. It is all that the first step needs, so that one goes out before the rest is counted.
  const before = new Set(pairsOut(found, k.rows).map(([a, b]) => pairKey(a, b))), seen = new Map<string, Triangle>(), steps_ = chosen.map((x) => x.choice), all_ = [...new Map([...steps_, ...marks].filter((c): c is Choice => c !== null).map((c) => [c.join(), c])).values()]
  for (const c of all_) { seen.set(c.join(), yield* triangle(w, c, found, before)); tick(65 + 15 * seen.size / all_.length, TOTAL); yield }
  const shape = (c: Choice) => seen.get(c.join())!, a_ = averageYear(k), gap = shape(zero).needed === 0 && a_.repair !== null
  // A mark is only a mark when the whole search of that plan says the same.
  const holds = marks.map((c, i) => c && shape(c).needed > i + 1 ? c : null), start_ = gap ? null : firstStep(k, w, steps_, shape, holds[1], main)
  const early = start_ ? assemble(w, yield* count(start_), shape(start_)) : null
  const first_step = early ? sayFirst(k, early, shape(zero), main, a_.accounts.profit, say) : null
  sent({ kind: 'first-step', first_step, plan: early }); yield
  // 4. every plan on every year
  const plans: (Plan & { key: string })[] = []
  for (const c of all_) if ([...steps_, ...holds].some((h) => h?.join() === c.join())) { plans.push({ key: c.join(), ...assemble(w, yield* count(c), shape(c)) }); tick(80 + 20 * plans.length / all_.length, TOTAL); yield }
  plans.sort((a, b) => a.money - b.money || a.got_through - b.got_through)
  // The steps of the slider: more money, more years. The first step stays when it can.
  const on: (Plan & { key: string })[] = [], kept = start_?.join()
  for (const p of plans) if (steps_.some((c) => c.join() === p.key)) { while (p.key === kept && on.length > 1 && on[on.length - 1].got_through >= p.got_through) on.pop(); if (!on.length || p.got_through > on[on.length - 1].got_through) on.push(p) }
  for (const p of stepsOf(on, say.money, on.find((p) => p.key === kept))) p.on_frontier = true
  const where = (c: Choice | null) => { const i = c ? plans.findIndex((p) => p.key === c.join()) : -1; return i < 0 ? null : i }
  if (first_step) first_step.plan = where(start_)!
  const slider = plans.flatMap((p, i) => p.on_frontier ? [i] : []), back_at = new Int8Array(base.n).fill(-1)
  for (const i of slider.slice().reverse()) for (let p = 0; p < base.n; p++) if (plans[i].through[p]) back_at[p] = i
  // 5. each protection on its own: its best level, on every year. What it saves, what it sinks and the difference are what is said of it.
  const protections: ProtectionInfo[] = [], ceiling = CEILING * k.company.revenue_per_day * 365, of = (v: number) => `${v.toLocaleString('en-US')} year${v === 1 ? '' : 's'}`
  for (const e of PROTECTIONS) {
    const i = offers.findIndex((o) => o.entry === e), o = offers[i], no = cannot.find((c) => c.id === e.id), used = plans.some((p, n) => (p.on_frontier || n === where(holds[0]) || n === where(holds[1]) || n === first_step?.plan) && p.items.some((t) => t.protection === e.id))
    let judged: ProtectionInfo['judged'] = null
    if (o && !used) { let best = 0; o.levels.forEach((_, j) => { if ((alone.get(`${i},${j + 1}`) ?? 0) > (alone.get(`${i},${best + 1}`) ?? 0)) best = j }); const t = yield* count(zero.with(i, best + 1)); judged = { level: best + 1, saved: t.back, sunk: t.lost, got_through: t.got_through } }
    const levels = o?.levels.map((l, j) => { const t = counted.get(zero.with(i, j + 1).join()); return { name: l.name, what: l.what, price: l.price, price_next: l.price_next, ready_in: l.ready_in, got_through_alone: t?.got_through ?? alone.get(`${i},${j + 1}`) ?? years.got_through, estimated: !t } }) ?? []
    const still = judged !== null && !judged.saved && !judged.sunk, shows = judged ? verdictOf(judged.saved, judged.sunk) : 'changes-nothing'
    const first = judged ? o.levels[judged.level - 1].money : 0, over = first > ceiling ? first : 0
    const figure = judged ? `Of ${base.n.toLocaleString('en-US')} years, on its own it saves ${of(judged.saved)} and sinks ${of(judged.sunk)}, with its price` : ''
    const verdict: ProtectionInfo['verdict'] = no ? 'cannot-be-used' : used ? 'in-a-plan' : e.beyond ? 'beyond-a-year' : shows
    protections.push({
      id: e.id, name: e.name, plain: e.plain, levels, verdict, judged,
      reason: no ? no.reason : used ? 'It is part of one of the plans.' : e.beyond ? `It does not show in twelve months. ${e.beyond}${still ? '' : ` ${figure}.`}`
        : shows === 'changes-nothing' ? 'It changes nothing in these twelve months: no year ends otherwise with it.' : shows === 'helps' ? `It helps. ${figure}. ${over ? `It takes ${say.money(over)} in the first year, over the ${say.money(ceiling)} (${CEILING * 100}% of a year's sales) that the plans go up to.` : 'For the same money, others help more in this year.'}` : shows === 'harms' ? `It harms in these twelve months. ${figure}.` : `It changes little. ${figure}.`,
      monday: e.monday, talk_to: e.talk_to, limit: e.limits[0] ?? '', limits: e.limits, waits: e.waits, confidence: e.confidence, proxy: e.proxy, assumptions: e.assumptions, sources: e.sources,
    })
    yield
  }
  const no_single = where(holds[0]), no_pair = where(holds[1]), top = plans[slider[slider.length - 1]], zero_ = plans[slider[0]], fewest = plans.reduce((a, b) => b.pairs_left.length < a.pairs_left.length ? b : a)
  const text = [
    gap ? `Nothing of this list closes the gap of the month${slider.length > 1 ? `: with ${say.cost(top)}, it gets through ${top.of_100} of 100 years instead of ${zero_.of_100}. It buys time` : ''}.`
      : slider.length > 1 && top.of_100 === zero_.of_100 ? `It already gets through ${top.of_100} of 100 years: no plan of the list changes that number.`
      : slider.length > 1 ? `With ${say.cost(top)}, it gets through ${top.of_100} of 100 years instead of ${zero_.of_100}.${owing(top, say)}` : `No plan of up to ${say.money(ceiling)} a year, ${CEILING * 100}% of its sales, gets even ${Math.ceil(step)} more of the ${base.n.toLocaleString('en-US')} years through.`,
    gap ? '' : no_pair !== null && no_pair === slider[0] ? 'As it is today it gets through any two of these blows, on every date we tried.' : no_pair !== null ? `The least money we found with which it gets through any two of these blows, without a new credit line: ${say.names(plans[no_pair].items)}. ${upper(say.cost(plans[no_pair]))}.`
      : `We did not find a plan that gets it through any two of these blows without a new credit line.${fewest.pairs_left.length < zero_.pairs_left.length ? ` The closest leaves ${fewest.pairs_left.length} of the ${zero_.pairs_left.length} pairs that end without cash today.` : ''}`,
  ].filter(Boolean).join(' ')
  return { plans: plans.map(({ key: _, ...p }) => p), slider, no_single, no_pair, first_step, for_main, back_at, protections, text }
}
const owing = (p: Plan, say: Words) => p.back_with_debt ? ` ${p.back_with_debt.toLocaleString('en-US')} of the ${p.back.toLocaleString('en-US')} years that come back end owing the bank, ${say.money(p.owes_after)} on average.` : ''

/** A set of blows with a plan in place. */
const withPlan_ = (w: Workshop, c: Choice, set: BreakingSet) => { const s = w.build(c), r = prepare(s); return daily(r, set.events.map((e) => played(s.rows, e.blow, e.day)), s.flat) }

/** Where to start: the knee of the curve. Going up the slider, a step is worth taking while each pair of the triangle it closes costs less than the
 *  average pair of the whole solution. Then, if a step gets through the story on the screen, the first one has to be one that does. */
function firstStep(k: Case, w: Workshop, steps_: Choice[], shape: (c: Choice) => Triangle, no_pair: Choice | null, main: BreakingSet | null): Choice | null {
  const zero = shape(steps_[0]), left = (c: Choice) => shape(c).pairs_left.length
  if (zero.needed > 2) return null
  const whole = no_pair ?? steps_[steps_.length - 1], closed = zero.pairs_left.length - left(whole)
  if (closed <= 0) return null
  const each = Math.max(1, w.price(whole)) / closed
  let at = 0
  steps_.forEach((c, i) => { const less = left(steps_[at]) - left(c); if (i && less > 0 && (w.price(c) - w.price(steps_[at])) / less <= each) at = i })
  // Who sees the bank cancel the line in the story is not told to start by asking the bank.
  const cancelled = main?.blows.some((b) => k.rows[b].type === 'credit_cut' || k.rows[b].also?.type === 'credit_cut') ?? false, leans = (c: Choice) => c.some((v, i) => v > 0 && w.offers[i].levels[v - 1].bank)
  if (cancelled && at > 0 && leans(steps_[at])) { const other = steps_.findIndex((c, i) => i > 0 && !leans(c)); at = Math.max(0, other) }
  if (main) { const next = steps_.findIndex((c, i) => i > 0 && i >= at && !(cancelled && leans(c)) && withPlan_(w, c, main).sim.broke === null); if (next > 0) at = next }
  // a step that closes little is not a place to start: the remedy of the story (for_main) is
  const now = shape(steps_[at])
  if (!at || (zero.pairs_left.length - now.pairs_left.length < zero.pairs_left.length / 4 && now.singles_left.length >= zero.singles_left.length && now.needed <= zero.needed)) return null
  return steps_[at]
}
/** The first step in words. A yearly plan that takes more than a tenth of the profit goes second when the story recovers by itself: a bridge costs less
 *  than a plan paid every year for a hole of weeks. */
function sayFirst(k: Case, p: Plan, zero: Triangle, main: BreakingSet | null, profit: number, say: Words): NonNullable<Plans['first_step']> {
  const line = p.items.some((t) => t.protection === 'credit_line'), is = (v: number) => v === 1 ? 'is' : 'are', before = zero.singles_left.length, after = p.singles_left.length, bridge = p.price > 0.1 * profit ? main?.bridge ?? null : null, part = profit > 0 ? p.price / profit : 0
  const plan = [
    `${bridge ? 'The yearly plan comes after' : 'Where to start'}: ${say.names(p.items)}. ${upper(say.cost(p))}${bridge && part > 0 ? `, ${percent(part)} of what it earns before tax in a normal year` : ''}.`,
    zero.needed === 0 ? `Today it runs out of cash without any blow; with this, ${p.needed === 0 ? 'it still does' : 'it does not'}.` : before ? `Today ${word(before)} blow${before === 1 ? '' : 's'} ${is(before)} enough to leave it without cash; with this, ${after ? `${word(after)} still ${is(after)}` : 'none is'}.` : '',
    `The pairs of blows that leave it without cash go from ${zero.pairs_left.length} to ${p.pairs_left.length}.`,
    line ? `Many banks would offer less, most ask the owners to sign for it, and they can cut it.${owing(p, say)}` : '',
  ].filter(Boolean).join(' ')
  const bridge_text = bridge ? `Where to start: agree a bridge of ${say.money(bridge.amount)} before you need it, for ${bridge.days} days, from ${bridge.from_date} to ${bridge.to_date}. In this year the hole closes by itself after that. Ask what it costs to have it agreed.` : null
  return { plan: -1, first: bridge ? 'bridge' : 'plan', bridge, bridge_text, plan_text: plan, pairs_before: zero.pairs_left.length, pairs_after: p.pairs_left.length, singles_before: before, singles_after: after, text: [bridge_text, plan].filter(Boolean).join(' ') }
}

/** The cheapest plan of one or two protections with which the year of the set on the screen never goes without money, not one day. It does not count on the bank either. */
function forMain(k: Case, w: Workshop, set: BreakingSet | null, say: Words): Plans['for_main'] {
  if (!set) return null
  const zero = new Uint8Array(w.offers.length), ids = new Set(set.blows.flatMap((b) => k.rows[b].kinds)), levels = w.offers.flatMap((o, i) => o.levels[0].bank || (o.answers && ![...o.answers].some((id) => ids.has(id))) ? [] : o.levels.map((_, j) => zero.with(i, j + 1)))
  const low = (c: Choice): number | null => { const { sim, money: m } = withPlan_(w, c, set); return sim.broke === null && sim.min_room >= 0 ? Math.min(...m) : null }
  let best: { choice: Choice; money: number; low: number } | null = null
  const look = (c: Choice) => { const p = w.price(c); if (best && p >= best.money) return; const v = low(c); if (v !== null) best = { choice: c, money: p, low: v } }
  for (const c of levels) look(c)
  for (let i = 0; i < levels.length; i++) for (let j = i + 1; j < levels.length; j++) { const a = levels[i].findIndex((v) => v > 0), b = levels[j].findIndex((v) => v > 0); if (a !== b) look(levels[i].with(b, levels[j][b])) }
  if (!best) {
    // Nothing closes the whole hole: what leaves the smallest one, and the bridge that is still needed.
    if (set.hole.recovers === null && set.hole.days === 0) return null
    let small: { choice: Choice; money: number; set: BreakingSet } | null = null
    for (const c of levels) { const s = playSet(k, w.build(c), set.events.map((e) => played(w.build(c).rows, e.blow, e.day))); if (s.ran_out >= 0 && s.bridge && (!small || s.hole.deepest < small.set.hole.deepest * 0.98 || (s.hole.deepest <= small.set.hole.deepest * 1.02 && w.price(c) < small.money))) small = { choice: c, money: w.price(c), set: s } }
    if (!small || small.set.hole.deepest > set.hole.deepest * 0.7) return null
    const left = small as { choice: Choice; money: number; set: BreakingSet }, items = [...left.choice].flatMap((v, i) => v ? [itemOf(w, left.choice, i)] : []), p = { items, price: w.cost(left.choice), price_next: w.next(left.choice), kept_apart: keptOf(w, left.choice), money: left.money, lowest: 0, bridge: left.set.bridge }
    return { ...p, text: `Nothing of the list closes this hole on its own. ${upper(say.names(items))} makes it smaller: from ${say.money(set.hole.deepest)} to ${say.money(left.set.hole.deepest)}. ${upper(say.cost(p))}. The rest needs a bridge of ${say.money(left.set.bridge!.amount)} from ${left.set.bridge!.from_date} to ${left.set.bridge!.to_date}.` }
  }
  const found = best as { choice: Choice; money: number; low: number }, items = [...found.choice].flatMap((v, i) => v ? [itemOf(w, found.choice, i)] : []), p = { items, price: w.cost(found.choice), price_next: w.next(found.choice), kept_apart: keptOf(w, found.choice), money: found.money, lowest: found.low, bridge: null }
  return { ...p, text: `The least money we found with which this year never goes without cash: ${say.names(items)}. ${upper(say.cost(p))}.` }
}

/** One plan on every year. */
interface Tally { choice: Choice; money: number; got_through: number; credited: number; back: number; lost: number; back_with_debt: number; owes_after: number; through: Uint8Array; changed: Int32Array; changed_money: Float32Array; changed_ran_out: Int16Array }
function* tally(w: Workshop, choice: Choice, years: RandomYears): Steps<Tally> {
  const n = w.years.n, state = w.build(choice), base = w.years, through = Uint8Array.from(base.ran_out, (v) => v < 0 ? 1 : 0), changed: number[] = [], rows: Float32Array[] = [], when: number[] = []
  let got = years.got_through, credited = got, back = 0, lost = 0, owes = 0, debt = 0
  if (choice.some((v) => v)) {
    const slack = w.slack(choice, state), later = w.later(state), redraw = w.redraws(state), draw = redraw ? createDraw(state.rows, w.luck) : null, look: number[] = [], new_line = state.company.line.limit > w.base.company.line.limit
    for (let p = 0; p < n; p++) if (base.ran_out[p] >= 0 || base.room[p] < slack + base.fire[p] || (later && base.cut[p] && base.room[p] < slack + base.fire[p] + base.gain[p])) look.push(p)
    // Drawn again with other chances, a year can hold a blow on another day: those years are run too.
    else if (draw && moved(draw(p, w.paths.slump(w.salesOf(p)), w.paths.crisisDay(p)), base.events[p] ?? [])) look.push(p)
    const parts = new Map<string, State>()
    yield* tryYears(w, state, look, (_i, p, run, events, sim) => {
      const was = base.ran_out[p] < 0, now = sim.broke === null, day = sim.broke ?? -1
      // The parts that have nothing to do with this year must not be what saves it: they do not count for the search.
      let fair = now
      if (!was && now) {
        const own = w.relevant(choice, w.idsOf(base.events[p]))
        if (own !== choice) {
          const id = own.join(), s = parts.get(id) ?? w.build(own)
          parts.set(id, s)
          for (const _ of tryYears(w, s, [p], (_j, _p, _r, _e, only) => { fair = own.some((v) => v > 0) && only.broke === null })) { /* one year */ }
        }
      }
      credited += (fair ? 1 : 0) - (was ? 1 : 0)
      if (day === base.ran_out[p]) return
      const m = new Float32Array(POINTS), owed = sim.drawn[H - 1]
      run.money(events, w.salesOf(p), sim, m, 0, STEP)
      changed.push(p); rows.push(m); when.push(day)
      if (was === now) return
      through[p] = now ? 1 : 0; got += now ? 1 : -1
      if (now) { back++; if (new_line && owed > 1e-6) { debt++; owes += owed } } else lost++
    })
  }
  const arrays = new Float32Array(rows.length * POINTS)
  rows.forEach((m, i) => arrays.set(m, i * POINTS))
  return { choice, money: w.price(choice), got_through: got, credited, back, lost, back_with_debt: debt, owes_after: debt ? owes / debt : 0, through, changed: Int32Array.from(changed), changed_money: arrays, changed_ran_out: Int16Array.from(when) }
}
/** What still breaks it with a plan in place, searched whole. */
interface Triangle { needed: Plan['needed']; singles_left: number[]; pairs_left: [number, number][]; pairs_new: [number, number][] }
function* triangle(w: Workshop, choice: Choice, found: Search, before: Set<number>): Steps<Triangle> {
  const state = w.build(choice), s = choice.every((v) => !v) ? found : yield* pause(search(prepare(state, { fixedSales: true }), state.rows, { first: true, triples: true, skipThree: skipOver(state), refine: true }))
  const singles = s.base.broke !== null ? [] : s.alone.filter((a) => a?.broke != null).map((a) => a!.row), pairs = pairsOut(s, state.rows)
  return { needed: s.base.broke !== null ? 0 : singles.length ? 1 : s.pairs.length ? 2 : s.triples.length ? 3 : 4, singles_left: singles, pairs_left: pairs, pairs_new: pairs.filter(([a, b]) => !before.has(pairKey(a, b))) }
}
/** The plan as the page shows it. */
function assemble(w: Workshop, t: Tally, shape: Triangle): Plan {
  const { choice, ...counts } = t
  return {
    items: [...choice].flatMap((v, i) => v ? [itemOf(w, choice, i)] : []), ...counts, price: w.cost(choice), price_next: w.next(choice), kept_apart: keptOf(w, choice), on_frontier: false, of_100: hundred(t.got_through, w.years.n), ...shape,
    ready_in: [...choice].reduce((d, v, i) => v ? Math.max(d, w.offers[i].levels[v - 1].ready_in) : d, 0),
  }
}
const moved = (a: Played[], b: Played[]) => a.length !== b.length || a.some((e, i) => e.row !== b[i].row || e.day !== b[i].day)

// --------------------------------------------------------------------------------------------------- why

export function* whyRanOut(k: Case, base: Base): Steps<Why> {
  const r = prepare(k.state), sales = new Float64Array(12), need = [0, 0, 0, 0], causes = new Map<string, { blows: number[]; count: number }>(), holds = new Float64Array(k.rows.length)
  let out = 0, examined = 0
  for (let p = 0; p < base.n && out < 600; p++) {
    examined++
    if (base.ran_out[p] < 0) continue
    out++
    k.paths.fill(p, sales)
    const kept = (base.events[p] ?? []).slice()
    for (let before = -1; before !== kept.length && kept.length;) {
      before = kept.length
      for (let i = kept.length - 1; i >= 0; i--) { const [e] = kept.splice(i, 1); if (r.run(kept, sales).broke === null) kept.splice(i, 0, e) }
    }
    need[Math.min(3, kept.length)]++
    const blows = [...new Set(kept.map((e) => e.row))].sort((a, b) => a - b), key = blows.join(), c = causes.get(key) ?? { blows, count: 0 }
    c.count++; causes.set(key, c)
    for (const b of blows) holds[b]++
    if (out % 8 === 7) yield
  }
  // «Weak sales» is only said of a company that gets through with normal ones. If it does not, what is behind is the company itself.
  const own = r.run([], k.state.flat).broke !== null
  const name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1), NONE = own ? 'Short in a normal year, no blow' : 'Weak sales, no blow'
  // what needs no blow goes first: it is the cause that no list of blows shows
  const top = [...causes.values()].sort((a, b) => (a.blows.length ? 1 : 0) - (b.blows.length ? 1 : 0) || b.count - a.count).map((c) => ({ ...c, share: c.count / out, text: c.blows.length ? upper(list(c.blows.map(name))) : NONE }))
  const share = need.map((v) => out ? v / out : 0) as Why['need'], best = share.indexOf(Math.max(...share))
  const by_blow = [...holds].map((v, b) => ({ blow: b, share: out ? v / out : 0 })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share)
  return {
    examined, ran_out: out, own, need: share, causes: top, by_blow, behind: [...(share[0] > 0 ? [{ blow: null, name: NONE, share: share[0] }] : []), ...by_blow.map((x) => ({ ...x, name: k.infos[x.blow].name }))],
    text: !out ? 'No year ran out.' : `Of the years that ran out, ${percent(share[best])} needed ${best === 0 ? (own ? 'no blow: this company runs short in a normal year' : 'no blow: weak sales were enough') : best === 3 ? 'three blows or more' : `${word(best)} blow${best === 1 ? '' : 's'}`}.`,
  }
}

// ---------------------------------------------------------------------------------------------- the whole

export function* steps(company: Company, context: Context, options: Options, tell_: (p: Progress) => void): Steps<StressResult> {
  const t0 = performance.now(), ms: StressResult['ms'] = {}, parts = options.parts ?? ALL
  const timed = function* <T>(part: Part, g: Steps<T>): Steps<T> { const t = performance.now(); const v = yield* g; ms[part] = performance.now() - t; return v }
  const k = open(company, context, options), { cannot } = offersFor(k.company, k.context, accountsOf(k.company, k.context), options.ready_within)
  const left_out = [...k.left_out, ...cannot.map((c) => ({ what: 'protection' as const, id: c.id, name: PROTECTIONS.find((p) => p.id === c.id)!.name, reason: c.reason }))]
  tell_({ kind: 'start', settings: k.settings, company: k.company, context: k.context, filled: k.filled, library: k.infos, left_out })
  const result: StressResult = { company: k.company, context: k.context, filled: k.filled, settings: k.settings, library: k.infos, left_out, ms }
  if (parts.includes('average')) { const t = performance.now(); result.average = averageYear(k); ms.average = performance.now() - t; tell_({ kind: 'average', average: result.average }); yield }
  let luck: Luck | undefined, base: Base | undefined, found: Search | undefined, years: RandomYears | undefined
  const shows = parts.some((p) => p === 'years' || p === 'plans' || p === 'why')
  if (shows || parts.includes('range') || parts.includes('blows')) {
    luck = throwLuck(k.rows, k.settings.seed, k.settings.years); yield
    const y = yield* timed('years', randomYears(k, luck, shows ? (chunk) => tell_({ kind: 'years-chunk', chunk }) : undefined))
    years = y.years; base = y.base
    if (shows) { result.years = years; tell_({ kind: 'years', years }) }
    yield
  }
  if (parts.includes('blows') || parts.includes('plans')) {
    const b = yield* timed('blows', blowsNeeded(k, base!)); result.blows = b.blows; found = b.found
    tell_({ kind: 'blows', blows: b.blows }); yield
    result.counts = countsOf(k, base!); tell_({ kind: 'counts', counts: result.counts }); yield
  }
  if (parts.includes('range')) { result.range = yield* timed('range', rangeOf(k, luck!, years!.got_through)); tell_({ kind: 'range', range: result.range }); yield }
  if (parts.includes('plans')) { result.plans = yield* timed('plans', planning(k, luck!, base!, years!, found!, mainOf(result.blows!), (done, total) => tell_({ kind: 'plans-working', done, total }), tell_)); tell_({ kind: 'plans', plans: result.plans }); yield }
  if (parts.includes('why')) { result.why = yield* timed('why', whyRanOut(k, base!)); tell_({ kind: 'why', why: result.why }) }
  ms.total = performance.now() - t0
  return result
}

const next = (): Promise<void> => new Promise((done) => { if (typeof MessageChannel === 'undefined') { setTimeout(done, 0); return } const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done() }; c.port2.postMessage(0) })

/** The same random years living with a plan: same luck, same layout as `years`. */
export function* yearsWithPlan(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[], tell_: (p: Progress) => void = () => {}): Steps<RandomYears> {
  const k = open(company, context, options), luck = throwLuck(k.rows, k.settings.seed, k.settings.years); yield
  const { years } = yield* randomYears(k, luck, (chunk) => tell_({ kind: 'years-chunk', chunk }), withPlan(k, plan))
  tell_({ kind: 'years', years })
  return years
}
/** Runs in slices of about 16 ms, so that a worker can hear «cancel» and a page can breathe. */
export async function inSlices<T>(g: Steps<T>, cancelled?: () => boolean): Promise<T> {
  for (;;) {
    const until = performance.now() + 16
    do { const n = g.next(); if (n.done) return n.value } while (performance.now() < until)
    await next()
    if (cancelled?.()) throw new CancelledError()
  }
}
export async function runStressTest(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): Promise<StressResult> {
  return inSlices(steps(company, context, options, onProgress), options.cancelled)
}
const finish = <T>(g: Steps<T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
/** The same in one go, for tests, scripts and quick recalculations. */
export function planYears(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[]): RandomYears { return finish(yearsWithPlan(company, context, options, plan)) }
export function runNow(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): StressResult { return finish(steps(company, context, options, onProgress)) }

// ------------------------------------------------------------------------------------- single questions

function withPlan(k: Case, plan?: { protection: string; level: number }[]): State {
  if (!plan?.length) return k.state
  const { offers } = offersFor(k.company, k.context, accountsOf(k.company, k.context)), none = new Float32Array(0), w = new Workshop(k.state, offers, { first: new Float64Array(0), count: k.rows.length, years: 0, seed: k.settings.seed }, k.paths, { n: 0, ran_out: new Int16Array(0), room: none, cut: new Uint8Array(0), fire: none, go: none, gain: none, fell: new Uint8Array(0), events: [] })
  const c = new Uint8Array(offers.length)
  for (const p of plan) { const i = offers.findIndex((o) => o.entry.id === p.protection); if (i < 0 || !offers[i].levels[p.level - 1]) throw new RangeError('That protection or level does not apply to this company'); c[i] = p.level }
  return w.build(c)
}
/** Any blows on any days, each at its bad case, with or without a plan: for the cells of the triangle and for dragging a blow along the year. */
export function oneSet(company: Company, context: Context, options: Options, events: { blow: number; day: number }[], plan?: { protection: string; level: number }[]): BreakingSet {
  const k = open(company, context, options), s = withPlan(k, plan)
  return playSet(k, s, events.map(({ blow, day }) => played(s.rows, blow, day)).sort((a, b) => a.day - b.day))
}
/** One of the random years in full. */
export function oneYear(company: Company, context: Context, options: Options, year: number, plan?: { protection: string; level: number }[]): ExampleYear {
  const k = open(company, context, options), s = withPlan(k, plan), sales = new Float64Array(12), m = k.rows.length
  k.paths.fill(year, sales)
  const first = new Float64Array(m * (year + 1))
  for (let b = 0; b < m; b++) first[year * m + b] = -Math.log(1 - u(k.settings.seed, year, 1, b))
  const events = createDraw(s.rows, { first, count: m, years: year + 1, seed: k.settings.seed })(year, k.paths.slump(sales), k.paths.crisisDay(year)), { sim, money } = daily(prepare(s), events, sales)
  return { year, ran_out: sim.broke, events: events.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), money }
}

/** Years that get through, nothing else. For the interviewer of the AI side: 400 years take a few milliseconds. */
export function survival(company: Company, context: Context = {}, options: Options = {}): number {
  const k = open(company, context, { ...options, years: options.years ?? 400 }), n = k.settings.years, luck = throwLuck(k.rows, k.settings.seed, n), draw = createDraw(k.rows, luck), r = prepare(k.state), sales = new Float64Array(12)
  let got = 0
  for (let p = 0; p < n; p++) { k.paths.fill(p, sales); if (r.run(draw(p, k.paths.slump(sales), k.paths.crisisDay(p)), sales).broke === null) got++ }
  return got / n
}
/** How far one number moves the result: `field` is a path of the company or of the context («cash», «customers.0.share», «context.premises_share»).
 *  Without values: the low and the high typical ones when the sector gives them, else half and one and a half times. */
export function sensitivity(company: Company, field: string, o: { context?: Context; options?: Options; values?: number[] } = {}): Sensitivity {
  const at = (v?: number) => {
    const root = structuredClone({ company, context: o.context ?? {} }) as any, keys = field.startsWith('context.') ? field.split('.') : ['company', ...field.split('.')]
    let x = root
    for (const key of keys.slice(0, -1)) { if (x === null || typeof x !== 'object' || !Object.hasOwn(x, key)) throw new RangeError('Unknown field: ' + field); x = x[key] }
    const last = keys[keys.length - 1]
    if (x === null || typeof x !== 'object' || (!Object.hasOwn(x, last) && keys[0] !== 'context' && !['tax_month', 'grow_costs', 'stock_days', 'payroll_share', 'notice_days'].includes(last))) throw new RangeError('Unknown field: ' + field)
    if (v !== undefined) x[last] = v
    return { value: x[last] as number, run: () => survival(root.company, root.context, { years: 400, ...o.options }) }
  }
  const now = at(), s = (SECTORS.sectors as Record<string, any>)[company.sector]
  let values = o.values
  if (!values) {
    const t = field === 'cash' ? s?.cash_days : /^customers\.\d+\.pays_in_days$/.test(field) ? s?.customers_pay_days : /^suppliers\.\d+\.paid_in_days$/.test(field) ? s?.suppliers_paid_days : field === 'payroll_month' ? s?.payroll : field === 'rent_month' ? s?.rent : field === 'owner_month' ? s?.owner : undefined
    const whole = Number.isInteger(now.value) && /days|day|months/.test(field), k = t ? [t.low / t.typical, t.high / t.typical] : [0.5, 1.5]
    values = k.map((f) => { const v = (now.value ?? 0.5) * f; return whole ? Math.round(v) : /share|cover/.test(field) ? Math.min(1, v) : v })
  }
  const out = [now.value, ...values].filter((v) => typeof v === 'number').map((v) => { const g = at(v).run(); return { value: v, got_through: Math.round(g * (o.options?.years ?? 400)), of_100: Math.round(g * 100) } }), got = out.map((x) => x.got_through)
  return { field, points: (Math.max(...got) - Math.min(...got)) / (o.options?.years ?? 400) * 100, at: out.sort((a, b) => a.value - b.value) }
}
