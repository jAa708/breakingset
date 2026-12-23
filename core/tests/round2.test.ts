// The second round: words, names, the port for the AI, the letters, where to start, and the drawn line.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { StressResult } from '../src/types.ts'
import { facts, oneSet, portFromCore, runNow, survival } from '../src/index.ts'
import { verb } from '../src/format.ts'
import { open } from '../src/run.ts'
import { prepare } from '../src/model.ts'
import { search } from '../src/sets.ts'
import { skipOver } from '../src/plans.ts'
import { judge, weigh } from '../../ai/src/adversary.ts'
import { byHand } from '../../ai/src/adviser.ts'
import { EXAMPLES, company, example, json, near, sales, sentences } from './helpers.ts'

const done = <T>(g: Generator<unknown, T>): T => { let n = g.next(); while (!n.done) n = g.next(); return n.value }
const kept = new Map<string, StressResult>()
const result = (name: string) => { let r = kept.get(name); if (!r) { const e = example(name); r = runNow(e.company, e.context, { sales, years: 2500, focus: e.about.focus ?? undefined }); kept.set(name, r) } return r }
const all = () => EXAMPLES.map((e) => [e, result(e.file.replace('.json', ''))] as const)

test('1. amounts carry their currency, percentages have no space, names read well inside a sentence', () => {
  let amounts = 0
  for (const [e, r] of all()) for (const [path, s] of sentences(r)) {
    assert.doesNotMatch(s, /\d %/, path); assert.doesNotMatch(s, /[a-z,:] (?:The|Other|Your|All) [a-z]/, `${path}: ${s}`)
    if (!/\.(story|sets|plans|for_main|first_step|protections\.\d+\.levels|breaks_at_text)/.test(path) || /\.sources|\.assumptions|\.proxy/.test(path)) continue
    for (const m of s.matchAll(/(?<![\d,.])\d{1,3}(?:,\d{3})+(?! years)/g)) { amounts++; assert.match(s.slice(Math.max(0, m.index - 4), m.index), e.company.currency === 'EUR' ? /€$/ : /(?:\$|[A-Z]{3} )$/, `${path}: ${s}`) }
  }
  assert.ok(amounts > 300, String(amounts))
  assert.deepEqual([verb('Other suppliers', 'gets'), verb('Your suppliers', 'goes'), verb('The yarn mill', 'gets'), verb('Reynolds', 'pays')], ['get', 'go', 'gets', 'pays'])
  const c = structuredClone(example('transport').company); c.suppliers[0].name = 'Other suppliers'
  const text = JSON.stringify(sentences(runNow(c, example('transport').context, { sales, parts: ['blows'] })))
  assert.match(text, /other suppliers get \d+% dearer/); assert.match(text, /What you buy from other suppliers/); assert.doesNotMatch(text, /suppliers gets/)
})

test('2 and 6. the examples have their new names, and a line each that says what they teach', () => {
  const readme = readFileSync(new URL('../../data/examples/README.md', import.meta.url), 'utf8')
  assert.deepEqual(json('data/examples/index.json').examples.map((e: any) => e.name), ['Costa Fría Transport', 'Fonda Catorce Mesas', 'Page Quarante Books', 'Kahawai Water Labs', 'Noyyal Knits', 'Lampa i Spółka'])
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
  const e = example('transport'), r = result('transport'), p = portFromCore(e.company, e.context, sales), main = r.blows!.sets[r.blows!.main!]
  const late = p.blows(e.company, e.context as any).find((b) => b.id === 'late_payment:supermarket')!.event, t = p.tryBlow(late), pair = t.with_each.find((w) => w.id === 'input_price:fuel')!
  assert.ok(t.alone.got_through && t.alone.left > 0); assert.match(t.alone.text, /^got through with €[\d,]+ left$/)
  assert.equal(pair.ran_out, main.ran_out); assert.equal(pair.text, `ran out on day ${main.ran_out}`); assert.equal(pair.ran_out_date, main.ran_out_date)
  assert.equal(t.with_each.filter((w) => !w.got_through).length, r.blows!.sets.filter((s) => s.blows.length === 2 && s.blows.some((b) => r.library[b].key === 'late_payment:supermarket')).length)
  for (const w of t.with_each.slice(0, 3)) { const s = oneSet(e.company, e.context, { sales }, [{ blow: r.library.findIndex((b) => b.key === 'late_payment:supermarket'), day: w.days[0] }, { blow: r.library.findIndex((b) => b.key === w.id), day: w.days[1] }]); assert.equal(s.ran_out, w.ran_out ?? -1) }
  // the adversary's own referee runs on it, and says the same
  const proposal: any = { id: 'P1', type: 'customer_late', target: 'supermarket', target_name: 'The supermarket', size: late.size, duration: late.duration, cut: false, like: 'late_payment', chance: 0.1, story: { text: 'x' } }
  const whole: any = { channels: [], in_place: [], ...e.context }, found = weigh(proposal, [], e.company, whole, p, judge(e.company, whole, p))
  assert.equal(found.alone.broke, null); assert.ok(found.lethal && t.with_each.some((w) => w.id === found.lethal!.with[0].id && !w.got_through))
  // a closed platform also keeps its money, and an insured customer is paid late, as on the page
  const s = example('seller'), q = portFromCore(s.company, s.context, sales), shut = q.tryBlow({ type: 'channel_closed', target: 'marketplace', size: 0, duration: 180, share: 0.7 }), page = result('seller').blows!
  assert.equal(shut.alone.ran_out, page.sets[page.main!].ran_out)
  assert.throws(() => p.tryBlow({ type: 'customer_lost', target: 'nobody', size: 0, duration: 1, share: 0 })); assert.throws(() => p.tryBlow({ type: 'demand_fall', target: null, size: NaN, duration: 1, share: 0 }))
})

test('4. the letters find their figures in the plan', () => {
  const r = result('transport'), of = (p?: number) => Object.fromEntries(facts(r, p).map((f) => [f.id, f.value])), f = of()
  assert.equal(f.SUPPLIER, 'The truck workshop'); assert.equal(f.SUPPLIER_DAYS_NOW, '30'); assert.equal(f.SUPPLIER_DAYS_WANTED, '45'); assert.equal(f.INPUT, 'repairs and spare parts for trucks'); assert.match(f.BOUGHT, /^€\d/); assert.match(f.AMOUNT, /^€\d/); assert.match(f.COVER, /^80% of what the supermarket owes/)
  const owed = example('transport').company.revenue_per_day * 0.3 * 60; assert.ok(near(Number(f.AMOUNT.replace(/\D/g, '')), owed, 0.01), 'what the supermarket owes on a normal day')
  // a plan with longer terms asks the supplier that sells it most for the days of that plan
  const with_ = structuredClone(r); with_.plans!.plans[1].items = [{ protection: 'supplier_terms', level: 3, name: '', price: 0, price_next: 0, what: '', amount: null }]
  const g = Object.fromEntries(facts(with_, 1).map((v) => [v.id, v.value])); assert.deepEqual([g.SUPPLIER, g.SUPPLIER_DAYS_NOW, g.SUPPLIER_DAYS_WANTED, g.INPUT, g.AMOUNT], ['The fuel company', '15', '45', 'diesel', undefined])
  for (const task of ['second_supplier', 'supplier_longer_terms', 'insurance_quote'] as const) { const letter = byHand(task, facts(r), 'en').text; assert.doesNotMatch(letter, /\{\{/); assert.ok(letter.length > 200) }
  assert.match(byHand('second_supplier', facts(r), 'en').text, /What we buy is repairs and spare parts for trucks\. We buy about €/)
  const silent = structuredClone(r); delete silent.context.buys; assert.ok(!facts(silent).some((v) => v.id === 'INPUT'), 'what nobody said is left out')
})

test('5. where to start: much for little money, and said honestly', () => {
  const r = result('transport'), s = r.plans!.first_step!, p = r.plans!.plans[s.plan]
  assert.ok(p.items.length === 1 && p.items[0].protection === 'credit_line' && p.price < 1000); assert.ok(s.pairs_before > 20 && s.pairs_after <= 3 && s.pairs_after === p.pairs_left.length)
  assert.match(s.text, /from \d+ to \d\./); assert.match(s.text, /is a loan/); assert.match(s.text, /the bank can cut it/); assert.match(s.text, /does not count/)
  for (const [e, q] of all()) { const f = q.plans!.first_step; if (q.blows!.needed === 0 || q.blows!.needed > 2) { assert.equal(f, null, e.file); continue } assert.ok(f && f.plan > 0 && f.singles_after <= f.singles_before); if (q.plans!.plans[f.plan].items.some((t) => t.protection === 'credit_line')) assert.match(f.text, /loan/); if (q.plans!.plans[f.plan].sets_apart) assert.match(f.text, /borrowed/) }
})

test('a plan says when more than three blows are needed, with the same answer as the search without shortcuts', () => {
  let checked = 0, broken = 0
  for (let seed = 1; seed <= 60 && checked < 14; seed++) {
    const v = company(seed), k = open({ ...v.company, cash: v.company.cash * 1.5 }, v.context, { sales }), run = prepare(k.state, 365, true), quick = done(search(run, k.rows, { first: true, skip: skipOver(k.state), triples: true }))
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
