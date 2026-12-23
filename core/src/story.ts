// The year of a set of blows told as dated facts. Every figure comes from the company or from the engine's books of that year.

import type { Company, Hole, StoryFact, StoryKind, MoneyLeft } from './types.ts'
import type { Simulation } from '../../engine/src/types.ts'
import type { Runner, State } from './model.ts'
import { H, INSURANCE_WAIT } from './model.ts'
import { apartEvents, type Played } from './draw.ts'
import { bare, dateOf, inside, moneyIn, percent, upper, verb } from './format.ts'

const MONTH = 30.4375
const total = (c: Company) => c.customers.reduce((s, a) => s + a.share, 0)
const nameOf = (c: Company, x: { channels?: { id: string; name: string }[] }, id: string | null) => [...c.customers, ...c.suppliers, ...(x.channels ?? [])].find((a) => a.id === id)?.name ?? ''

/** One blow in a few words, to be joined with others: «the hotel pays 73 days late». */
export function phrase(s: State, x: { channels?: { id: string; name: string }[] }, e: Played, given?: string): string {
  const name = nameOf(s.company, x, e.target), who = inside(name), p = percent(e.size), does = (v: string) => verb(name, v)
  if (given) return inside(given.charAt(0).toLowerCase() + given.slice(1))
  switch (e.type) {
    case 'customer_lost': return e.size >= 0.995 ? `${who} ${does('goes')} bust` : `${who} ${does('leaves')}`
    case 'customer_late': return `${who} ${does('pays')} ${Math.round(e.size)} days late`
    case 'demand_fall': return `sales fall ${p}`
    case 'supplier_fails': return `${who} ${does('stops')} delivering`
    case 'input_price': return name ? `${who} ${does('gets')} ${p} dearer` : `all it buys gets ${p} dearer`
    case 'cyberattack': return `a cyberattack stops the computers for ${e.duration} days`
    case 'key_person': return 'the key person leaves'
    case 'credit_cut': return e.size >= 0.995 ? 'the bank cancels the credit line' : `the bank cuts the credit line by ${p}`
    case 'rates_up': return 'interest rates go up'
    case 'premises_stop': return `the premises close for ${e.duration} days`
    case 'lawsuit': return 'a claim or a fine arrives'
    case 'channel_closed': return `${who} ${does('closes')} the account for ${e.duration} days`
    case 'staff_cost': return `staff gets ${p} dearer`
    case 'currency': return `the currency falls and all it buys costs ${p} more`
  }
}

export function tell(r: Runner, x: { channels?: { id: string; name: string }[] }, given: readonly Played[], sim: Simulation, left: MoneyLeft, names?: (string | undefined)[], hole?: Hole | null, back: number | null = null): StoryFact[] {
  // a blow made of two is told as two facts of the same blow
  const events = apartEvents(given), half = (e: Played) => { const i = given.findIndex((o) => o.row === e.row), o = given[i]; return { i, two: o?.also !== undefined, first: o?.type === e.type && o.day === e.day } }
  const s = r.state, c = s.company, money = moneyIn(c.currency), facts: StoryFact[] = [], rev = c.revenue_per_day
  const at = (day: number, kind: StoryKind, text: string, amount: number | null = null, blow: number | null = null) => {
    if (day < 0 || day >= H) return
    const t = day
    facts.push({ day, date: dateOf(c.start_day, day), kind, text, cash: Number.isFinite(sim.cash[t]) ? sim.cash[t] : 0, money: left[day], amount, blow })
  }
  const month = rev * MONTH, unused = c.line.limit - c.line.drawn
  at(0, 'start', `It starts with ${money(c.cash)} in cash${unused > 0 ? ` and ${money(unused)} of unused credit` : ''}.`, c.cash)
  /** Part of the sales that the other blows leave on a day. */
  const left_ = (day: number, others: readonly Played[]) => others.reduce((f, o) => {
    if (day < o.day) return f
    if (o.type === 'customer_lost') return f * (1 - c.customers.find((a) => a.id === o.target)!.share / total(c))
    if (o.type === 'demand_fall') return day < o.day + o.duration ? f * Math.max(0, 1 - o.size) : f
    if (o.type === 'cyberattack' || o.type === 'key_person' || o.type === 'premises_stop' || o.type === 'channel_closed') return day < o.day + o.duration ? f * (1 - o.share) : f
    if (o.type === 'supplier_fails') { const s_ = c.suppliers.find((a) => a.id === o.target)!; return day >= o.day + s_.buffer_days && day < o.day + Math.max(o.duration, s_.replace_days) ? f * (1 - s_.stops_share) : f }
    return f
  }, 1)
  events.forEach((e, i) => {
    // sales are lost one blow after another; what is bought is dearer on the sales that all of them leave
    const sold = left_(e.day, events.slice(0, i)), bought = left_(e.day, events.filter((o) => o !== e)), passed = s.rows[e.row]?.passed ?? 0, at_left = bought < 0.995 ? ', at the sales it has left' : ''
    const dear = (what: string, amount: number) => passed > 0 ? `${what} ${percent(e.size / (1 - passed))} dearer ${lasts}. After putting ${percent(passed)} of that rise into its own prices, the company pays ${percent(e.size)} more: ${money(amount)} a month${at_left}.` : `${what} ${percent(e.size)} dearer ${lasts}: ${money(amount)} more a month${at_left}.`
    const name = nameOf(c, x, e.target), who = upper(name), does = (v: string) => verb(name, v), d = e.day, until = Math.min(H, d + e.duration)
    const customer = c.customers.find((a) => a.id === e.target), supplier = c.suppliers.find((a) => a.id === e.target)
    const lasts = until >= H ? 'for the rest of the year' : `until ${dateOf(c.start_day, until)}`
    const part = half(e), called = names?.[part.i], own = !called ? '' : !part.two ? `${called}. ` : part.first ? `${called}: one blow made of two. ` : `${called}, the second part. `
    const blow = (text: string, amount: number | null) => at(d, 'blow', own + text, amount, e.row)
    switch (e.type) {
      case 'customer_lost': {
        const m = month * sold * customer!.share / total(c), o = r.owes(customer!.id, d, events.filter((a) => a !== e), s.flat), lost = Math.min(1, e.size)
        blow(`${who} ${lost >= 0.995 ? does('goes') + ' bust' : does('stops') + ' buying'}: ${money(m)} of sales a month are gone${e.regain ? `. Somebody else takes ${percent(e.regain)} of them after ${e.regain_days} days` : ', and nobody takes its place in twelve months'}.`, m)
        const goes = (customer!.payroll_share ?? 0) * c.payroll_month, stops = d + (c.can_cut.notice_days ?? 60)
        if (goes > 0) at(stops, 'wages-stop', `The wages that went with ${inside(name)} stop: ${money(goes)} a month less.`, goes, e.row)
        if (o > 0 && lost > 0) {
          at(d, 'unpaid', `The ${money(o * lost)} it owed never arrives.`, o * lost, e.row)
          const k = c.insurance.credit_cover
          if (k) { const day = d + (c.insurance.credit_wait_days ?? 150); if (sim.broke !== null && day > sim.broke) at(day, 'insurance', `The credit insurer would pay ${money(k * lost * o)} today, ${day - sim.broke} days after cash ran out.`, k * lost * o, e.row); else at(day, 'insurance', `The credit insurer pays ${money(k * lost * o)}.`, k * lost * o, e.row) }
        } else if (o > 0) at(d + Math.max(0, customer!.pays_in_days), 'invoices-late', `The last invoice of ${inside(customer!.name)} is paid.`, null, e.row)
        break
      }
      case 'customer_late': {
        const o = r.owes(customer!.id, d, events.filter((a) => a !== e), s.flat), k = Math.round(e.size)
        blow(`${who} ${does('starts')} paying ${k} days late. The ${money(o)} it owes arrives ${k} days later than planned.`, o)
        if (d + k < (sim.broke ?? H)) at(d + k, 'invoices-late', `The first late invoices of ${inside(customer!.name)} arrive.`, null, e.row)
        break
      }
      case 'demand_fall': blow(`Sales fall ${percent(e.size)} ${lasts}: ${money(month * sold * e.size)} less a month.`, month * sold * e.size); break
      case 'supplier_fails': {
        const stop = Math.min(H, d + Math.max(e.duration, supplier!.replace_days)), from = d + supplier!.buffer_days
        blow(`${who} ${does('stops')} delivering. Stock lasts ${supplier!.buffer_days} days.`, null)
        if (from < stop && from < (sim.broke ?? H)) at(from, 'sales', `Stock runs out: ${percent(supplier!.stops_share)} of sales stop until ${dateOf(c.start_day, stop)}, ${money(month * sold * supplier!.stops_share)} a month.`, month * sold * supplier!.stops_share, e.row)
        break
      }
      case 'input_price': { const m = month * bought * (supplier ? supplier.cost_rate : c.suppliers.reduce((a, k) => a + k.cost_rate, 0)) * e.size; blow(dear(supplier ? `${who} ${does('gets')}` : 'All it buys gets', m), m); break }
      case 'currency': { const m = month * bought * c.suppliers.reduce((a, k) => a + k.cost_rate, 0) * e.size; blow(`The currency falls. ${passed > 0 ? `After putting ${percent(passed)} of the rise into its own prices, all it buys costs the company` : 'All it buys costs'} ${percent(e.size)} more ${lasts}: ${money(m)} a month${at_left}.`, m); break }
      case 'cyberattack': blow(`A cyberattack stops ${percent(e.share)} of sales ${lasts}. Recovery costs ${money(e.size * rev)}.`, e.size * rev); break
      case 'key_person': blow(`The key person leaves: ${percent(e.share)} of sales go too ${lasts}, ${money(month * sold * e.share)} a month. Replacing them costs ${money(e.size * rev)}.`, month * sold * e.share); break
      case 'premises_stop': {
        blow(`The premises close ${lasts}: ${percent(e.share)} of sales stop, ${money(month * sold * e.share)} a month.`, month * sold * e.share)
        if (c.insurance.interruption_cover > 0 && e.duration > c.insurance.interruption_wait_days) { const day = d + c.insurance.interruption_wait_days + INSURANCE_WAIT; if (sim.broke !== null && day > sim.broke) at(day, 'insurance', `The insurer would start to pay today, ${day - sim.broke} days after cash ran out.`, null, e.row); else at(day, 'insurance', 'The insurer starts to pay the income lost.', null, e.row) }
        break
      }
      case 'credit_cut': {
        const now = c.line.limit * (1 - Math.min(1, e.size)), day = Math.min(H - 1, d + 59), over = Math.max(0, sim.drawn[day] - now)
        blow(now > 0 ? `The bank cuts the credit line from ${money(c.line.limit)} to ${money(now)}. What is owed above that is due in 60 days.` : `The bank cancels the credit line of ${money(c.line.limit)}. What is owed is due in 60 days.`, c.line.limit - now)
        if (d + 60 < H && over > 0) at(d + 60, 'credit-due', `The bank wants ${money(over)} back.`, over, e.row)
        break
      }
      case 'rates_up': blow(`Interest rates go up ${(e.size * 100).toFixed(1)} points ${lasts}.`, null); break
      case 'lawsuit': { const w = s.rows[e.row]?.wait ?? 300; blow(`A claim or a fine arrives: ${money(e.size * rev)}, to be paid in about ${w} days.`, e.size * rev); at(d + w, 'payday', `The claim is paid: ${money(e.size * rev)}.`, e.size * rev, e.row); break }
      case 'channel_closed': {
        const held = s.rows.find((b) => b.type === 'channel_closed' && b.target === e.target && b.holds)?.holds, o = held ? r.owes(held, d, events.filter((a) => a !== e), s.flat) : 0
        blow(`${who} ${does('closes')} the account ${lasts}: ${percent(e.share)} of sales stop, ${money(month * sold * e.share)} a month.${o > 0 ? ` It holds the ${money(o)} it owes.` : ''}`, month * e.share)
        break
      }
      case 'staff_cost': { const m = c.payroll_month * e.size; blow(dear('Staff gets', m).replace(', at the sales it has left', ''), m); break }
    }
  })
  const first = (f: (t: number) => boolean) => { for (let t = 0; t <= (sim.broke ?? H - 1); t++) if (f(t)) return t; return -1 }
  const cut = events.find((e) => e.type === 'credit_cut')?.day ?? Infinity, end = sim.broke ?? H - 1
  if (c.line.limit > c.line.drawn) {
    const used = first((t) => sim.drawn[t] > c.line.drawn + 1e-6 && (t === 0 || sim.drawn[t - 1] <= c.line.drawn + 1e-6)), full = first((t) => t < cut && sim.drawn[t] >= c.line.limit - 1e-6)
    if (used >= 0 && used !== full) at(used, 'credit-used', 'The cash is gone: the credit line starts to be used.', sim.drawn[used])
    if (full >= 0) at(full, 'credit-full', `The credit line of ${money(c.line.limit)} is used up.`, c.line.limit)
  }
  if (sim.reacted !== null && sim.reacted <= end) {
    const cut = r.cutOf(events, s.flat), less = r.savings(events, s.flat, sim.reacted)
    at(sim.reacted, 'cuts', `Only now are costs cut: ${money(less)} a month less${c.owner_month > 0 ? '. The owner takes nothing' : ''}, no machines are bought and taxes wait.${cut > 0 ? ` There is less work, so people are let go: that costs ${money(c.payroll_month * cut)} on the day.` : ' Wages stay: the work is still there.'}`, less)
    if (back !== null) at(back - 29, 'normal', `The company has the money it started with: costs go back to normal.`, less)
  }
  if (sim.broke !== null) {
    const d = sim.broke, payday = (d + 1) % 30 === 0, fixed = r.bills(events, s.flat, sim, back)(d)
    at(d, 'ran-out', payday ? `Wages, rent and the other bills of the month come to ${money(fixed)}, and ${money(-sim.cash[d])} is missing. Cash runs out.` : `${money(-sim.cash[d])} is missing to pay the bills of the day. Cash runs out.`, -sim.cash[d])
    if (hole) {
      if (hole.deepest_day > d) at(hole.deepest_day, 'deepest', `The worst day: ${money(hole.deepest)} is missing.`, hole.deepest)
      if (hole.recovers !== null) at(hole.recovers, 'recovers', `There is money again. It was short for ${hole.days} days${hole.ends_with > 0 ? `, and it ends the year with ${money(hole.ends_with)}` : ''}.`, hole.ends_with)
    }
  } else {
    let low = 0
    for (let t = 1; t < H; t++) if (left[t] < left[low]) low = t
    at(low, 'lowest', `The lowest point: ${money(left[low])} left. It gets through the year.`, left[low])
  }
  const order: StoryKind[] = ['start', 'blow', 'unpaid', 'sales', 'invoices-late', 'insurance', 'credit-due', 'cuts', 'wages-stop', 'credit-used', 'credit-full', 'lowest', 'short', 'payday', 'ran-out', 'deepest', 'recovers', 'normal']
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
