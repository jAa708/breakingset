import { u, z } from './rng.ts'
import type { Blow, BlowInput, BlowSpec, Company, Context, Event, SalesPath } from './types.ts'
import { checkInt, checkNumber, checkRegain, checkType, validateCompany, validateContext } from './types.ts'

function checkQuantiles(q: { median: number; bad: number }, name: string, cap = Infinity) {
  checkNumber(q.bad, name + '.bad', cap)
  checkNumber(q.median, name + '.median', q.bad)
}

export function normalizeBlow(spec: BlowInput): BlowSpec {
  if (spec.type === 'credit_cut' && spec.size === undefined)
    return {...spec, size: {median: 1, bad: 1, max: 1}}
  return spec as BlowSpec
}

export function buildBlows(c: Company, context: Context = {}, library: readonly BlowInput[] = [],
                           original?: {company: Company; context: Context}): Blow[] {
  validateCompany(c)
  validateContext(context)
  const {channels = []} = context
  // Eligibility and stream order are fixed before any plan changes the shares.
  const roster = original?.company ?? c
  const initialChannels = original ? original.context.channels ?? [] : channels
  const total = roster.customers.reduce((sum, x) => sum + x.share, 0)
  const customers = roster.customers.filter(a => !a.crowd && a.share / total >= 0.05)
  const list: Blow[] = []
  for (const input of library) {
    const spec = normalizeBlow(input)
    checkType(spec.type)
    checkRegain(spec)
    checkNumber(spec.r, 'r')
    checkNumber(spec.size.max, 'size.max')
    checkQuantiles(spec.size, 'size', spec.size.max)
    checkQuantiles(spec.duration, 'duration')
    if (spec.share !== undefined) checkNumber(spec.share, 'share')
    for (const [type, p] of Object.entries(spec.travels_with ?? {})) {
      checkType(type)
      checkNumber(p, 'travels_with', 1)
    }
    const add = (target: string | null, share = spec.share ?? 0) => {
      list.push({ ...spec, size: {...spec.size}, duration: {...spec.duration},
        travels_with: {...spec.travels_with}, target, share })
    }
    switch (spec.type) {
      case 'customer_lost':
      case 'customer_late':
        for (const a of customers) add(a.id)
        break
      case 'supplier_fails':
      case 'input_price':
        for (const a of roster.suppliers) if (a.cost_rate >= 0.05 || a.stops_share >= 0.1) add(a.id)
        break
      case 'channel_closed':
        for (const a of initialChannels) if (a.share >= 0.1) {
          const current = original ? channels.find(x => x.id === a.id) : a
          if (!current) throw new RangeError('Unknown channel: ' + a.id)
          add(a.id, current.share)
        }
        break
      case 'key_person': add(null, context.key_person_share); break
      case 'cyberattack': add(null, context.systems_share); break
      case 'premises_stop': add(null, context.premises_share); break
      default: add(null)
    }
  }
  return list
}

export function quantile(median: number, bad: number, max: number, normal: number): number {
  if (median === 0) return 0
  return Math.min(max, median * Math.exp(normal * Math.log(bad / median) / 1.2815515655446004))
}

export function travelProbability(a: Blow, b: Blow): number {
  if (a.disabled || b.disabled || !a.r || !b.r) return 0
  if (a.type.startsWith('customer_') && b.type.startsWith('customer_') && a.target !== b.target)
    return 0
  return a.travels_with?.[b.type] ?? 0
}

export interface Path { events: Event[]; salesPath: Float64Array }

export function fillSales(salesPath: Float64Array, seed: number, p: number, hook?: SalesPath) {
  if (hook) {
    // Detect missing writes even when the same buffer held last year's sales.
    salesPath.fill(NaN)
    hook(p, salesPath)
    for (let m = 0; m < salesPath.length; m++) checkNumber(salesPath[m], 'salesPath')
    return
  }
  const sd = 0.10
  let state = 0
  for (let m = 0; m < salesPath.length; m++) {
    const innovation = sd * z(u(seed, p, 6, m))
    state = m === 0 ? innovation * 0.6 : 0.75 * state + innovation * 0.66
    salesPath[m] = Math.exp(state - sd * sd / 2)
  }
}

// Draws are plan-independent. Fill one row at a time for worker cancellation.
export function createTable(count: number, H: number, seed: number, paths: number, hook?: SalesPath) {
  const months = Math.ceil(H / 30.4375)
  if (paths * (3 * count + months + 32) > 4 * 1024 * 1024) return undefined
  const rows = new Array<{ draws: Float64Array; sales: Float64Array }>(paths)
  function get(p: number) {
    if (p >= paths) return undefined
    if (!rows[p]) {
      const draws = new Float64Array(3 * count)
      for (let i = 0; i < count; i++) {
        draws[i] = -Math.log(1 - u(seed, p, 1, i))
        draws[count + i] = z(u(seed, p, 2, i))
        draws[2 * count + i] = z(u(seed, p, 3, i))
      }
      const sales = new Float64Array(months)
      fillSales(sales, seed, p, hook)
      rows[p] = {draws, sales}
    }
    return rows[p]
  }
  return {count, H, seed, get, hook}
}

function createCalendar(blows: readonly Blow[], H: number, seed: number) {
  const n = blows.length
  const rates = Float64Array.from(blows, b => b.disabled ? 0 : b.r)
  const times = new Float64Array(n)
  const edges = blows.map(a => {
    const links: { b: number; s: number }[] = []
    if (a.travels_with) for (let b = 0; b < n; b++) {
      const s = travelProbability(a, blows[b])
      if (s > 0) links.push({b, s})
    }
    return links
  })
  return function schedule(p: number, order: number[], draws?: Float64Array) {
    order.length = 0
    for (let b = 0; b < n; b++) {
      times[b] = !rates[b] ? Infinity :
        Math.floor((draws ? draws[b] : -Math.log(1 - u(seed, p, 1, b))) / rates[b] * 365)
    }
    // Re-select after every jump. Negative time marks a processed blow.
    for (;;) {
      let day = H, a = -1
      for (let b = 0; b < n; b++) {
        if (times[b] >= 0 && times[b] < day) {
          day = times[b]
          a = b
        }
      }
      if (a < 0) break
      times[a] = -1
      order.push(a, day)
      for (const {b, s} of edges[a]) {
        const k = a * 4096 + b
        if (times[b] > day && u(seed, p, 4, k) < s)
          times[b] = Math.min(times[b], day + 1 + Math.floor(90 * u(seed, p, 5, k)))
      }
    }
  }
}

function fillEvents(events: Event[], order: number[], blows: readonly Blow[], seed: number, p: number,
                    width: number, draws?: Float64Array) {
  events.length = 0
  for (let i = 0; i < order.length; i += 2) {
    const a = order[i]
    const {type, target, share, size, duration, regain, regain_days} = blows[a]
    const event: Event = {
      type, target, share, day: order[i+1],
      size: quantile(size.median, size.bad, size.max, draws ? draws[width + a] : z(u(seed, p, 2, a))),
      duration: Math.max(1, Math.round(quantile(duration.median, duration.bad,
        Number.MAX_SAFE_INTEGER, draws ? draws[2 * width + a] : z(u(seed, p, 3, a)))))
    }
    if (type === 'customer_lost') {
      if (regain !== undefined) event.regain = regain
      if (regain_days !== undefined) event.regain_days = regain_days
    }
    events.push(event)
  }
}

// Reuse scratch space only inside this batch. The path is borrowed for one call.
export function createSampler(blows: readonly Blow[], H: number, seed: number,
                              table?: ReturnType<typeof createTable>, hook: SalesPath | undefined = table?.hook) {
  const cache = table && table.count >= blows.length && table.H === H && table.seed === seed &&
    table.hook === hook ? table : undefined
  const schedule = createCalendar(blows, H, seed)
  const order: number[] = [], events: Event[] = []
  const salesPath = new Float64Array(Math.ceil(H / 30.4375))
  return function sample(p: number): Path {
    const row = cache?.get(p)
    schedule(p, order, row?.draws)
    fillEvents(events, order, blows, seed, p, cache?.count ?? 0, row?.draws)
    if (row) salesPath.set(row.sales)
    else fillSales(salesPath, seed, p, hook)
    return {events, salesPath}
  }
}

function sameEvents(a: Event[], b: Event[]) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i]
    if (x.type !== y.type || x.target !== y.target || x.share !== y.share ||
        x.day !== y.day || x.size !== y.size || x.duration !== y.duration ||
        x.regain !== y.regain || x.regain_days !== y.regain_days) return false
  }
  return true
}

// Protect can reuse a result only when the path and all its events agree.
export function createPlanSampler(count: number, H: number, seed: number, paths: number, hook?: SalesPath) {
  const table = createTable(count, H, seed, paths, hook)
  const calendarLimit = Math.min(32, Math.floor(12e6 / (paths * (96 + 16 * count))))
  type Schedule = { order: number[]; mask: number; hits: Map<number | string, Path> }
  const calendars = new Map<string, Schedule[]>()
  const histories: Map<string, Schedule>[] = []
  const seen: Map<number, Path[]>[] = []
  const shapes: Map<string, number>[] = []
  // Limit both distinct paths and their aliases in a large search.
  const maxPaths = 150000, maxEvents = 850000, maxEntries = 300000
  let retained = 0, entries = 0, eventCount = 0

  function canonical(p: number, events: Event[], salesPath: Float64Array) {
    // The hash only narrows the search. Compare every field before reuse.
    const known = seen[p] ??= new Map()
    let hash = events.length
    for (const e of events) {
      hash = Math.imul(hash, 31) ^ e.day ^ (e.size * 1e6) ^ (e.share * 1e4) ^ e.duration
    }
    const bucket = known.get(hash)
    if (bucket) for (const prior of bucket) if (sameEvents(events, prior.events)) return prior
    const path = {events, salesPath}
    if (retained < maxPaths && eventCount + events.length <= maxEvents) {
      retained++
      eventCount += events.length
      if (bucket) bucket.push(path)
      else known.set(hash, [path])
    }
    return path
  }

  return (blows: readonly Blow[]) => {
    if (!table || blows.length > count || !calendarLimit) {
      const sample = createSampler(blows, H, seed, table, hook)
      return (p: number) => {
        const {events, salesPath} = sample(p)
        return {events: events.slice(), salesPath: salesPath.slice()}
      }
    }
    // Severity changes never affect arrival times or links.
    const key = JSON.stringify(blows.map(b => [b.type, b.target, b.disabled ? 0 : b.r, b.travels_with]))
    const schedules = calendars.get(key) ?? []
    if (!calendars.has(key)) {
      if (calendars.size >= calendarLimit) calendars.delete(calendars.keys().next().value!)
      calendars.set(key, schedules)
    }
    let packed = 0, compact = blows.length <= 16
    const ids = blows.map((b, i) => {
      const shape = JSON.stringify([b.type, b.target, b.share, b.size.median, b.size.bad,
        b.size.max, b.duration.median, b.duration.bad, b.regain, b.regain_days])
      const options = shapes[i] ??= new Map()
      let id = options.get(shape)
      if (id === undefined) {
        id = options.size
        if (id < 4096) options.set(shape, id)
        else {
          compact = false
          return shape
        }
      }
      if (id >= 4) compact = false
      packed |= id << (2 * i)
      return id
    })
    let schedule: ReturnType<typeof createCalendar> | undefined
    return (p: number): Path => {
      let slot: Schedule | undefined = schedules[p]
      if (!slot) {
        schedule ??= createCalendar(blows, H, seed)
        const order: number[] = []
        schedule(p, order, table.get(p)!.draws)
        const history = histories[p] ??= new Map()
        const signature = order.join(',')
        slot = history.get(signature)
        if (!slot) {
          let mask = 0
          for (let i = 0; i < order.length; i += 2) mask |= 3 << (2 * order[i])
          slot = {order, mask, hits: new Map()}
          if (history.size >= calendarLimit) history.delete(history.keys().next().value!)
          history.set(signature, slot)
        }
        schedules[p] = slot
      }
      // Two bits per exposure cover four levels. Ignore every absent exposure.
      let code: number | string = packed & slot.mask
      if (!compact) {
        const active = []
        for (let i = 0; i < slot.order.length; i += 2) active.push(ids[slot.order[i]])
        code = JSON.stringify(active)
      }
      const hit = slot.hits.get(code)
      if (hit) return hit
      const row = table.get(p)!
      const events: Event[] = []
      fillEvents(events, slot.order, blows, seed, p, count, row.draws)
      const path = canonical(p, events, row.sales)
      if (retained < maxPaths && eventCount + events.length <= maxEvents && entries < maxEntries) {
        slot.hits.set(code, path)
        entries++
      }
      return path
    }
  }
}

export function drawPath(blows: readonly Blow[], path: number, seed = 1, H = 365, hook?: SalesPath): Path {
  checkInt(path, 'path')
  checkInt(seed, 'seed')
  checkInt(H, 'H', 1)
  return createSampler(blows, H, seed, undefined, hook)(path)
}
