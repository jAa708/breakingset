// The facts the adviser may use (AI_SPEC section 4). Every value is text made here from the result: the AI writes {{S1}}, code puts the figure.

import type { Fact, Plan, StressResult } from './types.ts'
import { list, moneyIn, percent } from './format.ts'

/** `plan`: position in result.plans.plans of the plan the person is looking at. Default: the mark, else the last of the frontier. */
export function facts(r: StressResult, plan?: number): Fact[] {
  const out: Fact[] = [], add = (id: string, text: string, value: string | number | null | undefined) => { if (value !== null && value !== undefined && value !== '') out.push({ id, text, value: String(value) }) }
  const c = r.company, cash = moneyIn(c.currency), total = c.customers.reduce((s, a) => s + a.share, 0)
  const y = r.years, b = r.blows, P = r.plans
  const i = plan ?? (P ? (P.no_pair && P.no_pair > 0 ? P.no_pair : P.plans.length - 1) : 0), chosen: Plan | undefined = P && i > 0 ? P.plans[i] : undefined
  if (y) { add('S1', 'simulated years the company gets through as it is today', `${y.of_100} of 100`); add('S2', 'day of the year on which it usually runs out of money in the years that do not get through', y.median_day) }
  const main = b?.main !== null && b?.main !== undefined ? b.sets[b.main] : undefined, worst = r.why?.by_blow[0]
  if (worst) add('S3', 'blow most often behind the years that run out', lower(r.library[worst.blow].name))
  else if (main) add('S3', 'smallest set of blows that brings it down', list(main.blows.map((k) => lower(r.library[k].name))))
  if (chosen) {
    add('S4', 'simulated years it would get through with the plan', `${chosen.of_100} of 100`); add('S5', 'price of the plan in the first year', cash(chosen.price)); if (chosen.sets_apart) add('APART', 'money borrowed and kept apart as a reserve, besides the price', cash(chosen.sets_apart)); add('S6', 'first measure of the plan', chosen.items[0] && P!.protections.find((p) => p.id === chosen.items[0].protection)?.monday)
    add('PLAN', 'what the plan holds', list(chosen.items.map((t) => t.what.charAt(0).toLowerCase() + t.what.slice(1)))); add('PRICE_NEXT', 'price of the plan in each following year', cash(chosen.price_next)); add('READY', 'days until the whole plan is in place', chosen.ready_in)
  }
  if (r.average) { add('AVERAGE', 'what happens if nothing changes and no blow falls', r.average.text); add('AVERAGE_DATE', 'date on which cash runs out if nothing changes', r.average.ran_out_date) }
  if (b) add('NEEDED', 'blows it takes to bring it down', ['none', 'one', 'two', 'three', 'more than three'][b.needed])
  if (main) { add('SET', 'the likeliest of the smallest sets of blows that bring it down', main.text); add('SET_DATE', 'date on which cash runs out with them', main.ran_out_date); add('SET_DAYS', 'days it lasts from the first blow', main.lasts) }
  add('COMPANY', 'name of the company', c.name); add('CASH', 'cash today', cash(c.cash)); add('SALES_MONTH', 'average sales a month', cash(c.revenue_per_day * 30.4375)); add('RENT', 'rent per month', cash(c.rent_month))
  const large = c.customers.filter((a) => !a.crowd).sort((a, z) => z.share - a.share)[0], key = [...c.suppliers].sort((a, z) => z.stops_share - a.stops_share)[0]
  if (large) { add('CUSTOMER', 'name of the largest customer', large.name); add('CUSTOMER_SHARE', 'share of sales of the largest customer', percent(large.share / total)); add('DAYS_NOW', 'days the largest customer takes to pay today', large.pays_in_days); if (large.pays_in_days > 15) add('DAYS_WANTED', 'days of payment asked for', Math.max(10, Math.round(large.pays_in_days / 2 / 5) * 5)) }
  if (key) add('SUPPLIER', 'name of the most critical supplier', key.name)
  const line = chosen?.items.find((t) => t.protection === 'credit_line')
  add('LIMIT', 'amount of the credit line to ask for', cash(line?.amount ?? c.revenue_per_day * 36.5))
  if (chosen?.items.some((t) => t.protection === 'faster_collection')) add('DISCOUNT', 'discount offered for paying early', '2%')
  const policy = chosen?.items.find((t) => ['credit_insurance', 'business_interruption', 'cyber_cover', 'liability_insurance'].includes(t.protection))
  if (policy) add('COVER', 'what the insurance should cover', policy.what.charAt(0).toLowerCase() + policy.what.slice(1))
  return out
}
const lower = (s: string) => /^[A-Z][a-z]/.test(s) && !/^(I|[A-Z]{2})/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s
