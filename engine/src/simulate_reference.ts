import { checkNumber, inOrder, validateSimulation } from './types.ts'
import type { Company, EventInput, SimOptions, Simulation } from './types.ts'

// Keep invoices individually so a delay changes dates, never cash amounts.
export function simulateReference(
  company: Company, inputs: readonly EventInput[], salesPath: ArrayLike<number>,
  H = 365, opts: SimOptions = {},
): Simulation {
  // Day, then place in the list of blows, then place in this list.
  const events = inOrder(validateSimulation(company, inputs, salesPath, H, opts))
  const { customers, suppliers, insurance, can_cut, revenue_per_day: revenue } = company
  const grace = opts.grace_days ?? 10
  const creditWait = insurance.credit_wait_days ?? 90
  const cyberCover = insurance.cyber_interruption_cover ?? insurance.interruption_cover
  // An unindexed list of direct events defines its own blow order.
  const stops = events.map((event, position) => ({event, index: event.blow_index ?? position}))
    .filter(({event}) => event.type === 'cyberattack' || event.type === 'premises_stop')
    .sort((a, b) => a.event.day - b.event.day || a.index - b.index)
    .map(({event}) => event)
  const totalShare = customers.reduce((sum, c) => sum + c.share, 0)
  const seasonTotal = company.season.reduce((sum, value) => sum + value, 0)
  const meanSeason = seasonTotal / 12
  const season = (t: number) => {
    const yearDay = ((company.start_day + t) % 365 + 365) % 365
    const weight = company.season[Math.min(11, Math.floor(yearDay / 30.4375))]
    return meanSeason ? weight / meanSeason : weight / seasonTotal * 12
  }

  const books = customers.map(c => {
    const share = c.share / totalShare
    const daily = revenue * share
    const opening = Math.max(0, Math.min(H, c.pays_in_days))
    const amounts = new Float64Array(opening + H + 1)
    const dates = new Float64Array(amounts.length)
    for (let k = 0; k < opening; k++) {
      dates[k] = k
      amounts[k] = daily * season(k - c.pays_in_days)
    }

    // Far invoices can still earn credit insurance. Whole years repeat.
    const tail = c.pays_in_days - opening
    dates[opening] = Infinity
    for (let i = 1; i <= Math.min(tail, 365); i++) {
      amounts[opening] += daily * season(-i) * (1 + Math.floor((tail - i) / 365))
    }
    return { share, daily, amounts, dates, count: opening + 1, delay: 0,
      firstLoss: Infinity, regainOn: Infinity, regain: 0 }
  })
  const payable = new Float64Array(H)
  for (const s of suppliers) {
    for (let k = 0; k < Math.min(H, s.paid_in_days); k++) {
      payable[k] += revenue * s.cost_rate * season(k - s.paid_in_days + (s.stock_days ?? 0))
    }
  }

  const customerOf = events.map(e => customers.findIndex(c => c.id === e.target))
  const supplierOf = events.map(e => suppliers.findIndex(s => s.id === e.target))
  const costFactors = new Float64Array(suppliers.length)
  const claims = new Float64Array(H)
  // Book known cyber reimbursements first. The order matters near zero.
  for (const e of events) {
    if (e.type === 'cyberattack' && e.day + 45 < H)
      claims[e.day + 45] += insurance.cyber_cover * (e.size * revenue)
  }
  const scheduled = new Float64Array(H)
  for (const payment of company.scheduled ?? []) {
    if (payment.day < H) scheduled[payment.day] += payment.amount
  }
  const margin = Math.max(0, 1 - company.other_variable_rate - suppliers.reduce((sum, s) => sum + s.cost_rate, 0))
  const fixedDay = (company.payroll_month + company.rent_month +
    company.other_fixed_month + company.owner_month + (company.tax_month ?? 0)) / 30.4375
  const cash = new Float64Array(H).fill(NaN)
  const drawn = new Float64Array(H).fill(NaN)
  const limits = new Float64Array(H).fill(NaN)
  let balance = company.cash
  let debt = company.line.drawn
  let limit = company.line.limit
  const reactBelow = Math.min(30 * fixedDay, (balance + limit - debt) / 2)
  const dueLimit = new Float64Array(H).fill(Infinity)
  let reactionDay = Infinity
  let reacted: number | null = null
  let payroll_cut: number | null = null
  let broke: number | null = null
  let short = 0
  let min_cash = Infinity
  let min_cash_day = 0
  let min_room = Infinity
  let min_room_day = 0
  let sales_total = 0

  for (let t = 0; t < H; t++) {
    // 1. Today's invoices do not exist yet.
    let once = scheduled[t] + (t === 0 ? opts.protection_one_off ?? 0 : 0)
    for (let i = 0; i < events.length; i++) {
      const e = events[i]
      if (e.day !== t) continue
      switch (e.type) {
        case 'customer_lost': {
          const book = books[customerOf[i]]
          if (book.firstLoss === Infinity) book.firstLoss = t
          book.regainOn = t + (e.regain_days ?? 365)
          book.regain = e.regain ?? 0
          let erased = 0
          for (let j = 0; j < book.count; j++) {
            if (book.dates[j] < t) continue
            erased += book.amounts[j] * Math.min(1, e.size)
            book.amounts[j] *= Math.max(0, 1 - e.size)
          }
          if (t + creditWait < H) claims[t + creditWait] += insurance.credit_cover * erased
          break
        }
        case 'customer_late': {
          if (customers[customerOf[i]].pays_in_days < 0) break
          const book = books[customerOf[i]]
          for (let j = 0; j < book.count; j++) {
            if (book.dates[j] >= t) book.dates[j] += Math.round(e.size)
          }
          break
        }
        case 'credit_cut': {
          const target = limit * Math.max(0, 1 - e.size)
          limit = Math.max(debt, target)
          if (t + 60 < H) dueLimit[t + 60] = Math.min(dueLimit[t + 60], target)
          break
        }
        case 'cyberattack':
        case 'key_person':
        case 'premises_stop':
        case 'lawsuit': {
          const cost = e.size * revenue
          once += cost
          break
        }
      }
    }
    if (reactionDay === t) {
      reacted = t
      payroll_cut = opts.payroll_cut_on ? opts.payroll_cut_on(t) : can_cut.payroll
      checkNumber(payroll_cut, 'payroll_cut_on', 1)
      once += company.payroll_month * payroll_cut
    }

    // 2. Read the active effects from scratch, including overlapping waits.
    let demandFactor = 1
    let ops = 1
    let uninsured = 1
    let insured = 1
    let staff = 1
    let addedRate = 0
    costFactors.fill(1)
    for (let i = 0; i < books.length; i++) books[i].delay = 0
    for (let i = 0; i < events.length; i++) {
      const e = events[i]
      const age = t - e.day
      if (age < 0) continue
      if (e.type === 'supplier_fails') {
        const index = supplierOf[i]
        const s = suppliers[index]
        if (age < Math.max(e.duration, s.replace_days)) {
          costFactors[index] *= 1.15
          if (age >= s.buffer_days) {
            ops *= Math.max(0, 1 - s.stops_share)
            uninsured *= Math.max(0, 1 - s.stops_share)
          }
        }
        continue
      }
      if (age >= e.duration) continue
      switch (e.type) {
        case 'demand_fall':
          demandFactor *= Math.max(0, 1 - e.size)
          break
        case 'customer_late':
          books[customerOf[i]].delay += Math.round(e.size)
          break
        case 'key_person':
        case 'channel_closed':
        case 'premises_stop':
        case 'cyberattack': {
          const factor = Math.max(0, 1 - e.share)
          ops *= factor
          if ((e.type === 'premises_stop' || e.type === 'cyberattack') &&
            age >= insurance.interruption_wait_days) insured *= factor
          else uninsured *= factor
          break
        }
        case 'input_price':
        case 'currency':
          for (let j = 0; j < suppliers.length; j++) {
            if (e.type === 'currency' || e.target === null || e.target === suppliers[j].id) {
              costFactors[j] *= 1 + e.size
            }
          }
          break
        case 'staff_cost':
          staff *= 1 + e.size
          break
        case 'rates_up':
          addedRate += e.size
          break
      }
    }
    const g = salesPath[Math.floor(t / 30.4375)]
    const demand = g * season(t) * demandFactor

    // 3. A lost customer may still settle earlier invoices.
    let sold = 0
    let counterfactual = 0
    let collected = 0
    let buyingShare = 0
    let releasedPayroll = 0
    for (let i = 0; i < books.length; i++) {
      const book = books[i]
      const customer = customers[i]
      const active = t < book.firstLoss ? 1 : t < book.regainOn ? 0 : book.regain
      if (t >= book.firstLoss + (can_cut.notice_days ?? 60)) {
        releasedPayroll += (customer.payroll_share ?? 0) * (1 - active)
      }
      if (active > 0) {
        buyingShare += book.share * active
        const daily = book.daily * active
        counterfactual += daily * demand * uninsured
        const sale = daily * demand * ops
        sold += sale
        if (customer.pays_in_days < 0) {
          collected += daily * season(t - customer.pays_in_days) * g * demandFactor * ops
        } else {
          book.dates[book.count] = t + customer.pays_in_days + book.delay
          book.amounts[book.count++] = sale
        }
      }
      // Settle the customer's invoices together before adding the next buyer.
      let receipt = 0
      for (let j = 0; j < book.count; j++) {
        if (book.dates[j] === t) receipt += book.amounts[j]
      }
      collected += receipt
    }
    sales_total += sold
    if (insured < 1 && (insurance.interruption_cover || cyberCover) && t + 45 < H) {
      if (insurance.interruption_cover === cyberCover) {
        const lostSales = Math.max(0, counterfactual - sold)
        claims[t + 45] += insurance.interruption_cover * lostSales * margin
      } else {
        // Each stop takes a share of the sales left by earlier stops.
        let remaining = counterfactual
        for (let i = 0; i < stops.length; i++) {
          const e = stops[i]
          const age = t - e.day
          if (age < insurance.interruption_wait_days || age >= e.duration) continue
          const cover = e.type === 'cyberattack' ? cyberCover : insurance.interruption_cover
          const next = remaining * Math.max(0, 1 - e.share)
          claims[t + 45] += cover * (remaining - next) * margin
          remaining = next
        }
      }
    }

    // 4. Only the season moves forward when goods are bought in advance.
    for (let i = 0; i < suppliers.length; i++) {
      const s = suppliers[i]
      if (t + s.paid_in_days >= H) continue
      const purchases = s.stock_days
        ? revenue * (season(t + s.stock_days) * g * demandFactor * ops * buyingShare)
        : sold
      payable[t + s.paid_in_days] += purchases * s.cost_rate * costFactors[i]
    }
    const variable = sold * company.other_variable_rate

    // 5. The payment calendar has fixed 30-day periods.
    let monthly = 0
    if ((t + 1) % 30 === 0) {
      const growth = 1 + (company.grow_costs ?? 0) * Math.max(0, g - 1.1)
      monthly += company.payroll_month * staff * (1 - releasedPayroll) * growth *
        (payroll_cut === null ? 1 : 1 - payroll_cut)
      monthly += company.rent_month + (opts.protection_yearly ?? 0) / 12
      monthly += company.other_fixed_month * growth * (reacted === null ? 1 : 1 - can_cut.other)
      if (reacted === null) {
        const kept = company.owner_keeps?.[(t + 1) / 30 - 1] ?? 0
        monthly += Math.max(0, company.owner_month - kept) + (company.tax_month ?? 0)
      }
      for (let i = 0; i < company.loans.length; i++) {
        const loan = company.loans[i]
        if (Math.floor(t / 30) < loan.months_left) monthly += loan.payment_month
      }
      monthly += debt * (company.line.rate_year + addedRate) / 12
    }

    // 6–8. Settle cash, then credit maturities, then use the available line.
    balance += collected - payable[t] - variable - monthly - once + claims[t]
    if (dueLimit[t] !== Infinity) {
      limit = Math.min(limit, dueLimit[t])
      if (debt > limit) {
        balance -= debt - limit
        debt = limit
      }
    }
    if (balance < 0) {
      const advance = Math.max(0, Math.min(-balance, limit - debt))
      balance += advance
      debt += advance
    } else if (debt > 0 && balance > company.cash) {
      const repayment = Math.min(debt, balance - company.cash)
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

    // 9–10. Decisions take effect later. The grace window stays observable.
    const room = balance + limit - debt
    if (room < min_room) {
      min_room = room
      min_room_day = t
    }
    if (reactionDay === Infinity && room < reactBelow) {
      reactionDay = t + Math.max(1, can_cut.lag_days)
    }
    short = balance < -1e-9 ? short + 1 : 0
    if (short === grace && broke === null) {
      broke = t - grace + 1
      if (!opts.keep_going) break
    }
  }
  const result = { broke, min_cash, min_cash_day, min_room, min_room_day, cash, drawn, limit: limits, sales_total, reacted, payroll_cut }
  if (!opts.keep_going) return result
  let short_days = 0
  let lastNegative = -1
  for (let t = 0; t < H; t++) {
    if (cash[t] < -1e-9) short_days++
    if (cash[t] < 0) lastNegative = t
  }
  const recovered = lastNegative === H - 1 ? null : short_days ? lastNegative + 1 : 0
  return { ...result, short_days, deepest: Math.min(0, min_cash), recovered }
}
