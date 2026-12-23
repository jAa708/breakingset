// What a company can be, in one place: the form, the figures of the page, the files and the links ask here before a company is accepted.
// They are the limits of engine/src/types.ts (validateCompany, validateContext) and of the first check of core/src/run.ts, told in words. A test gives the same
// companies to both and stops if they disagree.

/** Money of one figure, days before or after the invoice that a customer can pay, and days of anything else. */
export const LIMIT = { money: 1e13, sales: 1e12, before: 180, days: 3650 }

const sum = (items, key) => items.reduce((a, x) => a + (x[key] ?? 0), 0)
const between = (v, low, high) => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high
const whole = (v, low, high) => between(v, low, high) && Number.isInteger(v)
const given = v => v !== undefined && v !== null
const twins = items => { const ids = items.map(x => x.id); return ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size < ids.length }

/** null when the engine can run it; else what is wrong, in one sentence. */
export function companyProblem(c, x = {}) {
  const money = v => between(v, 0, LIMIT.money), part = v => between(v, 0, 1), days = v => whole(v, 0, LIMIT.days)
  if (!/^[A-Z]{3}$/.test(c.currency ?? '')) return 'It does not say in which currency it is.'
  if (!between(c.revenue_per_day, 1e-9, LIMIT.sales)) return 'Its sales are not a figure that can be simulated.'
  if (!whole(c.start_day, 0, 364)) return 'The day it starts is not a day of the year.'
  if (![c.cash, c.payroll_month, c.rent_month, c.other_fixed_month, c.owner_month, c.line?.limit, c.line?.drawn].every(money) || (given(c.tax_month) && !money(c.tax_month))) return 'One of its amounts is under zero or too large.'
  if (!between(c.other_variable_rate, 0, 1e6) || !between(c.line.rate_year, 0, 10) || (given(c.grow_costs) && !part(c.grow_costs))) return 'One of its rates is not a figure that can be simulated.'
  if ((c.scheduled ?? []).some(s => !days(s.day) || !money(s.amount))) return 'One of its payments with a date is under zero or has no day.'
  if ((c.owner_keeps ?? []).length > 12 || (c.owner_keeps ?? []).some(v => !between(v, 0, c.owner_month))) return 'What the owners keep apart is more than what they take.'
  if (!Array.isArray(c.season) || c.season.length !== 12 || !c.season.every(v => between(v, 0, 1e6)) || !(c.season.reduce((a, v) => a + v, 0) > 0)) return 'Its twelve months do not add up to a year with sales.'
  if (!c.customers?.length || !(sum(c.customers, 'share') > 1e-9)) return 'Nobody buys from it.'
  for (const [name, items] of [['customers', c.customers], ['suppliers', c.suppliers], ['loans', c.loans], ['places where it sells', x.channels ?? []]]) if (twins(items)) return `Two of its ${name} are written as if they were the same one.`
  if (c.customers.some(k => !part(k.share))) return 'A customer buys less than nothing or more than everything.'
  if (c.customers.some(k => !whole(k.pays_in_days, -LIMIT.before, LIMIT.days))) return `A customer pays more than ${LIMIT.before} days before, or never.`
  if (c.customers.some(k => given(k.payroll_share) && !part(k.payroll_share)) || sum(c.customers, 'payroll_share') > 1 + 1e-9) return 'The wages that stop with its customers are more than all the wages.'
  if (c.suppliers.some(s => !between(s.cost_rate, 0, 1e6) || !part(s.stops_share) || !days(s.paid_in_days) || !days(s.buffer_days) || !days(s.replace_days) || (given(s.stock_days) && !whole(s.stock_days, 0, 365)))) return 'One of its suppliers has a figure that cannot be.'
  if (c.loans.some(l => !money(l.balance) || !money(l.payment_month) || !whole(l.months_left, 0, 1200))) return 'One of its loans has a figure that cannot be.'
  const cut = c.can_cut, cover = c.insurance
  if (!part(cut?.payroll) || !part(cut?.other) || !days(cut?.lag_days) || (given(cut?.notice_days) && !days(cut.notice_days))) return 'What it could cut is not between nothing and everything.'
  if (!part(cover?.credit_cover) || !part(cover?.cyber_cover) || !part(cover?.interruption_cover) || !days(cover?.interruption_wait_days) || (given(cover?.credit_wait_days) && !days(cover.credit_wait_days)) || (given(cover?.cyber_interruption_cover) && !part(cover.cyber_interruption_cover))) return 'What its insurance pays is not between nothing and everything.'
  if (['systems_share', 'key_person_share', 'premises_share'].some(k => given(x[k]) && !part(x[k])) || (x.channels ?? []).some(k => !part(k.share))) return 'What it depends on is not between nothing and everything.'
  return null
}

/** The kinds of blow that are a part of something: nothing can fall, or be cut, by more than all of it. */
export const PARTS = ['demand_fall', 'credit_cut']
export const TYPES = ['customer_lost', 'customer_late', 'demand_fall', 'supplier_fails', 'input_price', 'cyberattack', 'key_person', 'credit_cut', 'rates_up', 'premises_stop', 'lawsuit', 'channel_closed', 'staff_cost', 'currency']
/** A blow that came from outside, or null when it can be run on this company. */
export function blowProblem(b, c, x = {}) {
  const known = new Set([...c.customers, ...c.suppliers, ...(x.channels ?? [])].map(k => k.id))
  for (const e of [b, ...(b.also ? [b.also] : [])]) {
    if (!TYPES.includes(e.type)) return 'It has a blow of a kind that this page does not know.'
    if (e.target !== null && !known.has(e.target)) return 'It has a blow on somebody who is not in the company.'
    if (PARTS.includes(e.type) && e.size.max > 1) return 'It has a fall larger than everything there is.'
  }
  return null
}

/** Shares as the engine uses them: parts of what all the customers buy, whatever they add up to. */
export const shareOf = (company, customer) => customer.share / (sum(company.customers, 'share') || 1)
