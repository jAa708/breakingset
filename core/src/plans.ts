// The cheapest protection. Two questions, one list of prices:
//   1. random years: for each amount of money, the plan that gets most years through (same luck for every plan);
//   2. no luck: the cheapest plan with which no blow, or no two blows, bring it down.
// The search works on a sample of the years that ran out and of those that got through by little; every plan that is shown is then run on all the years.

import type { State } from './model.ts'
import { prepare } from './model.ts'
import { copy, type Offer, type Quote } from './protections.ts'
import { bad, createDraw, type Luck, type Played } from './draw.ts'
import type { SalesPaths } from './sales.ts'
import { search } from './sets.ts'

/** What each year did as it is: day it ran out or -1, lowest room, whether costs were cut, what letting people go would cost it, whether its sales were a tenth under normal all year, and its blows. */
export interface Base { n: number; ran_out: Int16Array; first: Int16Array; paid: Uint8Array; room: Float32Array; cut: Uint8Array; fire: Float32Array; go: Float32Array; gain: Float32Array; fell: Uint8Array; events: (Played[] | null)[] }
export type Choice = Uint8Array                        // one entry per offer: 0 = without it, k = its level k
export interface Judged { choice: Choice; price: number; score: number }

export class Workshop {
  readonly base: State; readonly offers: Offer[]; readonly luck: Luck; readonly paths: SalesPaths; readonly years: Base
  private sales = new Float64Array(12)
  readonly country: string | undefined                 // of the company: a price of the same one is not a foreign price
  constructor(base: State, offers: Offer[], luck: Luck, paths: SalesPaths, years: Base, country?: string) { this.base = base; this.offers = offers; this.luck = luck; this.paths = paths; this.years = years; this.country = country }

  /** The company with a plan in place, and what each of its measures costs there. In the order of the file; the bank last, because it lends on the invoices
   *  that the rest of the plan leaves. */
  private put(choice: Choice): { state: State; quotes: (Quote | null)[] } {
    const state = copy(this.base), quotes: (Quote | null)[] = this.offers.map(() => null), bank = this.offers.findIndex((o) => o.levels[0].bank)
    const one = (i: number) => { if (i >= 0 && choice[i]) quotes[i] = this.offers[i].levels[choice[i] - 1].apply(state) }
    for (let i = 0; i < choice.length; i++) if (i !== bank) one(i)
    one(bank)
    return { state, quotes }
  }
  build(choice: Choice): State { return this.put(choice).state }
  private known = new Map<string, (Quote | null)[]>()
  /** The price of each measure inside this plan: the one that is charged in the books, compared in the search and shown on the screen. */
  quotes(choice: Choice): (Quote | null)[] {
    let mixed = 0
    choice.forEach((k, i) => { if (k && (this.offers[i].levels[k - 1].invoices || this.offers[i].entry.id === 'customer_cap')) mixed++ })
    if (mixed < 2) return this.offers.map((o, i) => choice[i] ? o.levels[choice[i] - 1] as unknown as Quote : null)        // nothing depends on another one
    const key = choice.join()
    let q = this.known.get(key)
    if (!q) { if (this.known.size > 4000) this.known.clear(); q = this.put(choice).quotes; this.known.set(key, q) }
    return q
  }
  /** Whether one measure of this plan takes from another: the bank lends less when the invoices are already sold or their customer weighs less. Then what a
   *  smaller plan won cannot be taken as won. */
  crossed(choice: Choice): boolean { return choice.some((k, i) => k > 0 && this.offers[i].levels[k - 1].bank) && choice.some((k, i) => k > 0 && !this.offers[i].levels[k - 1].bank && (this.offers[i].levels[k - 1].invoices || this.offers[i].entry.id === 'customer_cap')) }
  /** The plan without the measures that give nothing once the others are in place: a bank has nothing more to lend on invoices already turned into money. */
  clean(choice: Choice): Choice {
    const i = this.offers.findIndex((o) => o.levels[0].bank)
    return i >= 0 && choice[i] && (this.quotes(choice)[i]!.amount ?? 0) <= this.base.company.line.limit ? choice.with(i, 0) : choice
  }
  /** Years of today with every payment covered. */
  get paidToday(): number { return this.years.paid.reduce((a, b) => a + b, 0) }
  /** Days until everything of a plan is in place. A year whose first payment is missed before that day (`years.first`) is not saved by it: it arrives late. */
  ready(choice: Choice): number { let d = 0; choice.forEach((k, i) => { if (k) d = Math.max(d, this.offers[i].levels[k - 1].ready_in) }); return d }
  /** What is gone in the first year. */
  cost(choice: Choice): number { return this.quotes(choice).reduce((p, q) => p + (q?.price ?? 0), 0) }
  next(choice: Choice): number { return this.quotes(choice).reduce((p, q) => p + (q?.price_next ?? 0), 0) }
  /** What it takes in the first year: the price and what is kept apart. Plans are compared by this. */
  price(choice: Choice): number { let p = this.cost(choice); choice.forEach((k, i) => { if (k) p += this.offers[i].levels[k - 1].kept?.first_year ?? 0 }); return p }
  salesOf(p: number): Float64Array { this.paths.fill(p, this.sales); return this.sales }
  /** The part of a plan that has something to do with these blows: what answers one of them, and what brings cash. The rest only costs money, and
   *  paying can save a simulated year by accident: with less room the owner reacts sooner. A plan never gets credit for that. */
  relevant(choice: Choice, blows: ReadonlySet<string>): Choice {
    let out = choice
    choice.forEach((k, i) => { const a = this.offers[i].answers; if (k && a && ![...a].some((id) => blows.has(id))) out = out.with(i, 0) })
    return out
  }
  idsOf(events: readonly Played[] | null): Set<string> { return new Set((events ?? []).flatMap((e) => this.base.rows[e.row].kinds)) }
  /** More cash or credit can make management react later, and lose months of cuts (ENGINE_SPEC, S14): years with cuts are run again. */
  later(s: State): boolean { const a = s.company, b = this.base.company; return a.cash + a.line.limit > b.cash + b.line.limit || (a.owner_keeps?.length ?? 0) > 0 }
  /** Whether the blows of the year have to be drawn again: only when a chance, a size, a length or a share changed. */
  redraws(s: State): boolean { return JSON.stringify(s.rows) !== JSON.stringify(this.base.rows) }

  /** How much room a year that gets through needs to be sure that the plan does not sink it: the price, what a dearer cost can add in a good
   *  year, the cash of longer terms going back. To it each year adds what letting people go would cost it (`fire`): the plan can bring that day forward; a year that already paid for it adds
   *  what a larger cut would cost and the wages that it saves, because a cut decided earlier can be smaller. And a plan that brings money can put that day off (`later`): then the year adds what cutting costs gave it (`gain`).
   *  tests/plans.test.ts runs plans on every year and checks that no year is missed. */
  slack(choice: Choice, s: State): number {
    const c = this.base.company, moved = Math.abs(s.company.other_variable_rate - c.other_variable_rate) * c.revenue_per_day * 365
    const own = s.company.cash - c.cash
    return this.cost(choice) * 1.02 + 0.35 * moved + 0.5 * Math.max(0, own) + 0.02 * c.revenue_per_day * 30
  }
}

/** Gets a plan through a list of years. Returns 1 for each one that gets through. */
export function* tryYears(w: Workshop, s: State, years: ArrayLike<number>, each: (index: number, year: number, run: ReturnType<typeof prepare>, events: readonly Played[], sim: ReturnType<ReturnType<typeof prepare>['run']>) => void): Generator<void> {
  const run = prepare(s), redraw = w.redraws(s), draw = redraw ? createDraw(s.rows, w.luck) : null
  for (let i = 0; i < years.length; i++) {
    const p = years[i], sales = w.salesOf(p)
    const events = draw ? draw(p, w.paths.slump(sales), w.paths.crisisDay(p)) : w.years.events[p] ?? []
    each(i, p, run, events, run.run(events, sales))
    if (i % 64 === 63) yield
  }
}

/** Cheapest plans for the random years: greedy by years brought back per unit of money, then one change at a time. A year already brought back
 *  stays so while a plan grows; the years that a price can sink are looked at when a plan is taken. Yields the simulations done. */
export function* frontier(w: Workshop, sizes = { out: 400, near: 150 }, report?: Map<string, number>): Generator<number, { best: Judged[]; close: Judged[] }> {
  const { ran_out, room, n, first: missed } = w.years, out: number[] = [], near: number[] = [], zero = new Uint8Array(w.offers.length)
  for (let p = 0; p < n; p++) if (ran_out[p] >= 0) out.push(p)
  const got = n - out.length
  if (!out.length || !w.offers.length) return { best: [{ choice: zero, price: 0, score: got }], close: [] }
  const little = 0.35 * (w.base.company.cash + w.base.company.line.limit), fire = w.years.go     // to choose with, the cost of letting people go is enough; what is published is counted with `fire`
  for (let p = 0; p < n; p++) if (ran_out[p] < 0 && room[p] < little + fire[p]) near.push(p)
  const sample = (xs: number[], k: number) => xs.length <= k ? xs : Array.from({ length: k }, (_, i) => xs[Math.floor((i + 0.5) * xs.length / k)])
  const A = sample(out, sizes.out), B = sample(near, sizes.near), weightA = out.length / A.length, weightB = B.length ? near.length / B.length : 0
  const holds = A.map((p) => new Set((w.years.events[p] ?? []).flatMap((e) => w.base.rows[e.row].kinds)))
  type Seen = Judged & { win: Uint8Array; sure: boolean }
  const seen = new Map<string, Seen>()
  let done = 0
  const cap = CEILING * w.base.company.revenue_per_day * 365
  /** Years brought back; `from` = a smaller plan whose years are taken as won. */
  function* judge(given: Choice, from?: Seen, added?: number): Generator<number, Seen> {
    const choice = w.clean(given)
    if (w.crossed(choice)) from = added = undefined
    const key = choice.join(), old = seen.get(key)
    if (old) return old
    const s = w.build(choice), win = from ? from.win.slice() : new Uint8Array(A.length), kinds = added === undefined ? null : w.offers[added].answers, todo: number[] = [], back: number[] = [], cash = choice.some((k, i) => k > 0 && w.offers[i].answers === null)
    // what the plan adds only matters in the years that hold the blow it answers, unless it brings cash
    A.forEach((p, i) => { if (!win[i] && (cash || w.relevant(choice, holds[i]).some((k) => k > 0)) && (!kinds || [...kinds].some((id) => holds[i].has(id)))) { todo.push(p); back.push(i) } })
    for (const _ of tryYears(w, s, todo, (i, _p, _r, _e, sim) => { if (sim.broke === null) win[back[i]] = 1 })) yield done
    done += todo.length
    // `win` is what the simulation gives, and grows with the plan; what counts is what does not arrive late
    let score = got
    const ready = w.ready(choice)
    win.forEach((v, i) => { if (v && missed[A[i]] >= ready) score += weightA })
    const r = { choice, price: w.price(choice), score, win, sure: false }
    seen.set(key, r)
    return r
  }
  /** Takes off the years that the price sinks. */
  function* sure(r: Seen): Generator<number, Seen> {
    if (r.sure || !r.price) return r
    const s = w.build(r.choice), slack = w.slack(r.choice, s), risky = B.filter((p) => room[p] < slack + fire[p])
    let lost = 0
    for (const _ of tryYears(w, s, risky, (_i, _p, _r, _e, sim) => { if (sim.broke !== null) lost++ })) yield done
    done += risky.length; r.score -= lost * weightB; r.sure = true
    return r
  }
  const first: Seen = { choice: zero, price: 0, score: got, win: new Uint8Array(A.length), sure: true }
  seen.set(zero.join(), first)
  const alone: Seen[] = []
  for (let i = 0; i < w.offers.length; i++) for (let k = 1; k <= w.offers[i].levels.length; k++) alone.push(yield* sure(yield* judge(zero.with(i, k), first, i)))
  for (const a of alone) { const i = a.choice.findIndex((v) => v > 0); report?.set(`${i},${a.choice[i]}`, Math.round(a.score)) }
  const single = (i: number, k: number) => seen.get(zero.with(i, k).join())!
  function* climb(power: number): Generator<number> {
    let now = first
    for (let step = 0; step < 8 && now.win.some((v) => !v); step++) {
      // A level cannot bring back, on top of others, more than about what it brings back alone: the most promising go first and the rest are not run.
      const options: { i: number; k: number; most: number }[] = []
      for (let i = 0; i < w.offers.length; i++) for (let k = now.choice[i] + 1; k <= w.offers[i].levels.length; k++) {
        const a = single(i, k), extra = Math.max(1, a.price - (now.choice[i] ? single(i, now.choice[i]).price : 0))
        let more = 0
        a.win.forEach((v, j) => { if (v && !now.win[j]) more++ })
        if (more || w.offers[i].answers === null) options.push({ i, k, most: (more + 2) * weightA / extra ** power })
      }
      options.sort((a, b) => b.most - a.most)
      let best: Seen | null = null, value = 0
      for (const [j, o] of options.entries()) {
        if (j > 14 || (j > 5 && o.most < value)) break
        const r = yield* judge(now.choice.with(o.i, o.k), now.choice[o.i] ? undefined : now, now.choice[o.i] ? undefined : o.i), more = r.score - now.score
        if (more <= 0 || r.price > cap) continue
        const v = more / Math.max(1, r.price - now.price) ** power
        if (v > value) { value = v; best = r }
      }
      if (!best) return
      yield* sure(best); now = best
    }
  }
  yield* climb(1)
  yield* climb(0.45)
  const least = Math.max(weightA, 0.002 * n)              // under two years of every thousand, a plan is not worth another step on the slider
  const best = () => { const f: Seen[] = []; for (const x of [...seen.values()].filter((v) => v.sure && v.price <= cap).sort((a, b) => a.price - b.price || b.score - a.score)) if (!f.length || x.score >= f[f.length - 1].score + least) f.push(x); return f }
  // One thing less, or one level down: cheaper plans that do the same.
  const looked = new Set<string>()
  for (let round = 0; round < 2; round++) for (const f of best()) {
    const key = f.choice.join()
    if (looked.has(key)) continue
    looked.add(key)
    for (let i = 0; i < f.choice.length; i++) for (let k = 0; k < f.choice[i]; k++) { const r = yield* judge(f.choice.with(i, k)); if (r.score >= f.score - 2 * weightA) yield* sure(r) }
  }
  // The sample can be wrong by a few years: the plans that come close to one of the frontier for the same money are counted whole too.
  const line = best(), chosen = new Set(line.map((f) => f.choice.join())), close: Seen[] = []
  for (let i = 1; i < line.length; i++) {
    const cap_ = line[i + 1]?.price ?? line[i].price * 1.1
    const list = [...seen.values()].filter((v) => !chosen.has(v.choice.join()) && !close.includes(v) && v.price > line[i - 1].price && v.price <= cap_ && v.score >= line[i].score - 2.5 * weightA).sort((a, b) => b.score - a.score || a.price - b.price)
    for (const v of list.slice(0, 3)) { yield* sure(v); if (v.score >= line[i].score - 2.5 * weightA) close.push(v) }
  }
  return { best: line, close }
}

/** Cheapest plan with which no blow (size 1) or no two blows (size 2) break it. A plan that passes the sets known so far is searched in full;
 *  what still breaks it joins the list, and so on until nothing does. `allowed` leaves offers out (the promise of a bank). */
export function* unbroken(w: Workshop, size: 1 | 2, known: Played[][], allowed: (i: number) => boolean): Generator<number, { choice: Choice; price: number } | null> {
  const lists = known.slice(), zero = new Uint8Array(w.offers.length), usable = w.offers.map((_, i) => i).filter(allowed)
  let tried = 0
  const runs = new Map<string, ReturnType<typeof prepare>>()
  const runner = (choice: Choice) => { const k = choice.join(); let r = runs.get(k); if (!r) { if (runs.size > 600) runs.clear(); r = prepare(w.build(choice)); runs.set(k, r) } return r }
  /** Over 0: it gets through, with that room. Under 0: it breaks, the sooner the lower. */
  const outcome = (choice: Choice, set: Played[]): number => {
    const v = settle(choice, set), part = v > 0 ? w.relevant(choice, w.idsOf(set)) : choice
    return part === choice ? v : Math.min(v, settle(part, set))
  }
  const settle = (choice: Choice, set: Played[]): number => {
    tried++
    const r = runner(choice), s = r.run(set.map((e) => bad(r.state.rows[e.row], e.day)), r.state.flat)
    return s.broke === null ? 1e-9 + Math.max(0, s.min_room) : s.broke - 366 + 0.5 * s.min_room / (1 + Math.abs(s.min_room))
  }
  /** The first set that breaks it, moved to the front: the hard ones are tried first. */
  const breaker = (choice: Choice): Played[] | null => { for (let i = 0; i < lists.length; i++) if (outcome(choice, lists[i]) < 0) { const [x] = lists.splice(i, 1); lists.unshift(x); return x } return null }
  /** Adds what helps most per unit of money until no set of the list breaks it. */
  function* complete(from: Choice, cap: number, without = -1): Generator<number, Choice | null> {
    let c = from
    for (let step = 0; step < 10; step++) {
      const x = breaker(c)
      if (!x) return c
      const now = outcome(c, x), price = w.price(c), ids = w.idsOf(x)
      let best: Choice | null = null, value = 0, cured = false
      for (const i of usable) if (i !== without && (!w.offers[i].answers || [...w.offers[i].answers!].some((id) => ids.has(id)))) for (let k = c[i] + 1; k <= w.offers[i].levels.length; k++) {
        const t = c.with(i, k), p = w.price(t)
        if (p >= cap) break
        const v = outcome(t, x), ok = v > 0
        if (v <= now + 1e-9) continue
        const worth = ok ? 1 / Math.max(1, p - price) : (v - now) / 366 / Math.max(1, p - price)
        if ((ok && !cured) || (ok === cured && worth > value)) { best = t; value = worth; cured = ok }
        if (ok) break                                  // a higher level of the same costs more and is not needed for this set
      }
      yield tried
      if (!best) return null
      c = best
    }
    return null
  }
  function* trim(c: Choice): Generator<number, Choice> {
    for (const i of [...usable].sort((a, b) => (c[b] ? w.offers[b].levels[c[b] - 1].price : 0) - (c[a] ? w.offers[a].levels[c[a] - 1].price : 0))) for (let k = 0; k < c[i]; k++) { const t = c.with(i, k); if (w.price(t) < w.price(c) && !breaker(t)) { c = t; break } yield tried }
    return c
  }
  function* cheapest(): Generator<number, Choice | null> {
    let best = yield* complete(zero, Infinity)
    if (!best) { const most = zero.slice(); for (const i of usable) most[i] = w.offers[i].levels.length; if (breaker(most)) return null; best = most }
    best = yield* trim(best)
    for (let round = 0; round < 3; round++) {
      let better: Choice | null = null
      // without each of its parts, and from each single level: another way that costs less
      const starts: [Choice, number][] = [...best].flatMap((k, i): [Choice, number][] => k ? [[best!.with(i, 0), i], [zero, i]] : [])
      if (!round) for (const i of usable) for (let k = 1; k <= w.offers[i].levels.length; k++) if (w.offers[i].answers === null) starts.push([zero.with(i, k), -1])
      // one part changed for one of another protection
      const swaps: Choice[] = []
      for (let i = 0; i < best.length; i++) if (best[i]) for (const j of usable) if (j !== i && !best[j]) for (let m = 1; m <= w.offers[j].levels.length; m++) { const t: Choice = best.with(i, 0).with(j, m); if (w.price(t) < w.price(best)) swaps.push(t) }
      for (const t of swaps.sort((a, b) => w.price(a) - w.price(b))) { yield tried; if (!breaker(t)) { better = t; break } }
      for (const [s, without] of starts) {
        const cap: number = w.price(better ?? best)
        if (w.price(s) >= cap) continue
        const t = yield* complete(s, cap, without)
        if (!t) continue
        const u = yield* trim(t)
        if (w.price(u) < cap) better = u
      }
      if (!better) return best
      best = better
    }
    return best
  }
  for (let round = 0; round < 25; round++) {
    const c = yield* cheapest()
    if (!c) return null
    const state = w.build(c), run = prepare(state, { fixedSales: true }), steps = search(run, state.rows, { first: true, skip: skipOver(state), stop: 8, pairs: size === 2, refine: true })
    let n = steps.next()
    while (!n.done) { yield tried; n = steps.next() }
    const s = n.value, broken = [...(s.base.broke !== null ? [[]] : []), ...s.alone.filter((a) => a?.broke != null).map((a) => [a!.event]), ...s.pairs.map((p) => p.events)]
    tried += s.tested.single + s.tested.pairs
    if (!broken.length && size === 2) {                   // nothing found with the short cut: the same search, whole and with the dates around the worst ones, before saying so
      const whole = search(prepare(state, { fixedSales: true }), state.rows, { first: true, stop: 8, refine: true })
      let m = whole.next()
      while (!m.done) { yield tried; m = whole.next() }
      broken.push(...m.value.pairs.map((p) => p.events)); tried += m.value.tested.pairs
    }
    if (!broken.length) return { choice: c, price: w.price(c) }
    lists.unshift(...broken)
  }
  return null
}
/** The most that a plan takes in its first year, as a part of a year's sales. Ours: said wherever it decides something. */
export const CEILING = 0.025
/** A pair is not searched when adding up, day by day, what each blow takes alone on its worst days leaves this much room (core/tools/skip.ts). */
export const skipOver = (s: State) => SKIP * (s.company.cash + s.company.line.limit)
export const SKIP = 0.15                             // of 1,290 pairs that break 141 companies none is missed, not even at 0.05
