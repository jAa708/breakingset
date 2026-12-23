// data/protections.json made to measure for one company: what each level changes, what it costs in the first year and in the next ones.
// Every price is worked out from the company's own figures; the numbers of each level are in the JSON file.

import type { Accounts, Company, Context, KeptApart, ProtectionInfo } from './types.ts'
import type { State } from './model.ts'
import { convert, keyPay, sizeClass, type Row } from './library.ts'
import FILE from '../../data/protections.json' with { type: 'json' }
import { inside, moneyIn, percent, price, round3 } from './format.ts'
import { usualTerms } from './complete.ts'

interface Entry {
  id: string; name: string; plain: string; monday: string; talk_to: string; needs: string; cannot: string | null; ready_in: number; waits: string | null; beyond: string | null; limits: string[]; numbers: Record<string, any>
  levels: ({ name: string; what: string } & Record<string, any>)[]; confidence: 'high' | 'medium' | 'low'; proxy: string | null; assumptions: string[]; sources: ProtectionInfo['sources']
}
export const PROTECTIONS = FILE.protections as unknown as Entry[]

export interface Level {
  name: string; what: string; price: number; price_next: number; ready_in: number
  monday: string; talk_to: string; limit: string       // of this level: a discount and invoice finance are asked of different people
  kept: KeptApart | null                               // own savings: not a price, but money that cannot be used
  money: number                                        // what it takes in the first year: price + what is kept apart. Plans are compared by this
  amount: number | null                                // money it puts within reach: the reserve, or the credit line in all
  bank: boolean                                        // it is a promise of the bank
  apply(s: State): void                                // on a private copy
}
export interface Offer { entry: Entry; levels: Level[]; answers: Set<string> | null }   // answers: blows it changes; null = it brings or saves cash in any year

const sum = <T>(xs: readonly T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)

export function copy(s: State): State {
  return {
    ...s, company: { ...s.company, customers: s.company.customers.map((a) => ({ ...a })), suppliers: s.company.suppliers.map((a) => ({ ...a })), loans: s.company.loans.slice(), line: { ...s.company.line }, insurance: { ...s.company.insurance } },
    rows: s.rows.map((b) => ({ ...b, size: { ...b.size }, duration: { ...b.duration }, ...(b.also ? { also: { ...b.also, size: { ...b.also.size }, duration: { ...b.also.duration } } } : {}) })), finance: new Map(s.finance),
  }
}

/** The events of the blows: a blow made of two gives both. A protection changes the half that it answers. Its chance only falls for blows of one event: the
 *  other half would come all the same. */
const halves = (rows: Row[]) => rows.flatMap((b) => b.also ? [b, b.also] : [b])

/** `a`: the accounts of a normal year. They say what a bank would look at, and what the owners take. */
export function offers(c: Company, x: Context, a: Accounts, within = Infinity): { offers: Offer[]; cannot: { id: string; reason: string }[] } {
  const out: Offer[] = [], cannot: { id: string; reason: string }[] = [], money = moneyIn(c.currency)
  const year = c.revenue_per_day * 365, total = sum(c.customers, (a) => a.share), rate = sum(c.suppliers, (a) => a.cost_rate), buys = year * rate
  const margin = Math.max(0, 1 - rate - c.other_variable_rate)
  const large = c.customers.filter((a) => !a.crowd && a.share / total >= 0.05).sort((a, b) => b.share - a.share), credit = large.filter((a) => a.pays_in_days >= 7)
  // An amount printed in dollars or pounds. Without an exchange rate there is no price, and without a price nothing is offered.
  let unpriced = false
  const amount = (m: { amount: number; currency: string }) => { const v = convert(m, c.currency); if (v === undefined) unpriced = true; return v ?? 0 }
  const people = Math.max(1, x.people ?? 8), pay = keyPay(c, x)

  for (const e of PROTECTIONS) {
    const n = e.numbers, levels: Level[] = []
    let answers: string[] | null = null, reason: string | null = null
    unpriced = false
    const add = (i: number, once: number, yearly: number, apply: (s: State) => void, o: { next?: number; first?: number; what?: string; charge?: boolean; amount?: number; name?: string; kept?: KeptApart } = {}) => {
      const l = e.levels[i], first = price(o.first ?? once + yearly), next = price(o.next ?? yearly)
      // What is charged is what is shown: the rounded price. When the cost already runs through the books (interest, dearer staff) nothing is added.
      const charge = o.charge ?? true, day0 = charge ? Math.min(first, price(once)) : 0
      levels.push({ monday: l.monday ?? e.monday, talk_to: l.talk_to ?? e.talk_to, limit: l.limit ?? e.limits[0] ?? '', name: o.name ?? l.name, what: o.what ?? l.what, price: first, price_next: next, ready_in: e.ready_in, amount: o.amount ?? null, kept: o.kept ?? null, money: first + (o.kept?.first_year ?? 0), bank: e.id === 'credit_line', apply(s) { apply(s); if (charge) { s.one_off += day0; s.yearly += first - day0 } } })
    }
    switch (e.id) {
      case 'cash_reserve': {
        const owner = c.owner_month * 12
        let before = 0
        e.levels.forEach((l, i) => {
          const week = round3(l.part * owner / 52), days = Math.min(l.days, Math.floor(week * n.weeks_most / a.bills_day))
          if (days < 3 || week * 52 < 1.2 * before) return
          const target = round3(days * a.bills_day), weeks = Math.ceil(target / week), first_year = Math.min(target, week * 52), full = Math.floor(weeks * 7 / 30)
          before = first_year
          const kept: KeptApart = { week, target, days_of_bills: days, weeks, first_year, text: `${money(week)} a week that the owners do not take, until there are ${money(target)}, ${days} days of bills: full in ${weeks} weeks` }
          add(i, 0, 0, (s) => {
            const takes = s.company.owner_month
            s.company.owner_month = takes * (1 - l.part)
            // once it is full, the owners take it all again
            if (full < 12) s.company.scheduled = [...(s.company.scheduled ?? []), ...Array.from({ length: 12 - full }, (_, k) => ({ day: 30 * (full + k) + 29, amount: takes * l.part }))]
          }, { name: `${days} days of bills`, charge: false, amount: target, kept, what: kept.text })
        })
        if (!levels.length) reason = e.cannot
        break
      }
      case 'credit_line': {
        const owed = sum(c.customers, (k) => k.share / total * Math.max(0, k.pays_in_days)) * c.revenue_per_day, most = Math.min(n.of_invoices * owed, n.of_sales * year), free = most - c.line.limit, rate_ = c.line.limit > 0 || c.line.drawn > 0 ? c.line.rate_year : n.rate
        if (c.line.limit > 0 && c.line.drawn / c.line.limit > n.too_used) { reason = `It already uses ${percent(c.line.drawn / c.line.limit)} of the line it has: a bank would hardly give more now.`; break }
        if (a.profit <= 0) { reason = 'It loses money in a normal year: we assume that a bank says no.'; break }
        e.levels.forEach((l, i) => {
          const L = round3(l.part * free)
          if (L < 0.005 * year) return
          add(i, 0, Math.max(amount(n.fee_min), n.fee * L), (s) => { s.company.line = { ...s.company.line, limit: s.company.line.limit + L, rate_year: rate_ }; for (const b of s.rows) if (b.type === 'credit_cut' || b.type === 'rates_up') b.off = false },
            { amount: c.line.limit + L, name: `${money(c.line.limit + L)} in all`, what: `${money(L)} of ${c.line.limit > 0 ? `more credit, ${money(c.line.limit + L)} in all,` : 'credit'} agreed before you need it, if your bank says yes; what you use costs ${Number((rate_ * 100).toFixed(1))}% a year` })
        })
        if (!levels.length) reason = c.line.limit >= most ? `Its line already reaches ${money(most)}, the most we assume a bank gives it.` : e.cannot
        break
      }
      case 'customer_cap': {
        const top = large[0] ? large[0].share / total : 0
        if (top <= 0.22) { reason = large.length ? `Your largest customer is ${percent(top)} of sales: under the lowest ceiling.` : e.cannot; break }
        answers = ['customer_loss', 'customer_fails', 'late_payment']
        e.levels.forEach((l, i) => {
          if (top <= l.ceiling + 0.02) return
          const moved = sum(large, (a) => Math.max(0, a.share / total - l.ceiling))
          add(i, moved * year * n.marketing, moved * year * n.marketing, (s) => {
            const t = sum(s.company.customers, (a) => a.share)
            let extra = 0
            for (const a of s.company.customers) if (!a.crowd && a.share / t > l.ceiling) { extra += a.share - l.ceiling * t; a.payroll_share = (a.payroll_share ?? 0) * l.ceiling * t / a.share; a.share = l.ceiling * t }
            toMany(s.company, extra, large[0].pays_in_days)
          }, { what: `${large[0].name} goes from ${percent(top)} to ${percent(l.ceiling)} of sales; new small customers fill the difference` })
        })
        break
      }
      case 'second_supplier': {
        const main = [...c.suppliers].sort((a, b) => b.stops_share - a.stops_share)[0]
        if (!main || main.stops_share < 0.1) { reason = e.cannot; break }
        answers = ['supplier_fails']
        const spent = main.cost_rate * year, approve = spent < amount(n.small_under) ? amount(n.approve_small) : amount(n.approve)
        e.levels.forEach((l, i) => add(i, approve, n.premium * l.moved * spent, (s) => {
          const a = s.company.suppliers.find((k) => k.id === main.id)!
          a.stops_share *= 1 - l.moved; a.replace_days = Math.max(Math.min(a.replace_days, n.days_least), a.replace_days - n.days_saved)
          for (const b of halves(s.rows)) if (b.type === 'supplier_fails' && b.target === main.id) b.duration = { median: Math.max(n.days_least, b.duration.median - n.days_saved), bad: Math.max(n.days_least, b.duration.bad - n.days_saved) }
        }, { what: `${l.what.replace('the purchases', `what you buy from ${inside(main.name)}`)}, approved and delivering` }))
        break
      }
      case 'supplier_terms': {
        const large_ = c.suppliers.filter((k) => k.cost_rate >= n.from_share), usual = usualTerms(c.sector)
        if (!large_.length) { reason = 'It buys too little from any supplier for the terms to matter.'; break }
        const ids = new Set(large_.map((k) => k.id)), per_day = sum(large_, (k) => k.cost_rate) * c.revenue_per_day
        e.levels.forEach((l, i) => {
          // inside the usual term it costs nothing; the days beyond it do: the published prices are for 15 and for 30 days
          const cost = sum(large_, (k) => { const over = Math.min(l.days, Math.max(0, k.paid_in_days + l.days - Math.max(usual, k.paid_in_days))); return k.cost_rate * year * (over <= 15 ? n.per_15 * over / 15 : n.per_15 + (n.per_30 - n.per_15) * (over - 15) / 15) })
          add(i, 0, cost, (s) => { s.company.cash += l.days * per_day; for (const k of s.company.suppliers) if (ids.has(k.id)) k.paid_in_days += l.days }, { what: `${l.what}${cost > 0 ? '' : ', still inside the usual term'}: ${money(l.days * per_day)} stays with you once, not every year` })
        })
        break
      }
      case 'faster_collection': {
        const slow = c.customers.filter((a) => a.pays_in_days > 12), named = slow.filter((a) => !a.crowd)
        if (sum(slow, (a) => a.share) / total < 0.05) { reason = e.cannot; break }
        e.levels.forEach((l, i) => {
          const who = l.kind === 'discount' ? slow : named
          if (!who.length) return
          const sales = sum(who, (a) => a.share) / total * year, waits = sum(who, (a) => a.share * a.pays_in_days) / sum(who, (a) => a.share)
          const part = l.kind === 'discount' ? n.discount_part : n.advance, soon = l.kind === 'discount' ? n.discount_days : n.advance_days
          const cost = l.kind === 'discount' ? n.discount * n.discount_part * sales : sales * (n.fee + (l.kind === 'finance_no_recourse' ? n.no_recourse : 0) + n.advance * n.interest * waits / 365)
          const ids = new Set(who.map((a) => a.id))
          add(i, 0, cost, (s) => {
            const t = sum(s.company.customers, (a) => a.share)
            for (const a of s.company.customers) if (ids.has(a.id)) {
              const then = Math.round(part * soon + (1 - part) * a.pays_in_days)
              if (l.kind !== 'discount') s.finance.set(a.id, { advance: n.advance, days: a.pays_in_days, recourse: l.kind === 'finance' })
              s.company.cash += a.share / t * c.revenue_per_day * (a.pays_in_days - then); a.pays_in_days = then
            }
            for (const b of halves(s.rows)) if (b.type === 'customer_late' && ids.has(b.target!)) b.size = { median: b.size.median * (1 - part), bad: b.size.bad * (1 - part), max: b.size.max * (1 - part) }
          })
        })
        break
      }
      case 'credit_insurance': {
        if (!credit.length) { reason = e.cannot; break }
        answers = ['customer_fails']
        const insured = sum(c.customers, (k) => k.pays_in_days >= 7 ? k.share : 0) / total * year
        e.levels.forEach((l, i) => add(i, 0, Math.max(amount(n.min), (l.rate ?? n.rate) * insured), (s) => { s.company.insurance.credit_cover = Math.max(s.company.insurance.credit_cover, l.cover); s.company.insurance.credit_wait_days = n.wait_days }, { what: `${percent(l.cover)} of what customers on credit owe, paid about ${n.wait_days} days after one stops paying` }))
        break
      }
      case 'business_interruption': {
        const row = (x.premises_share ?? 1) >= 0.1
        if (!row || margin <= 0) { reason = e.cannot; break }
        answers = ['premises_stop']
        e.levels.forEach((l, i) => add(i, 0, Math.max(amount(n.min), n.rate * margin * year * l.cover), (s) => { s.company.insurance.interruption_cover = Math.max(s.company.insurance.interruption_cover, l.cover); s.company.insurance.interruption_wait_days = n.wait_days }))
        break
      }
      case 'cyber_cover':
        answers = ['cyberattack']
        e.levels.forEach((l, i) => add(i, 0, amount(n.computer) * people + (l.rate ? Math.max(amount(n.min), l.rate * year) : 0), (s) => {
          for (const b of halves(s.rows)) if (b.type === 'cyberattack') { b.size = { median: b.size.median * n.cost_x, bad: b.size.bad * n.cost_x, max: b.size.max * n.cost_x }; b.duration = { median: b.duration.median * n.days_x, bad: b.duration.bad * n.days_x } }
          const t = s.company.insurance; t.cyber_cover = Math.max(t.cyber_cover, l.cover); t.cyber_interruption_cover = Math.max(t.cyber_interruption_cover ?? 0, l.income)
        }))
        break
      case 'price_contracts': {
        if (rate < 0.05) { reason = 'It buys too little for a fixed price to matter.'; break }
        answers = ['input_price', 'currency_move']
        e.levels.forEach((l, i) => add(i, 0, n.premium * l.fixed * buys, (s) => { for (const b of halves(s.rows)) if (b.type === 'input_price' || b.type === 'currency') b.size = { median: b.size.median * (1 - l.fixed), bad: b.size.bad * (1 - l.fixed), max: b.size.max * (1 - l.fixed) } }))
        break
      }
      case 'variable_costs': {
        const base = c.payroll_month + c.other_fixed_month
        if (base * 12 < 0.05 * year) { reason = 'Almost all its costs already follow its sales.'; break }
        e.levels.forEach((l, i) => add(i, 0, 0, (s) => {
          s.company.payroll_month *= 1 - l.moved; s.company.other_fixed_month *= 1 - l.moved
          s.company.other_variable_rate += l.moved * base * 12 * (1 + n.premium) / year
        }, { first: n.premium * l.moved * base * 12, next: n.premium * l.moved * base * 12, charge: false, what: `${money(l.moved * base)} a month of staff and other fixed costs becomes a cost that follows sales, 25% dearer` }))
        break
      }
      case 'cross_training':
        answers = ['key_person']
        e.levels.forEach((l, i) => add(i, l.once * pay + l.course * amount(n.course), l.yearly * pay, (s) => { for (const b of halves(s.rows)) if (b.type === 'key_person') { b.share *= 1 - l.less; b.bad_share *= 1 - l.less } }))
        break
      case 'spare_equipment':
        if (!x.equipment_price) { reason = e.cannot; break }
        answers = ['premises_stop']
        e.levels.forEach((l, i) => add(i, l.once * x.equipment_price!, l.yearly * x.equipment_price!, (s) => { for (const b of s.rows) if (!b.also && b.type === 'premises_stop') b.r *= 1 - n.part * l.less }))
        break
      case 'second_channel': {
        const main = [...(x.channels ?? [])].sort((a, b) => b.share - a.share)[0]
        if (!main || main.share < 0.1) { reason = e.cannot; break }
        answers = ['platform_closed']
        e.levels.forEach((l, i) => add(i, 0, Math.max(amount(n.min), n.commission * l.moved * main.share * year), (s) => {
          for (const b of halves(s.rows)) if (b.type === 'channel_closed' && b.target === main.id) { b.share *= 1 - l.moved; b.bad_share *= 1 - l.moved }
          const a = s.company.customers.find((k) => k.id === main.paid_by)
          if (a) { const extra = a.share * l.moved; a.share -= extra; toMany(s.company, extra, a.pays_in_days, a.id) }
        }, { what: l.what.replace("the platform's", `${inside(main.name)}'s`).replace("s's", "s'") }))
        break
      }
      case 'liability_insurance':
        answers = ['lawsuit']
        e.levels.forEach((l, i) => add(i, 0, amount(l.price) || 0.002 * year, (s) => { for (const b of s.rows) if (!b.also && b.type === 'lawsuit') b.r *= 1 - l.answers }))
        break
      default: throw new Error('Protection without arithmetic: ' + e.id)
    }
    if (unpriced) cannot.push({ id: e.id, reason: `We have no exchange rate for ${c.currency}, so its price cannot be worked out.` })
    else if (!levels.length) cannot.push({ id: e.id, reason: reason ?? e.cannot ?? 'It does not apply.' })
    else if (x.in_place?.includes(e.id)) cannot.push({ id: e.id, reason: 'You already have it: it is counted in the company as it is.' })
    else if (e.ready_in > within) cannot.push({ id: e.id, reason: `It takes about ${e.ready_in} days to be in place.` })
    else out.push({ entry: e, levels, answers: answers && new Set(answers) })
  }
  return { offers: out, cannot }
}

/** Sales that go to many small customers: they pay like the small ones there are, or, when there are none, like the one they come from, 30 days at most. */
function toMany(c: Company, extra: number, days: number, not?: string): void {
  const many = c.customers.find((a) => a.crowd && a.id !== not)
  if (many) many.share += extra
  else c.customers.push({ id: 'new_customers', name: 'New customers', share: extra, pays_in_days: Math.min(days, 30), crowd: true })
}
export { sizeClass, type Row }
