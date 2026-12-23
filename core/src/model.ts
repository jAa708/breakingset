// One company ready to run. All the accounting is the engine's (engine/src/simulate.ts, specification 1.4). What it has no word for is turned here
// into events that it knows:
//   - a claim is paid months after it arrives;
//   - a platform that keeps what it owes while the account is closed: its payments arrive late;
//   - invoice finance with recourse: the advance on a customer that goes bust is given back 30 days later.
// And two things that every owner does and the engine, on its own, does not:
//   - when cash runs short, wages are cut only as far as there is less work, as it is known that day (`cutOn`): a customer that pays late still has to be
//     served, and nobody knows in March of a fall in July;
//   - when the money is back, costs go back to normal, and are cut again if it falls again. Each decision looks only at the days before it.
// Search, random years, stories and referee read this one ledger: whatever is said of a year comes out of it. No day before a blow depends on that blow.

import { createRunner } from '../../engine/src/simulate.ts'
import type { Event, Simulation } from '../../engine/src/types.ts'
import type { Company, Hole } from './types.ts'
import { apartEvents, type Played } from './draw.ts'
import type { Row } from './library.ts'
import { dateOf, moneyIn } from './format.ts'

export const H = 365, STEP = 4, POINTS = 92, RECOURSE_WAIT = 30, INSURANCE_WAIT = 45
const MONTH = 30.4375, LAST = 1e6                      // index of what core adds by itself: after every blow of the day

/** Invoice finance by customer: part advanced, its real term, and whether the advance is given back when it does not pay. */
export type Finance = Map<string, { advance: number; days: number; recourse: boolean }>
export interface State { company: Company; rows: Row[]; yearly: number; one_off: number; finance: Finance; flat: Float64Array }   // flat: sales of a year with no luck, all ones unless there is a trend

/** `equipment`: what is bought in machines in a year. Like taxes, it stops when management reacts. */
export function start(company: Company, rows: Row[], trend = 0, equipment = 0): State {
  const i = company.insurance
  return {
    company: { ...company, tax_month: (company.tax_month ?? 0) + equipment / 12, insurance: { ...i, credit_wait_days: i.credit_wait_days ?? 150, cyber_interruption_cover: i.cyber_interruption_cover ?? i.cyber_cover } },
    rows, yearly: 0, one_off: 0, finance: new Map(), flat: new Float64Array(12).fill(1 + trend),
  }
}

/** Costs cut from a day until the payday on which they are whole again; null = until the end. */
export interface Cut { from: number; back: number | null }
/** The ledger of a year: what the engine settled, and when costs were cut and came back. The arrays are the engine's: the next run writes on them. */
export interface Ledger extends Simulation { cuts: Cut[] }

export interface Runner {
  state: State
  run(events: readonly Played[], sales: ArrayLike<number>): Ledger
  /** Part of the wages that would be cut on a day, with what is known that day of these blows and these sales. */
  cutOf(events: readonly Played[], sales: ArrayLike<number>, day: number): number
  /** The ledger again, with the first payday on which costs were back to normal. */
  settle(events: readonly Played[], sales: ArrayLike<number>, sim: Ledger): { sim: Ledger; back: number | null }
  /** What `run` sent to the engine for this ledger: for the check against the other program. */
  sent(events: readonly Played[], sales: ArrayLike<number>): { company: Company; events: readonly Event[]; ledger: Ledger }
  /** Money left on day 0, step, 2 step... of a ledger, written in `out` from `at`. Never more than cash and unused credit. */
  money(events: readonly Played[], sales: ArrayLike<number>, sim: Ledger, out: Float32Array, at?: number, step?: number): void
  /** What the bills of the month come to around a day: wages, rent, other fixed costs, owner, taxes, loans and interest, as they are that day. */
  bills(events: readonly Played[], sales: ArrayLike<number>, sim: Ledger): (day: number) => number
  /** What a customer owes on a day of a year with these blows, and the day on which the last of those invoices falls due. */
  owes(id: string, day: number, events: readonly Played[], sales: ArrayLike<number>): number
  lastDue(id: string, day: number, events: readonly Played[], sales: ArrayLike<number>): number | null
  /** What management takes away on the payday around a day, with this part of the wages cut. */
  savings(events: readonly Played[], sales: ArrayLike<number>, day: number, cut: number): number
  /** Lowers `out` to the room (cash + unused credit) of each day, where it is lower. */
  lower(sim: Ledger, out: Float64Array): void
}
export interface RunOptions { days?: number; fixedSales?: boolean; keep?: boolean; returns?: boolean }

/** fixedSales: every call will use the same sales array (the search with no luck); the engine then reuses the untouched start of the year.
 *  keep: go on after running out, to see the whole hole. returns: false = costs stay cut, as in the engine alone (for the check against it). */
export function prepare(state: State, o: RunOptions = {}): Runner {
  const { days = H, fixedSales = false, keep = false, returns = true } = o, c = state.company
  const notice = c.can_cut.notice_days ?? 60, grow = c.grow_costs ?? 0, lag = Math.max(1, c.can_cut.lag_days), months = Math.ceil(days / MONTH), missing = new Float64Array(months)
  const total = c.customers.reduce((s, a) => s + a.share, 0), weight = c.season.reduce((s, a) => s + a, 0) / 12
  const holds = new Map(state.rows.filter((b) => b.holds && b.type === 'channel_closed').map((b) => [b.target, b.holds!])), waits = Math.max(0, ...state.rows.filter((b) => b.type === 'lawsuit').map((b) => b.wait))
  const seasonOn = (t: number) => c.season[Math.min(11, Math.floor((((t + c.start_day) % 365 + 365) % 365) / MONTH))] / weight
  const each = (events: readonly Played[]) => apartEvents(events, days)

  /** Work that is missing, month by month, from the first month with less work to the end of the year, with what is known on day `t`: the blows that have
   *  begun, and the sales of the months up to this one; the months to come are taken like this one. What a lost customer takes in wages is counted
   *  apart (payroll_share), so here it only counts for the rest of its share. */
  function cutOn(events: readonly Played[], sales: ArrayLike<number>, t: number): number {
    if (!(c.can_cut.payroll > 0)) return c.can_cut.payroll
    const now = Math.floor(t / MONTH), last = Math.max(12, now + 1) <= months ? Math.max(12, now + 1) : months
    for (let m = 0; m < last; m++) missing[m] = Math.min(1, sales[Math.min(m, now)])
    for (const e of events) {
      if (e.day > t) continue
      let part = 0, from = e.day, to = e.day + e.duration, after = 0
      switch (e.type) {
        case 'demand_fall': part = Math.min(1, e.size); break
        case 'cyberattack': case 'key_person': case 'premises_stop': case 'channel_closed': part = e.share; break
        case 'supplier_fails': { const s = c.suppliers.find((a) => a.id === e.target)!; part = s.stops_share; from += s.buffer_days; to = e.day + Math.max(e.duration, s.replace_days); break }
        case 'customer_lost': { const a = c.customers.find((k) => k.id === e.target)!; part = Math.max(0, a.share / total - (a.payroll_share ?? 0)); to = Infinity; after = e.regain ?? 0; if (after) { to = from + (e.regain_days ?? 365) } break }
      }
      if (!(part > 0)) continue
      for (let m = Math.max(0, Math.floor(from / MONTH)); m < last; m++) {
        const a = m * MONTH, share = Math.max(0, Math.min(to, a + MONTH) - Math.max(from, a)) / MONTH, later = after && to < a + MONTH ? (a + MONTH - Math.max(to, a)) / MONTH * (1 - after) : 0
        missing[m] *= 1 - part * Math.min(1, share + later)
        if (!after && share <= 0) break
      }
    }
    let sum = 0, count = 0
    for (let m = 0; m < last; m++) { const v = 1 - missing[m]; if (v > 1e-12 || count) { sum += Math.max(0, v); count++ } }
    return count ? Math.min(c.can_cut.payroll, sum / count) : 0
  }

  // The engine asks for the cut on the day of the reaction: these are the blows and the sales of the year that is running.
  let events_: readonly Played[] = [], sales_: ArrayLike<number> = state.flat
  const inner = createRunner(c, days, { protection_yearly: state.yearly, protection_one_off: state.one_off, keep_going: keep, payroll_cut_on: (t) => cutOn(events_, sales_, t) }, fixedSales)
  const threshold = Math.min(30 * (c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + (c.tax_month ?? 0)) / MONTH, 0.5 * (c.cash + c.line.limit - c.line.drawn)), had = c.cash - c.line.drawn

  /** Payments of a customer that arrive late: its own delays, and what a closed platform keeps. */
  const delays = (events: readonly Played[]): Event[] => events.flatMap((e): Event[] => e.type === 'customer_late' ? [e] : e.type === 'channel_closed' && holds.has(e.target) ? [{ type: 'customer_late', target: holds.get(e.target)!, day: e.day, blow_index: e.blow_index, size: e.duration, duration: 0, share: 0 }] : [])

  /** The invoices of a customer that are not paid on a day, one by one, as the engine keeps them with the term given: sales not yet due, moved by the delays. */
  function invoices(id: string, day: number, term: number, events: readonly Played[], sales: ArrayLike<number>, each_: (amount: number, due: number) => void): void {
    if (!(term > 0)) return
    const share = c.customers.find((a) => a.id === id)!.share / total * c.revenue_per_day
    const late = delays(events).filter((e) => e.target === id && e.day <= day).sort((a, b) => a.day - b.day), lost = events.filter((e) => e.type === 'customer_lost' && e.target === id && e.day <= day)
    const longest = term + late.reduce((s, e) => s + Math.round(e.size), 0)
    for (let t = Math.max(-term, day - longest); t < day; t++) {
      let due = t + term, factor = 1
      for (const e of late) if ((t >= e.day && t < e.day + e.duration) || (t < e.day && due >= e.day)) due += Math.round(e.size)
      if (due < day) continue
      for (const e of lost) if (t >= e.day) factor = e.regain && t >= e.day + (e.regain_days ?? 365) ? e.regain : 0; else if (due >= e.day) factor *= Math.max(0, 1 - e.size)
      if (t >= 0) {
        for (const e of events) {
          if (e.type === 'demand_fall' && t >= e.day && t < e.day + e.duration) factor *= Math.max(0, 1 - e.size)
          else if ((e.type === 'cyberattack' || e.type === 'key_person' || e.type === 'premises_stop' || e.type === 'channel_closed') && t >= e.day && t < e.day + e.duration) factor *= Math.max(0, 1 - e.share)
          else if (e.type === 'supplier_fails') { const s = c.suppliers.find((a) => a.id === e.target)!; if (t >= e.day + s.buffer_days && t < e.day + Math.max(e.duration, s.replace_days)) factor *= Math.max(0, 1 - s.stops_share) }
        }
        factor *= sales[Math.floor(t / MONTH)]
      }
      if (factor > 0) each_(factor * seasonOn(t) * share, due)
    }
  }
  const owes = (id: string, day: number, term: number, events: readonly Played[], sales: ArrayLike<number>) => { let sum = 0; invoices(id, day, term, events, sales, (amount) => { sum += amount }); return sum }
  const termOf = (id: string) => Math.max(0, c.customers.find((a) => a.id === id)!.pays_in_days)

  function translate(events: readonly Played[], sales: ArrayLike<number>): readonly Event[] {
    let touched = false
    for (const e of events) if (e.type === 'lawsuit' ? waits : e.type === 'channel_closed' ? holds.size : e.type === 'customer_lost' ? state.finance.size && e.size > 0 : false) touched = true
    if (!touched) return events
    const out: Event[] = []
    for (const e of events) {
      if (e.type === 'lawsuit') { if (e.day + waits < days) out.push({ ...e, day: e.day + waits }) }
      else if (e.type === 'channel_closed' && holds.has(e.target)) out.push(e, ...delays([e]))
      else out.push(e)
    }
    // The bust takes in all what the customer owes at its real term; the engine already takes away what it owes at the short one.
    events.forEach((e, i) => {
      if (e.type !== 'customer_lost' || !(e.size > 0)) return
      const f = state.finance.get(e.target!)
      if (!f?.recourse || e.day + RECOURSE_WAIT >= days) return
      const before = events.filter((a, j) => a.type !== 'lawsuit' && (a.day < e.day || (a.day === e.day && j < i)))
      out.push({ type: 'lawsuit', target: null, day: e.day + RECOURSE_WAIT, blow_index: e.blow_index, size: Math.max(0, Math.min(1, e.size) * (owes(e.target!, e.day, f.days, before, sales) - owes(e.target!, e.day, termOf(e.target!), before, sales))) / c.revenue_per_day, duration: 1, share: 0 })
    })
    return out
  }

  /** What is added to the ledger by itself: the costs that come back, and letting people go once more. */
  const pays = (day: number, amount: number): Event => ({ type: 'lawsuit', target: null, day, blow_index: LAST, size: amount / c.revenue_per_day, duration: 1, share: 0 })
  let added: Event[] = []
  function run(given: readonly Played[], sales: ArrayLike<number>): Ledger {
    const events = each(given)
    events_ = events; sales_ = sales; added = []
    let sent: readonly Event[] = events.length ? translate(events, sales) : events, sim = inner(sent, sales)
    const cuts: Cut[] = []
    if (sim.reacted === null) return { ...sim, cuts }
    let from = sim.reacted
    const cut = sim.payroll_cut!
    cuts.push({ from, back: null })
    if (!returns) return { ...sim, cuts }
    // Decided on a payday: the company has the money it started with, and enough to pay a month of the costs that come back without falling under the
    // threshold again, as far as is known that day. Then, from the next payday on, its costs are whole. If it falls under the threshold, after the same days, they are cut again.
    for (let turn = 0; turn < 6; turn++) {
      const end = keep ? days : sim.broke ?? days
      let t = from - from % 30 + 29
      if (t - from < c.can_cut.lag_days) t += 30
      for (; t < end; t += 30) if (sim.cash[t] - sim.drawn[t] >= had && sim.cash[t] + sim.limit[t] - sim.drawn[t] - savings(events.filter((e) => e.day <= t), sales, Math.min(days - 1, t + 30), cut, t) >= threshold) break
      const back = t + 30
      if (t >= end || back >= days) break
      cuts[cuts.length - 1].back = back
      const whole = added.slice()
      for (let d = back; d < days; d += 30) whole.push(pays(d, savings(events, sales, d, cut)))
      sim = inner([...sent, ...whole], sales)
      const stop = keep ? days : sim.broke ?? days
      let low = back - 29
      while (low < stop && !(sim.cash[low] + sim.limit[low] - sim.drawn[low] < threshold)) low++
      if (low >= stop || low + lag >= days) { added = whole; break }
      from = low + lag
      added = whole.filter((e) => e.day < from)
      if (cut > 0) added.push(pays(from, c.payroll_month * cut))
      cuts.push({ from, back: null })
      sim = inner([...sent, ...added], sales)
    }
    return { ...sim, cuts }
  }

  const loanAt = Float64Array.from({ length: Math.ceil(days / 30) + 1 }, (_, k) => c.loans.reduce((s, l) => s + (k < l.months_left ? l.payment_month : 0), 0))
  const rent = c.rent_month + state.yearly / 12, hair = 0.01 * Math.max(0, c.cash + c.line.limit - c.line.drawn)
  const growth = (sales: ArrayLike<number>, day: number) => 1 + grow * Math.max(0, sales[Math.floor(day / MONTH)] - 1.1), kept = (day: number) => c.owner_keeps?.[Math.floor(day / 30)] ?? 0
  /** Part of the wages that did not leave with lost customers. */
  const wagesLeft = (events: readonly Played[], day: number) => {
    let left = 1
    for (const e of events) if (e.type === 'customer_lost') { const share = c.customers.find((a) => a.id === e.target)?.payroll_share ?? 0; if (share > 0 && day >= e.day + notice) left -= share * (1 - (e.regain && day >= e.day + (e.regain_days ?? 365) ? e.regain : 0)) }
    return Math.min(1, Math.max(0, left))
  }
  /** What a payday costs less while costs are cut. `seen`: the day whose sales are known, for a payday that has not come. */
  function savings(events: readonly Played[], sales: ArrayLike<number>, day: number, cut: number, seen = day): number {
    const more = growth(sales, seen)
    let staff = c.payroll_month * more * cut
    for (const e of events) if (e.type === 'staff_cost' && day >= e.day && day < e.day + e.duration) staff *= 1 + e.size
    return staff * wagesLeft(events, day) + c.other_fixed_month * more * c.can_cut.other + Math.max(0, c.owner_month - kept(day)) + (c.tax_month ?? 0)
  }
  function bills(events: readonly Played[], sales: ArrayLike<number>, sim: Ledger): (t: number) => number {
    const cut = sim.payroll_cut ?? 0, wages = events.filter((e) => e.type === 'staff_cost'), rates = events.filter((e) => e.type === 'rates_up'), gone = events.some((e) => e.type === 'customer_lost'), { cuts } = sim
    return (t) => {
      const more = growth(sales, t)
      let less = false
      for (const k of cuts) if (t >= k.from && (k.back === null || t < k.back - 29)) less = true
      let staff = c.payroll_month * more, rate = c.line.rate_year
      if (less) staff *= 1 - cut
      for (const e of wages) if (t >= e.day && t < e.day + e.duration) staff *= 1 + e.size
      for (const e of rates) if (t >= e.day && t < e.day + e.duration) rate += e.size
      if (gone) staff *= wagesLeft(events, t)
      return staff + rent + c.other_fixed_month * more * (less ? 1 - c.can_cut.other : 1) + (less ? 0 : Math.max(0, c.owner_month - kept(t)) + (c.tax_month ?? 0)) + loanAt[Math.floor(t / 30)] + sim.drawn[t] * rate / 12
    }
  }
  function money(events: readonly Played[], sales: ArrayLike<number>, sim: Ledger, out: Float32Array, at = 0, step = 1): void {
    const { cash, drawn, limit, broke } = sim, end = keep ? days : broke ?? days, room = (t: number) => cash[t] + limit[t] - drawn[t], month = bills(events, sales, sim)
    let i = at
    for (let t = 0; t < days; t += step, i++) {
      if (t >= end) { out[i] = 0; continue }
      const now = room(t)
      if (!(now > 0)) { out[i] = 0; continue }
      // `ref`: what is really left on the next payday. When it is not enough, only what can be covered is set aside, so that the line reaches
      // zero on that day and not before. When there is some, the line is never under the straight one between both paydays: the money that pays
      // the bills may come at the end of the month. A bill larger than a month of bills sets nothing aside, and never adds.
      const payday = Math.min(t - t % 30 + 29, 30 * Math.floor(days / 30) - 1), known = keep || payday <= end, ref = known && payday < days ? room(payday) : 0
      let left = now - Math.max(0, month(t) + Math.min(0, ref)) * ((t + 1) % 30) / 30
      if (known && payday !== (keep ? -1 : end)) { const before = t % 30 === 29 || t > payday ? ref : t < 30 ? c.cash + c.line.limit - c.line.drawn : room(t - t % 30 - 1), from = Math.max(0, before); left = Math.max(left, Math.min(now, from + (Math.max(0, ref) - from) * (t % 30 + 1) / 30)) }
      out[i] = Math.min(now, Math.max(left, Math.min(now, hair)))
    }
  }
  function lower(sim: Ledger, out: Float64Array): void {
    const end = keep ? days : sim.broke ?? days
    for (let t = 0; t < out.length; t++) { const v = t >= end ? -Infinity : sim.cash[t] + sim.limit[t] - sim.drawn[t]; if (v < out[t]) out[t] = v }
  }

  return {
    state, run, lower, cutOf: (events, sales, day) => cutOn(each(events), sales, day),
    settle: (_events, _sales, sim) => ({ sim, back: sim.cuts[0]?.back ?? null }),
    sent: (events, sales) => { const ledger = run(events, sales), all = each(events); return { company: c, events: [...translate(all, sales), ...added], ledger } },
    money: (events, sales, sim, out, at, step) => money(each(events), sales, sim, out, at, step), bills: (events, sales, sim) => bills(each(events), sales, sim),
    owes: (id, day, events, sales) => owes(id, day, termOf(id), each(events), sales), savings: (events, sales, day, cut) => savings(each(events), sales, day, cut),
    lastDue: (id, day, events, sales) => { let last: number | null = null; invoices(id, day, termOf(id), each(events), sales, (_, due) => { if (last === null || due > last) last = due }); return last },
  }
}

/** «for 30 days», or «for 30 days in all» when they are not in a row. */
export const forDays = (h: { days: number; times: number }): string => `for ${h.days} day${h.days === 1 ? '' : 's'}${h.times > 1 ? ' in all' : ''}`

/** A3. The hole of a year that was run with `keep`: how deep, how long, and whether it ends. Every day without money counts, also the ones that are fewer than ten in a row. */
export function holeOf(c: Company, sim: Simulation): Hole {
  const money = moneyIn(c.currency), date = (d: number) => dateOf(c.start_day, d), last = H - 1, ends_with = sim.cash[last] - sim.drawn[last], missing = new Float32Array(H)
  let from = -1, deepest = 0, deepest_day = -1, days = 0, dry = false, times = 0
  for (let t = 0; t < H; t++) {
    if (sim.cash[t] + sim.limit[t] - sim.drawn[t] <= 1e-9) dry = true
    if (!(sim.cash[t] < -1e-9)) continue
    if (from < 0) from = t
    if (!t || !(sim.cash[t - 1] < -1e-9)) times++
    days++; missing[t] = -sim.cash[t]
    if (-sim.cash[t] > deepest) { deepest = -sim.cash[t]; deepest_day = t }
  }
  const recovers = days ? sim.recovered ?? null : null, passes = recovers !== null && recovers < H
  return {
    from, from_date: from < 0 ? '' : date(from), days, deepest, deepest_day, recovers: passes ? recovers : null, recovers_date: passes ? date(recovers) : null, ends_with, missing,
    times, text: !days ? (dry ? 'It gets down to nothing, and never under it.' : 'It is never without money.')
      : passes ? `Short of ${money(deepest)} at worst, ${forDays({ days, times })}. ${sim.broke === null ? 'Fewer than ten in a row: it does not run out of cash. ' : ''}Then it recovers, from ${date(recovers)}.`
      : `It does not recover within the year: up to ${money(deepest)} is missing.`,
  }
}
