export function checkNumber(value        , field        , max = Infinity)       {
  if (!Number.isFinite(value) || value < 0 || value > max)
    throw new RangeError(`Invalid ${field}: ${value}`)
}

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
  const {channels = []} = context
  if (!Array.isArray(channels)) throw new TypeError('Expected a channel list')
  checkIds(channels)
  for (const item of channels) {
    for (const key of Object.keys(item))
      if (key !== 'id' && key !== 'name' && key !== 'share') throw new TypeError('Unknown channel field: ' + key)
    checkNumber(item.share, 'channel share')
  }
  for (const field of fields)
    if (context[field] !== undefined) checkNumber(context[field] , field)
}

export function validateCompany(c         )       {
  checkInt(c.start_day, 'start_day', 0, 364)
  checkNumber(c.cash, 'cash')
  checkNumber(c.revenue_per_day, 'revenue_per_day')
  checkNumber(c.other_variable_rate, 'other_variable_rate')
  checkNumber(c.payroll_month, 'payroll_month')
  checkNumber(c.rent_month, 'rent_month')
  checkNumber(c.other_fixed_month, 'other_fixed_month')
  checkNumber(c.owner_month, 'owner_month')
  if (c.grow_costs !== undefined) checkNumber(c.grow_costs, 'grow_costs', 1)
  if (c.tax_month !== undefined) checkNumber(c.tax_month, 'tax_month')
  if (c.scheduled !== undefined) {
    if (!Array.isArray(c.scheduled)) throw new TypeError('Expected a scheduled payment list')
    for (const item of c.scheduled) {
      checkInt(item.day, 'scheduled day')
      checkNumber(item.amount, 'scheduled amount')
    }
  }
  checkNumber(c.line.limit, 'limit')
  checkNumber(c.line.drawn, 'drawn')
  checkNumber(c.line.rate_year, 'rate_year')
  checkNumber(c.can_cut.payroll, 'can_cut.payroll', 1)
  checkNumber(c.can_cut.other, 'can_cut.other', 1)
  checkInt(c.can_cut.lag_days, 'lag_days')
  if (c.can_cut.notice_days !== undefined) checkInt(c.can_cut.notice_days, 'notice_days')
  checkNumber(c.insurance.credit_cover, 'credit_cover', 1)
  checkNumber(c.insurance.cyber_cover, 'cyber_cover', 1)
  checkNumber(c.insurance.interruption_cover, 'interruption_cover', 1)
  checkInt(c.insurance.interruption_wait_days, 'interruption_wait_days')
  if (c.insurance.credit_wait_days !== undefined) checkInt(c.insurance.credit_wait_days, 'credit_wait_days')
  if (c.insurance.cyber_interruption_cover !== undefined)
    checkNumber(c.insurance.cyber_interruption_cover, 'cyber_interruption_cover', 1)
  if (c.season.length !== 12) throw new RangeError('Expected twelve season weights')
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
    if (a.payroll_share !== undefined) {
      checkNumber(a.payroll_share, 'payroll_share', 1)
      payroll += a.payroll_share
    }
    shares += a.share
  }
  checkNumber(payroll, 'payroll_share total', 1)
  if (!(shares > 0 && Number.isFinite(shares))) throw new RangeError('Invalid customer share total')
  for (const a of c.suppliers) {
    checkNumber(a.cost_rate, 'cost_rate')
    checkNumber(a.stops_share, 'stops_share')
    checkInt(a.paid_in_days, 'paid_in_days')
    checkInt(a.buffer_days, 'buffer_days')
    checkInt(a.replace_days, 'replace_days')
    if (a.stock_days !== undefined) checkInt(a.stock_days, 'stock_days', 0, 365)
  }
  for (const a of c.loans) {
    checkNumber(a.balance, 'balance')
    checkNumber(a.payment_month, 'payment_month')
    checkInt(a.months_left, 'months_left')
  }
}

export function validateOptions(opts         )       {
  if (opts.keep_going !== undefined && typeof opts.keep_going !== 'boolean') throw new TypeError('Invalid keep_going')
  if (opts.salesPath !== undefined && typeof opts.salesPath !== 'function') throw new TypeError('Invalid salesPath')
  if (opts.protection_yearly !== undefined) checkNumber(opts.protection_yearly, 'protection_yearly')
  if (opts.protection_one_off !== undefined) checkNumber(opts.protection_one_off, 'protection_one_off')
  if (opts.H !== undefined) checkInt(opts.H, 'H', 1)
  if (opts.grace_days !== undefined) checkInt(opts.grace_days, 'grace_days', 1)
  if (opts.paths !== undefined) checkInt(opts.paths, 'paths', 1)
  if (opts.seed !== undefined) checkInt(opts.seed, 'seed')
}

export function checkRegain(e                                       )       {
  if (e.regain !== undefined) checkNumber(e.regain, 'regain', 1)
  if (e.regain_days !== undefined) checkInt(e.regain_days, 'regain_days')
}

export function validateSimulation(c         , events                       , salesPath                   ,
                                   H        , opts            )                   {
  validateCompany(c)
  validateOptions(opts)
  if (opts.context !== undefined) validateContext(opts.context)
  checkInt(H, 'H', 1)
  checkInt(salesPath.length, 'salesPath.length')
  if (!(salesPath.length >= Math.ceil(H / 30.4375))) throw new RangeError('Short salesPath')
  for (let i = 0; i < salesPath.length; i++) checkNumber(salesPath[i], 'salesPath')
  return events.map(e => {
    checkType(e.type)
    checkInt(e.day, 'event day')
    if (e.blow_index !== undefined) checkInt(e.blow_index, 'blow_index')
    const duration = e.duration === null ? 0 : e.duration
    const size = e.size === null ? 0 : e.size === undefined && e.type === 'credit_cut' ? 1 : e.size
    const share = e.share === null ? 0 : e.share
    checkInt(duration, 'event duration')
    checkNumber(size, 'event size')
    checkNumber(share, 'event share')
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
