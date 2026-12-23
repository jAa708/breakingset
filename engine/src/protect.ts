import { checkIds, checkNumber, validateOptions } from './types.ts'
import type { BlowSpec, Company, Context, Options, Progress } from './types.ts'
import { buildBlows, createPlanSampler, createSampler, normalizeBlow, type Path } from './blows.ts'
import { createRunner } from './simulate.ts'
import { feeRange } from './fees.ts'

export interface ProtectionState {
  company: Company
  context: Context
  blows: BlowSpec[]
}

export interface Change {
  path: string
  op: 'set' | 'add' | 'multiply'
  value: number
}

export type ProtectionLevel = { cost: number; one_off?: number; name?: string } & (
  | { changes: readonly Change[]; apply?: never }
  | { apply: (state: ProtectionState) => void | ProtectionState; phase?: 'company' | 'blows'; changes?: never }
)

export interface Protection {
  id: string
  name?: string
  levels: readonly ProtectionLevel[]
}

export interface ProtectOptions extends Options {
  target?: number
  budget?: number
}

export interface Plan {
  cost: number
  survival: number
  levels: number[] // Zero skips this group. Positive levels are one-based.
}

export interface ProtectResult {
  frontier: Plan[]
  best: Plan | null
  evaluated: number
}

function checkGroups(groups: readonly Protection[]): number {
  checkIds(groups)
  let count = 1
  for (const { id, levels } of groups) {
    if (!Array.isArray(levels)) throw new Error('Invalid protection group: ' + id)
    count *= levels.length + 1
    for (const level of levels) {
      checkNumber(level.cost, 'yearly cost')
      if (level.one_off !== undefined) checkNumber(level.one_off, 'one-off cost')
      if (typeof level.apply === 'function') {
        if (level.changes !== undefined) throw new Error('Specify either changes or apply')
        if (level.phase !== undefined && level.phase !== 'company' && level.phase !== 'blows')
          throw new Error('Unknown protection phase')
        continue
      }
      if (!Array.isArray(level.changes)) throw new Error('Missing protection changes')
      for (const { path, op, value } of level.changes) {
        // Payment terms can be negative for customers paying in advance.
        const advance = typeof value === 'number' && /^company\.customers\.\d+\.pays_in_days$/.test(path)
        checkNumber(advance ? Math.abs(value) : value, path)
        if (!['set', 'add', 'multiply'].includes(op)) throw new Error('Invalid operation: ' + op)
      }
    }
  }
  return count
}

function defaultField(state: ProtectionState, path: string) {
  switch (path) {
    case 'company.tax_month': case 'company.grow_costs': case 'blows.customer_lost.regain': return 0
    case 'company.can_cut.notice_days': return 60
    case 'company.insurance.credit_wait_days': return 90
    case 'company.insurance.cyber_interruption_cover': return state.company.insurance.interruption_cover
    case 'blows.customer_lost.regain_days': return 365
  }
  if (/^company\.(customers\.\d+\.payroll_share|suppliers\.\d+\.stock_days)$/.test(path)) return 0
}

function changeField(state: ProtectionState, change: Change): void {
  const { path, op, value } = change
  const fields = path.split('.')
  const root = fields.shift()
  const bad = () => new Error('Unknown numeric protection field: ' + path)
  let targets: unknown[]
  if (root === 'company' || root === 'context') targets = [state[root]]
  else if (root === 'blows') {
    const type = fields.shift()
    targets = state.blows.filter(b => b.type === type)
  } else throw bad()
  const key = fields.pop()
  if (!key || !targets.length) throw bad()
  // Only traverse the caller's data, never inherited properties.
  for (let object of targets) {
    for (const field of fields) {
      if (!object || typeof object !== 'object' || !Object.hasOwn(object, field)) throw bad()
      object = (object as Record<string, unknown>)[field]
    }
    if (!object || typeof object !== 'object' || (Array.isArray(object) && !/^\d+$/.test(key))) throw bad()
    const record = object as Record<string, number>
    if (!Object.hasOwn(record, key) || record[key] === undefined) {
      const fallback = defaultField(state, path)
      const optional = object === state.context && ['systems_share', 'key_person_share', 'premises_share'].includes(key)
      if (fallback !== undefined) record[key] = fallback
      else if (!optional || op !== 'set') throw bad()
    } else if (typeof record[key] !== 'number') {
      throw bad()
    }
    record[key] = op === 'set' ? value : op === 'add' ? record[key] + value : record[key] * value
  }
}

function checkTargets(required: Set<string>, after: {id: string}[], kind: string) {
  const ids = new Set(after.map(item => item.id))
  for (const id of required) {
    if (!ids.has(id)) throw new Error('Missing ' + kind + ' ID in protection: ' + id)
  }
}

function makeLayout(state: ProtectionState) {
  const original = buildBlows(state.company, state.context, state.blows)
  const customers = new Set<string>(), suppliers = new Set<string>()
  const channels = new Set(state.context.channels?.map(c => c.id))
  for (const b of original) {
    if (b.type === 'customer_lost' || b.type === 'customer_late') customers.add(b.target!)
    if (b.type === 'supplier_fails' || b.type === 'input_price') suppliers.add(b.target!)
  }
  function order(updated: ProtectionState) {
    if (updated === state) return original
    if (updated.blows.length !== state.blows.length ||
        updated.blows.some((b, i) => b.type !== state.blows[i].type))
      throw new Error('Preserve library rows and set the rate to zero to disable a blow')
    checkTargets(customers, updated.company.customers, 'customer')
    checkTargets(suppliers, updated.company.suppliers, 'supplier')
    for (const channel of updated.context.channels ?? []) {
      if (!channels.has(channel.id)) throw new Error('Unknown channel ID in protection: ' + channel.id)
    }
    checkTargets(channels, updated.context.channels ?? [], 'channel')
    // New buyers and suppliers change the books but receive no new streams.
    return buildBlows(updated.company, updated.context, updated.blows, state)
  }
  return { order, original }
}

// Compare selected entries in input order, skipping the zero (omitted) levels.
function winsTie(cost: number, levels: number[], other: Plan): boolean {
  if (cost !== other.cost) return cost < other.cost
  let difference = 0, first = 0
  for (let i = 0; i < levels.length; i++) {
    const a = levels[i], b = other.levels[i]
    difference += Number(a > 0) - Number(b > 0)
    if (!first && a !== b) first = !a ? 1 : !b ? -1 : a - b
  }
  return (difference || first) < 0
}

function better(plan: Plan, other: Plan | undefined): boolean {
  return !other || plan.survival > other.survival ||
    (plan.survival === other.survival && winsTie(plan.cost, plan.levels, other))
}

function applyPlan(base: ProtectionState, selected: ProtectionLevel[]) {
  if (!selected.length) return base
  let state = structuredClone(base)
  // Resolve company and context changes before editing the library.
  for (const phase of ['company', 'blows']) {
    for (const level of selected) {
      if (level.apply) {
        if ((level.phase ?? 'company') !== phase) continue
        const updated = level.apply(state)
        if (updated) state = updated
      } else {
        for (const change of level.changes) {
          if (change.path.startsWith('blows.') === (phase === 'blows')) changeField(state, change)
        }
      }
    }
  }
  return state
}

// When groups change separate risks, each level always produces the same rows.
// Cache those rows lazily so unaffordable levels are never applied.
function independentBlows(groups: readonly Protection[], base: ProtectionState,
                          layout: ReturnType<typeof makeLayout>) {
  const owners = new Map<string, Protection>()
  const rows = new Map<ProtectionLevel, number[]>()
  for (const group of groups) {
    for (const level of group.levels) {
      if (!level.changes) return
      const types = new Set<string>()
      for (const {path} of level.changes) {
        const [root, type] = path.split('.')
        if (root !== 'blows' || (owners.has(type) && owners.get(type) !== group)) return
        owners.set(type, group)
        types.add(type)
      }
      rows.set(level, layout.original.flatMap((b, i) => types.has(b.type) ? [i] : []))
    }
  }
  const cache = new Map<ProtectionLevel, typeof layout.original>()
  return (selected: ProtectionLevel[]) => {
    const blows = layout.original.slice()
    for (const level of selected) {
      let changed = cache.get(level)
      if (!changed) {
        changed = layout.order(applyPlan(base, [level]))
        cache.set(level, changed)
      }
      for (const i of rows.get(level)!) blows[i] = changed[i]
    }
    return blows
  }
}

function* search(
  company: Company, context: Context, groups: readonly Protection[], options: ProtectOptions, exhaustive: boolean
): Generator<Progress, ProtectResult, void> {
  validateOptions(options)
  const { paths = 2000, seed = 1, H = 365, target } = options
  if (target !== undefined) checkNumber(target, 'target', 1)
  const count = checkGroups(groups)
  if (exhaustive && count > 4096) throw new RangeError('exact supports at most 4096 plans')
  // Callers may reuse one set of quantiles for several unrelated risks.
  const blows = (options.library ?? []).map(row => structuredClone(normalizeBlow(row)))
  const base = { company, context, blows }
  const layout = makeLayout(base)
  const combine = exhaustive ? undefined : independentBlows(groups, base, layout)
  const prices = groups.map(g => [0, ...g.levels.map(level => level.cost + (level.one_off ?? 0))])
  const budget = options.budget ?? prices.reduce((sum, row) => sum + Math.max(...row), 0)
  checkNumber(budget, 'budget')
  const caps = budget === 0 ? [0] : Array.from({length: 13}, (_, i) =>
    i === 12 ? budget : budget <= Number.MAX_VALUE / 12 ? budget * i / 12 : budget / 12 * i)
  const winners: Plan[] = []
  const scores = new Map<string, Plan | null>()
  const total = Math.min(Number.MAX_SAFE_INTEGER, count * paths)
  const sampler = exhaustive ? undefined : createPlanSampler(layout.original.length, H, seed, paths, options.salesPath)
  type Quote = { id: number; low: number; high: number; win: boolean; next?: Quote }
  type LocalPath = Path & { quotes?: Quote }
  const terms = new Map<string, number>()
  const trace = { flow: new Float64Array(H), rates: new Float64Array(H), staff: new Float64Array(H),
    freeze: Infinity, valid: true }
  const maxFee = budget + (options.protection_yearly ?? 0)
  let lastTerms = -1
  let run: ReturnType<typeof createRunner>
  let certain: ReturnType<typeof feeRange>
  // Probe known failures first. If even winning every remaining path cannot
  // improve any affordable budget, the candidate can be discarded exactly.
  const order = Uint32Array.from({length: paths}, (_, i) => i)
  const failures = new WeakMap<Plan, Uint8Array>()
  const frequency = new Uint32Array(paths)
  let improving = false
  let skipped = 0

  function* evaluate(levels: number[], cap: number): Generator<Progress, Plan | null, void> {
    let cost = 0
    for (let i = 0; i < levels.length; i++) cost += prices[i][levels[i]]
    const key = cost <= cap ? levels.join(',') : ''
    const cached = scores.get(key)
    if (cached !== undefined || cost > cap) {
      if (++skipped % 32 === 0) yield { done: scores.size * paths, total }
      return cached ?? null
    }
    checkNumber(cost, 'plan cost')
    const selected: ProtectionLevel[] = []
    let annual = options.protection_yearly ?? 0, once = options.protection_one_off ?? 0
    for (let i = 0; i < groups.length; i++) {
      if (!levels[i]) continue
      const level = groups[i].levels[levels[i] - 1]
      annual += level.cost
      once += level.one_off ?? 0
      selected.push(level)
    }
    const state = combine ? base : applyPlan(base, selected)
    const blows = combine ? combine(selected) : layout.order(state)
    const sample = sampler ? sampler(blows) : createSampler(blows, H, seed, undefined, options.salesPath)
    const opts = {...options, protection_yearly: annual, protection_one_off: once}
    const signature = JSON.stringify([state.company, once])
    const id = terms.get(signature) ?? terms.size
    terms.set(signature, id)
    if (exhaustive || id !== lastTerms) {
      run = createRunner(state.company, H, opts, false, exhaustive ? undefined : trace)
      certain = feeRange(state.company, H, opts, trace)
      lastTerms = id
    } else checkNumber(annual, 'protection_yearly')
    let allowed = paths
    if (improving) {
      const winner = winners[caps.findIndex(b => b >= cost)]
      // A candidate preferred on a tie needs only to match the incumbent.
      allowed -= Math.round(winner.survival * paths) + (winsTie(cost, levels, winner) ? 0 : 1)
    }
    const lost = exhaustive ? undefined : new Uint8Array(paths)
    let wins = 0
    for (let j = 0; j < paths; j++) {
      const p = order[j]
      const path: LocalPath = sample(p)
      let win: boolean
      if (exhaustive) win = run(path.events, path.salesPath).broke === null
      else {
        const known = path.quotes
        let hit = known, depth = 0
        while (hit && (hit.id !== id || annual < hit.low || annual > hit.high)) {
          hit = hit.next
          depth++
        }
        if (!hit) {
          const {broke} = run(path.events, path.salesPath, annual)
          win = broke === null
          const stop = broke === null ? H : broke + (options.grace_days ?? 10)
          let low = 0, high = Math.max(annual, maxFee)
          if (!certain(low, high, stop, win)) {
            const span = maxFee / 10
            low = Math.max(0, annual - span)
            high = annual + span
            if (!certain(low, high, stop, win)) low = high = annual
          }
          path.quotes = {id, low, high, win, next: depth < 32 ? known : undefined}
        } else win = hit.win
      }
      if (win) wins++
      else if (lost) {
        lost[p] = 1
        frequency[p]++
        if (j + 1 - wins > allowed) {
          scores.set(key, null)
          yield {done: scores.size * paths, total}
          return null
        }
      }
      if ((j + 1) % 16 === 0 || j + 1 === paths) yield { done: scores.size * paths + j + 1, total }
    }
    const plan = { levels, cost, survival: wins / paths }
    scores.set(key, plan)
    for (let i = 0; i < caps.length; i++) {
      if (cost <= caps[i] && better(plan, winners[i])) {
        if (lost) failures.set(plan, lost)
        winners[i] = plan
      }
    }
    return plan
  }

  if (exhaustive) {
    for (let code = 0; code < count; code++) {
      let n = code
      const levels = groups.map(g => {
        const radix = g.levels.length + 1
        const k = n % radix
        n = Math.floor(n / radix)
        return k
      })
      yield* evaluate(levels, budget)
    }
  } else {
    const zero = (yield* evaluate(groups.map(() => 0), budget))!
    // Build one greedy solution per cap. A free gain outranks a paid one.
    for (const cap of caps) {
      let current = zero
      while (current.survival < 1) {
        let next: Plan | undefined
        let ratio = 0
        for (let i = 0; i < groups.length; i++) {
          for (let k = 1; k < prices[i].length; k++) {
            const extra = prices[i][k] - prices[i][current.levels[i]]
            if (extra < 0 || k === current.levels[i]) continue
            const plan = yield* evaluate(current.levels.with(i, k), cap)
            if (!plan) continue
            // Count paths before comparing gains so division cannot break a tie.
            const saved = Math.round(plan.survival * paths) - Math.round(current.survival * paths)
            if (saved < 1) continue
            const gain = extra === 0 ? Infinity : saved / extra
            if (gain > ratio || (gain === ratio && better(plan, next))) {
              next = plan
              ratio = gain
            }
          }
        }
        if (!next) break
        current = next
      }
    }

    // A cheap winner can lead to a better plan at a higher budget even when
    // another plan already wins there. Explore each winner up to the full budget.
    improving = true
    const expanded = new Set<Plan>()
    for (;;) {
      const current = winners.findLast(plan => !expanded.has(plan))
      if (!current) break
      expanded.add(current)
      const failed = failures.get(current)!
      order.sort((a, b) => failed[b] - failed[a] || frequency[b] - frequency[a])
      const levels = current.levels
      for (let i = 0; i < groups.length; i++) {
        for (let k = 0; k < prices[i].length; k++) {
          if (k === levels[i]) continue
          const changed = levels.with(i, k)
          yield* evaluate(changed, budget)
          // Two downgrades can also keep every survivor at a lower price.
          for (let j = i + 1; j < groups.length; j++) {
            for (let h = 0; h < prices[j].length; h++) {
              if (h === levels[j]) continue
              yield* evaluate(changed.with(j, h), budget)
            }
          }
        }
      }
    }
  }
  const frontier = winners.filter((plan, i) => !i || plan.survival > winners[i - 1].survival)
  const best = target === undefined ? frontier.at(-1)! : frontier.find(plan => plan.survival >= target) ?? null
  return { frontier, best, evaluated: scores.size }
}

export function protectSteps(
  company: Company, context: Context, protections: readonly Protection[], options: ProtectOptions = {}
) {
  return search(company, context, protections, options, false)
}

function finish(steps: Generator<Progress, ProtectResult, void>): ProtectResult {
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

export function protect(
  company: Company, context: Context, protections: readonly Protection[], options: ProtectOptions = {}
) {
  return finish(protectSteps(company, context, protections, options))
}

export function exact(
  company: Company, context: Context, protections: readonly Protection[], options: ProtectOptions = {}
) {
  return finish(search(company, context, protections, options, true))
}
