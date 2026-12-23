// How far the sum of what two blows take alone is from what they take together: sets the shortcut of plans.ts.
import { readFileSync } from 'node:fs'
import { loadSales } from '../src/sales.ts'
import { open } from '../src/run.ts'
import { prepare } from '../src/model.ts'
import { search } from '../src/sets.ts'
import { typical } from './probe.ts'
import { company, EXAMPLES } from '../tests/helpers.ts'
const lib = loadSales(readFileSync('data/sales/library.json', 'utf8')), S = Object.keys(JSON.parse(readFileSync('data/sectors.json', 'utf8')).sectors)
const cases: [string, any, any][] = ['bakery', 'factory', 'agency'].map((f) => [f, JSON.parse(readFileSync(`engine/tests/fixtures/${f}.json`, 'utf8')), {}])
for (const s of S) for (const big of [0, 0.35]) for (const cash of [0.6, 2, 4]) {
  const { c, x } = typical(s, 1.5e6, {}, 12)
  c.cash *= cash
  if (big) c.customers = [{ id: 'a', name: 'A', share: big, pays_in_days: 45, crowd: false }, { id: 'b', name: 'B', share: 0.15, pays_in_days: 30, crowd: false }, { ...c.customers[0], share: 0.5 - big + 0.35 }] as any
  c.line = { limit: c.revenue_per_day * 10 as any, drawn: 0, rate_year: 0.09 }
  cases.push([`${s} ${big} ${cash}`, c, x])
}
for (const e of EXAMPLES) cases.push([e.file, e.company, e.context])
for (let i = 1; i <= 60; i++) { const v = company(i); cases.push(['random ' + i, v.company, v.context]) }
let missed: Record<string, number> = {}, tried: Record<string, number> = {}, all = 0, breaking = 0
for (const [name, c, x] of cases) {
  const k = open(c, x, { sales: lib }), r = prepare(k.state, { fixedSales: true }), go = (o: object) => { let g = search(r, k.rows, o), v = g.next(); while (!v.done) v = g.next(); return v.value }
  const full = go({})
  if (full.base.broke !== null) continue
  const key = (s: any) => new Set(s.pairs.map((p: any) => [...p.rows].sort((a: number, b: number) => a - b).join()))
  const truth = key(full); all += full.lowest.size + truth.size; breaking += truth.size
  for (const t of [0.05, 0.15, 0.25, 0.35, 0.5]) { const some = go({ skip: t * (c.cash + c.line.limit) }), got = key(some); tried[t] = (tried[t] ?? 0) + some.lowest.size + got.size; for (const p of truth) if (!got.has(p)) { missed[t] = (missed[t] ?? 0) + 1; if (t >= 0.25) console.log('missed at', t, name, p.toString().split(',').map((i: string) => k.rows[Number(i)].key)) } }
}
console.log(cases.length, 'companies,', all, 'pairs,', breaking, 'break it. Threshold as a share of cash and credit:'); console.log('missed', missed); console.log('tried', tried)
