// Does runPlain say the same as the function behind the page (runNow: everything a visitor sees)?   node same_as_page.ts companies.ndjson [how many]
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const root = process.env.STRESS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const { loadSales, runPlain, runNow } = await import(pathToFileURL(join(root, 'core/src/index.ts')).href)
const sales = loadSales(readFileSync(join(root, 'data/sales/library.json'), 'utf8')), all = readFileSync(process.argv[2], 'utf8').trim().split('\n'), many = Number(process.argv[3] ?? 24), step = Math.floor(all.length / many)
let same = 0; const seen: Record<string, number> = {}
for (let i = 0; i < many; i++) {
  const { company, context } = JSON.parse(all[i * step]), o = { sales, years: 2000, seed: 1 }, a = runPlain(company, context, o), b = runNow(company, context, { ...o, parts: ['average', 'years', 'blows'] })
  const page = { average_runs_out_day: b.average.ran_out, through_share: b.years.got_through / b.years.n, blows_needed: Math.min(3, b.blows.needed) }, ok = Object.entries(page).every(([k, v]) => (a as any)[k] === v)
  seen[a.blows_needed!] = (seen[a.blows_needed!] ?? 0) + 1
  if (ok) same++; else console.log('different', i * step, a, page)
}
console.log(`${same} of ${many} the same; by blows needed: ${JSON.stringify(seen)}`)
if (same < many) process.exitCode = 1
