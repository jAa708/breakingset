// Why the count of blows of a company is not the same in the second run. Same code as the run (STRESS_ROOT), no outcome.
//   node why_groups.ts companies.ndjson ids.json out.json
// For each company, the count of the corrected program with the search of the first run (few dates), and with that search and the costs staying cut for the rest of the year, as they did in the
// first run. The first of the two that gives the old count names the cause.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = process.env.STRESS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), core = (f: string) => import(pathToFileURL(join(root, 'core/src', f)).href)
const { open, loadSales } = await core('index.ts'), { prepare } = await core('model.ts'), { search } = await core('sets.ts')
const [companies, ids, out] = process.argv.slice(2), wanted = new Set<string>(JSON.parse(readFileSync(ids, 'utf8'))), result: Record<string, Record<string, number>> = {}
const sales = loadSales(readFileSync(join(root, 'data/sales/library.json'), 'utf8'))
const end = (g: any) => { let v = g.next(); while (!v.done) v = g.next(); return v.value }
for (const line of readFileSync(companies, 'utf8').trim().split('\n')) {
  const { id, company, context } = JSON.parse(line)
  if (!wanted.has(id)) continue
  const k = open(company, context, { sales, years: 1, seed: 1 })
  const count = (refine: boolean, returns = true) => { const fixed = prepare(k.state, { fixedSales: true, returns }), one = end(search(fixed, k.rows, { pairs: false, refine })); return one.base.broke !== null ? 0 : one.alone.some((a: any) => a?.broke != null) ? 1 : end(search(fixed, k.rows, { first: true, stop: 1, refine })).pairs.length ? 2 : 3 }
  result[id] = { few_dates: count(false), more_dates: count(true), costs_stay_cut: count(false, false) }
}
writeFileSync(out, JSON.stringify(result))
console.log(Object.keys(result).length, 'companies looked at')
