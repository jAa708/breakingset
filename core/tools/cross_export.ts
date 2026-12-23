// What the independent Python engine has to repeat: six random companies as core runs them (taxes, stock, wages that go with a customer, costs that grow), with the real
// blows and six protections, solved by `reverse` and `protect`; and years of the six examples exactly as core sent them to the engine, wage cuts and returning costs included.
// node core/tools/cross_export.ts <file.json>; then python -X utf8 core/tests/cross_check.py <file.json>
import { writeFileSync } from 'node:fs'
import { protect, reverse, simulate } from '../../engine/src/index.ts'
import { open } from '../src/run.ts'
import { createDraw, throwLuck } from '../src/draw.ts'
import { prepare } from '../src/model.ts'
import { EXAMPLES, company, engineLibrary, sales } from '../tests/helpers.ts'
const PATHS = 200, out: any[] = []
for (let seed = 1; out.length < 6; seed++) {
  const { company: given, context } = company(seed), x = { ...context, imports_share: 0.4, equipment_year: 0 }
  if (given.suppliers.length < 2 || given.customers.length < 3) continue
  given.customers.forEach((a, i) => { if (!a.crowd) a.payroll_share = Math.round(a.share * (i % 2 ? 90 : 40)) / 100 })
  const k = open(given, { ...x, taxes_owed: given.cash * 0.1 }), c = k.state.company, library = engineLibrary(k.rows).filter((b) => b.r > 0 || b.type === 'demand_fall').map((b) => b.type === 'demand_fall' ? { ...b, r: 0.24 } : b)
  const ctx = { channels: (x.channels ?? []).map(({ id, name, share }) => ({ id, name, share })), systems_share: x.systems_share, key_person_share: x.key_person_share, premises_share: x.premises_share }
  const rev = c.revenue_per_day, plans = [
    { id: 'reserve', levels: [{ cost: rev * 0.8, changes: [{ path: 'company.cash', op: 'add', value: rev * 10 }] }, { cost: rev * 1.8, changes: [{ path: 'company.cash', op: 'add', value: rev * 22 }] }] },
    { id: 'credit_insurance', levels: [{ cost: rev * 0.9, changes: [{ path: 'company.insurance.credit_cover', op: 'set', value: 0.9 }] }] },
    { id: 'terms', levels: [{ cost: rev * 0.6, changes: [{ path: 'company.suppliers.0.paid_in_days', op: 'add', value: 15 }] }] },
    { id: 'second_supplier', levels: [{ cost: rev * 0.5, one_off: rev * 1.5, changes: [{ path: 'company.suppliers.0.stops_share', op: 'multiply', value: 0.5 }, { path: 'company.suppliers.0.replace_days', op: 'set', value: 14 }] }] },
    { id: 'fixed_prices', levels: [{ cost: rev * 1.1, changes: [{ path: 'blows.input_price.size.median', op: 'multiply', value: 0.4 }, { path: 'blows.input_price.size.bad', op: 'multiply', value: 0.4 }] }, { cost: rev * 1.7, changes: [{ path: 'blows.input_price.r', op: 'set', value: 0 }] }] },
    { id: 'cross_training', levels: [{ cost: rev * 0.2, one_off: rev * 0.4, changes: [{ path: 'context.key_person_share', op: 'set', value: x.key_person_share! / 2 }] }] },
  ] as any
  const opts = { library, paths: PATHS, seed: 11 }, r = reverse(c, ctx, { library }), p = protect(c, ctx, plans, opts)
  const pick = (g: any) => ({ indices: g.indices, events: g.events, broke: g.broke, min_room: g.min_room })
  out.push({ company: c, context: ctx, library, protections: plans, paths: PATHS, seed: 11, reverse: { baseline: r.baseline, alone: r.alone.map((a) => ({ index: a.index, event: a.event, broke: a.broke, min_room: a.min_room, chance: a.chance })), pairs: r.pairs.map(pick), triples: r.triples.map(pick) }, protect: p })
  console.log(`${c.name}: ${c.customers.length} customers, ${c.suppliers.length} suppliers, ${r.alone.length} blows, ${r.alone.filter((a) => a.broke !== null).length} break it alone, ${r.pairs.length} pairs, ${r.triples.length} triples, ${p.frontier.length} plans on the frontier of ${p.evaluated}`)
}
// years as core ran them
const years: any[] = []
for (const e of EXAMPLES) {
  const k = open(e.company, e.context, { sales }), draw = createDraw(k.rows, throwLuck(k.rows, 5, 1200)), run = prepare(k.state, { keep: true }), path = new Float64Array(12)
  let some = 0, back_ = 0
  for (let y = 0; y < 1200 && some < 60; y++) {
    k.paths.fill(y, path)
    const events = draw(y, k.paths.slump(path), Infinity), first = run.run(events, path), was = first.broke
    if (was === null && first.reacted === null && y % 20) continue                       // quiet years say little
    const { sim, back } = run.settle(events, path, first), sent = run.sent(events, path, back)
    years.push({ name: `${e.file} year ${y}`, company: sent.company, events: sent.events.map(({ row: _, ...v }: any) => v), sales_path: [...path], broke: sim.broke, reacted: sim.reacted, recovered: sim.recovered, min_room: sim.min_room, cash: [...sim.cash], drawn: [...sim.drawn] })
    some++; if (back !== null) back_++
  }
  console.log(`${e.file}: ${some} years, ${years.slice(-some).filter((v) => v.broke !== null).length} ran out, in ${back_} costs came back`)
}
writeFileSync(process.argv[2], JSON.stringify({ companies: out, years })); void simulate
