// Where core does by itself something that the engine also does, both must give the same.
import test from 'node:test'
import assert from 'node:assert/strict'
import { drawPath } from '../../engine/src/blows.ts'
import { reverse } from '../../engine/src/reverse.ts'
import { stress } from '../../engine/src/stress.ts'
import { simulate } from '../../engine/src/simulate.ts'
import { open, runNow } from '../src/run.ts'
import { createDraw, throwLuck, type Played } from '../src/draw.ts'
import { prepare, start } from '../src/model.ts'
import { search } from '../src/sets.ts'
import { company, engineLibrary, near } from './helpers.ts'

const engineContext = (x: any) => ({ channels: x.channels?.map(({ id, name, share }: any) => ({ id, name, share })), systems_share: x.systems_share, key_person_share: x.key_person_share, premises_share: x.premises_share })
/** Cases that the engine can also express: links by kind of blow, and no customer both leaving and failing. */
function cases(n: number) {
  const out = []
  for (let seed = 1; out.length < n; seed++) {
    const { company: c, context: x } = company(seed)
    const k = open(c, x, { links: 'none' })
    const rows = k.rows.filter((b) => b.id !== 'customer_fails').map((b, index) => ({ ...b, index, links: [] as any[], off: false, r: Math.max(b.r, 0.01) }))
    // the same links for every row of a kind, as the engine wants them
    for (const a of rows) for (const b of rows) if (a !== b && ((a.type === 'customer_late' && b.type === 'credit_cut') || (a.type === 'key_person' && b.type === 'customer_lost') || (a.type === 'rates_up' && b.type === 'staff_cost'))) a.links.push({ to: b.index, s: 0.4, in_years: true })
    const same = rows.every((a) => rows.every((b) => a.id !== b.id || (a.r === b.r && a.size.bad === b.size.bad)))
    // the engine gives a blow to every customer or supplier of 5%; core leaves out those that do not fit
    const credit = c.customers.every((a) => a.crowd || a.pays_in_days >= 7), key = c.suppliers.every((a) => (a.cost_rate >= 0.05) === (a.stops_share >= 0.1) && a.cost_rate >= 0.05)
    if (same && credit && key) out.push({ seed, c, x, rows })
  }
  return out
}

test('the years drawn by core are those of the engine when the extras are off', () => {
  let years = 0, blows = 0
  for (const { c, x, rows, seed } of cases(12)) {
    const library = engineLibrary(rows).map((b) => b.type === 'demand_fall' ? { ...b, r: 0 } : b), specs = [...library]
    const built = specs.length
    const luck = throwLuck(rows, 7, 300), draw = createDraw(rows.map((b) => ({ ...b, in_years: b.type !== 'demand_fall' })), luck)
    const { buildBlows } = { buildBlows: (awaitBuild) }
    const list = buildBlows(c, engineContext(x), specs)
    assert.deepEqual(list.map((b: any) => [b.type, b.target]), rows.map((b) => [b.type, b.target]), `rows of ${seed}`)
    for (let p = 0; p < 300; p++) {
      const mine = draw(p, Infinity, Infinity), theirs = drawPath(list, p, 7).events
      assert.deepEqual(mine.map(({ row: _, ...e }) => e), theirs, `company ${seed}, year ${p}`)
      years++; blows += mine.length
    }
    assert.ok(built > 5)
  }
  assert.ok(years === 3600 && blows > 3000)
})
import { buildBlows as awaitBuild } from '../../engine/src/blows.ts'

test('what breaks a company: same blows, days and sets as `reverse`', () => {
  let single = 0, pairs = 0, triples = 0, companies = 0
  for (const { c, x, rows } of cases(14)) {
    const theirs = reverse(c, engineContext(x), { library: engineLibrary(rows, true) })
    const run = prepare(start(c, rows.map((b) => ({ ...b, share: b.bad_share }))), 365, true)
    let g = search(run, rows, { limits: true, triples: true }), n = g.next()
    while (!n.done) n = g.next()
    const mine = n.value
    assert.equal(mine.base.broke, theirs.baseline.broke)
    companies++
    // the engine takes the share of a blow from the context; core gives the bad one: both are the same here because the context has it
    mine.alone.forEach((a, i) => {
      const b = theirs.alone[i]
      assert.deepEqual([a!.event.type, a!.event.target, a!.event.day, a!.broke], [b.event.type, b.event.target, b.event.day, b.broke])
      assert.ok(near(a!.min_room, b.min_room))
      // over the bad size the engine still bisects from zero (ENGINE_REQUESTS.md): only the blows that break it at the bad size are comparable
      if (rows[i].dial === 'size' && b.broke !== null) assert.ok(near(a!.breaks_at!, b.limit!, 1e-6), `${rows[i].id}: ${a!.breaks_at} ${b.limit}`)
      if (a!.broke !== null) single++
    })
    const flat = (s: { rows?: number[]; indices?: number[]; events: any[]; broke: number }[]) => s.map((p) => [p.events.map((e) => [e.type, e.target, e.day]).sort().join('|'), p.broke].join('>')).sort()
    if (mine.base.broke !== null) { assert.equal(theirs.pairs.length, 0); continue }
    assert.deepEqual(flat(mine.pairs), flat(theirs.pairs))
    pairs += mine.pairs.length
    if (!mine.pairs.length && !mine.alone.some((a) => a!.broke !== null)) { assert.deepEqual(flat(mine.triples), flat(theirs.triples)); triples += mine.triples.length }
  }
  assert.ok(companies === 14 && single > 20 && pairs > 60, `${single} ${pairs} ${triples}`)
})

test('without the library of sales, the years are those of `stress`', () => {
  for (const { c, x, rows } of cases(4)) {
    const theirs = stress(c, engineContext(x), { library: engineLibrary(rows).map((b) => b.type === 'demand_fall' ? { ...b, r: 0 } : b), paths: 400, seed: 3 })
    const k = open(c, x, { seed: 3, years: 400 }), luck = throwLuck(rows, 3, 400), draw = createDraw(rows.map((b) => ({ ...b, in_years: b.type !== 'demand_fall' })), luck), run = prepare(start(c, rows)), sales = new Float64Array(12)
    assert.equal(k.settings.sales_from, 'formula')
    let out = 0
    for (let p = 0; p < 400; p++) { k.paths.fill(p, sales); const s = run.run(draw(p, Infinity, Infinity), sales); if (s.broke !== null) out++; if (p < 60) { assert.equal(s.broke, theirs.examples[p].broke); assert.ok(s.cash.every((v, t) => Number.isNaN(v) ? Number.isNaN(theirs.examples[p].cash[t]) : near(v, theirs.examples[p].cash[t]))) } }
    assert.equal(out / 400, theirs.brokeByDay[364])
  }
})

test('the credit insurance worked out by core is the one of the engine, when it is asked to pay on the same day', () => {
  let paid = 0
  for (let seed = 1; seed <= 60; seed++) {
    const { company: c, context: x } = company(seed), who = c.customers.find((a) => !a.crowd && a.pays_in_days > 0)
    if (!who) continue
    const day = 20 + seed * 3, k = open({ ...c, cash: c.cash * 400 }, x), rich = k.company, row = (id: string) => k.rows.findIndex((b) => b.id === id)
    const events: Played[] = [
      { row: 0, type: 'customer_late', target: who.id, day: 10, size: 25, duration: 40, share: 0 }, { row: row('key_person'), type: 'key_person', target: null, day: 15, size: 1, duration: 30, share: 0.3 },
      { row: row('sales_fall'), type: 'demand_fall', target: null, day: 30, size: 0.2, duration: 60, share: 0 }, { row: 1, type: 'customer_lost', target: who.id, day, size: 0.7, duration: 1, share: 0 },
    ].sort((a, b) => a.day - b.day) as Played[]
    const path = Float64Array.from({ length: 12 }, (_, m) => 1 + 0.1 * Math.sin(m + seed))
    const theirs = simulate({ ...rich, insurance: { ...rich.insurance, credit_cover: 0.9 } }, events.map(({ row: _, ...e }) => e), path), none = simulate(rich, events.map(({ row: _, ...e }) => e), path)
    const amount = theirs.cash[364] - none.cash[364]                       // the engine pays 90 days later
    const s = start(rich, k.rows); s.extras.credit.set(who.id, 0.9)
    const mine = prepare(s).run(events, path), plain = prepare(start(rich, k.rows)).run(events, path)
    assert.ok(near(mine.cash[364] - plain.cash[364], amount, 1e-6), `${seed}: ${mine.cash[364] - plain.cash[364]} ${amount}`)
    assert.ok(near(mine.cash[day + 149], plain.cash[day + 149]) && (amount < 1 || mine.cash[day + 150] > plain.cash[day + 150] + 0.5 * amount))   // here, 150 days later
    if (amount > 1) paid++
  }
  assert.ok(paid > 30, String(paid))
})

test('money left is cash and unused credit on every payday, and zero from the day cash runs out', () => {
  let days = 0, broke = 0
  for (let seed = 1; seed <= 80; seed++) {
    const { company: c, context: x } = company(seed), k = open(c, x), r = prepare(k.state), luck = throwLuck(k.rows, 5, 20), draw = createDraw(k.rows, luck), sales = new Float64Array(12).fill(1), m = new Float32Array(365)
    for (let p = 0; p < 20; p++) {
      const events = draw(p, Infinity, Infinity), sim = r.run(events, sales)
      r.money(events, sim, m)
      const cut = events.find((e) => e.type === 'credit_cut')?.day ?? Infinity
      for (let t = 29; t < 365; t += 30) if (t < (sim.broke ?? 365) && t < cut) { const room = sim.cash[t] + c.line.limit - sim.drawn[t]; assert.ok(near(m[t], Math.max(0, room), 1e-6), `${seed} ${p} ${t}: ${m[t]} ${room}`); days++ }
      if (sim.broke !== null) { broke++; assert.ok(m.subarray(sim.broke).every((v) => v === 0)) }
      assert.ok(m.every((v) => v >= 0 && Number.isFinite(v)))
    }
  }
  assert.ok(days > 5000 && broke > 50, `${days} ${broke}`)
})
void runNow
