// runStressTest: everything the page shows, each part as soon as it is ready. The contract is types.ts.

import type {
  AverageYear, BlowAlone, BlowInfo, BlowsNeeded, BreakingSet, Bridge, Company, Context, Counts, ExampleYear, Filled, Hole, KeptApart, LeftOut, Options, PairCell, Part, Plan, PlanItem, PlayedBlow, Plans, Progress, ProtectionInfo, RandomYears, Range, Sensitivity, Settings, StressResult, Why, YearsChunk, ExtraBlow, Fear, Helpers, Closes, Growth, Guess, SalesHistory, ToBank,
} from './types.ts'
import { CancelledError } from './types.ts'
import { validateCompany } from '../../engine/src/types.ts'
import { u } from '../../engine/src/rng.ts'
import { H, POINTS, STEP, endsOf, holeOf, prepare, start, type Ledger, type Runner, type State } from './model.ts'
import { SALES_CAP, buildPaths, growthIn, seasonOf, type SalesPaths } from './sales.ts'
import { CRISIS, aim, impossible, regionOf, sizeClass, type Row } from './library.ts'
import { bad, createDraw, throwLuck, type Luck, type Played } from './draw.ts'
import { CLOSE, DATES, active, gridPair, gridTask, pairKey, pairsOut, pairsToTry, search, withGrid, type Cell, type GridTask, type Search } from './sets.ts'
import { PRICE_FROM, offers as offersFor, PROTECTIONS } from './protections.ts'
import { CEILING, Workshop, frontier, skipOver, tryYears, unbroken, type Base, type Choice } from './plans.ts'
import { phrase, sentence, stillShort, tell } from './story.ts'
import { accountsOf, complete, countryOf } from './complete.ts'
import { guessBehind } from './guesses.ts'
import { repairOf } from './repair.ts'
import { dateOf, exactIn, list, moneyIn, onceIn, percent, upper, word } from './format.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }

const SHOWN = 6                                        // plans on the slider, the marks apart
const ALL: Part[] = ['average', 'years', 'range', 'blows', 'plans', 'why']
/** A long calculation in small steps. Now and then it asks for pieces of the grid: whoever drives it does them there, or shares them among helpers (`Options.helpers`), and gives them back. */
export interface Ask { tasks: GridTask[]; done?: (count: number, total: number) => void }
export type Steps<T> = Generator<Ask | void, T, Cell[][] | undefined>
const pause = function* <T>(g: Generator<unknown, T>): Steps<T> { let n = g.next(); while (!n.done) { yield; n = g.next() } return n.value }

const CHUNK = 6                                        // pairs of each piece: about a tenth of a second
/** The pairs of several companies (as it is, and with each plan) on every combination of the dates. `first`: only which ones break. */
function* wholeGrid(list: { state: State; found: Search }[], done?: Ask['done'], first = false): Steps<Search[]> {
  const tasks: GridTask[] = [], of: number[] = []
  list.forEach(({ state, found }, i) => { if (found.base.broke === null) { const todo = pairsToTry(state, found.alone); for (let j = 0; j < todo.length; j += CHUNK) { tasks.push({ state, pairs: todo.slice(j, j + CHUNK), first }); of.push(i) } } })
  const cells = tasks.length ? (yield { tasks, done }) ?? [] : []
  return list.map(({ state, found }, i) => found.base.broke !== null ? found : withGrid(found, state.rows, cells.flatMap((c, j) => of[j] === i ? c : [])))
}

/** A company, its blows and its luck, ready for any question. */
export interface Case { given: { company: Company; context: Context }; company: Company; context: Context; filled: Filled[]; options: Options; state: State; rows: Row[]; infos: BlowInfo[]; left_out: LeftOut[]; paths: SalesPaths; settings: Settings; trend: number | Float64Array; names: (string | undefined)[] }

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
  const { company: c, context: x, filled } = complete(o.history ? { ...company, season: o.growing ? common ?? company.season : seasonOf(o.history, common ?? company.season) } : company, context)
  const cap = typeof o.sales_cap === 'number' && o.sales_cap > 1 ? o.sales_cap : SALES_CAP, limited = !!o.sales && cap < 8
  const crisis = o.crisis ? Math.min(0.999, Math.max(0, o.crisis.per_year ?? CRISIS.per_year)) : 0, on = o.sales ? crisis : 0
  const paths = buildPaths(c, { lib: o.sales, history: o.history, seed: o.seed ?? 1, crisis, trend: o.trend ?? 0, cap })
  // F11. A company that grows: each month of a normal year is over the average of the last twelve, that is the normal day, and the next one more.
  const trend = o.growing && o.history ? growthIn(o.history, cap) : o.trend ?? 0
  const { rows, infos, left_out } = aim(c, x, o, paths.fall)
  const settings: Settings = {
    days: 365, step: STEP, points: POINTS, years: o.years ?? 10000, seed: o.seed ?? 1, grace_days: 10, links: o.links ?? 'all', frequency: o.frequency ?? 'by-company', crisis_per_year: on,
    costs_note: 'When cash runs short, costs are cut once, days later. Wages, only as far as there is less work, with what is known that day: a blow that comes later does not make that cut larger, which can be a little pessimistic.',
    sales_cap: limited ? cap : null, sales_cap_note: limited ? `No month sells more than ${cap} times the normal month of its season: a company cannot sell much more than it can make. It is our assumption. In the library, 5.6% of the months that real businesses lived are over 1.5.` : 'No limit on what a month can sell.',
    dates_note: `${DATES.length} start days for each blow, every 15 days and every payday. A pair is tried on the ${(DATES.length ** 2).toLocaleString('en-US')} combinations of its two start days: other days are not tried.`,
    crisis_note: on > 0 ? `One year in ${Math.round(1 / on)} is like 2020.` : 'Years like 2020 are not among them.', regain: { part: Math.min(1, Math.max(0, o.regain?.part ?? 0)), days: Math.max(1, Math.round(o.regain?.days ?? 365)) },
    sales_from: paths.from, sales_note: paths.note, start_date: dateOf(c.start_day, 0), size: sizeClass(x), region: regionOf(c, x),
  }
  return { given: { company, context }, company: c, context: x, filled, options, state: start(c, rows, trend, x.equipment_year ?? 0, x.owner_needs), rows, infos, left_out, paths, settings, trend, names: rows.map((_, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

/** The same company with one more accepted blow, last in the library as when the page adds it. The rest is not worked out again. */
export function withBlow(k: Case, blow: ExtraBlow): Case {
  const options = { ...k.options, extra_blows: [...(k.options.extra_blows ?? []).filter((b) => b.id !== blow.id), blow] }, { rows, infos, left_out } = aim(k.company, k.context, options, k.paths.fall)
  return { ...k, options, state: start(k.company, rows, k.trend, k.context.equipment_year ?? 0, k.context.owner_needs), rows, infos, left_out, names: rows.map((_, i) => infos[i].proposed_by_ai ? infos[i].name : undefined) }
}

const lowest = (m: Float32Array): [number, number] => { let k = 0; for (let t = 1; t < m.length; t++) if (m[t] < m[k]) k = t; return [m[k], k] }
const daily = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { const sim = r.run(events, sales), m = new Float32Array(H); r.money(events, sales, sim, m); return { sim, money: m } }
const shown = (c: Company, e: Played): PlayedBlow => ({ blow: e.row, day: e.day, date: dateOf(c.start_day, e.day), size: e.size, duration: e.duration, share: e.share, ...(e.also ? { also: { type: e.also.type, target: e.also.target, day: e.day + e.also.later, date: dateOf(c.start_day, e.day + e.also.later), size: e.also.size, duration: e.also.duration, share: e.also.share } } : {}) })
const played = (rows: readonly Row[], blow: number, day: number): Played => { const b = rows[blow]; if (!b) throw new RangeError('Unknown blow'); return bad(b, day) }

// ------------------------------------------------------------------------------------------------- average

export function averageYear(k: Case): AverageYear {
  // One run to the end of the year: the line, the lowest point, the hole and the result are the same ledger.
  const r = prepare(k.state, { keep: true }), { sim, money: m } = daily(r, [], k.state.flat), c = k.company, long = Float64Array.from({ length: 37 }, (_, m) => k.state.flat[Math.min(11, m)])
  if (!sim.cash.every(Number.isFinite)) throw new RangeError('The figures of the company give no result: look for zeros too many, or too few.')
  const cash = Float32Array.from(sim.cash), drawn = Float32Array.from(sim.drawn), [low, day] = lowest(m), money = moneyIn(c.currency), waits = r.waits(sim), whole = holeOf(c, sim, waits), hole = whole.days ? whole : null, bridge = hole && hole.recovers !== null ? bridgeOf(c, hole, sim.reacted, []) : null
  const { broke } = sim, result = whole.ends_with - (c.cash - c.line.drawn), three = (co: Company) => prepare(start(co, k.rows, k.trend, k.context.equipment_year ?? 0, k.context.owner_needs), { days: 1095 }).run([], long)
  const later = broke === null ? three(c).broke : null, accounts = accountsOf(c, k.context), repair = repairOf(c, accounts, broke, three), end = sim.cash[H - 1], owed = sim.drawn[H - 1]
  const bank = { start: c.cash, end, text: `In the bank: ${money(c.cash)} → ${money(end)}${owed > 1 ? `, with ${money(owed)} of the credit line used` : ''}` }
  return {
    to_bank: toBank(k, accounts, sim, waits, r), line_text: lineText(c, sim, m),
    ran_out: broke, ran_out_date: broke === null ? null : dateOf(c.start_day, broke), later, money: m, cash, drawn, lowest: low, lowest_day: day, yearly_result: result, accounts, repair, hole, bridge, waits, bank,
    text: broke === null ? `If nothing changes, it gets through ${later ? `this year, but cash runs out in about ${Math.round(later / 30.4375)} months` : 'the year'}. ${bank.text}.${hole ? ` ${hole.dates.text}` : ''}${waits ? ` ${waits.text}` : ''}`
      : `If nothing changes, money runs short this year. ${whole.dates.text}${whole.recovers === null ? ' It does not recover within the year.' : ` It has money again from ${whole.recovers_date}.`}${waits ? ` ${waits.text}` : ''}${repair ? ' The business does not pay for itself.' : ' Over the whole year it earns money: what is wrong is the calendar.'}`,
  }
}

/** F9. From what is left in the year to the change in the bank, in whole units that add up. In a normal year customers owe the same at the end as at the beginning, and so does the company: invoices on their way
 *  explain nothing, and the last line is only the rounding of the months. In a year with a trend they do: more is sold, and more of it is still owed. */
function toBank(k: Case, a: AverageYear['accounts'], sim: Ledger, waits: AverageYear['waits'], r: Runner): ToBank {
  const c = k.company, exact = exactIn(c.currency), last = H - 1, begin = Math.round(c.cash), short = Math.round(Math.max(0, -sim.cash[last])), end = Math.round(sim.cash[last]) + short, change = end - begin, lines: ToBank['lines'] = [], add = (label: string, amount: number) => { const v = Math.round(amount); if (v) lines.push({ label, amount: v }) }
  add('What is left in the year', a.lines[a.lines.length - 1].year)
  const debt = Math.round(sim.drawn[last]) - Math.round(c.line.drawn)
  add(debt < 0 ? 'Credit line paid back' : 'Credit line used', debt)
  // The interest of the accounts is that of the line as it is today, all year.
  let interest = 0
  for (let d = 29; d < H; d += 30) interest += sim.drawn[d - 1] * c.line.rate_year / 12
  const less = c.line.drawn * c.line.rate_year - interest
  if (Math.abs(less) >= 1) add(less > 0 ? 'Less interest than a year with that debt' : 'More interest', less)
  if (waits) {
    let cut = 0
    for (const v of sim.cuts) for (let d = v.from - v.from % 30 + 29; d < (v.back ?? H); d += 30) cut += c.payroll_month * (sim.payroll_cut ?? 0) + c.other_fixed_month * c.can_cut.other
    add('Pay of the owner not taken', waits.owner); add('Machines not bought', waits.machines); add('Tax not paid yet', waits.tax_owed); add('Wages and bills cut', cut - waits.dismissals)
  }
  const extra = Math.max(0, k.context.extra_pay ?? 0), dates = (c.scheduled ?? []).reduce((s, p) => s + (p.day < H ? p.amount : 0), 0) - extra
  add(k.context.taxes_owed && Math.abs(dates - k.context.taxes_owed) < 1 ? 'Taxes already owed today' : 'Payments with a date', -dates)
  add('Bills that it could not pay', short)
  const { flat } = k.state, moves = flat.some((v) => v !== 1)
  if (moves) {
    const weight = c.season.reduce((s, v) => s + v, 0) / 12, margin = 1 - c.suppliers.reduce((s, v) => s + v.cost_rate, 0) - c.other_variable_rate, MONTH = 30.4375
    let more = 0, costs = 0
    for (let t = 0; t < H; t++) more += c.revenue_per_day * c.season[Math.min(11, Math.floor(((t + c.start_day) % 365) / MONTH))] / weight * (flat[Math.floor(t / MONTH)] - 1)
    for (let d = 29; d < H; d += 30) costs += (c.grow_costs ?? 0) * Math.max(0, flat[Math.floor(d / MONTH)] - 1.1) * (c.payroll_month + c.other_fixed_month)
    add(more > 0 ? 'More sales than the normal day, less what they cost' : 'Fewer sales than the normal day, less what they cost', more * margin); add('Wages and bills that grow with the sales', -costs)
    const owed = c.customers.reduce((s, v) => s + r.owes(v.id, H, [], flat) - r.owes(v.id, 0, [], flat), 0)
    add(owed > 0 ? 'Money that the larger sales tie up: customers owe more at the end' : 'Customers owe less at the end', -owed)
  }
  const rest = change - lines.reduce((s, l) => s + l.amount, 0)
  add(moves ? 'Bills of suppliers that are paid later, and rounding' : 'Rounding of the months', rest)
  const told = lines.map((l, i) => `${i ? l.label.charAt(0).toLowerCase() + l.label.slice(1) : l.label} ${i && l.amount > 0 ? '+' : ''}${exact(l.amount)}`).join('; ')
  return { lines, start: begin, end, change, cuts: waits !== null, text: `${waits ? 'Costs were cut in this normal year. ' : ''}${told}. The bank goes from ${exact(begin)} to ${exact(end)}: ${change === 0 ? 'the same' : `${exact(Math.abs(change))} ${change > 0 ? 'more' : 'less'}`}.` }
}
/** F9. Why the line does not end where the bank does: it counts the credit that is not used, and takes off the bills that build up until the next payday. */
function lineText(c: Company, sim: Ledger, m: Float32Array): string {
  const last = H - 1, exact = exactIn(c.currency), bank = Math.round(Math.max(0, sim.cash[last])), unused = Math.round(Math.max(0, sim.limit[last] - sim.drawn[last])), line = Math.round(m[last]), aside = bank + unused - line
  if (line === 0) return 'The line ends at zero: there is no money left, in the bank or on the credit line.'
  return `The line ends at ${exact(line)} and the bank at ${exact(bank)}. ${unused || aside ? `The line ${[unused ? `adds the ${exact(unused)} of credit that is not used` : '', aside > 0 ? `takes off ${exact(aside)}, the part of the next payday that is already owed` : ''].filter(Boolean).join(' and ')}.` : 'They are the same.'}`
}

// --------------------------------------------------------------------------------------------- random years

/** E6. The sales of a year against a normal one, in words. */
const changeOf = (sales: ArrayLike<number>): { sales_change: number; sales_text: string } => {
  let sum = 0
  for (let m = 0; m < sales.length; m++) sum += sales[m]
  const change = sum / sales.length - 1
  return { sales_change: change, sales_text: Math.abs(change) <= 0.2 ? 'Sales near those of a normal year.' : `Sales ${percent(Math.abs(change))} ${change > 0 ? 'over' : 'under'} a normal year.` }
}
/** Whether the sales of a year were a tenth under normal, or worse, as a whole. */
const fellIn = (sales: Float64Array) => { let s = 0; for (const v of sales) s += v; return s / sales.length <= 0.9 ? 1 : 0 }

/** The largest part of the wages that would be cut on any day of a year: a plan can bring the day of the reaction forward, or put it off. */
const mostCut = (r: Runner, events: readonly Played[], sales: ArrayLike<number>) => { let most = 0; if (!(r.state.company.can_cut.payroll > 0)) return 0; for (let m = 0; m < 12; m++) most = Math.max(most, r.cutOf(events, sales, Math.min(H - 1, Math.floor(30.4375 * (m + 1))))); return most }

/** The first day that a year cannot pay in full, cash and credit together; the whole year when there is none. */
const firstMissed = (sim: { cash: ArrayLike<number>; broke: number | null }): number => { const end = sim.broke ?? H - 1; for (let t = 0; t <= end; t++) if (sim.cash[t] < -1e-9) return t; return H }

/** `state` and `ready`: the same years living with a plan that takes `ready` days to have. A year that misses its first payment before is not saved by it: it stays as it is without the plan. */
export function* randomYears(k: Case, luck: Luck, chunk?: (c: YearsChunk) => void, state = k.state, ready = 0): Steps<{ years: RandomYears; base: Base }> {
  const today = ready > 0 ? { r: prepare(k.state), after: prepare(k.state, { keep: true }), draw: createDraw(k.rows, luck) } : null
  const n = k.settings.years, r = prepare(state), after = prepare(state, { keep: true }), draw = createDraw(state.rows, luck), sales = new Float64Array(12)
  const all = new Float32Array(n * POINTS), ran_out = new Int16Array(n).fill(-1), first = new Int16Array(n).fill(H), paid = new Uint8Array(n), recovers = new Uint8Array(n), room = new Float32Array(n), cut = new Uint8Array(n), fire = new Float32Array(n), gain = new Float32Array(n), go = new Float32Array(n), fell = new Uint8Array(n), events: Base['events'] = new Array(n)
  const quiet = new Map<number, number>(), examples: ExampleYear[] = [], hist: number[] = []
  let got = 0, sent = 0, passing = 0, all_paid = 0
  const send = (to: number) => { if (chunk && to > sent) { chunk({ from: sent, count: to - sent, money: all.slice(sent * POINTS, to * POINTS), ran_out: ran_out.slice(sent, to), done: to, total: n, got_through: got }); sent = to } }
  for (let p = 0; p < n; p++) {
    const i = k.paths.fill(p, sales)
    let found = draw(p, k.paths.slump(sales), k.paths.crisisDay(p))
    fell[p] = fellIn(sales); events[p] = found.length ? found : null; hist[found.length] = (hist[found.length] ?? 0) + 1
    const same = found.length || i < 0 ? undefined : quiet.get(i)
    if (same !== undefined && p >= 60) { all.copyWithin(p * POINTS, same * POINTS, (same + 1) * POINTS); ran_out[p] = ran_out[same]; first[p] = first[same]; paid[p] = paid[same]; recovers[p] = recovers[same]; room[p] = room[same]; cut[p] = cut[same]; fire[p] = fire[same]; go[p] = go[same]; gain[p] = gain[same] }     // same sales, no blow: the same year
    else {
      let sim = r.run(found, sales), by = r, whole = after, late = false
      if (today && sim.broke === null) { const was = today.draw(p, k.paths.slump(sales), k.paths.crisisDay(p)), s = today.r.run(was, sales); late = s.min_cash < -1e-9 && firstMissed(s) < ready; if (s.broke !== null && late) { sim = s; found = was; by = today.r; whole = today.after } }
      by.money(found, sales, sim, all, p * POINTS, STEP)
      room[p] = sim.min_room; cut[p] = sim.reacted === null ? 0 : 1; const most = k.company.payroll_month * mostCut(r, found, sales); fire[p] = go[p] = most
      if (sim.reacted !== null && sim.broke === null) {
        const part = sim.payroll_cut!
        gain[p] = most
        // Brought forward, the cut is decided when less is known and can be smaller: the wages it saves are at stake too.
        let wages = go[p] = sim.cuts.length === 1 && sim.cuts[0].back === null ? Math.max(0, most - k.company.payroll_month * part) : most
        for (const c of sim.cuts) for (let d = c.from - c.from % 30 + 29; d < (c.back ?? H); d += 30) { const all_ = r.savings(found, sales, d, part); gain[p] += all_; wages += all_ - r.savings(found, sales, d, 0) }
        fire[p] = wages
      }
      const { broke } = sim, covered = broke === null && sim.min_cash >= -1e-9
      paid[p] = covered && !late ? 1 : 0; if (!covered) first[p] = firstMissed(sim)
      if (p < 60) { const m = new Float32Array(H); by.money(found, sales, sim, m); examples.push({ year: p, ran_out: broke, events: found.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), ...changeOf(sales), money: m }) }
      if (broke !== null) { ran_out[p] = broke; const day = whole.run(found, sales).recovered; recovers[p] = day !== null && day !== undefined && day < H ? 1 : 0 }
      if (!found.length && i >= 0 && same === undefined) quiet.set(i, p)
    }
    if (ran_out[p] < 0) got++; else passing += recovers[p]
    all_paid += paid[p]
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
    years: { n, got_through: got, of_100: hundred(got, n), all_paid, paid, paid_text: `In ${all_paid ? all_paid.toLocaleString('en-US') : 'none'} of the ${n.toLocaleString('en-US')} years ${all_paid ? 'every payment is covered on its day' : 'is every payment covered on its day'}.${got > all_paid ? ` In ${(got - all_paid).toLocaleString('en-US')}${all_paid ? ' more' : ''} some payment is missed, never for ten days in a row.` : ''}`, recovers, passing, money: all, ran_out, still_going: left, bands, median_day: median, examples, blows_per_year: Float32Array.from({ length: hist.length }, (_, i) => (hist[i] ?? 0) / n) },
    base: { n, ran_out, first, paid, room, cut, fire, go, gain, fell, events },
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

/** What the random years say of a set: in how many all of its blows came, how many of those ran out, and in how many each was as strong as here or more. `behind`: of the years that ran out and were looked at (`of`), the ones that needed every one of them. */
export interface Came { came: number; ran_out: number; as_hard: number; behind: number | null; of: number; top: boolean }
const NEVER: Came = { came: 0, ran_out: 0, as_hard: 0, behind: null, of: 0, top: false }
/** The full story of a set of blows on given days. */
export function playSet(k: Case, state: State, events: Played[], known: Came = NEVER, came_of = 0): BreakingSet {
  const r = prepare(state, { keep: true }), { sim, money: m } = daily(r, events, state.flat), names = events.map((e) => k.names[e.row]), c = k.company, money = moneyIn(c.currency), { broke, reacted } = sim
  const hole = holeOf(c, sim, r.waits(sim)), first = events.length ? events[0].day : 0, story = tell(r, k.context, events, sim, m, names, hole), ends = endsOf(c, sim), still_short = stillShort(c, hole, ends, state !== k.state), text = sentence(r, k.context, events, hole, names, still_short), { came } = known, n = (v: number) => v.toLocaleString('en-US')
  const falls = events.some((e) => e.type === 'demand_fall' && e.target === null), always = came > 0 && known.as_hard === came, weaker = always ? ', always as strong as here' : known.as_hard === 0 ? ', always weaker than here' : known.as_hard <= came / 10 ? ', almost always weaker than here' : `, and as strong as here in ${n(known.as_hard)} of them`
  return {
    blows: events.map((e) => e.row), events: events.map((e) => shown(c, e)), ran_out: broke ?? -1, ran_out_date: broke === null ? '' : dateOf(c.start_day, broke), lasts: broke === null ? -1 : broke - first, came, came_of, came_ran_out: known.ran_out, came_as_hard: known.as_hard, still_short, ends,
    outcome: broke !== null ? 'runs-out' : hole.days ? 'misses-payments' : ends.used_up ? 'delays' : 'gets-through', behind: known.behind, guess: guessBehind(k, events),
    lasts_text: broke === null ? '' : broke <= first ? `Cash runs out the same day: we start ${events.length > 1 ? 'the first blow' : 'the blow'} on the day that hurts most.` : `Cash lasts ${broke - first} day${broke - first === 1 ? '' : 's'} from ${events.length > 1 ? 'the first blow' : 'the blow'}.`,
    came_text: !came_of ? '' : !came ? `${events.length < 2 ? 'It' : events.length === 2 ? 'Both' : 'All of them'} came in none of the ${n(came_of)} years.` : `${events.length < 2 ? 'It' : events.length === 2 ? 'Both' : 'All of them'} came${always ? '' : `, of any size${falls ? ' (for sales, 10% or more under normal in the year)' : ''},`} in ${n(came)} of ${n(came_of)} years${weaker}. ${known.ran_out ? `${n(known.ran_out)} of those ran out` : 'None of those ran out'}.`,
    behind_text: known.behind === null ? null : !known.behind ? `None of the ${n(known.of)} years that ran out needed ${events.length < 2 ? 'it' : 'all of them'}.` : `It is behind ${n(known.behind)} of the ${n(known.of)} years that ran out${known.top ? ': more than any other of the same size that we found' : ''}.`,
    hole, bridge: hole.recovers !== null ? bridgeOf(c, hole, reacted, events) : null, proposed_by_ai: names.some(Boolean), story, money: m,
    only: events.length < 2 ? [] : events.map((e, i) => {
      const o = daily(prepare(state, { keep: true }), [e], state.flat), [low, day] = lowest(o.money), back = o.sim.cuts[0]?.back ?? null
      return { blow: e.row, money: o.money, lowest: low, lowest_day: day, text: `Only this: ${phrase(state, k.context, e, names[i])}. Lowest point, ${money(low)} on ${dateOf(c.start_day, day)}.${o.sim.reacted !== null ? ` It gets there with costs cut on ${dateOf(c.start_day, o.sim.reacted)}, the owner unpaid and no machines bought${back !== null ? `, and they go back to normal on ${dateOf(c.start_day, back)}` : ''}.` : ''}` }
    }),
    text,
  }
}
/** Two significant figures, upwards. */
const roundUp = (x: number) => { if (!(x > 0)) return 0; const k = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.ceil(x / k) * k }
/** The bridge of a hole that passes: what is missing on the worst day and a tenth more, from the first day short to the day on which the company has
 *  money again without it. It counts on costs being cut on the same day as in the story: with money in the account an owner waits longer to cut. */
function bridgeOf(c: Company, hole: Hole, reacted: number | null, events: readonly Played[]): Bridge {
  const money = moneyIn(c.currency), amount = roundUp(hole.deepest * 1.1), days = hole.recovers! - hole.from, cut = events.some((e) => e.type === 'credit_cut' || e.also?.type === 'credit_cut')
  // Never the bank that cuts the line in this very story.
  const ask: Bridge['ask'] = [cut ? 'another-bank' : 'bank', ...(c.suppliers.length ? ['supplier' as const] : []), ...(c.customers.some((a) => !a.crowd && a.pays_in_days > 0) ? ['customer' as const] : [])]
  const who = ask.map((a) => a === 'bank' ? 'the bank' : a === 'another-bank' ? 'another bank, because in this year yours cuts the credit' : a === 'supplier' ? 'a large supplier' : 'the customer that owes you'), said = who.length < 2 ? who[0] : `${who.slice(0, -1).join('; with ')}${cut || who.length > 2 ? ';' : ''} or with ${who[who.length - 1]}`
  return { amount, missing: hole.deepest, days, from_date: hole.from_date, to_date: hole.recovers_date!, ask, text: `A bridge of ${money(amount)} from ${hole.from_date} to ${hole.recovers_date}, ${days} days: an estimate of the money and of the days, with the same cuts and before fees and interest. It is the ${money(hole.deepest)} missing on the worst day and a tenth more. Agree it before, with ${said}.${reacted !== null && reacted > hole.from ? ` It counts on cutting costs on ${dateOf(c.start_day, reacted)} all the same.` : ''}` }
}

/** The first round: every blow alone, whole, and the pairs on a calendar of forty dates and the days around the worst ones. */
export const firstRound = (k: Case): Steps<Search> => pause(search(prepare(k.state, { fixedSales: true }), k.rows, { limits: true, triples: true, refine: true }))
/** The second: every pair on every combination of the dates. */
export function* secondRound(k: Case, found: Search, done?: Ask['done']): Steps<Search> { return (yield* wholeGrid([{ state: k.state, found }], done))[0] }

/** What the page says of a round. `final`: false for the first one, whose counts are not shown. */
export function* blowsNeeded(k: Case, base: Base | null, found: Search, final: boolean, causes: Causes | null = null): Steps<BlowsNeeded> {
  const plain = prepare(k.state), n = base?.n ?? 0
  const came = new Int32Array(k.rows.length ** 2), ran = new Int32Array(k.rows.length ** 2), strong = new Int32Array(k.rows.length ** 2), hard = hardIn(k), path = new Float64Array(12)
  if (base) for (let p = 0; p < n; p++) { const l = cameIn(base, k.rows, p); if (!l.length) continue; k.paths.fill(p, path); const out = base.ran_out[p] >= 0 ? 1 : 0, h = l.map((b) => hard(b, base.events[p] ?? [], path)); l.forEach((a, i) => l.forEach((b, j) => { const at = a * k.rows.length + b; came[at]++; ran[at] += out; if (h[i] && h[j]) strong[at]++ })) }
  const needs = (rows: readonly number[]) => causes ? causes.years.reduce((v, y) => v + (rows.every((b) => k.rows[b].type === 'demand_fall' && !k.rows[b].in_years ? y.weak : y.kept.includes(b)) ? 1 : 0), 0) : null
  const knownOf = (rows: readonly number[]): Came => {
    const common = { behind: needs(rows), of: causes?.years.length ?? 0, top: false }
    if (rows.length < 3) { const at = rows[0] * k.rows.length + rows[rows.length - 1]; return { came: came[at], ran_out: ran[at], as_hard: strong[at], ...common } }
    let c = 0, r = 0, h = 0
    for (let p = 0; p < n; p++) { const l = cameIn(base!, k.rows, p); if (!rows.every((b) => l.includes(b))) continue; k.paths.fill(p, path); c++; r += base!.ran_out[p] >= 0 ? 1 : 0; h += rows.every((b) => hard(b, base!.events[p] ?? [], path)) ? 1 : 0 }
    return { came: c, ran_out: r, as_hard: h, ...common }
  }
  const alone: BlowAlone[] = []
  for (const b of k.rows) {
    const a = found.alone[b.index]
    if (!a) { alone.push({ blow: b.index, breaks: false, start: 0, ran_out: null, lasts: null, lowest: 0, lowest_day: 0, breaks_at: null, breaks_day: 0, breaks_at_text: null, money: new Float32Array(0) }); continue }
    const m = daily(plain, [a.event], k.state.flat).money, [low, day] = lowest(m)
    const size = found.base.broke === null ? from(b, a.breaks_at, k.company, (v) => plain.run([{ ...a.event, day: a.breaks_day, [b.dial!]: v }], k.state.flat).broke !== null) : null
    alone.push({ blow: b.index, breaks: a.broke !== null, start: a.event.day, ran_out: a.broke, lasts: a.broke === null ? null : a.broke - a.event.day, lowest: low, lowest_day: day, breaks_at: a.breaks_at, breaks_day: a.breaks_day, breaks_at_text: size && a.breaks_day !== a.event.day ? `${size}, starting on ${dateOf(k.company.start_day, a.breaks_day)}` : size, money: m })
    yield
  }
  // F7. Which one goes first is decided before the stories are told: of the smallest size, the one behind most of the years that ran out.
  const list_ = [...(found.base.broke === null ? found.alone.flatMap((a) => a?.broke != null ? [{ rows: [a.row], events: [a.event], lasts: a.broke - a.event.day }] : []) : []), ...found.pairs.map((p) => ({ rows: p.rows, events: p.events, lasts: p.broke! - p.events[0].day })), ...found.triples.map((p) => ({ rows: p.rows, events: p.events, lasts: p.broke! - p.events[0].day }))].map((x) => ({ ...x, known: n ? knownOf(x.rows) : NEVER }))
  // A company that runs out with no blow has no smallest set: the empty one is enough.
  // Smallest first; then the ones behind more of the years that ran out, then the ones that came in more of the random years; among equals, the one that lasts less.
  list_.sort((a, b) => a.rows.length - b.rows.length || (b.known.behind ?? 0) - (a.known.behind ?? 0) || b.known.came - a.known.came || a.lasts - b.lasts)
  list_.forEach((x, i) => { x.known.top = (!i || list_[i - 1].rows.length < x.rows.length) && (x.known.behind ?? 0) > (list_[i + 1]?.rows.length === x.rows.length ? list_[i + 1].known.behind ?? 0 : 0) })
  const sets: BreakingSet[] = []
  for (const x of list_) { sets.push(playSet(k, k.state, x.events, x.known, n)); yield }
  const where = new Map(sets.flatMap((s, i) => s.blows.length === 2 ? [[pairKey(s.blows[0], s.blows[1]), i] as const] : []))
  const pairs: PairCell[] = [], live = k.rows.filter(active)
  for (let j = 1; j < live.length; j++) for (let i = 0; i < j; i++) {
    const a = live[i].index, b = live[j].index, s = where.get(pairKey(a, b)) ?? null, one = alone[a].breaks || alone[b].breaks || found.base.broke !== null, no = impossible(live[i], live[j])
    pairs.push({ a, b, state: no ? 'impossible' : s !== null ? 'breaks' : one ? 'one-is-enough' : 'gets-through', set: s, lowest: s === null && !one && !no ? found.lowest.get(pairKey(a, b)) ?? null : null })
  }
  const needed = (found.base.broke !== null ? 0 : sets.length ? sets[0].blows.length : 4) as BlowsNeeded['needed'], wanted = k.options.focus, main = sets.length ? Math.max(0, wanted ? sets.findIndex((s) => s.blows.length === wanted.length && s.blows.every((b) => wanted.includes(k.infos[b].key))) : 0) : null
  // The set on the screen has its worst dates already in the first round.
  if (!final && main !== null && sets[main].blows.length === 2) { const [a, b] = [...sets[main].blows].sort((x, y) => x - y), c = gridPair(prepare(k.state, { fixedSales: true }), k.rows[a], k.rows[b]); sets[main] = playSet(k, k.state, [bad(k.rows[a], c.days[0]), bad(k.rows[b], c.days[1])].sort((x, y) => x.day - y.day), list_[main].known, n) }
  const name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1), enough = found.base.broke === null ? alone.filter((a) => a.breaks).map((a) => a.blow) : [], out = pairsOut(found, k.rows), together = found.pairs.length, one = out.length - together
  const text = [
    'With steady sales it runs out of cash without any blow.', enough.length === 1 ? `With steady sales, one blow is enough: ${name(enough[0])}.` : 'With steady sales, one blow is enough.', 'With steady sales, no single blow is enough, if costs are cut in time: it takes 2.', 'With steady sales, no blow and no two of them are enough, if costs are cut in time: it takes 3.',
    'With steady sales, we found no set of up to three blows that leaves it without cash, on the dates tried.',
  ][needed]
  const how = `Each blow at the size that one in ten goes over, or the closest to it that has a source, starting on ${DATES.length} days of the year: every 15 days and every payday. ${final ? `A pair, on the ${(DATES.length ** 2).toLocaleString('en-US')} combinations of its two start days, whichever comes first.` : 'Pairs on forty dates, and then on the days around their worst ones.'}${needed > 2 ? ` Threes only among the 12 blows that leave least money, on forty-odd dates in each order, and the days around only for the ${CLOSE} sets that came closest.` : ''} It is a search, not a proof: other days and other sizes could give other results.`
  const falls = [...enough, ...(main === null ? [] : sets[main].blows)].some((b) => k.rows[b].type === 'demand_fall' && k.rows[b].target === null)
  // F7. An example may open with a set that we chose: then it says so, and which one is behind more of the years that ran out.
  const first_ = list_[0], focus_note = main !== null && main > 0 && (first_.known.behind ?? 0) > (list_[main].known.behind ?? 0) && list_[main].rows.length === first_.rows.length
    ? { set: 0, text: `This example opens with a ${first_.rows.length === 1 ? 'blow' : first_.rows.length === 2 ? 'pair' : 'three'} that we chose.${first_.rows.length === 2 ? ' Each half is survived alone.' : ''} The one behind more of the years that ran out than any other is ${list(sets[0].blows.map(name))}: ${first_.known.behind!.toLocaleString('en-US')} of ${first_.known.of.toLocaleString('en-US')}.` } : null
  return {
    focus_note, final, needed, pairs_out: out, how, text, alone, pairs, sets, main, tested: found.tested,
    count: { all: out.length, one_is_enough: one, together, text: !out.length ? 'We found no pair of blows that leaves it without cash, on the dates tried.' : found.base.broke !== null ? 'It runs out with no blow, so every pair ends without cash.' : `At least ${out.length} pair${out.length === 1 ? '' : 's'} of blows leave${out.length === 1 ? 's' : ''} it without cash${one ? `, ${one === out.length ? 'all' : one} of them because one of the two is enough alone` : ''}.` },
    enough_text: enough.length > 1 ? `${upper(word(enough.length))} different blows can each do it alone: ${list(enough.map(name))}.` : null,
    fall_note: falls ? 'A lasting fall in sales counts as one blow.' : null,
  }
}
/** F8. Whether a blow of a random year is at least as strong as the one that is played. Of the sales, the whole year against a year with that fall from its first day. */
function hardIn(k: Case): (row: number, events: readonly Played[], sales: Float64Array) => boolean {
  const cases = k.rows.map((b) => bad(b, 0)), near = 1 - 1e-9
  return (row, events, sales) => {
    const b = cases[row]
    if (b.type === 'demand_fall' && !k.rows[row].in_years) { let s = 0; for (const v of sales) s += v; return s / sales.length <= 1 - b.size * Math.min(1, b.duration / H) + 1e-9 }
    return events.some((e) => e.row === row && e.size >= b.size * near && e.duration >= b.duration * near && e.share >= b.share * near)
  }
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
/** E5. A gain is always said with the days that it takes to have it. */
const readyText = (days: number) => days <= 1 ? 'Once in place, at once.' : `Once in place, in about ${days} days${days > 180 ? ': most of the year is over by then' : ''}.`
const COUNTRY: Record<string, string> = { US: 'the United States', GB: 'the United Kingdom', DE: 'Germany', NL: 'the Netherlands' }
const priceFrom = (w: Workshop, id: string): string | null => { const from = (PRICE_FROM[id] ?? []).filter((c) => c !== w.country); return from.length && !(PRICE_FROM[id] ?? []).includes(w.country ?? '') ? list(from.map((c) => COUNTRY[c])) : null }
/** A measure as it is inside this plan: its price and its amount with the others in place. */
const itemOf = (w: Workshop, choice: Choice, i: number): PlanItem => { const v = choice[i], o = w.offers[i], l = o.levels[v - 1], q = w.quotes(choice)[i]!; return { protection: o.entry.id, level: v, name: o.entry.name, price: q.price, price_next: q.price_next, what: q.what, amount: q.amount, ready_in: l.ready_in, ready_text: readyText(l.ready_in), price_from: priceFrom(w, o.entry.id), monday: l.monday, talk_to: l.talk_to, limit: l.limit } }
const keptOf = (w: Workshop, choice: Choice): KeptApart | null => { for (let i = 0; i < choice.length; i++) if (choice[i]) { const k = w.offers[i].levels[choice[i] - 1].kept; if (k) return k } return null }
const SHORT: Record<string, string> = {
  cash_reserve: 'your own reserve', credit_line: 'a credit line', customer_cap: 'selling more to others, so that the largest customer weighs less', second_supplier: 'a second supplier', supplier_terms: 'more days to pay suppliers', faster_collection: 'getting paid sooner', credit_insurance: 'credit insurance',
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

/** E9. Plain title of each list. */
export const TITLES: Record<ProtectionInfo['verdict'], string> = {
  'in-a-plan': 'In one of the plans', helps: 'Also help, but others do more for the same money', 'beyond-a-year': 'Take longer than this year to show', 'changes-little': 'Little effect for you this year', 'changes-nothing': 'No effect for you this year',
  harms: 'Their price weighs more than what they save in one year', 'cannot-be-used': 'They do not fit this company, or we could not price them',
}
export const KEEP_COVER = 'Do not cancel cover that the law, a contract or your bank requires.'

/** What the plans need to know, once: the search with no luck goes in two rounds, and so do they. `whole`: the second round of the company as it is. */
export function* planning(k: Case, luck: Luck, base: Base, years: RandomYears, first_: Search, main_: BreakingSet | null, tick: (done: number, total: number) => void, sent: (p: Progress) => void, whole: (() => Steps<{ found: Search; main: BreakingSet | null; sets: BreakingSet[] }>) | null, sets_: BreakingSet[] = []): Steps<Plans> {
  const accounts = accountsOf(k.company, k.context), { offers, cannot } = offersFor(k.company, k.context, accounts, k.options.ready_within), say = wordsOf(k.company), average = averageYear(k), repair = average.repair
  const w = new Workshop(k.state, offers, luck, k.paths, base, countryOf(k.company, k.context)), zero = new Uint8Array(offers.length), TOTAL = 100, alone = new Map<string, number>(), counted = new Map<string, Tally>()
  // A plan on the years that ran out (on 1,500 of them, evenly spread, when there are more): enough to choose with. What is published is counted on all.
  const every = Array.from(base.ran_out.keys()).filter((p) => base.ran_out[p] >= 0), out_ = every.length <= 1500 ? every : Array.from({ length: 1500 }, (_, i) => every[Math.floor((i + 0.5) * every.length / 1500)]), weight = every.length / Math.max(1, out_.length)
  const quick = function* (c: Choice): Steps<{ choice: Choice; money: number; score: number }> { let v = 0; const ready = w.ready(c); if (c.some((x) => x)) yield* tryYears(w, w.build(c), out_, (_i, p, _r, _e, sim) => { if (sim.broke === null && base.first[p] >= ready && w.relevant(c, w.idsOf(base.events[p])).some((x) => x)) v++ }); return { choice: c, money: w.price(c), score: years.got_through + v * weight } }
  const count = function* (c: Choice): Steps<Tally> { const key = c.join(), old = counted.get(key); if (old) return old; const t = yield* tally(w, c, years); counted.set(key, t); return t }
  // 0. the remedy of the story: it does not need any of the rest
  let for_main = forMain(k, w, main_, say)
  sent({ kind: 'remedy', for_main }); yield
  // 1. the frontier on a sample, then its plans and the ones close to them on every year
  const g = frontier(w, undefined, alone)
  let n = g.next()
  while (!n.done) { tick(Math.min(40, 40 * n.value / 15000), TOTAL); yield; n = g.next() }
  // First, every year that ran out with each of them; then, whole, the ones that are left.
  const list_: { choice: Choice; money: number; score: number }[] = []
  for (const x of [...n.value.best, ...n.value.close]) { list_.push(yield* quick(x.choice)); tick(40 + 15 * list_.length / (n.value.best.length + n.value.close.length), TOTAL); yield }
  const step = Math.max(2, 0.0015 * base.n), line = [yield* quick(zero)]      // under fifteen years of every ten thousand, a plan is not worth another step
  for (const t of list_.sort((a, b) => a.money - b.money || b.score - a.score)) {
    const last = line[line.length - 1]
    if (t.score < last.score + step) continue
    line.push(t)
  }
  let chosen = line
  if (chosen.length > SHOWN) chosen = chosen.filter((_, i) => i === 0 || i === chosen.length - 1 || Math.floor(i * (SHOWN - 1) / (chosen.length - 1)) !== Math.floor((i - 1) * (SHOWN - 1) / (chosen.length - 1)))
  const steps_ = chosen.map((x) => x.choice), ceiling = CEILING * k.company.revenue_per_day * 365, of = (v: number) => `${v.toLocaleString('en-US')} year${v === 1 ? '' : 's'}`
  for (const c of steps_) { yield* count(c); tick(55 + 15 * counted.size / steps_.length, TOTAL); yield }

  const looked = new Map<string, ReturnType<typeof failsToday>>(), knownOf = (t: Triangle) => first_.base.broke !== null ? noPairs() : knownPairs(k, t, looked), with_bridge = average.bridge && average.hole?.recovers != null ? yield* withBridge(k, luck, years, average.bridge, average.hole.recovers, base) : null
  /** Everything that is said of the plans, with the pairs that are known: none in the first round (`shape` null). */
  const compose = function* (main: BreakingSet | null, shape: ((c: Choice) => Triangle) | null, marks: (Choice | null)[], start_: Choice | null, found: Search, sets: BreakingSet[]): Steps<Plans> {
    const same = (a: Choice | null) => (b: Choice | null) => a !== null && b !== null && a.join() === b.join(), all_ = [...new Map([...steps_, ...marks].filter((c): c is Choice => c !== null).map((c) => [c.join(), c])).values()], plans: (Plan & { key: string })[] = []
    for (const c of all_) { plans.push({ key: c.join(), ...assemble(k, w, yield* count(c), shape ? shape(c) : null, shape ? shape(zero) : null, main, say, sets, shape && whole ? yield* knownOf(shape(c)) : []) }); yield }
    plans.sort((a, b) => a.money - b.money || a.got_through - b.got_through)
    // The steps of the slider: more money, more years. The first step stays when it can.
    const on: (Plan & { key: string })[] = [], kept = start_?.join()
    for (const p of plans) if (steps_.some((c) => c.join() === p.key)) { while (p.key === kept && on.length > 1 && on[on.length - 1].got_through >= p.got_through) on.pop(); if (!on.length || p.got_through > on[on.length - 1].got_through) on.push(p) }
    for (const p of stepsOf(on, say.money, on.find((p) => p.key === kept))) p.on_frontier = true
    const where = (c: Choice | null) => { const i = c ? plans.findIndex((p) => p.key === c.join()) : -1; return i < 0 ? null : i }, slider = plans.flatMap((p, i) => p.on_frontier ? [i] : []), back_at = new Int8Array(base.n).fill(-1), no_single = where(marks[0] ?? null), no_pair = where(marks[1] ?? null)
    for (const i of slider.slice().reverse()) for (let p = 0; p < base.n; p++) if (plans[i].through[p]) back_at[p] = i
    const first_step = start_ && shape ? { ...sayFirst(plans[where(start_)!], shape(zero), main, accounts.profit, say), plan: where(start_)! } : null
    // each protection on its own: its best level, on every year. What it saves, what it loses and the difference are what is said of it
    const protections: ProtectionInfo[] = [], shown_ = (n: number) => plans[n].on_frontier || n === no_single || n === no_pair || n === first_step?.plan
    for (const e of PROTECTIONS) {
      const i = offers.findIndex((o) => o.entry === e), o = offers[i], no = cannot.find((c) => c.id === e.id), used = plans.some((p, n) => shown_(n) && p.items.some((t) => t.protection === e.id))
      let judged: ProtectionInfo['judged'] = null
      if (o && !used) { let best = 0; o.levels.forEach((_, j) => { if ((alone.get(`${i},${j + 1}`) ?? 0) > (alone.get(`${i},${best + 1}`) ?? 0)) best = j }); const t = yield* count(zero.with(i, best + 1)); judged = { level: best + 1, saved: t.back, sunk: t.lost, late: t.late, got_through: t.got_through } }
      const levels = o?.levels.map((l, j) => { const t = counted.get(zero.with(i, j + 1).join()); return { name: l.name, what: l.what, price: l.price, price_next: l.price_next, ready_in: l.ready_in, got_through_alone: t?.got_through ?? alone.get(`${i},${j + 1}`) ?? years.got_through, estimated: !t } }) ?? []
      const still = judged !== null && !judged.saved && !judged.sunk, slow = still && judged!.late > 0, shows = judged ? verdictOf(judged.saved, judged.sunk) : 'changes-nothing'
      const first = judged ? o.levels[judged.level - 1].money : 0, over = first > ceiling ? first : 0
      const figure = judged ? `Of ${base.n.toLocaleString('en-US')} years, on its own and with its price, it would have saved ${of(judged.saved)} and lost ${of(judged.sunk)}${judged.late ? `. ${upper(of(judged.late))} more run short before the ${o.levels[judged.level - 1].ready_in} days that it takes to have it, and are not counted` : ''}` : ''
      // What helps already within the year is not put among the things of later years.
      const verdict: ProtectionInfo['verdict'] = no ? 'cannot-be-used' : used ? 'in-a-plan' : slow ? 'beyond-a-year' : e.beyond && shows !== 'helps' && shows !== 'harms' ? 'beyond-a-year' : shows
      protections.push({
        id: e.id, name: e.name, plain: e.plain, levels, verdict, judged,
        reason: no ? no.reason : used ? 'It is part of one of the plans.' : verdict === 'beyond-a-year' ? `${e.beyond ? `${e.beyond} ` : ''}${still ? slow ? `It comes too late for this year: ${of(judged!.late)} that it could save run short before the ${o.levels[judged!.level - 1].ready_in} days that it takes to have it.` : '' : `${figure}.`}`.trim()
          : shows === 'changes-nothing' ? 'It changes nothing in these twelve months: no year ends otherwise with it.' : shows === 'helps' ? `It helps. ${figure}. ${over ? `It takes ${say.money(over)} in the first year, over the ${say.money(ceiling)} (${CEILING * 100}% of a year's sales) that the plans go up to.` : 'For the same money, others do more in this year.'}` : shows === 'harms' ? `Its price weighs more than what it saves in one year. ${figure}.${e.beyond ? ` ${e.beyond}` : ''}` : `It changes little. ${figure}.`,
        monday: e.monday, talk_to: e.talk_to, limit: e.limits[0] ?? '', limits: e.limits, waits: e.waits, confidence: e.confidence, proxy: e.proxy, assumptions: e.assumptions, sources: e.sources,
      })
      yield
    }
    const top = plans[slider[slider.length - 1]], zero_ = plans[slider[0]], advised = first_step ? plans[first_step.plan] : top
    const text = [
      repair ? `Nothing of this list closes the gap of the month${slider.length > 1 ? `: with ${say.cost(top)}, it gets through ${top.of_100} of 100 years instead of ${zero_.of_100}. It buys time` : ''}.`
        : slider.length > 1 && top.of_100 === zero_.of_100 ? `It already gets through ${top.of_100} of 100 years: no plan of the list changes that number.`
        : slider.length > 1 ? `With ${say.cost(top)}, it gets through ${top.of_100} of 100 years instead of ${zero_.of_100}: ${top.years_text} ${top.paid_text} ${top.late_text}` : `No plan of up to ${say.money(ceiling)} a year, ${CEILING * 100}% of its sales, gets even ${Math.ceil(step)} more of the ${base.n.toLocaleString('en-US')} years through.`,
      slider.length > 1 && top.credit ? top.credit.text : '',
      repair || !shape ? '' : no_pair !== null && no_pair === slider[0] ? 'As it is today we found no two of these blows that leave it without cash, on the dates tried.' : no_pair !== null ? `The least money we found with which no two of these blows leave it without cash, on the dates tried and without a new credit line: ${say.names(plans[no_pair].items)}. ${upper(say.cost(plans[no_pair]))}.`
        : 'Without a new credit line, we did not find a plan with which no two of these blows leave it without cash.',
    ].filter(Boolean).join(' ')
    return { final: shape !== null, repair, with_bridge, fears: fearsOf(k, w, found, protections, cannot, advised, say), titles: TITLES, keep_cover: KEEP_COVER, plans: plans.map(({ key: _, ...p }) => p), slider, no_single, no_pair, first_step, for_main, back_at, protections, text }
  }
  const begin = (p: Plans) => sent({ kind: 'first-step', first_step: p.first_step && { ...p.first_step, plan: -1 }, plan: p.first_step ? p.plans[p.first_step.plan] : null })
  if (!whole) {
    // `search: 'first'`: the pairs of every plan by the first round alone
    const seen = new Map<string, Triangle>(), before = first_
    for (const c of steps_) seen.set(c.join(), triangleOf(c.every((v) => !v) ? first_ : yield* firstOf(w.build(c)), w.build(c), before, k.rows))
    const shape = (c: Choice) => seen.get(c.join())!, marks = [steps_[0], steps_[0]].map((c, i) => shape(c).needed > i + 1 ? c : null)
    const only = yield* compose(main_, shape, marks, repair && shape(zero).needed === 0 ? null : firstStep(k, w, steps_, shape, marks[1], main_), first_, sets_)
    begin(only); yield
    return { ...only, final: false }
  }
  // The first round of the plans: prices, years and what each measure does. As fast as it can.
  sent({ kind: 'plans', plans: yield* compose(main_, null, [], null, first_, sets_) }); yield
  // 2. the whole grid: of the company as it is, and of every step
  const { found, main, sets } = yield* whole(), changed = main !== null && main_ !== null && (main.blows.join() !== main_.blows.join() || main.events.some((e, i) => e.day !== main_.events[i].day))
  if (changed) { for_main = forMain(k, w, main, say); sent({ kind: 'remedy', for_main }); yield }
  const looking = (done: number, total: number) => sent({ kind: 'looking', what: 'plans', done, total }), later = steps_.filter((c) => c.some((v) => v)), firsts: Search[] = [], states = later.map((c) => w.build(c)), seen = new Map<string, Triangle>()
  for (const s of states) { firsts.push(yield* firstOf(s)); yield }
  const wholes = yield* wholeGrid(states.map((state, i) => ({ state, found: firsts[i] })), looking)
  seen.set(zero.join(), triangleOf(found, k.state, found, k.rows))
  later.forEach((c, i) => seen.set(c.join(), triangleOf(wholes[i], states[i], found, k.rows)))
  // 3. the cheapest found with which one blow, or two, are not enough. The search tries the sets that are known; what it chooses is judged on the whole grid, and what
  //    breaks it there joins the list
  const known = [...(found.base.broke !== null ? [[]] : []), ...found.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...found.pairs.map((p) => p.events)], marks: (Choice | null)[] = []
  for (const size of [1, 2] as const) {
    if (!known.some((s) => s.length <= size)) { marks.push(zero); continue }
    if (!offers.length) { marks.push(null); continue }
    let mark: Choice | null = null
    const lists = known.filter((s) => s.length <= size)
    for (let round = 0; round < 8 && !mark; round++) {
      // Neither mark counts on the bank: three in four credit lines of small firms last a year or less, and the lender keeps the last word.
      const u_ = unbroken(w, size, lists, (i) => !offers[i].levels[0].bank)
      let s = u_.next()
      while (!s.done) { yield; s = u_.next() }
      if (!s.value) break
      const c = s.value.choice, key = c.join()
      if (!seen.has(key)) { const state = w.build(c), one = yield* firstOf(state); seen.set(key, triangleOf((yield* wholeGrid([{ state, found: one }], looking))[0], state, found, k.rows)) }
      const t = seen.get(key)!
      if (t.needed > size) mark = c
      else { const more = t.breaks.filter((e) => e.length <= size); if (!more.length) break; lists.push(...more) }
    }
    marks.push(mark)
  }
  // 4. where to start, and everything again with the pairs
  const shape = (c: Choice) => seen.get(c.join())!, start_ = repair && shape(zero).needed === 0 ? null : firstStep(k, w, steps_, shape, marks[1], main), done = yield* compose(main, shape, marks, start_, found, sets)
  begin(done); yield
  return done
}
/** A state, blow by blow, and its pairs and threes by the first round. */
const firstOf = (state: State): Steps<Search> => pause(search(prepare(state, { fixedSales: true }), state.rows, { first: true, triples: true, skipThree: skipOver(state), refine: true }))

/** E9. The blows that worry an owner: the ones enough on their own, the largest customer and the premises. What this company can use against each, and why it is not in the plan. */
function fearsOf(k: Case, w: Workshop, found: Search, protections: ProtectionInfo[], cannot: { id: string; reason: string }[], plan: Plan, say: Words): Fear[] {
  const large = [...k.company.customers].filter((a) => !a.crowd).sort((a, b) => b.share - a.share)[0]?.id, rows = k.rows.filter((b) => active(b) && !b.also && ((found.base.broke === null && found.alone[b.index]?.broke != null) || (large !== undefined && b.target === large && b.type === 'customer_lost') || b.type === 'premises_stop'))
  // One price for each thing: that of the plan if it is there, else that of the level that the list shows.
  const priceOf = (id: string, i: number) => plan.items.find((t) => t.protection === id)?.price ?? w.offers[i].levels[(protections.find((p) => p.id === id)?.judged?.level ?? 1) - 1].price
  return rows.map((b): Fear => {
    const name = k.infos[b.index].name, all = PROTECTIONS.filter((e) => Array.isArray(e.answers) && e.answers.includes(b.id)), can = all.flatMap((e) => { const i = w.offers.findIndex((o) => o.entry === e); return i < 0 ? [] : [{ protection: e.id, name: e.name, price: priceOf(e.id, i), verdict: protections.find((p) => p.id === e.id)!.verdict }] })
    const mine = can.filter((a) => plan.items.some((t) => t.protection === a.protection)), why = (v: ProtectionInfo['verdict']) => v === 'harms' ? 'its price weighs more than what it saves in one year' : v === 'changes-little' || v === 'changes-nothing' ? 'it changes little in one year' : v === 'beyond-a-year' ? 'it takes longer than this year to show' : 'for the same money others do more in this year'
    const text = mine.length ? `${name}: the plan has something for it, ${list(mine.map((a) => SHORT[a.protection] ?? a.name.toLowerCase()))}.`
      : can.length ? `${name}: for this the list has ${list(can.map((a) => `${SHORT[a.protection] ?? a.name.toLowerCase()} (${say.money(a.price)} in the first year)`))}. It is not in the plan because ${list([...new Set(can.map((a) => why(a.verdict)))])}. These prices are examples: ask for yours if this is what worries you.`
      : `${name}: nothing of the list that this company can use answers it.${all.length ? ` ${cannot.find((c) => c.id === all[0].id)?.reason ?? ''}` : ''}`.trim()
    return { blow: b.index, name, answers: can, in_plan: mine.length > 0, text }
  })
}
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
function sayFirst(p: Plan, zero: Triangle, main: BreakingSet | null, profit: number, say: Words): NonNullable<Plans['first_step']> {
  const before = zero.singles_left.length, after = p.singles_left.length, bridge = p.price > 0.1 * profit ? main?.bridge ?? null : null, part = profit > 0 ? p.price / profit : 0
  const plan = [
    p.credit && p.items.length === 1 ? `${bridge ? 'The yearly plan comes after' : 'Where to start'}: ${say.names(p.items)}.${p.items[0].price_from ? ` Prices of ${p.items[0].price_from}: ask yours.` : ''}` : `${bridge ? 'The yearly plan comes after' : 'Where to start'}: ${say.names(p.items)}. ${p.price_text}${bridge && part > 0 ? ` That is ${percent(part)} of what it earns before tax in a normal year.` : ''}`,
    p.credit?.text ?? '', p.credit ? 'Many banks would offer less, most ask the owners to sign for it, and they can cut it.' : '',
    p.years_text, p.paid_text, p.late_text,
    zero.needed === 0 ? `Today it runs out of cash without any blow; with this, ${p.needed === 0 ? 'it still does' : 'it does not'}.` : before === 1 ? `Today one blow is enough alone; with this, ${after ? 'it still is' : 'it is not'}.` : before ? `Today ${word(before)} different blows can each do it alone; with this, ${after ? `${word(after)} still can` : 'none can'}.` : '',
    p.pairs_text, p.when_text.replace(/; it takes about \d+ days? to have it\./, '.'),
  ].filter(Boolean).join(' ')
  const bridge_text = bridge ? `Where to start: agree a bridge before you need it. ${bridge.text} Ask what it costs to have it agreed.` : null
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
interface Tally { choice: Choice; money: number; got_through: number; credited: number; back: number; lost: number; late: number; all_paid: number; saved_short: number; back_with_debt: number; owes_after: number; through: Uint8Array; changed: Int32Array; changed_money: Float32Array; changed_ran_out: Int16Array }
function* tally(w: Workshop, choice: Choice, years: RandomYears): Steps<Tally> {
  const n = w.years.n, state = w.build(choice), base = w.years, through = Uint8Array.from(base.ran_out, (v) => v < 0 ? 1 : 0), changed: number[] = [], rows: Float32Array[] = [], when: number[] = []
  let got = years.got_through, credited = got, back = 0, lost = 0, late = 0, owes = 0, debt = 0, all_paid = years.all_paid, saved_short = 0
  const ready = w.ready(choice)
  if (choice.some((v) => v)) {
    const slack = w.slack(choice, state), later = w.later(state), redraw = w.redraws(state), draw = redraw ? createDraw(state.rows, w.luck) : null, look: number[] = [], new_line = state.company.line.limit > w.base.company.line.limit
    for (let p = 0; p < n; p++) if (base.ran_out[p] >= 0 || base.room[p] < slack + base.fire[p] || (later && base.cut[p] && base.room[p] < slack + base.fire[p] + base.gain[p])) look.push(p)
    // Drawn again with other chances, a year can hold a blow on another day: those years are run too.
    else if (draw && moved(draw(p, w.paths.slump(w.salesOf(p)), w.paths.crisisDay(p)), base.events[p] ?? [])) look.push(p)
    const parts = new Map<string, State>()
    yield* tryYears(w, state, look, (_i, p, run, events, sim) => {
      const was = base.ran_out[p] < 0, now = sim.broke === null, day = sim.broke ?? -1, covered = now && sim.min_cash >= -1e-9
      all_paid += (covered && (base.paid[p] || base.first[p] >= ready) ? 1 : 0) - base.paid[p]
      // It would get through with the plan, but it misses its first payment before the plan can be in place: it stays as it is, and is counted apart.
      if (!was && now && base.first[p] < ready) { late++; return }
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
      if (now) { back++; if (!covered) saved_short++; if (new_line && owed > 1e-6) { debt++; owes += owed } } else lost++
    })
  }
  const arrays = new Float32Array(rows.length * POINTS)
  rows.forEach((m, i) => arrays.set(m, i * POINTS))
  return { choice, money: w.price(choice), got_through: got, credited, back, lost, late, all_paid, saved_short, back_with_debt: debt, owes_after: debt ? owes / debt : 0, through, changed: Int32Array.from(changed), changed_money: arrays, changed_ran_out: Int16Array.from(when) }
}
/** What still breaks a company with a plan in place, beside what breaks it today. `breaks`: the sets, on their worst dates. */
interface Triangle { where: Map<number, [number, number]>; needed: Plan['needed']; singles_left: number[]; pairs_left: [number, number][]; pairs_new: [number, number][]; pairs_kept: [number, number][]; pairs_gone: [number, number][]; breaks: Played[][] }
function triangleOf(s: Search, state: State, today: Search, rows: readonly Row[]): Triangle {
  const singles = s.base.broke !== null ? [] : s.alone.filter((a) => a?.broke != null).map((a) => a!.row), pairs = pairsOut(s, state.rows), before = pairsOut(today, rows), has = (list: [number, number][]) => { const keys = new Set(list.map(([a, b]) => pairKey(a, b))); return ([a, b]: [number, number]) => keys.has(pairKey(a, b)) }, was = has(before), now = has(pairs)
  return {
    where: new Map(s.pairs.map((p) => { const [a, b] = [...p.events].sort((x, y) => x.row - y.row); return [pairKey(a.row, b.row), [a.day, b.day] as [number, number]] })),
    needed: s.base.broke !== null ? 0 : singles.length ? 1 : s.pairs.length ? 2 : s.triples.length ? 3 : 4, singles_left: singles, pairs_left: pairs, pairs_new: pairs.filter((p) => !was(p)), pairs_kept: pairs.filter(was), pairs_gone: before.filter((p) => !now(p)),
    breaks: [...s.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...s.pairs.map((p) => p.events)],
  }
}
/** Whether a pair that was not found in the company of today, and is found with a plan, already fails today on other start days: day by day around the dates of the plan (two weeks each way), and then every
 *  five days of the whole year. The first dates that fail, or null. */
function failsToday(run: Runner, a: Row, b: Row, near: [number, number]): { days: [number, number]; ran_out: number } | null {
  const { flat } = run.state, span = (d: number) => Array.from({ length: 31 }, (_, i) => d + (i % 2 ? 1 : -1) * Math.ceil(i / 2)).filter((v) => v >= 0 && v < H), year = Array.from({ length: 73 }, (_, i) => 5 * i)
  for (const [A, B] of [[span(near[0]), span(near[1])], [year, year]]) for (const d of A) { const x = bad(a, d); for (const f of B) { const y = bad(b, f), s = run.run(d <= f ? [x, y] : [y, x], flat); if (s.broke !== null) return { days: [d, f], ran_out: s.broke } } }
  return null
}
/** Of the pairs that a plan has and we had not found: the ones that are not of the plan, because they already fail today on days that were not tried. */
function* noPairs(): Steps<Plan['pairs_known']> { return [] }
function* knownPairs(k: Case, t: Triangle, looked: Map<string, ReturnType<typeof failsToday>>): Steps<Plan['pairs_known']> {
  const run = prepare(k.state, { fixedSales: true }), date = (d: number) => dateOf(k.company.start_day, d)
  const out: Plan['pairs_known'] = []
  run.run([], k.state.flat)
  for (const [a, b] of t.pairs_new) {
    const at = t.where.get(pairKey(a, b)); if (!at) continue
    const key = [a, b, ...at].join(), hit = looked.has(key) ? looked.get(key)! : failsToday(run, k.rows[a], k.rows[b], at)
    looked.set(key, hit)
    if (hit) out.push({ pair: [a, b], ...hit, text: `${k.infos[a].name} on ${date(hit.days[0])} and ${k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1)} on ${date(hit.days[1])}: today cash already runs out on ${date(hit.ran_out)}.` })
    yield
  }
  return out
}
/** F14. The year that justifies asking for this: a set of one or two blows that leaves the company without cash today and that the plan closes with every payment covered. The one that needs most of what is asked for,
 *  by what is missing today; among the ones within a twentieth of it, the most frequent. Never one that the plan leaves without cash on other days (`left`), nor one that came in fewer than ten of every 10,000 years. */
function closesOf(k: Case, state: State, items: PlanItem[], sets: BreakingSet[], main: BreakingSet | null, ready: number, left: Triangle | null): { closes: Closes | null; why: string | null } {
  if (!items.length) return { closes: null, why: null }
  if (!left) return { closes: null, why: 'Every pair is still being tried on every date.' }
  if (prepare(k.state).run([], k.state.flat).broke !== null) return { closes: null, why: 'It runs short in a normal year, with no blow: that is the year to show, with its bridge.' }
  const small = sets.flatMap((s, i) => s.blows.length < 3 ? [{ s, i }] : []), run = prepare(state), bank = items.some((x) => x.protection === 'credit_line'), cuts = (s: BreakingSet) => s.events.some((e) => k.rows[e.blow].type === 'credit_cut' || e.also?.type === 'credit_cut'), money = moneyIn(k.company.currency), date = (d: number) => dateOf(k.company.start_day, d)
  const can: Closes[] = [], pairs = new Set(left.pairs_left.map(([a, b]) => pairKey(a, b))), stays = (s: BreakingSet) => s.blows.length === 1 ? left.singles_left.includes(s.blows[0]) : pairs.has(pairKey(s.blows[0], s.blows[1]))
  let skipped = 0, apart = 0
  for (const { s, i } of small) {
    const sim = run.run(s.events.map((e) => played(state.rows, e.blow, e.day)), state.flat)
    if (sim.broke !== null || sim.min_cash < -1e-9) continue
    if (bank && cuts(s)) { skipped++; continue }
    if (stays(s) || s.came < Math.max(1, s.came_of / 1000)) { apart++; continue }
    const owed = sim.drawn[H - 1], cash = Math.max(0, sim.cash[H - 1]), paid_back = owed <= k.company.line.drawn + 1, lowest = Math.max(0, sim.min_room)
    const c: Closes = { set: i, main: s === main || (main !== null && s.blows.join() === main.blows.join()), in_time: (s.hole.dates.first_short?.day ?? H) >= ready, blows: s.blows, events: s.events, hole: s.hole, came: s.came, came_of: s.came_of, with_plan: { lowest, lowest_date: date(sim.min_room_day), owed, cash, paid_back },
      text: `${s.blows.map((b, j) => j ? k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1) : k.infos[b].name).join(' and ')}: today up to ${money(s.hole.deepest)} is missing. With this, every payment is covered on its day. ${lowest >= 1 ? `At the lowest point there are ${money(lowest)} left, on ${date(sim.min_room_day)}` : `On ${date(sim.min_room_day)} nothing is left`}${owed > 1 ? `, and on the last day ${money(owed)} of the credit line is owed` : ''}.${s.came_text ? ` ${s.came_text}` : ''}` }
    can.push(c)
  }
  const soon = can.filter((c) => c.in_time), among = soon.length ? soon : can, most = Math.max(0, ...among.map((c) => c.hole.deepest)), best = among.filter((c) => c.hole.deepest >= 0.95 * most).sort((a, b) => b.came - a.came || b.hole.deepest - a.hole.deepest)[0] ?? null
  return { closes: best, why: best ? null : !small.length ? 'We found no one or two blows that leave it without cash today.' : apart ? 'No year that this money closes on every date we tried came often enough.' : skipped ? 'The only years that this closes are years in which the bank cuts the credit, and this asks the bank for more.' : 'None of the years of one or two blows that leave it without cash today is closed by this with every payment covered.' }
}
/** F13. A normal year with a hole that passes: the same 10,000 years with its bridge. The money is there from the first day and is given back on the day on which the normal year has money again. */
function* withBridge(k: Case, luck: Luck, years: RandomYears, b: Bridge, day: number, base: Base): Steps<Plans['with_bridge']> {
  const state: State = { ...k.state, company: { ...k.state.company, cash: k.state.company.cash + b.amount, scheduled: [...(k.state.company.scheduled ?? []), { day, amount: b.amount }] } }, r = prepare(state), draw = createDraw(k.rows, luck), sales = new Float64Array(12), quiet = new Map<number, number>()
  let got = 0, all_paid = 0, back = 0, lost = 0
  for (let p = 0; p < base.n; p++) {
    const i = k.paths.fill(p, sales), found = draw(p, k.paths.slump(sales), k.paths.crisisDay(p)), same = found.length || i < 0 ? undefined : quiet.get(i)
    let v = same
    if (v === undefined) { const s = r.run(found, sales); v = (s.broke === null ? 1 : 0) + (s.min_cash >= -1e-9 ? 2 : 0); if (!found.length && i >= 0) quiet.set(i, v) }
    const now = v & 1, was = base.ran_out[p] < 0 ? 1 : 0
    got += now; all_paid += v >> 1; if (now > was) back++; if (was > now) lost++
    if (p % 32 === 31) yield
  }
  const n = (v: number) => v.toLocaleString('en-US'), of_100 = hundred(got, base.n)
  return { amount: b.amount, from_date: b.from_date, to_date: b.to_date, got_through: got, of_100, all_paid, back, lost, text: `With the bridge of the normal year, ${moneyIn(k.company.currency)(b.amount)} from ${b.from_date} to ${b.to_date}, it gets through ${of_100} of 100 years instead of ${years.of_100}: ${n(back)} saved and ${n(lost)} lost. Every payment is covered in ${n(all_paid)} of the ${n(base.n)}, against ${n(years.all_paid)}. It is money to give back on that day, before fees and interest.` }
}
/** The plan as the page shows it, with its sentences. `shape` null: its pairs are not known yet. */
function assemble(k: Case, w: Workshop, t: Tally, shape: Triangle | null, today: Triangle | null, main: BreakingSet | null, say: Words, sets: BreakingSet[] = [], known: Plan['pairs_known'] = []): Plan {
  const { choice, ...counts } = t, items = [...choice].flatMap((v, i) => v ? [itemOf(w, choice, i)] : []), price = w.cost(choice), kept_apart = keptOf(w, choice), ready_in = items.reduce((d, x) => Math.max(d, x.ready_in), 0), state = w.build(choice), n = (v: number) => v.toLocaleString('en-US')
  const line = items.some((x) => x.protection === 'credit_line'), limit = state.company.line.limit, more = limit - w.base.company.line.limit, rate = state.company.line.rate_year, interest_year = t.owes_after * rate, net = t.back - t.lost
  const why = [price > 0 ? 'it has a price' : '', w.later(state) ? 'with more money at hand costs are cut later' : ''].filter(Boolean)
  const years_text = !items.length ? 'The company as it is.' : `${n(t.back)} saved, ${n(t.lost)} lost: ${n(Math.abs(net))} ${net < 0 ? 'fewer' : 'more'}.${t.lost && why.length ? ` Some are lost because ${why.join(', and because ')}.` : ''}`
  const late_text = !items.length ? '' : `It takes about ${ready_in} day${ready_in === 1 ? '' : 's'} to have it: ${t.late ? `${n(t.late)} of the years that it could save would have run short before, and are not counted` : 'none of the years that it saves runs short before'}.`
  const paid_text = !items.length ? '' : `Every payment is covered in ${n(t.all_paid)} years, against ${n(w.paidToday)} years today.${t.back ? t.saved_short ? ` Of the ${n(t.back)} years saved, ${n(t.saved_short)} still miss a payment on some day.` : ` The ${n(t.back)} years saved miss no payment.` : ''}`, { closes, why: closes_why } = closesOf(k, state, items, sets, main, ready_in, shape)
  let pairs_text = ''
  if (shape && today && items.length) {
    const fresh = shape.pairs_new.length, here = known.length, name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1), cut = line ? shape.pairs_new.filter(([a, b]) => [a, b].some((i) => k.rows[i].type === 'credit_cut') && !known.some((x) => x.pair[0] === a && x.pair[1] === b)).length : 0
    pairs_text = today.needed === 0 ? `Today it runs out of cash with no blow. With this, ${shape.needed === 0 ? 'it still does' : `it does not, and ${shape.pairs_left.length ? `${shape.pairs_left.length} pairs of blows leave it without cash` : 'we found no pair of blows that leaves it without cash'}`}.` : `Pairs of blows that we found to leave it without cash: before ${today.pairs_left.length}. With this, ${shape.pairs_left.length}: ${shape.pairs_kept.length} of the same${fresh ? ` and ${fresh} that we had not found before` : ''}.` +
      (here ? ` ${here === fresh && fresh === 1 ? 'It' : `${upper(word(here))} of these ${fresh}`} already ${here === 1 ? 'fails' : 'fail'} today, on other start days: ${list(known.map((x) => `${name(x.pair[0])} with ${name(x.pair[1])}`))}.` : '') +
      (cut ? ` In ${cut === fresh ? fresh === 1 ? 'it' : 'all of them' : cut} the bank cuts the credit: with a larger line there is more for the bank to cut.` : '')
  }
  const slow = items.filter((x) => x.ready_in > 180).map((x) => SHORT[x.protection] ?? x.name.toLowerCase()), first = main?.hole.dates.first_short ?? null
  const when_text = !items.length ? '' : `Counted as if it were agreed today; it takes about ${ready_in} day${ready_in === 1 ? '' : 's'} to have it.${slow.length ? ` ${upper(list(slow))} take${slow.length === 1 ? 's' : ''} most of the year.` : ''}${first && first.day < ready_in ? ` The first payment missed in the year on the screen is on ${first.date}: it would arrive late.` : ''}`
  const price_countries = [...new Set(items.flatMap((x) => x.price > 0 && x.price_from ? (PRICE_FROM[x.protection] ?? []).filter((c) => c !== w.country).map((c) => COUNTRY[c]) : []))]
  return {
    items, ...counts, price, price_next: w.next(choice), kept_apart, on_frontier: false, of_100: hundred(t.got_through, w.years.n), ready_in, net, years_text, late_text, pairs_text, pairs_known: known, paid_text, when_text, closes, closes_why, price_countries,
    price_text: !items.length ? '' : `${upper(say.cost({ price, kept_apart }))}.${price_countries.length ? ` Prices of ${list(price_countries)}: ask yours.` : ''}`,
    credit: !line ? null : {
      more, limit, rate, owed: t.owes_after, owed_years: t.back_with_debt, usually: t.back_with_debt > t.back / 2, interest_year,
      text: `Ask for ${say.money(more)} more credit, ${say.money(limit)} in all. ${upper(say.money(items.find((x) => x.protection === 'credit_line')!.price))} a year to have it ready, plus interest on what you use.${t.back_with_debt ? ` In ${n(t.back_with_debt)} of the ${n(t.back)} years that it saves you end owing ${say.money(t.owes_after)} on average, about ${say.money(interest_year)} of interest a year.` : ''}`,
    },
    ...(shape ?? { needed: 4 as const, singles_left: [], pairs_left: [], pairs_new: [], pairs_kept: [], pairs_gone: [] }),
  }
}
const moved = (a: Played[], b: Played[]) => a.length !== b.length || a.some((e, i) => e.row !== b[i].row || e.day !== b[i].day)

// --------------------------------------------------------------------------------------------------- why

/** The years that ran out, up to 600, each with the blows that it needed: without any one of them it gets through. `weak`: with those blows and normal sales it gets through, so the weak sales of that year are needed too. */
export interface Causes { examined: number; years: { p: number; kept: number[]; count: number; weak: boolean }[] }
export function* causesOf(k: Case, base: Base): Steps<Causes> {
  const r = prepare(k.state), sales = new Float64Array(12), years: Causes['years'] = []
  let examined = 0
  for (let p = 0; p < base.n && years.length < 600; p++) {
    examined++
    if (base.ran_out[p] < 0) continue
    k.paths.fill(p, sales)
    const kept = (base.events[p] ?? []).slice()
    for (let before = -1; before !== kept.length && kept.length;) {
      before = kept.length
      for (let i = kept.length - 1; i >= 0; i--) { const [e] = kept.splice(i, 1); if (r.run(kept, sales).broke === null) kept.splice(i, 0, e) }
    }
    years.push({ p, kept: [...new Set(kept.map((e) => e.row))].sort((a, b) => a - b), count: kept.length, weak: base.fell[p] === 1 && r.run(kept, k.state.flat).broke === null })
    if (years.length % 8 === 7) yield
  }
  return { examined, years }
}
export function* whyRanOut(k: Case, base: Base, known?: Causes): Steps<Why> {
  const r = prepare(k.state), need = [0, 0, 0, 0], causes = new Map<string, { blows: number[]; count: number }>(), holds = new Float64Array(k.rows.length), { examined, years } = known ?? (yield* causesOf(k, base)), out = years.length
  for (const { kept: blows, count } of years) {
    need[Math.min(3, count)]++
    const key = blows.join(), c = causes.get(key) ?? { blows, count: 0 }
    c.count++; causes.set(key, c)
    for (const b of blows) holds[b]++
  }
  // «Weak sales» is only said of a company that gets through with normal ones. If it does not, what is behind is the company itself.
  const own = r.run([], k.state.flat).broke !== null
  const name = (b: number) => k.infos[b].name.charAt(0).toLowerCase() + k.infos[b].name.slice(1), NONE = own ? 'Short in a normal year, no blow' : 'Weak sales, no blow'
  // what needs no blow goes first: it is the cause that no list of blows shows
  const top = [...causes.values()].sort((a, b) => (a.blows.length ? 1 : 0) - (b.blows.length ? 1 : 0) || b.count - a.count).map((c) => ({ ...c, share: c.count / out, text: c.blows.length ? upper(list(c.blows.map(name))) : NONE }))
  const share = need.map((v) => out ? v / out : 0) as Why['need'], best = share.indexOf(Math.max(...share))
  const by_blow = [...holds].map((v, b) => ({ blow: b, share: out ? v / out : 0 })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share)
  const got = base.ran_out.reduce((v, d) => v + (d < 0 ? 1 : 0), 0), all = hundred(got, base.n), behind: Why['behind'] = [...(share[0] > 0 ? [{ blow: null, name: NONE, share: share[0] }] : []), ...by_blow.map((x) => ({ ...x, name: k.infos[x.blow].name }))], main = [...behind].sort((a, b) => b.share - a.share)[0]
  const first_cause: Why['first_cause'] = !main ? null : { ...main, text: main.blow === null ? (own ? `What is most often behind them is the company itself: it runs short in a normal year (${percent(main.share)} of them).` : `What is most often behind them is weak sales, with no blow (${percent(main.share)} of them).`) : `What is most often behind them is this: ${name(main.blow)} (${percent(main.share)} of them).` }
  const headline = `It gets through ${all} year${all === 1 ? '' : 's'} of 100.${!out ? '' : share[0] >= 0.5 ? ` ${share[0] >= 0.995 ? 'None of the others needs a blow' : 'More than half of the others need no blow'}: ${own ? 'it runs short in a normal year' : 'weak sales are enough'}.` : share[0] >= 0.1 ? ` ${percent(share[0])} of the others need no blow: ${own ? 'it runs short in a normal year' : 'weak sales are enough'}.` : ''}`
  return {
    first_cause, headline, examined, ran_out: out, own, need: share, causes: top, by_blow, behind,
    text: !out ? 'No year ran out.' : `Of the years that ran out, ${percent(share[best])} needed ${best === 0 ? (own ? 'no blow: this company runs short in a normal year' : 'no blow: weak sales were enough') : best === 3 ? 'three blows or more' : `${word(best)} blow${best === 1 ? '' : 's'}`}.`,
  }
}

// ---------------------------------------------------------------------------------------------- the whole

export function* steps(company: Company, context: Context, options: Options, tell_: (p: Progress) => void): Steps<StressResult> {
  const t0 = performance.now(), ms: StressResult['ms'] = {}, parts = options.parts ?? ALL
  const timed = function* <T>(part: Part | 'pairs', g: Steps<T>): Steps<T> { const t = performance.now(); const v = yield* g; ms[part] = performance.now() - t; return v }
  const k = open(company, context, options), { cannot } = offersFor(k.company, k.context, accountsOf(k.company, k.context), options.ready_within)
  const left_out = [...k.left_out, ...cannot.map((c) => ({ what: 'protection' as const, id: c.id, name: PROTECTIONS.find((p) => p.id === c.id)!.name, reason: c.reason }))]
  tell_({ kind: 'start', settings: k.settings, company: k.company, context: k.context, filled: k.filled, library: k.infos, left_out })
  const result: StressResult = { company: k.company, context: k.context, filled: k.filled, settings: k.settings, library: k.infos, left_out, ms }
  if (parts.includes('average')) { const t = performance.now(); result.average = averageYear(k); ms.average = performance.now() - t; tell_({ kind: 'average', average: result.average }); yield }
  let causes: Causes | undefined, luck: Luck | undefined, base: Base | undefined, found: Search | undefined, years: RandomYears | undefined
  const shows = parts.some((p) => p === 'years' || p === 'plans' || p === 'why')
  if (shows || parts.includes('range') || parts.includes('blows')) {
    luck = throwLuck(k.rows, k.settings.seed, k.settings.years); yield
    const y = yield* timed('years', randomYears(k, luck, shows ? (chunk) => tell_({ kind: 'years-chunk', chunk }) : undefined))
    years = y.years; base = y.base
    if (shows) { result.years = years; tell_({ kind: 'years', years }) }
    yield
  }
  if (parts.includes('blows') || parts.includes('plans')) {
    causes = yield* causesOf(k, base!); found = yield* timed('blows', firstRound(k)); result.blows = yield* blowsNeeded(k, base!, found, false, causes)
    tell_({ kind: 'blows', blows: result.blows }); yield
    result.counts = countsOf(k, base!); tell_({ kind: 'counts', counts: result.counts }); yield
  }
  if (parts.includes('range')) { result.range = yield* timed('range', rangeOf(k, luck!, years!.got_through)); tell_({ kind: 'range', range: result.range }); yield }
  if (parts.includes('why')) { result.why = yield* timed('why', whyRanOut(k, base!, causes)); tell_({ kind: 'why', why: result.why }); yield }
  // The second round, with everything of the first already on the screen: every pair on every combination of the dates.
  let grid: { found: Search; main: BreakingSet | null; sets: BreakingSet[] } | undefined
  const whole = function* (): Steps<{ found: Search; main: BreakingSet | null; sets: BreakingSet[] }> {
    if (grid) return grid
    const all = yield* timed('pairs', secondRound(k, found!, (done, total) => tell_({ kind: 'looking', what: 'pairs', done, total }))), blows = yield* blowsNeeded(k, base!, all, true, causes)
    result.blows = blows; tell_({ kind: 'blows', blows }); yield
    return grid = { found: all, main: mainOf(blows), sets: blows.sets }
  }
  const once = options.search === 'first'
  if (parts.includes('plans')) { result.plans = yield* timed('plans', planning(k, luck!, base!, years!, found!, mainOf(result.blows!), (done, total) => tell_({ kind: 'plans-working', done, total }), tell_, once ? null : whole, result.blows!.sets)); tell_({ kind: 'plans', plans: result.plans }); yield }
  else if (parts.includes('blows') && !once) yield* whole()
  ms.total = performance.now() - t0
  return result
}

const next = (): Promise<void> => new Promise((done) => { if (typeof MessageChannel === 'undefined') { setTimeout(done, 0); return } const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done() }; c.port2.postMessage(0) })

/** The same random years living with a plan: same luck, same layout as `years`. */
export function* yearsWithPlan(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[], tell_: (p: Progress) => void = () => {}): Steps<RandomYears> {
  const k = open(company, context, options), luck = throwLuck(k.rows, k.settings.seed, k.settings.years); yield
  const { years } = yield* randomYears(k, luck, (chunk) => tell_({ kind: 'years-chunk', chunk }), ...withPlan(k, plan))
  tell_({ kind: 'years', years })
  return years
}
/** Runs in slices of about 16 ms, so that a worker can hear «cancel» and a page can breathe. */
export async function inSlices<T>(g: Steps<T>, cancelled?: () => boolean, helpers?: Helpers): Promise<T> {
  let back: Cell[][] | undefined
  for (;;) {
    const until = performance.now() + 16
    let ask: Ask | null = null
    do { const n = g.next(back); back = undefined; if (n.done) return n.value; if (n.value) { ask = n.value; break } } while (performance.now() < until)
    if (ask) {
      const { tasks, done } = ask
      if (helpers) back = await helpers.run(tasks, (count) => done?.(count, tasks.length), cancelled)
      else { back = []; for (const t of tasks) { back.push(gridTask(t)); done?.(back.length, tasks.length); await next(); if (cancelled?.()) throw new CancelledError() } }
    } else await next()
    if (cancelled?.()) throw new CancelledError()
  }
}
export async function runStressTest(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): Promise<StressResult> {
  return inSlices(steps(company, context, options, onProgress), options.cancelled, options.helpers)
}
const finish = <T>(g: Steps<T>): T => { let n = g.next(); while (!n.done) n = g.next(n.value ? n.value.tasks.map(gridTask) : undefined); return n.value }
/** E9. Any plan, whole: also the one that a person ticks. Years, pairs on every combination of the dates, price and words. */
export function* anyPlan(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[], tell_: (p: Progress) => void = () => {}): Steps<Plan> {
  const k = open(company, context, options), luck = throwLuck(k.rows, k.settings.seed, k.settings.years), { offers } = offersFor(k.company, k.context, accountsOf(k.company, k.context)), looking = (done: number, total: number) => tell_({ kind: 'looking', what: 'plans', done, total }); yield
  const { years, base } = yield* randomYears(k, luck), w = new Workshop(k.state, offers, luck, k.paths, base, countryOf(k.company, k.context)), choice = choiceOf(w, plan), state = w.build(choice), today = yield* firstRound(k), then = yield* firstOf(state)
  const [a, b] = options.search === 'first' ? [today, then] : yield* wholeGrid([{ state: k.state, found: today }, { state, found: then }], looking), blows = yield* blowsNeeded(k, base, a, true, yield* causesOf(k, base)), left = triangleOf(b, state, a, k.rows)
  return assemble(k, w, yield* tally(w, choice, years), left, triangleOf(a, k.state, a, k.rows), mainOf(blows), wordsOf(k.company), blows.sets, options.search === 'first' || a.base.broke !== null ? [] : yield* knownPairs(k, left, new Map()))
}
/** The same in one go, for tests, scripts and quick recalculations. */
export function planNow(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[]): Plan { return finish(anyPlan(company, context, options, plan)) }
export function planYears(company: Company, context: Context, options: Options, plan: { protection: string; level: number }[]): RandomYears { return finish(yearsWithPlan(company, context, options, plan)) }
export function runNow(company: Company, context: Context = {}, options: Options = {}, onProgress: (p: Progress) => void = () => {}): StressResult { return finish(steps(company, context, options, onProgress)) }

// ------------------------------------------------------------------------------------- single questions

function withPlan(k: Case, plan?: { protection: string; level: number }[]): [state: State, ready: number] {
  if (!plan?.length) return [k.state, 0]
  const { offers } = offersFor(k.company, k.context, accountsOf(k.company, k.context)), none = new Float32Array(0), w = new Workshop(k.state, offers, { first: new Float64Array(0), count: k.rows.length, years: 0, seed: k.settings.seed }, k.paths, { n: 0, ran_out: new Int16Array(0), first: new Int16Array(0), paid: new Uint8Array(0), room: none, cut: new Uint8Array(0), fire: none, go: none, gain: none, fell: new Uint8Array(0), events: [] })
  const choice = choiceOf(w, plan)
  return [w.build(choice), w.ready(choice)]
}
function choiceOf(w: Workshop, plan: { protection: string; level: number }[]): Choice {
  const c = new Uint8Array(w.offers.length)
  for (const p of plan) { const i = w.offers.findIndex((o) => o.entry.id === p.protection); if (i < 0 || !w.offers[i].levels[p.level - 1]) throw new RangeError('That protection or level does not apply to this company'); c[i] = p.level }
  return c
}
/** Any blows on any days, each at its bad case, with or without a plan: for the cells of the triangle and for dragging a blow along the year. */
export function oneSet(company: Company, context: Context, options: Options, events: { blow: number; day: number }[], plan?: { protection: string; level: number }[]): BreakingSet {
  const k = open(company, context, options), [s] = withPlan(k, plan)
  return playSet(k, s, events.map(({ blow, day }) => played(s.rows, blow, day)).sort((a, b) => a.day - b.day || a.row - b.row))
}
/** One of the random years in full. */
export function oneYear(company: Company, context: Context, options: Options, year: number, plan?: { protection: string; level: number }[]): ExampleYear {
  const k = open(company, context, options), [s, ready] = withPlan(k, plan), sales = new Float64Array(12), m = k.rows.length
  k.paths.fill(year, sales)
  const first = new Float64Array(m * (year + 1))
  for (let b = 0; b < m; b++) first[year * m + b] = -Math.log(1 - u(k.settings.seed, year, 1, b))
  const play = (state: State) => { const events = createDraw(state.rows, { first, count: m, years: year + 1, seed: k.settings.seed })(year, k.paths.slump(sales), k.paths.crisisDay(year)); return { events, ...daily(prepare(state), events, sales) } }
  let { events, sim, money } = play(s)
  // the same rule as in the 10,000 years: what a plan would save after the first missed payment stays as it is without it
  if (ready > 0 && sim.broke === null) { const was = play(k.state); if (was.sim.broke !== null && firstMissed(was.sim) < ready) ({ events, sim, money } = was) }
  return { year, ran_out: sim.broke, events: events.map((e) => shown(k.company, e)), sales: Float32Array.from(sales), ...changeOf(sales), money }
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
