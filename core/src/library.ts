// data/blows.json aimed at one company: which blows it can suffer, how often, how hard, and the words of each one.

import type { BlowEdit, BlowInfo, Company, Context, EventType, ExtraBlow, LeftOut, Options, SizeUnit } from './types.ts'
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

function choose(e: Entry, c: Company, x: Context, frequency: Options['frequency']): Level {
  if (frequency === 'low' || frequency === 'high') return frequency
  const size = sizeClass(x), region = regionOf(c, x)
  const rule = e.per_year.choose.find((r) => (!r.sector || r.sector.includes(c.sector)) && (!r.size || r.size.includes(size)) && (!r.region || r.region.includes(region)))
  return rule?.use ?? 'typical'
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
  const channels = (x.channels ?? []).filter((a) => a.share >= 0.1)
  const days = (m: number) => m / c.revenue_per_day
  const size = sizeClass(x)

  const push = (e: { id: string; type: EventType; name: string; sentence: string; confidence: BlowInfo['confidence']; assumptions: string[]; sources: BlowInfo['sources']; in_years: boolean; ai: boolean; same_measure: string; wait_days: number }, who: { id: string; name: string } | null, chance: number,
    q: { size: Row['size']; duration: Row['duration']; share: number; bad_share: number; stops: boolean }, extra: Partial<Row> = {}) => {
    const k = who ? `${e.id}:${who.id}` : e.id, edit: BlowEdit = { ...o.edits?.[e.id], ...o.edits?.[k] }
    const good = (v: number | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
    if (good(edit.per_year)) chance = Math.min(0.999, edit.per_year)
    const s = { ...q.size }, d = { ...q.duration }
    if (good(edit.size_bad)) { if (!good(edit.size_median) && s.bad > 0) s.median *= edit.size_bad / s.bad; s.bad = edit.size_bad }
    if (good(edit.size_median)) s.median = edit.size_median
    s.bad = Math.max(s.bad, s.median); s.max = Math.max(s.max, s.bad)
    if (good(edit.days_bad)) { if (!good(edit.days_median)) d.median *= edit.days_bad / d.bad; d.bad = edit.days_bad }
    if (good(edit.days_median)) d.median = edit.days_median
    d.median = Math.max(1, d.median); d.bad = Math.max(d.bad, d.median)
    const { dial, unit } = DIAL[e.type]
    const row: Row = { index: rows.length, id: e.id, key: k, type: e.type, target: who?.id ?? null, r: edit.off ? 0 : chanceToRate(chance), size: s, duration: d, share: q.share, bad_share: q.bad_share, in_years: e.in_years, off: edit.off === true, links: [], dial, wait: e.wait_days, passed: 0, imported: e.type === 'input_price' && abroad.has(who?.id ?? ''), regain: e.type === 'customer_lost' ? Math.min(1, Math.max(0, o.regain?.part ?? 0)) : 0, regain_days: Math.max(1, Math.round(o.regain?.days ?? 365)), ...extra }
    rows.push(row)
    const agree = (t: string) => t.replace(/\{who\} (\w+s)\b/g, (_, v) => `{who} ${verb(who?.name ?? '', v)}`), fillIn = (t: string) => upper(agree(t).replaceAll('{who}', inside(who?.name ?? '')))
    infos.push({
      key: k, id: e.id, type: e.type, target: row.target, target_name: who?.name ?? null, name: who ? agree(e.name).replace('{who}', bare(who.name)) : e.name, sentence: fillIn(e.sentence),
      per_year: edit.off ? 0 : chance, once_in: onceIn(edit.off ? 0 : chance), size: { ...s }, days: { ...d }, share: q.stops ? { typical: q.share, bad: q.bad_share } : null,
      bad_case: badCase(row, c, who?.name ?? null), bad_value: dial === 'size' ? s.bad : dial === 'duration' ? d.bad : dial === 'share' ? q.bad_share : 0, bad_unit: unit,
      confidence: e.confidence, assumptions: e.assumptions, sources: e.sources, in_years: e.in_years, same_measure: e.same_measure, wait_days: e.wait_days, edited: Object.keys(edit).length > 0, proposed_by_ai: e.ai,
    })
  }

  for (const e of LIBRARY) {
    const level = choose(e, c, x, o.frequency), p = e.per_year[level]
    const base = { id: e.id, type: e.engine, name: e.short, sentence: e.sentence, confidence: e.confidence, assumptions: e.assumptions, sources: e.sources, in_years: e.in_years, ai: false, same_measure: e.same_measure, wait_days: e.wait_days }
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
        push(fall ? { ...base, assumptions: [`Chance and size come from the ${fall.of.toLocaleString('en-US')} real stretches most like this company: ${fall.n} of them sold 10% less or worse over a year, and one in ten of those lost ${percent(fall.bad)} or more.`, ...base.assumptions] } : base, null,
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
  for (const b of o.extra_blows ?? []) {
    const all = [...c.customers, ...c.suppliers, ...(x.channels ?? [])], who = b.target === null ? null : all.find((a) => a.id === b.target) ?? null
    const cut = inRange(rows, b.type, b.target, b.size, b.duration)
    if (b.target !== null && !who) throw new RangeError(`Unknown target of the added blow: ${b.target}`)
    push({ id: b.id, type: b.type, name: b.name, sentence: b.sentence, confidence: { per_year: 'assumption', size: 'assumption', duration: 'assumption' }, assumptions: ['Size and days proposed by the AI, inside the range of the library. Its chance is that of the published blow it resembles.'], sources: [], in_years: true, ai: true, same_measure: 'Its chance is that of the published blow it resembles; its size and days are of the AI, inside the range of the library.', wait_days: b.type === 'lawsuit' ? LIBRARY.find((e) => e.engine === 'lawsuit')!.wait_days : 0 },
      who, b.per_year, { size: cut.size, duration: cut.duration, share: b.share ?? 0, bad_share: b.share ?? 0, stops: (b.share ?? 0) > 0 })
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

/** A15. A proposal of the AI never goes beyond the case one in ten of the library for the same kind of blow (and target, when it has it). A claim never
 *  goes over a month of sales. */
export function inRange(rows: readonly Row[], type: EventType, target: string | null, size: Row['size'], duration: Row['duration']): { size: Row['size']; duration: Row['duration']; cut: boolean } {
  const same = rows.filter((b) => b.type === type && b.id !== undefined), near = same.filter((b) => b.target === target), list = near.length ? near : same
  if (!list.length) return { size, duration, cut: false }
  const most = Math.min(type === 'lawsuit' ? 30.4375 : Infinity, Math.max(...list.map((b) => b.size.bad))), days = Math.max(...list.map((b) => b.duration.bad))
  const s = { median: Math.min(size.median, most), bad: Math.min(size.bad, most), max: Math.min(size.max, most) }, d = { median: Math.min(duration.median, days), bad: Math.min(duration.bad, days) }
  return { size: s, duration: d, cut: s.bad < size.bad || d.bad < duration.bad }
}
/** Two blows that cannot both count: the same customer leaves and goes bust, or what is imported gets dearer twice, once by its price and once by the currency. */
export const impossible = (a: Row, b: Row): boolean => a.type === 'customer_lost' && b.type === 'customer_lost' ? a.target === b.target : (a.type === 'currency' && b.type === 'input_price' && b.imported) || (b.type === 'currency' && a.type === 'input_price' && a.imported)

export function badCase(b: Row, c: Company, who: string | null): string {
  const d = Math.min(365, Math.round(b.duration.bad)), lasts = d >= 365 ? 'for the rest of the year' : `for ${d} days`, stops = b.bad_share >= 0.995 ? 'all sales' : `${percent(b.bad_share)} of sales`
  const total = c.customers.reduce((s, a) => s + a.share, 0), customer = c.customers.find((a) => a.id === b.target), supplier = c.suppliers.find((a) => a.id === b.target)
  switch (b.type) {
    case 'customer_lost': return `${percent((customer?.share ?? 0) / total)} of sales gone${b.size.bad >= 0.995 ? ', and nothing of what it owes is paid' : b.size.bad > 0 ? `, and ${percent(b.size.bad)} of what it owes is not paid` : ''}`
    case 'customer_late': return `${Math.round(b.size.bad)} days late ${lasts}`
    case 'demand_fall': return `${percent(b.size.bad)} less sales ${lasts}`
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
