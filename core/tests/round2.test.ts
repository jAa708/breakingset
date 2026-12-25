// The second round: words, names, the port for the AI, the letters, where to start, and the drawn line.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { StressResult } from '../src/types.ts'
import { facts, oneBlow, oneSet, portFromCore, runNow, survival } from '../src/index.ts'
import { verb } from '../src/format.ts'
import { open } from '../src/run.ts'
import { prepare } from '../src/model.ts'
import { search } from '../src/sets.ts'
import { skipOver } from '../src/plans.ts'
import { judge, toExtraBlows, weigh } from '../../ai/src/adversary.ts'
import { EXAMPLES, company, example, json, near, sales, sentences } from './helpers.ts'

const done = <T>(g: Generator<unknown, T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
const kept = new Map<string, StressResult>()
const result = (name: string) => { let r = kept.get(name); if (!r) { const e = example(name); r = runNow(e.company, e.context, { sales, search: 'first', years: 2500, focus: e.about.focus ?? undefined }); kept.set(name, r) } return r }
const all = () => EXAMPLES.map((e) => [e, result(e.file.replace('.json', ''))] as const)

test('1. amounts carry their currency, percentages have no space, names read well inside a sentence', () => {
  let amounts = 0
  for (const [e, r] of all()) for (const [path, s] of sentences(r)) {
    assert.doesNotMatch(s, /\d %/, path); assert.doesNotMatch(s, /[a-z,:] (?:The|Other|Your|All) [a-z]/, `${path}: ${s}`)
    if (!/\.(story|sets|plans|for_main|first_step|protections\.\d+\.levels|breaks_at_text)/.test(path) || /\.sources|\.assumptions|\.proxy|\.limits?(\.|$)/.test(path)) continue
    for (const m of s.matchAll(/(?<![\d,.])\d{1,3}(?:,\d{3})+(?! years)/g)) { amounts++; assert.match(s.slice(Math.max(0, m.index - 4), m.index), e.company.currency === 'EUR' ? /€$/ : /(?:[$£]|[A-Z]{3} )$/, `${path}: ${s}`) }
  }
  assert.ok(amounts > 300, String(amounts))
  assert.deepEqual([verb('Fábrica de azulejos', 'leaves'), verb('Transportes del Norte', 'leaves'), verb('Café des Amis', 'leaves'), verb('Three print shops', 'leaves')], ['leaves', 'leaves', 'leaves', 'leave'])
  assert.deepEqual([verb('Other suppliers', 'gets'), verb('Your suppliers', 'goes'), verb('The yarn mill', 'gets'), verb('Reynolds', 'pays'), verb('Subcontracted crews', 'gets'), verb('The city lights', 'pays'), verb('Meyer logistics', 'pays')], ['get', 'go', 'gets', 'pays', 'get', 'pays', 'pays'])
  const c = structuredClone(example('transport').company); c.suppliers[0].name = 'Other suppliers'
  const text = JSON.stringify(sentences(runNow(c, example('transport').context, { sales, search: 'first', parts: ['blows'] })))
  assert.match(text, /other suppliers get \d+% dearer/); assert.match(text, /What you buy from other suppliers/); assert.doesNotMatch(text, /suppliers gets/)
})

test('2 and 6. the examples have their new names, and a line each that says what they teach', () => {
  const readme = readFileSync(new URL('../../data/examples/README.md', import.meta.url), 'utf8')
  assert.deepEqual(json('data/examples/index.json').examples.map((e: any) => e.name), ['Ballintubber Chilled Haulage', 'Larkfield Office Cleaning', 'Fonda Catorce Mesas', 'Lampa i Spółka', 'Page Quarante Books', 'Kahawai Water Labs'])
  for (const e of EXAMPLES) { const line = readme.split('\n').find((l) => l.includes(`\`${e.file}\``))!; assert.ok(line.includes(e.company.name) && line.includes(e.about.shows), e.file) }
})

test('3. the AI meets the same blows, sales and policies as the page', () => {
  for (const [e, r] of all()) {
    const p = portFromCore(e.company, e.context, sales), x = e.context as any
    assert.deepEqual(p.blows(e.company, x).map((b) => [b.id, b.name, b.yearly]), r.library.filter((b) => r.blows!.alone[r.library.indexOf(b)].money.length).map((b) => [b.key, b.name, b.per_year]))
    assert.ok(near(p.survival(e.company, x, { paths: 500, seed: 1 }) as number, survival(e.company, e.context, { sales, years: 500 })))
    for (const a of r.blows!.alone.filter((v) => v.money.length)) {                          // each blow alone, on its worst day: same end as in the triangle
      const b = p.blows(e.company, x).find((v) => v.id === r.library[a.blow].key)!, s = p.simulate(e.company, [{ ...b.event, day: a.start }], x)
      assert.equal(s.broke, a.ran_out, `${e.file} ${b.id}`)
    }
  }
  const e = example('cleaning'), r = result('cleaning'), p = portFromCore(e.company, e.context, sales, { years: 2500 }), main = r.blows!.sets[r.blows!.main!], row = (key: string) => r.library.findIndex((b) => b.key === key)
  const late = p.blows(e.company, e.context as any).find((b) => b.id === 'late_payment:hospital')!.event, t = p.tryBlow(late), pair = t.with_each.find((w) => w.id === 'credit_cut')!
  assert.ok(t.alone.got_through && t.alone.left > 0 && !t.cut); assert.match(t.alone.text, /^got through with £[\d,]+ left$/)
  assert.equal(pair.ran_out, main.ran_out); assert.equal(pair.text, `ran out on day ${main.ran_out}`); assert.equal(pair.ran_out_date, main.ran_out_date)
  assert.equal(t.with_each.filter((w) => !w.got_through).length, r.blows!.sets.filter((s) => s.blows.length === 2 && s.blows.includes(row('late_payment:hospital'))).length)
  for (const w of t.with_each.slice(0, 3)) { const s = oneSet(e.company, e.context, { sales, years: 2500 }, [{ blow: row('late_payment:hospital'), day: w.days[0] }, { blow: row(w.id), day: w.days[1] }]); assert.equal(s.ran_out === -1 ? null : s.ran_out, w.ran_out, w.id) }
  // the adversary's own referee runs on it, and says the same
  const event: any = { type: 'customer_late', target: 'hospital', target_name: 'The hospital group', size: late.size, said: late.size, duration: late.duration, cut: false, like: 'late_payment' }, about: any = { month: null, told: '', chance: 0.04, fact: { text: 'It pays late.' }, story: { text: 'x' }, why: null, lang: 'en', order: 0 }
  const proposal: any = { ...event, ...about, id: 'P1', events: [event], later: 0 }, whole: any = { channels: [], in_place: [], ...e.context }, found = weigh(proposal, e.company, whole, p, judge(e.company, whole, p))
  assert.equal(found!.alone.broke, null); assert.ok(found!.lethal && t.with_each.some((w) => w.id === found!.lethal!.with[0].id && !w.got_through))
  // a proposal of two events, accepted: one blow for the core, that on the same day breaks it, or not, as the AI's referee said
  const cut: any = { type: 'credit_cut', target: null, target_name: null, size: 1, said: 1, duration: 365, cut: false, like: 'credit_cut' }, both: any = { ...proposal, id: 'P2', events: [event, cut], later: 0, fact: { text: 'The hospital group pays late and the bank cancels the line.' } }
  const blow = oneBlow(toExtraBlows(both, p.library), both.later, both.fact.text), with_ = { sales, search: 'first', years: 2500, extra_blows: [blow] }, page = runNow(e.company, e.context, { ...with_, parts: ['years', 'blows'] }), i = page.library.length - 1, said = p.judge(toExtraBlows(both, p.library), both.later).alone
  assert.ok(blow.also && page.library[i].made_of!.length === 2 && page.library[i].sentence === both.fact.text); assert.equal(oneSet(e.company, e.context, with_, [{ blow: i, day: said.day }]).ran_out, said.ran_out ?? -1); assert.ok(said.ran_out !== null && page.blows!.alone[i].breaks && page.blows!.needed === 1)
  // M29. every blow of the library on day 0: the port and the page say the same day, also for a platform that keeps its money
  for (const [x_, r_] of all()) { const q = portFromCore(x_.company, x_.context, sales, { years: 2500 }); for (const b of q.blows(x_.company, x_.context as any)) { const i = r_.library.findIndex((v) => v.key === b.id); assert.equal(q.simulate(x_.company, [{ ...b.event, day: 0 }], x_.context as any).broke ?? -1, oneSet(x_.company, x_.context, { sales, years: 2500 }, [{ blow: i, day: 0 }]).ran_out, `${x_.file} ${b.id}`) } }
  assert.throws(() => p.tryBlow({ type: 'customer_lost', target: 'nobody', size: 0, duration: 1, share: 0 })); assert.throws(() => p.tryBlow({ type: 'demand_fall', target: null, size: NaN, duration: 1, share: 0 }))
})

test('4. the facts for the letters have their figures from the plan, and only what the plan bought (M15)', () => {
  const r = structuredClone(result('transport')), item = (protection: string, level: number, amount: number | null = null) => ({ protection, level, name: '', price: 0, price_next: 0, what: 'x', amount })
  const of = (...items: any[]) => { r.plans!.plans[1].items = items; return Object.fromEntries(facts(r, 1).map((f) => [f.id, f.value])) }
  const terms = of(item('supplier_terms', 3)); assert.deepEqual([terms.SUPPLIER, terms.SUPPLIER_DAYS_NOW, terms.SUPPLIER_DAYS_WANTED, terms.INPUT, terms.AMOUNT, terms.DISCOUNT, terms.DAYS_WANTED], ['The fuel company', '15', '45', 'diesel', undefined, undefined, undefined])
  const early = of(item('faster_collection', 1)), finance = of(item('faster_collection', 2)), safe = of(item('faster_collection', 3))
  assert.deepEqual([early.DISCOUNT, early.DISCOUNT_DAYS, early.DAYS_WANTED, early.ADVANCE], ['2%', '10', '10', undefined]); assert.deepEqual([finance.DISCOUNT, finance.DISCOUNT_DAYS, finance.DAYS_WANTED, finance.ADVANCE], [undefined, undefined, undefined, '85%']); assert.match(finance.RECOURSE, /give the advance back/); assert.match(safe.RECOURSE, /takes the loss/)
  const insured = of(item('credit_insurance', 1)), c = r.company, owed = c.revenue_per_day * c.customers.reduce((a, k) => a + k.share * k.pays_in_days, 0); assert.ok(near(Number(insured.AMOUNT.replace(/\D/g, '')), owed, 0.01), 'what customers owe on a normal day'); assert.match(insured.INSURED, /^The supermarket, €[\d,]+ a year, 60 days/)
  const second = of(item('second_supplier', 1)); assert.equal(second.SUPPLIER, 'The truck workshop'); assert.equal(second.INPUT, 'repairs and spare parts for trucks')
  delete r.context.buys; assert.ok(!facts(r, 1).some((v) => v.id === 'INPUT'), 'what nobody said is left out')
})

test('5. where to start: it closes much, and it gets through the story of the screen when a step of the slider does', () => {
  let some = 0
  for (const [e, r] of all()) {
    const p = r.plans!, f = p.first_step, main = r.blows!.main === null ? null : r.blows!.sets[r.blows!.main]
    if (r.blows!.needed === 0 || r.blows!.needed > 2) { assert.equal(f, null, e.file); continue }
    if (!f) continue
    some++
    const q = p.plans[f.plan], through = (i: number) => oneSet(e.company, e.context, { sales, years: 2500 }, main!.events.map((v) => ({ blow: v.blow, day: v.day })), p.plans[i].items).ran_out === -1, bank = main!.blows.some((b) => r.library[b].type === 'credit_cut')
    assert.ok(p.slider.includes(f.plan) && f.pairs_before === p.plans[0].pairs_left.length && f.pairs_after === q.pairs_left.length)
    assert.ok(f.pairs_after <= f.pairs_before * 0.75 || f.singles_after < f.singles_before)
    if (p.slider.some((i) => i >= f.plan && !(bank && p.plans[i].items.some((t) => t.protection === 'credit_line')) && through(i))) assert.ok(through(f.plan), `${e.file}: the first step leaves the story as it was`)
    if (bank && through(f.plan)) assert.ok(!q.items.some((t) => t.protection === 'credit_line'), 'nobody is sent to the bank by a story in which the bank cancels the line')
    if (q.items.some((t) => t.protection === 'credit_line')) { assert.match(f.text, /Many banks would offer less, most ask the owners to sign for it, and they can cut it/); assert.match(f.text, /in all/) }
  }
  assert.ok(some >= 2, String(some))
})

test('a plan says when more than three blows are needed, with the same answer as the search without shortcuts', () => {
  let checked = 0, broken = 0
  for (let seed = 1; seed <= 60 && checked < 14; seed++) {
    const v = company(seed), k = open({ ...v.company, cash: v.company.cash * 1.5 }, v.context, { sales }), run = prepare(k.state, { fixedSales: true }), quick = done(search(run, k.rows, { first: true, skip: skipOver(k.state), triples: true }))
    if (quick.base.broke !== null || quick.pairs.length || quick.alone.some((a) => a?.broke != null)) continue
    const full = done(search(run, k.rows, { triples: true }))
    assert.equal(quick.triples.length > 0, full.triples.length > 0, String(seed)); checked++; if (full.triples.length) broken++
  }
  assert.ok(checked >= 10 && broken > 0 && broken < checked, `${checked} ${broken}`)
  const l = result('laboratory'); assert.equal(l.plans!.plans[0].needed, l.blows!.needed); assert.ok(l.plans!.plans.every((p) => p.needed === 4))
})

test('the drawn line goes straight between paydays: no steps in a good year, no zero in a year that still pays', () => {
  for (const [e, r] of all()) {
    const m = r.average!.money, end = r.average!.ran_out ?? 330
    const floor = 0.011 * (e.company.cash + e.company.line.limit)                       // with almost nothing left it rests on 1% of the opening money
    let flat = 0
    for (let t = 1; t < end; t++) if (m[t] > floor && Math.abs(m[t] - m[t - 1]) < 1e-3) flat++
    assert.ok(flat < end * 0.12, `${e.file}: ${flat} days without moving`)
    for (let t = 29; t < 360; t += 30) if (t < end) assert.ok(near(m[t], Math.max(0, r.average!.cash[t] + e.company.line.limit - r.average!.drawn[t]), 1e-5), `${e.file} ${t}`)
  }
})
