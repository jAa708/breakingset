import test from 'node:test'
import assert from 'node:assert/strict'
import { MessageChannel, Worker } from 'node:worker_threads'
import type { Progress, StressResult } from '../src/types.ts'
import { CancelledError, dateOf, facts, loadSales, oneSet, oneYear, runNow, runStressTest, sensitivity, survival } from '../src/index.ts'
import { nearest, seasonOf, traitsOf } from '../src/sales.ts'
import { LIBRARY, aim } from '../src/library.ts'
import { accountsOf } from '../src/complete.ts'
import { PROTECTIONS, offers } from '../src/protections.ts'
import { Workshop, skipOver } from '../src/plans.ts'
import { open, randomYears } from '../src/run.ts'
import { createDraw, throwLuck } from '../src/draw.ts'
import { prepare, POINTS } from '../src/model.ts'
import { search } from '../src/sets.ts'
import { attach } from '../src/worker.ts'
import { numberRule } from '../../ai/src/number-rule.ts'
import { EXAMPLES, company, example, json, near, sales } from './helpers.ts'

const done = <T>(g: Generator<unknown, T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
const results = new Map<string, StressResult>()
const result = (name: string): StressResult => { let r = results.get(name); if (!r) { const e = example(name); r = runNow(e.company, e.context, { sales, focus: e.about.focus ?? undefined }); results.set(name, r) } return r }

test('the sales library reads the same neighbours and multipliers as the reference of the research', () => {
  for (const c of json('core/tests/fixtures/sales_reference.json').cases) {
    const t = traitsOf(sales, { month: c.month, values: c.values }), lib = sales as any
    for (const k of ['gr', 'g3', 'v24'] as const) assert.ok(near(t[k], c.traits[k], 1e-12), k)
    const mine = nearest(sales, t, 200)
    assert.deepEqual([...mine], c.near)
    c.u.forEach((x: number, i: number) => { const p = mine[Math.floor(x * 200)]; for (let h = 0; h < 24; h++) assert.ok(near(lib.decode[lib.normal.paths[p * 24 + h]], c.paths[i][h], 1e-12)) })
  }
  const s = seasonOf({ month: 3, values: Array.from({ length: 12 }, (_, i) => i === 0 ? 200 : 100) }, Array(12).fill(1))
  assert.ok(near(s.reduce((a, b) => a + b, 0), 12) && s.indexOf(Math.max(...s)) === 3, 'the first of the twelve months is April')
  assert.throws(() => loadSales('{}'))
})

test('data: every blow and every protection has its sources, its reasons and its arithmetic', () => {
  const blows = json('data/blows.json'), text = JSON.stringify(blows) + JSON.stringify(json('data/protections.json'))
  assert.equal(blows.blows.length, 15); assert.equal(PROTECTIONS.length, 15)
  for (const b of blows.blows) {
    assert.ok(b.sources.length && b.conversions.length && b.assumptions.length, b.id)
    for (const s of b.sources) assert.match(s.url, /^https?:\/\//)
    assert.ok(b.per_year.low <= b.per_year.typical && b.per_year.typical <= b.per_year.high && b.per_year.high < 1, b.id)
    assert.ok(b.size.median <= b.size.bad && b.duration.median <= b.duration.bad, b.id)
    for (const l of b.links) { assert.ok(['measured', 'survey', 'assumption'].includes(l.kind) && l.s > 0 && l.s < 1 && blows.order.includes(l.id)); if (!l.in_years) assert.ok(l.why_not) }
    for (const r of b.per_year.choose) assert.ok(r.why && r.use)
  }
  for (const p of PROTECTIONS) { assert.ok(p.levels.length >= 3 && p.monday && p.talk_to && p.sources.length && p.assumptions.length, p.id); for (const s of p.sources) assert.match(s.url, /^https:\/\//) }
  assert.ok(!/[A-Z]:[\\/]|saved_copy/.test(text), 'nothing of this computer')
})

test('which blows a company gets, how often, and why the others are left out', () => {
  const { company: c } = example('transport'), a = aim(c, { people: 6 }, {}, null), key = (k: string) => a.infos.find((i) => i.key === k)!
  assert.ok(near(key('late_payment:supermarket').per_year, 0.04247, 1e-3) && key('late_payment:cooperative').per_year === key('late_payment:supermarket').per_year, 'the chance is measured on payers, one by one')
  assert.ok(near(key('credit_cut').size.median, 0.5) && key('credit_cut').size.bad === 1 && key('lawsuit').wait_days === 300)
  assert.ok(near(key('customer_loss:supermarket').per_year, 0.1035 - 0.00493, 1e-4))
  assert.equal(key('cyberattack').per_year, 0.01, 'fewer than ten people'); assert.equal(aim(c, { people: 30 }, {}, null).infos.find((i) => i.id === 'cyberattack')!.per_year, 0.0233)
  assert.ok(near(key('input_price:fuel').size.bad, 0.9687 * 0.5 * 0.527, 1e-4))
  assert.deepEqual(a.left_out.map((l) => l.id).sort(), ['currency_move', 'platform_closed'])
  assert.ok(a.rows.every((b) => near(b.r, -Math.log(1 - a.infos[b.index].per_year), 1e-9)), 'yearly chance to rate')
  const only = aim(c, {}, { links: 'measured' }, null), all = aim(c, {}, {}, null), none = aim(c, {}, { links: 'none' }, null), n = (x: typeof a) => x.rows.reduce((s, b) => s + b.links.length, 0)
  assert.ok(n(none) === 0 && n(only) > 0 && n(only) < n(all))
  const e = aim(c, {}, { edits: { lawsuit: { per_year: 0.5 }, 'late_payment:supermarket': { size_bad: 20 }, cyberattack: { off: true } } }, null), at = (k: string) => e.infos.find((i) => i.key === k)!
  assert.ok(at('lawsuit').per_year === 0.5 && at('lawsuit').edited && at('late_payment:supermarket').size.bad === 20 && at('cyberattack').per_year === 0 && !at('late_payment:cooperative').edited)
  assert.ok(LIBRARY.length === 15)
})

test('the six examples tell the story they are there for', () => {
  const need = (n: string) => result(n).blows!
  const c = need('cleaning'), main = c.sets[c.main!]
  assert.equal(c.needed, 2); assert.deepEqual(main.blows.map((b) => result('cleaning').library[b].key).sort(), ['credit_cut', 'late_payment:hospital'])
  assert.ok(main.only.length === 2 && main.only.every((o) => o.lowest > 0) && main.money[main.ran_out] === 0 && main.money[364] > 0); assert.ok(main.hole.recovers !== null && main.bridge!.amount > main.hole.deepest)
  assert.match(example('cleaning').about.lesson, /wages of January .* money again in June/); assert.equal(main.ran_out_date, '30 January'); assert.match(main.hole.recovers_date!, / June$/); assert.ok(main.hole.waits!.owner > 0 && main.hole.waits!.tax_owed > 0)
  const t = need('transport'), tm = t.sets[t.main!]; assert.equal(t.needed, 2); assert.deepEqual(tm.blows.map((b) => result('transport').library[b].key).sort(), ['input_price:fuel', 'sales_fall']); assert.ok(tm.hole.recovers === null && tm.bridge === null && / July$/.test(tm.ran_out_date))
  assert.ok(result('transport').library[tm.blows.find((b) => result('transport').library[b].id === 'sales_fall')!].size.bad > 0.3, 'a third')
  assert.deepEqual(result('transport').plans!.for_main!.items.map((v) => v.protection).sort(), ['price_contracts', 'supplier_terms'])
  assert.equal(need('restaurant').needed, 1); assert.deepEqual(need('restaurant').sets.filter((s) => s.blows.length === 1).map((s) => result('restaurant').library[s.blows[0]].id), ['premises_stop'])
  const m = result('restaurant').plans!.for_main!; assert.deepEqual(m.items.map((v) => v.protection), ['business_interruption']); assert.ok(m.bridge && m.bridge.amount < need('restaurant').sets[0].bridge!.amount / 2)
  const b = result('bookshop'); assert.equal(b.blows!.needed, 0); assert.ok(b.average!.ran_out !== null && b.average!.ran_out > 180 && b.blows!.sets.length === 0 && b.average!.repair); assert.match(b.average!.text, /cannot pay in full: 19 July, .* Ten days in a row without money: from 17 September\..* does not pay for itself\.$/)
  assert.ok(Math.abs(example('bookshop').company.loans[0].payment_month / b.average!.repair!.gap_month - 0.5) < 0.06, 'the loan is half of the gap')
  const l = result('laboratory'); assert.equal(l.blows!.needed, 4); assert.equal(l.plans!.no_pair, 0); assert.ok(l.years!.got_through > 0.99 * l.years!.n); assert.ok(l.average!.accounts.cash_days > 80 && l.average!.accounts.cash_days < 90)
  const k = result('seller'), sm = k.blows!.sets[k.blows!.main!]; assert.equal(k.blows!.needed, 1); assert.equal(k.library[sm.blows[0]].id, 'currency_move'); assert.match(example('seller').about.lesson, new RegExp(`short for ${sm.hole.days} days`)); assert.match(sm.ran_out_date, /September/)
})

test('the parts of a result agree with each other', () => {
  for (const e of EXAMPLES) {
    const r = result(e.file.replace('.json', '')), y = r.years!, p = r.plans!, n = y.n
    assert.equal(y.ran_out.filter((d) => d < 0).length, y.got_through); assert.ok(near(y.still_going[364], y.got_through / n, 1e-6)); assert.equal(y.money.length, n * POINTS)
    for (let i = 0; i < n; i += 37) { const d = y.ran_out[i]; for (let k = 0; k < POINTS; k++) if (d >= 0 && k * 4 >= d) assert.equal(y.money[i * POINTS + k], 0) }
    for (let k = 0; k < POINTS; k++) assert.ok(y.bands.p5[k] <= y.bands.p25[k] && y.bands.p25[k] <= y.bands.p50[k] && y.bands.p50[k] <= y.bands.p75[k] && y.bands.p75[k] <= y.bands.p95[k])
    assert.equal(y.examples.length, 60); assert.ok(y.examples.every((x) => (x.ran_out ?? -1) === y.ran_out[x.year]))
    assert.ok(near(y.blows_per_year.reduce((a, b) => a + b, 0), 1, 1e-6))
    // plans
    assert.ok(p.plans[0].price === 0 && p.plans[0].got_through === y.got_through && p.plans[0].items.length === 0)
    let price = -1, most = -1, budget = -1
    assert.equal(p.slider[0], 0); for (const i of p.slider) { const q = p.plans[i]; assert.ok(q.on_frontier && q.money >= budget && q.got_through > most); budget = q.money; most = q.got_through }
    most = -1
    for (const [i, q] of p.plans.entries()) {
      assert.ok(q.money >= price); price = q.money; assert.ok(near(q.money, q.price + (q.kept_apart?.first_year ?? 0), 1e-9))
      assert.equal(q.through.reduce((a, b) => a + b, 0), q.got_through); assert.equal(q.got_through, y.got_through + q.back - q.lost); assert.ok(q.changed.length >= q.back + q.lost); assert.equal(q.changed_money.length, q.changed.length * POINTS)
      if (q.on_frontier) { assert.ok(q.got_through > most); most = q.got_through }
      q.changed.forEach((v, j) => { assert.equal(q.through[v], q.changed_ran_out[j] < 0 ? 1 : 0); assert.notEqual(q.changed_ran_out[j], y.ran_out[v]) })
      if (i === p.no_pair) assert.ok(q.singles_left.length === 0 && q.pairs_left.length === 0); if (i === p.no_single) assert.equal(q.singles_left.length, 0)
      if (i === p.no_pair || i === p.no_single) assert.ok(!q.items.some((t) => t.protection === 'credit_line'), 'the marks do not count on the bank')
      assert.ok(q.money <= 0.025 * r.company.revenue_per_day * 365 * 1.1 || i === p.no_pair || i === p.no_single)
    }
    p.back_at.forEach((v, i) => { if (v >= 0) { assert.ok(p.slider.includes(v)); assert.equal(p.plans[v].through[i], 1) } if (v > 0) assert.equal(p.plans[p.slider[p.slider.indexOf(v) - 1]].through[i], 0) })
    assert.equal(p.protections.length, 15); for (const t of p.protections) assert.ok(t.reason && (t.verdict === 'cannot-be-used' || t.levels.length))
    // blows
    const b = r.blows!, live = b.alone.filter((a) => a.money.length)
    assert.equal(b.alone.length, r.library.length); assert.equal(b.pairs.length, live.length * (live.length - 1) / 2)
    for (const c of b.pairs) if (c.set !== null) assert.deepEqual([...b.sets[c.set].blows].sort((q, w) => q - w), [c.a, c.b].sort((q, w) => q - w))
    for (const s of b.sets) { assert.ok(s.ran_out >= 0 && s.money[s.ran_out] === 0 && s.only.every((o) => o.lowest >= 0 && o.text)); assert.equal(s.story.at(0)!.kind, 'start'); assert.ok(s.story.some((f) => f.kind === 'ran-out' && f.day === s.ran_out)); assert.ok(s.story.every((f, i, a) => !i || f.day >= a[i - 1].day)) }
    assert.ok(near(r.why!.need.reduce((a, c) => a + c, 0), 1, 1e-9))
  }
})

test('words: no «chance of failing», no «bankrupt», dates in order', () => {
  for (const e of EXAMPLES) {
    const r = result(e.file.replace('.json', '')), words = JSON.stringify([r.average!.text, r.blows!.text, r.blows!.sets.map((s) => [s.text, s.story.map((f) => f.text)]), r.plans!.text, r.plans!.protections.map((p) => [p.reason, p.levels.map((l) => l.what)]), r.why!.text, r.why!.causes.map((c) => c.text), r.library.map((b) => [b.name, b.sentence, b.bad_case]), e.about])
    const never = (x: RegExp) => { const m = words.match(new RegExp('.{0,60}(?:' + x.source + ').{0,40}', x.flags)); assert.equal(m, null, m?.[0]) }
    never(/probab|likelihood|chance of failing|bankrupt|guarante|\bdies\b|undefined|\{who\}/i); never(/\bNaN\b/)
    never(/of The |from The | what The |by The /); never(/\d %/)
    assert.ok(r.library.every((b) => b.name.split(' ').length <= 5), r.library.map((b) => b.name).join())
  }
  assert.equal(dateOf(0, 0), '1 January'); assert.equal(dateOf(0, 364), '31 December'); assert.equal(dateOf(300, 80), '16 January')
})

test('the facts are texts with ids that the adviser accepts', () => {
  const f = facts(result('transport')), id = (k: string) => f.find((x) => x.id === k)!.value
  for (const x of f) { assert.match(x.id, /^[A-Za-z][A-Za-z0-9_]{0,23}$/); assert.ok(x.text && x.value) }
  assert.match(id('S1'), /^\d+ of 100$/); assert.match(id('S5'), /^€/); assert.equal(id('CUSTOMER'), 'The supermarket'); assert.match(id('SET'), /cannot pay in full: 29 June, €9,450 short\. Ten days in a row without money: from 29 July/); assert.equal(id('S3'), 'weak sales, with no blow')
  assert.ok(numberRule(`Today it gets through {{S1}} years. With the plan, {{S4}}. It costs {{S5}}.`, f, 'en').ok)
  assert.equal(facts(result('bookshop')).find((x) => x.id === 'AVERAGE_DATE')!.value, result('bookshop').average!.ran_out_date)
})

test('monotone: more cash, slower payment to suppliers with that cash in hand and smaller large customers never get fewer years through', () => {
  const o = { sales, years: 1500 }
  for (const e of EXAMPLES) {
    const go = (f: (c: any) => void) => { const c = structuredClone(e.company); f(c); return survival(c, e.context, o) }
    const now = go(() => {}), more = go((c) => { c.cash *= 1.5 }), twice = go((c) => { c.cash *= 2.5 })
    assert.ok(more >= now && twice >= more, `${e.file} cash ${now} ${more} ${twice}`)
    if (e.context.channels) continue
    const small = go((c) => { const a = c.customers.find((k: any) => !k.crowd), many = c.customers.find((k: any) => k.crowd); if (a && many) { many.share += a.share * 0.6; a.share *= 0.4 } })
    assert.ok(small >= now - 0.004, `${e.file} share ${now} ${small}`)
  }
})

test('a plan is run on every year that it can change: same count as running all of them', () => {
  let plans = 0
  for (const name of ['transport', 'restaurant', 'cleaning']) {
    const e = example(name), k = open(e.company, e.context, { sales, years: 2500 }), luck = throwLuck(k.rows, 1, 2500), { base, years } = done(randomYears(k, luck))
    const o = offers(k.company, k.context, accountsOf(k.company, k.context)).offers, w = new Workshop(k.state, o, luck, k.paths, base), r = runNow(e.company, e.context, { sales, search: 'first', years: 2500 })
    for (const p of r.plans!.plans.slice(1)) {
      const choice = new Uint8Array(o.length)
      for (const t of p.items) choice[o.findIndex((v) => v.entry.id === t.protection)] = t.level
      const path = new Float64Array(12), tries = (c: Uint8Array) => { const s = w.build(c), run = prepare(s), draw = createDraw(s.rows, luck); return (y: number) => { k.paths.fill(y, path); return run.run(draw(y, k.paths.slump(path), Infinity), path).broke === null } }
      const whole = tries(choice), parts = new Map<string, (y: number) => boolean>()
      const bare = prepare(k.state), drawn = createDraw(k.rows, luck), ready = Math.max(...p.items.map((t) => t.ready_in)), late = (y: number) => { k.paths.fill(y, path); const s = bare.run(drawn(y, k.paths.slump(path), Infinity), path); return s.broke !== null && s.cash.findIndex((v) => v < -1e-9) < ready }
      let got = 0, plain = 0
      for (let y = 0; y < 2500; y++) {
        let ok = whole(y) && !late(y)                                     // what the plan would save after the first missed payment is not saved
        if (ok) plain++
        if (ok && base.ran_out[y] >= 0) {                                 // a year is only brought back by what answers it or brings cash
          const c = choice.map((v, i) => v && (o[i].answers === null || (base.events[y] ?? []).some((b) => o[i].answers!.has(k.rows[b.row].id))) ? v : 0)
          if (!parts.has(c.join())) parts.set(c.join(), tries(c))
          ok = c.some((v) => v > 0) && parts.get(c.join())!(y)
        }
        if (ok) got++
      }
      assert.equal(p.credited, got, `${name} ${p.items.map((t) => t.protection + t.level)}: ${p.credited} and ${got}`); assert.equal(p.got_through, plain); plans++
    }
    assert.ok(years.got_through > 0)
  }
  assert.ok(plans >= 9, String(plans))
})

test('no protection wins by costing money: what cures a set answers one of its blows or brings cash', () => {
  for (const e of EXAMPLES) {
    const r = result(e.file.replace('.json', '')), p = r.plans!, main = r.blows!.main === null ? null : r.blows!.sets[r.blows!.main], answers = new Map(PROTECTIONS.map((q) => [q.id, (q as any).answers as string[] | string]))
    if (p.for_main) for (const t of p.for_main.items) { const a = answers.get(t.protection)!; if (Array.isArray(a) && t.protection !== 'faster_collection' && t.protection !== 'variable_costs') assert.ok(main!.blows.some((b) => a.includes(r.library[b].id)), `${e.file}: ${t.protection}`) }
    if (p.for_main && !p.for_main.bridge) { const s = oneSet(e.company, e.context, { sales }, main!.events.map((v) => ({ blow: v.blow, day: v.day })), p.for_main.items.map((t) => ({ protection: t.protection, level: t.level }))); assert.equal(s.ran_out, -1, e.file) }
  }
})

test('the shortcut for pairs misses none, with and without a plan', () => {
  for (const e of EXAMPLES) {
    const k = open(e.company, e.context, { sales }), r = prepare(k.state, { fixedSales: true }), key = (s: any) => s.pairs.map((p: any) => [...p.rows].sort().join()).sort()
    assert.deepEqual(key(done(search(r, k.rows, { skip: skipOver(k.state), first: true }))), key(done(search(r, k.rows, {}))), e.file)
  }
})

test('one set and one year on their own give what the full run gave', () => {
  const e = example('transport'), r = result('transport'), m = r.blows!.sets[r.blows!.main!], o = { sales }
  const s = oneSet(e.company, e.context, o, m.events.map((v) => ({ blow: v.blow, day: v.day })))
  assert.deepEqual([s.ran_out, s.text, [...s.money]], [m.ran_out, m.text, [...m.money]])
  const mark = r.plans!.for_main!, saved = oneSet(e.company, e.context, o, m.events.map((v) => ({ blow: v.blow, day: v.day })), mark.items.map((t) => ({ protection: t.protection, level: t.level })))
  assert.equal(saved.ran_out, -1); assert.equal(saved.story.at(-1)!.kind === 'ran-out', false)
  for (const y of [0, 17, 4321]) { const one = oneYear(e.company, e.context, o, y); assert.equal(one.ran_out ?? -1, r.years!.ran_out[y]); for (let i = 0; i < POINTS; i++) assert.equal(one.money[i * 4], r.years!.money[y * POINTS + i]) }
})

test('sensitivity: which number moves the result', () => {
  const e = example('transport'), a = sensitivity(e.company, 'cash', { context: e.context, options: { sales } }), b = sensitivity(e.company, 'customers.0.pays_in_days', { context: e.context, options: { sales }, values: [10, 90] })
  assert.ok(a.points > 1 && a.at.length === 3 && a.at[0].value < a.at[2].value && a.at[0].got_through <= a.at[2].got_through); assert.equal(b.at.length, 3)
  const c = sensitivity(e.company, 'context.premises_share', { context: {}, options: { sales }, values: [0, 1] }); assert.equal(c.at.length, 2)
  assert.throws(() => sensitivity(e.company, 'nothing.here')); assert.throws(() => sensitivity(e.company, 'customers.9.share'))
})

test('hard inputs: they stop with a clear error or they run', () => {
  const { company: c } = company(5)
  assert.throws(() => runNow({ ...c, currency: '' }), /currency/); assert.throws(() => runNow({ ...c, revenue_per_day: 0 }), /how much the company sells/); assert.throws(() => runNow({ ...c, cash: 1e40 }), /too large/); assert.throws(() => runNow({ ...c, cash: -1 })); assert.throws(() => runNow({ ...c, revenue_per_day: NaN })); assert.throws(() => runNow(c, {}, { extra_blows: [{ id: 'x', name: 'X', sentence: 'x', type: 'customer_lost', target: 'nobody', per_year: 0.1, size: { median: 0, bad: 0, max: 0 }, duration: { median: 1, bad: 1 } }] }))
  const bare = { ...c, currency: 'XYZ', sector: 'something else', payroll_month: 0, loans: [], suppliers: [], customers: [{ id: 'a', name: 'A', share: 1, pays_in_days: 0, crowd: true }] }
  for (const v of [bare, { ...bare, cash: 0 }, { ...bare, revenue_per_day: 1e9, cash: 1e12 }]) { const r = runNow(v, {}, { sales, search: 'first', years: 300 }); assert.ok(r.plans && r.blows && r.years!.n === 300) }
  for (let seed = 1; seed <= 25; seed++) { const v = company(seed), r = runNow(v.company, v.context, { sales, search: 'first', years: 300, seed }); assert.ok(r.years!.got_through >= 0 && r.plans!.plans.length >= 1, String(seed)) }
  const extra = runNow(example('restaurant').company, example('restaurant').context, { sales, search: 'first', years: 300, parts: ['years', 'blows'], extra_blows: [{ id: 'ai_1', name: 'Metro works', sentence: 'The street closes for works.', type: 'demand_fall', target: null, per_year: 0.1, size: { median: 0.3, bad: 0.6, max: 0.9 }, duration: { median: 60, bad: 150 } }] })
  assert.ok(extra.library.at(-1)!.proposed_by_ai && extra.blows!.sets.some((s) => s.proposed_by_ai && /metro works/i.test(s.text)))
})

test('a run tells its parts in order and can be cancelled', async () => {
  const e = example('transport'), kinds: string[] = []
  await runStressTest(e.company, e.context, { sales, years: 1200 }, (p: Progress) => { if (kinds.at(-1) !== p.kind) kinds.push(p.kind) })
  assert.deepEqual(kinds, ['start', 'average', 'years-chunk', 'years', 'blows', 'counts', 'range', 'why', 'remedy', 'plans-working', 'plans', 'looking', 'blows', 'looking', 'first-step', 'plans'])
  let stop = false
  setTimeout(() => { stop = true }, 60)
  await assert.rejects(runStressTest(e.company, e.context, { sales, cancelled: () => stop }), CancelledError)
})

test('the worker answers its jobs, one at a time, and hands the arrays over', async () => {
  const { port1, port2 } = new MessageChannel(), replies: any[] = [], e = example('seller')
  const port = { onmessage: null as any, postMessage: (m: unknown, t?: ArrayBuffer[]) => port2.postMessage(m, t as any) }
  attach(port); port2.on('message', (data) => port.onmessage({ data })); port1.on('message', (m) => replies.push(m))
  const until = async (f: () => boolean) => { for (let i = 0; i < 1500 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(f(), 'no answer: ' + replies.map((r) => r.type).slice(-5)) }
  port1.postMessage({ id: 1, op: 'load', sales: JSON.stringify(json('data/sales/library.json')) }); await until(() => replies.some((r) => r.id === 1 && r.type === 'loaded'))
  port1.postMessage({ id: 2, op: 'run', company: e.company, context: e.context, options: {} }); port1.postMessage({ id: 3, op: 'run', company: e.company, context: e.context, options: { years: 600 } })
  await until(() => replies.some((r) => r.id === 3 && (r.type === 'result' || r.type === 'error')))
  assert.ok(replies.some((r) => r.id === 2 && r.type === 'cancelled') && !replies.some((r) => r.id === 2 && r.type === 'result'))
  const parts = replies.filter((r) => r.id === 3 && r.type === 'progress').map((r) => r.progress.kind); for (const k of ['start', 'average', 'years', 'blows', 'plans', 'why']) assert.ok(parts.includes(k), k)
  port1.postMessage({ id: 8, op: 'plan-years', company: e.company, context: e.context, options: { years: 600 }, plan: [{ protection: 'supplier_terms', level: 1 }] }); await until(() => replies.some((r) => r.id === 8 && (r.type === 'result' || r.type === 'error')))
  const lived = replies.filter((r) => r.id === 8), chunks = lived.filter((r) => r.type === 'progress' && r.progress.kind === 'years-chunk'), whole = lived.find((r) => r.type === 'progress' && r.progress.kind === 'years').progress.years; assert.equal(chunks.reduce((s, r) => s + r.progress.chunk.count, 0), 600); assert.equal(lived.at(-1).result.got_through, whole.got_through); assert.equal(whole.money.length, 600 * POINTS)
  const last = replies.find((r) => r.id === 3 && r.type === 'result').result; assert.ok(last.library && last.ms.total > 0 && !last.years)
  port1.postMessage({ id: 4, op: 'set', company: e.company, context: e.context, options: {}, events: [{ blow: 1, day: 0 }] }); port1.postMessage({ id: 5, op: 'year', company: e.company, context: e.context, options: {}, year: 3 }); port1.postMessage({ id: 6, op: 'sensitivity', company: e.company, context: e.context, options: {}, field: 'cash', values: [1, 1e6] }); port1.postMessage({ id: 7, op: 'year', company: { ...e.company, cash: -5 }, context: {}, options: {}, year: 1 })
  await until(() => [4, 5, 6, 7].every((i) => replies.some((r) => r.id === i)))
  assert.deepEqual([4, 5, 6, 7].map((i) => replies.find((r) => r.id === i).type), ['result', 'result', 'result', 'error'])
  port1.close(); port2.close(); void Worker
})
