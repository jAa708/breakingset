// What the AI side needs (ai/src/engine-port.ts) over the real core: the interviewer and the adversary meet the same blows, the same sales and the
// same policies as the page.   const port = portFromCore(company, context, sales); port.tryBlow(event)

import type { EnginePort, AimedBlow, LibraryBlow } from '../../ai/src/engine-port.ts'
import type { Company, Context, EventType, ExtraBlow, Options, SalesLibrary } from './types.ts'
import { open, survival, withBlow, type Case } from './run.ts'
import { holeOf, prepare, type Runner } from './model.ts'
import { LIBRARY, impossible, inRange, oneBlow, shareOf, weigh, type Row } from './library.ts'
import { offers } from './protections.ts'
import { Workshop, type Choice } from './plans.ts'
import { accountsOf, countryOf } from './complete.ts'
import { playedAs } from './story.ts'
import { active, gridPair, plainOf, single } from './sets.ts'
import { bad, type Played } from './draw.ts'
import { dateOf, inside, moneyIn, upper } from './format.ts'

export interface ProposedEvent { type: EventType; target: string | null; day?: number; size: number; duration: number; share: number }
/** What the engine says of a proposal in its worst year: the same year that the page plays when the proposal is accepted. `day`: the one on which it starts;
 *  `ran_out`: the one on which cash runs out, or null; `min_room` and its day: cash and unused credit at the lowest point; `left`: the same, never under zero, and 0
 *  when it runs out; `missing`: what is short on the worst day of the whole year. */
export interface Verdict { got_through: boolean; day: number; date: string; ran_out: number | null; ran_out_date: string | null; min_room: number; min_room_day: number; left: number; missing: number; text: string }
/** `id`: key of the blow of the library that comes with it, `yearly` its chance; `days`: on which the proposal and that blow start. */
export interface WithOne extends Verdict { id: string; like: string; name: string; type: EventType; target: string | null; yearly: number; days: [number, number] }
export interface Judged { without: { ran_out: number | null; min_room: number; min_room_day: number }; alone: Verdict; with_each: WithOne[]; plays: string[]; cannot: { id: string; name: string; reason: string }[] }   // plays: in words, what the engine plays of each event. cannot: blows that cannot come together with it: not tried, and not safe
/** What the list has against an idea. `got_through`: with it alone the year of that idea gets through, on its worst dates again. */
export interface Answer { protection: string; level: number; name: string; what: string; amount: number | null; price: number; price_next: number; monday: string; talk_to: string; ready_days: number; got_through: boolean; day: number; date: string; ran_out: number | null; ran_out_date: string | null; left: number; missing: number; text: string }
/** `used`: the event as it was run. A15: size and days are cut at the case one in ten of the library, a claim at a month of sales; `cut` says so. */
export interface Tried extends Judged { used: ProposedEvent; cut: boolean; note: string }
export interface CorePort extends EnginePort {
  /** A proposal exactly as if it had been accepted: what toExtraBlows() of the AI side gives, one event or two (`later` days apart), or the blow that the page
   *  keeps. Alone and with every blow of the library that is not enough alone, by the search of the triangle, on its 37 x 37 dates. `only`: null = just alone; a
   *  key = just with that blow. `with_each` is empty when it is enough alone, or when the company runs out with no blow: there the triangle has no pairs. */
  judge(blow: ExtraBlow | ExtraBlow[], later?: number, only?: string | null): Judged
  /** The cheapest measure with which that idea (alone, or with the blow of `only`) gets through, one measure at a time and looking for its worst dates again with it in place; if none is
   *  enough, the one that leaves the smallest hole. null: none changes anything. */
  answer(blow: ExtraBlow | ExtraBlow[], later?: number, only?: string | null): Answer | null
  /** Every blow of the library alone, on its worst day. */
  singles(): (Verdict & { id: string; like: string; name: string })[]
  /** One proposed event, cut to the range of the library and judged. The ones that break it first. */
  tryBlow(event: ProposedEvent): Tried
}

const first = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** `options`: what the page is using (edits of the person, chances, links…). */
export function portFromCore(company: Company, context: Context = {}, sales?: SalesLibrary, options: Omit<Options, 'sales'> = {}): CorePort {
  const cases = new WeakMap<object, WeakMap<object, { k: Case; run: Runner }>>(), home = { company, context }
  /** The company opened once: the referee asks thousands of times about the same one. */
  const at = (c: Company, x: Context) => {
    let byContext = cases.get(c)
    if (!byContext) cases.set(c, byContext = new WeakMap())
    let v = byContext.get(x)
    if (!v) { const k = open(c, x, { ...options, sales, years: 1 }); byContext.set(x, v = { k, run: prepare(k.state) }) }
    return v
  }
  /** An event of the AI in the words of core: it takes the row of the blow it repeats, so that a closed platform also keeps its money. */
  const played = (k: Case, e: ProposedEvent, day: number, place = 0): Played => {
    const own = k.rows.find((b) => b.type === e.type && b.target === e.target)?.index ?? -1, at_ = own < 0 ? k.rows.length + place : own
    const { part, days } = k.settings.regain, back = e.type === 'customer_lost' && part > 0 ? { regain: part, regain_days: days } : {}
    // what this company said of itself is never more than that: its platforms, its computers, its premises
    return { row: own, blow_index: at_, type: e.type, target: e.target, day, size: e.size, duration: Math.max(1, Math.round(e.duration)), share: shareOf(k.context, e.type, e.target, e.share), ...back }
  }
  const check = (c: Company, x: Context, e: ProposedEvent) => {
    if (!(e.size >= 0 && e.duration >= 0 && e.share >= 0 && e.share <= 1) || ![e.size, e.duration].every(Number.isFinite)) throw new RangeError('A proposal needs a size, a duration and a share')
    const list = e.type === 'customer_lost' || e.type === 'customer_late' || (e.type === 'demand_fall' && e.target !== null) ? c.customers : e.type === 'supplier_fails' || (e.type === 'input_price' && e.target !== null) ? c.suppliers : e.type === 'channel_closed' ? x.channels ?? [] : null
    if (list ? !list.some((a) => a.id === e.target) : e.target !== null) throw new RangeError('Unknown target of the proposal')
  }
  const aimed = (c: Company, x: Context): AimedBlow[] => {
    const { k } = at(c, x)
    return k.rows.filter((b) => active(b) && !b.also).map((b) => { const { row: _, ...event } = bad(b, 0); return { id: b.key, like: b.id, name: k.infos[b.index].name, event, yearly: k.infos[b.index].per_year } })
  }
  const mine = at(home.company, home.context), library = new Map<string, LibraryBlow>()
  for (const b of mine.k.rows.filter((b) => active(b) && !b.also)) if (!library.has(b.id)) {
    const i = mine.k.infos[b.index]
    library.set(b.id, { id: b.id, type: b.type, name: first(LIBRARY.find((e) => e.id === b.id)?.name ?? i.name), rate: i.per_year, size: { ...b.size }, duration: { ...b.duration }, ...(i.share ? { share: i.share.typical } : {}) })
  }

  /** The event inside the range of the library. */
  const cutTo = (k: Case, e: ProposedEvent): { event: ProposedEvent; cut: boolean } => {
    const r = inRange(k.rows, e.type, e.target, { median: e.size, bad: e.size, max: e.size }, { median: e.duration, bad: e.duration }, weigh(k.company, e.target))
    // one more limit: computers, premises or a person that this company said it does not depend on cannot stop its sales
    const said = e.type === 'cyberattack' ? k.context.systems_share : e.type === 'premises_stop' ? k.context.premises_share : e.type === 'key_person' ? k.context.key_person_share : undefined, share = said !== undefined && e.share > said ? said : e.share
    return { event: { ...e, size: r.size.bad, duration: r.duration.bad, share }, cut: r.cut || share < e.share }
  }

  const flat = mine.k.state.flat, money = moneyIn(mine.k.company.currency)
  const base = prepare(mine.k.state, { fixedSales: true }), { base: none } = plainOf(base), known = new Map<string, ReturnType<typeof single>>(), day0 = base.run([], flat).min_room_day
  /** A blow of the library alone: worked out once. */
  const own = (b: Row) => { let v = known.get(b.key); if (!v) known.set(b.key, v = single(base, b)); return v }
  /** The worst year that the search found, run again to its last day: day, date and missing money are the ones that the page shows when it plays it. */
  const verdict = (k: Case, events: Played[], day: number): Verdict => {
    const s = prepare(k.state).run(events, flat), { broke, min_room, min_room_day } = s, missing = holeOf(k.company, prepare(k.state, { keep: true }).run(events, flat)).deepest, left = broke === null ? Math.max(0, min_room) : 0, on = (d: number) => dateOf(k.company.start_day, d)
    return { got_through: broke === null, day, date: on(day), ran_out: broke, ran_out_date: broke === null ? null : on(broke), min_room, min_room_day, left, missing, text: broke === null ? (left > 0 ? `got through with ${money(left)} left` : 'got through, after some days with nothing left') : `ran out on day ${broke}` }
  }
  function judge(blow: ExtraBlow | ExtraBlow[], later = 0, only?: string | null): Judged {
    const one = Array.isArray(blow) ? oneBlow(blow, later) : blow, k = withBlow(mine.k, one), b = k.rows[k.rows.length - 1], run = prepare(k.state, { fixedSales: true }), me = single(run, b), with_each: WithOne[] = [], halves = b.also ? [b, b.also] : [b]
    const plays = halves.map((h) => upper(playedAs(k.state, k.context, { type: h.type, target: h.target, size: h.size.bad, duration: h.duration.bad, share: h.bad_share }, b.wait)) + '.')
    const cannot = k.rows.filter((a) => a !== b && active(a) && impossible(a, b)).map((a) => ({ id: a.key, name: k.infos[a.index].name, reason: 'It cannot happen together with this: it is the same customer, or the same purchase, twice.' }))
    if (none.broke === null && me.alone.broke === null && only !== null) for (const a of k.rows) {
      if (a === b || !active(a) || impossible(a, b) || (only !== undefined && a.key !== only)) continue
      const it = a.key.startsWith('ai_') ? single(run, a) : own(a)
      if (it.alone.broke !== null) continue                     // enough on its own: it says nothing about the proposal
      const cell = gridPair(run, a, b), events = [bad(a, cell.days[0]), bad(b, cell.days[1])].sort((x, y) => x.day - y.day), of = (r: Row) => events.find((e) => e.row === r.index)!.day, i = k.infos[a.index]
      with_each.push({ ...verdict(k, events, of(b)), id: a.key, like: a.id, name: i.name, type: a.type, target: a.target, yearly: i.per_year, days: [of(b), of(a)] })
    }
    with_each.sort((x, y) => (x.ran_out ?? 1e6 + x.left) - (y.ran_out ?? 1e6 + y.left))
    return { without: { ran_out: none.broke, min_room: none.min_room, min_room_day: day0 }, alone: verdict(k, [me.alone.event], me.alone.event.day), with_each, plays, cannot }
  }
  function answer(blow: ExtraBlow | ExtraBlow[], later = 0, only: string | null = null): Answer | null {
    const one = Array.isArray(blow) ? oneBlow(blow, later) : blow, k = withBlow(mine.k, one), b = k.rows[k.rows.length - 1], mate = only === null ? null : k.rows.find((a) => a.key === only) ?? null
    const { offers: list } = offers(k.company, k.context, accountsOf(k.company, k.context)), none_ = new Float32Array(0), w = new Workshop(k.state, list, { first: new Float64Array(0), count: k.rows.length, years: 0, seed: k.settings.seed }, k.paths, { n: 0, ran_out: new Int16Array(0), first: new Int16Array(0), paid: new Uint8Array(0), room: none_, cut: new Uint8Array(0), fire: none_, go: none_, gain: none_, fell: new Uint8Array(0), events: [] }, countryOf(k.company, k.context))
    /** The worst year of that idea in a company, wherever its dates fall now. */
    const worst = (c: Case): Verdict => {
      const run = prepare(c.state, { fixedSales: true }), me = c.state.rows[b.index], other = mate && c.state.rows[mate.index]
      if (!other) { const e = single(run, me).alone.event; return verdict(c, [e], e.day) }
      const cell = other.index < me.index ? gridPair(run, other, me) : gridPair(run, me, other), events = [bad(c.state.rows[cell.a], cell.days[0]), bad(c.state.rows[cell.b], cell.days[1])].sort((x, y) => x.day - y.day)
      return verdict(c, events, events.find((e) => e.row === me.index)!.day)
    }
    const today = worst(k)
    if (today.got_through) return null
    const kinds = new Set([...b.kinds, ...(mate?.kinds ?? [])]), zero = new Uint8Array(list.length), found: { choice: Choice; i: number; level: number; v: Verdict }[] = []
    list.forEach((o, i) => { if (o.answers && ![...o.answers].some((id) => kinds.has(id))) return; o.levels.forEach((_, j) => { const choice = zero.with(i, j + 1); found.push({ choice, i, level: j + 1, v: worst({ ...k, state: w.build(choice) }) }) }) })
    const enough = found.filter((f) => f.v.got_through).sort((x, y) => w.price(x.choice) - w.price(y.choice)), closer = found.filter((f) => !f.v.got_through && (f.v.missing < today.missing * 0.98 || f.v.ran_out! > (today.ran_out ?? 0) + 14)).sort((x, y) => x.v.missing - y.v.missing || w.price(x.choice) - w.price(y.choice)), best = enough[0] ?? closer[0]
    if (!best) return null
    const { entry, levels } = list[best.i], l = levels[best.level - 1], q = w.quotes(best.choice)[best.i]!, v = best.v, cost = q.price > 0 ? `${money(q.price)} in the first year` : l.kept ? `nothing gone: ${money(l.kept.month)} a month that the owners keep apart` : 'it has no price of its own', called = inside(entry.name.charAt(0).toLowerCase() + entry.name.slice(1)) + (q.amount ? `, ${money(q.amount)}${l.bank ? ' in all' : ''}` : ''), debt = l.bank ? ' It is borrowed money: you owe what you use.' : ''
    return {
      protection: entry.id, level: best.level, name: entry.name, what: q.what, amount: q.amount, price: q.price, price_next: q.price_next, monday: l.monday, talk_to: l.talk_to, ready_days: l.ready_in, got_through: v.got_through, day: v.day, date: v.date, ran_out: v.ran_out, ran_out_date: v.ran_out_date, left: v.left, missing: v.missing,
      text: v.got_through ? `What there is for this: ${called}. Once in place, in about ${l.ready_in} days, that year gets through on every date we tried${v.missing > 0 ? `, short of up to ${money(v.missing)} on some days and never ten in a row` : ''}. ${upper(cost)}.${debt}`
        : `Nothing of the list is enough alone. The closest is ${called}, ${cost}: ${v.ran_out === null ? '' : `cash runs out on ${v.ran_out_date}, and `}what is missing on the worst day goes from ${money(today.missing)} to ${money(v.missing)}.${debt}`,
    }
  }
  function tryBlow(proposed: ProposedEvent): Tried {
    check(home.company, home.context, proposed)
    const { event, cut } = cutTo(mine.k, proposed), { size, duration } = event
    return { used: event, cut, note: 'Size and days proposed by the AI, inside the range of the library.', ...judge({ id: 'ai_try', name: 'A proposal', sentence: '', type: event.type, target: event.target, per_year: 0.01, size: { median: size, bad: size, max: size }, duration: { median: duration, bad: duration }, share: event.share }) }
  }

  return {
    library: [...library.values()],
    simulate: (c, events, x) => {
      const { k, run } = at(c, x ?? home.context)
      const s = run.run(events.map((e, i) => played(k, cutTo(k, e).event, e.day, i)).sort((a, b) => a.day - b.day), k.state.flat)
      return { broke: s.broke, min_room: s.min_room, min_room_day: s.min_room_day }
    },
    survival: (c, x, o) => survival(c, x, { ...options, sales, years: o.paths, seed: o.seed }),
    blows: aimed,
    judge, answer, tryBlow,
    singles: () => mine.k.rows.filter((b) => active(b) && !b.also).map((b) => { const { event } = own(b).alone; return { ...verdict(mine.k, [event], event.day), id: b.key, like: b.id, name: mine.k.infos[b.index].name } }),
  }
}
