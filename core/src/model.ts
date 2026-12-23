// One company ready to run. All the accounting is the engine's (engine/src/simulate.ts). What is added here, because the engine has no word for it
// (ENGINE_REQUESTS.md), is turned into events it already knows before calling it:
//   - credit insurance that pays 150 days later, and invoice finance with recourse: a one-off flow on that day, worked out from what the customer owed;
//   - a policy for closed premises that does not pay for a cyberattack, and the other way round;
//   - a platform that keeps what it owes while the account is closed: its payments arrive late.
// Then «money left» is read off the engine's cash and drawn credit.

import { createRunner } from '../../engine/src/simulate.ts'
import type { Event, Simulation } from '../../engine/src/types.ts'
import type { Company } from './types.ts'
import type { Played } from './draw.ts'
import type { Row } from './library.ts'

export const H = 365, STEP = 4, POINTS = 92
export const CREDIT_WAIT = 150, RECOURSE_WAIT = 30, INSURANCE_WAIT = 45

/** What the protections and the policies in place add to the Company. */
export interface Extras {
  credit: Map<string, number>                          // customer -> part of its unpaid invoices that the insurer pays
  finance: Map<string, { advance: number; days: number; recourse: boolean }>   // customer -> invoice finance; days = its real term
  closed: number; closed_wait: number                  // part of the margin lost with the premises closed that is paid
  cyber_cost: number; cyber_income: number
}
export interface State { company: Company; rows: Row[]; yearly: number; one_off: number; extras: Extras; flat: Float64Array }   // flat: sales of a year with no luck, all ones unless there is a trend

export function start(company: Company, rows: Row[], trend = 0): State {
  const i = company.insurance
  return {
    company, rows, yearly: 0, one_off: 0, flat: new Float64Array(12).fill(1 + trend),
    extras: { credit: new Map(i.credit_cover > 0 ? company.customers.map((a) => [a.id, i.credit_cover]) : []), finance: new Map(), closed: i.interruption_cover, closed_wait: i.interruption_wait_days, cyber_cost: i.cyber_cover, cyber_income: i.cyber_cover },
  }
}

export interface Runner {
  state: State
  run(events: readonly Played[], sales: ArrayLike<number>): Simulation
  /** Money left on day 0, step, 2 step... of the last simulation, written in `out` from `at`. */
  money(events: readonly Played[], sim: Simulation, out: Float32Array, at?: number, step?: number): void
  /** Lowers `out` to the room (cash + unused credit) at the end of each of the 12 months of the last simulation, where it is lower. */
  lower(events: readonly Played[], sim: Simulation, out: Float64Array): void
}

/** `fixedSales`: every call will use the same sales array (the search with no luck); the engine then reuses the untouched start of the year. */
export function prepare(state: State, days = H, fixedSales = false): Runner {
  const x = state.extras, cover = Math.max(x.closed, x.cyber_income)
  const c: Company = { ...state.company, insurance: { credit_cover: 0, cyber_cover: 0, interruption_cover: cover, interruption_wait_days: x.closed_wait } }
  const inner = createRunner(c, days, { protection_yearly: state.yearly, protection_one_off: state.one_off }, fixedSales)
  const total = c.customers.reduce((s, a) => s + a.share, 0), weight = c.season.reduce((s, a) => s + a, 0) / 12
  const holds = new Map(state.rows.filter((b) => b.holds).map((b) => [b.index, b.holds!]))
  const splits = cover > 0 && (x.closed !== x.cyber_income)
  const insured = x.credit.size > 0 || x.finance.size > 0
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

  const pay = (day: number, amount: number): Event => ({ type: 'lawsuit', target: null, day, size: amount / c.revenue_per_day, duration: 1, share: 0 })
  function translate(events: readonly Played[], sales: ArrayLike<number>): readonly Event[] {
    let touched = false
    for (const e of events) if (e.type === 'channel_closed' ? holds.size : e.type === 'cyberattack' ? splits || x.cyber_cost : e.type === 'premises_stop' ? splits : e.type === 'customer_lost' ? insured && e.size > 0 : false) touched = true
    if (!touched) return events
    const out: Event[] = []
    for (const e of events) {
      if (e.type === 'channel_closed' && holds.has(e.row)) {
        out.push(e, { type: 'customer_late', target: holds.get(e.row)!, day: e.day, size: e.duration, duration: 0, share: 0 })
      } else if (e.type === 'premises_stop' && splits && !x.closed) out.push({ ...e, type: 'key_person' })     // same loss, no policy behind it
      else if (e.type === 'cyberattack') {
        out.push(splits && !x.cyber_income ? { ...e, type: 'key_person' } : e)
        if (x.cyber_cost) out.push(pay(e.day + INSURANCE_WAIT, -x.cyber_cost * e.size * c.revenue_per_day))
      } else out.push(e)
    }
    for (const e of events) if (e.type === 'customer_lost' && e.size > 0) {
      const part = Math.min(1, e.size), f = x.finance.get(e.target!), k = x.credit.get(e.target!), before = out.filter((a) => a.type !== 'lawsuit' && !(a.type === 'customer_lost' && a.target === e.target))
      const term = c.customers.find((a) => a.id === e.target)!.pays_in_days
      if (k) out.push(pay(e.day + CREDIT_WAIT, -k * part * owes(e.target!, e.day, term, before, sales)))
      if (f?.recourse) out.push(pay(e.day + RECOURSE_WAIT, f.advance * part * owes(e.target!, e.day, f.days, before, sales)))
    }
    return out
  }

  const loanAt = Float64Array.from({ length: Math.ceil(days / 30) + 1 }, (_, k) => c.loans.reduce((s, l) => s + (k < l.months_left ? l.payment_month : 0), 0))
  const rent = c.rent_month + state.yearly / 12, hair = 0.01 * Math.max(0, c.cash + c.line.limit - c.line.drawn)
  function money(events: readonly Played[], sim: Simulation, out: Float32Array, at = 0, step = 1): void {
    const { cash, drawn, reacted, broke } = sim
    let cut = Infinity, wages = false, rates = false
    for (const e of events) { if (e.type === 'credit_cut') cut = Math.min(cut, e.day); else if (e.type === 'staff_cost') wages = true; else if (e.type === 'rates_up') rates = true }
    const frozen = cut === Infinity ? 0 : cut > 0 ? drawn[cut - 1] : c.line.drawn, end = broke ?? days, react = reacted ?? Infinity
    const credit = (t: number) => t < cut ? c.line.limit : t < cut + 60 ? frozen : 0, room = (t: number) => cash[t] + credit(t) - drawn[t]
    let i = at
    for (let t = 0; t < days; t += step, i++) {
      if (t >= end) { out[i] = 0; continue }
      let staff = c.payroll_month, rate = c.line.rate_year
      if (t >= react) staff *= 1 - c.can_cut.payroll
      if (wages) for (const e of events) if (e.type === 'staff_cost' && t >= e.day && t < e.day + e.duration) staff *= 1 + e.size
      if (rates) for (const e of events) if (e.type === 'rates_up' && t >= e.day && t < e.day + e.duration) rate += e.size
      const month = staff + rent + (t >= react ? c.other_fixed_month * (1 - c.can_cut.other) : c.other_fixed_month + c.owner_month) + loanAt[Math.floor(t / 30)] + drawn[t] * rate / 12
      const now = room(t), payday = Math.min(t - t % 30 + 29, 30 * Math.floor(days / 30) - 1)
      if (now <= 0) { out[i] = 0; continue }
      // `ref`: what is really left on the next payday. When it is not enough, only what can be covered is set aside, so that the line reaches
      // zero on that day and not before. When there is some, the line is never under the straight one between both paydays: the money that pays the bills may
      // come at the end of the month.
      const ref = payday <= end && payday < days ? room(payday) : 0
      let left = now - (month + Math.min(0, ref)) * ((t + 1) % 30) / 30
      if (payday < end) { const before = t % 30 === 29 || t > payday ? ref : t < 30 ? c.cash + c.line.limit - c.line.drawn : room(t - t % 30 - 1), from = Math.max(0, before); left = Math.max(left, Math.min(now, from + (Math.max(0, ref) - from) * (t % 30 + 1) / 30)) }
      out[i] = Math.max(left, Math.min(now, hair))
    }
  }
  function lower(events: readonly Played[], sim: Simulation, out: Float64Array): void {
    let cut = Infinity
    for (const e of events) if (e.type === 'credit_cut') cut = Math.min(cut, e.day)
    const frozen = cut === Infinity ? 0 : cut > 0 ? sim.drawn[cut - 1] : c.line.drawn
    for (let k = 0; k < 12; k++) {
      const t = 30 * k + 29, room = sim.broke !== null && t >= sim.broke ? -Infinity : sim.cash[t] - sim.drawn[t] + (t < cut ? c.line.limit : t < cut + 60 ? frozen : 0)
      if (room < out[k]) out[k] = room
    }
  }
  return { state, lower, run: (events, sales) => inner(translate(events, sales) as Event[], sales), money }
}
