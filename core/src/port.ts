// What the AI side needs (ai/src/engine-port.ts) over the real core: the interviewer and the adversary meet the same blows, the same sales and the
// same policies as the page.   const port = portFromCore(company, context, sales); port.tryBlow(event)

import type { EnginePort, AimedBlow, LibraryBlow } from '../../ai/src/engine-port.ts'
import type { Company, Context, EventType, Options, SalesLibrary } from './types.ts'
import { open, survival, type Case } from './run.ts'
import { prepare, type Runner } from './model.ts'
import { LIBRARY, inRange, shareOf } from './library.ts'
import { active, schedules, worse, type Outcome } from './sets.ts'
import { bad, type Played } from './draw.ts'
import { dateOf, moneyIn } from './format.ts'

export interface ProposedEvent { type: EventType; target: string | null; day?: number; size: number; duration: number; share: number }
/** What the engine says of a proposal. `day` = its worst day to start; `left` = cash and unused credit at the lowest point. */
export interface Verdict { got_through: boolean; day: number; ran_out: number | null; ran_out_date: string | null; left: number; text: string }
/** `used`: the event as it was run. A15: size and days are cut at the case one in ten of the library, a claim at a month of sales; `cut` says so. */
export interface Tried { used: ProposedEvent; cut: boolean; note: string; alone: Verdict; with_each: (Verdict & { id: string; name: string; days: [number, number] })[] }   // days: of the proposal and of the other blow
export interface CorePort extends EnginePort {
  /** One proposed event, alone and with every blow of the library that the company survives alone, each at its bad case. The ones that break it first. */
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
    const list = e.type === 'customer_lost' || e.type === 'customer_late' ? c.customers : e.type === 'supplier_fails' || (e.type === 'input_price' && e.target !== null) ? c.suppliers : e.type === 'channel_closed' ? x.channels ?? [] : null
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
    const r = inRange(k.rows, e.type, e.target, { median: e.size, bad: e.size, max: e.size }, { median: e.duration, bad: e.duration })
    // one more limit: computers, premises or a person that this company said it does not depend on cannot stop its sales
    const said = e.type === 'cyberattack' ? k.context.systems_share : e.type === 'premises_stop' ? k.context.premises_share : e.type === 'key_person' ? k.context.key_person_share : undefined, share = said !== undefined && e.share > said ? said : e.share
    return { event: { ...e, size: r.size.bad, duration: r.duration.bad, share }, cut: r.cut || share < e.share }
  }

  function tryBlow(proposed: ProposedEvent): Tried {
    check(home.company, home.context, proposed)
    const { event, cut } = cutTo(mine.k, proposed)
    const { k, run } = mine, money = moneyIn(k.company.currency), flat = k.state.flat
    const verdict = (o: Outcome, day: number): Verdict => {
      const left = Math.max(0, o.min_room)
      return { got_through: o.broke === null, day, ran_out: o.broke, ran_out_date: o.broke === null ? null : dateOf(k.company.start_day, o.broke), left: o.broke === null ? left : 0, text: o.broke === null ? (left > 0 ? `got through with ${money(left)} left` : 'got through, after some days with nothing left') : `ran out on day ${o.broke}` }
    }
    const worst = (list: Played[][]) => { let best: { o: Outcome; events: Played[] } | null = null; for (const events of list) { const s = run.run(events, flat), o = { broke: s.broke, min_room: s.min_room }; if (!best || worse(o, best.o, k.company.revenue_per_day)) best = { o, events } } return best! }
    const days = Array.from({ length: 12 }, (_, i) => i * 30), one = worst(days.map((d) => [played(k, event, d)])), alone = verdict(one.o, one.events[0].day), with_each: Tried['with_each'] = []
    for (const b of k.rows) {
      if (!active(b) || (b.type === event.type && b.target === event.target)) continue
      if (worst(days.map((d) => [bad(b, d)])).o.broke !== null) continue                     // enough on its own: it says nothing about the proposal
      const both = worst(schedules([(d) => played(k, event, d), (d) => bad(b, d)])), other = both.events.find((e) => e.row === b.index && e.type === b.type && e.target === b.target)!, own = both.events.find((e) => e !== other)!
      with_each.push({ ...verdict(both.o, own.day), id: b.key, name: k.infos[b.index].name, days: [own.day, other.day] })
    }
    with_each.sort((a, b) => (a.ran_out ?? 1e6 + a.left) - (b.ran_out ?? 1e6 + b.left))
    return { used: event, cut, note: 'Size and days proposed by the AI, inside the range of the library.', alone, with_each }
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
    tryBlow,
  }
}
