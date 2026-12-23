// Why a company needs another number of blows in one version of the program and in the next one. No outcome.
//   node why_sets.ts companies.ndjson ids.json out.json <folder of the code before> <folder of the code after>
// The smallest set that breaks it in the version that needs fewer blows is played, on its dates and with the sizes of the other version, in that one. If it breaks there too, that version had not found it: the search is the cause.
// If it does not, a rule of the year, or the size of a blow, is the cause.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [companies, ids, out, before, after] = process.argv.slice(2), wanted = new Set<string>(JSON.parse(readFileSync(ids, 'utf8'))), result: Record<string, unknown> = {}
const load = async (root: string) => { const f = (n: string) => import(pathToFileURL(join(root, 'core/src', n)).href), i = await f('index.ts'); return { open: i.open, prepare: (await f('model.ts')).prepare, bad: (await f('draw.ts')).bad, sets: await f('sets.ts'), sales: i.loadSales(readFileSync(join(root, 'data/sales/library.json'), 'utf8')) } }
type Code = Awaited<ReturnType<typeof load>>
const end = (g: any) => { let v = g.next(); while (!v.done) v = g.next(); return v.value }
function smallest(m: Code, company: any, context: any) {
  const k = m.open(company, context, { sales: m.sales, years: 1, seed: 1 }), run = m.prepare(k.state, { fixedSales: true }), one = end(m.sets.search(run, k.rows, { pairs: false, refine: true }))
  // each blow with the size that it has in this version
  const plays = (set: { key: string; day: number }[]) => m.prepare(k.state).run(set.map((e) => m.bad(k.rows.find((b: any) => b.key === e.key), e.day)), k.state.flat).broke !== null, name = (events: any[]) => events.map((e) => ({ key: k.rows[e.row].key, day: e.day }))
  if (one.base.broke !== null) return { n: 0, events: [], plays }
  const hit = one.alone.find((a: any) => a?.broke != null)
  if (hit) return { n: 1, events: name([hit.event]), plays }
  const pair = end(m.sets.search(run, k.rows, { first: true, stop: 1, refine: true })).pairs[0]
  if (pair) return { n: 2, events: name(pair.events), plays }
  // From core 2.4 on, every pair is then tried on every date, as runPlain does.
  if (m.sets.gridPair) { const r = m.prepare(k.state, { fixedSales: true }); r.run([], k.state.flat); for (const [a, b] of m.sets.pairsToTry(k.state, one.alone)) { const cell = m.sets.gridPair(r, k.rows[a], k.rows[b], true); if (cell.broke !== null) return { n: 2, events: [{ key: k.rows[a].key, day: cell.days[0] }, { key: k.rows[b].key, day: cell.days[1] }].sort((x, y) => x.day - y.day), plays } } }
  return { n: 3, events: null, plays }
}
const A = await load(before), B = await load(after)
for (const line of readFileSync(companies, 'utf8').trim().split('\n')) {
  const { id, company, context } = JSON.parse(line)
  if (!wanted.has(id)) continue
  const a = smallest(A, company, context), b = smallest(B, company, context), [less, other] = a.n < b.n ? [a, b] : [b, a]
  result[id] = { before: a.n, after: b.n, found: less.events, cause: a.n === b.n ? 'none' : other.plays(less.events!) ? (less === b ? 'search' : 'SEARCH LOST IT') : 'rule' }
}
writeFileSync(out, JSON.stringify(result))
console.log(Object.keys(result).length, 'companies looked at')
