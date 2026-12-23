// The year of a set of blows told as dated facts. Every figure comes from the company or from the engine's books of that year.

import type { Company, StoryFact, StoryKind, MoneyLeft } from './types.ts'
import type { Simulation } from '../../engine/src/types.ts'
import type { Runner, State } from './model.ts'
import { CREDIT_WAIT, H, INSURANCE_WAIT } from './model.ts'
import type { Played } from './draw.ts'
import { bare, dateOf, inside, moneyIn, percent, upper, verb } from './format.ts'

const MONTH = 30.4375
const total = (c: Company) => c.customers.reduce((s, a) => s + a.share, 0)
const nameOf = (c: Company, x: { channels?: { id: string; name: string }[] }, id: string | null) => [...c.customers, ...c.suppliers, ...(x.channels ?? [])].find((a) => a.id === id)?.name ?? ''

/** What the customer owes on a normal day: the sales of its last `pays_in_days` days. */
function owed(c: Company, id: string, day: number): number {
  const a = c.customers.find((k) => k.id === id)!, mean = c.season.reduce((s, v) => s + v, 0) / 12
  let s = 0
  for (let t = day - a.pays_in_days; t < day; t++) s += c.season[Math.min(11, Math.floor((((t + c.start_day) % 365 + 365) % 365) / MONTH))]
  return s / mean * c.revenue_per_day * a.share / total(c)
}

/** One blow in a few words, to be joined with others: «the hotel pays 73 days late». */
export function phrase(s: State, x: { channels?: { id: string; name: string }[] }, e: Played, given?: string): string {
  const name = nameOf(s.company, x, e.target), who = inside(name), p = percent(e.size), does = (v: string) => verb(name, v)
  if (given) return inside(given.charAt(0).toLowerCase() + given.slice(1))
  switch (e.type) {
    case 'customer_lost': return e.size >= 0.995 ? `${who} ${does('goes')} bust` : `${who} ${does('leaves')}`
    case 'customer_late': return `${who} ${does('pays')} ${Math.round(e.size)} days late`
    case 'demand_fall': return `sales fall ${p}`
    case 'supplier_fails': return `${who} ${does('stops')} delivering`
    case 'input_price': return `${who} ${does('gets')} ${p} dearer`
    case 'cyberattack': return `a cyberattack stops the computers for ${e.duration} days`
    case 'key_person': return 'the key person leaves'
    case 'credit_cut': return 'the bank closes the credit line'
    case 'rates_up': return 'interest rates go up'
    case 'premises_stop': return `the premises close for ${e.duration} days`
    case 'lawsuit': return 'a claim or a fine has to be paid'
    case 'channel_closed': return `${who} ${does('closes')} the account for ${e.duration} days`
    case 'staff_cost': return `staff gets ${p} dearer`
    case 'currency': return `imports get ${p} dearer`
  }
}

export function tell(r: Runner, x: { channels?: { id: string; name: string }[] }, events: readonly Played[], sim: Simulation, left: MoneyLeft, names?: (string | undefined)[]): StoryFact[] {
  const s = r.state, c = s.company, money = moneyIn(c.currency), facts: StoryFact[] = [], end = sim.broke ?? H - 1, rev = c.revenue_per_day
  const at = (day: number, kind: StoryKind, text: string, amount: number | null = null, blow: number | null = null) => {
    if (day < 0 || day >= H) return
    const t = Math.min(day, sim.broke === null ? H - 1 : sim.broke + 9)
    facts.push({ day, date: dateOf(c.start_day, day), kind, text, cash: Number.isFinite(sim.cash[t]) ? sim.cash[t] : 0, money: left[day], amount, blow })
  }
  const month = rev * MONTH, unused = c.line.limit - c.line.drawn
  at(0, 'start', `It starts with ${money(c.cash)} in cash${unused > 0 ? ` and ${money(unused)} of unused credit` : ''}.`, c.cash)
  events.forEach((e, i) => {
    const name = nameOf(c, x, e.target), who = upper(name), does = (v: string) => verb(name, v), d = e.day, until = Math.min(H, d + e.duration)
    const customer = c.customers.find((a) => a.id === e.target), supplier = c.suppliers.find((a) => a.id === e.target)
    const lasts = until >= H ? 'for the rest of the year' : `until ${dateOf(c.start_day, until)}`
    const own = names?.[i] ? `${names[i]}. ` : ''
    const blow = (text: string, amount: number | null) => at(d, 'blow', own + text, amount, e.row)
    switch (e.type) {
      case 'customer_lost': {
        const m = month * customer!.share / total(c), o = owed(c, customer!.id, d), lost = Math.min(1, e.size)
        blow(`${who} ${lost >= 0.995 ? does('goes') + ' bust' : does('stops') + ' buying'}: ${money(m)} of sales a month are gone.`, m)
        if (o > 0 && lost > 0) {
          at(d, 'unpaid', `The ${money(o * lost)} it owed never arrives.`, o * lost, e.row)
          const k = s.extras.credit.get(customer!.id)
          if (k) { const day = d + CREDIT_WAIT; if (sim.broke !== null && day > sim.broke) at(day, 'insurance', `The credit insurer would pay ${money(k * lost * o)} today, ${day - sim.broke} days after cash ran out.`, k * lost * o, e.row); else at(day, 'insurance', `The credit insurer pays ${money(k * lost * o)}.`, k * lost * o, e.row) }
        } else if (o > 0) at(d + customer!.pays_in_days, 'invoices-late', `The last invoice of ${inside(customer!.name)} is paid.`, null, e.row)
        break
      }
      case 'customer_late': {
        const o = owed(c, customer!.id, d), k = Math.round(e.size)
        blow(`${who} ${does('starts')} paying ${k} days late. The ${money(o)} it owes arrives ${k} days later than planned.`, o)
        if (d + k < end) at(d + k, 'invoices-late', `The first late invoices of ${inside(customer!.name)} arrive.`, null, e.row)
        break
      }
      case 'demand_fall': blow(`Sales fall ${percent(e.size)} ${lasts}: ${money(month * e.size)} less a month.`, month * e.size); break
      case 'supplier_fails': {
        const stop = Math.min(H, d + Math.max(e.duration, supplier!.replace_days)), from = d + supplier!.buffer_days
        blow(`${who} ${does('stops')} delivering. Stock lasts ${supplier!.buffer_days} days.`, null)
        if (from < stop && from < end) at(from, 'sales', `Stock runs out: ${percent(supplier!.stops_share)} of sales stop until ${dateOf(c.start_day, stop)}, ${money(month * supplier!.stops_share)} a month.`, month * supplier!.stops_share, e.row)
        break
      }
      case 'input_price': { const m = month * supplier!.cost_rate * e.size; blow(`${who} ${does('gets')} ${percent(e.size)} dearer ${lasts}, after passing part of it on: ${money(m)} more a month.`, m); break }
      case 'currency': { const m = month * c.suppliers.reduce((a, k) => a + k.cost_rate, 0) * e.size; blow(`The currency falls: purchases cost ${percent(e.size)} more ${lasts}, ${money(m)} a month.`, m); break }
      case 'cyberattack': blow(`A cyberattack stops ${percent(e.share)} of sales ${lasts}. Recovery costs ${money(e.size * rev)}.`, e.size * rev); break
      case 'key_person': blow(`The key person leaves: ${percent(e.share)} of sales go too ${lasts}, ${money(month * e.share)} a month. Replacing them costs ${money(e.size * rev)}.`, month * e.share); break
      case 'premises_stop': {
        blow(`The premises close ${lasts}: ${percent(e.share)} of sales stop, ${money(month * e.share)} a month.`, month * e.share)
        if (s.extras.closed > 0) { const day = d + s.extras.closed_wait + INSURANCE_WAIT; if (sim.broke !== null && day > sim.broke) at(day, 'insurance', `The insurer would start to pay today, ${day - sim.broke} days after cash ran out.`, null, e.row); else at(day, 'insurance', 'The insurer starts to pay the income lost.', null, e.row) }
        break
      }
      case 'credit_cut': blow('The bank closes the credit line: nothing more can be drawn, and what is owed is due in 60 days.', null); if (d + 60 < H && sim.drawn[Math.max(0, d - 1)] > 0) at(d + 60, 'credit-due', `The bank wants back the ${money(sim.drawn[Math.max(0, d - 1)])} drawn.`, sim.drawn[Math.max(0, d - 1)], e.row); break
      case 'rates_up': blow(`Interest rates go up ${(e.size * 100).toFixed(1)} points ${lasts}.`, null); break
      case 'lawsuit': blow(`A claim or a fine has to be paid: ${money(e.size * rev)}.`, e.size * rev); break
      case 'channel_closed': {
        const held = s.rows[e.row]?.holds, o = held ? owed(c, held, d) : 0
        blow(`${who} ${does('closes')} the account ${lasts}: ${percent(e.share)} of sales stop, ${money(month * e.share)} a month.${o > 0 ? ` It holds the ${money(o)} it owes.` : ''}`, month * e.share)
        break
      }
      case 'staff_cost': { const m = c.payroll_month * e.size; blow(`Staff gets ${percent(e.size)} dearer ${lasts}, after passing part of it on: ${money(m)} more a month.`, m); break }
    }
  })
  const first = (f: (t: number) => boolean) => { for (let t = 0; t <= end; t++) if (f(t)) return t; return -1 }
  const cut = events.find((e) => e.type === 'credit_cut')?.day ?? Infinity
  if (c.line.limit > c.line.drawn) {
    const used = first((t) => sim.drawn[t] > c.line.drawn + 1e-6 && (t === 0 || sim.drawn[t - 1] <= c.line.drawn + 1e-6)), full = first((t) => t < cut && sim.drawn[t] >= c.line.limit - 1e-6)
    if (used >= 0 && used !== full) at(used, 'credit-used', 'The cash is gone: the credit line starts to be used.', sim.drawn[used])
    if (full >= 0) at(full, 'credit-full', `The credit line of ${money(c.line.limit)} is used up.`, c.line.limit)
  }
  if (sim.reacted !== null && sim.reacted <= end) {
    const less = c.payroll_month * c.can_cut.payroll + c.other_fixed_month * c.can_cut.other + c.owner_month
    at(sim.reacted, 'cuts', `Costs are cut by ${money(less)} a month${c.owner_month > 0 ? ' and the owner stops being paid' : ''}.${c.can_cut.payroll > 0 ? ` Letting people go costs ${money(c.payroll_month * c.can_cut.payroll)} that day.` : ''}`, less)
  }
  if (sim.broke !== null) {
    const d = sim.broke, payday = (d + 1) % 30 === 0, react = sim.reacted !== null && d >= sim.reacted
    const fixed = c.payroll_month * (react ? 1 - c.can_cut.payroll : 1) + c.rent_month + s.yearly / 12 + (react ? c.other_fixed_month * (1 - c.can_cut.other) : c.other_fixed_month + c.owner_month) + c.loans.reduce((a, l) => a + (Math.floor(d / 30) < l.months_left ? l.payment_month : 0), 0)
    at(d, 'ran-out', payday ? `Wages, rent and the other bills of the month come to ${money(fixed)}, and ${money(-sim.cash[d])} is missing. Cash runs out.` : `${money(-sim.cash[d])} is missing to pay the bills of the day. Cash runs out.`, -sim.cash[d])
  } else {
    let low = 0
    for (let t = 1; t < H; t++) if (left[t] < left[low]) low = t
    at(low, 'lowest', `The lowest point: ${money(left[low])} left. It gets through the year.`, left[low])
  }
  const order: StoryKind[] = ['start', 'blow', 'unpaid', 'sales', 'invoices-late', 'insurance', 'credit-due', 'cuts', 'credit-used', 'credit-full', 'lowest', 'short', 'payday', 'ran-out']
  return facts.sort((a, b) => a.day - b.day || order.indexOf(a.kind) - order.indexOf(b.kind))
}

/** «The hotel pays 73 days late and, 30 days later, the oven stops: cash runs out on 27 April, day 117.» */
export function sentence(r: Runner, x: { channels?: { id: string; name: string }[] }, events: readonly Played[], broke: number | null, names?: (string | undefined)[]): string {
  const parts = events.map((e, i) => {
    const gap = i ? e.day - events[i - 1].day : 0, last = i === events.length - 1
    return (i === 0 ? '' : gap ? `${last ? ' and' : ''}, ${gap} days later, ` : last ? ' and ' : ', ') + phrase(r.state, x, e, names?.[i])
  })
  const day = broke === null ? 0 : broke - events[0].day, when = broke === null ? '' : dateOf(r.state.company.start_day, broke)
  return `${upper(parts.join(''))}: ${broke === null ? 'it gets through the year' : day === 0 ? 'cash runs out the same day' : `cash runs out on ${when}, ${day} days after ${events.length > 1 ? 'the first blow' : 'it starts'}`}.`
}
export { bare }
