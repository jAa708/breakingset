// The five readers of the last round (CHANGES_V5.md, 23-Dec-2026): what belongs to the core. The letter and number of each test is the decision.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXAMPLES, example, json, near, sales, sentences } from './helpers.ts'
import type { Company, Context, Options, StressResult } from '../src/types.ts'
import { averageYear, oneSet, open, planNow, planYears, runNow } from '../src/run.ts'
import { H, prepare } from '../src/model.ts'
import { bad, createDraw, throwLuck } from '../src/draw.ts'
import { accountsOf } from '../src/complete.ts'
import { copy, offers } from '../src/protections.ts'
import { gridPair } from '../src/sets.ts'
import { growthOf, guessesOf, whatChanged } from '../src/guesses.ts'
import { exactIn, moneyIn } from '../src/format.ts'

type Given = { company: Company; context: Context; about?: any }
const JUDGE = json('core/tests/fixtures/judge2.json').companies as Record<'bakery' | 'inn' | 'studio', Given>
const kept = new Map<string, StressResult>()
const plain = (e: Given, o: Options = {}) => { const key = e.company.name + JSON.stringify(o); let r = kept.get(key); if (!r) kept.set(key, r = runNow(e.company, e.context, { sales, years: 2000, search: 'first', focus: e.about?.focus ?? undefined, ...o })); return r }
const LINE = [{ protection: 'credit_line', level: 3 }]
/** A seasonal park that lives on its cash: a loan, 92% paid at once, a hole before Easter that passes. Invented. */
const PARK: Given = {
  company: {
    name: 'Tern Bay Holiday Park', sector: 'tourism', currency: 'GBP', start_day: 0, revenue_per_day: 3000, season: [0.25, 0.3, 0.6, 1, 1.2, 1.4, 1.9, 2.1, 1.2, 0.9, 0.55, 0.6], cash: 48000,
    customers: [{ id: 'guests', name: 'The guests', share: 0.92, pays_in_days: 0, crowd: true }, { id: 'agency', name: 'The travel agency', share: 0.08, pays_in_days: 40, crowd: false }],
    suppliers: [{ id: 'food', name: 'The food wholesaler', cost_rate: 0.18, paid_in_days: 60, stops_share: 0.1, buffer_days: 3, stock_days: 3, replace_days: 5 }], other_variable_rate: 0.08, payroll_month: 34000, rent_month: 6000, other_fixed_month: 10500, owner_month: 3500, tax_month: 700,
    loans: [{ id: 'loan', payment_month: 6200, months_left: 60, balance: 310000 }], line: { limit: 0, drawn: 0, rate_year: 0.085 }, can_cut: { payroll: 0.2, other: 0.2, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 },
  } as Company, context: { people: 14, country: 'GB', equipment_year: 12000, taxes_owed: 0, systems_share: 0.2, key_person_share: 0.05, premises_share: 1 },
}
const ALL: Given[] = [...EXAMPLES, JUDGE.bakery, JUDGE.inn, JUDGE.studio, PARK]

// ---- F3, F4: two counts, and the hole that a plan leaves ------------------------------------------------------------------------------
test('F3 the 10,000 years have not moved, and beside them goes the stricter count, worked out here from the ledger', () => {
  for (const [name, got, paid] of [['transport', 9471, 9110], ['cleaning', 9480, 8924]] as const) {
    const e = example(name), y = runNow(e.company, e.context, { sales, parts: ['years'] }).years!, k = open(e.company, e.context, { sales }), run = prepare(k.state), draw = createDraw(k.rows, throwLuck(k.rows, 1, 10000)), path = new Float64Array(12)
    assert.equal(y.got_through, got); assert.equal(y.all_paid, paid)
    for (let p = 0; p < 10000; p += 3) { k.paths.fill(p, path); const s = run.run(draw(p, k.paths.slump(path), k.paths.crisisDay(p)), path); assert.equal(y.paid[p], s.broke === null && s.min_cash >= -1e-9 ? 1 : 0) }
    assert.match(y.paid_text, new RegExp(`^In ${paid.toLocaleString('en-US')} of the 10,000 years every payment is covered on its day\\. In ${(got - paid).toLocaleString('en-US')} more some payment is missed, never for ten days in a row\\.$`))
  }
})
test('F3 with a plan, both counts and how many of the saved ones still miss a payment: the same as living every year with it', () => {
  for (const [e, plan] of [[example('transport'), LINE], [JUDGE.studio, [{ protection: 'supplier_terms', level: 2 }, ...LINE]], [JUDGE.bakery, [{ protection: 'supplier_terms', level: 3 }]]] as [Given, typeof LINE][]) {
    const o: Options = { sales, years: 3000, search: 'first' }, p = planNow(e.company, e.context, o, plan), y = planYears(e.company, e.context, o, plan), was = runNow(e.company, e.context, { ...o, parts: ['years'] }).years!
    assert.equal(y.got_through, p.got_through); assert.equal(y.all_paid, p.all_paid); assert.ok(p.all_paid <= p.got_through)
    let short = 0; for (let i = 0; i < 3000; i++) if (was.ran_out[i] >= 0 && y.ran_out[i] < 0 && !y.paid[i]) short++
    assert.equal(p.saved_short, short); assert.ok(p.paid_text.includes(`Every payment is covered in ${p.all_paid.toLocaleString('en-US')} years, against ${was.all_paid.toLocaleString('en-US')} years today.`)); assert.ok(p.paid_text.includes(`${short.toLocaleString('en-US')} still miss a payment on some day`))
  }
})
test('F4 the pair on the screen with the €1,100 line: 11 days short, from 26 November, and it is the first thing that is said', () => {
  const e = example('transport'), pair = [{ blow: 6, day: 0 }, { blow: 8, day: 0 }], k = open(e.company, e.context, { sales }), at = (key: string) => k.rows.find((b) => b.key === key)!.index
  pair[0].blow = at('sales_fall'); pair[1].blow = at('input_price:fuel')
  const s = oneSet(e.company, e.context, { sales }, pair, LINE), { first_short, ten_days, worst } = s.hole.dates
  assert.equal(s.ran_out, -1); assert.equal(ten_days, null); assert.equal(s.outcome, 'misses-payments'); assert.equal(s.hole.days, 11)
  assert.equal(first_short!.date, '26 November'); assert.ok(near(first_short!.missing, 8851.32, 1e-5)); assert.equal(worst!.date, '26 December'); assert.ok(near(worst!.missing, 19554.46, 1e-5)); assert.ok(near(s.hole.last_day, 8759.02, 1e-5))
  assert.match(s.still_short!, /^It no longer goes ten days without money, but on 26 November it cannot pay in full: €8,850 short\. The worst day is 26 December, €19,600 short\. It is short on 11 days of the year, and on 31 December €8,760 is still missing\. By then it owes the €206,000 of its credit line: this delays the problem\.$/)
  assert.ok(s.text.includes(s.still_short!)); assert.ok(!/gets through/i.test(s.text)); assert.ok(s.ends.used_up)
  // today: ten days in a row
  const today = oneSet(e.company, e.context, { sales }, pair); assert.equal(today.outcome, 'runs-out'); assert.equal(today.still_short, null)
})
test('F4 a year without a missed payment that ends with the credit line used up is not «gets through»', () => {
  const e = example('transport'), r = plain(e, { years: 10000 }), P = r.plans!, main = r.blows!.sets[r.blows!.main!]; let delays = 0, good = 0
  for (const i of P.slider.slice(1)) { const s = oneSet(e.company, e.context, { sales }, main.events.map((v) => ({ blow: v.blow, day: v.day })), P.plans[i].items); if (s.outcome === 'delays') { delays++; assert.equal(s.hole.days, 0); assert.match(s.still_short!, /^It misses no payment, but on 31 December .* this delays the problem\.$/) } if (s.outcome === 'gets-through') good++ }
  assert.ok(delays > 0); assert.equal(good, 0)
  const c = example('cleaning'), k = open(c.company, c.context, { sales }), at = (key: string) => k.rows.find((b) => b.key === key)!.index, q = plain(c, { years: 10000 }).plans!, set = plain(c, { years: 10000 }).blows!.sets[plain(c, { years: 10000 }).blows!.main!]
  assert.deepEqual([...set.blows].sort(), [at('late_payment:hospital'), at('credit_cut')].sort()); const s = oneSet(c.company, c.context, { sales }, set.events.map((v) => ({ blow: v.blow, day: v.day })), q.plans[q.slider.at(-1)!].items); assert.equal(s.outcome, 'gets-through'); assert.equal(s.still_short, null)
})

// ---- the owner who needs to live ----------------------------------------------------------------------------------------------------------
test('owner_needs at nothing, a part and all of the pay: the whole search of plans ends, and the reserve is made of the rest', () => {
  for (const e of Object.values(JUDGE)) for (const part of [0, 0.4, e.context.owner_needs! / e.company.owner_month, 1]) {
    const context = { ...e.context, owner_needs: part * e.company.owner_month }, r = runNow(e.company, context, { sales, years: 300, search: 'first' }), k = open(e.company, context, { sales }), all = offers(k.company, k.context, accountsOf(k.company, k.context)), reserve = all.offers.find((o) => o.entry.id === 'cash_reserve'), free = e.company.owner_month * (1 - part)
    assert.ok(r.plans!.plans.length > 0)
    for (const l of reserve?.levels ?? []) { const s = structuredClone({ ...k.state, rows: [], finance: new Map() }) as any; l.apply(s); assert.ok(l.kept!.month <= free + 1e-6); for (const v of s.company.owner_keeps) assert.ok(v <= s.company.owner_month + 1e-6, `${e.company.name} ${part}: ${v}`); prepare({ ...s, rows: k.rows }).run([], k.state.flat) }
    if (part === 1) assert.match(all.cannot.find((c) => c.id === 'cash_reserve')!.reason, /what the owner needs to live/)
  }
  const inn = runNow(JUDGE.inn.company, JUDGE.inn.context, { sales, parts: ['years'] }).years!; assert.equal(inn.got_through, 1074); assert.equal(inn.all_paid, 0); assert.match(inn.paid_text, /^In none of the 10,000 years is every payment covered/)
})

// ---- pairs: what we had not found ------------------------------------------------------------------------------------------------------------
test('the five witnesses of the judge, on days out of the 37: each blow alone gets through', () => {
  const e = example('transport')
  for (const [set, plan, day] of [[[[6, 13], [12, 120]], [], 299], [[[2, 167], [5, 210]], [], 269], [[[0, 50], [5, 210]], [], 269], [[[2, 7], [10, 180]], LINE, 269], [[[4, 239], [6, 19]], LINE, 329]] as [number[][], typeof LINE, number][]) {
    const events = set.map(([blow, day]) => ({ blow, day })); assert.equal(oneSet(e.company, e.context, { sales }, events, plan).ran_out, day); for (const one of events) assert.equal(oneSet(e.company, e.context, { sales }, [one], plan).ran_out, -1)
  }
})
test('of the pairs that a plan brings, the ones that already fail today are said, with their days, and nobody calls any of them new', () => {
  const e = example('transport'), p = planNow(e.company, e.context, { sales, years: 200, focus: e.about.focus }, LINE), k = open(e.company, e.context, { sales }), cut = k.rows.find((b) => b.type === 'credit_cut')!.index, fall = k.rows.find((b) => b.key === 'sales_fall')!.index
  assert.equal(p.pairs_new.length, 6); assert.equal(p.pairs_known.length, 1); assert.deepEqual(p.pairs_known[0].pair, [fall, cut]); assert.deepEqual(p.pairs_known[0].days, [13, 120])
  for (const x of p.pairs_known) assert.equal(oneSet(e.company, e.context, { sales }, x.pair.map((blow, i) => ({ blow, day: x.days[i] }))).ran_out, x.ran_out)
  assert.ok(p.pairs_text.includes('and 6 that we had not found before. One of these 6 already fails today, on other start days: sales fall with bank cuts credit.')); assert.ok(p.pairs_text.includes('In 5 the bank cuts the credit: with a larger line there is more for the bank to cut.')); assert.ok(!/\bnew\b/.test(p.pairs_text))
})

// ---- F7, F8 ----------------------------------------------------------------------------------------------------------------------------------
test('F7 step 3 opens with the set behind more of the years that ran out; an example that opens with another one says so', () => {
  for (const e of ALL) {
    const r = runNow(e.company, e.context, { sales, years: 3000, search: 'first', parts: ['years', 'blows', 'why'] }), b = r.blows!; if (b.main === null) continue
    const same = b.sets.filter((s) => s.blows.length === b.sets[0].blows.length); assert.equal(b.main, 0); for (const s of same) assert.ok(s.behind! <= same[0].behind!); assert.equal(b.focus_note, null)
    // of one blow, the same count as «in plain words» of step 2; sales are counted there as «no blow»
    for (const s of same) if (s.blows.length === 1 && r.library[s.blows[0]].type !== 'demand_fall') assert.ok(near(s.behind! / r.why!.ran_out, r.why!.by_blow.find((x) => x.blow === s.blows[0])?.share ?? 0))
  }
  const h = plain(example('transport'), { years: 10000 }).blows!, top = h.sets[h.focus_note!.set]; assert.equal(h.focus_note!.text, 'This example opens with a pair that we chose. Each half is survived alone. The one behind more of the years that ran out than any other is supermarket leaves and sales fall: 76 of 529.'); assert.equal(top.behind, 76); assert.equal(h.sets[h.main!].behind, 34); assert.equal(h.sets[h.main!].behind_text, 'It is behind 34 of the 529 years that ran out.')
})
test('F7 a story that rests on a figure that nobody gave says which one, and why a tenth becomes more', () => {
  const e = example('transport'), context = { ...e.context, people: 4 }; delete (context as any).key_person_share
  const k = open(e.company, context, { sales }), person = k.rows.find((b) => b.type === 'key_person')!, s = oneSet(e.company, context, { sales }, [{ blow: person.index, day: 0 }])
  assert.equal(s.guess!.field, 'context.key_person_share'); assert.equal(s.guess!.text, 'It rests on our guess: without one key person, 10% of your sales would stop in the usual case and 60% in a bad one, which is the one played here. Is it so?')
  assert.equal(oneSet(e.company, e.context, { sales }, [{ blow: open(e.company, e.context, { sales }).rows.find((b) => b.type === 'key_person')!.index, day: 0 }]).guess, null)
  const said = oneSet(e.company, e.context, { sales, guessed: ['customers.0.pays_in_days'] }, [{ blow: 0, day: 0 }]).guess!; assert.equal(said.field, 'customers.0.pays_in_days'); assert.match(said.text, /the supermarket pays 60 days later/)
})
test('F8 in how many years they came, how many ran out and how many were as strong: counted again one by one', () => {
  const e = example('transport'), r = plain(e, { years: 10000 }), k = open(e.company, e.context, { sales }), draw = createDraw(k.rows, throwLuck(k.rows, 1, 10000)), path = new Float64Array(12), s = r.blows!.sets[r.blows!.main!], fuel = k.rows.find((b) => b.key === 'input_price:fuel')!.index, fall = k.rows.find((b) => b.key === 'sales_fall')!.index, hard = bad(k.rows[fuel], 0), low = bad(k.rows[fall], 0)
  let came = 0, out = 0, strong = 0
  for (let p = 0; p < 10000; p++) { k.paths.fill(p, path); const mean = path.reduce((a, b) => a + b, 0) / 12, ev = draw(p, k.paths.slump(path), k.paths.crisisDay(p)).find((v) => v.row === fuel); if (!ev || mean > 0.9) continue; came++; if (r.years!.ran_out[p] >= 0) out++; if (mean <= 1 - low.size && ev.size >= hard.size * (1 - 1e-9) && ev.duration >= hard.duration * (1 - 1e-9)) strong++ }
  assert.deepEqual([s.came, s.came_ran_out, s.came_as_hard], [came, out, strong]); assert.deepEqual([came, out], [466, 122])
  assert.equal(s.came_text, 'Both came, of any size (for sales, 10% or more under normal in the year), in 466 of 10,000 years, almost always weaker than here. 122 of those ran out.')
  assert.ok(plain(e, { years: 10000 }).settings.dates_note.startsWith('37 start days for each blow')); for (const [, t] of sentences(r)) assert.ok(!/every date|all dates/i.test(t), t)
})

// ---- F9 ------------------------------------------------------------------------------------------------------------------------------------------
test('F9 from what is left in the year to the bank: whole units that add up, and the last line is only rounding', () => {
  for (const e of ALL) {
    const k = open(e.company, e.context, { sales }), a = averageYear(k), b = a.to_bank, exact = exactIn(e.company.currency), sum = b.lines.reduce((s, l) => s + l.amount, 0)
    assert.equal(sum, b.change, e.company.name); assert.equal(b.end - b.start, b.change); assert.equal(b.start, Math.round(k.company.cash)); for (const l of b.lines) { assert.ok(Number.isInteger(l.amount)); assert.ok(b.text.includes(exact(l.amount)), l.label) }
    assert.equal(b.lines[0].amount, a.accounts.lines.at(-1)!.year); assert.equal(b.cuts, a.waits !== null); assert.equal(/^Costs were cut in this normal year/.test(b.text), b.cuts)
    // the rounding: that of each printed month, twelve times, and the days of a year whose twelve months are not all alike
    const rest = b.lines.find((l) => l.label === 'Rounding of the months')?.amount ?? 0, months = Math.abs(a.accounts.left - a.accounts.lines.at(-1)!.year)
    assert.ok(Math.abs(rest) <= months + 0.35 * k.company.revenue_per_day + 5, `${e.company.name}: ${rest}, ${months}`)
    // the end of the line, in figures that add up too
    const line = Math.round(a.money[H - 1]); if (line) assert.ok(a.line_text.startsWith(`The line ends at ${exact(line)} and the bank at ${exact(b.end)}.`)); else assert.match(a.line_text, /ends at zero/)
  }
  const c = averageYear(open(example('cleaning').company, example('cleaning').context, { sales })).to_bank; assert.deepEqual(c.lines.map((l) => l.label), ['What is left in the year', 'Credit line paid back', 'Less interest than a year with that debt', 'Rounding of the months']); assert.equal(c.lines[1].amount, -60000); assert.equal(c.change, 7615)
})

// ---- F11 -----------------------------------------------------------------------------------------------------------------------------------------
test('F11 twelve months that rise are asked about; if the company grows, the pace goes on and ties up money', () => {
  const e = example('cleaning'), month = e.company.revenue_per_day * 365 / 12, rising = { month: 12, values: Array.from({ length: 12 }, (_, m) => month * 1.02 ** (m - 5.5)) }, g = growthOf(rising, e.company)
  assert.ok(g.rises); assert.ok(near(g.per_month, 0.02, 1e-6)); assert.match(g.question, /^Your sales go up about 2% each month\. Are you growing, or is this your season\?$/)
  assert.ok(!growthOf({ month: 12, values: [1, 1, 2, 3, 5, 8, 9, 8, 5, 3, 1, 1] }, e.company).rises); assert.ok(!growthOf({ month: 12, values: new Array(12).fill(month) }, e.company).rises)
  assert.match(growthOf({ month: 12, values: new Array(12).fill(month * 0.8) }, e.company).total_text, /20% more\. Which one is right\?$/)
  const flat = open(e.company, e.context, { sales, history: rising }), grows = open(e.company, e.context, { sales, history: rising, growing: true }), b = averageYear(grows).to_bank
  assert.ok(flat.company.season[11] > flat.company.season[0] * 1.1); assert.deepEqual(grows.company.season.map((v) => v.toFixed(6)), open(e.company, e.context, { sales }).company.season.map((v) => v.toFixed(6)).map((_, i) => json('data/sectors.json').sectors['professional services'].season.typical[i].toFixed(6)))
  for (let m = 0; m < 12; m++) assert.ok(near(grows.state.flat[m], Math.min(1.5, 1.02 ** (m + 6.5)), 1e-6))
  const tied = b.lines.find((l) => /tie up/.test(l.label))!; assert.ok(tied.amount < 0); assert.equal(b.lines.reduce((s, l) => s + l.amount, 0), b.change)
  // that money, from the invoices of the last days of the year against those of the last days before it
  const c = grows.company, w = c.season.reduce((s, v) => s + v, 0) / 12, day = (t: number) => c.revenue_per_day * c.season[Math.min(11, Math.floor(((t % 365) + 365) % 365 / 30.4375))] / w * (t < 0 ? 1 : grows.state.flat[Math.floor(t / 30.4375)])
  let owed = 0; for (const a of c.customers) for (let i = 1; i <= a.pays_in_days; i++) owed += a.share * (day(365 - i) - day(-i)); assert.ok(Math.abs(-tied.amount - owed) < 0.03 * owed, `${tied.amount} ${owed}`)
})

// ---- F12 -----------------------------------------------------------------------------------------------------------------------------------------
test('F12 what nobody gave, from what moves most, with computers, key person and premises in it', () => {
  const e = JUDGE.bakery, context = { ...e.context }; delete context.systems_share; delete context.key_person_share; delete context.premises_share
  const l = guessesOf(e.company, context, { sales, guessed: ['other_variable_rate', 'customers.0.pays_in_days'] }), fields = l.map((g) => g.field)
  for (const f of ['context.systems_share', 'context.key_person_share', 'context.premises_share', 'other_variable_rate']) assert.ok(fields.includes(f), f)
  for (let i = 1; i < l.length; i++) assert.ok(l[i - 1].points > l[i].points || (l[i - 1].points === l[i].points && l[i - 1].money >= l[i].money))
  const cards = l.find((g) => g.field === 'other_variable_rate')!; assert.match(cards.question, /already include it\?$/); assert.ok(cards.money > 0); assert.match(l.find((g) => g.field === 'context.systems_share')!.question, /without computers\?$/); assert.ok(!guessesOf(e.company, e.context, { sales }).some((g) => g.field === 'other_variable_rate'))
})
test('F12 the extra pay of December is paid on 20 December and is in the wages of the year', () => {
  const e = JUDGE.bakery, extra = 40000, a = averageYear(open(e.company, e.context, { sales })), k = open(e.company, { ...e.context, extra_pay: extra }, { sales }), b = averageYear(k)
  assert.ok(near(b.accounts.wages - a.accounts.wages, extra)); const day = k.company.scheduled!.find((p) => p.amount === extra)!.day; assert.equal(day, 353 - k.company.start_day)
  assert.ok(b.cash[day - 1] - b.cash[day] > a.cash[day - 1] - a.cash[day] + extra - 1); assert.equal(b.to_bank.lines.reduce((s, l) => s + l.amount, 0), b.to_bank.change); assert.ok(!b.to_bank.lines.some((l) => /date/.test(l.label)))
  assert.equal(open({ ...e.company, start_day: 354 }, { ...e.context, extra_pay: extra }, { sales }).company.scheduled![0].day, 364)
})
test('F12 after an answer, what changed: «the same» only when nothing did', () => {
  const e = example('cleaning'), at = (c: Company) => averageYear(open(c, e.context, { sales })), a = at(e.company), less = structuredClone(e.company); less.suppliers[0].cost_rate = 0.02
  const v = whatChanged(a, at(less), 'suppliers.0.cost_rate', [95, 96], 'GBP'), money = moneyIn('GBP'); assert.ok(!v.same); assert.ok(v.text.startsWith(`A normal year now leaves ${money(at(less).accounts.lines.at(-1)!.year)}; before, ${money(a.accounts.lines.at(-1)!.year)}.`)); assert.match(v.text, /It gets through 96 of 100 years; before, 95\.$/); assert.ok(!/same/.test(v.text))
  const same = whatChanged(a, at(structuredClone(e.company))); assert.ok(same.same); assert.equal(same.text, 'The normal year stays the same.')
  const later = structuredClone(e.company); later.customers[2].pays_in_days = 60; assert.match(whatChanged(a, at(later), 'customers.2.pays_in_days', [95, 94], 'GBP').text, /that money comes in this year\.$/)
})

// ---- F13 -----------------------------------------------------------------------------------------------------------------------------------------
test('F13 nothing that ruins years is put among what is worth it, no price twice, each country once', () => {
  for (const e of ALL) {
    const r = plain(e), P = r.plans!, names = P.fears.flatMap((f) => f.answers)
    for (const p of P.protections) {
      if (p.judged && p.judged.sunk > p.judged.saved + 2 * Math.sqrt(p.judged.saved + p.judged.sunk)) assert.equal(p.verdict, 'harms', `${e.company.name} ${p.id}`)
      if (p.judged) for (const a of names.filter((x) => x.protection === p.id)) assert.equal(a.price, p.levels[p.judged.level - 1].price)
    }
    for (const p of P.plans) { assert.equal(new Set(p.price_countries).size, p.price_countries.length); for (const c of p.price_countries) assert.equal(p.price_text.split(c).length, 2, p.price_text) }
    for (const [at, t] of sentences(r)) { assert.ok(!/worth it in later years/i.test(t), at); assert.ok(!/(the United States).*and \1 and/.test(t), t) }
  }
  assert.equal(plain(JUDGE.bakery).plans!.protections.find((p) => p.id === 'second_supplier')!.verdict, 'harms')
})
test('F13 a seasonal company: averages are said as averages, the years with the bridge go first, and no measure costs what it frees', () => {
  const r = plain(PARK), a = r.average!, P = r.plans!, b = P.with_bridge
  assert.ok(a.hole && a.bridge, a.text); assert.ok(b); assert.ok(b!.got_through > r.years!.got_through); assert.equal(b!.got_through, r.years!.got_through + b!.back - b!.lost); assert.ok(b!.all_paid <= b!.got_through); assert.match(b!.text, /^With the bridge of the normal year, £[\d,]+ from .* to .*, it gets through \d+ of 100 years instead of \d+: /)
  for (const p of P.protections) for (const l of p.levels) assert.ok(!/invoice/i.test(l.name) || p.id !== 'faster_collection', l.name)
  for (const e of ALL) { const k = open(e.company, e.context, { sales }); for (const o of offers(k.company, k.context, accountsOf(k.company, k.context)).offers) if (o.entry.id === 'supplier_terms') for (const l of o.levels) { const s = structuredClone({ ...k.state, rows: [], finance: new Map() }) as any, had = s.company.cash; l.apply(s); assert.ok(l.price <= 0.55 * (s.company.cash - had) + 100, `${e.company.name}: ${l.price} for ${s.company.cash - had}`) } }
  for (const e of EXAMPLES) assert.equal(plain(e).plans!.with_bridge === null, plain(e).average!.bridge === null)
  // the same park losing money all year
  const poor = structuredClone(PARK.company); poor.rent_month += 9000; const lost = averageYear(open(poor, PARK.context, { sales })).repair!
  assert.match(lost.text, /^On average over the year, each month £[\d,]+ more goes out than comes in\. It is not the same all year: January is the worst month, £[\d,]+ short, and August the best, £[\d,]+ to spare\.$/); assert.ok(lost.worst_month!.money < 0 && lost.best_month!.money > 0)
  const loan = lost.remedies.find((x) => x.id === 'longer_loan')!; assert.ok(!/you still owe/.test(loan.text)); assert.match(loan.text, /costs more interest\.$/); if (loan.enough) assert.ok(!/not enough|all the same/.test(loan.text))
  if (loan.amount) assert.ok(loan.text.startsWith('The payments that you have left add up to £372,000.'), loan.text)
})
test('F20 tax that waited and that the money of the last day covers: «pay it first», and it is not said to be still owed', () => {
  let covered = 0, owed = 0
  for (const e of ALL) for (const s of plain(e).blows!.sets) { const w = s.hole.waits; if (!w || !w.tax_owed) continue; if (w.tax_covered) { covered++; assert.ok(s.ends.cash >= w.tax_owed); assert.match(w.tax_first!, /pay it first, before the owner\.$/); assert.ok(!/of tax is still owed/.test(w.text)) } else { owed++; assert.equal(w.tax_first, null); assert.match(w.text, /of tax is still owed/) } }
  assert.ok(covered > 0 && owed > 0)
})

// ---- F14 -----------------------------------------------------------------------------------------------------------------------------------------
test('F14 the year that justifies a loan is one that it closes, every payday, and the one that needs most of it', () => {
  let main = 0, other = 0, none = 0
  for (const e of ALL) {
    const r = plain(e), P = r.plans!, B = r.blows!, leaves = (p: typeof P.plans[number], s: { blows: number[] }) => s.blows.length === 1 ? p.singles_left.includes(s.blows[0]) : p.pairs_left.some(([a, b]) => s.blows.includes(a) && s.blows.includes(b)), bankCuts = (s: { blows: number[] }) => s.blows.some((b) => r.library[b].type === 'credit_cut')
    for (const i of P.slider.slice(1)) {
      const p = P.plans[i], closes = (s: typeof B.sets[number]) => { const v = oneSet(e.company, e.context, { sales }, s.events.map((x) => ({ blow: x.blow, day: x.day })), p.items); return v.ran_out === -1 && v.hole.days === 0 }, bank = p.credit !== null
      const could = B.sets.filter((s) => s.blows.length < 3 && closes(s) && !(bank && bankCuts(s)) && !leaves(p, s) && s.came >= Math.max(1, s.came_of / 1000))
      if (!p.closes) { none++; assert.equal(could.length, 0); assert.ok(p.closes_why); continue }
      const s = B.sets[p.closes.set]; assert.ok(could.includes(s)); assert.deepEqual(p.closes.blows, s.blows); assert.equal(p.closes.hole, s.hole); assert.ok(s.ran_out >= 0)
      const inTime = could.filter((v) => v.hole.dates.first_short!.day >= p.ready_in); assert.equal(p.closes.in_time, inTime.length > 0)
      const from = inTime.length ? inTime : could, most = Math.max(...from.map((v) => v.hole.deepest)); assert.ok(s.hole.deepest >= 0.95 * most); for (const v of from) if (v.hole.deepest >= 0.95 * most) assert.ok(p.closes.came >= v.came)
      assert.equal(p.closes.main, p.closes.set === B.main); if (p.closes.main) main++; else other++; assert.ok(p.closes.text.endsWith(s.came_text))
    }
  }
  assert.ok(main > 0 && other > 0 && none > 0, `${main} ${other} ${none}`)
  // the haulier with every blow of the library almost never drawn: the money closes the same pairs, and none came often enough to be told to a bank
  const e = example('transport'), rare = Object.fromEntries(plain(e).library.map((b) => [b.key, { per_year: 1e-5 }])), t = runNow(e.company, e.context, { sales, years: 2000, search: 'first', links: 'none', edits: rare }), told = planNow(e.company, e.context, { sales, years: 2000, search: 'first', links: 'none', edits: rare }, LINE)
  assert.ok(t.blows!.sets.length > 0); assert.equal(told.closes, null); assert.equal(told.closes_why, 'No year that this money closes on every date we tried came often enough.')
  assert.match(plain(JUDGE.inn).plans!.plans.at(-1)!.closes_why!, /^It runs short in a normal year/)
})

test('F14 the haulier whole: no letter names a pair that the plan leaves on other days, and each one gets through on every start day tried', () => {
  const e = example('transport'), p = planNow(e.company, e.context, { sales, focus: e.about.focus }, LINE), c = p.closes!, k = open(e.company, e.context, { sales })
  assert.equal(p.pairs_left.length, 13); assert.ok(!p.pairs_left.some(([a, b]) => c.blows.includes(a) && c.blows.includes(b))); assert.ok(c.came >= 10); assert.equal(c.came_of, 10000)
  assert.ok(p.pairs_left.some(([a, b]) => [a, b].map((i) => k.rows[i].key).sort().join() === 'sales_fall,supplier_fails:workshop'), 'the pair that the letter named before is one of the 13')
  const s = oneSet(e.company, e.context, { sales }, c.events.map((v) => ({ blow: v.blow, day: v.day })), LINE); assert.equal(s.hole.days, 0)
  const [a, b] = [...c.blows].sort((x, y) => x - y), after = open(e.company, e.context, { sales }), all = offers(after.company, after.context, accountsOf(after.company, after.context)).offers.find((o) => o.entry.id === 'credit_line')!, state = copy(after.state); all.levels[2].apply(state)
  assert.equal(gridPair(prepare(state, { fixedSales: true }), state.rows[a], state.rows[b]).broke, null)
})

// ---- debt, words ----------------------------------------------------------------------------------------------------------------------------------
test('«usually» only when more than half of the saved years end owing; always how many, and the mean', () => {
  const inn = plain(JUDGE.inn, { years: 10000 }).plans!, credit = inn.plans.filter((p) => p.credit).map((p) => p.credit!); assert.ok(credit.length); for (const c of credit) assert.equal(c.usually, false)
  assert.equal(plain(example('transport'), { years: 10000 }).plans!.plans[plain(example('transport'), { years: 10000 }).plans!.first_step!.plan].credit!.usually, true)
  for (const e of ALL) for (const p of plain(e).plans!.plans) if (p.credit?.owed_years) { assert.equal(p.credit.usually, p.credit.owed_years > p.back / 2); assert.match(p.credit.text, /In [\d,]+ of the [\d,]+ years that it saves you end owing .* on average/) }
  for (const e of ALL) for (const [at, t] of sentences(plain(e))) if (!/^\.(library|company|context|filled)/.test(at)) assert.ok(!/usually still owe/i.test(t), t)
})
test('the bridge says what it is, and the cleaning company says where its £60,000 went', () => {
  const c = plain(example('cleaning'), { years: 10000 }), s = c.blows!.sets[c.blows!.main!]; assert.ok(s.bridge!.text.includes('an estimate of the money and of the days, with the same cuts and before fees and interest'))
  const paid = s.story.find((f) => f.kind === 'credit-paid')!, cut = s.story.find((f) => f.kind === 'blow' && /cancels/.test(f.text))!; assert.ok(paid.day < cut.day); assert.match(cut.text, /the money that came in had paid back the £60,000/)
  assert.ok(!example('transport').about.chosen.every((t: string) => !/part time/.test(t)))
})
