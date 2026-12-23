export interface Company {
  name: string
  sector: string
  currency: string
  start_day: number
  revenue_per_day: number
  season: number[]
  cash: number
  customers: { id: string; name: string; share: number; pays_in_days: number; crowd: boolean }[]
  suppliers: {
    id: string; name: string; cost_rate: number; paid_in_days: number
    stops_share: number; buffer_days: number; replace_days: number
  }[]
  other_variable_rate: number
  payroll_month: number
  rent_month: number
  other_fixed_month: number
  owner_month: number
  loans: { id: string; balance: number; payment_month: number; months_left: number }[]
  line: { limit: number; drawn: number; rate_year: number }
  can_cut: { payroll: number; other: number; lag_days: number }
  insurance: {
    credit_cover: number; interruption_cover: number
    interruption_wait_days: number; cyber_cover: number
  }
}

export type EventType = 'customer_lost' | 'customer_late' | 'demand_fall' | 'supplier_fails'
  | 'input_price' | 'cyberattack' | 'key_person' | 'credit_cut' | 'rates_up'
  | 'premises_stop' | 'lawsuit' | 'channel_closed' | 'staff_cost' | 'currency'

export interface Event {
  type: EventType
  target: string | null
  day: number
  size: number
  duration: number
  share: number
}

export type EventInput = Omit<Event, 'size' | 'duration' | 'share'> & {
  size: number | null
  duration: number | null
  share: number | null
}

export interface SimOptions {
  grace_days?: number
  protection_yearly?: number
  protection_one_off?: number
}
export interface Simulation {
  broke: number | null
  min_cash: number
  min_cash_day: number
  min_room: number
  min_room_day: number
  cash: Float64Array
  drawn: Float64Array
  sales_total: number
  reacted: number | null
}

export interface Context {
  channels?: { id: string; name?: string; share: number }[]
  systems_share?: number
  key_person_share?: number
  premises_share?: number
}
export interface BlowSpec {
  type: EventType
  r: number
  size: { median: number; bad: number; max: number }
  duration: { median: number; bad: number }
  share?: number
  travels_with?: Partial<Record<EventType, number>>
}
export interface Blow extends BlowSpec { target: string | null; share: number; disabled?: boolean }
export interface Options extends SimOptions {
  H?: number
  paths?: number
  seed?: number
  library?: readonly BlowSpec[]
}
export interface Progress { done: number; total: number }

export function checkNumber(value: number, field: string, max = Infinity): void {
  if (!Number.isFinite(value) || value < 0 || value > max)
    throw new RangeError(`Invalid ${field}: ${value}`)
}

export function checkInt(value: number, field: string, min = 0, max = Number.MAX_SAFE_INTEGER): void {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError(`Invalid ${field}: ${value}`)
}

export function checkType(type: string): void {
  switch (type) {
    case 'customer_lost': case 'customer_late': case 'demand_fall':
    case 'supplier_fails': case 'input_price': case 'cyberattack':
    case 'key_person': case 'credit_cut': case 'rates_up': case 'premises_stop':
    case 'lawsuit': case 'channel_closed': case 'staff_cost': case 'currency': return
    default: throw new TypeError(`Unknown event type: ${type}`)
  }
}

export function checkIds(items: readonly {id: string}[]): void {
  const ids = new Set<string>()
  for (const { id } of items) {
    if (typeof id !== 'string' || id.length === 0 || ids.has(id))
      throw new TypeError(`Missing or duplicate id: ${id}`)
    ids.add(id)
  }
}

export function validateCompany(c: Company): void {
  checkInt(c.start_day, 'start_day', 0, 364)
  checkNumber(c.cash, 'cash')
  checkNumber(c.revenue_per_day, 'revenue_per_day')
  checkNumber(c.other_variable_rate, 'other_variable_rate')
  checkNumber(c.payroll_month, 'payroll_month')
  checkNumber(c.rent_month, 'rent_month')
  checkNumber(c.other_fixed_month, 'other_fixed_month')
  checkNumber(c.owner_month, 'owner_month')
  checkNumber(c.line.limit, 'limit')
  checkNumber(c.line.drawn, 'drawn')
  checkNumber(c.line.rate_year, 'rate_year')
  checkNumber(c.can_cut.payroll, 'can_cut.payroll', 1)
  checkNumber(c.can_cut.other, 'can_cut.other', 1)
  checkInt(c.can_cut.lag_days, 'lag_days')
  checkNumber(c.insurance.credit_cover, 'credit_cover', 1)
  checkNumber(c.insurance.cyber_cover, 'cyber_cover', 1)
  checkNumber(c.insurance.interruption_cover, 'interruption_cover', 1)
  checkInt(c.insurance.interruption_wait_days, 'interruption_wait_days')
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
  let shares = 0
  for (const a of c.customers) {
    checkNumber(a.share, 'share')
    checkInt(a.pays_in_days, 'pays_in_days')
    shares += a.share
  }
  if (!(shares > 0 && Number.isFinite(shares))) throw new RangeError('Invalid customer share total')
  for (const a of c.suppliers) {
    checkNumber(a.cost_rate, 'cost_rate')
    checkNumber(a.stops_share, 'stops_share')
    checkInt(a.paid_in_days, 'paid_in_days')
    checkInt(a.buffer_days, 'buffer_days')
    checkInt(a.replace_days, 'replace_days')
  }
  for (const a of c.loans) {
    checkNumber(a.balance, 'balance')
    checkNumber(a.payment_month, 'payment_month')
    checkInt(a.months_left, 'months_left')
  }
}

export function validateOptions(opts: Options): void {
  if (opts.protection_yearly !== undefined) checkNumber(opts.protection_yearly, 'protection_yearly')
  if (opts.protection_one_off !== undefined) checkNumber(opts.protection_one_off, 'protection_one_off')
  if (opts.H !== undefined) checkInt(opts.H, 'H', 1)
  if (opts.grace_days !== undefined) checkInt(opts.grace_days, 'grace_days', 1)
  if (opts.paths !== undefined) checkInt(opts.paths, 'paths', 1)
  if (opts.seed !== undefined) checkInt(opts.seed, 'seed')
}

export function validateSimulation(c: Company, events: readonly EventInput[], salesPath: ArrayLike<number>,
                                   H: number, opts: SimOptions): readonly Event[] {
  validateCompany(c)
  validateOptions(opts)
  checkInt(H, 'H', 1)
  checkInt(salesPath.length, 'salesPath.length')
  if (!(salesPath.length >= Math.ceil(H / 30.4375))) throw new RangeError('Short salesPath')
  for (let i = 0; i < salesPath.length; i++) checkNumber(salesPath[i], 'salesPath')
  return events.map(e => {
    checkType(e.type)
    checkInt(e.day, 'event day')
    const duration = e.duration === null ? 0 : e.duration
    const size = e.size === null ? 0 : e.size
    const share = e.share === null ? 0 : e.share
    checkInt(duration, 'event duration')
    checkNumber(size, 'event size')
    checkNumber(share, 'event share')
    if (e.target !== null && typeof e.target !== 'string') throw new TypeError('Invalid target')
    if (e.type === 'customer_lost' || e.type === 'customer_late') {
      if (!c.customers.some(a => a.id === e.target)) throw new RangeError('Unknown customer')
    } else if (e.type === 'supplier_fails' || (e.type === 'input_price' && e.target !== null)) {
      if (!c.suppliers.some(a => a.id === e.target)) throw new RangeError('Unknown supplier')
    } else if (e.type === 'channel_closed') {
      if (!e.target) throw new RangeError('Missing channel')
    } else if (e.target !== null) throw new RangeError('Unexpected target for ' + e.type)
    return { ...e, duration, size, share }
  })
}
