// One company ready to run. All the accounting is the engine's (engine/src/simulate.ts, specification 1.3). What it has no word for is turned here
// into events that it knows:
//   - a claim is paid months after it arrives;
//   - a platform that keeps what it owes while the account is closed: its payments arrive late;
//   - invoice finance with recourse: the advance on a customer that goes bust is given back 30 days later.
// And two things that every owner does and the engine, on its own, does not:
//   - when cash runs short, wages are cut only as far as there is less work (`cutOf`): a customer that pays late still has to be served;
//   - when the money is back, costs go back to normal (`settle`). That never changes whether a year gets through: only the money after it.
// Then «money left» is read off the engine's cash and drawn credit.

import { createRunner } from '../../engine/src/simulate.ts'
import type { Event, Simulation } from '../../engine/src/types.ts'
import type { Company, Hole } from './types.ts'
import { apartEvents, type Played } from './draw.ts'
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
  /** The arrays of the result are the engine's: the next run writes on them. */
  run(events: readonly Played[], sales: ArrayLike<number>): Simulation
  /** Part of the wages that is cut when management reacts, in a year with these blows and these sales. */
  cutOf(events: readonly Played[], sales: ArrayLike<number>): number
  /** The same year with costs back to normal once the company has the money it started with. `back`: payday from which they are; null when they never are. */
  settle(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation): { sim: Simulation; back: number | null }
  /** What `run` and `settle` send to the engine: for the check against the other program. */
  sent(events: readonly Played[], sales: ArrayLike<number>, back?: number | null): { company: Company; events: readonly Event[] }
  /** Money left on day 0, step, 2 step... of the last simulation, written in `out` from `at`. */
  money(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, out: Float32Array, at?: number, step?: number, back?: number | null): void
  /** What the bills of the month come to around a day of the last simulation: wages, rent, other fixed costs, owner, taxes, loans and interest, as they are that day. */
  bills(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, back?: number | null): (day: number) => number
  /** What a customer owes on a day of a year with these blows. */
  owes(id: string, day: number, events: readonly Played[], sales: ArrayLike<number>): number
  /** What management takes away each month when it reacts. */
  savings(events: readonly Played[], sales: ArrayLike<number>, day: number): number
  /** Lowers `out` to the room (cash + unused credit) of each day of the last simulation, where it is lower. */
  lower(events: readonly Played[], sim: Simulation, out: Float64Array): void
}
export interface RunOptions { days?: number; fixedSales?: boolean; keep?: boolean }

/** fixedSales: every call will use the same sales array (the search with no luck); the engine then reuses the untouched start of the year.
 *  keep: go on after running out, to see the whole hole. */
export function prepare(state: State, o: RunOptions = {}): Runner {
  const { days = H, fixedSales = false, keep = false } = o, c = state.company
  const notice = c.can_cut.notice_days ?? 60, grow = c.grow_costs ?? 0, LEVELS = 8, runners: (ReturnType<typeof createRunner> | undefined)[] = []
  const at_ = (level: number): Company => level === LEVELS ? c : { ...c, can_cut: { ...c.can_cut, payroll: c.can_cut.payroll * level / LEVELS } }
  const inner = (level: number) => runners[level] ??= createRunner(at_(level), days, { protection_yearly: state.yearly, protection_one_off: state.one_off, keep_going: keep }, fixedSales)
  const total = c.customers.reduce((s, a) => s + a.share, 0), weight = c.season.reduce((s, a) => s + a, 0) / 12
  const holds = new Map(state.rows.filter((b) => b.holds && b.type === 'channel_closed').map((b) => [b.target, b.holds!])), waits = Math.max(0, ...state.rows.filter((b) => b.type === 'lawsuit').map((b) => b.wait))
  const seasonOn = (t: number) => c.season[Math.min(11, Math.floor((((t + c.start_day) % 365 + 365) % 365) / 30.4375))] / weight

  // Work that is missing, month by month, from the first month with less work to the end of the year. What a lost customer takes in wages is counted
  // apart (payroll_share), so here it only counts for the rest of its share.
  const MONTH = 30.4375, months = Math.min(12, Math.ceil(days / MONTH)), missing = new Float64Array(12)
  function levelOf(events: readonly Played[], sales: ArrayLike<number>): number {
    if (!(c.can_cut.payroll > 0)) return LEVELS
    for (let m = 0; m < months; m++) missing[m] = Math.min(1, sales[m])
    for (const e of events) {
      let part = 0, from = e.day, to = e.day + e.duration, after = 0
      switch (e.type) {
        case 'demand_fall': part = Math.min(1, e.size); break
        case 'cyberattack': case 'key_person': case 'premises_stop': case 'channel_closed': part = e.share; break
        case 'supplier_fails': { const s = c.suppliers.find((a) => a.id === e.target)!; part = s.stops_share; from += s.buffer_days; to = e.day + Math.max(e.duration, s.replace_days); break }
        case 'customer_lost': { const a = c.customers.find((k) => k.id === e.target)!; part = Math.max(0, a.share / total - (a.payroll_share ?? 0)); to = Infinity; after = e.regain ?? 0; if (after) { to = from + (e.regain_days ?? 365) } break }
      }
      if (!(part > 0)) continue
      for (let m = Math.max(0, Math.floor(from / MONTH)); m < months; m++) {
        const a = m * MONTH, share = Math.max(0, Math.min(to, a + MONTH) - Math.max(from, a)) / MONTH, later = after && to < a + MONTH ? (a + MONTH - Math.max(to, a)) / MONTH * (1 - after) : 0
        missing[m] *= 1 - part * Math.min(1, share + later)
        if (!after && share <= 0) break
      }
    }
    let sum = 0, count = 0
    for (let m = 0; m < months; m++) { const v = 1 - missing[m]; if (v > 0.005 || count) { sum += Math.max(0, v); count++ } }
    return count ? Math.min(LEVELS, Math.round(LEVELS * (sum / count) / c.can_cut.payroll)) : 0
  }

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
      else if (e.type === 'channel_closed' && holds.has(e.target)) out.push(e, { type: 'customer_late', target: holds.get(e.target)!, day: e.day, size: e.duration, duration: 0, share: 0 })
      else out.push(e)
    }
    for (const e of events) if (e.type === 'customer_lost' && e.size > 0) {
      const f = state.finance.get(e.target!)
      if (!f?.recourse || e.day + RECOURSE_WAIT >= days) continue
      const before = out.filter((a) => a.type !== 'lawsuit' && !(a.type === 'customer_lost' && a.target === e.target))
      out.push({ type: 'lawsuit', target: null, day: e.day + RECOURSE_WAIT, size: Math.max(0, Math.min(1, e.size) * (owes(e.target!, e.day, f.days, before, sales) - owes(e.target!, e.day, Math.max(0, c.customers.find((a) => a.id === e.target)!.pays_in_days), before, sales))) / c.revenue_per_day, duration: 1, share: 0 })
    }
    return out
  }

  const loanAt = Float64Array.from({ length: Math.ceil(days / 30) + 1 }, (_, k) => c.loans.reduce((s, l) => s + (k < l.months_left ? l.payment_month : 0), 0))
  const rent = c.rent_month + state.yearly / 12, hair = 0.01 * Math.max(0, c.cash + c.line.limit - c.line.drawn)
  /** Unused credit of a day: the limit less what is drawn. A cut leaves what was drawn for 60 days, then the new limit. */
  function creditOf(events: readonly Played[], sim: Simulation): (t: number) => number {
    let cut = Infinity, part = 1
    for (const e of events) if (e.type === 'credit_cut' && e.day < cut) { cut = e.day; part = Math.min(1, e.size) }
    if (cut === Infinity) return (t) => c.line.limit - sim.drawn[t]
    const lower = c.line.limit * (1 - part), frozen = Math.max(lower, cut > 0 ? sim.drawn[cut - 1] : c.line.drawn)
    return (t) => (t < cut ? c.line.limit : t < cut + 60 ? frozen : lower) - sim.drawn[t]
  }
  /** Costs that management takes away each month, and that come back when the money does. */
  const savings = (events: readonly Played[], sales: ArrayLike<number>, day: number) => {
    let staff = c.payroll_month * c.can_cut.payroll * levelOf(events, sales) / LEVELS
    for (const e of events) if (e.type === 'staff_cost' && day >= e.day && day < e.day + e.duration) staff *= 1 + e.size
    return staff * wagesLeft(events, day) + c.other_fixed_month * c.can_cut.other + c.owner_month + (c.tax_month ?? 0)
  }
  /** Part of the wages that did not leave with lost customers. */
  const wagesLeft = (events: readonly Played[], day: number) => {
    let left = 1
    for (const e of events) if (e.type === 'customer_lost') { const share = c.customers.find((a) => a.id === e.target)?.payroll_share ?? 0; if (share > 0 && day >= e.day + notice) left -= share * (1 - (e.regain && day >= e.day + (e.regain_days ?? 365) ? e.regain : 0)) }
    return Math.min(1, Math.max(0, left))
  }
  const again = (events: readonly Played[], sales: ArrayLike<number>, back: number): Event[] => { const out: Event[] = []; for (let t = back; t < days; t += 30) out.push({ type: 'lawsuit', target: null, day: t, size: savings(events, sales, t) / c.revenue_per_day, duration: 1, share: 0 }); return out }
  function settle(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation): { sim: Simulation; back: number | null } {
    if (sim.reacted === null || (sim.broke !== null && !keep)) return { sim, back: null }
    const level = levelOf(events, sales), had = c.cash - c.line.drawn, broke = sim.broke, recovered = sim.recovered ?? null
    let t = sim.reacted - sim.reacted % 30 + 29
    if (t - sim.reacted < c.can_cut.lag_days) t += 30
    for (; t < days; t += 30) if (sim.cash[t] - sim.drawn[t] >= had) break
    const back = t + 30
    if (back >= days) return { sim, back: null }
    const then = inner(level)([...translate(events, sales), ...again(events, sales, back)], sales)
    // A manager who sees that it would run out again leaves the costs where they are. The engine writes every year on the same arrays: the first one is run again.
    return then.broke === broke && (then.recovered ?? null) === recovered ? { sim: then, back } : { sim: inner(level)(translate(events, sales) as Event[], sales), back: null }
  }
  function money(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, out: Float32Array, at = 0, step = 1, back: number | null = null): void {
    const { cash, broke } = sim, end = keep ? days : broke ?? days, unused = creditOf(events, sim), room = (t: number) => cash[t] + unused(t), month = bills(events, sales, sim, back)
    let i = at
    for (let t = 0; t < days; t += step, i++) {
      if (t >= end) { out[i] = 0; continue }
      const now = room(t)
      if (!(now > 0)) { out[i] = 0; continue }
      // `ref`: what is really left on the next payday. When it is not enough, only what can be covered is set aside, so that the line reaches
      // zero on that day and not before. When there is some, the line is never under the straight one between both paydays: the money that pays
      // the bills may come at the end of the month.
      const payday = Math.min(t - t % 30 + 29, 30 * Math.floor(days / 30) - 1), known = keep || payday <= end, ref = known && payday < days ? room(payday) : 0
      let left = now - (month(t) + Math.min(0, ref)) * ((t + 1) % 30) / 30
      if (known && payday !== (keep ? -1 : end)) { const before = t % 30 === 29 || t > payday ? ref : t < 30 ? c.cash + c.line.limit - c.line.drawn : room(t - t % 30 - 1), from = Math.max(0, before); left = Math.max(left, Math.min(now, from + (Math.max(0, ref) - from) * (t % 30 + 1) / 30)) }
      out[i] = Math.max(left, Math.min(now, hair))
    }
  }
  function bills(events: readonly Played[], sales: ArrayLike<number>, sim: Simulation, back: number | null = null): (t: number) => number {
    const cut = c.can_cut.payroll * levelOf(events, sales) / LEVELS, normal = back === null ? Infinity : back - 29, react = sim.reacted ?? Infinity
    const wages = events.filter((e) => e.type === 'staff_cost'), rates = events.filter((e) => e.type === 'rates_up'), gone = events.some((e) => e.type === 'customer_lost')
    return (t) => {
      const more = 1 + grow * Math.max(0, sales[Math.floor(t / 30.4375)] - 1.1), less = t >= react && t < normal
      let staff = c.payroll_month * more, rate = c.line.rate_year
      if (less) staff *= 1 - cut
      for (const e of wages) if (t >= e.day && t < e.day + e.duration) staff *= 1 + e.size
      for (const e of rates) if (t >= e.day && t < e.day + e.duration) rate += e.size
      if (gone) staff *= wagesLeft(events, t)
      return staff + rent + c.other_fixed_month * more * (less ? 1 - c.can_cut.other : 1) + (less ? 0 : c.owner_month + (c.tax_month ?? 0)) + loanAt[Math.floor(t / 30)] + sim.drawn[t] * rate / 12
    }
  }
  function lower(events: readonly Played[], sim: Simulation, out: Float64Array): void {
    const unused = creditOf(events, sim), end = sim.broke ?? days
    for (let t = 0; t < out.length; t++) { const v = t >= end ? -Infinity : sim.cash[t] + unused(t); if (v < out[t]) out[t] = v }
  }
  // A blow made of two is one for whoever counts and two for the accounts: it is taken apart here, at the door.
  const each = (events: readonly Played[]) => apartEvents(events, days), cutOf = (events: readonly Played[], sales: ArrayLike<number>) => c.can_cut.payroll * levelOf(each(events), sales) / LEVELS
  return {
    state, cutOf, run: (events, sales) => { const all = each(events); return inner(levelOf(all, sales))(translate(all, sales) as Event[], sales) }, settle: (events, sales, sim) => settle(each(events), sales, sim),
    money: (events, sales, sim, out, at, step, back) => money(each(events), sales, sim, out, at, step, back), lower: (events, sim, out) => lower(each(events), sim, out),
    sent: (events, sales, back = null) => { const all = each(events), level = levelOf(all, sales); return { company: at_(level), events: back === null ? translate(all, sales) : [...translate(all, sales), ...again(all, sales, back)] } },
    bills: (events, sales, sim, back) => bills(each(events), sales, sim, back), owes: (id, day, events, sales) => owes(id, day, Math.max(0, c.customers.find((a) => a.id === id)!.pays_in_days), each(events), sales), savings: (events, sales, day) => savings(each(events), sales, day),
  }
}

/** A3. The hole of a year that was run with `keep`: how deep, how long, and whether it ends. */
export function holeOf(c: Company, sim: Simulation): Hole {
  let from = 0
  while (from < sim.broke! && !(sim.cash[from] < -1e-9)) from++                // a few days short before the ten in a row are part of the hole too
  const money = moneyIn(c.currency), date = (d: number) => dateOf(c.start_day, d), last = H - 1, ends_with = sim.cash[last] - sim.drawn[last]
  const missing = new Float32Array(H)
  let deepest = 0, deepest_day = from, days = 0
  for (let t = from; t < H; t++) if (sim.cash[t] < -1e-9) { days++; missing[t] = -sim.cash[t]; if (-sim.cash[t] > deepest) { deepest = -sim.cash[t]; deepest_day = t } }
  const recovers = sim.recovered ?? null, passes = recovers !== null && recovers < H
  return {
    from, from_date: date(from), days, deepest, deepest_day, recovers: passes ? recovers : null, recovers_date: passes ? date(recovers) : null, ends_with, missing,
    text: passes ? `Short of ${money(deepest)} at worst, for ${days} days. Then it recovers, from ${date(recovers)}.` : `It does not recover within the year: up to ${money(deepest)} is missing.`,
  }
}
