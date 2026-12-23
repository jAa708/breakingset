// runStressTest: everything the page shows, each part as soon as it is ready. The contract is types.ts.

import type {
  AverageYear, BlowAlone, BlowInfo, BlowsNeeded, BreakingSet, Company, Context, ExampleYear, LeftOut, Options, PairCell, Part, Plan, PlanItem, PlayedBlow, Plans, Progress, ProtectionInfo, RandomYears, Sensitivity, Settings, StressResult, Why, YearsChunk,
} from './types.ts'
import { CancelledError } from './types.ts'
import { validateCompany } from '../../engine/src/types.ts'
import { H, POINTS, STEP, prepare, start, type Runner, type State } from './model.ts'
import { buildPaths, seasonOf, type SalesPaths } from './sales.ts'
import { CRISIS, aim, regionOf, sizeClass, type Row } from './library.ts'
import { createDraw, throwLuck, type Luck, type Played } from './draw.ts'
import { active, pairKey, search, type Search } from './sets.ts'
import { offers as offersFor, PROTECTIONS, type Offer } from './protections.ts'
import { Workshop, frontier, skipOver, tryYears, unbroken, type Base, type Choice } from './plans.ts'
import { phrase, sentence, tell } from './story.ts'
import { dateOf, list, moneyIn, onceIn, percent, upper, word } from './format.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }

const SHOWN = 8                                        // plans on the slider, the marks apart
const ALL: Part[] = ['average', 'years', 'blows', 'plans', 'why']
type Steps<T> = Generator<void, T>
const pause = function* <T>(g: Generator<unknown, T>): Steps<T> { let n = g.next(); while (!n.done) { yield; n = g.next() } return n.value }

/** A company, its blows and its luck, ready for any question. */
export interface Case { company: Company; context: Context; options: Options; state: State; rows: Row[]; infos: BlowInfo[]; left_out: LeftOut[]; paths: SalesPaths; settings: Settings; names: (string | undefined)[] }

export function open(company: Company, context: Context = {}, options: Options = {}): Case {
  validateCompany(company)
  const o = options, common = (SECTORS.sectors as Record<string, { season: { typical: number[] } }>)[company.sector]?.season.typical
  const c = o.history ? { ...company, season: seasonOf(o.history, common ?? company.season) } : company
  const crisis = o.crisis ? Math.min(0.999, Math.max(0, o.crisis.per_year ?? CRISIS.per_year)) : 0
  const paths = buildPaths(c, { lib: o.sales, history: o.history, seed: o.seed ?? 1, crisis, trend: o.trend ?? 0 })
  const { rows, infos, left_out } = aim(c, context, o, paths.fall)
  const settings: Settings = {
    days: 365, step: STEP, points: POINTS, years: o.years ?? 10000, seed: o.seed ?? 1, grace_days: 10, links: o.links ?? 'all', frequency: o.frequency ?? 'by-company', crisis_per_year: o.sales ? crisis : 0,
    sales_from: paths.from, sales_note: paths.note, start_date: dateOf(c.start_day, 0), size: sizeClass(context), region: regionOf(c, context),
  }
  return { company: c, context, options, state: start(c, rows, o.trend ?? 0), rows, infos, left_out, paths, settings, names: rows.map((b, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

const lowest = (m: Float32Array): [number, number] => { let k = 0; for (let t = 1; t < m.length; t++) if (m[t] < m[k]) k = t; return [m[k], k] }
const daily = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { const sim = r.run(events, sales), m = new Float32Array(H); r.money(events, sim, m); return { sim, money: m } }
const shown = (c: Company, e: Played): PlayedBlow => ({ blow: e.row, day: e.day, date: dateOf(c.start_day, e.day), size: e.size, duration: e.duration, share: e.share })

// ------------------------------------------------------------------------------------------------- average

export function averageYear(k: Case): AverageYear {
  const r = prepare(k.state), { sim, money: m } = daily(r, [], k.state.flat), c = k.company
  let later: number | null = null
  if (sim.broke === null) later = prepare(k.state, 1095).run([], new Float64Array(36).fill(k.state.flat[0])).broke
  const cash = Float32Array.from(sim.cash, (v) => Number.isFinite(v) ? v : 0), drawn = Float32Array.from(sim.drawn, (v) => Number.isFinite(v) ? v : 0), last = sim.broke ?? H - 1, [low, day] = lowest(m)
  const result = sim.cash[last] - sim.drawn[last] - (c.cash - c.line.drawn), when = sim.broke === null ? null : dateOf(c.start_day, sim.broke)
  return {
    ran_out: sim.broke, ran_out_date: when, later, money: m, cash, drawn, lowest: low, lowest_day: day, yearly_result: result,
    text: when ? `If nothing changes, cash runs out on ${when}.` : later ? `If nothing changes, it gets through this year, but cash runs out in about ${Math.round(later / 30.4375)} months.` : result >= 0 ? 'If nothing changes, it gets through the year and ends with more money than it started.' : 'If nothing changes, it gets through the year, but ends with less money than it started.',
  }
}

/** What a normal year leaves: cash minus debt, end against start. A company that runs out has none. */
function surplus(k: Case): number { const s = prepare(k.state).run([], k.state.flat), c = k.company; return s.broke !== null ? -1 : s.cash[H - 1] - s.drawn[H - 1] - c.cash + c.line.drawn }

// --------------------------------------------------------------------------------------------- random years

export function* randomYears(k: Case, luck: Luck, chunk?: (c: YearsChunk) => void): Steps<{ years: RandomYears; base: Base }> {
  const n = k.settings.years, r = prepare(k.state), draw = createDraw(k.rows, luck), sales = new Float64Array(12)
  const all = new Float32Array(n * POINTS), ran_out = new Int16Array(n).fill(-1), room = new Float32Array(n), cut = new Uint8Array(n), events: Base['events'] = new Array(n)
  const quiet = new Map<number, number>(), examples: ExampleYear[] = [], hist: number[] = []
  let got = 0, sent = 0
  const send = (to: number) => { if (chunk && to > sent) { chunk({ from: sent, count: to - sent, money: all.slice(sent * POINTS, to * POINTS), ran_out: ran_out.slice(sent, to), done: to, total: n, got_through: got }); sent = to } }
  for (let p = 0; p < n; p++) {
    const i = k.paths.fill(p, sales), list = draw(p, k.paths.slump(sales), k.paths.crisisDay(p))
    events[p] = list.length ? list : null; hist[list.length] = (hist[list.length] ?? 0) + 1
    const same = list.length || i < 0 ? undefined : quiet.get(i)
    if (same !== undefined && p >= 60) { all.copyWithin(p * POINTS, same * POINTS, (same + 1) * POINTS); ran_out[p] = ran_out[same]; room[p] = room[same]; cut[p] = cut[same] }     // same sales, no blow: the same year
    else {
      const sim = r.run(list, sales)
      r.money(list, sim, all, p * POINTS, STEP)
      room[p] = sim.min_room; cut[p] = sim.reacted === null ? 0 : 1; if (sim.broke !== null) ran_out[p] = sim.broke
      if (!list.length && i >= 0 && same === undefined) quiet.set(i, p)
      if (p < 60) { const m = new Float32Array(H); r.money(list, sim, m); examples.push({ year: p, ran_out: sim.broke, events: list.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), money: m }) }
    }
    if (ran_out[p] < 0) got++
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
    years: { n, got_through: got, of_100: hundred(got, n), money: all, ran_out, still_going: left, bands, median_day: median, examples, blows_per_year: Float32Array.from({ length: hist.length }, (_, i) => (hist[i] ?? 0) / n) },
    base: { n, ran_out, room, cut, events },
  }
}
/** 9,990 of 10,000 is not «100 of 100», and 3 of 10,000 is not «0 of 100». */
export const hundred = (got: number, n: number) => got === n ? 100 : got === 0 ? 0 : Math.min(99, Math.max(1, Math.round(got / n * 100)))

// ------------------------------------------------------------------------------------------------- blows

const chance = (b: Row) => 1 - Math.exp(-b.r)
/** Rough chance of all of them in one year: the products of section 6 of the specification, with the links of these blows. */
function together(rows: readonly Row[], infos: readonly BlowInfo[], set: number[]): number {
  const p = (i: number) => rows[i].in_years ? chance(rows[i]) : infos[i].per_year, link = (a: number, b: number) => rows[a].links.find((l) => l.to === b)?.s ?? 0
  const pair = (a: number, b: number) => Math.min(p(a), p(b), p(a) * p(b) + p(a) * link(a, b) * (1 - p(b)) + p(b) * link(b, a) * (1 - p(a)))
  if (set.length === 1) return p(set[0])
  if (set.length === 2) return pair(set[0], set[1])
  const [a, b, c] = set, ab = pair(a, b), ac = pair(a, c), bc = pair(b, c)
  return Math.min(ab, ac, bc, ab * ac * bc / (p(a) * p(b) * p(c)))
}

/** The full story of a set of blows on given days. */
export function playSet(k: Case, state: State, events: Played[]): BreakingSet {
  const r = prepare(state), { sim, money: m } = daily(r, events, state.flat), names = events.map((e) => k.names[e.row]), p = together(state.rows, k.infos, events.map((e) => e.row))
  return {
    blows: events.map((e) => e.row), events: events.map((e) => shown(k.company, e)), ran_out: sim.broke ?? -1, ran_out_date: sim.broke === null ? '' : dateOf(k.company.start_day, sim.broke), lasts: sim.broke === null ? -1 : sim.broke - events[0].day,
    per_year: p, once_in: onceIn(p), proposed_by_ai: names.some(Boolean), story: tell(r, k.context, events, sim, m, names), money: m,
    only: events.length < 2 ? [] : events.map((e) => { const o = daily(r, [e], state.flat).money, [low, day] = lowest(o); return { blow: e.row, money: o, lowest: low, lowest_day: day } }),
    text: sentence(r, k.context, events, sim.broke, names),
  }
}

export function* blowsNeeded(k: Case): Steps<{ blows: BlowsNeeded; found: Search }> {
  const r = prepare(k.state, H, true), found = yield* pause(search(r, k.rows, { limits: true, triples: true })), plain = prepare(k.state)
  const alone: BlowAlone[] = []
  for (const b of k.rows) {
    const a = found.alone[b.index]
    if (!a) { alone.push({ blow: b.index, breaks: false, start: 0, ran_out: null, lasts: null, lowest: 0, lowest_day: 0, breaks_at: null, breaks_at_text: null, money: new Float32Array(0) }); continue }
    const m = daily(plain, [a.event], k.state.flat).money, [low, day] = lowest(m)
    alone.push({ blow: b.index, breaks: a.broke !== null, start: a.event.day, ran_out: a.broke, lasts: a.broke === null ? null : a.broke - a.event.day, lowest: low, lowest_day: day, breaks_at: a.breaks_at, breaks_at_text: found.base.broke === null ? from(b, a.breaks_at, k.company) : null, money: m })
    yield
  }
  const sets: BreakingSet[] = []
  // A company that runs out with no blow has no smallest set: the empty one is enough.
  if (found.base.broke === null) for (const a of found.alone) if (a?.broke != null) sets.push(playSet(k, k.state, [a.event]))
  for (const p of [...found.pairs, ...found.triples]) { sets.push(playSet(k, k.state, p.events)); yield }
  // The blows nobody can place on a calendar are equal; the likeliest goes first, and among equals the one that lasts less.
  sets.sort((a, b) => a.blows.length - b.blows.length || b.per_year - a.per_year || a.lasts - b.lasts)
  const where = new Map(sets.flatMap((s, i) => s.blows.length === 2 ? [[pairKey(s.blows[0], s.blows[1]), i] as const] : []))
  const pairs: PairCell[] = [], live = k.rows.filter(active)
  for (let j = 1; j < live.length; j++) for (let i = 0; i < j; i++) {
    const a = live[i].index, b = live[j].index, s = where.get(pairKey(a, b)) ?? null, one = alone[a].breaks || alone[b].breaks || found.base.broke !== null
    pairs.push({ a, b, state: s !== null ? 'breaks' : one ? 'one-is-enough' : 'gets-through', set: s, lowest: s === null && !one ? found.lowest.get(pairKey(a, b)) ?? null : null })
  }
  const needed = (found.base.broke !== null ? 0 : sets.length ? sets[0].blows.length : 4) as BlowsNeeded['needed']
  const wanted = k.options.focus
  const text = ['It runs out of cash without any blow.', 'One blow is enough to bring it down.', 'It takes two blows to bring it down.', 'It takes three blows to bring it down.', 'No set of up to three blows brings it down.'][needed]
  return { blows: { needed, text, alone, pairs, sets, main: sets.length ? Math.max(0, wanted ? sets.findIndex((s) => s.blows.length === wanted.length && s.blows.every((b) => wanted.includes(k.infos[b].key))) : 0) : null, tested: found.tested }, found }
}
function from(b: Row, v: number | null, c: Company): string | null {
  if (v === null || !b.dial) return null
  if (v === 0) return 'breaks it at any size'
  switch (b.type) {
    case 'customer_late': return `breaks it from ${Math.ceil(v)} days late`
    case 'lawsuit': return `breaks it from ${moneyIn(c.currency)(v * c.revenue_per_day)}`
    case 'rates_up': return `breaks it from ${(v * 100).toFixed(1)} points more`
    case 'demand_fall': return `breaks it from ${percent(v)} less sales`
    case 'key_person': return `breaks it from ${percent(v)} of sales`
    case 'input_price': case 'currency': case 'staff_cost': return `breaks it from ${percent(v)} dearer`
    default: return `breaks it from ${Math.round(v)} days`
  }
}

// ------------------------------------------------------------------------------------------------- plans

export function* planning(k: Case, luck: Luck, base: Base, years: RandomYears, found: Search, main: BreakingSet | null, tick: (done: number, total: number) => void): Steps<Plans> {
  const { offers, cannot } = offersFor(k.company, k.context, surplus(k), k.options.ready_within)
  const w = new Workshop(k.state, offers, luck, k.paths, base), zero = new Uint8Array(offers.length)
  const TOTAL = 100
  const alone = new Map<string, number>()
  // 1. the frontier on a sample
  let g = frontier(w, undefined, alone), n = g.next()
  while (!n.done) { tick(Math.min(45, 45 * n.value / 15000), TOTAL); yield; n = g.next() }
  let chosen = n.value
  if (chosen.length > SHOWN) chosen = chosen.filter((_, i) => i === 0 || i === chosen.length - 1 || Math.floor(i * (SHOWN - 1) / (chosen.length - 1)) !== Math.floor((i - 1) * (SHOWN - 1) / (chosen.length - 1)))
  // 2. the cheapest with which one blow, or two, are not enough
  const known = [...(found.base.broke !== null ? [[]] : []), ...found.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...found.pairs.map((p) => p.events)]
  const marks: (Choice | null)[] = []
  for (const size of [1, 2] as const) {
    if (!known.some((s) => s.length <= size)) { marks.push(zero); continue }
    if (!offers.length) { marks.push(null); continue }
    // Neither mark counts on the bank: three in four credit lines of small firms last a year or less, and the lender keeps the last word.
    const u = unbroken(w, size, known.filter((s) => s.length <= size), (i) => !offers[i].levels[0].bank)
    let s = u.next()
    while (!s.done) { tick(45 + (size - 1) * 15 + Math.min(14, s.value / 1200), TOTAL); yield; s = u.next() }
    marks.push(s.value?.choice ?? null)
  }
  // 3. every plan that is shown, on every year
  const keys = new Map<string, Choice>([[zero.join(), zero]])
  for (const c of [...chosen.map((x) => x.choice), ...marks]) if (c) keys.set(c.join(), c)
  const plans: (Plan & { key: string })[] = []
  let done = 0
  for (const [key, choice] of keys) {
    plans.push(yield* full(k, w, choice, key, years, found))
    tick(75 + 25 * ++done / keys.size, TOTAL); yield
  }
  plans.sort((a, b) => a.price - b.price || b.got_through - a.got_through)
  let most = -1
  for (const p of plans) { p.on_frontier = p.got_through > most; most = Math.max(most, p.got_through) }
  const mark = marks.map((c) => c?.join() ?? null), keep = plans.filter((p) => p.on_frontier || mark.includes(p.key))
  const where = (m: string | null) => m === null ? null : keep.findIndex((p) => p.key === m)
  const back_at = new Int8Array(base.n).fill(-1)
  for (let i = keep.length - 1; i >= 0; i--) for (let p = 0; p < base.n; p++) if (keep[i].through[p]) back_at[p] = i
  const protections = PROTECTIONS.map((e): ProtectionInfo => {
    const i = offers.findIndex((o) => o.entry === e), o = offers[i], no = cannot.find((c) => c.id === e.id)
    const levels = o?.levels.map((l, j) => ({ name: l.name, what: l.what, price: l.price, price_next: l.price_next, ready_in: l.ready_in, got_through_alone: alone.get(`${i},${j + 1}`) ?? years.got_through })) ?? []
    const used = keep.some((p) => p.items.some((t) => t.protection === e.id)), helps = levels.some((l) => l.got_through_alone > years.got_through + base.n * 0.0005)
    const verdict = no ? 'cannot-be-used' : used ? 'in-a-plan' : helps ? 'not-worth-it-here' : 'does-not-help'
    return {
      id: e.id, name: e.name, plain: e.plain, levels, verdict, reason: no ? no.reason : used ? 'It is part of one of the plans.' : helps ? 'It helps, but for the same money other protections get more years through.' : 'It does not get more years through, once its price is paid.',
      monday: e.monday, talk_to: e.talk_to, waits: e.waits, confidence: e.confidence, proxy: e.proxy, assumptions: e.assumptions, sources: e.sources,
    }
  })
  const no_single = where(mark[0]), no_pair = where(mark[1]), top = keep.filter((p) => p.on_frontier).at(-1)!, per = (p: Plan) => p.of_100
  const money = moneyIn(k.company.currency), names = (p: { items: PlanItem[] }) => list(p.items.map((t) => short(t, money)))
  const cost = (p: { price: number; sets_apart: number }) => `${money(p.price)} in the first year${p.sets_apart ? `, and ${money(p.sets_apart)} borrowed and kept apart` : ''}`
  const text = [
    keep.length > 1 && per(top) === per(keep[0]) ? `It already gets through ${per(top)} of 100 years: no plan of the list changes that number.`
      : keep.length > 1 && top.got_through > keep[0].got_through ? `For ${cost(top)}, it gets through ${per(top)} of 100 years instead of ${per(keep[0])}.` : 'No protection of the list gets more years through, once its price is paid.',
    no_pair === 0 ? 'No two blows bring it down as it is today.' : no_pair !== null ? `The cheapest plan with which no two blows bring it down costs ${cost(keep[no_pair])}: ${names(keep[no_pair])}.` : 'We did not find a plan with which no two blows bring it down.',
  ].join(' ')
  return { plans: keep.map(({ key: _, ...p }) => p), no_single, no_pair, first_step: firstStep(k, keep, no_pair, money), for_main: forMain(k, w, main, cost, names), back_at, protections, text }
}

/** The knee of the curve. Going up the slider, a step is worth taking while each pair it closes costs less than the average pair of the whole
 *  solution. A blow that is enough on its own is worth all the pairs it is in. */
function firstStep(k: Case, plans: Plan[], no_pair: number | null, money: (x: number) => string): Plans['first_step'] {
  const live = k.rows.filter(active).length, open = (p: Plan) => { const s = p.singles_left.length; return p.pairs_left.length + s * (live - s) + s * (s - 1) / 2 }, zero = plans[0]
  if (zero.needed === 0 || zero.needed > 2) return null
  const whole = plans[no_pair ?? plans.length - 1], closed = open(zero) - open(whole)
  if (closed <= 0 || whole.price <= 0) return null
  const each = whole.price / closed
  let at = 0
  plans.forEach((p, i) => { const less = open(plans[at]) - open(p); if (i && p.on_frontier && less > 0 && p.price > plans[at].price && (p.price - plans[at].price) / less <= each) at = i })
  if (!at) return null
  const p = plans[at], line = p.items.find((t) => t.protection === 'credit_line'), is = (v: number) => v === 1 ? 'is' : 'are', before = zero.singles_left.length, after = p.singles_left.length, left = p.pairs_left.length
  const text = [
    `Where to start: ${list(p.items.map((t) => short(t, money)))}, for ${money(p.price)} in the first year.`,
    before ? `Today ${word(before)} blow${before === 1 ? '' : 's'} ${is(before)} enough to bring it down; with this, ${after ? `${word(after)} still ${is(after)}` : 'none is'}. ${left ? `${upper(word(left))} pair${left === 1 ? '' : 's'} of blows still ${left === 1 ? 'does' : 'do'}.` : 'No pair of blows does either.'}`
      : `The pairs of blows that bring it down go from ${zero.pairs_left.length} to ${p.pairs_left.length}.`,
    p.sets_apart ? `The reserve is borrowed: ${money(p.sets_apart)}, to be paid back over three years.` : '',
    line ? 'A credit line is a loan: what is used is paid back at 9% a year, and the bank can cut it. That is why it does not count for the plan safe from any two blows.' : '',
  ].filter(Boolean).join(' ')
  return { plan: at, pairs_before: zero.pairs_left.length, pairs_after: p.pairs_left.length, singles_before: zero.singles_left.length, singles_after: p.singles_left.length, text }
}

const mainOf = (b: BlowsNeeded): BreakingSet | null => b.main === null ? null : b.sets[b.main]
const itemOf = (w: Workshop, i: number, v: number): PlanItem => { const o = w.offers[i], l = o.levels[v - 1]; return { protection: o.entry.id, level: v, name: o.entry.name, price: l.price, price_next: l.price_next, what: l.what, amount: l.amount } }
const SHORT: Record<string, string> = {
  cash_reserve: 'a cash reserve', credit_line: 'a credit line', customer_cap: 'a cap on the largest customer', second_supplier: 'a second supplier', supplier_terms: 'longer terms with suppliers', faster_collection: 'getting paid sooner', credit_insurance: 'credit insurance',
  business_interruption: 'insurance for the days closed', cyber_cover: 'tested backups', price_contracts: 'fixed prices', variable_costs: 'costs that follow sales', cross_training: 'a trained second person', spare_equipment: 'a service contract for the key machine', second_channel: 'a second sales channel', liability_insurance: 'liability insurance',
}
const short = (t: PlanItem, money: (x: number) => string) => `${SHORT[t.protection] ?? t.name.toLowerCase()}${t.amount ? ` of ${money(t.amount)}` : ''}`

/** The cheapest plan of one or two protections that gets through the year of the set on the screen. It does not count on the bank either. */
function forMain(k: Case, w: Workshop, set: BreakingSet | null, cost: (p: { price: number; sets_apart: number }) => string, names: (p: { items: PlanItem[] }) => string): Plans['for_main'] {
  if (!set) return null
  const zero = new Uint8Array(w.offers.length), ids = new Set(set.blows.map((b) => k.rows[b].id)), levels = w.offers.flatMap((o, i) => o.levels[0].bank || (o.answers && ![...o.answers].some((id) => ids.has(id))) ? [] : o.levels.map((_, j) => zero.with(i, j + 1)))
  const lowest = (c: Choice): number | null => {
    const s = w.build(c), r = prepare(s), list = set.events.map((e): Played => { const b = s.rows[e.blow]; return { row: e.blow, type: b.type, target: b.target, day: e.day, size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad)), share: b.bad_share } }), { sim, money: m } = daily(r, list, s.flat)
    return sim.broke === null ? Math.min(...m) : null
  }
  let best: { choice: Choice; price: number; low: number } | null = null
  const look = (c: Choice) => { const p = w.price(c); if (best && p >= best.price) return; const low = lowest(c); if (low !== null) best = { choice: c, price: p, low } }
  for (const c of levels) look(c)
  for (let i = 0; i < levels.length; i++) for (let j = i + 1; j < levels.length; j++) { const a = levels[i].findIndex((v) => v), b = levels[j].findIndex((v) => v); if (a !== b) look(levels[i].with(b, levels[j][b])) }
  if (!best) return null
  const found = best as { choice: Choice; price: number; low: number }, items = [...found.choice].flatMap((v, i) => v ? [itemOf(w, i, v)] : []), sets_apart = items.find((t) => t.protection === 'cash_reserve')?.amount ?? 0
  const p = { items, price: found.price, price_next: w.next(found.choice), sets_apart, lowest: found.low }
  return { ...p, text: `What gets it through this year for the least money: ${names(p)}. It costs ${cost(p)}.` }
}

function* full(k: Case, w: Workshop, choice: Choice, key: string, years: RandomYears, found: Search): Steps<Plan & { key: string }> {
  const n = w.years.n, state = w.build(choice), nothing = choice.every((v) => !v), base = w.years, through = Uint8Array.from(base.ran_out, (v) => v < 0 ? 1 : 0)
  const items = [...choice].flatMap((v, i) => v ? [itemOf(w, i, v)] : [])
  const changed: number[] = [], rows: Float32Array[] = [], when: number[] = []
  let got = years.got_through, back = 0, lost = 0, owes = 0
  const loan = state.company.loans.find((l) => l.id === 'reserve'), reserve = loan ? stillOwed(loan) : 0
  if (!nothing) {
    const slack = w.slack(choice, state), later = w.later(state), redraw = w.redraws(state), draw = redraw ? createDraw(state.rows, w.luck) : null
    const look: number[] = []
    for (let p = 0; p < n; p++) if (base.ran_out[p] >= 0 || base.room[p] < slack || (later && base.cut[p])) look.push(p)
    // Drawn again with other chances, a year can hold a blow on another day: those years are run too.
    else if (draw && moved(draw(p, w.paths.slump(w.salesOf(p)), w.paths.crisisDay(p)), base.events[p] ?? [])) look.push(p)
    const parts = new Map<string, State>()
    yield* tryYears(w, state, look, (_i, p, run, events, sim) => {
      const was = base.ran_out[p] < 0, own = was || sim.broke !== null ? choice : w.relevant(choice, w.idsOf(base.events[p]))
      let now = sim.broke === null
      if (own !== choice) {                              // the parts that have nothing to do with this year must not be what saves it
        const id = own.join(), s = parts.get(id) ?? w.build(own)
        parts.set(id, s)
        for (const _ of tryYears(w, s, [p], (_j, _p, _r, _e, alone) => { now = own.some((v) => v > 0) && alone.broke === null })) { /* one year */ }
      }
      if (was === now) return
      through[p] = now ? 1 : 0; got += now ? 1 : -1; if (now) { back++; owes += sim.drawn[H - 1] + reserve } else lost++
      const m = new Float32Array(POINTS)
      run.money(events, sim, m, 0, STEP)
      changed.push(p); rows.push(m); when.push(sim.broke ?? -1)
    })
  }
  const s = nothing ? found : yield* pause(search(prepare(state, H, true), state.rows, { first: true, skip: skipOver(state), triples: true }))
  const singles = s.base.broke !== null ? [] : s.alone.filter((a) => a?.broke != null).map((a) => a!.row), pairs = s.pairs.map((p): [number, number] => [Math.min(...p.rows), Math.max(...p.rows)])
  const arrays = new Float32Array(rows.length * POINTS)
  rows.forEach((m, i) => arrays.set(m, i * POINTS))
  return {
    key, items, price: w.price(choice), price_next: w.next(choice), on_frontier: false, got_through: got, of_100: hundred(got, n), back, lost, sets_apart: loan?.balance ?? 0, owes_after: back ? owes / back : 0, through, changed: Int32Array.from(changed), changed_money: arrays, changed_ran_out: Int16Array.from(when),
    needed: s.base.broke !== null ? 0 : singles.length ? 1 : pairs.length ? 2 : s.triples.length ? 3 : 4, singles_left: singles, pairs_left: pairs, ready_in: items.reduce((d, t) => Math.max(d, w.offers.find((o) => o.entry.id === t.protection)!.levels[t.level - 1].ready_in), 0),
  }
}
/** Balance after the twelve payments of the year, at the rate of the loan. */
const stillOwed = (l: { balance: number; payment_month: number; months_left: number }) => { let r = 0.006, b = l.balance; for (let i = 0; i < 30; i++) { const f = l.balance * r / (1 - (1 + r) ** -l.months_left) - l.payment_month; r -= f / (l.balance * 0.6) } for (let i = 0; i < 12; i++) b = b * (1 + r) - l.payment_month; return b }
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
  const name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1)
  const top = [...causes.values()].sort((a, b) => b.count - a.count).map((c) => ({ ...c, share: c.count / out, text: c.blows.length ? upper(list(c.blows.map(name))) : 'Weak sales alone, with no blow' }))
  const share = need.map((v) => out ? v / out : 0) as Why['need']
  const best = share.indexOf(Math.max(...share))
  return {
    examined, ran_out: out, need: share, causes: top, by_blow: [...holds].map((v, b) => ({ blow: b, share: out ? v / out : 0 })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share),
    text: !out ? 'No year ran out.' : `Of the years that ran out, ${percent(share[best])} needed ${best === 0 ? 'no blow: weak sales were enough' : best === 3 ? 'three blows or more' : `${word(best)} blow${best === 1 ? '' : 's'}`}.`,
  }
}

// ---------------------------------------------------------------------------------------------- the whole

export function* steps(company: Company, context: Context, options: Options, tell_: (p: Progress) => void): Steps<StressResult> {
  const t0 = performance.now(), ms: StressResult['ms'] = {}, parts = options.parts ?? ALL
  const timed = function* <T>(part: Part, g: Steps<T>): Steps<T> { const t = performance.now(); const v = yield* g; ms[part] = performance.now() - t; return v }
  const k = open(company, context, options)
  const { cannot } = offersFor(k.company, context, surplus(k), options.ready_within)
  const left_out = [...k.left_out, ...cannot.map((c) => ({ what: 'protection' as const, id: c.id, name: PROTECTIONS.find((p) => p.id === c.id)!.name, reason: c.reason }))]
  tell_({ kind: 'start', settings: k.settings, library: k.infos, left_out })
  const result: StressResult = { company: k.company, context, settings: k.settings, library: k.infos, left_out, ms }
  if (parts.includes('average')) { const t = performance.now(); result.average = averageYear(k); ms.average = performance.now() - t; tell_({ kind: 'average', average: result.average }); yield }
  let luck: Luck | undefined, base: Base | undefined, found: Search | undefined
  if (parts.some((p) => p === 'years' || p === 'plans' || p === 'why')) {
    luck = throwLuck(k.rows, k.settings.seed, k.settings.years); yield
    const y = yield* timed('years', randomYears(k, luck, (chunk) => tell_({ kind: 'years-chunk', chunk })))
    result.years = y.years; base = y.base
    tell_({ kind: 'years', years: y.years }); yield
  }
  if (parts.includes('blows') || parts.includes('plans')) { const b = yield* timed('blows', blowsNeeded(k)); result.blows = b.blows; found = b.found; tell_({ kind: 'blows', blows: b.blows }); yield }
  if (parts.includes('plans')) { result.plans = yield* timed('plans', planning(k, luck!, base!, result.years!, found!, mainOf(result.blows!), (done, total) => tell_({ kind: 'plans-working', done, total }))); tell_({ kind: 'plans', plans: result.plans }); yield }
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
  const { offers } = offersFor(k.company, k.context, surplus(k)), w = new Workshop(k.state, offers, { first: new Float64Array(0), count: k.rows.length, years: 0, seed: k.settings.seed }, k.paths, { n: 0, ran_out: new Int16Array(0), room: new Float32Array(0), cut: new Uint8Array(0), events: [] })
  const c = new Uint8Array(offers.length)
  for (const p of plan) { const i = offers.findIndex((o) => o.entry.id === p.protection); if (i < 0 || !offers[i].levels[p.level - 1]) throw new RangeError('That protection or level does not apply to this company'); c[i] = p.level }
  return w.build(c)
}
/** Any blows on any days, each at its bad case, with or without a plan: for the cells of the triangle and for dragging a blow along the year. */
export function oneSet(company: Company, context: Context, options: Options, events: { blow: number; day: number }[], plan?: { protection: string; level: number }[]): BreakingSet {
  const k = open(company, context, options), s = withPlan(k, plan)
  const list = events.map(({ blow, day }): Played => { const b = s.rows[blow]; if (!b) throw new RangeError('Unknown blow'); return { row: blow, type: b.type, target: b.target, day, size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad)), share: b.bad_share } }).sort((a, b) => a.day - b.day)
  return playSet(k, s, list)
}
/** One of the random years in full. */
export function oneYear(company: Company, context: Context, options: Options, year: number, plan?: { protection: string; level: number }[]): ExampleYear {
  const k = open(company, context, options), s = withPlan(k, plan), sales = new Float64Array(12)
  k.paths.fill(year, sales)
  const first = new Float64Array(k.rows.length * (year + 1)), one = throwOne(k.rows.length, k.settings.seed, year)
  first.set(one, year * k.rows.length)
  const events = createDraw(s.rows, { first, count: k.rows.length, years: year + 1, seed: k.settings.seed })(year, k.paths.slump(sales), k.paths.crisisDay(year)), { sim, money: m } = daily(prepare(s), events, sales)
  return { year, ran_out: sim.broke, events: events.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), money: m }
}
import { u } from '../../engine/src/rng.ts'
const throwOne = (n: number, seed: number, p: number) => Float64Array.from({ length: n }, (_, b) => -Math.log(1 - u(seed, p, 1, b)))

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
    if (x === null || typeof x !== 'object' || (!Object.hasOwn(x, last) && keys[0] !== 'context')) throw new RangeError('Unknown field: ' + field)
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
export { phrase, type Offer }
