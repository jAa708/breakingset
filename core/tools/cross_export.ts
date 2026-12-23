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
    const events = draw(y, k.paths.slump(path), Infinity), { company: c, events: list, ledger: sim } = run.sent(events, path), back = sim.cuts[0]?.back ?? null
    if (sim.broke === null && sim.reacted === null && y % 20) continue                       // quiet years say little
    years.push({ name: `${e.file} year ${y}`, company: c, events: list.map(({ row: _, ...v }: any) => v), sales_path: [...path], payroll_cut: sim.payroll_cut, broke: sim.broke, reacted: sim.reacted, recovered: sim.recovered, min_room: sim.min_room, cash: [...sim.cash], drawn: [...sim.drawn], limit: [...sim.limit] })
    some++; if (back !== null) back_++
  }
  console.log(`${e.file}: ${some} years, ${years.slice(-some).filter((v) => v.broke !== null).length} ran out, in ${back_} costs came back`)
}
// cells of the grid of dates (V4): of the company as it is and with a credit line, two blows on any two of the 37 dates, exactly as core sent them; and whole pairs, all 1,369 cells, with
// the worst dates that core found
import { DATES, active, gridPair } from '../src/sets.ts'
import { bad } from '../src/draw.ts'
import { impossible } from '../src/library.ts'
import { offers } from '../src/protections.ts'
import { accountsOf } from '../src/complete.ts'
import { copy } from '../src/protections.ts'
import { u } from '../../engine/src/rng.ts'
const cells: any[] = [], pairs: any[] = [], less = { id: 'ai_less', name: 'Buys less', sentence: '', type: 'demand_fall' as const, per_year: 0.04, size: { median: 0.6, bad: 0.6, max: 0.6 }, duration: { median: 75, bad: 75 } }
for (const [n, e] of EXAMPLES.entries()) {
  const large = [...e.company.customers].filter((a) => !a.crowd).sort((a, b) => b.share - a.share)[0], k = open(e.company, e.context, { sales, ...(large ? { extra_blows: [{ ...less, target: large.id }] } : {}) }), line = offers(k.company, k.context, accountsOf(k.company, k.context)).offers.find((o) => o.entry.id === 'credit_line' || o.entry.id === 'supplier_terms')!, more = copy(k.state); line.levels.at(-1)!.apply(more)
  for (const [w, state] of [k.state, more].entries()) {
    const run = prepare(state, { keep: true }), quick = prepare(state, { fixedSales: true }), live = state.rows.filter(active), pick = (i: number, m: number) => Math.floor(u(77, n * 2 + w, 3, i) * m)
    for (let i = 0; i < 60; i++) {
      const a = live[pick(4 * i, live.length)], b = live[pick(4 * i + 1, live.length)]; if (a === b || impossible(a, b)) continue
      const days = [DATES[pick(4 * i + 2, 37)], DATES[pick(4 * i + 3, 37)]], events = [bad(a, days[0]), bad(b, days[1])].sort((x, y) => x.day - y.day || x.row - y.row), sent = run.sent(events, state.flat), s = sent.ledger
      cells.push({ name: `${e.file} ${a.key} ${days[0]}, ${b.key} ${days[1]}`, company: sent.company, yearly: state.yearly, one_off: state.one_off, events: sent.events.map(({ row: _, ...v }: any) => v), payroll_cut: s.payroll_cut, broke: s.broke, min_room: s.min_room, cash: [...s.cash] })
    }
    if (n > 2) continue
    for (let i = 0; i < 2; i++) { const a = live[pick(900 + 2 * i, live.length)], b = live[pick(901 + 2 * i, live.length)]; if (a === b || impossible(a, b)) continue; const [x, y] = [a, b].sort((p, q) => p.index - q.index), c = gridPair(quick, x, y), all: any[] = []
      for (const d of DATES) for (const f of DATES) { const s = quick.sent([bad(x, d), bad(y, f)].sort((p, q) => p.day - q.day || p.row - q.row), state.flat); all.push({ days: [d, f], events: s.events.map(({ row: _, ...v }: any) => v), payroll_cut: s.ledger.payroll_cut }) }
      pairs.push({ name: `${e.file} ${x.key} and ${y.key}`, company: state.company, yearly: state.yearly, one_off: state.one_off, revenue: state.company.revenue_per_day, worst: c, all }) }
  }
}
console.log(`${cells.length} cells of the grid, ${cells.filter((c) => c.broke !== null).length} run out; ${pairs.length} whole pairs`)
writeFileSync(process.argv[2], JSON.stringify({ companies: out, years, cells, pairs })); void simulate
