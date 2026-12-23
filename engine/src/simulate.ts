import type { Company, Event, EventInput, SimOptions, Simulation } from './types.ts'
import { checkInt, checkNumber, inOrder, validateCompany, validateOptions, validateSimulation } from './types.ts'

export function simulate(company: Company, events: readonly EventInput[], salesPath: ArrayLike<number>,
                         H = 365, opts: SimOptions = {}): Simulation {
  const checked = validateSimulation(company, events, salesPath, H, opts)
  return createRunner(company, H, opts)(checked, salesPath)
}

export interface OperatingTrace {
  flow: Float64Array
  rates: Float64Array
  staff: Float64Array
  growth?: Float64Array
  freeze: number
  reducedLimit?: number
  valid: boolean
}

// Private to a batch. Its output buffers are borrowed until the next call.
export function createRunner(c: Company, H: number, opts: SimOptions = {}, reuseBaseline = false,
                             trace?: OperatingTrace) {
  validateCompany(c)
  validateOptions(opts)
  checkInt(H, 'H', 1)
  const { customers, suppliers, insurance, can_cut, revenue_per_day: revenue } = c
  const grace = opts.grace_days ?? 10
  const keep = opts.keep_going ?? false
  const tax = c.tax_month ?? 0, grow = c.grow_costs ?? 0, keeps = c.owner_keeps ?? []
  const notice = can_cut.notice_days ?? 60, wait = insurance.credit_wait_days ?? 90
  const premises = insurance.interruption_cover, cyber = insurance.cyber_interruption_cover ?? premises
  const fixedDay = (c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + tax) / 30.4375
  const threshold = Math.min(30 * fixedDay, 0.5 * (c.cash + c.line.limit - c.line.drawn))
  const margin = Math.max(0, 1 - c.other_variable_rate - suppliers.reduce((sum, s) => sum + s.cost_rate, 0))
  const weights = c.season.reduce((a, b) => a + b, 0), mean = weights / 12
  const year = Float64Array.from({length: 365}, (_, t) => {
    const w = c.season[Math.min(11, Math.floor(((t + c.start_day) % 365) / 30.4375))]
    return mean ? w / mean : w / weights * 12
  })
  const month = Uint32Array.from({length: H}, (_, t) => Math.floor(t / 30.4375))
  // Pad one year so forward purchases and advances need no modulo in the loop.
  const season = Float64Array.from({length: H + 365}, (_, t) => year[t % 365])
  const shares = customers.reduce((a, b) => a + b.share, 0)
  const nc = customers.length, ns = suppliers.length
  const ci = new Map(customers.map((a, i) => [a.id, i] as const))
  const si = new Map(suppliers.map((a, i) => [a.id, i] as const))
  const weightsByBuyer = Float64Array.from(customers, a => a.share / shares)
  const full = Float64Array.from(weightsByBuyer, share => revenue * share)
  const daily = new Float64Array(nc)
  const allBuyers = weightsByBuyer.reduce((a, b) => a + b, 0)
  const term = Float64Array.from(customers, a => a.pays_in_days)
  const wages = Float64Array.from(customers, a => a.payroll_share ?? 0)
  const tiedWages = wages.some(w => w > 0)
  const stock = Uint16Array.from(suppliers, a => a.stock_days ?? 0)
  const hasStock = stock.some(d => d > 0)
  const rate = Float64Array.from(suppliers, a => a.cost_rate)
  const paid = Uint32Array.from(suppliers, a => Math.min(H, a.paid_in_days))

  // Column H holds invoices that cannot be collected here but can be insured.
  const width = H + 1
  const opening = new Float64Array(nc * width)
  const normalDates = new Uint32Array(nc * H)
  const bills = new Float64Array(H)
  for (let i = 0; i < nc; i++) {
    const offset = i * width
    const days = term[i]
    if (days < 0) continue
    for (let t = 0; t < H; t++) normalDates[t * nc + i] = offset + Math.min(H, t + days)
    for (let k = 0; k < Math.min(days, H); k++)
      opening[offset + k] = full[i] * year[(365 + k - days % 365) % 365]
    const tail = days - H
    for (let k = 1; k <= Math.min(365, tail); k++)
      opening[offset + H] += full[i] * year[365 - k] * (1 + Math.floor((tail - k) / 365))
  }
  for (let i = 0; i < ns; i++) {
    const shift = suppliers[i].paid_in_days % 365
    for (let k = 0; k < paid[i]; k++)
      bills[k] += revenue * rate[i] * year[(365 + k - shift + stock[i]) % 365]
  }

  const incoming = new Float64Array(opening.length), outgoing = new Float64Array(H)
  const resume = new Float64Array(nc), regain = new Float64Array(nc), release = new Float64Array(nc)
  const dates = new Uint32Array(nc * H)
  const prices = new Float64Array(ns * H)
  const demand = new Float64Array(H), ops = new Float64Array(H)
  const uncovered = new Float64Array(H), covered = new Float64Array(H)
  const stops: number[] = []
  const rates = trace?.rates ?? new Float64Array(H), staff = trace?.staff ?? new Float64Array(H)
  if (trace && grow) trace.growth ??= new Float64Array(H)
  const charges = new Float64Array(H), claims = new Float64Array(H)
  const scheduled = new Float64Array(H), maturities = new Float64Array(H)
  for (const item of c.scheduled ?? []) if (item.day < H) scheduled[item.day] += item.amount
  scheduled[0] += opts.protection_one_off ?? 0
  const cash = new Float64Array(H), drawn = new Float64Array(H), limits = new Float64Array(H)
  const starts = new Int32Array(H), last = new Int32Array(H)
  let next = new Int32Array(16)
  // Reverse keeps sales fixed. Resume from the last clean 60-day boundary.
  const saved = Array.from({length: reuseBaseline ? Math.min(5, Math.floor((H - 1) / 60)) : 0}, () => ({
    valid: false, invoices: new Float64Array(opening.length), bills: new Float64Array(H),
    balance: 0, debt: 0, reaction: Infinity, reacted: null as number | null, short: 0,
    broke: null as number | null, shortDays: 0, lastNegative: -1, cut: null as number | null,
    sales_total: 0, min_cash: Infinity, min_cash_day: 0, min_room: Infinity, min_room_day: 0
  }))
  let unitSales: ArrayLike<number> | undefined
  const initialCash = reuseBaseline ? new Float64Array(H) : undefined
  const initialDrawn = reuseBaseline ? new Float64Array(H) : undefined

  return function run(list: readonly Event[], salesPath: ArrayLike<number>,
                      annual = opts.protection_yearly ?? 0): Simulation {
    const events = inOrder(list)
    const rent = c.rent_month + annual / 12
    const record = reuseBaseline && !events.length && !unitSales
    if (record) unitSales = salesPath
    let start = 0
    if (unitSales === salesPath && events.length) {
      let first = H - 1
      for (let i = 0; i < events.length; i++) first = Math.min(first, events[i].day)
      start = Math.min(300, 60 * Math.floor(first / 60))
    }
    const slot = start ? saved[start / 60 - 1] : undefined
    const prefix = slot?.valid ? slot : undefined
    if (!prefix) start = 0
    incoming.set(prefix ? prefix.invoices : opening)
    outgoing.set(prefix ? prefix.bills : bills)
    let buyingShare = allBuyers, updateShare = H
    daily.set(full)
    resume.fill(0)
    regain.fill(1)
    if (tiedWages) release.fill(H)
    dates.set(normalDates)
    prices.fill(1)
    demand.fill(1)
    ops.fill(1)
    covered.fill(1)
    uncovered.fill(1)
    rates.fill(0)
    staff.fill(1)
    charges.set(scheduled)
    maturities.fill(Infinity)
    claims.fill(0)
    starts.fill(-1)
    stops.length = 0
    if (trace) {
      trace.freeze = Infinity
      trace.reducedLimit = 0
      trace.valid = true
    }
    if (next.length < events.length) next = new Int32Array(events.length)
    // Compile intervals once. Only actions that need the live books remain linked.
    for (let j = 0; j < events.length; j++) {
      const e = events[j]
      const d = e.day
      if (d >= H) continue
      const end = Math.min(H, d + e.duration)
      switch (e.type) {
        case 'customer_lost':
        case 'customer_late':
        case 'credit_cut': {
          if (e.type === 'customer_late' && term[ci.get(e.target!)!] < 0) break
          if (starts[d] === -1) starts[d] = j
          else next[last[d]] = j
          last[d] = j
          next[j] = -1
          if (e.type === 'customer_late') {
            const i = ci.get(e.target!)!
            const days = Math.round(e.size)
            const tail = i * width + H
            for (let t = d; t < end; t++) {
              const slot = t * nc + i
              dates[slot] = Math.min(tail, dates[slot] + days)
            }
          }
          break
        }
        case 'demand_fall':
          for (let t = d; t < end; t++) demand[t] *= Math.max(0, 1 - e.size)
          break
        case 'supplier_fails': {
          const i = si.get(e.target!)!
          const s = suppliers[i]
          const until = Math.min(H, d + Math.max(e.duration, s.replace_days))
          const factor = Math.max(0, 1 - s.stops_share)
          for (let t = d; t < until; t++) prices[i * H + t] *= 1.15
          for (let t = d + s.buffer_days; t < until; t++) {
            ops[t] *= factor
            uncovered[t] *= factor
          }
          break
        }
        case 'input_price':
        case 'currency': {
          const all = e.target === null || e.type === 'currency'
          const first = all ? 0 : si.get(e.target!)!
          const stop = all ? ns : first + 1
          for (let i = first; i < stop; i++)
            for (let t = d; t < end; t++) prices[i * H + t] *= 1 + e.size
          break
        }
        case 'lawsuit':
          charges[d] += e.size * revenue
          break
        case 'channel_closed':
        case 'key_person':
        case 'cyberattack':
        case 'premises_stop': {
          const cost = e.size * revenue
          if (e.type !== 'channel_closed') charges[d] += cost
          if (e.type === 'cyberattack' && d + 45 < H) claims[d + 45] += insurance.cyber_cover * cost
          const from = e.type === 'cyberattack' || e.type === 'premises_stop'
            ? d + insurance.interruption_wait_days : H
          if (premises !== cyber && from < end) stops.push(j)
          const factor = Math.max(0, 1 - e.share)
          for (let t = d; t < end; t++) {
            ops[t] *= factor
            if (t >= from) covered[t] *= factor
            else uncovered[t] *= factor
          }
          break
        }
        case 'rates_up':
          for (let t = d; t < end; t++) rates[t] += e.size
          break
        case 'staff_cost':
          for (let t = d; t < end; t++) staff[t] *= 1 + e.size
          break
      }
    }

    // Indexed events already come in this order.
    if (stops.length > 1) stops.sort((a, b) => events[a].day - events[b].day ||
      (events[a].blow_index ?? a) - (events[b].blow_index ?? b))
    let balance = c.cash, debt = c.line.drawn, limit = c.line.limit
    let reaction = Infinity, short = 0, min_cash = Infinity, min_cash_day = 0, sales_total = 0
    let min_room = Infinity, min_room_day = 0
    let shortDays = 0, lastNegative = -1
    let reacted: number | null = null, broke: number | null = null, cut: number | null = null
    if (prefix) {
      balance = prefix.balance
      debt = prefix.debt
      reaction = prefix.reaction
      reacted = prefix.reacted
      short = prefix.short
      broke = prefix.broke
      cut = prefix.cut
      shortDays = prefix.shortDays
      lastNegative = prefix.lastNegative
      min_cash = prefix.min_cash
      min_cash_day = prefix.min_cash_day
      min_room = prefix.min_room
      min_room_day = prefix.min_room_day
      sales_total = prefix.sales_total
      cash.set(initialCash!.subarray(0, start))
      drawn.set(initialDrawn!.subarray(0, start))
      // No event of the prefix can have cut the line.
      limits.fill(limit, 0, start)
    }
    for (let t = start; t < H; t++) {
      if (record && t && t <= 300 && t % 60 === 0) {
        const checkpoint = saved[t / 60 - 1]
        checkpoint.invoices.set(incoming)
        checkpoint.bills.set(outgoing)
        checkpoint.balance = balance
        checkpoint.debt = debt
        checkpoint.reaction = reaction
        checkpoint.reacted = reacted
        checkpoint.short = short
        checkpoint.broke = broke
        checkpoint.cut = cut
        checkpoint.shortDays = shortDays
        checkpoint.lastNegative = lastNegative
        checkpoint.sales_total = sales_total
        checkpoint.min_cash = min_cash
        checkpoint.min_cash_day = min_cash_day
        checkpoint.min_room = min_room
        checkpoint.min_room_day = min_room_day
        checkpoint.valid = true
      }
      for (let j = starts[t]; j !== -1; j = next[j]) {
        const e = events[j]
        if (e.type === 'credit_cut') {
          const reduced = limit * Math.max(0, 1 - e.size)
          limit = Math.max(debt, reduced)
          if (t + 60 < H) maturities[t + 60] = Math.min(maturities[t + 60], reduced)
          if (trace) {
            if (trace.freeze !== Infinity) trace.valid = false
            trace.freeze = t
            trace.reducedLimit = reduced
          }
          continue
        }
        const i = ci.get(e.target!)!, offset = i * width
        if (e.type === 'customer_lost') {
          regain[i] = e.regain ?? 0
          daily[i] = full[i] * regain[i]
          resume[i] = regain[i] ? t + (e.regain_days ?? 365) : H
          if (hasStock) updateShare = t
          // The first notice still expires even if the replacement is lost.
          if (tiedWages) release[i] = Math.min(release[i], t + notice)
          if (term[i] < 0) continue
          let erased = 0
          const fraction = Math.min(1, e.size)
          for (let k = offset + t; k <= offset + H; k++) {
            erased += incoming[k] * fraction
            incoming[k] *= 1 - fraction
          }
          if (t + wait < H) claims[t + wait] += insurance.credit_cover * erased
        } else {
          const shift = Math.round(e.size)
          // Walk backwards so a single start never shifts an invoice twice.
          if (shift) for (let k = H - 1; k >= t; k--) {
            incoming[offset + Math.min(H, k + shift)] += incoming[offset + k]
            incoming[offset + k] = 0
          }
        }
      }
      const g = salesPath[month[t]]
      const market = g * season[t] * demand[t]
      const operating = ops[t]
      // Recompute in customer order only when a buyer leaves or returns.
      if (updateShare === t) {
        updateShare = H
        buyingShare = 0
        for (let i = 0; i < nc; i++) {
          if (resume[i] <= t) buyingShare += weightsByBuyer[i] * regain[i]
          else if (resume[i] < updateShare) updateShare = resume[i]
        }
      }
      let sold = 0, collected = 0
      const claim = covered[t] < 1 && (premises > 0 || cyber > 0) && margin > 0 && t + 45 < H
      let withoutCovered = 0
      for (let i = 0; i < nc; i++) {
        const offset = i * width
        if (resume[i] <= t) {
          const amount = daily[i]
          const potential = amount * market
          const sale = potential * operating
          if (claim) withoutCovered += potential * uncovered[t]
          sold += sale
          if (term[i] < 0) {
            collected += amount * season[t - term[i]] * g * demand[t] * operating
            continue
          }
          incoming[dates[t * nc + i]] += sale
        }
        collected += incoming[offset + t]
      }
      sales_total += sold
      if (claim) {
        // Equal policies settle the old aggregate claim with its exact rounding.
        if (premises === cyber) claims[t + 45] += premises * Math.max(0, withoutCovered - sold) * margin
        else {
          let left = withoutCovered
          for (let j = 0; j < stops.length; j++) {
            const stop = events[stops[j]], age = t - stop.day
            if (age < insurance.interruption_wait_days || age >= stop.duration) continue
            const after = left * Math.max(0, 1 - stop.share)
            const cover = stop.type === 'cyberattack' ? cyber : premises
            claims[t + 45] += cover * (left - after) * margin
            left = after
          }
        }
      }
      for (let i = 0; i < ns; i++) {
        const k = t + paid[i]
        if (k >= H) continue
        const purchases = stock[i]
          ? revenue * (season[t + stock[i]] * g * demand[t] * operating * buyingShare) : sold
        outgoing[k] += purchases * rate[i] * prices[i * H + t]
      }
      if (reaction === t) {
        // Decided once, with what is known this day.
        cut = opts.payroll_cut_on ? opts.payroll_cut_on(t) : can_cut.payroll
        checkNumber(cut, 'payroll_cut_on', 1)
      }
      let monthly = 0
      if ((t + 1) % 30 === 0) {
        let released = 0
        if (tiedWages) for (let i = 0; i < nc; i++) {
          if (release[i] <= t) released += wages[i] * (resume[i] <= t ? 1 - regain[i] : 1)
        }
        const growth = 1 + grow * Math.max(0, g - 1.1)
        monthly = c.payroll_month * staff[t] * (1 - released) * growth * (t >= reaction ? 1 - cut! : 1)
        if (trace) {
          staff[t] *= (1 - released) * growth
          if (grow) trace.growth![t] = growth
        }
        monthly += rent
        monthly += c.other_fixed_month * growth * (t >= reaction ? 1 - can_cut.other : 1)
        if (t < reaction) monthly += Math.max(0, c.owner_month - (keeps[(t + 1) / 30 - 1] ?? 0)) + tax
        for (let i = 0; i < c.loans.length; i++) {
          const loan = c.loans[i]
          if (Math.floor(t / 30) < loan.months_left) monthly += loan.payment_month
        }
        monthly += debt * (c.line.rate_year + rates[t]) / 12
      }
      const operatingCash = collected - outgoing[t] - sold * c.other_variable_rate
      if (trace) {
        trace.flow[t] = operatingCash - charges[t] + claims[t]
        if (!(Math.abs(operatingCash) + charges[t] + claims[t] < 2 ** 36)) trace.valid = false
      }
      if (reaction === t) {
        reacted = t
        charges[t] += c.payroll_month * cut!
      }
      balance += operatingCash - monthly - charges[t] + claims[t]
      if (maturities[t] < Infinity) {
        // A later cut may already have left less room than this maturity.
        limit = Math.min(limit, maturities[t])
        if (debt > limit) {
          balance -= debt - limit
          debt = limit
        }
      }
      if (balance < 0) {
        const advance = Math.max(0, Math.min(-balance, limit - debt))
        balance += advance
        debt += advance
      } else if (debt > 0 && balance > c.cash) {
        const repayment = Math.min(debt, balance - c.cash)
        balance -= repayment
        debt -= repayment
      }
      cash[t] = balance
      drawn[t] = debt
      limits[t] = limit
      if (balance < min_cash) {
        min_cash = balance
        min_cash_day = t
      }
      const room = balance + limit - debt
      if (room < min_room) {
        min_room = room
        min_room_day = t
      }
      if (reaction === Infinity && room < threshold)
        reaction = t + Math.max(1, can_cut.lag_days)
      if (balance < 0) lastNegative = t
      if (balance < -1e-9) {
        short++
        shortDays++
      } else short = 0
      if (short === grace && broke === null) {
        broke = t - grace + 1
        if (keep) continue
        cash.fill(NaN, t + 1)
        drawn.fill(NaN, t + 1)
        limits.fill(NaN, t + 1)
        break
      }
    }
    if (record) {
      initialCash!.set(cash)
      initialDrawn!.set(drawn)
    }
    const result: Simulation = { broke, min_cash, min_cash_day, min_room, min_room_day, cash, drawn, limit: limits, sales_total, reacted, payroll_cut: cut }
    if (keep) {
      result.short_days = shortDays
      result.deepest = Math.min(0, min_cash)
      result.recovered = lastNegative === H - 1 ? null : shortDays ? lastNegative + 1 : 0
    }
    return result
  }
}
