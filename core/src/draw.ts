// The blows of one random year. The rules and the random numbers are those of the engine (ENGINE_SPEC sections 4 and 5), with three additions
// that its public functions do not have: links from blow to blow and not from type to type, a slump of the real sales path that can pull the bank,
// and a common crisis. tests/draw.test.ts checks that without the additions both give the same years.

import { u, z } from '../../engine/src/rng.ts'
import { quantile } from '../../engine/src/blows.ts'
import type { EventType } from './types.ts'
import type { Row } from './library.ts'
import { CRISIS } from './library.ts'

export interface Played { row: number; type: EventType; target: string | null; day: number; size: number; duration: number; share: number; regain?: number; regain_days?: number; also?: Together }
/** The second event of a blow made of two. It has no day of its own: it follows the first. */
export interface Together { type: EventType; target: string | null; later: number; size: number; duration: number; share: number }

/** The uniform numbers of a year are the same for every plan: they are kept once. */
export interface Luck { first: Float64Array; count: number; years: number; seed: number }
export function throwLuck(rows: readonly Row[], seed: number, years: number): Luck {
  const n = rows.length, first = new Float64Array(n * years)
  for (let p = 0; p < years; p++) for (let b = 0; b < n; b++) first[p * n + b] = -Math.log(1 - u(seed, p, 1, b))
  return { first, count: n, years, seed }
}

export function createDraw(rows: readonly Row[], luck: Luck, H = 365) {
  const { seed, first, count: n } = luck, T = new Float64Array(n)
  const fall = rows.findIndex((b) => b.type === 'demand_fall' && !b.in_years)
  const slumpLinks = fall < 0 ? [] : rows[fall].links.filter((l) => l.in_years)
  const crisisLinks = fall < 0 ? [] : rows[fall].links.filter((l) => CRISIS.links[rows[l.to].id] !== undefined)
  const live = rows.map((b) => b.in_years && !b.off && b.r > 0)

  /** `slump`: day on which the sales path has been low for three months. `crisis`: day the common crisis starts. */
  return function year(p: number, slump: number, crisis: number): Played[] {
    for (let b = 0; b < n; b++) T[b] = live[b] ? Math.floor(first[p * n + b] / rows[b].r * 365) : Infinity
    const pull = (links: Row['links'], a: number, from: number) => {
      for (const { to, s } of links) {
        const k = a * 4096 + to
        if (live[to] && T[to] > from && u(seed, p, 4, k) < s) T[to] = Math.min(T[to], from + 1 + Math.floor(90 * u(seed, p, 5, k)))
      }
    }
    if (crisis < H) pull(crisisLinks, fall, crisis)
    else if (slump < H) pull(slumpLinks, fall, slump)
    const out: Played[] = []
    for (;;) {
      let day = H, a = -1
      for (let b = 0; b < n; b++) if (T[b] >= 0 && T[b] < day) { day = T[b]; a = b }
      if (a < 0) return out
      T[a] = -1
      const b = rows[a]
      const gone = [b, b.also].flatMap((q) => q?.type === 'customer_lost' ? [q.target] : [])
      if (gone.length && out.some((e) => [e, e.also].some((q) => q?.type === 'customer_lost' && gone.includes(q.target)))) continue       // it cannot leave twice
      const how = z(u(seed, p, 2, a)), long = z(u(seed, p, 3, a)), days = (d: Row['duration']) => Math.max(1, Math.round(quantile(d.median, d.bad, Number.MAX_SAFE_INTEGER, long)))
      out.push({
        ...back(b),
        row: a, type: b.type, target: b.target, day, share: b.share, size: quantile(b.size.median, b.size.bad, b.size.max, how), duration: days(b.duration),
        // the two events of one blow are mild or hard together
        ...(b.also ? { also: { type: b.also.type, target: b.also.target, later: b.also.later, share: b.also.share, size: quantile(b.also.size.median, b.also.size.bad, b.also.size.max, how), duration: days(b.also.duration) } } : {}),
      })
      if (b.links.length) pull(b.links.filter((l) => l.in_years), a, day)
    }
  }
}

/** A blow at its bad case on a given day. */
const back = (b: Row) => b.regain > 0 ? { regain: b.regain, regain_days: b.regain_days } : {}
export const bad = (b: Row, day: number): Played => ({ ...back(b), row: b.index, type: b.type, target: b.target, day, size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad)), share: b.bad_share, ...(b.also ? { also: { type: b.also.type, target: b.also.target, later: b.also.later, share: b.also.bad_share, size: b.also.size.bad, duration: Math.max(1, Math.round(b.also.duration.bad)) } } : {}) })
/** Events one by one and in order of day, as the engine wants them: a blow made of two gives two, with the same row. */
export function apartEvents(events: readonly Played[], H = 365): readonly Played[] {
  if (!events.some((e) => e.also)) return events
  return events.flatMap((e): Played[] => {
    if (!e.also) return [e]
    const { also, ...one } = e, { later, ...two } = also
    return e.day + later < H ? [one, { row: e.row, day: e.day + later, ...two }] : [one]
  }).sort((a, b) => a.day - b.day)
}
