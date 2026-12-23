// One company ready to run. All the accounting is the engine's (engine/src/simulate.ts, specification 1.3). What it has no word for is turned here
// into events that it knows:
//   - a claim is paid months after it arrives;
//   - a platform that keeps what it owes while the account is closed: its payments arrive late;
//   - invoice finance with recourse: the advance on a customer that goes bust is given back 30 days later.
// Then «money left» is read off the engine's cash and drawn credit.

import { createRunner } from '../../engine/src/simulate.ts'
import type { Event, Simulation } from '../../engine/src/types.ts'
import type { Company, Hole } from './types.ts'
import type { Played } from './draw.ts'
import type { Row } from './library.ts'
import { dateOf, moneyIn } from './format.ts'

export const H = 365, STEP = 4, POINTS = 92, RECOURSE_WAIT = 30, INSURANCE_WAIT = 45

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

export interface Runner {
  state: State
  run(events: readonly Played[], sales: ArrayLike<number>): Simulation
  /** Money left on day 0, step, 2 step... of the last simulation, written in `out` from `at`. */
  money(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, out: Float32Array, at?: number, step?: number): void
  /** Lowers `out` to the room (cash + unused credit) at the end of each of the 12 months of the last simulation, where it is lower. */
  lower(events: readonly Played[], sim: Simulation, out: Float64Array): void
}
export interface RunOptions { days?: number; fixedSales?: boolean; keep?: boolean }

/** fixedSales: every call will use the same sales array (the search with no luck); the engine then reuses the untouched start of the year.
 *  keep: go on after running out, to see the whole hole. */
export function prepare(state: State, o: RunOptions = {}): Runner {
  const { days = H, fixedSales = false, keep = false } = o, c = state.company
  const inner = createRunner(c, days, { protection_yearly: state.yearly, protection_one_off: state.one_off, keep_going: keep }, fixedSales)
  const total = c.customers.reduce((s, a) => s + a.share, 0), weight = c.season.reduce((s, a) => s + a, 0) / 12
  const holds = new Map(state.rows.filter((b) => b.holds).map((b) => [b.index, b.holds!])), waits = Math.max(0, ...state.rows.filter((b) => b.type === 'lawsuit').map((b) => b.wait))
  const seasonOn = (t: number) => c.season[Math.min(11, Math.floor((((t + c.start_day) % 365 + 365) % 365) / 30.4375))] / weight

  /** What a customer owes on a day, as the engine keeps it, with the term given: sales not yet due, moved by the delays. */
  function owes(id: string, day: number, term: number, events: readonly Event[], sales: ArrayLike<number>): number {
    const share = c.customers.find((a) => a.id === id)!.share / total
    const late = events.filter((e) => e.type === 'customer_late' && e.target === id && e.day <= day).sort((a, b) => a.day - b.day)
    const longest = term + late.reduce((s, e) => s + Math.round(e.size), 0)
    let sum = 0
    for (let t = day - longest; t < day; t++) {
      if (t < -term) continue
      let due = t + term, factor = 1
      for (const e of late) {
        if (t >= e.day && t < e.day + e.duration) due += Math.round(e.size)
        else if (t < e.day && due >= e.day) due += Math.round(e.size)
      }
      if (due < day) continue
      if (t >= 0) {
        for (const e of events) {
          if (e.type === 'customer_lost' && e.target === id && t >= e.day) factor = 0
          else if (e.type === 'demand_fall' && t >= e.day && t < e.day + e.duration) factor *= Math.max(0, 1 - e.size)
          else if ((e.type === 'cyberattack' || e.type === 'key_person' || e.type === 'premises_stop' || e.type === 'channel_closed') && t >= e.day && t < e.day + e.duration) factor *= Math.max(0, 1 - e.share)
          else if (e.type === 'supplier_fails') { const s = c.suppliers.find((a) => a.id === e.target)!; if (t >= e.day + s.buffer_days && t < e.day + Math.max(e.duration, s.replace_days)) factor *= Math.max(0, 1 - s.stops_share) }
        }
        factor *= sales[Math.floor(t / 30.4375)]
      }
      sum += factor * seasonOn(t)
    }
    return sum * share * c.revenue_per_day
  }

  function translate(events: readonly Played[], sales: ArrayLike<number>): readonly Event[] {
    let touched = false
    for (const e of events) if (e.type === 'lawsuit' ? waits : e.type === 'channel_closed' ? holds.size : e.type === 'customer_lost' ? state.finance.size && e.size > 0 : false) touched = true
    if (!touched) return events
    const out: Event[] = []
    for (const e of events) {
      if (e.type === 'lawsuit') { if (e.day + waits < days) out.push({ ...e, day: e.day + waits }) }
      else if (e.type === 'channel_closed' && holds.has(e.row)) out.push(e, { type: 'customer_late', target: holds.get(e.row)!, day: e.day, size: e.duration, duration: 0, share: 0 })
      else out.push(e)
    }
    for (const e of events) if (e.type === 'customer_lost' && e.size > 0) {
      const f = state.finance.get(e.target!)
      if (!f?.recourse || e.day + RECOURSE_WAIT >= days) continue
      const before = out.filter((a) => a.type !== 'lawsuit' && !(a.type === 'customer_lost' && a.target === e.target))
      out.push({ type: 'lawsuit', target: null, day: e.day + RECOURSE_WAIT, size: f.advance * Math.min(1, e.size) * owes(e.target!, e.day, f.days, before, sales) / c.revenue_per_day, duration: 1, share: 0 })
    }
    return out
  }

  const loanAt = Float64Array.from({ length: Math.ceil(days / 30) + 1 }, (_, k) => c.loans.reduce((s, l) => s + (k < l.months_left ? l.payment_month : 0), 0))
  const rent = c.rent_month + state.yearly / 12, hair = 0.01 * Math.max(0, c.cash + c.line.limit - c.line.drawn), notice = c.can_cut.notice_days ?? 60, grow = c.grow_costs ?? 0
  /** Unused credit of a day: the limit less what is drawn. A cut leaves what was drawn for 60 days, then the new limit. */
  function creditOf(events: readonly Played[], sim: Simulation): (t: number) => number {
    let cut = Infinity, part = 1
    for (const e of events) if (e.type === 'credit_cut' && e.day < cut) { cut = e.day; part = Math.min(1, e.size) }
    if (cut === Infinity) return (t) => c.line.limit - sim.drawn[t]
    const lower = c.line.limit * (1 - part), frozen = Math.max(lower, cut > 0 ? sim.drawn[cut - 1] : c.line.drawn)
    return (t) => (t < cut ? c.line.limit : t < cut + 60 ? frozen : lower) - sim.drawn[t]
  }
  function money(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, out: Float32Array, at = 0, step = 1): void {
    const { cash, drawn, reacted, broke } = sim, end = keep ? days : broke ?? days, react = reacted ?? Infinity, unused = creditOf(events, sim), room = (t: number) => cash[t] + unused(t)
    const wages = events.filter((e) => e.type === 'staff_cost'), rates = events.filter((e) => e.type === 'rates_up'), gone = events.filter((e) => e.type === 'customer_lost').map((e) => ({ day: e.day + notice, back: e.regain ? e.day + (e.regain_days ?? 365) : Infinity, regain: e.regain ?? 0, share: c.customers.find((a) => a.id === e.target)?.payroll_share ?? 0 })).filter((g) => g.share > 0)
    let i = at
    for (let t = 0; t < days; t += step, i++) {
      if (t >= end) { out[i] = 0; continue }
      const now = room(t)
      if (!(now > 0)) { out[i] = 0; continue }
      const more = 1 + grow * Math.max(0, sales[Math.floor(t / 30.4375)] - 1.1)
      let staff = c.payroll_month * more, rate = c.line.rate_year
      if (t >= react) staff *= 1 - c.can_cut.payroll
      for (const e of wages) if (t >= e.day && t < e.day + e.duration) staff *= 1 + e.size
      for (const e of rates) if (t >= e.day && t < e.day + e.duration) rate += e.size
      if (gone.length) { let left = 1; for (const g of gone) { if (t >= g.day) left -= g.share; if (t >= g.back) left += g.share * g.regain } staff *= Math.min(1, Math.max(0, left)) }
      const month = staff + rent + c.other_fixed_month * more * (t >= react ? 1 - c.can_cut.other : 1) + (t >= react ? 0 : c.owner_month + (c.tax_month ?? 0)) + loanAt[Math.floor(t / 30)] + drawn[t] * rate / 12
      // `ref`: what is really left on the next payday. When it is not enough, only what can be covered is set aside, so that the line reaches
      // zero on that day and not before. When there is some, the line is never under the straight one between both paydays: the money that pays
      // the bills may come at the end of the month.
      const payday = Math.min(t - t % 30 + 29, 30 * Math.floor(days / 30) - 1), known = keep || payday <= end, ref = known && payday < days ? room(payday) : 0
      let left = now - (month + Math.min(0, ref)) * ((t + 1) % 30) / 30
      if (known && payday !== (keep ? -1 : end)) { const before = t % 30 === 29 || t > payday ? ref : t < 30 ? c.cash + c.line.limit - c.line.drawn : room(t - t % 30 - 1), from = Math.max(0, before); left = Math.max(left, Math.min(now, from + (Math.max(0, ref) - from) * (t % 30 + 1) / 30)) }
      out[i] = Math.max(left, Math.min(now, hair))
    }
  }
  function lower(events: readonly Played[], sim: Simulation, out: Float64Array): void {
    const unused = creditOf(events, sim)
    for (let k = 0; k < 12; k++) {
      const t = 30 * k + 29, room = sim.broke !== null && t >= sim.broke ? -Infinity : sim.cash[t] + unused(t)
      if (room < out[k]) out[k] = room
    }
  }
  return { state, lower, run: (events, sales) => inner(translate(events, sales) as Event[], sales), money }
}

/** A3. The hole of a year that was run with `keep`: how deep, how long, and whether it ends. */
export function holeOf(c: Company, sim: Simulation): Hole {
  const money = moneyIn(c.currency), from = sim.broke!, date = (d: number) => dateOf(c.start_day, d), last = H - 1, ends_with = sim.cash[last] - sim.drawn[last]
  let deepest = 0, deepest_day = from, days = 0
  for (let t = from; t < H; t++) if (sim.cash[t] < -1e-9) { days++; if (-sim.cash[t] > deepest) { deepest = -sim.cash[t]; deepest_day = t } }
  const recovers = sim.recovered ?? null, passes = recovers !== null && recovers < H
  return {
    from, from_date: date(from), days, deepest, deepest_day, recovers: passes ? recovers : null, recovers_date: passes ? date(recovers) : null, ends_with,
    text: passes ? `Short of ${money(deepest)} at worst, for ${days} days. Then it recovers, from ${date(recovers)}.` : `Short from ${date(from)}, and it does not recover: ${money(deepest)} missing by ${date(deepest_day)}.`,
  }
}
