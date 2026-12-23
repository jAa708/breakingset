import { readFileSync } from 'node:fs'
import { loadSales, buildPaths } from '../src/sales.ts'
import { aim } from '../src/library.ts'
import { createDraw, throwLuck } from '../src/draw.ts'
import { prepare, start, POINTS, STEP } from '../src/model.ts'
import { search } from '../src/sets.ts'
const S = JSON.parse(readFileSync('data/sectors.json', 'utf8')).sectors
const lib = loadSales(readFileSync('data/sales/library.json', 'utf8'))
export function typical(sector: string, sales: number, over: any = {}, people?: number) {
  const s = S[sector], rev = sales / 365, m = rev * 30.4375, k = s.other_variable_part.typical
  const fixed = m * (s.payroll.typical + s.rent.typical + s.other.typical * (1 - k) + s.owner.typical)
  const spend = rev * (s.inputs.typical + s.other.typical * k) + fixed / 30.4375
  const c = { name: sector, sector, currency: 'USD', start_day: 0, revenue_per_day: rev, season: s.season.typical, cash: spend * s.cash_days.typical,
    customers: [{ id: 'crowd', name: 'All customers', share: 1, pays_in_days: s.customers_pay_days.typical, crowd: true }],
    suppliers: [{ id: 'rest', name: 'Suppliers', cost_rate: s.inputs.typical, paid_in_days: s.suppliers_paid_days.typical, stops_share: 0.1, buffer_days: s.stock_days.typical, replace_days: 30 }],
    other_variable_rate: s.other.typical * k, payroll_month: m * s.payroll.typical, rent_month: m * s.rent.typical, other_fixed_month: m * s.other.typical * (1 - k), owner_month: m * s.owner.typical,
    loans: [], line: { limit: 0, drawn: 0, rate_year: 0.12 }, can_cut: { payroll: 0.2, other: 0.3, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 }, ...over }
  return { c, x: { people } }
}
if (process.argv[1].endsWith('probe.ts')) for (const sector of Object.keys(S)) {
  const { c, x } = typical(sector, 1.2e6, {}, 10)
  const paths = buildPaths(c, { lib, seed: 1, crisis: 0, trend: 0 }), { rows } = aim(c, x, {}, paths.fall)
  const N = 3000, luck = throwLuck(rows, 1, N), t0 = performance.now(), run = prepare(start(c, rows)), sales = new Float64Array(12)
  const count = (rs: any, noSales = false) => { const draw = createDraw(rs, luck); let b = 0; for (let p = 0; p < N; p++) { paths.fill(p, sales); const e = draw(p, paths.slump(sales), Infinity); if (noSales) sales.fill(1); if (run.run(e, sales).broke !== null) b++ } return b / N }
  const all = count(rows), ms = performance.now() - t0, none = count(rows.map((r) => ({ ...r, off: true }))), flat = count(rows, true)
  const r2 = prepare(start(c, rows), { fixedSales: true }); let g = search(r2, rows, { limits: true, triples: true }), n = g.next(); while (!n.done) n = g.next()
  const v = n.value as any
  console.log(sector.padEnd(22), 'out all', all.toFixed(3), 'sales only', none.toFixed(3), 'blows only', flat.toFixed(3), 'ms/1000', (ms / N * 1000).toFixed(0), '| fall', paths.fall && [paths.fall.chance.toFixed(2), paths.fall.median.toFixed(2), paths.fall.bad.toFixed(2)].join('/'), '| base', v.base.broke, 'single', v.alone.filter((a: any) => a?.broke != null).map((a: any) => rows[a.row].id + '@' + a.broke).join(','), 'pairs', v.pairs.length, 'triples', v.triples.length)
}
