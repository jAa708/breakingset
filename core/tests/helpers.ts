import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Company, Context } from '../src/types.ts'
import { loadSales } from '../src/sales.ts'
import type { StressResult } from '../src/types.ts'
import { u } from '../../engine/src/rng.ts'

/** Every sentence of a result, with the path that leads to it. */
export function sentences(r: StressResult): [string, string][] {
  const out: [string, string][] = [], walk = (v: unknown, p: string) => { if (typeof v === 'string') out.push([p, v]); else if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) for (const [k, x] of Object.entries(v)) if (k !== 'publisher' && k !== 'url' && k !== 'geography') walk(x, `${p}.${k}`) }
  walk(r, ''); return out
}
const root = fileURLToPath(new URL('../../', import.meta.url))
export const json = (p: string): any => JSON.parse(readFileSync(root + p, 'utf8'))
export const text = (p: string): string => readFileSync(root + p, 'utf8')
export const sales = loadSales(text('data/sales/library.json'))
export const EXAMPLES: { file: string; company: Company; context: Context; about: any }[] = json('data/examples/index.json').examples.map((e: any) => ({ file: e.file, ...json('data/examples/' + e.file) }))
export const example = (name: string) => EXAMPLES.find((e) => e.file === name + '.json')!

/** Invented companies with several customers and suppliers. The same seed gives the same company. */
export function company(seed: number): { company: Company; context: Context } {
  let k = 0
  const r = (a: number, b: number) => a + (b - a) * u(seed, 1, 9, k++), pick = <T>(xs: T[]) => xs[Math.floor(r(0, xs.length))]
  const rev = Math.round(r(400, 30000)), m = rev * 30.4375, nc = Math.floor(r(1, 4)), ns = Math.floor(r(1, 4)), big = Array.from({ length: nc }, () => r(0.06, 0.3)), named = big.reduce((a, b) => a + b, 0)
  const inputs = r(0.2, 0.6), parts = Array.from({ length: ns }, () => r(0.5, 1)), all = parts.reduce((a, b) => a + b, 0), other = r(0.02, 0.1), room = 1 - inputs - other - r(-0.01, 0.12)
  const suppliers = parts.map((p, i) => ({ id: 's' + i, name: 'Supplier ' + i, cost_rate: inputs * p / all, paid_in_days: Math.floor(r(0, 50)), stops_share: r(0, 1) < 0.6 ? r(0.1, 0.7) : 0, buffer_days: Math.floor(r(0, 40)), replace_days: Math.floor(r(5, 90)) }))
  const c: Company = {
    name: 'Company ' + seed, sector: pick(['food', 'retail', 'software', 'manufacturing', 'transport', 'professional services']), currency: pick(['EUR', 'USD', 'INR', 'COP', 'GBP']), start_day: Math.floor(r(0, 365)), revenue_per_day: rev, season: Array.from({ length: 12 }, () => r(0.7, 1.3)),
    cash: rev * r(5, 70), customers: [...big.map((share, i) => ({ id: 'c' + i, name: 'Customer ' + i, share, pays_in_days: Math.floor(r(0, 90)), crowd: false })), { id: 'many', name: 'Many', share: 1 - named, pays_in_days: Math.floor(r(0, 30)), crowd: true }],
    suppliers, other_variable_rate: other, payroll_month: m * room * 0.6, rent_month: m * room * 0.15, other_fixed_month: m * room * 0.2, owner_month: m * room * 0.05,
    loans: r(0, 1) < 0.4 ? [{ id: 'loan', balance: m, payment_month: m * r(0.01, 0.05), months_left: Math.floor(r(4, 40)) }] : [], line: r(0, 1) < 0.5 ? { limit: rev * r(3, 25), drawn: r(0, 1) < 0.3 ? rev * 2 : 0, rate_year: r(0.06, 0.2) } : { limit: 0, drawn: 0, rate_year: 0.1 },
    can_cut: { payroll: r(0, 0.3), other: r(0, 0.4), lag_days: Math.floor(r(1, 45)) }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 },
  }
  return { company: c, context: { people: Math.floor(r(2, 90)), systems_share: r(0.1, 1), key_person_share: r(0.1, 0.5), premises_share: r(0.1, 1), ...(r(0, 1) < 0.4 ? { imports_share: r(0.1, 0.8) } : {}), ...(r(0, 1) < 0.3 ? { channels: [{ id: 'web', name: 'The web', share: r(0.1, 0.8) }] } : {}) } }
}
export const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b))
/** The rows of core as a library for the engine, one entry per kind, only when a kind has equal rows for every target. */
export function engineLibrary(rows: readonly any[], bad = false) {
  const kinds = new Map<string, any>()
  for (const b of rows) {
    const spec = { type: b.type, r: b.in_years && !b.off ? b.r : 0, size: b.size, duration: b.duration, share: bad ? b.bad_share : b.share, travels_with: {} as Record<string, number> }
    for (const l of b.links) if (l.in_years) spec.travels_with[rows[l.to].type] = l.s
    if (!kinds.has(b.id)) kinds.set(b.id, spec)
  }
  return [...kinds.values()]
}
