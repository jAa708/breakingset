// The facts the adviser may use (AI_SPEC section 4). Every value is text made here from the result: the AI writes {{S1}}, code puts the figure.

import type { Fact, Plan, StressResult } from './types.ts'
import { inside, list, moneyIn, percent } from './format.ts'
import { PROTECTIONS } from './protections.ts'

/** `plan`: position in result.plans.plans of the plan the person is looking at. Default: the mark, else the last of the frontier. */
export function facts(r: StressResult, plan?: number): Fact[] {
  const out: Fact[] = [], add = (id: string, text: string, value: string | number | null | undefined) => { if (value !== null && value !== undefined && value !== '') out.push({ id, text, value: String(value) }) }
  const c = r.company, cash = moneyIn(c.currency), total = c.customers.reduce((s, a) => s + a.share, 0)
  const y = r.years, b = r.blows, P = r.plans
  const i = plan ?? (P ? (P.no_pair && P.no_pair > 0 ? P.no_pair : P.slider[P.slider.length - 1]) : 0), chosen: Plan | undefined = P && i > 0 ? P.plans[i] : undefined
  if (y) { add('S1', 'simulated years the company gets through as it is today', `${y.of_100} of 100`); add('S2', 'day of the year on which it usually runs out of money in the years that do not get through', y.median_day) }
  const main = b?.main !== null && b?.main !== undefined ? b.sets[b.main] : undefined, first = r.why?.first_cause
  // A7. The real first cause, weak sales included: not the first blow of the list
  if (first) add('S3', 'what is most often behind the years that run out', first.blow === null ? (r.why!.own ? 'a normal year is already short' : 'weak sales, with no blow') : lower(r.library[first.blow].name))
  else if (main) add('S3', 'smallest set of blows that brings it down', list(main.blows.map((k) => lower(r.library[k].name))))
  if (chosen) {
    add('S4', 'simulated years it would get through with the plan', `${chosen.of_100} of 100`); add('S5', 'price of the plan in the first year', cash(chosen.price)); if (chosen.kept_apart) { add('APART', 'money the owners keep apart every month as a reserve, besides the price', cash(chosen.kept_apart.month)); add('APART_MONTHS', 'months until the reserve is full', chosen.kept_apart.months) } if (chosen.back_with_debt) add('DEBT', 'what it ends owing on average in the years that come back thanks to the credit line', cash(chosen.owes_after))
    add('PLAN', 'what the plan holds', list(chosen.items.map((t) => t.what.charAt(0).toLowerCase() + t.what.slice(1)))); add('PRICE_NEXT', 'price of the plan in each following year', cash(chosen.price_next)); add('READY', 'days until the whole plan is in place', chosen.ready_in); add('S6', 'first thing to do on Monday for the plan', chosen.items[0]?.monday)
  }
  if (chosen && chosen.items.length) { add('SAVED', 'simulated years, of all, that get through only with the plan', chosen.back.toLocaleString('en-US')); add('LATE', 'simulated years that the plan could save but that run short before it can be in place: not counted', chosen.late.toLocaleString('en-US')); add('LOST', 'simulated years that got through and with the plan do not', chosen.lost.toLocaleString('en-US')); add('NET', 'the first less the second', chosen.net.toLocaleString('en-US')) }
  if (chosen?.credit) { add('MORE', 'credit asked for, besides the line of today', cash(chosen.credit.more)); add('OWED', 'what is owed at the end, on average, in the years that the plan saves and end in debt', cash(chosen.credit.owed)); add('INTEREST_YEAR', 'interest of a year on that debt', cash(chosen.credit.interest_year)) }
  if (c.line.limit > 0) add('LINE_NOW', 'credit line of today', cash(c.line.limit))
  if (r.average) { add('AVERAGE', 'what happens if nothing changes and no blow falls', r.average.text); add('AVERAGE_DATE', 'date on which cash runs out if nothing changes', r.average.ran_out_date) }
  if (b) { add('NEEDED', 'blows it takes to bring it down, with normal sales, on the dates that were tried', ['none', 'one', 'two', 'three', 'none found with up to three blows, on the dates tried'][b.needed]); add('SEARCHED', 'which sizes, dates and sets of blows were tried', b.how) }
  const range = r.range, hole = main?.hole
  if (range) add('RANGE', 'the same count with the low and with the high chances of the library', range.text)
  if (r.average?.repair) add('GAP', 'money missing every month of a normal year', cash(r.average.repair.gap_month))
  if (r.average) add('PROFIT', 'profit before tax of a normal year, to compare with the accounts', cash(r.average.accounts.profit))
  if (hole && hole.days > 0) { add('HOLE', 'what is missing on the worst day of that set of blows', cash(hole.deepest)); add('HOLE_DAYS', 'days without money', hole.days); add('HOLE_FROM', 'first day that it cannot pay in full', hole.from_date); add('SHORT_FIRST', 'what is missing on that first day', cash(hole.dates.first_short!.missing)); if (hole.waits && hole.waits.tax_owed > 0) add('TAX_OWED', 'tax not paid and still owed at the end of that year', cash(hole.waits.tax_owed)); if (hole.waits && hole.waits.owner > 0) add('OWNER_UNPAID', 'what the owner does not take in that year', cash(hole.waits.owner)); if (main!.bridge) add('BRIDGE', 'amount of the bridge to ask for', cash(main!.bridge.amount)) }
  if (main) { add('SET', 'of the smallest sets of blows found that bring it down, the one that came together in most of the simulated years, of any size; here its sizes and dates are the hard ones', main.text); add('SET_DATE', 'first of ten days in a row without money, with them', main.ran_out_date); add('SET_DAYS', 'days it lasts from the first blow', main.lasts) }
  add('COMPANY', 'name of the company', c.name); add('CASH', 'cash today', cash(c.cash)); add('SALES_MONTH', 'average sales a month', cash(c.revenue_per_day * 30.4375)); add('RENT', 'rent per month', cash(c.rent_month))
  // The customer of the letter: the one that the measure of the plan is for, the largest that takes longer to pay than the discount gives; without it, the largest.
  const sooner = chosen?.items.find((t) => t.protection === 'faster_collection'), entry = PROTECTIONS.find((p) => p.id === 'faster_collection')!, kind = sooner && entry.levels[sooner.level - 1].kind as string
  const named = c.customers.filter((a) => !a.crowd && a.share > 0).sort((a, z) => z.share - a.share), slow = named.filter((a) => a.pays_in_days > Math.max(12, entry.numbers.discount_days)), asked = kind === 'discount' ? slow[0] : undefined
  const large = asked ?? named[0], key = [...c.suppliers].sort((a, z) => z.stops_share - a.stops_share)[0]
  if (large) { add('CUSTOMER', `name of ${asked ? 'the customer to offer the discount to' : 'the largest customer'}`, large.name); add('CUSTOMER_SHARE', 'share of sales of that customer', percent(large.share / total)); add('DAYS_NOW', 'days that customer takes to pay today', large.pays_in_days) }
  // The letters to suppliers speak of one: the critical one when the plan looks for a second, else the one that sells it most.
  const largest = [...c.suppliers].sort((a, z) => z.cost_rate - a.cost_rate)[0], has = (id: string) => chosen?.items.find((t) => t.protection === id), terms = has('supplier_terms')
  const who = has('second_supplier') || (!terms && key?.stops_share >= 0.1) ? key : largest
  if (who) {
    const more = terms ? PROTECTIONS.find((p) => p.id === 'supplier_terms')!.levels[terms.level - 1].days as number : 15
    add('SUPPLIER', 'name of the supplier', who.name); add('SUPPLIER_DAYS_NOW', 'days the company takes to pay the supplier today', who.paid_in_days); add('SUPPLIER_DAYS_WANTED', 'days asked of the supplier', who.paid_in_days + more)
    add('INPUT', 'what is bought', r.context.buys?.[who.id]); add('BOUGHT', 'what is bought from them per month', cash(who.cost_rate * c.revenue_per_day * 30.4375))
  }
  const line = chosen?.items.find((t) => t.protection === 'credit_line'), most = Math.min(c.revenue_per_day * 36.5, 0.8 * c.revenue_per_day * c.customers.reduce((a, z) => a + z.share / total * Math.max(0, z.pays_in_days), 0))
  add('LIMIT', 'amount of the credit line to ask for, the one it has included', cash(line?.amount ?? Math.max(c.line.limit, most)))
  // What the plan bought, and nothing else: a discount to the customer, or a finance company that advances the invoices.
  if (asked) { add('DISCOUNT', 'discount offered for paying early', percent(entry.numbers.discount)); add('DISCOUNT_DAYS', 'days in which the customer has to pay to get it', entry.numbers.discount_days); add('DAYS_WANTED', 'days of payment asked for, with the discount', entry.numbers.discount_days) }
  else if (kind && kind !== 'discount') { add('ADVANCE', 'part of each invoice that the finance company advances', percent(entry.numbers.advance)); add('ADVANCE_DAYS', 'days in which it advances it', entry.numbers.advance_days); add('RECOURSE', 'what happens if the customer never pays', kind === 'finance_no_recourse' ? 'the finance company takes the loss' : 'you give the advance back') }
  const policy = chosen?.items.find((t) => ['credit_insurance', 'business_interruption', 'cyber_cover', 'liability_insurance'].includes(t.protection))
  if (policy) {
    add('COVER', 'what the insurance should cover', inside(policy.what.charAt(0).toLowerCase() + policy.what.slice(1)))
    const margin = Math.max(0, 1 - c.other_variable_rate - c.suppliers.reduce((a, z) => a + z.cost_rate, 0)), year = c.revenue_per_day * 365, cover = PROTECTIONS.find((p) => p.id === policy.protection)!.levels[policy.level - 1].cover as number
    const credit = c.customers.filter((a) => !a.crowd && a.share / total >= 0.05 && a.pays_in_days >= 7).sort((a, z) => z.share - a.share)
    // credit: what customers on credit owe on a normal day, with the large ones by name: a broker needs who, how much a year and how many days.
    // Days closed: the income of a year that is insured. The others are bought by policy limit: the broker says.
    if (policy.protection === 'credit_insurance') { add('AMOUNT', 'amount to be insured', cash(c.customers.reduce((a, z) => a + (z.pays_in_days >= 7 ? z.share / total * z.pays_in_days : 0), 0) * c.revenue_per_day)); add('INSURED', 'large customers to insure: name, sales a year, days they take to pay', list(credit.map((z) => `${z.name}, ${cash(z.share / total * year)} a year, ${z.pays_in_days} days`))) }
    if (policy.protection === 'business_interruption') add('AMOUNT', 'amount to be insured', cash(margin * year * cover))
  }
  return out
}
const lower = (s: string) => /^[A-Z][a-z]/.test(s) && !/^(I|[A-Z]{2})/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s
