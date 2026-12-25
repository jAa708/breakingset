// data/blows.json aimed at one company: which blows it can suffer, how often, how hard, and the words of each one.

import type { BlowEdit, BlowInfo, Company, Context, EventType, ExtraBlow, LeftOut, Often, Options, SizeUnit } from './types.ts'
import type { FallStats } from './sales.ts'
import BLOWS from '../../data/blows.json' with { type: 'json' }
import MONEY from '../../data/protections.json' with { type: 'json' }
import { bare, inside, onceIn, percent, upper, verb } from './format.ts'

type Level = 'low' | 'typical' | 'high'
interface Rule { sector?: string[]; size?: string[]; region?: string[]; use: Level; why: string }
interface Entry {
  id: string; engine: EventType; name: string; short: string; sentence: string; applies: string; in_years: boolean
  per_year: { low: number; typical: number; high: number; choose: Rule[]; per?: string }
  size: { median: number; bad: number; max: number; unit: string; currency?: string; without_currency?: { median: number; bad: number }; in_dollars?: { bad: number } }
  duration: { median: number; bad: number }
  share: { typical: number; bad: number; context: 'systems_share' | 'key_person_share' | 'premises_share'; by_size?: Record<string, number[]>; by_sector?: Record<string, number> } | null
  links: { id: string; s: number; kind: string; in_years: boolean }[]
  confidence: BlowInfo['confidence']; assumptions: string[]; sources: BlowInfo['sources']; same_measure: string; wait_days: number; passed_on: number
}
export const LIBRARY = BLOWS.blows as unknown as Entry[]
export const CRISIS = BLOWS.crisis as unknown as { per_year: number; links: Record<string, number> }

/** What the bad case is measured in, and the field that the search for «from which size does it break» moves. */
export type Dial = 'size' | 'duration' | 'share' | null
const DIAL: Record<EventType, { dial: Dial; unit: SizeUnit }> = {
  customer_lost: { dial: null, unit: 'none' }, customer_late: { dial: 'size', unit: 'days late' }, demand_fall: { dial: 'size', unit: 'share of sales' }, supplier_fails: { dial: 'duration', unit: 'days stopped' },
  input_price: { dial: 'size', unit: 'price rise' }, cyberattack: { dial: 'duration', unit: 'days stopped' }, key_person: { dial: 'share', unit: 'share of sales' }, credit_cut: { dial: 'size', unit: 'part of the line' },
  rates_up: { dial: 'size', unit: 'points of interest' }, premises_stop: { dial: 'duration', unit: 'days stopped' }, lawsuit: { dial: 'size', unit: 'days of sales' }, channel_closed: { dial: 'duration', unit: 'days stopped' },
  staff_cost: { dial: 'size', unit: 'cost rise' }, currency: { dial: 'size', unit: 'price rise' },
}

/** One blow with one target, in engine units. `share` is the typical one, `bad_share` that of the bad case. */
export interface Row {
  index: number; id: string; key: string; type: EventType; target: string | null
  r: number                                            // yearly rate of the engine: -ln(1 - chance)
  size: { median: number; bad: number; max: number }; duration: { median: number; bad: number }; share: number; bad_share: number
  in_years: boolean; off: boolean
  links: { to: number; s: number; in_years: boolean }[]
  dial: Dial
  holds?: string                                       // channel_closed: customer whose payments the platform keeps meanwhile
  wait: number                                         // lawsuit: days from arriving to being paid
  also?: { type: EventType; target: string | null; later: number; size: Row['size']; duration: Row['duration']; share: number; bad_share: number; imported: boolean }      // made of two
  kinds: string[]                                      // entries of the library that it is like: what a protection answers
  passed: number                                       // part of a rise in its costs that the company puts into its own prices; `size` is what is left after it
  imported: boolean                                    // input_price: this supplier is one of those paid in another currency
  regain: number; regain_days: number                  // customer_lost: part of its sales that somebody else takes, and when
}

const ANSWERED = (MONEY.protections as { id: string; levels: { answers?: number }[] }[]).find((p) => p.id === 'liability_insurance')!.levels[1].answers!
const PER_DOLLAR = MONEY.money.per_dollar as Record<string, number>
/** An amount printed in dollars or pounds, in the currency of the company. undefined when its currency is not known. */
export function convert(m: { amount: number; currency: string }, currency: string): number | undefined {
  const a = PER_DOLLAR[m.currency], b = PER_DOLLAR[currency]
  return a && b ? m.amount / a * b : undefined
}
export function sizeClass(x: Context) { return x.people === undefined ? 'unknown' as const : x.people < 10 ? 'micro' as const : x.people < 50 ? 'small' as const : x.people < 250 ? 'medium' as const : 'large' as const }
export function regionOf(c: Company, x: Context): 'advanced' | 'emerging' | 'unknown' {
  return x.region ?? (MONEY.advanced_currencies.includes(c.currency) ? 'advanced' : PER_DOLLAR[c.currency] ? 'emerging' : 'unknown')
}
/** Yearly pay of the person it depends on: 1.5 times the average pay (assumption). */
export const keyPay = (c: Company, x: Context): number => c.payroll_month * 12 / Math.max(1, x.people ?? 8) * Math.min(1.5, Math.max(1, x.people ?? 8))

const chanceToRate = (p: number) => -Math.log(1 - Math.min(0.999, Math.max(0, p)))
const split = (p: number, n: number) => n > 1 ? 1 - (1 - p) ** (1 / n) : p      // the chance of the company, split between its key suppliers

function choose(e: Entry, c: Company, x: Context, frequency: Options['frequency']): { level: Level; why: string | null } {
  if (frequency === 'low' || frequency === 'high') return { level: frequency, why: null }
  const size = sizeClass(x), region = regionOf(c, x)
  const rule = e.per_year.choose.find((r) => (!r.sector || r.sector.includes(c.sector)) && (!r.size || r.size.includes(size)) && (!r.region || r.region.includes(region)))
  return { level: rule?.use ?? 'typical', why: rule && rule.use !== 'typical' ? rule.why : null }
}
/** E7. What «any size» means in the source of each blow: the step from which it counts. */
const ANY: Record<string, string> = {
  sales_fall: 'A fall of 10% or more in a year', input_price: 'A rise of 25% or more before passing any of it on', staff_cost_jump: 'A rise of 7% or more before passing any of it on', currency_move: 'A fall of the currency of 10% or more', rates_up: 'A rise of one point or more', late_payment: 'Fifteen days later or more',
}
/** Whom the figure was measured on, when a small company can be worse off. */
const FROM: Record<string, string> = { late_payment: 'From large British companies: the ones that pay you may be slower.' }
const inHundred = (p: number) => p >= 0.095 ? String(Math.round(p * 100)) : String(Number((p * 100).toFixed(1)))
/** E7. How often of any size, and how often as strong as the case that is played: one in ten of them, when its size varies. */
function oftenOf(id: string, any: number, row: Row, changed: string | null): Often {
  const varies = row.dial === 'size' ? row.size.bad > row.size.median * (1 + 1e-9) : row.dial === 'duration' ? row.duration.bad > row.duration.median * (1 + 1e-9) : row.dial === 'share' ? row.bad_share > row.share * (1 + 1e-9) : row.size.bad > row.size.median * (1 + 1e-9), strong = varies ? any * 0.1 : any
  const any_text = varies || ANY[id] ? `${ANY[id] ?? 'Of any size'}: ${onceIn(any)}.` : upper(`${onceIn(any)}.`), strong_text = varies ? `One this strong: ${onceIn(strong)}.` : `${upper(onceIn(any))}: it is always this strong.`, from_text = FROM[id] ?? null
  return { any, strong, any_text, strong_text, from_text, text: `${any_text} ${varies ? strong_text : 'It is always this strong.'}${from_text ? ` ${from_text}` : ''}`, changed }
}

export function aim(c: Company, x: Context, o: Pick<Options, 'links' | 'frequency' | 'edits' | 'extra_blows' | 'regain'>, fall: FallStats | null): { rows: Row[]; infos: BlowInfo[]; left_out: LeftOut[] } {
  const rows: Row[] = [], infos: BlowInfo[] = [], left_out: LeftOut[] = []
  const total = c.customers.reduce((s, a) => s + a.share, 0)
  const large = c.customers.filter((a) => !a.crowd && a.share / total >= 0.05), credit = large.filter((a) => a.pays_in_days >= 7)
  const key = c.suppliers.filter((a) => a.stops_share >= 0.1), heavy = c.suppliers.filter((a) => a.cost_rate >= 0.05)
  // What is bought in another currency: the largest suppliers, until they add up to the part that is imported.
  const bought = c.suppliers.reduce((s, a) => s + a.cost_rate, 0), abroad = new Set<string>()
  let covered = 0
  for (const a of [...c.suppliers].sort((p, q) => q.cost_rate - p.cost_rate)) if (covered < (x.imports_share ?? 0) * bought - 1e-9) { abroad.add(a.id); covered += a.cost_rate }
  const imported = (id: string | null) => id === null ? abroad.size > 0 : abroad.has(id)
  const channels = (x.channels ?? []).filter((a) => a.share >= 0.1)
  const days = (m: number) => m / c.revenue_per_day
  const size = sizeClass(x)

  const push = (e: { id: string; type: EventType; name: string; sentence: string; confidence: BlowInfo['confidence']; assumptions: string[]; sources: BlowInfo['sources']; in_years: boolean; ai: boolean; changed?: string | null; same_measure: string; wait_days: number }, who: { id: string; name: string } | null, chance: number,
    q: { size: Row['size']; duration: Row['duration']; share: number; bad_share: number; stops: boolean }, extra: Partial<Row> = {}) => {
    const k = who ? `${e.id}:${who.id}` : e.id, edit: BlowEdit = { ...o.edits?.[e.id], ...o.edits?.[k] }
    const good = (v: number | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
    // How often sales fall is read off the sales themselves, that already hold the falls: a chance written by hand would change nothing.
    const by_hand = good(edit.per_year) && e.in_years
    if (by_hand) chance = Math.min(0.999, edit.per_year!)
    const s = { ...q.size }, d = { ...q.duration }
    if (good(edit.size_bad)) { if (!good(edit.size_median) && s.bad > 0) s.median *= edit.size_bad / s.bad; s.bad = edit.size_bad }
    if (good(edit.size_median)) s.median = edit.size_median
    s.bad = Math.max(s.bad, s.median); s.max = Math.max(s.max, s.bad)
    const top = MOST[e.type] ?? 3650
    s.median = Math.min(top, s.median); s.bad = Math.min(top, s.bad); s.max = Math.min(top, s.max)
    if (good(edit.days_bad)) { if (!good(edit.days_median)) d.median *= edit.days_bad / d.bad; d.bad = edit.days_bad }
    if (good(edit.days_median)) d.median = edit.days_median
    d.median = Math.max(1, d.median); d.bad = Math.max(d.bad, d.median)
    const { per_year: _, ...others } = edit, edited = by_hand || Object.keys(others).length > 0
    const { dial, unit } = DIAL[e.type]
    const row: Row = { index: rows.length, id: e.id, key: k, type: e.type, target: who?.id ?? null, r: edit.off ? 0 : chanceToRate(chance), size: s, duration: d, share: q.share, bad_share: q.bad_share, in_years: e.in_years, off: edit.off === true, links: [], dial, wait: e.wait_days, kinds: [e.id], passed: 0, imported: e.type === 'input_price' && imported(who?.id ?? null), regain: e.type === 'customer_lost' ? Math.min(1, Math.max(0, o.regain?.part ?? 0)) : 0, regain_days: Math.max(1, Math.round(o.regain?.days ?? 365)), ...extra }
    rows.push(row)
    const agree = (t: string) => t.replace(/\{who\} (\w+s)\b/g, (_, v) => `{who} ${verb(who?.name ?? '', v)}`), fillIn = (t: string) => upper(agree(t).replaceAll('{who}', inside(who?.name ?? '')))
    infos.push({
      key: k, id: e.id, type: e.type, target: row.target, target_name: who?.name ?? null, name: who ? agree(e.name).replace('{who}', bare(who.name)) : e.name, sentence: fillIn(e.sentence),
      per_year: edit.off ? 0 : chance, once_in: onceIn(edit.off ? 0 : chance), size: { ...s }, days: { ...d }, share: q.stops ? { typical: q.share, bad: q.bad_share } : null,
      bad_case: badCase(row, c, who?.name ?? null), bad_value: dial === 'size' ? s.bad : dial === 'duration' ? d.bad : dial === 'share' ? q.bad_share : 0, bad_unit: unit,
      confidence: e.changed && !by_hand ? { ...e.confidence, per_year: 'chosen' } : e.confidence, often: oftenOf(e.id, edit.off ? 0 : chance, row, by_hand ? null : e.changed ?? null), assumptions: e.assumptions, sources: e.sources, in_years: e.in_years, same_measure: e.same_measure, wait_days: e.wait_days, made_of: null, per_year_from: by_hand ? 'person' : e.ai ? 'ai' : e.in_years ? 'library' : 'sales', edited, proposed_by_ai: e.ai,
    })
  }

  for (const e of LIBRARY) {
    const { level, why } = choose(e, c, x, o.frequency), p = e.per_year[level], changed = why ? `Chosen for this company among the figures of its sources: ${inHundred(p)} in 100 years (${why}). All of them together: ${inHundred(e.per_year.typical)} in 100.` : null
    const base = { id: e.id, type: e.engine, name: e.short, sentence: e.sentence, confidence: e.confidence, assumptions: e.assumptions, sources: e.sources, in_years: e.in_years, ai: false, changed, same_measure: e.same_measure, wait_days: e.wait_days }
    const plain = { size: { median: e.size.median, bad: e.size.bad, max: e.size.max }, duration: { ...e.duration }, share: 0, bad_share: 0, stops: false }
    const skip = (reason: string) => { left_out.push({ what: 'blow', id: e.id, name: e.name, reason }) }
    switch (e.id) {
      case 'customer_loss':
        if (!large.length) skip('No customer weighs 5% of sales: losing one changes little.')
        for (const a of large) push(base, a, p, plain)
        break
      case 'customer_fails':
        if (!credit.length) skip('No large customer buys on credit.')
        for (const a of credit) push(base, a, p, plain)
        break
      case 'late_payment':
        if (!credit.length) skip('No large customer buys on credit.')
        for (const a of credit) push(base, a, p, plain)
        break
      case 'sales_fall':
        push(fall ? { ...base, changed: null, assumptions: [`Chance and size come from the ${fall.of.toLocaleString('en-US')} real stretches most like this company: ${fall.n} of them sold 10% less or worse over a year, and one in ten of those lost ${percent(fall.bad)} or more.`, ...base.assumptions] } : base, null,
          fall ? fall.chance : p, fall ? { ...plain, size: { median: fall.median, bad: fall.bad, max: e.size.max } } : plain)
        break
      case 'supplier_fails':
        if (!key.length) skip('No supplier can stop a tenth of the sales.')
        for (const a of key) push(base, a, split(p, key.length), plain)
        break
      case 'input_price':
        if (!heavy.length) skip('No supplier weighs 5% of sales.')
        for (const a of heavy) push(base, a, p, plain)
        break
      case 'cyberattack': case 'premises_stop': case 'key_person': {
        const s = e.share!, own = x[s.context], bySize = s.by_size?.[size], bySector = s.by_sector?.[c.sector]
        const share = own ?? bySize?.[0] ?? bySector ?? s.typical, bad = own ?? bySize?.[1] ?? bySector ?? s.bad
        if (share < 0.1 && bad < 0.1) { skip(e.id === 'premises_stop' ? 'It can sell without its premises.' : 'Under a tenth of its sales would stop.'); break }
        const q = { ...plain, share, bad_share: bad, stops: true }
        if (e.id === 'key_person') {
          const unit = days(keyPay(c, x))
          q.size = { median: e.size.median * unit, bad: e.size.bad * unit, max: e.size.max * unit }
          if (x.key_person_days) q.duration = { median: x.key_person_days, bad: Math.max(x.key_person_days, Math.round(x.key_person_days * e.duration.bad / e.duration.median)) }
        }
        push(base, null, p, q)
        break
      }
      case 'credit_cut': case 'rates_up':
        // Without a line the row stays, asleep: a plan that opens one wakes it up.
        push(base, null, p, plain, c.line.limit > 0 || c.line.drawn > 0 ? {} : { off: true })
        if (!(c.line.limit > 0 || c.line.drawn > 0)) skip('It has no credit line.')
        break
      case 'lawsuit': {
        // A policy that is already there answers for part of the claims, as in the protection of the same name.
        const held = x.in_place?.includes('liability_insurance') ? ANSWERED : 0
        const part = (k: 'median' | 'bad') => { if (k === 'bad' && c.currency === 'USD') return days(e.size.in_dollars!.bad); const v = convert({ amount: e.size[k], currency: e.size.currency! }, c.currency); return v === undefined ? e.size.without_currency![k] * 365 : days(v) }
        push(base, null, p * (1 - held), { ...plain, size: { median: Math.min(365, part('median')), bad: Math.min(365, part('bad')), max: Math.max(365, part('bad')) } })
        break
      }
      case 'platform_closed':
        if (!channels.length) skip('It does not sell a tenth or more through one platform.')
        for (const a of channels) push(base, a, p, { ...plain, share: Math.min(1, a.share), bad_share: Math.min(1, a.share), stops: true }, { holds: c.customers.find((k) => k.id === a.paid_by)?.id })
        break
      case 'currency_move':
        if (!x.imports_share) { skip('You did not say that you buy in another currency.'); break }
        push(base, null, p, { ...plain, size: { median: e.size.median * x.imports_share, bad: e.size.bad * x.imports_share, max: e.size.max * x.imports_share } })
        break
      default: push(base, null, p, plain)
    }
  }
  // A blow of the AI meets the same rules as the library: a target of its kind, a size and days inside the range.
  const everybody = [...c.customers, ...c.suppliers, ...(x.channels ?? [])], known = rows.slice()
  const target = (type: EventType, id: string | null) => {
    const list = type === 'customer_lost' || type === 'customer_late' || type === 'demand_fall' ? c.customers : type === 'supplier_fails' || type === 'input_price' ? c.suppliers : type === 'channel_closed' ? x.channels ?? [] : everybody
    const who = id === null ? null : list.find((a) => a.id === id) ?? null
    // a rise of prices with no supplier is of all that it buys; the others need to say whom they hit
    if ((id !== null && !who) || (id === null && ['customer_lost', 'customer_late', 'supplier_fails', 'channel_closed'].includes(type))) throw new RangeError(`Unknown target of the added blow: ${id}`)
    return who
  }
  /** Entries of the library that an event is like. */
  const like = (type: EventType, size: number, target: string | null = null) => type === 'demand_fall' && target !== null ? ['sales_fall', 'customer_loss'] : type === 'customer_lost' ? [size >= 0.5 ? 'customer_fails' : 'customer_loss'] : LIBRARY.filter((e) => e.engine === type).map((e) => e.id)
  const chanceOf = (type: EventType, id: string | null, size: number) => { const same = known.filter((r) => r.type === type && like(type, size).includes(r.id)), near = same.filter((r) => r.target === id), list = near.length ? near : same; return list.length ? Math.max(...list.map((r) => infos[r.index].per_year)) : 1 }
  const held = (type: EventType, id: string | null) => type === 'channel_closed' ? c.customers.find((k) => k.id === (x.channels ?? []).find((a) => a.id === id)?.paid_by)?.id : undefined
  const back = { regain: Math.min(1, Math.max(0, o.regain?.part ?? 0)) }
  for (const b of o.extra_blows ?? []) {
    const who = target(b.type, b.target), cut = inRange(known, b.type, b.target, b.size, b.duration, weigh(c, b.target)), share = shareOf(x, b.type, b.target, b.share), two = b.also, pair = two ? { who: target(two.type, two.target), cut: inRange(known, two.type, two.target, two.size, two.duration, weigh(c, two.target)) } : null
    // two events at once are as rare as the rarer of the two
    const chance = two ? Math.min(b.per_year, chanceOf(b.type, b.target, cut.size.bad), chanceOf(two.type, two.target, pair!.cut.size.bad)) : b.per_year, wait = LIBRARY.find((e) => e.engine === 'lawsuit')!.wait_days
    push({ id: b.id, type: b.type, name: b.name, sentence: b.sentence, confidence: { per_year: 'assumption', size: 'assumption', duration: 'assumption' }, assumptions: ['Size and days proposed by the AI, inside the range of the library. Its chance is that of the published blow it resembles.', ...(two ? ['Two things that come together and count as one blow: as rare in a year as the rarer of the two.'] : [])], sources: [], in_years: true, ai: true, same_measure: 'Its chance is that of the published blow it resembles; its size and days are of the AI, inside the range of the library.', wait_days: b.type === 'lawsuit' || two?.type === 'lawsuit' ? wait : 0 },
      who, chance, { size: cut.size, duration: cut.duration, share, bad_share: share, stops: share > 0 }, { holds: held(b.type, b.target), ...(two?.type === 'customer_lost' ? back : {}) })
    const row = rows[rows.length - 1], info = infos[row.index]
    row.kinds = like(b.type, cut.size.bad, b.target)
    if (!two || !pair) continue
    const later = Math.max(0, Math.min(364, Math.round(two.later)))
    row.also = { type: two.type, target: two.target, later, size: { ...pair.cut.size }, duration: { median: Math.max(1, pair.cut.duration.median), bad: Math.max(1, pair.cut.duration.bad) }, share: shareOf(x, two.type, two.target, two.share), bad_share: shareOf(x, two.type, two.target, two.share), imported: two.type === 'input_price' && imported(two.target) }
    if (info.per_year_from === 'person') info.assumptions = info.assumptions.map((t, i) => i === info.assumptions.length - 1 ? 'Two things that come together and count as one blow. You wrote how often it comes: it is not held to the rarer of the two.' : t)
    row.kinds.push(...like(two.type, pair.cut.size.bad, two.target)); row.dial = null
    const second = badCase({ ...row, ...row.also, wait, holds: held(two.type, two.target) }, c, pair.who?.name ?? null)
    info.made_of = [{ type: b.type, target: b.target, target_name: who?.name ?? null, bad_case: info.bad_case, later: 0 }, { type: two.type, target: two.target, target_name: pair.who?.name ?? null, bad_case: second, later }]
    const of = (name: string | undefined, text: string) => name ? `${upper(inside(name))}: ${text}` : upper(text)
    info.bad_case = `one blow made of two. ${of(who?.name, info.bad_case)}. ${later ? `${later} days later` : 'At the same time'}, ${pair.who ? `${inside(pair.who.name)}: ` : ''}${second}`
    info.bad_value = 0; info.bad_unit = 'none'
  }

  for (const b of rows) b.passed = LIBRARY.find((e) => e.id === b.id)?.passed_on ?? 0

  // Links go from entry to entry. Between customers they stay with the same customer.
  const ofCustomer = (r: Row) => r.type === 'customer_lost' || r.type === 'customer_late'
  if (o.links !== 'none') for (const a of rows) for (const l of LIBRARY.find((e) => e.id === a.id)?.links ?? []) {
    if (o.links === 'measured' && l.kind !== 'measured') continue
    for (const b of rows) if (b.id === l.id && b !== a && !(ofCustomer(a) && ofCustomer(b) && a.target !== b.target)) a.links.push({ to: b.index, s: l.s, in_years: l.in_years })
  }
  return { rows, infos, left_out }
}

/** Two events that come together, as one blow: `blows` are the two that the AI side makes (toExtraBlows), `later` the days between them. With one, that one.
 *  Give it a new id if several of these are kept. */
export function oneBlow(blows: ExtraBlow[], later = 0, sentence?: string): ExtraBlow {
  const [a, b] = blows
  if (!b) return sentence ? { ...a, sentence } : a
  return { ...a, id: `${a.id}_and_${b.id.replace(/^ai_/, '')}`, name: `${a.name} and ${inside(b.name.charAt(0).toLowerCase() + b.name.slice(1))}`, sentence: sentence ?? `${a.sentence} ${b.sentence}`, per_year: Math.min(a.per_year, b.per_year),
    also: { type: b.type, target: b.target, size: b.size, duration: b.duration, later, ...(b.share !== undefined ? { share: b.share } : {}) } }
}

/** A15. A proposal of the AI never goes beyond the case one in ten of the library for the same kind of blow (and target, when it has it). A claim never
 *  goes over a month of sales. */
/** `weight`: part of the sales of the one customer that buys less. Its own fall can be larger than a general one, as long as what the company loses is not. */
export function inRange(rows: readonly Row[], type: EventType, target: string | null, size: Row['size'], duration: Row['duration'], weight = 1): { size: Row['size']; duration: Row['duration']; cut: boolean } {
  const same = rows.filter((b) => b.type === type && b.id !== undefined), near = same.filter((b) => b.target === target), list = near.length ? near : same
  // A kind of blow that this company does not have is held to the published case one in ten all the same: a charge, to a month of sales.
  const none = LIBRARY.filter((e) => e.engine === type), charge = type === 'lawsuit' || type === 'key_person' ? 30.4375 : Infinity
  const most = Math.min(type === 'lawsuit' || !list.length ? charge : Infinity, MOST[type] ?? Infinity, Math.max(...(list.length ? list : none).map((b) => b.size.bad)) / (type === 'demand_fall' && target !== null && weight > 0 ? weight : 1)), days = Math.max(...(list.length ? list : none).map((b) => b.duration.bad))
  const s = { median: Math.min(size.median, most), bad: Math.min(size.bad, most), max: Math.min(size.max, most) }, d = { median: Math.min(duration.median, days), bad: Math.min(duration.bad, days) }
  return { size: s, duration: d, cut: s.bad < size.bad || d.bad < duration.bad }
}
/** Two blows that cannot come together: the same customer leaves and goes bust, or what is imported gets dearer twice, once by its price and once by the
 *  currency. One rule for the triangle, the plans and the random years: there the first one that is drawn stays. */
export const impossible = (a: Row, b: Row): boolean => {
  const ai = a.also || b.also || a.id.startsWith('ai_') || b.id.startsWith('ai_'), halves = (r: Row) => r.also ? [r, r.also] : [r]
  // a customer that buys less, and the same one leaving, going bust or paying late
  const fall = (p: { type: EventType; target: string | null }, q: { type: EventType; target: string | null }) => p.type === 'demand_fall' && p.target !== null && p.target === q.target && (q.type === 'customer_lost' || q.type === 'customer_late')
  return halves(a).some((p) => halves(b).some((q) => fall(p, q) || fall(q, p) || (ai && p.type === q.type && p.target === q.target && p.target !== null) || (p.type === 'customer_lost' && q.type === 'customer_lost' && p.target === q.target)
    || (p.type === 'currency' && q.type === 'input_price' && q.imported) || (q.type === 'currency' && p.type === 'input_price' && p.imported)))
}
/** Part of the sales of a customer; 1 for the whole company. */
export const weigh = (c: Company, id: string | null): number => id === null ? 1 : (c.customers.find((a) => a.id === id)?.share ?? 0) / c.customers.reduce((s, a) => s + a.share, 0) || 1
/** The most that a size can be: nobody loses more than all its sales. */
const MOST: Partial<Record<EventType, number>> = { demand_fall: 1, credit_cut: 1, customer_lost: 1, customer_late: 365, input_price: 100, currency: 100, staff_cost: 100, rates_up: 10 }
/** Part of the sales that an event stops: what this company said, and for a platform the part that is sold through that one. Without either, what was given or
 *  the typical one of the library. */
export function shareOf(x: Context, type: EventType, target: string | null, given?: number): number {
  const typical = () => LIBRARY.find((e) => e.engine === type)?.share?.typical ?? 0, one = (v: number) => Math.min(1, Math.max(0, v))
  switch (type) {
    case 'channel_closed': return one((x.channels ?? []).find((a) => a.id === target)?.share ?? given ?? 0)
    // what the company said is also the most: what does not depend on its computers does not stop with them
    case 'cyberattack': return one(Math.min(given ?? x.systems_share ?? typical(), x.systems_share ?? 1))
    case 'key_person': return one(Math.min(given ?? x.key_person_share ?? typical(), x.key_person_share ?? 1))
    case 'premises_stop': return one(Math.min(given ?? x.premises_share ?? typical(), x.premises_share ?? 1))
    default: return 0
  }
}

export function badCase(b: Row, c: Company, who: string | null): string {
  const d = Math.min(365, Math.round(b.duration.bad)), lasts = d >= 365 ? 'for the rest of the year' : `for ${d} days`, stops = b.bad_share >= 0.995 ? 'all sales' : `${percent(b.bad_share)} of sales`
  const total = c.customers.reduce((s, a) => s + a.share, 0), customer = c.customers.find((a) => a.id === b.target), supplier = c.suppliers.find((a) => a.id === b.target)
  switch (b.type) {
    case 'customer_lost': return `${percent((customer?.share ?? 0) / total)} of sales gone${b.size.bad >= 0.995 ? ', and nothing of what it owes is paid' : b.size.bad > 0 ? `, and ${percent(b.size.bad)} of what it owes is not paid` : ''}`
    case 'customer_late': return `${Math.round(b.size.bad)} days late ${lasts}`
    case 'demand_fall': return customer ? `it buys ${percent(b.size.bad)} less ${lasts}: ${percent(b.size.bad * customer.share / total)} of all sales` : `${percent(b.size.bad)} less sales ${lasts}`
    case 'supplier_fails': return `no deliveries for ${Math.max(d, supplier?.replace_days ?? 0)} days`
    case 'input_price': return `${percent(b.size.bad)} dearer ${lasts}, after passing part of it on`
    case 'currency': return `purchases ${percent(b.size.bad)} dearer ${lasts}, after passing part of it on`
    case 'cyberattack': return `${stops} stopped ${lasts}`
    case 'key_person': return `${stops} lost ${lasts}`
    case 'premises_stop': return `${stops} stopped ${lasts}`
    case 'credit_cut': return `${b.size.bad >= 0.995 ? 'the whole line' : percent(b.size.bad) + ' of the line'} is cut, and what is owed above the new limit is due in 60 days`
    case 'rates_up': return `${(b.size.bad * 100).toFixed(1)} points more on the credit line ${lasts}`
    case 'lawsuit': return `a bill of ${Math.round(b.size.bad)} days of sales, paid ${b.wait} days later`
    case 'channel_closed': return `${stops} stopped ${lasts}${b.holds ? ', and the money it owes is held' : ''}`
    case 'staff_cost': return `staff ${percent(b.size.bad)} dearer ${lasts}, after passing part of it on`
  }
}
