// A11. A company that runs out, or loses money, with no blow. Nothing in the library of protections mends that: what does is one of these four, or a mix.
// Each amount is worked out from its own accounts and then checked with the engine.

import type { Accounts, Company, Repair } from './types.ts'
import type { Simulation } from '../../engine/src/types.ts'
import { dateOf, moneyIn, monthName, percent, round3 } from './format.ts'

const round3Signed = (x: number) => x < 0 ? -round3(-x) : round3(x)
/** `run`: three years with today's sales and no blow, for a changed company. */
export function repairOf(c: Company, a: Accounts, ran_out: number | null, run: (c: Company, equipment?: number) => Simulation): Repair | null {
  const money = moneyIn(c.currency), sim = run(c)
  if (a.left >= 0 && sim.broke === null) return null
  // what is missing every month: what goes out above what comes in, in a normal year
  const gap = round3(Math.max(-a.left, 0) / 12), enough = (k: Company) => run(k).broke === null, year = a.sales, out: Repair['remedies'] = []
  if (gap <= 0) return null
  // 1. a longer loan
  const loans = c.loans.filter((l) => l.payment_month > 0 && l.months_left > 1), pays = loans.reduce((s, l) => s + l.payment_month, 0), owes = loans.reduce((s, l) => s + l.balance, 0)
  const left_ = loans.reduce((s, l) => s + l.payment_month * l.months_left, 0)
  if (loans.length) {
    const interest = loans.reduce((s, l) => s + Math.max(0, l.payment_month - l.balance / l.months_left), 0), target = pays - gap
    if (target > interest * 1.05 + 1) {
      // the same interest rate, more months: payment = balance x r / (1 - (1 + r)^-n)
      const r = interest * 1.9 / owes, n = r > 1e-6 ? Math.ceil(-Math.log(1 - owes * r / target) / Math.log(1 + r)) : Math.ceil(owes / target)
      if (Number.isFinite(n) && n <= 240) {
        const k: Company = { ...c, loans: c.loans.map((l) => loans.includes(l) ? { ...l, payment_month: l.payment_month * target / pays, months_left: n } : l) }
        out.push({ id: 'longer_loan', name: 'A longer loan', amount: n, unit: 'months', enough: enough(k), text: `The payments that you have left add up to ${money(left_)}. Ask the bank for the balance, and to spread it over ${n} months: the payment goes from ${money(pays)} to ${money(target)} a month.${n * target > left_ ? ` In all you would pay about ${money(n * target - left_)} more: a longer loan costs more interest.` : ''}` })
      }
    }
    if (!out.length) {
      const k: Company = { ...c, loans: c.loans.map((l) => loans.includes(l) ? { ...l, payment_month: interest } : l) }
      const lasts_ = enough(k)
      out.push({ id: 'longer_loan', name: 'A longer loan', amount: 0, unit: 'months', enough: lasts_, text: `Paying only the interest for a time, ${money(interest)} a month instead of ${money(pays)}, does not close the ${money(gap)} that is missing on average each month.${lasts_ ? ' Cash still lasts the three years that we looked at.' : ' Cash runs out all the same.'} A longer loan costs more interest.` })
    }
  }
  // 2. the owners' money
  // Twelve months of the gap, put in today, and lived through: what it buys is what came out.
  const first = round3(Math.max(gap * 12, 0)), put = run({ ...c, cash: c.cash + first }), lasts = put.broke === null ? `It is enough for the three years that we looked at, and it does not close the gap.` : put.broke >= 365 ? `It buys a year and does not close the gap: cash would run out in about ${Math.round(put.broke / 30.4375)} months.` : `Even so, cash runs out on ${dateOf(c.start_day, put.broke)}: something else has to change too.`
  out.push({ id: 'owner_money', name: 'Your own money', amount: first, unit: 'money', enough: put.broke === null, text: `Putting in ${money(first)} now, ${money(gap)} for each month of a year. ${lasts}` })
  // 3. prices, with the same number of sales
  const up = gap * 12 / year, dearer: Company = { ...c, revenue_per_day: c.revenue_per_day * (1 + up), suppliers: c.suppliers.map((s) => ({ ...s, cost_rate: s.cost_rate / (1 + up) })), other_variable_rate: c.other_variable_rate / (1 + up) }
  out.push({ id: 'prices', name: 'Prices', amount: up, unit: 'percent', enough: enough(dearer), text: `Prices ${percent(up)} higher, if you sell the same.` })
  // 4. the largest fixed cost
  const costs = [['The rent', c.rent_month, 'rent_month'], ['Wages', c.payroll_month, 'payroll_month'], ['The other fixed costs', c.other_fixed_month, 'other_fixed_month']] as const, big = costs.filter((x) => x[2] !== 'payroll_month' || c.can_cut.payroll > 0).sort((x, y) => y[1] - x[1])[0]      // wages only when the owner says that they can be cut
  if (big[1] > 0) out.push({ id: 'dearest_cost', name: 'Your largest fixed cost', amount: Math.min(gap, big[1]), unit: 'money a month', enough: gap < big[1] && enough({ ...c, [big[2]]: big[1] - gap }), text: gap < big[1] ? `${big[0]} ${money(gap)} a month lower: ${percent(gap / big[1])} of the ${money(big[1])} you pay.${gap > 0.4 * big[1] ? ' Too much for one cost alone: spread it.' : ''}` : `${big[0]} at zero would not close it: ${money(big[1])} a month, and ${money(gap)} is missing.` })
  // Averages of a seasonal company are said as averages, with the worst month and the best one.
  const weight = c.season.reduce((s, v) => s + v, 0) / 12, margin = 1 - c.suppliers.reduce((s, v) => s + v.cost_rate, 0) - c.other_variable_rate, lift = a.sales / 12 * margin, months = c.season.map((v) => round3Signed(-gap + (v / weight - 1) * lift)), even = Math.max(...c.season) / Math.max(1e-9, Math.min(...c.season)) < 1.15
  const worst = months.indexOf(Math.min(...months)), best = months.indexOf(Math.max(...months)), say = (m: number) => months[m] < 0 ? `${money(-months[m])} short` : `${money(months[m])} to spare`
  return {
    worst_month: even ? null : { month: monthName(worst), money: months[worst] }, best_month: even ? null : { month: monthName(best), money: months[best] },
    gap_month: gap, text: `${even ? 'In a normal month' : 'On average over the year, each month'} ${money(gap)} more goes out than comes in.${even ? '' : ` It is not the same all year: ${monthName(worst)} is the worst month, ${say(worst)}, and ${monthName(best)} the best, ${say(best)}.`}`, remedies: out,
    urgent: ran_out !== null ? 'Speak to your accountant this week: in many countries the directors of a company that is about to stop paying have duties, and dates to meet.' : null,
  }
}
