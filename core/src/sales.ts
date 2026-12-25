// Monthly sales of the random years: stretches that real businesses lived. A typed-array version of the reference file of the research
// (modelo_ventas.js); tests/sales.test.ts checks that both give the same neighbours and the same multipliers.

import { u, z } from '../../engine/src/rng.ts'
import type { Company, SalesHistory, SalesLibrary } from './types.ts'
import SECTORS from '../../data/sales/sectors.json' with { type: 'json' }
import MONEY from '../../data/protections.json' with { type: 'json' }

// The exam of the research was run with the 200 nearest. In its first round 400 lost 0.3 % more and gave the same share of bad years (3.6 against 3.7 % real),
// and twice as many different years: that is why 400 (data/README.md).
const MONTHS = 12, K = 400
interface Shelf { n: number; paths: Uint8Array; traits: Uint8Array; source: Uint8Array }
interface Loaded extends SalesLibrary {
  horizon: number; normal: Shelf; crisis: Shelf; decode: Float64Array
  mean: Record<string, number>; sd: Record<string, number>; clip: number; levels: number; v24: { a: number; b: number }; presets: Record<string, Traits>
}
export interface Traits { gr: number; g3: number; v24: number }

function bytes(s: string): Uint8Array {
  const raw = atob(s), out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/** From the text or the parsed object of data/sales/library.json. */
export function loadSales(input: string | object): SalesLibrary {
  const J = (typeof input === 'string' ? JSON.parse(input) : input) as any
  if (!J?.normal?.paths || J.horizon !== 24) throw new TypeError('This is not the library of sales')
  const shelf = (L: any): Shelf => {
    const s = { n: L.n, paths: bytes(L.paths), traits: bytes(L.traits), source: bytes(L.source) }
    if (s.paths.length !== s.n * J.horizon || s.traits.length !== s.n * 3 || s.source.length !== s.n) throw new TypeError('The library of sales is not complete')
    return s
  }
  const decode = new Float64Array(256)
  for (let c = 1; c < 256; c++) decode[c] = J.multiplier.low * Math.exp((c - 1) / J.multiplier.levels * Math.log(J.multiplier.high / J.multiplier.low))
  const normal = shelf(J.normal), crisis = shelf(J.crisis)
  return { kind: 'paths', n: normal.n, n_crisis: crisis.n, horizon: J.horizon, normal, crisis, decode, mean: J.mean, sd: J.sd, clip: J.clip, levels: J.trait_levels, v24: J.v24_from_v12, presets: J.presets } as Loaded
}

const ok = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x)
const clip = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
function mean(a: (number | null)[]): number { let s = 0, n = 0; for (const x of a) if (ok(x)) { s += x; n++ } return s / n }
function deviation(a: (number | null)[]): number { const m = mean(a); let s = 0, n = 0; for (const x of a) if (ok(x)) { s += (x - m) ** 2; n++ } return Math.sqrt(s / n) }

/** The three traits of a history (specification of the model, step 1). */
export function traitsOf(lib: SalesLibrary, h: SalesHistory): Traits & { level: number } {
  const L = lib as Loaded
  const y1 = h.values.slice(-12), y0 = h.values.length >= 24 ? h.values.slice(-24, -12) : []
  if (y1.length < 12 || y1.filter(ok).length < 6 || !(mean(y1) > 0)) throw new RangeError('At least 12 months of sales are needed, with six known')
  const level = mean(y1), f = 0.02 * level, or = (v: number, usual: number) => Number.isFinite(v) ? v : usual, up = (x: number | null) => ok(x) ? Math.max(x, f) : null
  const gr = Math.log(clip(mean(y1.slice(-3)) / level, 0.05, 20))
  let g3 = L.mean.g3, v24: number
  if (y0.filter(ok).length >= 11) {
    g3 = Math.log(clip(mean(y1.slice(-3)) / Math.max(mean(y0.slice(-3)), f), 0.05, 20))
    v24 = deviation(y1.map((x, i) => ok(x) && ok(y0[i]) ? clip(Math.log(up(x)! / up(y0[i])!), -2, 2) : null))
  } else {
    const s = y1.map((x) => ok(x) ? Math.log(up(x)! / level) : null), d: (number | null)[] = []
    for (let i = 1; i < 12; i++) d.push(ok(s[i]) && ok(s[i - 1]) ? s[i]! - s[i - 1]! : null)
    v24 = Math.exp(L.v24.a + L.v24.b * Math.log(Math.max(0.01, deviation(d) / Math.SQRT2)))
  }
  // months that nobody typed: a trait that cannot be worked out is the usual one
  return { gr: or(gr, L.mean.gr), g3: or(g3, L.mean.g3), v24: or(v24, L.mean.v24), level }
}

/** The k stretches closest to these traits; ties go to the lower position. */
export function nearest(lib: SalesLibrary, t: Traits, k: number, crisisSource?: number): Uint32Array {
  const L = lib as Loaded, B = crisisSource === undefined ? L.normal : L.crisis
  const q = (['gr', 'g3', 'v24'] as const).map((key) => Math.floor((clip((t[key] - L.mean[key]) / L.sd[key], -L.clip, L.clip) + L.clip) / (2 * L.clip) * L.levels + 0.5))
  const keys: number[] = []
  // distance (under 2^18) and position packed in one number: sorting numbers is much faster than sorting pairs
  for (let i = 0; i < B.n; i++) {
    if (crisisSource !== undefined && B.source[i] !== crisisSource) continue
    const a = B.traits[3 * i] - q[0], b = B.traits[3 * i + 1] - q[1], c = B.traits[3 * i + 2] - q[2]
    keys.push((a * a + b * b + c * c) * 65536 + i)
  }
  return Uint32Array.from(Float64Array.from(keys).sort().subarray(0, k), (x) => x % 65536)
}

/** Shape of the year from the company's own history: 12 weights, January first. */
export function seasonOf(h: SalesHistory, common: number[]): number[] {
  const y1 = h.values.slice(-12), level = mean(y1), out = new Array<number>(12)
  for (let i = 0; i < 12; i++) {
    const m = (h.month + i) % 12                       // y1[0] is the month after the last one, a year ago
    out[m] = Math.max(0.05, 0.75 * (ok(y1[i]) ? y1[i]! / level : common[m]) + 0.25 * common[m])
  }
  const s = out.reduce((a, b) => a + b, 0) / 12
  return out.map((x) => x / s)
}

/** F11. The pace of the last twelve months, by a line through their logarithms: what a month adds to the one before, and how straight the line is. */
export function paceOf(h: SalesHistory): { per_month: number; straight: number; known: number } {
  const at = h.values.slice(-12).flatMap((v, i) => ok(v) && v > 0 ? [[i, Math.log(v)]] : []), n = at.length
  if (n < 6) return { per_month: 0, straight: 0, known: n }
  const mx = at.reduce((s, [x]) => s + x, 0) / n, my = at.reduce((s, [, y]) => s + y, 0) / n, sxy = at.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0), sxx = at.reduce((s, [x]) => s + (x - mx) ** 2, 0), syy = at.reduce((s, [, y]) => s + (y - my) ** 2, 0)
  return { per_month: Math.exp(sxy / sxx) - 1, straight: syy > 0 ? sxy * sxy / (sxx * syy) : 0, known: n }
}
/** F11. A normal year of a company that grows: the same pace goes on from the last month, against the average of the twelve, which is the normal day. No month goes over the cap of the random years. */
export function growthIn(h: SalesHistory, cap: number): Float64Array {
  const { per_month: g } = paceOf(h)
  return Float64Array.from({ length: 12 }, (_, m) => Math.min(cap, (1 + g) ** (m + 6.5)))
}
export interface FallStats { chance: number; median: number; bad: number; n: number; of: number }
export interface SalesPaths {
  from: 'history' | 'sector' | 'formula'; note: string
  count: number                                        // number of different stretches; 0 with the formula
  /** Multipliers of year p (12 or 13 months) in `out`. Returns which stretch it is, or -1 when it is one of a kind. */
  fill(p: number, out: Float64Array): number
  /** Day on which three months in a row under 80 % of normal have gone by, or Infinity. */
  slump(out: Float64Array): number
  crisisDay(p: number): number                         // Infinity when that year has none
  fall: FallStats | null
}
const PER_DOLLAR = MONEY.money.per_dollar as Record<string, number>

export function sectorNoise(sector: string, monthlySales: number, currency: string): { noise: number; how: string; assumption: boolean; crisis: number } {
  const all = SECTORS.sectors as Record<string, { noise: number; kind: string; how: string; crisis_source: number; by_size?: { usd_a_month_under: number | null; noise: number }[] }>
  const s = all[sector] ?? { noise: 0.1551, kind: 'assumption', how: 'the typical preset of the library: the sector is not known', crisis_source: 1 }
  const usd = PER_DOLLAR[currency] ? monthlySales / PER_DOLLAR[currency] : undefined
  if (s.by_size && usd !== undefined) {
    const row = s.by_size.find((x) => x.usd_a_month_under === null || usd < x.usd_a_month_under)!
    return { noise: row.noise, how: `${s.how}, those of this size`, assumption: s.kind !== 'measured', crisis: s.crisis_source }
  }
  return { noise: s.noise, how: s.how, assumption: s.kind !== 'measured', crisis: s.crisis_source }
}

/** E6. A company cannot sell much more than it can make: a month stops at this many times the normal month of its season. Ours. In the library 5.6% of the months are over it
 *  and so are 4.5% of the real months of the exam: it is rare, not impossible, and it is about what a company can make (4.5% of those of Texas, 8.3% of the listed companies of Taiwan, 12.2% of the car services of New York, 0.5% of the shops of Oregon): evidence/sales. */
export const SALES_CAP = 1.5
export interface PathOptions { lib?: SalesLibrary; history?: SalesHistory; seed: number; crisis: number; trend: number; cap?: number }
export function buildPaths(c: Company, o: PathOptions): SalesPaths {
  const scale = 1 + o.trend, cap = o.cap ?? SALES_CAP
  const slump = (out: Float64Array): number => {
    for (let m = 2; m < MONTHS; m++) if (out[m] < 0.8 && out[m - 1] < 0.8 && out[m - 2] < 0.8) return Math.ceil((m + 1) * 30.4375)
    return Infinity
  }
  const crisisDay = (p: number): number => o.crisis > 0 && u(o.seed, p, 7, 0) < o.crisis ? Math.floor(30.4375 * Math.floor(12 * u(o.seed, p, 7, 1))) : Infinity
  if (!o.lib) {
    // ENGINE_SPEC section 5, word for word: the same numbers as the engine's own years.
    const fill = (p: number, out: Float64Array) => {
      let state = 0
      for (let m = 0; m < out.length; m++) {
        const innovation = 0.10 * z(u(o.seed, p, 6, m))
        state = m === 0 ? innovation * 0.6 : 0.75 * state + innovation * 0.66
        out[m] = Math.exp(state - 0.10 * 0.10 / 2) * scale
      }
      return -1
    }
    return { from: 'formula', note: 'Sales move with a simple formula until the library of real businesses is loaded.', count: 0, fill, slump, crisisDay: () => Infinity, fall: null }
  }
  const L = o.lib as Loaded
  const typical = sectorNoise(c.sector, c.revenue_per_day * 30.4375, c.currency)
  const missing = o.history ? 12 - o.history.values.slice(-12).filter(ok).length : 0
  const traits: Traits = o.history ? traitsOf(L, o.history) : { gr: L.mean.gr, g3: L.mean.g3, v24: typical.noise }
  const wide = nearest(L, traits, SECTORS.fall.nearest), near = wide.subarray(0, K)
  const nearCrisis = o.crisis > 0 ? nearest(L, traits, K, typical.crisis) : undefined
  const table = new Float64Array(K * 13)
  for (let i = 0; i < K; i++) for (let m = 0; m < 13; m++) table[i * 13 + m] = Math.min(cap, L.decode[L.normal.paths[near[i] * L.horizon + m]] * scale)
  // how often and how hard a whole year falls among the stretches most like this one
  const falls: number[] = []
  for (const i of wide) {
    let s = 0
    for (let m = 0; m < 12; m++) s += L.decode[L.normal.paths[i * L.horizon + m]]
    if (1 - s / 12 >= SECTORS.fall.at_least) falls.push(1 - s / 12)
  }
  falls.sort((a, b) => a - b)
  const at = (q: number) => { const x = q * (falls.length - 1), i = Math.floor(x); return falls[i] + (x - i) * ((falls[i + 1] ?? falls[i]) - falls[i]) }
  const fall: FallStats | null = falls.length >= 20 ? { chance: falls.length / wide.length, median: at(0.5), bad: at(0.9), n: falls.length, of: wide.length } : null
  const fill = (p: number, out: Float64Array): number => {
    const i = Math.floor(u(o.seed, p, 6, 0) * K)
    for (let m = 0; m < out.length; m++) out[m] = table[i * 13 + m]
    if (nearCrisis && crisisDay(p) < Infinity) {
      const s = Math.floor(12 * u(o.seed, p, 7, 1)), j = nearCrisis[Math.floor(u(o.seed, p, 7, 2) * nearCrisis.length)]
      let before = 0
      for (let m = Math.max(0, s - 3); m < s; m++) before += out[m]
      const level = s ? clip(before / Math.min(3, s), 0.3, 3) : scale
      for (let m = s; m < out.length; m++) out[m] = Math.min(8, cap, L.decode[L.crisis.paths[j * L.horizon + m - s]] * level)
      return -1
    }
    return i
  }
  return {
    from: o.history ? 'history' : 'sector', count: K, fill, slump, crisisDay, fall,
    note: o.history ? `Sales follow 400 stretches lived by the real businesses most like yours in the last months.${missing ? ` ${missing} of your last 12 months ${missing === 1 ? 'is' : 'are'} missing: what they would say is taken from the usual business.` : ''}` : `Sales follow 400 stretches lived by real businesses that move as much as the typical one of the sector (${typical.how}).`,
  }
}
