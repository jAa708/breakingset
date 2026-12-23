import type { Company, SimOptions } from './types.ts'
import type { OperatingTrace } from './simulate.ts'

// Bound the outcome for every monthly price in an interval. If the two bounds
// disagree, the caller always uses the actual simulation, including its cuts.
export function feeRange(c: Company, H: number, options: SimOptions, trace: OperatingTrace) {
  const grace = options.grace_days ?? 10
  const tax = c.tax_month ?? 0, keeps = c.owner_keeps ?? []
  // The cut depends on the year: nothing can be bounded beforehand.
  if (options.payroll_cut_on) return () => false
  const trigger = Math.min(30 * ((c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + tax) / 30.4375),
    (c.cash + c.line.limit - c.line.drawn) / 2)
  const lag = Math.max(1, c.can_cut.lag_days)
  const severance = c.payroll_month * c.can_cut.payroll
  // Restrict the proof to small enough amounts. At magnitude 2^40 one ulp
  // is 2^-12. Allow over 40 ulps per close and retry borderline cases.
  const bound = 2 ** 36, error = 0.01
  function bills(day: number, price: number, cuts: boolean, debt: number) {
    let monthly = c.payroll_month * trace.staff[day] * (cuts ? 1 - c.can_cut.payroll : 1)
    monthly += c.rent_month + price / 12
    monthly += c.other_fixed_month * (c.grow_costs ? trace.growth![day] : 1) * (cuts ? 1 - c.can_cut.other : 1)
    if (!cuts) monthly += Math.max(0, c.owner_month - (keeps[(day + 1) / 30 - 1] ?? 0)) + tax
    for (const loan of c.loans) if (day < 30 * loan.months_left) monthly += loan.payment_month
    return monthly + debt * (c.line.rate_year + trace.rates[day]) / 12
  }

  return function certain(lowFee: number, highFee: number, stop: number, survives: boolean) {
    if (stop > H || (survives && stop !== H) || !Number.isFinite(highFee)) return false
    if (!trace.valid || c.line.drawn > c.line.limit || c.line.limit + c.cash + severance >= bound) return false
    let low = c.cash - c.line.drawn, high = low
    let lowLimit = c.line.limit, highLimit = lowLimit
    let lowDebt = c.line.drawn, highDebt = lowDebt
    let earliest = Infinity, latest = Infinity, streak = 0
    const freeze = trace.freeze
    const reduced = trace.reducedLimit ?? 0
    // Net cash (cash minus debt) ignores transfers to and from the line.
    // Keep severance separate so even an uncertain cut incurs it only once.
    for (let t = 0; t < stop; t++) {
      if (t === freeze) {
        lowLimit = Math.max(lowDebt, reduced)
        highLimit = Math.max(highDebt, reduced)
      }
      low += trace.flow[t] - error
      high += trace.flow[t] + error
      if (t % 30 === 29) {
        const maxBill = bills(t, highFee, t >= latest, highDebt)
        if (!(maxBill < bound)) return false
        low -= maxBill
        high -= bills(t, lowFee, t >= earliest, lowDebt)
      }
      if (!(low > -bound && high < bound)) return false
      if (t === freeze + 60) {
        lowLimit = highLimit = reduced
        lowDebt = Math.min(lowDebt, reduced)
        highDebt = Math.min(highDebt, reduced)
      }
      const lo = low - (t >= earliest ? severance : 0)
      const hi = high - (t >= latest ? severance : 0)
      const worstRoom = lo + lowLimit - error, bestRoom = hi + highLimit + error
      if (earliest === Infinity && worstRoom < trigger) earliest = t + lag
      if (latest === Infinity && bestRoom < trigger) latest = t + lag
      // After drawing or repaying, debt is the old debt clipped between
      // -net and opening cash minus net, subject to the credit limit.
      lowDebt = Math.max(0, Math.min(c.cash - hi, Math.max(lowDebt, Math.min(lowLimit, -hi))) - error)
      highDebt = Math.max(0, Math.min(c.cash - lo, Math.max(highDebt, Math.min(highLimit, -lo))) + error)
      if (survives) {
        if (worstRoom >= 0) streak = 0
        else if (++streak >= grace) return false
      } else {
        if (bestRoom >= -1e-9) streak = 0
        else if (++streak >= grace) return true
      }
    }
    return survives
  }
}
