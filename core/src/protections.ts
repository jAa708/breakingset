// data/protections.json made to measure for one company: what each level changes, what it costs in the first year and in the next ones.
// Every price is worked out from the company's own figures; the numbers of each level are in the JSON file.

import type { Company, Context, ProtectionInfo } from './types.ts'
import type { State } from './model.ts'
import { convert, keyPay, sizeClass, type Row } from './library.ts'
import FILE from '../../data/protections.json' with { type: 'json' }
import { inside, moneyIn, percent, price } from './format.ts'

interface Entry {
  id: string; name: string; plain: string; monday: string; talk_to: string; needs: string; cannot: string | null; ready_in: number; waits: string | null; numbers: Record<string, any>
  levels: ({ name: string; what: string } & Record<string, any>)[]; confidence: 'high' | 'medium' | 'low'; proxy: string | null; assumptions: string[]; sources: ProtectionInfo['sources']
}
export const PROTECTIONS = FILE.protections as unknown as Entry[]

export interface Level {
  name: string; what: string; price: number; price_next: number; ready_in: number
  amount: number | null                                // money it puts within reach: the reserve, or the credit line in all
  bank: boolean                                        // it is a promise of the bank
  apply(s: State): void                                // on a private copy
}
export interface Offer { entry: Entry; levels: Level[]; answers: Set<string> | null }   // answers: blows it changes; null = it brings or saves cash in any year

const sum = <T>(xs: readonly T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)

export function copy(s: State): State {
  return {
    ...s, company: { ...s.company, customers: s.company.customers.map((a) => ({ ...a })), suppliers: s.company.suppliers.map((a) => ({ ...a })), loans: s.company.loans.slice(), line: { ...s.company.line }, insurance: { ...s.company.insurance } },
    rows: s.rows.map((b) => ({ ...b, size: { ...b.size }, duration: { ...b.duration } })), extras: { ...s.extras, credit: new Map(s.extras.credit), finance: new Map(s.extras.finance) },
  }
}

/** `surplus`: what a normal year leaves (the average year, cash minus debt). It decides what a lender would give. */
export function offers(c: Company, x: Context, surplus: number, within = Infinity): { offers: Offer[]; cannot: { id: string; reason: string }[] } {
  const out: Offer[] = [], cannot: { id: string; reason: string }[] = [], money = moneyIn(c.currency)
  const year = c.revenue_per_day * 365, total = sum(c.customers, (a) => a.share), rate = sum(c.suppliers, (a) => a.cost_rate), buys = year * rate
  const fixed = c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + sum(c.loans, (l) => l.payment_month)
  const outflow = c.revenue_per_day * (rate + c.other_variable_rate) + fixed / 30.4375
  const margin = Math.max(0, 1 - rate - c.other_variable_rate)
  const large = c.customers.filter((a) => !a.crowd && a.share / total >= 0.05).sort((a, b) => b.share - a.share), credit = large.filter((a) => a.pays_in_days >= 7)
  // An amount printed in dollars or pounds. Without a known currency it is left out of the price and said in the notes.
  const amount = (m: { amount: number; currency: string }) => convert(m, c.currency) ?? 0
  const people = Math.max(1, x.people ?? 8), pay = keyPay(c, x)

  for (const e of PROTECTIONS) {
    const n = e.numbers, levels: Level[] = []
    let answers: string[] | null = null, reason: string | null = null
    const add = (i: number, once: number, yearly: number, apply: (s: State) => void, o: { next?: number; first?: number; what?: string; charge?: boolean; amount?: number; name?: string } = {}) => {
      const l = e.levels[i], first = price(o.first ?? once + yearly), next = price(o.next ?? yearly)
      // What is charged is what is shown: the rounded price. When the cost already runs through the books (interest, dearer staff) nothing is added.
      const charge = o.charge ?? true, day0 = charge ? Math.min(first, price(once)) : 0
      levels.push({ name: o.name ?? l.name, what: o.what ?? l.what, price: first, price_next: next, ready_in: e.ready_in, amount: o.amount ?? null, bank: e.id === 'credit_line', apply(s) { apply(s); if (charge) { s.one_off += day0; s.yearly += first - day0 } } })
    }
    switch (e.id) {
      case 'cash_reserve': {
        const r = n.loan_rate / 12, k = n.months, pays = (X: number) => X * r / (1 - (1 + r) ** -k), most = Math.max(0, surplus) / 12 / n.covers / pays(1) / outflow
        let before = 0
        e.levels.forEach((l, i) => {
          const days = Math.min(l.days, Math.floor(most)), X = days * outflow, p = pays(X)
          if (days < n.least_days || days <= before * 1.15) return
          before = days
          const interest = (from: number) => { let b = X, s = 0; for (let m = 0; m < from + 12; m++) { if (m >= from) s += b * r; b -= p - b * r } return s }
          add(i, 0, 0, (s) => { s.company.cash += X; s.company.loans.push({ id: 'reserve', balance: X, payment_month: p, months_left: k }) },
            { name: `${days} days of bills`, first: interest(0) - X * n.deposit_rate, next: Math.max(0, interest(12) - X * n.deposit_rate), charge: false, amount: X, what: `${money(X)} kept apart, ${days} days of bills, borrowed over three years (${money(p)} a month)` })
        })
        if (!levels.length) reason = e.cannot
        break
      }
      case 'credit_line': {
        e.levels.forEach((l, i) => {
          const L = l.share * year - c.line.limit, fee = Math.min(amount(n.fee_max) || Infinity, Math.max(amount(n.fee_min), n.fee * L))
          if (L < 0.01 * year || surplus <= 0) return
          add(i, 0, fee, (s) => { s.company.line = { ...s.company.line, limit: s.company.line.limit + L, rate_year: Math.max(s.company.line.limit > 0 ? s.company.line.rate_year : 0, n.rate) }; for (const b of s.rows) if (b.type === 'credit_cut' || b.type === 'rates_up') b.off = false },
            { amount: c.line.limit + L, what: `${money(L)} of ${c.line.limit > 0 ? 'more ' : ''}credit agreed before you need it; what you use costs 9% a year` })
        })
        if (!levels.length) reason = e.cannot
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
            for (const a of s.company.customers) if (!a.crowd && a.share / t > l.ceiling) { extra += a.share - l.ceiling * t; a.share = l.ceiling * t }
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
          for (const b of s.rows) if (b.type === 'supplier_fails' && b.target === main.id) b.duration = { median: Math.max(n.days_least, b.duration.median - n.days_saved), bad: Math.max(n.days_least, b.duration.bad - n.days_saved) }
        }, { what: `${l.what.replace('the purchases', `what you buy from ${inside(main.name)}`)}, approved and delivering` }))
        break
      }
      case 'supplier_terms': {
        if (rate < 0.05) { reason = 'It buys too little for the terms to matter.'; break }
        e.levels.forEach((l, i) => add(i, 0, l.price * buys, (s) => { s.company.cash += l.days * rate * c.revenue_per_day; for (const a of s.company.suppliers) a.paid_in_days += l.days }, { what: `${l.what}: ${money(l.days * rate * c.revenue_per_day)} stays with you once, not every year` }))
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
              if (l.kind !== 'discount') s.extras.finance.set(a.id, { advance: n.advance, days: a.pays_in_days, recourse: l.kind === 'finance' })
              s.company.cash += a.share / t * c.revenue_per_day * (a.pays_in_days - then); a.pays_in_days = then
            }
            for (const b of s.rows) if (b.type === 'customer_late' && ids.has(b.target!)) b.size = { median: b.size.median * (1 - part), bad: b.size.bad * (1 - part), max: b.size.max * (1 - part) }
          })
        })
        break
      }
      case 'credit_insurance': {
        if (!credit.length) { reason = e.cannot; break }
        answers = ['customer_fails']
        e.levels.forEach((l, i) => {
          const who = l.who === 'largest' ? credit.slice(0, 1) : credit, sales = sum(who, (a) => a.share) / total * year
          add(i, 0, Math.max(amount(n.min), (l.rate ?? n.rate) * sales), (s) => { for (const a of who) s.extras.credit.set(a.id, l.cover) }, { what: l.who === 'largest' ? `80% of what ${inside(who[0].name)} owes, paid about 150 days after it stops paying` : `${l.what}, paid about 150 days after they stop paying` })
        })
        break
      }
      case 'business_interruption': {
        const row = (x.premises_share ?? 1) >= 0.1
        if (!row || margin <= 0) { reason = e.cannot; break }
        answers = ['premises_stop']
        e.levels.forEach((l, i) => add(i, 0, Math.max(amount(n.min), n.rate * margin * year * l.cover), (s) => { s.extras.closed = Math.max(s.extras.closed, l.cover); s.extras.closed_wait = n.wait_days }))
        break
      }
      case 'cyber_cover':
        answers = ['cyberattack']
        e.levels.forEach((l, i) => add(i, 0, amount(n.computer) * people + (l.rate ? Math.max(amount(n.min), l.rate * year) : 0), (s) => {
          for (const b of s.rows) if (b.type === 'cyberattack') { b.size = { median: b.size.median * n.cost_x, bad: b.size.bad * n.cost_x, max: b.size.max * n.cost_x }; b.duration = { median: b.duration.median * n.days_x, bad: b.duration.bad * n.days_x } }
          s.extras.cyber_cost = Math.max(s.extras.cyber_cost, l.cover); s.extras.cyber_income = Math.max(s.extras.cyber_income, l.income)
        }))
        break
      case 'price_contracts': {
        if (rate < 0.05) { reason = 'It buys too little for a fixed price to matter.'; break }
        answers = ['input_price', 'currency_move']
        e.levels.forEach((l, i) => add(i, 0, n.premium * l.fixed * buys, (s) => { for (const b of s.rows) if (b.type === 'input_price' || b.type === 'currency') b.size = { median: b.size.median * (1 - l.fixed), bad: b.size.bad * (1 - l.fixed), max: b.size.max * (1 - l.fixed) } }))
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
        e.levels.forEach((l, i) => add(i, l.once * pay + l.course * amount(n.course), l.yearly * pay, (s) => { for (const b of s.rows) if (b.type === 'key_person') { b.share *= 1 - l.less; b.bad_share *= 1 - l.less } }))
        break
      case 'spare_equipment':
        if (!x.equipment_price) { reason = e.cannot; break }
        answers = ['premises_stop']
        e.levels.forEach((l, i) => add(i, l.once * x.equipment_price!, l.yearly * x.equipment_price!, (s) => { for (const b of s.rows) if (b.type === 'premises_stop') b.r *= 1 - n.part * l.less }))
        break
      case 'second_channel': {
        const main = [...(x.channels ?? [])].sort((a, b) => b.share - a.share)[0]
        if (!main || main.share < 0.1) { reason = e.cannot; break }
        answers = ['platform_closed']
        e.levels.forEach((l, i) => add(i, 0, Math.max(amount(n.min), n.commission * l.moved * main.share * year), (s) => {
          for (const b of s.rows) if (b.type === 'channel_closed' && b.target === main.id) { b.share *= 1 - l.moved; b.bad_share *= 1 - l.moved }
          const a = s.company.customers.find((k) => k.id === main.paid_by)
          if (a) { const extra = a.share * l.moved; a.share -= extra; toMany(s.company, extra, a.pays_in_days, a.id) }
        }, { what: l.what.replace("the platform's", `${inside(main.name)}'s`).replace("s's", "s'") }))
        break
      }
      case 'liability_insurance':
        answers = ['lawsuit']
        e.levels.forEach((l, i) => add(i, 0, amount(l.price) || 0.002 * year, (s) => { for (const b of s.rows) if (b.type === 'lawsuit') b.r *= 1 - l.answers }))
        break
      default: throw new Error('Protection without arithmetic: ' + e.id)
    }
    if (!levels.length) cannot.push({ id: e.id, reason: reason ?? e.cannot ?? 'It does not apply.' })
    else if (x.in_place?.includes(e.id)) cannot.push({ id: e.id, reason: 'You already have it: it is counted in the company as it is.' })
    else if (e.ready_in > within) cannot.push({ id: e.id, reason: `It takes about ${e.ready_in} days to be in place.` })
    else out.push({ entry: e, levels, answers: answers && new Set(answers) })
  }
  return { offers: out, cannot }
}

/** Sales that go to many small customers: the ones there are, or new ones that pay like the one they come from. */
function toMany(c: Company, extra: number, days: number, not?: string): void {
  const many = c.customers.find((a) => a.crowd && a.id !== not)
  if (many) { many.pays_in_days = Math.round((many.share * many.pays_in_days + extra * Math.min(days, 30)) / (many.share + extra)); many.share += extra }
  else c.customers.push({ id: 'new_customers', name: 'New customers', share: extra, pays_in_days: Math.min(days, 30), crowd: true })
}
export { sizeClass, type Row }
