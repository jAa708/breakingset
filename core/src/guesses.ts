// F7, F11 and F12: what nobody gave, how much it moves the result, and what changes when somebody answers. Every figure comes from running the company again.

import type { AverageYear, Company, Context, Growth, Guess, Options, SalesHistory } from './types.ts'
import type { Played } from './draw.ts'
import { open, survival, type Case, type Steps } from './run.ts'
import { LIBRARY } from './library.ts'
import { accountsOf } from './complete.ts'
import { paceOf } from './sales.ts'
import { inside, moneyIn, percent, round3 } from './format.ts'
import SECTORS from '../../data/sectors.json' with { type: 'json' }

/** Paths of the figures that nobody gave: the ones that the page says, the ones that core filled in as an assumption, and the three shares that the library takes when they are missing. */
function unsaid(k: Case): Set<string> {
  const x = k.given.context, out = new Set([...(k.options.guessed ?? []), ...k.filled.filter((f) => f.assumption && f.value !== 0).map((f) => f.field)])
  for (const s of SHARES) if (x[s] === undefined) out.add(`context.${s}`)
  return out
}
const SHARES = ['systems_share', 'key_person_share', 'premises_share'] as const
const BLOW: Record<string, string> = { systems_share: 'cyberattack', key_person_share: 'key_person', premises_share: 'premises_stop' }

/** F7. The first figure that nobody gave among the ones that a story rests on. */
export function guessBehind(k: Case, events: readonly Played[]): { field: string; value: number; text: string } | null {
  const said = unsaid(k), c = k.company, total = c.customers.reduce((s, a) => s + a.share, 0), money = moneyIn(c.currency)
  const ask = (field: string, value: number, what: string) => said.has(field) ? { field, value, text: `It rests on our guess: ${what}. Is it so?` } : null
  for (const e of events.flatMap((v) => v.also ? [v, { ...v, ...v.also }] : [v])) {
    const i = c.customers.findIndex((a) => a.id === e.target), j = c.suppliers.findIndex((a) => a.id === e.target), a = c.customers[i], s = c.suppliers[j], row = k.rows[e.row]
    const share = (field: string, without: string) => ask(field, e.share, row && row.bad_share > row.share * 1.01 ? `${without}, ${percent(row.share)} of your sales would stop in the usual case and ${percent(row.bad_share)} in a bad one, which is the one played here` : `${without}, ${percent(e.share)} of your sales would stop`)
    let found: ReturnType<typeof ask> = null
    switch (e.type) {
      case 'key_person': found = share('context.key_person_share', 'without one key person'); break
      case 'cyberattack': found = share('context.systems_share', 'without computers'); break
      case 'premises_stop': found = share('context.premises_share', 'without the premises'); break
      case 'channel_closed': { const n = (k.context.channels ?? []).findIndex((v) => v.id === e.target); found = ask(`context.channels.${n}.share`, e.share, `${percent(e.share)} of your sales come through ${inside(k.context.channels?.[n]?.name ?? 'one platform')}`); break }
      case 'customer_lost': case 'customer_late': case 'demand_fall': if (a) found = ask(`customers.${i}.share`, a.share / total, `${inside(a.name)} buys ${percent(a.share / total)} of what you sell`) ?? (a.pays_in_days > 0 ? ask(`customers.${i}.pays_in_days`, a.pays_in_days, `${inside(a.name)} pays ${a.pays_in_days} days later`) : null); break
      case 'supplier_fails': if (s) found = ask(`suppliers.${j}.stops_share`, s.stops_share, `without ${inside(s.name)}, ${percent(s.stops_share)} of your sales would stop`) ?? ask(`suppliers.${j}.buffer_days`, s.buffer_days, `what you keep of ${inside(s.name)} lasts ${s.buffer_days} days`) ?? ask(`suppliers.${j}.replace_days`, s.replace_days, `another one would take ${s.replace_days} days`); break
      case 'input_price': if (s) found = ask(`suppliers.${j}.cost_rate`, s.cost_rate, `what you buy from ${inside(s.name)} is ${percent(s.cost_rate)} of what you sell`); break
      case 'credit_cut': found = ask('line.drawn', c.line.drawn, `you use ${money(c.line.drawn)} of your credit line`) ?? ask('line.limit', c.line.limit, `your credit line is ${money(c.line.limit)}`); break
      case 'staff_cost': found = ask('payroll_month', c.payroll_month, `wages are ${money(c.payroll_month)} a month`); break
    }
    if (found) return found
  }
  return null
}

interface Known { name: string; unit: Guess['unit']; low: number; high: number; question: string }
/** What a path is, between which values it is tried, and what to ask. null: it is not a figure that can be tried. */
function known(k: Case, field: string, value: number): Known | null {
  const c = k.company, s = (SECTORS.sectors as Record<string, any>)[c.sector], money = moneyIn(c.currency), [, a, i, b] = /^(customers|suppliers)\.(\d+)\.(\w+)$/.exec(field) ?? [], who = a ? inside((c as any)[a][+i]?.name ?? '') : '', pct = percent(value)
  const range = (t: { low: number; typical: number; high: number } | undefined, whole = false): [number, number] => { const f = t && t.typical > 0 ? [t.low / t.typical, t.high / t.typical] : [0.5, 1.5]; return [f[0] * value, f[1] * value].map((v) => whole ? Math.round(v) : v) as [number, number] }
  const of = (name: string, unit: Guess['unit'], [low, high]: [number, number], question: string): Known => ({ name, unit, low, high, question })
  if (field.startsWith('context.')) {
    const key = field.slice(8)
    if (key in BLOW) {
      const e = LIBRARY.find((v) => v.id === BLOW[key])!.share!, most = Math.max(value, e.by_size?.[k.settings.size]?.[1] ?? e.by_sector?.[c.sector] ?? e.bad)
      return key === 'systems_share' ? of('Sales that stop without computers', 'share', [0, most], `We took ${pct}. Could you sell a normal day without computers?`)
        : key === 'key_person_share' ? of('Sales that stop without one key person', 'share', [0, most], `We took ${pct}. If one person left tomorrow, what part of your sales would go?`)
        : of('Sales that stop without the premises', 'share', [0, most], `We took ${pct}. If you could not open, what part would you still sell?`)
    }
    if (key === 'equipment_year') return of('Machines, vehicles and works bought in a year', 'money', range(s?.equipment), `We took ${money(value)} a year. What did you spend on them last year?`)
    if (key === 'taxes_owed') return null
    return null
  }
  if (b === 'pays_in_days') return of(`Days until ${who} pays`, 'days', range(s?.customers_pay_days, true), `We took ${value} days. When does the money really arrive?`)
  if (b === 'paid_in_days') return of(`Days until you pay ${who}`, 'days', range(s?.suppliers_paid_days, true), `We took ${value} days. When do you really pay?`)
  if (b === 'cost_rate') return of(`What you buy from ${who}`, 'share', range(s?.inputs), `We took ${pct} of what you sell. How much do you spend on it in a month?`)
  if (b === 'stops_share') return of(`Sales that stop without ${who}`, 'share', [0, Math.min(1, Math.max(value * 2, 0.5))], `We took ${pct}. How much could you sell without it?`)
  if (b === 'buffer_days' || b === 'stock_days' || b === 'replace_days') return of(b === 'replace_days' ? `Days to replace ${who}` : `Days that what you keep of ${who} lasts`, 'days', range(undefined, true), `We took ${value} days. Is it so?`)
  if (b === 'share') return of(`Part of your sales of ${who}`, 'share', [value * 0.5, Math.min(0.95, value * 1.5)], `We took ${pct}. Is it so?`)
  switch (field) {
    case 'other_variable_rate': return of('Other costs of each sale: cards, commissions, packaging, deliveries', 'share', [0, value * 1.5], `We added ${pct} of your sales on top of what you buy, ${money(round3(value * c.revenue_per_day * 365))} a year. Does what you told us already include it?`)
    case 'payroll_month': return of('Wages', 'money a month', range(s?.payroll), `We took ${money(value)} a month. How much do you pay?`)
    case 'rent_month': return of('Rent', 'money a month', range(s?.rent), `We took ${money(value)} a month. How much do you pay?`)
    case 'other_fixed_month': return of('Other bills of the month', 'money a month', range(s?.other), `We took ${money(value)} a month. How much are they?`)
    case 'owner_month': return of('What the owner takes', 'money a month', range(s?.owner), `We took ${money(value)} a month. How much do you take?`)
    case 'tax_month': return of('Tax on profits', 'money a month', range(undefined), `We took ${money(value)} a month. How much did you pay last year?`)
    case 'cash': return of('Money in the bank', 'money', range(s?.cash_days), `We took ${money(value)}. How much is there today?`)
    case 'grow_costs': return of('Costs that follow a rise in sales', 'share', [0, Math.min(1, value * 1.5)], `We took ${pct}. If you sold a third more, would you need more people?`)
  }
  return null
}
const put = (root: any, field: string, value: number) => { const keys = field.startsWith('context.') ? field.split('.') : ['company', ...field.split('.')]; let x = root; for (const key of keys.slice(0, -1)) x = x[key]; x[keys[keys.length - 1]] = value }
const read = (k: Case, field: string): number | undefined => { let x: any = field.startsWith('context.') ? { context: k.context } : { company: k.company }; for (const key of field.startsWith('context.') ? field.split('.') : ['company', ...field.split('.')]) x = x?.[key]; return typeof x === 'number' ? x : undefined }

/** F12. What nobody gave, from the figure that moves the result most. Each one is tried at its low and at its high value, on the same 400 years. */
export function* guessSteps(company: Company, context: Context = {}, options: Options = {}): Steps<Guess[]> {
  const o: Options = { ...options, years: 400, parts: undefined, search: undefined }, k = open(company, context, o), money = moneyIn(k.company.currency), out: Guess[] = []
  const run = (c: Company, x: Context) => { const v = open(c, x, o); return { got: survival(c, x, o) * 100, left: accountsOf(v.company, v.context).left } }
  const now = run(company, context); yield
  const fields = unsaid(k), purchases = fields.delete('purchases')
  if (purchases) for (let i = 0; i < k.company.suppliers.length; i++) fields.add(`suppliers.${i}.cost_rate`)
  for (const f of k.filled) if (f.value !== 0) fields.add(f.field)
  for (const field of fields) {
    const row = k.rows.find((b) => b.id === BLOW[field.slice(8)]), value = read(k, field) ?? row?.share, t = value === undefined ? null : known(k, field, value)
    if (value === undefined || !t || !(t.high > t.low)) continue
    const at = [t.low, t.high].map((v) => { const root = structuredClone({ company, context }); put(root, field, v); return run(root.company, root.context) }), got = [now, ...at].map((v) => v.got), left = [now, ...at].map((v) => v.left), points = Math.max(...got) - Math.min(...got), moves = Math.max(...left) - Math.min(...left)
    yield
    const say = (v: number) => t.unit === 'share' ? percent(v) : t.unit === 'days' ? `${Math.round(v)} days` : `${money(v)}${t.unit === 'money a month' ? ' a month' : ''}`, of_100 = (v: number) => Math.min(v < 100 ? 99 : 100, Math.max(v > 0 ? 1 : 0, Math.round(v)))
    out.push({ field, name: t.name, value, low: t.low, high: t.high, unit: t.unit, points, money: moves, question: t.question,
      text: `We took ${say(value)}. With ${say(t.low)} it gets through ${of_100(at[0].got)} of 100 years, and with ${say(t.high)}, ${of_100(at[1].got)}; now, ${of_100(now.got)}.${moves >= 1 ? ` What a normal year leaves goes from ${money(at[0].left)} to ${money(at[1].left)}.` : ''}` })
  }
  return out.filter((g) => g.points > 0 || g.money >= 1).sort((a, b) => b.points - a.points || b.money - a.money)
}
export function guessesOf(company: Company, context: Context = {}, options: Options = {}): Guess[] { const g = guessSteps(company, context, options); let n = g.next(); while (!n.done) n = g.next(); return n.value }

/** F11. Whether twelve months rise so evenly that it can be growth and not the season, and whether they add up to the normal day that is used. */
export function growthOf(history: SalesHistory, company: Company): Growth {
  const { per_month, straight, known: n } = paceOf(history), per_year = (1 + per_month) ** 12 - 1, rises = n >= 11 && straight >= 0.75 && per_year >= 0.1, money = moneyIn(company.currency)
  const last = history.values.slice(-12), given = last.filter((v): v is number => typeof v === 'number'), total = given.length ? given.reduce((s, v) => s + v, 0) * 12 / given.length : 0, normal = company.revenue_per_day * 365, apart = normal > 0 ? total / normal - 1 : 0
  return {
    rises, per_month, per_year, total, normal,
    question: rises ? `Your sales go up about ${percent(per_month)} each month. Are you growing, or is this your season?` : '',
    total_text: Math.abs(apart) > 0.02 ? `Your ${given.length} months add up to ${money(total)} a year${given.length < 12 ? ', at that pace' : ''}. The normal day that we use comes to ${money(normal)}: ${percent(Math.abs(apart))} ${apart > 0 ? 'less' : 'more'}. Which one is right?` : `Your months and the normal day that we use agree: about ${money(normal)} a year.`,
  }
}

/** F12 (K5, K7). What an answer changed, before and after. «The same» only when nothing did. `years`: how many of 100 it got through before, and now. */
export function whatChanged(before: AverageYear, after: AverageYear, field = '', years?: [number, number], currency = ''): { same: boolean; text: string } {
  const money = moneyIn(currency), left = (a: AverageYear) => a.accounts.lines[a.accounts.lines.length - 1].year, parts: string[] = [], differ = (a: number, b: number) => Math.abs(a - b) >= 1
  if (differ(left(before), left(after))) parts.push(`A normal year now leaves ${money(left(after))}; before, ${money(left(before))}.`)
  if (differ(before.bank.end, after.bank.end)) parts.push(`In the bank a year later: ${money(after.bank.end)}; before, ${money(before.bank.end)}.`)
  if (before.ran_out !== after.ran_out) parts.push(after.ran_out === null ? `Cash no longer runs out in a normal year; before, on ${before.ran_out_date}.` : `In a normal year cash runs out on ${after.ran_out_date}${before.ran_out === null ? '; before, it did not' : `; before, on ${before.ran_out_date}`}.`)
  if (years && years[0] !== years[1]) parts.push(`It gets through ${years[1]} of 100 years; before, ${years[0]}.`)
  const same = !parts.length
  if (/pays_in_days$/.test(field)) parts.push('Being paid later also means that more is owed to you today, and that money comes in this year.')
  return { same, text: same ? ['The normal year stays the same.', ...parts].join(' ') : parts.join(' ') }
}
