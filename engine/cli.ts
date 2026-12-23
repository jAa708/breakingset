import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { buildBlows, createSampler } from './src/blows.ts'
import { reverse } from './src/reverse.ts'
import { u } from './src/rng.ts'
import { createRunner, simulate } from './src/simulate.ts'
import { stress } from './src/stress.ts'
import type { BlowSpec, Company, Event, EventInput, EventType, SimOptions } from './src/types.ts'
import { checkInt } from './src/types.ts'
import { why } from './src/why.ts'

interface Scenario {
  events: EventInput[]
  H?: number
  salesPath?: number[]
  sales_path?: number[]
  opts?: SimOptions & { H?: number }
}

export function daily(company: Company, input: EventInput[] | Scenario) {
  const data = Array.isArray(input) ? {events: input} : input
  const { events, opts = {} } = data
  const H = opts.H ?? data.H ?? 365
  checkInt(H, 'H', 1)
  const sales = data.sales_path ?? data.salesPath ?? Array(Math.ceil(H / 30.4375)).fill(1)
  return Array.from(simulate(company, events, sales, H, opts).cash)
}

// Streams 10 and above are independent of the simulation's own draws.
export function randomCase(seed: number, p: number, horizon?: number, grace?: number) {
  const pick = (s: number, k: number, max: number) => Math.floor(u(seed, p, s, k) * (max + 1))
  const H = horizon ?? (p % 100 === 98 ? 60 : p % 100 === 99 ? 400 : 60 + pick(10, 22, 340))
  const grace_days = grace ?? 1 + pick(10, 23, 19)
  const n = 1 + pick(10, 0, 6), m = Math.max(p % 4 === 0 ? 1 : 0, pick(10, 1, 4))
  const limit = pick(10, 2, 15000)
  const drawn = pick(10, 24, 3) === 0 ? limit + 1 + pick(10, 12, 5000) : pick(10, 12, limit)
  const company: Company = {
    name: 'Example ' + p, sector: 'Synthetic', currency: 'USD',
    start_day: pick(10, 3, 364), revenue_per_day: 100 + pick(10, 4, 2300),
    season: Array.from({length: 12}, (_, i) => (4 + pick(11, i, 12)) / 10),
    cash: pick(10, 5, 45000),
    customers: Array.from({length: n}, (_, i) => ({
      id: 'c' + i, name: 'Example buyer ' + i, share: 1 + pick(12, 3*i, 99),
      pays_in_days: pick(12, 3*i+1, 150), crowd: pick(12, 3*i+2, 4) === 0
    })),
    suppliers: Array.from({length: m}, (_, i) => ({
      id: 's' + i, name: 'Example supplier ' + i, cost_rate: pick(13, 5*i, p % 10 ? 17 : 50) / 100,
      paid_in_days: pick(13, 5*i+1, 150), stops_share: pick(13, 5*i+2, 10) / 10,
      buffer_days: pick(13, 5*i+3, 21), replace_days: pick(13, 5*i+4, 60)
    })),
    other_variable_rate: pick(10, 6, 24) / 100, payroll_month: pick(10, 7, 19000),
    rent_month: pick(10, 8, 4000), other_fixed_month: pick(10, 9, 2500),
    owner_month: pick(10, 10, 2500),
    loans: Array.from({length: pick(10, 11, 2)}, (_, i) => ({
      id: 'l' + i, balance: pick(14, 3*i, 30000), payment_month: pick(14, 3*i+1, 2000),
      months_left: pick(14, 3*i+2, 15)
    })),
    line: { limit, drawn, rate_year: pick(10, 13, 25) / 100 },
    can_cut: {payroll: pick(10, 14, 40)/100, other: pick(10, 15, 80)/100, lag_days: pick(10, 16, 40)},
    insurance: {
      credit_cover: pick(10, 17, 10)/10, interruption_cover: pick(10, 18, 10)/10,
      interruption_wait_days: pick(10, 19, 15), cyber_cover: pick(10, 20, 10)/10
    }
  }
  const types: EventType[] = ['customer_lost', 'customer_late', 'demand_fall', 'input_price', 'cyberattack',
    'key_person', 'credit_cut', 'rates_up', 'premises_stop', 'lawsuit', 'channel_closed', 'staff_cost', 'currency']
  if (m) types.push('supplier_fails')
  const events = Array.from({length: pick(10, 21, 22)}, (_, i): Event => {
    const j = i * 6, type = types[pick(15, j, types.length-1)]
    let target: string | null = null
    if (type.startsWith('customer')) target = 'c' + pick(15, j+1, n-1)
    if (type === 'channel_closed') target = 'web'
    if (type === 'supplier_fails' || (type === 'input_price' && m && pick(15, j+1, m) < m))
      target = 's' + pick(15, j+1, m-1)
    const scale = type === 'customer_late' ? 150 : type === 'rates_up' ? 0.08 :
      ['cyberattack', 'key_person', 'premises_stop', 'lawsuit'].includes(type) ? 16 : 1
    return {type, target, day: pick(15, j+2, H-1), size: scale * pick(15, j+3, 100) / 100,
      duration: pick(15, j+4, 100), share: pick(15, j+5, 10) / 10}
  })
  // Stratify overlaps so they exercise the ledger even on short horizons.
  const day = pick(17, 0, Math.floor(H / 3))
  if (p % 4 === 0) {
    const target = 's' + pick(17, 1, m - 1)
    events.push({type: 'supplier_fails', target, day, size: 0, duration: 25 + pick(17, 2, 40), share: 0},
      {type: 'supplier_fails', target, day: day + pick(17, 3, 10), size: 0, duration: 35, share: 0})
  } else if (p % 4 === 1) {
    const target = 'c' + pick(17, 1, n - 1)
    events.push({type: 'customer_late', target, day, size: 0.5 + pick(17, 2, 100), duration: 20, share: 0},
      {type: 'customer_late', target, day, size: 1 + pick(17, 3, 60), duration: 35, share: 0})
  } else if (p % 4 === 2) {
    events.push({type: 'cyberattack', target: null, day, size: pick(17, 1, 5), duration: 25, share: 0.6},
      {type: 'premises_stop', target: null, day, size: pick(17, 2, 6), duration: 30, share: 0.3},
      {type: 'lawsuit', target: null, day, size: pick(17, 3, 6), duration: 0, share: 0})
  }
  const opts: {grace_days: number; keep_going?: boolean} = {grace_days}
  if (seed === 7 || seed === 8 || seed === 9) {
    // The old generator wrote an unused size. Its cuts always closed the line.
    for (const e of events) if (e.type === 'credit_cut') e.size = 1
  } else {
    // One of every pair continues, alternating within each overlap stratum.
    opts.keep_going = p % 2 === Math.floor(p / 4) % 2
    for (const [i, buyer] of company.customers.entries()) {
      // Binary fractions keep the total at or below one even after rounding.
      buyer.payroll_share = pick(19, 3*i, Math.floor(256 / n)) / 256
      if (i === 0 && p % 100 === 0) buyer.pays_in_days = -180
      else if (pick(19, 3*i+1, 3) === 0) buyer.pays_in_days = -1 - pick(19, 3*i+2, 179)
    }
    for (const [i, supplier] of company.suppliers.entries()) {
      supplier.stock_days = i === 0 && p % 100 === 0 ? 365 : pick(20, i, 365)
    }
    company.can_cut.notice_days = pick(21, 0, 120)
    company.grow_costs = pick(21, 1, 100) / 100
    company.tax_month = pick(21, 2, 3000)
    company.insurance.credit_wait_days = pick(21, 3, 120)
    company.insurance.cyber_interruption_cover = pick(21, 4, 10) / 10
    company.scheduled = Array.from({length: 1 + pick(21, 5, 5)}, (_, i) => ({
      day: i < 2 ? day : pick(22, 2*i, H + 10), amount: pick(22, 2*i+1, 5000)
    }))
    if (p % 4 === 3) {
      events.push({type: 'credit_cut', target: null, day, size: (1 + pick(23, 0, 98)) / 100,
        duration: 0, share: 0}, {type: 'customer_lost', target: 'c' + pick(23, 1, n-1),
        day, size: pick(23, 2, 100) / 100, duration: 0, share: 0})
    }
    for (const [i, e] of events.entries()) if (e.type === 'customer_lost') {
      e.regain = pick(24, 2*i, 100) / 100
      e.regain_days = pick(24, 2*i+1, 150)
    }
  }
  const salesPath = Array.from({length: Math.ceil(H / 30.4375)}, (_, i) => (60 + pick(16, i, 80)) / 100)
  return {company, events, salesPath, H, opts}
}

export function crossCase(seed: number, p: number) {
  const input = randomCase(seed, p)
  const {company, events, salesPath, H, opts} = input
  const output = simulate(company, events, salesPath, H, opts)
  return {company, events, sales_path: salesPath, opts: {H, ...opts},
    result: {...output, cash: Array.from(output.cash), drawn: Array.from(output.drawn)}}
}

export function stressCase(seed: number, p: number, source: readonly BlowSpec[]) {
  const {company, H, opts: simulation} = randomCase(seed, p, 365)
  const random = (k: number) => u(seed, p, 18, k)
  const types: EventType[][] = [
    ['customer_lost', 'customer_late', 'demand_fall', 'lawsuit'],
    ['input_price', 'supplier_fails', 'currency', 'staff_cost', 'key_person'],
    ['credit_cut', 'rates_up', 'channel_closed', 'cyberattack', 'lawsuit'],
    ['premises_stop', 'demand_fall', 'customer_late', 'cyberattack', 'key_person'],
    ['customer_lost', 'supplier_fails', 'input_price', 'channel_closed', 'staff_cost'],
    ['credit_cut', 'demand_fall', 'premises_stop', 'cyberattack', 'lawsuit']
  ]
  const selected = types[p % types.length]
  const library = selected.map((type, i) => {
    const spec = source.find(b => b.type === type)
    if (!spec) throw new Error('Missing example blow: ' + type)
    const links = Object.entries(spec.travels_with ?? {}).filter(([b]) => selected.includes(b as EventType))
    return {...spec, r: 0.3 + random(i), travels_with: Object.fromEntries(links)}
  })
  // Keep reverse small and sample solvent firms close enough to failure to test why.
  company.customers = company.customers.slice(0, 2)
  company.customers[0].crowd = false
  company.customers[0].share += 10
  company.suppliers = company.suppliers.slice(0, 1)
  if (company.suppliers.length) company.suppliers[0].cost_rate = 0.1 + 0.15 * random(6)
  const revenue = company.revenue_per_day
  const margin = 1 - company.other_variable_rate - (company.suppliers[0]?.cost_rate ?? 0)
  company.payroll_month = Math.round(30 * revenue * margin * (0.35 + random(7) / 4))
  company.rent_month = Math.round(3 * revenue)
  company.other_fixed_month = Math.round(2 * revenue)
  company.owner_month = Math.round(revenue * random(8))
  company.cash = Math.round(revenue * (6 + 28 * random(9)))
  const context = {channels: [{id: 'web', name: 'Web', share: 0.2 + 0.6 * random(10)}],
    systems_share: random(11), premises_share: random(12), key_person_share: random(13)}
  const opts = {H, ...simulation, paths: 200, seed}
  const options = {...opts, library}
  const sample = createSampler(buildBlows(company, context, library), H, seed)
  const run = createRunner(company, H, opts)
  const break_days: (number | null)[] = [], blows: Event[][] = []
  for (let path = 0; path < opts.paths; path++) {
    const {events, salesPath} = sample(path)
    break_days.push(run(events, salesPath).broke)
    blows.push(events.slice())
  }
  return {company, context, library, opts,
    stress: {...stress(company, context, options), break_days, blows},
    reverse: reverse(company, context, options), why: why(company, context, options)}
}

function stringify(cases: unknown) {
  return JSON.stringify(cases, (_, value) => value instanceof Float64Array ? Array.from(value) : value)
}

function main(args: string[]) {
  const [file, second, third] = args
  const generate = file === '--random' || file === '--random-stress'
  if (generate && args.length === 3) {
    const count = Number(second), seed = Number(third)
    checkInt(count, 'count')
    checkInt(seed, 'seed')
    const dir = new URL('./tests/cross/', import.meta.url)
    mkdirSync(dir, {recursive: true})
    const library = file === '--random-stress'
      ? JSON.parse(readFileSync(new URL('./tests/fixtures/blows.json', import.meta.url), 'utf8')) : null
    const cases = Array.from({length: count}, (_, p) => library ? stressCase(seed, p, library) : crossCase(seed, p))
    const prefix = library ? 'ts_stress_' : 'ts_'
    writeFileSync(new URL(prefix + seed + '.json', dir), stringify(cases) + '\n')
  } else if (!generate && args.length === 2) {
    const load = (path: string) => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
    console.log(JSON.stringify(daily(load(file), load(second))))
  } else throw new Error('Usage: node engine/cli.ts company.json events.json | --random N seed | --random-stress N seed')
}

if (import.meta.main) main(process.argv.slice(2))
