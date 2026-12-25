// What a real company has and nobody typed: taxes, machines, stock, wages that go with a customer, costs that grow. Each number that is filled in
// leaves with its source and says when it is an assumption. What the person gave is never touched.

import type { Accounts, Company, Context, Filled, Source } from './types.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }
import MONEY from '../../data/protections.json' with { type: 'json' }
import { inside, moneyIn, verb } from './format.ts'

interface Typical { typical: number; source?: string; how: string; assumption?: boolean }
const DATA = SECTORS as unknown as { sources: Record<string, { publisher: string; title: string; url: string; year: number; geography: string }>; sectors: Record<string, Record<string, Typical>>; outside: Record<string, Typical & { by_country?: Record<string, number>; days?: number }> }
export const OUTSIDE = DATA.outside
/** Currencies of one country only: they say where the company is when nobody does. */
const COUNTRY: Record<string, string> = { USD: 'US', GBP: 'GB', CHF: 'CH', JPY: 'JP', CAD: 'CA', AUD: 'AU', NZD: 'NZ', SEK: 'SE', NOK: 'NO', DKK: 'DK', PLN: 'PL', CZK: 'CZ', HUF: 'HU', RON: 'RO', INR: 'IN', MXN: 'MX', COP: 'CO', BRL: 'BR', CLP: 'CL', PEN: 'PE', ARS: 'AR', KRW: 'KR', TWD: 'TW', SGD: 'SG', HKD: 'HK', ILS: 'IL', TRY: 'TR', ZAR: 'ZA', KES: 'KE', NGN: 'NG', EGP: 'EG', MAD: 'MA', IDR: 'ID', MYR: 'MY', PHP: 'PH', THB: 'TH', VND: 'VN', CNY: 'CN', PKR: 'PK', BDT: 'BD', AED: 'AE', SAR: 'SA', UAH: 'UA', RSD: 'RS', UYU: 'UY', CRC: 'CR', GTQ: 'GT', DOP: 'DO', BOB: 'BO', PYG: 'PY', ISK: 'IS' }
export const countryOf = (c: Company, x: Context): string | undefined => x.country?.toUpperCase() ?? COUNTRY[c.currency]
const source = (id?: string, says = ''): Source | null => { const s = id ? DATA.sources[id] : undefined; return s ? { publisher: s.publisher, url: s.url, year: s.year, geography: s.geography, says: says || s.title } : null }
/** 20 December, counted from 1 January. */
export const EXTRA_PAY_DAY = 353
const sum = <T>(xs: readonly T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)

/** Interest inside the payments of a loan: what is paid in twelve months above the part of the balance that goes down. */
const loanYear = (l: Company['loans'][number]) => { const n = Math.min(12, l.months_left), paid = l.payment_month * n, principal = l.months_left ? Math.min(paid, l.balance * n / l.months_left) : 0; return { paid, principal, interest: paid - principal } }

/** The normal year as its accounts would show it: today's sales, no blow. What the machines wear out in a year is taken as what is bought. */
export function accountsOf(c: Company, x: Context): Accounts {
  const sales = c.revenue_per_day * 365, purchases = sales * sum(c.suppliers, (s) => s.cost_rate), wages = c.payroll_month * 12 + Math.max(0, x.extra_pay ?? 0), other_costs = sales * c.other_variable_rate + (c.rent_month + c.other_fixed_month) * 12, owner = c.owner_month * 12
  const loans = c.loans.map(loanYear), interest = sum(loans, (l) => l.interest) + c.line.drawn * c.line.rate_year, equipment = x.equipment_year ?? 0, tax = (c.tax_month ?? 0) * 12
  const profit = sales - purchases - wages - other_costs - owner - interest - equipment, loan_payments = sum(loans, (l) => l.paid), left = profit - tax - sum(loans, (l) => l.principal)
  const bills_day = (purchases + wages + other_costs + owner + tax + equipment + loan_payments + c.line.drawn * c.line.rate_year) / 365, money = moneyIn(c.currency)
  // E12. An account that an owner can add up: each month as it is printed, the year twelve times the month, and what is left is the sum of the lines.
  const line = (label: string, month: number) => { const k = month === 0 ? 1 : 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(month))) - 3), m = Math.round(month / k) * k; return { label, month: m, year: 12 * m } }
  const lines = [
    line('Sales', sales / 12), line('Purchases', -purchases / 12), line('Other costs of each sale', -sales * c.other_variable_rate / 12), line('Wages, rent and bills', -(wages + (c.rent_month + c.other_fixed_month) * 12) / 12), line('The owner', -owner / 12),
    line('Loans, machines and tax', -(interest + sum(loans, (l) => l.principal) + equipment + tax) / 12),
  ]
  lines.push({ label: 'What is left', month: sum(lines, (l) => l.month), year: sum(lines, (l) => l.year) })
  return {
    lines, sales, purchases, wages, other_costs, owner, interest, profit, tax, equipment, loan_payments, left, bills_day, cash_days: bills_day > 0 ? c.cash / bills_day : null,
    text: profit >= 0 ? `This says that you sell ${money(sales)} a year and earn ${money(profit)} before tax. Does it match your last accounts?` : `This says that you sell ${money(sales)} a year and lose ${money(-profit)} before tax. Does it match your last accounts?`,
  }
}

/** Parts of the sales that add up to one: the engine divides by the sum, and what is shown is what it uses. */
function whole(company: Company): Company {
  const total = sum(company.customers, (a) => a.share)
  return !(total > 0) || Math.abs(total - 1) <= 1e-9 ? company : { ...company, customers: company.customers.map((a) => ({ ...a, share: a.share / total })) }
}
export function complete(given: Company, context: Context): { company: Company; context: Context; filled: Filled[] } {
  const company = whole(given)
  const filled: Filled[] = [], s = DATA.sectors[company.sector], x: Context = { ...context }
  const add = (field: string, name: string, value: number, unit: Filled['unit'], t: Typical, why = t.how) => { filled.push({ field, name, value, unit, why, source: source(t.source, t.how), assumption: !t.source || t.assumption === true }); return value }
  const c: Company = {
    ...company,
    grow_costs: company.grow_costs ?? add('grow_costs', 'Costs that follow a rise in sales', OUTSIDE.grow_costs.typical, 'share', OUTSIDE.grow_costs),
    can_cut: { ...company.can_cut, notice_days: company.can_cut.notice_days ?? OUTSIDE.notice_days.typical },
    suppliers: company.suppliers.map((a, i) => a.stock_days !== undefined ? a : {
      ...a, stock_days: a.buffer_days > 0 ? add(`suppliers.${i}.stock_days`, `Days that what you buy from ${inside(a.name)} waits before it is sold`, Math.min(365, a.buffer_days), 'days', { typical: 0, how: 'the stock you said you have of it' }) : 0,
    }),
    customers: company.customers.map((a, i) => a.payroll_share !== undefined ? a : (a.crowd || add(`customers.${i}.payroll_share`, `Wages that stop when ${inside(a.name)} ${verb(a.name, 'leaves')}`, 0, 'share', { typical: 0, how: 'nobody said it: counted as none, which makes losing that customer look harder than it may be', assumption: true }), { ...a, payroll_share: 0 })),
  }
  const year = c.revenue_per_day * 365
  if (x.equipment_year === undefined) x.equipment_year = s?.equipment ? Math.round(add('context.equipment_year', 'Machines, vehicles and works bought in a year', Math.round(s.equipment.typical * year), 'money', s.equipment)) : 0
  if (x.taxes_owed === undefined) { x.taxes_owed = 0; filled.push({ field: 'context.taxes_owed', name: 'Taxes collected and still owed today', value: 0, unit: 'money', why: 'If your cash includes sales tax or wage tax that you still owe, put it here: it is paid on day 20.', source: null, assumption: true }) }
  if (company.tax_month === undefined) {
    const land = countryOf(c, x), known = x.tax_rate === undefined ? (land ? OUTSIDE.tax_rate.by_country?.[land] : undefined) : undefined, rate = x.tax_rate ?? known ?? OUTSIDE.tax_rate.typical, profit = Math.max(0, accountsOf({ ...c, tax_month: 0 }, x).profit), tax = Math.round(rate * profit / 12)
    const pct = `${Number((rate * 100).toFixed(1))}%`
    c.tax_month = add('tax_month', 'Tax on profits', tax, 'money a month', { ...OUTSIDE.tax_rate, assumption: false }, x.tax_rate !== undefined ? `${pct} of the profit of a normal year, the rate you gave` : known !== undefined ? `${pct} of the profit of a normal year, the top rate of the country. Small companies often pay less` : `${pct} of the profit of a normal year, the average of the OECD: the country is not known`)
  }
  if (x.taxes_owed > 0) c.scheduled = [...(company.scheduled ?? []), { day: 20, amount: x.taxes_owed }]
  // The extra pay of December is due before 20 December in the countries that have it: every year, also in the second and third of the long look.
  if (x.extra_pay! > 0) { const day = ((EXTRA_PAY_DAY - c.start_day) % 365 + 365) % 365; c.scheduled = [...(c.scheduled ?? []), ...[0, 365, 730].map((later) => ({ day: day + later, amount: x.extra_pay! }))] }
  return { company: c, context: x, filled }
}
export const usualTerms = (sector: string): number => Math.max(OUTSIDE.usual_terms.days ?? 30, DATA.sectors[sector]?.suppliers_paid_days?.typical ?? 0)
export { MONEY }
