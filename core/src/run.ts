// runStressTest: everything the page shows, each part as soon as it is ready. The contract is types.ts.

import type {
  AverageYear, BlowAlone, BlowInfo, BlowsNeeded, BreakingSet, Company, Context, Counts, ExampleYear, Filled, KeptApart, LeftOut, Options, PairCell, Part, Plan, PlanItem, PlayedBlow, Plans, Progress, ProtectionInfo, RandomYears, Range, Sensitivity, Settings, StressResult, Why, YearsChunk,
} from './types.ts'
import { CancelledError } from './types.ts'
import { validateCompany } from '../../engine/src/types.ts'
import { u } from '../../engine/src/rng.ts'
import { H, POINTS, STEP, holeOf, prepare, start, type Runner, type State } from './model.ts'
import { buildPaths, seasonOf, type SalesPaths } from './sales.ts'
import { CRISIS, aim, impossible, regionOf, sizeClass, type Row } from './library.ts'
import { createDraw, throwLuck, type Luck, type Played } from './draw.ts'
import { active, pairKey, search, type Search } from './sets.ts'
import { offers as offersFor, PROTECTIONS } from './protections.ts'
import { Workshop, frontier, skipOver, tryYears, unbroken, type Base, type Choice } from './plans.ts'
import { phrase, sentence, tell } from './story.ts'
import { accountsOf, complete } from './complete.ts'
import { repairOf } from './repair.ts'
import { dateOf, list, moneyIn, onceIn, percent, upper, word } from './format.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }

const SHOWN = 8                                        // plans on the slider, the marks apart
const ALL: Part[] = ['average', 'years', 'range', 'blows', 'plans', 'why']
type Steps<T> = Generator<void, T>
const pause = function* <T>(g: Generator<unknown, T>): Steps<T> { let n = g.next(); while (!n.done) { yield; n = g.next() } return n.value }

/** A company, its blows and its luck, ready for any question. */
export interface Case { given: { company: Company; context: Context }; company: Company; context: Context; filled: Filled[]; options: Options; state: State; rows: Row[]; infos: BlowInfo[]; left_out: LeftOut[]; paths: SalesPaths; settings: Settings; names: (string | undefined)[] }

export function open(company: Company, context: Context = {}, options: Options = {}): Case {
  validateCompany(company)
  const o = options, common = (SECTORS.sectors as Record<string, { season: { typical: number[] } }>)[company.sector]?.season.typical
  const { company: c, context: x, filled } = complete(o.history ? { ...company, season: seasonOf(o.history, common ?? company.season) } : company, context)
  const crisis = o.crisis ? Math.min(0.999, Math.max(0, o.crisis.per_year ?? CRISIS.per_year)) : 0, on = o.sales ? crisis : 0
  const paths = buildPaths(c, { lib: o.sales, history: o.history, seed: o.seed ?? 1, crisis, trend: o.trend ?? 0 })
  const { rows, infos, left_out } = aim(c, x, o, paths.fall)
  const settings: Settings = {
    days: 365, step: STEP, points: POINTS, years: o.years ?? 10000, seed: o.seed ?? 1, grace_days: 10, links: o.links ?? 'all', frequency: o.frequency ?? 'by-company', crisis_per_year: on,
    crisis_note: on > 0 ? `One year in ${Math.round(1 / on)} is like 2020.` : 'Years like 2020 are not among them.', regain: { part: Math.min(1, Math.max(0, o.regain?.part ?? 0)), days: Math.max(1, Math.round(o.regain?.days ?? 365)) },
    sales_from: paths.from, sales_note: paths.note, start_date: dateOf(c.start_day, 0), size: sizeClass(x), region: regionOf(c, x),
  }
  return { given: { company, context }, company: c, context: x, filled, options, state: start(c, rows, o.trend ?? 0, x.equipment_year ?? 0), rows, infos, left_out, paths, settings, names: rows.map((_, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

const lowest = (m: Float32Array): [number, number] => { let k = 0; for (let t = 1; t < m.length; t++) if (m[t] < m[k]) k = t; return [m[k], k] }
const daily = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { const { sim, back } = r.settle(events, sales, r.run(events, sales)), m = new Float32Array(H); r.money(events, sales, sim, m, 0, 1, back); return { sim, money: m, back } }
const shown = (c: Company, e: Played): PlayedBlow => ({ blow: e.row, day: e.day, date: dateOf(c.start_day, e.day), size: e.size, duration: e.duration, share: e.share })
const played = (rows: readonly Row[], blow: number, day: number): Played => { const b = rows[blow]; if (!b) throw new RangeError('Unknown blow'); return { row: blow, type: b.type, target: b.target, day, size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad)), share: b.bad_share, ...(b.regain > 0 ? { regain: b.regain, regain_days: b.regain_days } : {}) } }

// ------------------------------------------------------------------------------------------------- average

export function averageYear(k: Case): AverageYear {
  const r = prepare(k.state), { sim, money: m } = daily(r, [], k.state.flat), c = k.company, long = new Float64Array(37).fill(k.state.flat[0])
  const three = (co: Company) => prepare(start(co, k.rows, k.options.trend ?? 0, k.context.equipment_year ?? 0), { days: 1095 }).run([], long)
  const later = sim.broke === null ? three(c).broke : null, accounts = accountsOf(c, k.context)
  const clean = (a: Float64Array) => Float32Array.from(a, (v) => Number.isFinite(v) ? v : 0), last = sim.broke ?? H - 1, [low, day] = lowest(m), result = sim.cash[last] - sim.drawn[last] - (c.cash - c.line.drawn), when = sim.broke === null ? null : dateOf(c.start_day, sim.broke)
  return {
    ran_out: sim.broke, ran_out_date: when, later, money: m, cash: clean(sim.cash), drawn: clean(sim.drawn), lowest: low, lowest_day: day, yearly_result: result, accounts, repair: repairOf(c, accounts, sim.broke, three),
    text: when ? `If nothing changes, cash runs out on ${when}.` : later ? `If nothing changes, it gets through this year, but cash runs out in about ${Math.round(later / 30.4375)} months.` : result >= 0 ? 'If nothing changes, it gets through the year and ends with more money than it started.' : 'If nothing changes, it gets through the year, but ends with less money than it started.',
  }
}

// --------------------------------------------------------------------------------------------- random years

/** Whether the sales of a year were a tenth under normal, or worse, as a whole. */
const fellIn = (sales: Float64Array) => { let s = 0; for (const v of sales) s += v; return s / sales.length <= 0.9 ? 1 : 0 }

export function* randomYears(k: Case, luck: Luck, chunk?: (c: YearsChunk) => void): Steps<{ years: RandomYears; base: Base }> {
  const n = k.settings.years, r = prepare(k.state), after = prepare(k.state, { keep: true }), draw = createDraw(k.rows, luck), sales = new Float64Array(12)
  const all = new Float32Array(n * POINTS), ran_out = new Int16Array(n).fill(-1), recovers = new Uint8Array(n), room = new Float32Array(n), cut = new Uint8Array(n), fell = new Uint8Array(n), events: Base['events'] = new Array(n)
  const quiet = new Map<number, number>(), examples: ExampleYear[] = [], hist: number[] = []
  let got = 0, sent = 0, passing = 0
  const send = (to: number) => { if (chunk && to > sent) { chunk({ from: sent, count: to - sent, money: all.slice(sent * POINTS, to * POINTS), ran_out: ran_out.slice(sent, to), done: to, total: n, got_through: got }); sent = to } }
  for (let p = 0; p < n; p++) {
    const i = k.paths.fill(p, sales), found = draw(p, k.paths.slump(sales), k.paths.crisisDay(p))
    fell[p] = fellIn(sales); events[p] = found.length ? found : null; hist[found.length] = (hist[found.length] ?? 0) + 1
    const same = found.length || i < 0 ? undefined : quiet.get(i)
    if (same !== undefined && p >= 60) { all.copyWithin(p * POINTS, same * POINTS, (same + 1) * POINTS); ran_out[p] = ran_out[same]; recovers[p] = recovers[same]; room[p] = room[same]; cut[p] = cut[same] }     // same sales, no blow: the same year
    else {
      const { sim, back } = r.settle(found, sales, r.run(found, sales))
      r.money(found, sales, sim, all, p * POINTS, STEP, back)
      room[p] = sim.min_room; cut[p] = sim.reacted === null ? 0 : 1
      if (sim.broke !== null) { ran_out[p] = sim.broke; const day = after.run(found, sales).recovered; recovers[p] = day !== null && day !== undefined && day < H ? 1 : 0 }
      if (!found.length && i >= 0 && same === undefined) quiet.set(i, p)
      if (p < 60) { const m = new Float32Array(H); r.money(found, sales, sim, m, 0, 1, back); examples.push({ year: p, ran_out: sim.broke, events: found.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), money: m }) }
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
    base: { n, ran_out, room, cut, fell, events },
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
  return { low: kind, high: hard, of_100, n, text: of_100[0] === of_100[1] ? `${hundred(got, n)}, with low and with high chances too` : `${hundred(got, n)}, between ${of_100[0]} and ${of_100[1]}` }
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
  const r = prepare(state, { keep: true }), { sim, money: m, back } = daily(r, events, state.flat), names = events.map((e) => k.names[e.row]), c = k.company, money = moneyIn(c.currency), broke = sim.broke
  const hole = broke === null ? null : holeOf(c, sim), passes = hole !== null && hole.recovers !== null
  const bridge = hole && passes ? { amount: roundUp(hole.deepest * 1.1), days: hole.recovers! - hole.from, from_date: hole.from_date, to_date: hole.recovers_date!, text: `A bridge of ${money(roundUp(hole.deepest * 1.1))} from ${hole.from_date} to ${hole.recovers_date}: ${hole.recovers! - hole.from} days. Agree it before, with the bank, with a large supplier or with the customer that owes you.` } : null
  return {
    blows: events.map((e) => e.row), events: events.map((e) => shown(c, e)), ran_out: broke ?? -1, ran_out_date: broke === null ? '' : dateOf(c.start_day, broke), lasts: broke === null ? -1 : broke - events[0].day, came, came_of,
    hole: hole ?? { from: -1, from_date: '', days: 0, deepest: 0, deepest_day: -1, recovers: null, recovers_date: null, ends_with: sim.cash[H - 1] - sim.drawn[H - 1], text: 'It is never without money.' }, bridge,
    proposed_by_ai: names.some(Boolean), story: tell(r, k.context, events, sim, m, names, hole, back), money: m,
    only: events.length < 2 ? [] : events.map((e, i) => { const o = daily(prepare(state), [e], state.flat), [low, day] = lowest(o.money), when = o.sim.reacted; return { blow: e.row, money: o.money, lowest: low, lowest_day: day, text: `Only this: ${phrase(state, k.context, e, names[i])}. Lowest point, ${money(low)} on ${dateOf(c.start_day, day)}.${when !== null ? ` Costs are cut on ${dateOf(c.start_day, when)}${o.back !== null ? `, and go back to normal on ${dateOf(c.start_day, o.back - 29)}` : ''}.` : ''}` } }),
    text: sentence(r, k.context, events, broke, names) + (hole ? ' ' + hole.text : ''),
  }
}
const roundUp = (x: number) => { if (!(x > 0)) return 0; const k = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.ceil(x / k) * k }

export function* blowsNeeded(k: Case, base: Base | null): Steps<{ blows: BlowsNeeded; found: Search }> {
  const r = prepare(k.state, { fixedSales: true }), found = yield* pause(search(r, k.rows, { limits: true, triples: true })), plain = prepare(k.state), n = base?.n ?? 0
  const came = new Int32Array(k.rows.length ** 2), triple = (rows: number[]) => { let v = 0; for (let p = 0; p < n; p++) { const l = cameIn(base!, k.rows, p); if (rows.every((b) => l.includes(b))) v++ } return v }
  if (base) for (let p = 0; p < n; p++) { const l = cameIn(base, k.rows, p); for (const a of l) for (const b of l) came[a * k.rows.length + b]++ }
  const alone: BlowAlone[] = []
  for (const b of k.rows) {
    const a = found.alone[b.index]
    if (!a) { alone.push({ blow: b.index, breaks: false, start: 0, ran_out: null, lasts: null, lowest: 0, lowest_day: 0, breaks_at: null, breaks_at_text: null, money: new Float32Array(0) }); continue }
    const m = daily(plain, [a.event], k.state.flat).money, [low, day] = lowest(m)
    alone.push({ blow: b.index, breaks: a.broke !== null, start: a.event.day, ran_out: a.broke, lasts: a.broke === null ? null : a.broke - a.event.day, lowest: low, lowest_day: day, breaks_at: a.breaks_at, breaks_at_text: found.base.broke === null ? from(b, a.breaks_at, k.company) : null, money: m })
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
  const text = ['With normal sales it runs out of cash without any blow.', 'With normal sales, one blow is enough to leave it without cash.', 'With normal sales it takes two blows to leave it without cash.', 'With normal sales it takes three blows to leave it without cash.', 'With normal sales, no set of up to three blows leaves it without cash.'][needed]
  return { blows: { needed, text, alone, pairs, sets, main: sets.length ? Math.max(0, wanted ? sets.findIndex((s) => s.blows.length === wanted.length && s.blows.every((b) => wanted.includes(k.infos[b].key))) : 0) : null, tested: found.tested }, found }
}
function from(b: Row, v: number | null, c: Company): string | null {
  if (v === null || !b.dial) return null
  if (v === 0) return 'at any size'
  switch (b.type) {
    case 'customer_late': return `from ${Math.ceil(v)} days late`
    case 'lawsuit': return `from ${moneyIn(c.currency)(v * c.revenue_per_day)}`
    case 'rates_up': return `from ${(v * 100).toFixed(1)} points more`
    case 'demand_fall': return `from ${percent(v)} less sales`
    case 'key_person': return `from ${percent(v)} of sales`
    case 'credit_cut': return `from ${percent(v)} of the line`
    case 'input_price': case 'currency': case 'staff_cost': return `from ${percent(v)} dearer`
    default: return `from ${Math.round(v)} days`
  }
}

// ------------------------------------------------------------------------------------------------- plans

const mainOf = (b: BlowsNeeded): BreakingSet | null => b.main === null ? null : b.sets[b.main]
const itemOf = (w: Workshop, i: number, v: number): PlanItem => { const o = w.offers[i], l = o.levels[v - 1]; return { protection: o.entry.id, level: v, name: o.entry.name, price: l.price, price_next: l.price_next, what: l.what, amount: l.amount } }
const keptOf = (w: Workshop, choice: Choice): KeptApart | null => { for (let i = 0; i < choice.length; i++) if (choice[i]) { const k = w.offers[i].levels[choice[i] - 1].kept; if (k) return k } return null }
const SHORT: Record<string, string> = {
  cash_reserve: 'your own reserve', credit_line: 'a credit line', customer_cap: 'less weight of the largest customer', second_supplier: 'a second supplier', supplier_terms: 'more days to pay suppliers', faster_collection: 'getting paid sooner', credit_insurance: 'credit insurance',
  business_interruption: 'insurance for the days closed', cyber_cover: 'tested backups', price_contracts: 'fixed prices', variable_costs: 'costs that follow sales', cross_training: 'a trained second person', spare_equipment: 'a service contract for the key machine', second_channel: 'a second sales channel', liability_insurance: 'liability insurance',
}
type Words = { money: (x: number) => string; names: (items: PlanItem[]) => string; cost: (p: { price: number; kept_apart: KeptApart | null }) => string }
const wordsOf = (c: Company): Words => {
  const money = moneyIn(c.currency)
  return {
    money, names: (items) => list(items.map((t) => `${SHORT[t.protection] ?? t.name.toLowerCase()}${t.amount ? ` of ${money(t.amount)}` : ''}`)),
    cost: ({ price, kept_apart: k }) => [price > 0 ? `${money(price)} in the first year` : k ? '' : 'nothing', k ? `${money(k.week)} a week kept apart for ${k.weeks} weeks` : ''].filter(Boolean).join(', and '),
  }
}

export function* planning(k: Case, luck: Luck, base: Base, years: RandomYears, found: Search, main: BreakingSet | null, tick: (done: number, total: number) => void): Steps<Plans> {
  const { offers, cannot } = offersFor(k.company, k.context, accountsOf(k.company, k.context), k.options.ready_within), say = wordsOf(k.company)
  const w = new Workshop(k.state, offers, luck, k.paths, base), zero = new Uint8Array(offers.length), TOTAL = 100, alone = new Map<string, number>()
  // 1. the frontier on a sample
  const g = frontier(w, undefined, alone)
  let n = g.next()
  while (!n.done) { tick(Math.min(45, 45 * n.value / 15000), TOTAL); yield; n = g.next() }
  let chosen = n.value
  if (chosen.length > SHOWN) chosen = chosen.filter((_, i) => i === 0 || i === chosen.length - 1 || Math.floor(i * (SHOWN - 1) / (chosen.length - 1)) !== Math.floor((i - 1) * (SHOWN - 1) / (chosen.length - 1)))
  // 2. the cheapest with which one blow, or two, are not enough
  const known = [...(found.base.broke !== null ? [[]] : []), ...found.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...found.pairs.map((p) => p.events)], marks: (Choice | null)[] = []
  for (const size of [1, 2] as const) {
    if (!known.some((s) => s.length <= size)) { marks.push(zero); continue }
    if (!offers.length) { marks.push(null); continue }
    // Neither mark counts on the bank: three in four credit lines of small firms last a year or less, and the lender keeps the last word.
    const u_ = unbroken(w, size, known.filter((s) => s.length <= size), (i) => !offers[i].levels[0].bank)
    let s = u_.next()
    while (!s.done) { tick(45 + (size - 1) * 15 + Math.min(14, s.value / 1200), TOTAL); yield; s = u_.next() }
    marks.push(s.value?.choice ?? null)
  }
  // 3. every plan that is shown, on every year
  const keys = new Map<string, Choice>([[zero.join(), zero]])
  for (const c of [...chosen.map((x) => x.choice), ...marks]) if (c) keys.set(c.join(), c)
  const plans: (Plan & { key: string })[] = []
  let done = 0
  for (const [key, choice] of keys) { plans.push(yield* full(k, w, choice, key, years, found)); tick(75 + 25 * ++done / keys.size, TOTAL); yield }
  plans.sort((a, b) => a.money - b.money || b.got_through - a.got_through)
  let most = -1
  for (const p of plans) { p.on_frontier = p.got_through > most; most = Math.max(most, p.got_through) }
  const mark = marks.map((c) => c?.join() ?? null), keep = plans.filter((p) => p.on_frontier || mark.includes(p.key)), where = (m: string | null) => m === null ? null : keep.findIndex((p) => p.key === m)
  const back_at = new Int8Array(base.n).fill(-1)
  for (let i = keep.length - 1; i >= 0; i--) for (let p = 0; p < base.n; p++) if (keep[i].through[p]) back_at[p] = i
  const protections = PROTECTIONS.map((e): ProtectionInfo => {
    const i = offers.findIndex((o) => o.entry === e), o = offers[i], no = cannot.find((c) => c.id === e.id)
    const levels = o?.levels.map((l, j) => ({ name: l.name, what: l.what, price: l.price, price_next: l.price_next, ready_in: l.ready_in, got_through_alone: alone.get(`${i},${j + 1}`) ?? years.got_through })) ?? []
    const used = keep.some((p) => p.items.some((t) => t.protection === e.id)), helps = levels.some((l) => l.got_through_alone > years.got_through + base.n * 0.0005)
    const verdict = no ? 'cannot-be-used' : used ? 'in-a-plan' : e.beyond ? 'beyond-a-year' : helps ? 'helps-less' : 'does-not-help'
    return {
      id: e.id, name: e.name, plain: e.plain, levels, verdict,
      reason: no ? no.reason : used ? 'It is part of one of the plans.' : e.beyond ? `It does not show in twelve months. ${e.beyond}` : helps ? 'It helps. For the same money, others help more in this year.' : 'It changes nothing in these twelve months, once its price is paid.',
      monday: e.monday, talk_to: e.talk_to, limit: e.limits[0] ?? '', limits: e.limits, waits: e.waits, confidence: e.confidence, proxy: e.proxy, assumptions: e.assumptions, sources: e.sources,
    }
  })
  const no_single = where(mark[0]), no_pair = where(mark[1]), top = keep.filter((p) => p.on_frontier).at(-1)!
  const text = [
    keep.length > 1 && top.of_100 === keep[0].of_100 ? `It already gets through ${top.of_100} of 100 years: no plan of the list changes that number.`
      : keep.length > 1 && top.got_through > keep[0].got_through ? `With ${say.cost(top)}, it gets through ${top.of_100} of 100 years instead of ${keep[0].of_100}.${top.back_with_debt ? ` In ${top.back_with_debt.toLocaleString('en-US')} of the ${top.back.toLocaleString('en-US')} years that come back it ends owing ${say.money(top.owes_after)} on average.` : ''}` : 'No protection of the list gets more years through, once its price is paid.',
    no_pair === 0 ? 'As it is today it gets through any two of these blows.' : no_pair !== null ? `The least money with which it gets through any two of these blows, without a new credit line: ${say.names(keep[no_pair].items)}. ${upper(say.cost(keep[no_pair]))}.` : 'We did not find a plan that gets it through any two of these blows without a new credit line.',
  ].join(' ')
  return { plans: keep.map(({ key: _, ...p }) => p), no_single, no_pair, first_step: firstStep(k, keep, no_pair, say), for_main: forMain(k, w, main, say), back_at, protections, text }
}

/** Where to start: the knee of the curve. Going up the slider, a step is worth taking while each pair it closes costs less than the average pair of
 *  the whole solution. A blow that is enough on its own is worth all the pairs it is in. */
function firstStep(k: Case, plans: Plan[], no_pair: number | null, say: Words): Plans['first_step'] {
  const live = k.rows.filter(active).length, open_ = (p: Plan) => { const s = p.singles_left.length; return p.pairs_left.length + s * (live - s) + s * (s - 1) / 2 }, zero = plans[0]
  if (zero.needed === 0 || zero.needed > 2) return null
  const whole = plans[no_pair ?? plans.length - 1], closed = open_(zero) - open_(whole)
  if (closed <= 0) return null
  const each = Math.max(1, whole.money) / closed
  let at = 0
  plans.forEach((p, i) => { const less = open_(plans[at]) - open_(p); if (i && p.on_frontier && less > 0 && (p.money - plans[at].money) / less <= each) at = i })
  if (!at) return null
  const p = plans[at], line = p.items.find((t) => t.protection === 'credit_line'), is = (v: number) => v === 1 ? 'is' : 'are', before = zero.singles_left.length, after = p.singles_left.length, left = p.pairs_left.length
  const text = [
    `Where to start: ${say.names(p.items)}. ${upper(say.cost(p))}.`,
    before ? `Today ${word(before)} blow${before === 1 ? '' : 's'} ${is(before)} enough to leave it without cash; with this, ${after ? `${word(after)} still ${is(after)}` : 'none is'}. ${left ? `${upper(word(left))} pair${left === 1 ? '' : 's'} of blows still ${left === 1 ? 'does' : 'do'}.` : 'No pair of blows does either.'}`
      : `The pairs of blows that leave it without cash go from ${zero.pairs_left.length} to ${left}.`,
    line ? `Many banks would offer less, most ask the owners to sign for it, and they can cut it. In ${p.back_with_debt.toLocaleString('en-US')} of the ${p.back.toLocaleString('en-US')} years that come back it ends owing ${say.money(p.owes_after)} on average.` : '',
  ].filter(Boolean).join(' ')
  return { plan: at, pairs_before: zero.pairs_left.length, pairs_after: left, singles_before: before, singles_after: after, text }
}

/** The cheapest plan of one or two protections that gets through the year of the set on the screen. It does not count on the bank either. */
function forMain(k: Case, w: Workshop, set: BreakingSet | null, say: Words): Plans['for_main'] {
  if (!set) return null
  const zero = new Uint8Array(w.offers.length), ids = new Set(set.blows.map((b) => k.rows[b].id)), levels = w.offers.flatMap((o, i) => o.levels[0].bank || (o.answers && ![...o.answers].some((id) => ids.has(id))) ? [] : o.levels.map((_, j) => zero.with(i, j + 1)))
  const low = (c: Choice): number | null => { const s = w.build(c), { sim, money: m } = daily(prepare(s), set.events.map((e) => played(s.rows, e.blow, e.day)), s.flat); return sim.broke === null ? Math.min(...m) : null }
  let best: { choice: Choice; money: number; low: number } | null = null
  const look = (c: Choice) => { const p = w.price(c); if (best && p >= best.money) return; const v = low(c); if (v !== null) best = { choice: c, money: p, low: v } }
  for (const c of levels) look(c)
  for (let i = 0; i < levels.length; i++) for (let j = i + 1; j < levels.length; j++) { const a = levels[i].findIndex((v) => v), b = levels[j].findIndex((v) => v); if (a !== b) look(levels[i].with(b, levels[j][b])) }
  if (!best) return null
  const found = best as { choice: Choice; money: number; low: number }, items = [...found.choice].flatMap((v, i) => v ? [itemOf(w, i, v)] : []), p = { items, price: w.cost(found.choice), price_next: w.next(found.choice), kept_apart: keptOf(w, found.choice), money: found.money, lowest: found.low }
  return { ...p, text: `What gets it through this year for the least money: ${say.names(items)}. ${upper(say.cost(p))}.` }
}

function* full(k: Case, w: Workshop, choice: Choice, key: string, years: RandomYears, found: Search): Steps<Plan & { key: string }> {
  const n = w.years.n, state = w.build(choice), nothing = choice.every((v) => !v), base = w.years, through = Uint8Array.from(base.ran_out, (v) => v < 0 ? 1 : 0), items = [...choice].flatMap((v, i) => v ? [itemOf(w, i, v)] : [])
  const changed: number[] = [], rows: Float32Array[] = [], when: number[] = [], line = items.some((t) => t.protection === 'credit_line')
  let got = years.got_through, back = 0, lost = 0, owes = 0, debt = 0
  if (!nothing) {
    const slack = w.slack(choice, state), later = w.later(state), redraw = w.redraws(state), draw = redraw ? createDraw(state.rows, w.luck) : null, look: number[] = []
    for (let p = 0; p < n; p++) if (base.ran_out[p] >= 0 || base.room[p] < slack || (later && base.cut[p])) look.push(p)
    // Drawn again with other chances, a year can hold a blow on another day: those years are run too.
    else if (draw && moved(draw(p, w.paths.slump(w.salesOf(p)), w.paths.crisisDay(p)), base.events[p] ?? [])) look.push(p)
    const parts = new Map<string, State>()
    yield* tryYears(w, state, look, (_i, p, run, events, sim) => {
      const was = base.ran_out[p] < 0, own = was || sim.broke !== null ? choice : w.relevant(choice, w.idsOf(base.events[p]))
      let now = sim.broke === null
      const owed = sim.broke === null ? sim.drawn[H - 1] : 0
      const m = new Float32Array(POINTS)
      if (was !== now) { const s = run.settle(events, w.salesOf(p), sim); run.money(events, w.salesOf(p), s.sim, m, 0, STEP, s.back) }
      const day = sim.broke ?? -1
      if (own !== choice) {                              // the parts that have nothing to do with this year must not be what saves it
        const id = own.join(), s = parts.get(id) ?? w.build(own)
        parts.set(id, s)
        for (const _ of tryYears(w, s, [p], (_j, _p, _r, _e, only) => { now = own.some((v) => v > 0) && only.broke === null })) { /* one year */ }
      }
      if (was === now) return
      through[p] = now ? 1 : 0; got += now ? 1 : -1
      if (now) { back++; if (line && owed > 1e-6) { debt++; owes += owed } } else lost++
      changed.push(p); rows.push(m); when.push(day)
    })
  }
  const s = nothing ? found : yield* pause(search(prepare(state, { fixedSales: true }), state.rows, { first: true, skip: skipOver(state), triples: true }))
  const singles = s.base.broke !== null ? [] : s.alone.filter((a) => a?.broke != null).map((a) => a!.row), pairs = s.pairs.map((p): [number, number] => [Math.min(...p.rows), Math.max(...p.rows)])
  const arrays = new Float32Array(rows.length * POINTS)
  rows.forEach((m, i) => arrays.set(m, i * POINTS))
  return {
    key, items, money: w.price(choice), price: w.cost(choice), price_next: w.next(choice), kept_apart: keptOf(w, choice), on_frontier: false, got_through: got, of_100: hundred(got, n), back, lost, back_with_debt: debt, owes_after: debt ? owes / debt : 0,
    through, changed: Int32Array.from(changed), changed_money: arrays, changed_ran_out: Int16Array.from(when),
    needed: s.base.broke !== null ? 0 : singles.length ? 1 : pairs.length ? 2 : s.triples.length ? 3 : 4, singles_left: singles, pairs_left: pairs, ready_in: [...choice].reduce((d, v, i) => v ? Math.max(d, w.offers[i].levels[v - 1].ready_in) : d, 0),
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
  const name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1), WEAK = 'Weak sales, no blow'
  // weak sales go first: they are the cause that no list of blows shows
  const top = [...causes.values()].sort((a, b) => (a.blows.length ? 1 : 0) - (b.blows.length ? 1 : 0) || b.count - a.count).map((c) => ({ ...c, share: c.count / out, text: c.blows.length ? upper(list(c.blows.map(name))) : WEAK }))
  const share = need.map((v) => out ? v / out : 0) as Why['need'], best = share.indexOf(Math.max(...share))
  const by_blow = [...holds].map((v, b) => ({ blow: b, share: out ? v / out : 0 })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share)
  return {
    examined, ran_out: out, need: share, causes: top, by_blow, behind: [...(share[0] > 0 ? [{ blow: null, name: WEAK, share: share[0] }] : []), ...by_blow.map((x) => ({ ...x, name: k.infos[x.blow].name }))],
    text: !out ? 'No year ran out.' : `Of the years that ran out, ${percent(share[best])} needed ${best === 0 ? 'no blow: weak sales were enough' : best === 3 ? 'three blows or more' : `${word(best)} blow${best === 1 ? '' : 's'}`}.`,
  }
}

// ---------------------------------------------------------------------------------------------- the whole

export function* steps(company: Company, context: Context, options: Options, tell_: (p: Progress) => void): Steps<StressResult> {
  const t0 = performance.now(), ms: StressResult['ms'] = {}, parts = options.parts ?? ALL
  const timed = function* <T>(part: Part, g: Steps<T>): Steps<T> { const t = performance.now(); const v = yield* g; ms[part] = performance.now() - t; return v }
  const k = open(company, context, options), { cannot } = offersFor(k.company, k.context, accountsOf(k.company, k.context), options.ready_within)
  const left_out = [...k.left_out, ...cannot.map((c) => ({ what: 'protection' as const, id: c.id, name: PROTECTIONS.find((p) => p.id === c.id)!.name, reason: c.reason }))]
  tell_({ kind: 'start', settings: k.settings, company: k.company, filled: k.filled, library: k.infos, left_out })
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
  if (parts.includes('plans')) { result.plans = yield* timed('plans', planning(k, luck!, base!, years!, found!, mainOf(result.blows!), (done, total) => tell_({ kind: 'plans-working', done, total }))); tell_({ kind: 'plans', plans: result.plans }); yield }
  if (parts.includes('why')) { result.why = yield* timed('why', whyRanOut(k, base!)); tell_({ kind: 'why', why: result.why }) }
  ms.total = performance.now() - t0
  return result
}

const next = (): Promise<void> => new Promise((done) => { if (typeof MessageChannel === 'undefined') { setTimeout(done, 0); return } const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done() }; c.port2.postMessage(0) })

/** Runs in slices of about 16 ms, so that a worker can hear «cancel» and a page can breathe. */
export async function runStressTest(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): Promise<StressResult> {
  const g = steps(company, context, options, onProgress)
  for (;;) {
    const until = performance.now() + 16
    do { const n = g.next(); if (n.done) return n.value } while (performance.now() < until)
    await next()
    if (options.cancelled?.()) throw new CancelledError()
  }
}
const finish = <T>(g: Steps<T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
/** The same in one go, for tests, scripts and quick recalculations. */
export function runNow(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): StressResult { return finish(steps(company, context, options, onProgress)) }

// ------------------------------------------------------------------------------------- single questions

function withPlan(k: Case, plan?: { protection: string; level: number }[]): State {
  if (!plan?.length) return k.state
  const { offers } = offersFor(k.company, k.context, accountsOf(k.company, k.context)), none = new Float32Array(0), w = new Workshop(k.state, offers, { first: new Float64Array(0), count: k.rows.length, years: 0, seed: k.settings.seed }, k.paths, { n: 0, ran_out: new Int16Array(0), room: none, cut: new Uint8Array(0), fell: new Uint8Array(0), events: [] })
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
