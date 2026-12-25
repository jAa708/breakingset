// data/protections.json made to measure for one company: what each level changes, what it costs in the first year and in the next ones.
// Every price is worked out from the company's own figures; the numbers of each level are in the JSON file.

import type { Accounts, Company, Context, KeptApart, ProtectionInfo } from './types.ts'
import type { State } from './model.ts'
import { convert, keyPay, sizeClass, type Row } from './library.ts'
import FILE from '../../data/protections.json' with { type: 'json' }
import { inside, moneyIn, percent, price, round3 } from './format.ts'
import { usualTerms } from './complete.ts'

interface Entry {
  id: string; name: string; plain: string; monday: string; talk_to: string; needs: string; cannot: string | null; ready_in: number; waits: string | null; beyond: string | null; answers: string[] | string; limits: string[]; numbers: Record<string, any>
  levels: ({ name: string; what: string } & Record<string, any>)[]; confidence: 'high' | 'medium' | 'low'; proxy: string | null; assumptions: string[]; sources: ProtectionInfo['sources']
}
export const PROTECTIONS = FILE.protections as unknown as Entry[]

/** What a level costs and gives a company, with the other measures of the plan already in place. */
export interface Quote { price: number; price_next: number; day0: number; amount: number | null; name: string; what: string }
export interface Level {
  name: string; what: string; price: number; price_next: number; ready_in: number      // of the level on its own
  monday: string; talk_to: string; limit: string       // of this level: a discount and invoice finance are asked of different people
  kept: KeptApart | null                               // own savings: not a price, but money that cannot be used
  money: number                                        // what it takes in the first year: price + what is kept apart. Plans are compared by this
  amount: number | null                                // money it puts within reach: the reserve, or the credit line in all
  bank: boolean                                        // it is a promise of the bank
  invoices: boolean                                    // its fee, or what it gives, depends on what customers owe
  quote(c: Company): Quote                             // on what the other measures leave
  apply(s: State): Quote                               // on a private copy: changes the company and charges its price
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

/** E3. The country from which each price comes (data/protections.json, sources). A price is an example until somebody asks for theirs. */
export const PRICE_FROM: Record<string, string[]> = {
  credit_line: ['US'], customer_cap: ['US'], second_supplier: ['DE', 'US'], supplier_terms: ['NL', 'US'], faster_collection: ['GB', 'US'], credit_insurance: ['GB'], business_interruption: ['GB', 'US'], cyber_cover: ['US'], price_contracts: ['US'],
  variable_costs: ['GB', 'US'], cross_training: ['US'], spare_equipment: ['US'], second_channel: ['US'], liability_insurance: ['US'],
}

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
    type Fee = { once: number; yearly: number; amount?: number; name?: string; what?: string }
    /** `fee`: when the price depends on what customers owe, it is worked out on the company that the other measures leave. */
    const add = (i: number, once: number, yearly: number, change: (s: State, q: Quote) => void, o: { next?: number; first?: number; what?: string; charge?: boolean; amount?: number; name?: string; kept?: KeptApart; fee?: (c: Company) => Fee } = {}) => {
      const l = e.levels[i], charge = o.charge ?? true
      const quote = (now: Company): Quote => {
        const f: Fee = o.fee ? o.fee(now) : { once, yearly }
        if (![f.once, f.yearly, o.first ?? 0, o.next ?? 0].every((v) => Number.isFinite(v) && v >= 0)) throw new Error(`The price of ${e.id} is not a number`)
        const first = price(o.first ?? f.once + f.yearly)
        // What is charged is what is shown: the rounded price. When the cost already runs through the books (interest, dearer staff) nothing is added.
        return { price: first, price_next: price(o.next ?? f.yearly), day0: charge ? Math.min(first, price(f.once)) : 0, amount: f.amount ?? o.amount ?? null, name: f.name ?? o.name ?? l.name, what: f.what ?? o.what ?? l.what }
      }
      const q = quote(c)
      levels.push({
        monday: l.monday ?? e.monday, talk_to: l.talk_to ?? e.talk_to, limit: l.limit ?? e.limits[0] ?? '', name: q.name, what: q.what, price: q.price, price_next: q.price_next, ready_in: e.ready_in, amount: q.amount, kept: o.kept ?? null, money: q.price + (o.kept?.first_year ?? 0), bank: e.id === 'credit_line', invoices: !!o.fee, quote,
        apply(s) { const now = quote(s.company); change(s, now); if (charge) { s.one_off += now.day0; s.yearly += now.price - now.day0 } return now },
      })
    }
    switch (e.id) {
      case 'cash_reserve': {
        // Payday by payday: the owners take less until the target is there, to the cent. The books, the price and the words follow this one list.
        // Only of what is left after what the owner needs to live: the percentage and the ceiling.
        const free = Math.max(0, c.owner_month - Math.max(0, x.owner_needs ?? 0))
        let before = 0
        e.levels.forEach((l, i) => {
          const month = Math.min(free, round3(l.part * free)), days = Math.min(l.days, Math.floor(month * n.months_most / a.bills_day))
          if (!(a.bills_day > 0) || !(month > 0) || !(days >= 3)) return
          const target = round3(days * a.bills_day), months = Math.ceil(target / month - 1e-9), keeps = Array.from({ length: Math.min(12, months) }, (_, k) => Math.min(month, target - k * month)), first_year = sum(keeps, (v) => v)
          if (first_year < 1.2 * before) return
          before = first_year
          const kept: KeptApart = { month, target, days_of_bills: days, months, first_year, text: `${money(month)} a month that the owners do not take, until there are ${money(target)}, ${days} days of bills: full in ${months} month${months === 1 ? '' : 's'}` }
          add(i, 0, 0, (s) => { s.company.owner_keeps = keeps }, { name: `${days} days of bills`, charge: false, amount: target, kept, what: kept.text })
        })
        if (!levels.length) reason = free < c.owner_month ? 'After what the owner needs to live, too little is left to keep apart.' : e.cannot
        break
      }
      case 'credit_line': {
        // A bank lends on what customers owe: when the plan already turns those invoices into money, there is less left to lend on.
        const most = (now: Company) => Math.min(n.of_invoices * sum(now.customers, (k) => k.share * Math.max(0, k.pays_in_days)) / sum(now.customers, (k) => k.share) * now.revenue_per_day, n.of_sales * now.revenue_per_day * 365)
        const top = most(c), free = top - c.line.limit, rate_ = c.line.limit > 0 || c.line.drawn > 0 ? c.line.rate_year : n.rate
        if (c.line.limit > 0 && c.line.drawn / c.line.limit > n.too_used) { reason = `It already uses ${percent(c.line.drawn / c.line.limit)} of the line it has: a bank would hardly give more now.`; break }
        if (a.profit <= 0) { reason = 'It loses money in a normal year: we assume that a bank says no.'; break }
        const more = (part: number, now: Company) => Math.max(0, round3(part * (most(now) - now.line.limit)))
        e.levels.forEach((l, i) => {
          if (round3(l.part * free) < 0.005 * year) return
          add(i, 0, 0, (s, q) => { s.company.line = { ...s.company.line, limit: Math.max(s.company.line.limit, q.amount!), rate_year: rate_ }; for (const b of s.rows) if (b.type === 'credit_cut' || b.type === 'rates_up') b.off = false },
            { fee: (now) => { const L = more(l.part, now), all = now.line.limit + L; return { once: 0, yearly: L > 0 ? Math.max(amount(n.fee_min), n.fee * L) : 0, amount: all, name: `${money(all)} in all`, what: L > 0 ? `${money(L)} of ${now.line.limit > 0 ? `more credit, ${money(all)} in all,` : 'credit'} agreed before you need it, if your bank says yes; what you use costs ${Number((rate_ * 100).toFixed(1))}% a year` : `No more credit than the ${money(all)} it has: the rest of the plan already turns the invoices into money` } } })
        })
        if (!levels.length) reason = c.line.limit >= top ? `Its line already reaches ${money(top)}, the most we assume a bank gives it.` : e.cannot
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
          for (const b of halves(s.rows)) if (b.type === 'supplier_fails' && b.target === main.id) b.duration = { median: Math.min(b.duration.median, Math.max(n.days_least, b.duration.median - n.days_saved)), bad: Math.min(b.duration.bad, Math.max(n.days_least, b.duration.bad - n.days_saved)) }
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
          if (cost > 0.5 * l.days * per_day) return    // a year of it would cost more than half of the money that it frees
          add(i, 0, cost, (s) => { s.company.cash += l.days * per_day; for (const k of s.company.suppliers) if (ids.has(k.id)) k.paid_in_days += l.days }, { what: `${l.what}${cost > 0 ? '' : ', still inside the usual term'}: ${money(l.days * per_day)} stays with you once, not every year` })
        })
        if (!levels.length) reason = 'More days to pay would cost, in one year, more than half of the money that they free.'
        break
      }
      case 'faster_collection': {
        // Who qualifies, and for how much, on the company that the other measures leave.
        const slow = (now: Company) => now.customers.filter((k) => k.pays_in_days > 12 && k.share > 0), who = (now: Company, kind: string) => kind === 'discount' ? slow(now) : slow(now).filter((k) => !k.crowd)
        if (sum(slow(c), (k) => k.share) / total < 0.05) { reason = e.cannot; break }
        e.levels.forEach((l, i) => {
          if (!who(c, l.kind).length || (l.kind !== 'discount' && sum(who(c, l.kind), (k) => k.share) / total < 0.1)) return    // almost nothing sold on credit: there is little to finance
          const part = l.kind === 'discount' ? n.discount_part : n.advance, soon = l.kind === 'discount' ? n.discount_days : n.advance_days
          const fee = (now: Company) => {
            const list = who(now, l.kind), weight = sum(list, (k) => k.share), sales = weight / sum(now.customers, (k) => k.share) * now.revenue_per_day * 365, waits = weight > 0 ? sum(list, (k) => k.share * k.pays_in_days) / weight : 0
            return { once: 0, yearly: l.kind === 'discount' ? n.discount * n.discount_part * sales : sales * (n.fee + (l.kind === 'finance_no_recourse' ? n.no_recourse : 0) + n.advance * n.interest * waits / 365) }
          }
          add(i, 0, 0, (s) => {
            const list = who(s.company, l.kind), ids = new Set(list.map((k) => k.id)), t = sum(s.company.customers, (k) => k.share)
            for (const k of list) {
              const then = Math.round(part * soon + (1 - part) * k.pays_in_days)
              if (l.kind !== 'discount') s.finance.set(k.id, { advance: n.advance, days: k.pays_in_days, recourse: l.kind === 'finance' })
              s.company.cash += k.share / t * s.company.revenue_per_day * (k.pays_in_days - then); k.pays_in_days = then
            }
            for (const b of halves(s.rows)) if (b.type === 'customer_late' && ids.has(b.target!)) b.size = { median: b.size.median * (1 - part), bad: b.size.bad * (1 - part), max: b.size.max * (1 - part) }
          }, { fee })
        })
        if (!levels.length) reason = e.cannot
        break
      }
      case 'credit_insurance': {
        if (!credit.length) { reason = e.cannot; break }
        answers = ['customer_fails']
        const insured = (now: Company) => sum(now.customers, (k) => k.pays_in_days >= 7 ? k.share : 0) / sum(now.customers, (k) => k.share) * now.revenue_per_day * 365
        e.levels.forEach((l, i) => add(i, 0, 0, (s) => { s.company.insurance.credit_cover = Math.max(s.company.insurance.credit_cover, l.cover); s.company.insurance.credit_wait_days = n.wait_days }, { fee: (now) => ({ once: 0, yearly: Math.max(amount(n.min), (l.rate ?? n.rate) * insured(now)) }), what: `${percent(l.cover)} of what customers on credit owe, paid about ${n.wait_days} days after one stops paying` }))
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
    else if (x.in_place?.includes(e.id)) cannot.push({ id: e.id, reason: 'It is counted as something that this company already has. Check that you do.' })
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
