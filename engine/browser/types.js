export function checkNumber(value        , field        , max = Infinity)       {
  if (!Number.isFinite(value) || value < 0 || value > max)
    throw new RangeError(`Invalid ${field}: ${value}`)
}

// No amount of money in a company, a payment or a charge goes over this.
export const MOST = 1e15
export const checkMoney = (value        , field        ) => checkNumber(value, field, MOST)
// An absent optional field and a null one are the same.
export const given =    (value                      )             => value !== undefined && value !== null

export function checkInt(value        , field        , min = 0, max = Number.MAX_SAFE_INTEGER)       {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError(`Invalid ${field}: ${value}`)
}

export function checkType(type        )       {
  switch (type) {
    case 'customer_lost': case 'customer_late': case 'demand_fall':
    case 'supplier_fails': case 'input_price': case 'cyberattack':
    case 'key_person': case 'credit_cut': case 'rates_up': case 'premises_stop':
    case 'lawsuit': case 'channel_closed': case 'staff_cost': case 'currency': return
    default: throw new TypeError(`Unknown event type: ${type}`)
  }
}

export function checkIds(items                         )       {
  const ids = new Set        ()
  for (const { id } of items) {
    if (typeof id !== 'string' || id.length === 0 || ids.has(id))
      throw new TypeError(`Missing or duplicate id: ${id}`)
    ids.add(id)
  }
}

export function validateContext(context         )       {
  const fields = ['systems_share', 'key_person_share', 'premises_share']
  for (const key of Object.keys(context)) {
    if (key !== 'channels' && !fields.some(field => key === field))
      throw new TypeError('Unknown context field: ' + key)
  }
  const channels = context.channels ?? []
  if (!Array.isArray(channels)) throw new TypeError('Expected a channel list')
  checkIds(channels)
  for (const item of channels) {
    for (const key of Object.keys(item))
      if (key !== 'id' && key !== 'name' && key !== 'share') throw new TypeError('Unknown channel field: ' + key)
    checkNumber(item.share, 'channel share', 1)
  }
  for (const field of fields)
    if (given(context[field])) checkNumber(context[field] , field, 1)
}

export function validateCompany(c         )       {
  checkInt(c.start_day, 'start_day', 0, 364)
  checkMoney(c.cash, 'cash')
  checkMoney(c.revenue_per_day, 'revenue_per_day')
  checkNumber(c.other_variable_rate, 'other_variable_rate')
  checkMoney(c.payroll_month, 'payroll_month')
  checkMoney(c.rent_month, 'rent_month')
  checkMoney(c.other_fixed_month, 'other_fixed_month')
  checkMoney(c.owner_month, 'owner_month')
  if (given(c.owner_keeps)) {
    if (!Array.isArray(c.owner_keeps)) throw new TypeError('Expected a list in owner_keeps')
    if (c.owner_keeps.length > 12) throw new RangeError('Expected at most twelve paydays in owner_keeps')
    for (const amount of c.owner_keeps) checkNumber(amount, 'owner_keeps', c.owner_month)
  }
  if (given(c.grow_costs)) checkNumber(c.grow_costs, 'grow_costs', 1)
  if (given(c.tax_month)) checkMoney(c.tax_month, 'tax_month')
  if (given(c.scheduled)) {
    if (!Array.isArray(c.scheduled)) throw new TypeError('Expected a scheduled payment list')
    for (const item of c.scheduled) {
      checkInt(item.day, 'scheduled day')
      checkMoney(item.amount, 'scheduled amount')
    }
  }
  checkMoney(c.line.limit, 'limit')
  checkMoney(c.line.drawn, 'drawn')
  checkNumber(c.line.rate_year, 'rate_year')
  checkNumber(c.can_cut.payroll, 'can_cut.payroll', 1)
  checkNumber(c.can_cut.other, 'can_cut.other', 1)
  checkInt(c.can_cut.lag_days, 'lag_days')
  if (given(c.can_cut.notice_days)) checkInt(c.can_cut.notice_days, 'notice_days')
  checkNumber(c.insurance.credit_cover, 'credit_cover', 1)
  checkNumber(c.insurance.cyber_cover, 'cyber_cover', 1)
  checkNumber(c.insurance.interruption_cover, 'interruption_cover', 1)
  checkInt(c.insurance.interruption_wait_days, 'interruption_wait_days')
  if (given(c.insurance.credit_wait_days)) checkInt(c.insurance.credit_wait_days, 'credit_wait_days')
  if (given(c.insurance.cyber_interruption_cover))
    checkNumber(c.insurance.cyber_interruption_cover, 'cyber_interruption_cover', 1)
  if (!Array.isArray(c.season) || c.season.length !== 12) throw new RangeError('Expected twelve season weights')
  let weights = 0
  for (const x of c.season) {
    checkNumber(x, 'season')
    weights += x
  }
  if (!(weights > 0 && Number.isFinite(weights))) throw new RangeError('Invalid season total')
  checkIds(c.customers)
  checkIds(c.suppliers)
  checkIds(c.loans)
  let shares = 0, payroll = 0
  for (const a of c.customers) {
    checkNumber(a.share, 'share')
    checkInt(a.pays_in_days, 'pays_in_days', -180)
    if (given(a.payroll_share)) {
      checkNumber(a.payroll_share, 'payroll_share', 1)
      payroll += a.payroll_share
    }
    shares += a.share
  }
  // 33 %, 56 % and 11 % add up to a little over one in binary.
  checkNumber(payroll, 'payroll_share total', 1 + 1e-9)
  if (!(shares > 0 && Number.isFinite(shares))) throw new RangeError('Invalid customer share total')
  for (const a of c.suppliers) {
    checkNumber(a.cost_rate, 'cost_rate')
    checkNumber(a.stops_share, 'stops_share', 1)
    checkInt(a.paid_in_days, 'paid_in_days')
    checkInt(a.buffer_days, 'buffer_days')
    checkInt(a.replace_days, 'replace_days')
    if (given(a.stock_days)) checkInt(a.stock_days, 'stock_days', 0, 365)
  }
  for (const a of c.loans) {
    checkMoney(a.balance, 'balance')
    checkMoney(a.payment_month, 'payment_month')
    checkInt(a.months_left, 'months_left')
  }
}

export function validateOptions(opts         )       {
  if (given(opts.keep_going) && typeof opts.keep_going !== 'boolean') throw new TypeError('Invalid keep_going')
  if (given(opts.salesPath) && typeof opts.salesPath !== 'function') throw new TypeError('Invalid salesPath')
  if (given(opts.payroll_cut_on) && typeof opts.payroll_cut_on !== 'function') throw new TypeError('Invalid payroll_cut_on')
  if (given(opts.protection_yearly)) checkMoney(opts.protection_yearly, 'protection_yearly')
  if (given(opts.protection_one_off)) checkMoney(opts.protection_one_off, 'protection_one_off')
  if (given(opts.H)) checkInt(opts.H, 'H', 1)
  if (given(opts.grace_days)) checkInt(opts.grace_days, 'grace_days', 1)
  if (given(opts.paths)) checkInt(opts.paths, 'paths', 1)
  if (given(opts.seed)) checkInt(opts.seed, 'seed')
}

export function checkRegain(e                                       )       {
  if (given(e.regain)) checkNumber(e.regain, 'regain', 1)
  if (given(e.regain_days)) checkInt(e.regain_days, 'regain_days')
}

export function validateSimulation(c         , events                       , salesPath                   ,
                                   H        , opts            )                   {
  validateCompany(c)
  validateOptions(opts)
  if (given(opts.context)) validateContext(opts.context)
  checkInt(H, 'H', 1)
  checkInt(salesPath.length, 'salesPath.length')
  if (!(salesPath.length >= Math.ceil(H / 30.4375))) throw new RangeError('Short salesPath')
  for (let i = 0; i < salesPath.length; i++) checkNumber(salesPath[i], 'salesPath')
  return events.map(e => {
    checkType(e.type)
    checkInt(e.day, 'event day')
    if (given(e.blow_index)) checkInt(e.blow_index, 'blow_index')
    const duration = e.duration === null ? 0 : e.duration
    const size = e.size === null ? 0 : e.size === undefined && e.type === 'credit_cut' ? 1 : e.size
    const share = e.share === null ? 0 : e.share
    checkInt(duration, 'event duration')
    checkNumber(size, 'event size',
      e.type === 'demand_fall' || e.type === 'credit_cut' || e.type === 'customer_lost' ? 1 : Infinity)
    if (e.type === 'cyberattack' || e.type === 'key_person' || e.type === 'premises_stop' || e.type === 'lawsuit')
      checkMoney(size * c.revenue_per_day, 'event charge')
    checkNumber(share, 'event share', 1)
    checkRegain(e)
    if (e.target !== null && typeof e.target !== 'string') throw new TypeError('Invalid target')
    if (e.type === 'customer_lost' || e.type === 'customer_late') {
      if (!c.customers.some(a => a.id === e.target)) throw new RangeError('Unknown customer')
    } else if (e.type === 'supplier_fails' || (e.type === 'input_price' && e.target !== null)) {
      if (!c.suppliers.some(a => a.id === e.target)) throw new RangeError('Unknown supplier')
    } else if (e.type === 'channel_closed') {
      if (!e.target) throw new RangeError('Missing channel')
      if (opts.context && !opts.context.channels?.some(channel => channel.id === e.target))
        throw new RangeError('Unknown channel: ' + e.target)
    } else if (e.target !== null) throw new RangeError('Unexpected target for ' + e.type)
    return { ...e, duration, size, share }
  })
}

// Events of one day in the order of their blows. Two halves of a blow share the
// index and keep their place. Without any index the list is its own order.
export function inOrder(events                  )                   {
  let indexed = false, sorted = true
  for (let i = 0; i < events.length; i++) {
    if (given(events[i].blow_index)) indexed = true
    if (i && (events[i].day < events[i - 1].day || (events[i].day === events[i - 1].day &&
      (events[i].blow_index ?? i) < (events[i - 1].blow_index ?? i - 1)))) sorted = false
  }
  if (!indexed || sorted) return events
  return events.map((event, place) => ({event, place, index: event.blow_index ?? place}))
    .sort((a, b) => a.event.day - b.event.day || a.index - b.index || a.place - b.place)
    .map(({event}) => event)
}
