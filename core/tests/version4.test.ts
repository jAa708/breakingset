// The two judges and the three visitors of 23-Dec-2026 (CHANGES_V4.md): what belongs to the core.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXAMPLES, example, json, near, sales, sentences } from './helpers.ts'
import { nodeHelpers } from '../tools/helpers.ts'
import type { Company, Context, ExtraBlow, Options, Plan, Progress, StressResult } from '../src/types.ts'
import { averageYear, oneSet, oneYear, open, planNow, planYears, runNow, runStressTest } from '../src/run.ts'
import { DATES, gridPair, pairKey } from '../src/sets.ts'
import { prepare } from '../src/model.ts'
import { bad, createDraw, throwLuck } from '../src/draw.ts'
import { impossible } from '../src/library.ts'
import { offers } from '../src/protections.ts'
import { Workshop } from '../src/plans.ts'
import { accountsOf } from '../src/complete.ts'
import { portFromCore } from '../src/port.ts'
import { facts } from '../src/facts.ts'
import { moneyIn } from '../src/format.ts'

const JUDGE = json('core/tests/fixtures/judge.json').companies as Record<'canada' | 'japan' | 'mexico', { company: Company; context: Context }>
const first = (company: Company, context: Context, o: Options = {}) => runNow(company, context, { sales, years: 2000, search: 'first', ...o })
const kept = new Map<string, StressResult>()
/** The first round of a company, with the set that its example opens. */
const plain = (e: { company: Company; context: Context; about?: any }, o: Options = {}) => { const key = e.company.name + JSON.stringify(o); let r = kept.get(key); if (!r) kept.set(key, r = first(e.company, e.context, { focus: e.about?.focus ?? undefined, ...o })); return r }
const buysLess = (size: number, days: number): ExtraBlow => ({ id: 'ai_less', name: 'Supermarket buys less', sentence: 'x', type: 'demand_fall', target: 'supermarket', per_year: 0.04, size: { median: size, bad: size, max: size }, duration: { median: days, bad: days } })

// ---- the search -------------------------------------------------------------------------------------------------------------------
let whole_: Promise<{ r: StressResult; order: string[] }> | null = null
/** The haulier whole, with helpers, once. */
const haulier = () => whole_ ??= (async () => {
  const e = example('transport'), h = nodeHelpers(4), order: string[] = []
  try { return { r: await runStressTest(e.company, e.context, { sales, helpers: h }, (p: Progress) => { const k = p.kind === 'blows' ? `blows ${p.blows.final}` : p.kind === 'plans' ? `plans ${p.plans.final}` : p.kind; if (order.at(-1) !== k) order.push(k) }), order } } finally { h.close() }
})()
const pairsOf = (list: [number, number][]) => new Set(list.map(([a, b]) => pairKey(a, b)))

test('the four witnesses of the judge: each blow gets through alone, the two together do not, and the triangle says so', async () => {
  const { r } = await haulier(), k = open(example('transport').company, example('transport').context, { sales }), run = prepare(k.state, { fixedSales: true }), row = (key: string) => k.rows.find((b) => b.key === key)!, out = pairsOf(r.blows!.pairs_out)
  for (const [a, da, b, db, day] of [['customer_loss:supermarket', 15, 'input_price:fuel', 59, 329], ['customer_loss:supermarket', 0, 'cyberattack', 150, 209], ['customer_loss:supermarket', 0, 'premises_stop', 105, 209], ['customer_loss:cooperative', 15, 'late_payment:supermarket', 179, 209]] as const) {
    assert.equal(run.run([bad(row(a), da)], k.state.flat).broke, null); assert.equal(run.run([bad(row(b), db)], k.state.flat).broke, null)
    assert.equal(run.run([bad(row(a), da), bad(row(b), db)].sort((x, y) => x.day - y.day), k.state.flat).broke, day)
    assert.ok(out.has(pairKey(row(a).index, row(b).index)), `${a} and ${b}`)
    const c = r.blows!.pairs.find((p) => pairKey(p.a, p.b) === pairKey(row(a).index, row(b).index))!; assert.equal(c.state, 'breaks'); assert.ok(r.blows!.sets[c.set!].ran_out <= day, 'its worst dates, not the first that fail')
  }
  assert.equal(r.blows!.pairs_out.length, 34); assert.equal(r.blows!.count.all, 34); assert.match(r.blows!.count.text, /^At least 34 pairs/)
})
test('the grid is every combination of the dates: written again by hand, on some pairs of three companies', () => {
  for (const name of ['transport', 'cleaning', 'seller']) {
    const e = example(name), k = open(e.company, e.context, { sales }), run = prepare(k.state, { fixedSales: true }), rev = k.company.revenue_per_day, alone = k.rows.filter((b) => DATES.every((d) => run.run([bad(b, d)], k.state.flat).broke === null))
    for (let i = 0; i < alone.length; i += 4) for (let j = i + 1; j < alone.length; j += 5) {
      const [a, b] = [alone[i], alone[j]].sort((x, y) => x.index - y.index); if (impossible(a, b)) continue
      let best: { broke: number; room: number } | null = null
      for (const d of DATES) for (const f of DATES) { const s = run.run([bad(a, d), bad(b, f)].sort((x, y) => x.day - y.day), k.state.flat), v = { broke: s.broke ?? 999, room: s.min_room }; if (!best || v.broke < best.broke || (v.broke === best.broke && v.room < best.room)) best = v }
      const c = gridPair(run, a, b); assert.equal(c.broke ?? 999, best!.broke, `${name} ${a.key} ${b.key}`); assert.ok(Math.abs(c.min_room - best!.room) <= 1e-9 * Math.max(rev, Math.abs(best!.room)) * 1.01)
    }
  }
})
test('two rounds: the first as soon as it is, the counts only in the second; and with helpers the result is the same as in one thread', async () => {
  const { r, order } = await haulier()
  assert.deepEqual(order.filter((k) => !['years-chunk', 'plans-working', 'looking'].includes(k)), ['start', 'average', 'years', 'blows false', 'counts', 'range', 'why', 'remedy', 'plans false', 'blows true', 'first-step', 'plans true']); assert.ok(order.includes('looking'))
  assert.ok(r.blows!.final && r.plans!.final)
  const e = example('cleaning'), h = nodeHelpers(3), o = { sales, years: 1500, parts: ['blows', 'plans'] as any }
  try { const a = await runStressTest(e.company, e.context, { ...o, helpers: h }), b = runNow(e.company, e.context, o), clean = (x: StressResult) => JSON.stringify({ blows: x.blows, plans: x.plans }); assert.equal(clean(a), clean(b)) } finally { h.close() }
})

// ---- what a plan leaves -----------------------------------------------------------------------------------------------------------
test('each step says which pairs are the same, which are gone and which we had not found before, with the reason, and the years it saves and loses', async () => {
  const { r } = await haulier(), P = r.plans!, today = pairsOf(r.blows!.pairs_out), n = r.years!.n, steps = P.slider.map((i) => P.plans[i])
  // the table of the judge, on the whole grid: 22, 17, 13 and 12 pairs
  assert.deepEqual(steps.slice(0, 5).map((p) => p.pairs_left.length), [34, 22, 17, 13, 12])
  for (const p of steps.slice(1)) {
    const left = pairsOf(p.pairs_left), kept = pairsOf(p.pairs_kept), gone = pairsOf(p.pairs_gone), fresh = pairsOf(p.pairs_new)
    assert.equal(left.size, kept.size + fresh.size); assert.equal(today.size, kept.size + gone.size); for (const x of kept) assert.ok(today.has(x) && left.has(x)); for (const x of fresh) assert.ok(!today.has(x) && left.has(x)); for (const x of gone) assert.ok(today.has(x) && !left.has(x))
    const known = p.pairs_known.filter((x) => x.pair.some((i) => r.library[i].type === 'credit_cut')).length, cut = fresh.size - known, say = cut === fresh.size ? 'all of them' : String(cut)
    assert.match(p.pairs_text, new RegExp(`before 34\\. With this, ${left.size}: ${kept.size} of the same and ${fresh.size} that we had not found before\\..* In ${say} the bank cuts the credit: with a larger line there is more for the bank to cut\\.$`)); for (const [a, b] of p.pairs_new) assert.ok([a, b].some((i) => r.library[i].type === 'credit_cut'))
    assert.equal(p.net, p.back - p.lost); assert.equal(p.got_through, r.years!.got_through + p.net); assert.match(p.years_text, new RegExp(`^${p.back} saved, ${p.lost} lost: ${p.net} more\\. Some are lost because it has a price`)); assert.equal(p.through.reduce((a, b) => a + b, 0), p.got_through); assert.equal(p.through.length, n)
    // the price is a debt, and it is said beside it
    assert.ok(p.credit && p.credit.more === p.credit.limit - example('transport').company.line.limit); assert.match(p.credit!.text, /^Ask for €[\d,]+ more credit, €[\d,]+ in all\..* end owing €[\d,]+ on average, about €[\d,]+ of interest a year\.$/); assert.ok(near(p.credit!.interest_year, p.owes_after * p.credit!.rate))
    assert.match(p.price_text, /ask yours/); assert.match(p.when_text, /^Counted as if it were agreed today; it takes about \d+ days to have it\./)
  }
  const f = P.first_step!; for (const t of [steps.find((p) => p.price === P.plans[f.plan].price)!.pairs_text, P.plans[f.plan].years_text, P.plans[f.plan].credit!.text]) assert.ok(f.text.includes(t))
})
test('any plan that a person ticks is the same plan that the slider shows', () => {
  const e = example('cleaning'), o: Options = { sales, years: 1500 }, r = runNow(e.company, e.context, { ...o, parts: ['blows', 'plans'] }), p = r.plans!.plans[r.plans!.slider.at(-1)!], same = planNow(e.company, e.context, o, p.items.map(({ protection, level }) => ({ protection, level })))
  const bare = ({ on_frontier: _, ...x }: Plan) => x; assert.deepEqual(bare(same), bare(p)); assert.throws(() => planNow(e.company, e.context, o, [{ protection: 'second_channel', level: 1 }]), RangeError)
})
test('a plan that comes later than the hole of the story says so, and a measure of most of a year too', () => {
  const r = plain(example('cleaning')), late = r.plans!.plans.find((p) => p.ready_in > 29 && p.items.length)!
  assert.match(late.when_text, /The first payment missed in the year on the screen is on 30 January: it would arrive late\./)
  for (const e of EXAMPLES) for (const p of plain(e).plans!.plans) for (const t of p.items) { assert.match(t.ready_text, /^Once in place/); if (t.ready_in > 180) { assert.match(t.ready_text, /most of the year is over/); assert.match(p.when_text, /most of the year/) } }
})

test('a year that misses its first payment before the plan can be in place is not saved: it is counted apart, and its line stays as it was', () => {
  let some = 0, none = 0, apart = 0
  for (const e of [example('restaurant'), example('bookshop'), example('seller'), JUDGE.japan]) {
    const o: Options = { sales, years: 3000 }, r = runNow(e.company, e.context, { ...o, search: 'first', parts: ['years', 'plans'] }), was = r.years!, k = open(e.company, e.context, o), P = r.plans!
    // the plans of the slider, and a measure that takes 90 days
    const plans = [...P.slider.slice(1).map((i) => P.plans[i]), ...P.protections.filter((p) => p.judged && p.levels[0].ready_in >= 90).slice(0, 1).map((p) => planNow(e.company, e.context, { ...o, search: 'first' }, [{ protection: p.id, level: p.judged!.level }]))]
    for (const p of plans) {
      // the plan without the rule: every year run with it from the first day
      const list = offers(k.company, k.context, accountsOf(k.company, k.context)).offers, luck = throwLuck(k.rows, 1, 3000), w = new Workshop(k.state, list, luck, k.paths, {} as any), choice = Uint8Array.from(list, (v) => p.items.find((t) => t.protection === v.entry.id)?.level ?? 0), state = w.build(choice), run = prepare(state), draw = createDraw(state.rows, luck), path = new Float64Array(12), saves = (y: number) => { k.paths.fill(y, path); return run.run(draw(y, k.paths.slump(path), Infinity), path).broke === null }
      const with_ = planYears(e.company, e.context, o, p.items), changed = new Set(p.changed); let late = 0, back = 0
      for (let y = 0; y < 3000; y++) {
        assert.equal(with_.ran_out[y] < 0 ? 1 : 0, p.through[y]); if (was.ran_out[y] < 0) continue
        if (p.through[y]) { back++; continue }
        if (!saves(y)) continue
        // the plan would have saved it, had it come in time: it stays as it is without the plan
        const bare = oneYear(e.company, e.context, o, y), first_ = [...prepare(k.state, { keep: true }).run(bare.events.map((v) => ({ ...bad(k.rows[v.blow], v.day), size: v.size, duration: v.duration, share: v.share })), Float64Array.from(bare.sales)).cash].findIndex((v) => v < -1e-9)
        assert.ok(first_ < p.ready_in, `${e.company.name} ${y}: ${first_} ${p.ready_in}`); assert.ok(!changed.has(y))
        assert.equal(with_.ran_out[y], was.ran_out[y]); for (let i = 0; i < 92; i++) assert.equal(with_.money[y * 92 + i], was.money[y * 92 + i])
        const one = oneYear(e.company, e.context, o, y, p.items); assert.equal(one.ran_out, bare.ran_out); late++
      }
      assert.equal(back, p.back); assert.equal(p.got_through, was.got_through + p.back - p.lost); assert.equal(p.net, p.back - p.lost)
      assert.equal(late, p.late); apart += late
      if (p.late) { some++; assert.match(p.late_text, new RegExp(`^It takes about ${p.ready_in} days to have it: ${p.late.toLocaleString('en-US')} of the years that it could save would have run short before, and are not counted\\.$`)) } else { none++; assert.match(p.late_text, /to have it: none of the years that it saves runs short before\.$/) }
    }
    for (const p of P.protections) if (p.judged?.late) assert.match(p.reason, /run short before the \d+ days that it takes to have it, and are not counted/)
  }
  assert.ok(some > 0 && none > 0 && apart > 0, `${some} ${none} ${apart}`)
})
test('the haulier and the cleaning company have no year that runs short before their plan is there; what takes a year to have saves none of the year', () => {
  for (const name of ['transport', 'cleaning']) { const P = plain(example(name), { years: 10000 }).plans!; assert.ok(P.first_step, name); for (const i of P.slider) assert.equal(P.plans[i].late, 0, name); assert.ok(P.first_step!.text.includes(P.plans[P.first_step!.plan].late_text)); assert.equal(P.first_step!.text.match(/days? to have it/g)!.length, 1, 'said once') }
  const cap = plain(example('transport')).plans!.protections.find((p) => p.id === 'customer_cap')!; assert.equal(cap.judged!.saved, 0); assert.ok(cap.judged!.late > 0); assert.equal(cap.verdict, 'harms'); assert.match(cap.reason, /are not counted\./)
})

// ---- two dates and what waits --------------------------------------------------------------------------------------------------------
test('two dates in every story: the first payday that cannot be paid in full, and ten days in a row', () => {
  const sets = EXAMPLES.flatMap((e) => { const r = plain(e); return [...r.blows!.sets.map((s) => [e, s.hole, s.money, s.ran_out] as const), ...(r.average!.hole ? [[e, r.average!.hole, r.average!.money, r.average!.ran_out ?? -1] as const] : [])] }); let apart = 0
  for (const [e, h, , out] of sets) {
    const first_ = [...h.missing].findIndex((v) => v > 0), d = h.dates; assert.equal(d.first_short!.day, first_); assert.equal(d.first_short!.missing, h.missing[first_]); assert.equal(d.first_short!.payday, (first_ + 1) % 30 === 0); assert.equal(d.ten_days?.day ?? -1, out); assert.equal(d.worst!.missing, h.deepest)
    if (out >= 0) { assert.ok(first_ <= out); for (let t = out; t < out + 10; t++) assert.ok(h.missing[t] > 0); if (first_ < out) apart++ }
    assert.match(d.text, new RegExp(`cannot pay in full: ${d.first_short!.date}, .+ short\\.`)); void e
  }
  assert.ok(apart > 10, String(apart))
  const h = plain(example('transport')).blows!; assert.match(h.sets[h.main!].text, /cannot pay in full: 29 June, €9,450 short\. Ten days in a row without money: from 29 July\./)
  assert.match(averageYear(open(example('bookshop').company, example('bookshop').context, { sales })).text, /cannot pay in full: 19 July, .+ Ten days in a row without money: from 17 September\./)
})
test('a year that recovers says at what price: the owner, the machines, and the tax that is still owed and taken off', () => {
  const e = example('cleaning'), r = plain(e), s = r.blows!.sets[r.blows!.main!], k = open(e.company, e.context, { sales }), run = prepare(k.state, { keep: true }), l = run.run(s.events.map((v) => bad(k.rows[v.blow], v.day)), k.state.flat), w = s.hole.waits!, paydays = [...Array(365).keys()].filter((t) => t % 30 === 29 && t >= l.reacted!).length
  assert.equal(l.cuts.length, 1); assert.equal(l.cuts[0].back, null); assert.ok(w.still); assert.ok(near(w.owner, paydays * k.company.owner_month)); assert.ok(near(w.tax_owed, paydays * k.company.tax_month!)); assert.ok(near(w.machines, paydays * k.context.equipment_year! / 12))
  assert.ok(near(s.hole.ends_with, l.cash[364] - l.drawn[364] - w.tax_owed)); assert.match(s.text, /on the last day of the year they still are: the owner has not been paid £[\d,]+ and machines for £[\d,]+ were not bought\. £[\d,]+ of tax waited too, and the £[\d,]+ in the bank on the last day covers it: pay it first, before the owner\.$/); assert.match(w.tax_note!, /interest and penalties/)
  for (const x of EXAMPLES) for (const [path, t] of sentences(plain(x))) { if (!/repair/.test(path)) assert.doesNotMatch(t, /by itself/, path); assert.doesNotMatch(t, /taxes wait/, path) }
})
test('an owner who cannot live without pay: the café of the judge runs out on 28 August instead of getting through', () => {
  const j = JUDGE.japan, of = (x: Context) => averageYear(open(j.company, { ...j.context, ...x }, { sales }))
  assert.equal(of({}).ran_out, null); assert.equal(of({ owner_needs: j.company.owner_month }).ran_out_date, '28 August')
  const half = of({ owner_needs: j.company.owner_month / 2 }); assert.ok(half.waits!.owner > 0); assert.match(half.waits!.text, /besides the ¥110,000 a month to live on, which is paid/)
  // it changes nothing while nothing is cut, and the accounts are the same
  const e = example('laboratory'), a = averageYear(open(e.company, e.context, { sales })), b = averageYear(open(e.company, { ...e.context, owner_needs: 1e4 }, { sales })); assert.deepEqual([...a.cash], [...b.cash]); assert.deepEqual(a.accounts, b.accounts)
})

// ---- words ---------------------------------------------------------------------------------------------------------------------------
test('several blows that are each enough are not said to be needed together', () => {
  for (const name of ['canada', 'mexico'] as const) { const r = plain(JUDGE[name]); assert.equal(r.blows!.needed, 1); assert.match(r.blows!.enough_text!, /^Three different blows can each do it alone: /); for (const [p, t] of sentences(r)) assert.doesNotMatch(t, /(two|three|four) blows are enough/i, p) }
  const r = plain(example('transport')); assert.match(r.blows!.text, /^With steady sales, no single blow is enough, if costs are cut in time: it takes 2\.$/); assert.equal(r.blows!.fall_note, 'A lasting fall in sales counts as one blow.'); assert.equal(plain(example('cleaning')).blows!.fall_note, null)
})
test('the repair is given whenever the normal year does not pay for itself, also when one blow is needed', () => {
  const r = plain(JUDGE.japan); assert.equal(r.blows!.needed, 1); assert.ok(r.plans!.repair && r.plans!.repair.remedies.length >= 3); assert.deepEqual(r.plans!.repair, r.average!.repair); assert.match(r.plans!.text, /^Nothing of this list closes the gap of the month/)
  assert.equal(plain(example('laboratory')).plans!.repair, null)
})
test('the bridge is an estimate, says its cushion, and never asks the bank that cuts the credit', () => {
  let cut = 0, bank = 0
  for (const e of [...EXAMPLES, ...Object.values(JUDGE)]) for (const s of plain(e).blows!.sets) if (s.bridge) {
    assert.match(s.bridge.text, /an estimate of the money and of the days, with the same cuts and before fees and interest\. It is the .+ missing on the worst day and a tenth more\./); assert.ok(near(s.bridge.missing, s.hole.deepest))
    const r = plain(e), cuts = s.blows.some((b) => r.library[b].type === 'credit_cut'); if (cuts) { cut++; assert.ok(!s.bridge.ask.includes('bank')); assert.match(s.bridge.text, /another bank, because in this year yours cuts the credit/) } else { bank++; assert.equal(s.bridge.ask[0], 'bank') }
  }
  assert.ok(cut > 0 && bank > 0, `${cut} ${bank}`)
})
test('the first cause is the real one, weak sales included, and the headline says it before «it takes 2»', () => {
  const r = plain(example('transport')), w = r.why!; assert.equal(w.first_cause!.blow, null); assert.match(w.first_cause!.text, /weak sales, with no blow/); assert.match(w.headline, /^It gets through \d+ years of 100\. (More than half|\d+%) of the others need no blow: weak sales are enough\.$/)
  assert.equal(facts(r).find((f) => f.id === 'S3')!.value, 'weak sales, with no blow'); assert.match(plain(example('bookshop')).why!.first_cause!.text, /the company itself/); assert.equal(plain(example('seller')).why!.first_cause!.name, 'Currency falls')
})
test('how often: any size and this size, and a figure chosen for the company is not called measured', () => {
  for (const e of EXAMPLES) for (const b of plain(e).library) { assert.equal(b.often.any, b.per_year); assert.ok(b.often.strong <= b.often.any); assert.ok(b.often.text.startsWith(b.often.any_text)); if (b.often.strong < b.often.any) assert.ok(b.often.text.includes(b.often.strong_text)); else { assert.ok(b.often.text.includes('It is always this strong.')); assert.match(b.often.strong_text, /: it is always this strong\.$/) } assert.equal(b.often.from_text === null, b.id !== 'late_payment'); if (b.often.changed) { assert.equal(b.confidence.per_year, 'chosen'); assert.match(b.often.changed, /^Chosen for this company among the figures of its sources: /) } }
  const L = plain(example('transport')).library, fall = L.find((b) => b.id === 'sales_fall')!.often, staff = L.find((b) => b.id === 'staff_cost_jump')!
  assert.match(fall.text, /^A fall of 10% or more in a year: about once in 4 years\. One this strong: about once in 40 years\.$/); assert.equal(fall.changed, null); assert.match(staff.often.changed!, /5 in 100 years \(Western Europe\)\. All of them together: 25 in 100\./)
  const edited = plain(example('transport'), { edits: { staff_cost_jump: { per_year: 0.2 } } }).library.find((b) => b.id === 'staff_cost_jump')!; assert.equal(edited.often.changed, null); assert.equal(edited.often.any, 0.2)
})
test('protections: no «it harms», what helps this year is said to help, and there is a line for the largest customer and the premises', () => {
  for (const e of EXAMPLES) {
    const r = plain(e), P = r.plans!; assert.match(P.keep_cover, /the law, a contract or your bank requires/); assert.equal(Object.values(P.titles).length, 7)
    for (const p of P.protections) { assert.doesNotMatch(p.reason, /harms|sinks/i); if (p.verdict === 'harms') assert.match(p.reason, /^Its price weighs more than what it saves in one year\./) }
    const large = [...e.company.customers].filter((a) => !a.crowd).sort((a, b) => b.share - a.share)[0], want = r.library.flatMap((b, i) => (b.id === 'customer_loss' && b.target === large?.id) || b.id === 'premises_stop' ? [i] : [])
    for (const b of want) { const f = P.fears.find((x) => x.blow === b)!; assert.ok(f, `${e.file} ${r.library[b].name}`); assert.ok(f.in_plan || /not in the plan because|nothing of the list/.test(f.text), f.text) }
  }
})
test('the account of the year adds up, and the year is the month twelve times', () => {
  for (const e of [...EXAMPLES, ...Object.values(JUDGE)]) { const a = averageYear(open(e.company, e.context, { sales })), L = a.accounts.lines, left = L.at(-1)!; assert.equal(L.length, 7); for (const l of L) { assert.ok(l.label.length <= 26); assert.equal(l.year, 12 * l.month) } assert.equal(left.month, L.slice(0, -1).reduce((s, l) => s + l.month, 0)); assert.ok(Math.abs(left.year - a.accounts.left) < 0.004 * a.accounts.sales, String(left.year - a.accounts.left)); assert.match(a.bank.text, /^In the bank: .+ → .+/); assert.equal(a.bank.start, e.company.cash) }
})

// ---- sales that cannot be --------------------------------------------------------------------------------------------------------------
test('no month sells more than one and a half times its normal month, and a year that moves a lot is not called normal', () => {
  const e = example('transport'), m = moneyIn('EUR'); let most = 0, wild = 0
  const r = plain(e, { years: 3000 }), free = plain(e, { years: 3000, sales_cap: 1e9 }), top = (x: StressResult) => Math.max(...Array.from({ length: 3000 }, (_, y) => x.years!.money[y * 92 + 91]))
  for (const y of r.years!.examples) { for (const v of y.sales) most = Math.max(most, v); const c = y.sales.reduce((a, b) => a + b, 0) / 12 - 1; assert.ok(Math.abs(c - y.sales_change) < 1e-6); if (Math.abs(c) > 0.2) { wild++; assert.match(y.sales_text, /^Sales \d+% (over|under) a normal year\.$/) } else assert.equal(y.sales_text, 'Sales near those of a normal year.') }
  assert.ok(most <= 1.5 + 1e-6 && wild > 0); assert.equal(r.settings.sales_cap, 1.5); assert.match(r.settings.sales_cap_note, /our assumption/); assert.equal(free.settings.sales_cap, null)
  assert.ok(top(r) < 520000 && top(free) > 600000, `${m(top(r))} ${m(top(free))}`)
})

// ---- the ideas of the AI -----------------------------------------------------------------------------------------------------------------
test('one customer that buys less: its own sales and no others, on its own terms, and nothing before the day', () => {
  const e = example('transport'), blow = buysLess(0.7, 61), k = open(e.company, e.context, { sales, extra_blows: [blow] }), run = prepare(k.state, { keep: true }), row = k.rows.at(-1)!, none = run.run([], k.state.flat), total = none.sales_total, cash = none.cash.slice(), s = run.run([bad(row, 90)], k.state.flat)
  assert.equal(Math.round(total - s.sales_total), 92023); assert.deepEqual([...s.cash.slice(0, 90)], [...cash.slice(0, 90)])
  // sixty days later its smaller invoices arrive; until then nothing changes but what is bought for them
  const sent = run.sent([bad(row, 90)], k.state.flat).events; assert.deepEqual(sent.map((v) => [v.type, v.target, v.day, v.size, v.regain, v.regain_days]), [['customer_lost', 'supermarket', 90, 0, 1 - 0.7, 0], ['customer_lost', 'supermarket', 151, 0, 1, 0]])
  const port = portFromCore(e.company, e.context, sales), j = port.judge(blow, 0, null); assert.deepEqual(j.plays, ['The supermarket buys 70% less for 61 days, 21% of all sales; the others buy and pay as always.']); assert.deepEqual(j.cannot.map((c) => c.id).sort(), ['customer_fails:supermarket', 'customer_loss:supermarket', 'late_payment:supermarket'])
  for (const c of runNow(e.company, e.context, { sales, search: 'first', years: 1, parts: ['blows'], extra_blows: [blow] }).blows!.pairs) if (c.b === k.rows.length - 1 && k.rows[c.a].target === 'supermarket') assert.equal(c.state, 'impossible')
  const general = port.judge({ ...blow, target: null, size: { median: 0.21, bad: 0.21, max: 0.21 } }, 0, null); assert.deepEqual(general.plays, ['The sales of the whole company fall 21% for 61 days, and everybody pays as always.'])
  assert.throws(() => port.judge({ ...blow, target: 'fuel' }), /Unknown target/)
  const t = port.tryBlow({ type: 'demand_fall', target: 'supermarket', size: 0.7, duration: 61, share: 0 }); assert.equal(t.cut, false); assert.deepEqual(t.plays, j.plays)
  const g = example('restaurant'), guests = portFromCore(g.company, g.context, sales).judge({ ...blow, target: g.company.customers[0].id, size: { median: 0.2, bad: 0.2, max: 0.2 } }, 0, null).plays[0]; assert.match(guests, /^The guests buy 20% less/)
})
test('what there is for an idea: the cheapest measure with which its worst year gets through, looked for again', () => {
  const e = example('transport'), port = portFromCore(e.company, e.context, sales), blow = buysLess(0.7, 61), j = port.judge(blow), mate = j.with_each.find((w) => w.ran_out !== null)!
  assert.equal(port.answer(blow, 0, null), null, 'it gets through alone: nothing to answer')
  const a = port.answer(blow, 0, mate.id)!; assert.ok(a.got_through && a.ran_out === null); if (a.missing > 0) assert.match(a.text, /never ten in a row/); assert.match(a.text, /^What there is for this: .+\. Once in place, in about \d+ days, that year gets through on every date we tried/)
  // on every date, played apart
  const o: Options = { sales, extra_blows: [blow] }, k = open(e.company, e.context, o), me = k.rows.length - 1, other = k.rows.findIndex((b) => b.key === mate.id)
  for (const d of [0, 29, 90, 149, 209]) for (const f of [0, 59, 120, 209]) assert.equal(oneSet(e.company, e.context, o, [{ blow: me, day: d }, { blow: other, day: f }], [{ protection: a.protection, level: a.level }]).ran_out, -1, `${d} ${f}`)
})
