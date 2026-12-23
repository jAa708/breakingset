// The average year of some companies, in full: node average.ts companies.json  (a list of {company, context}; or .ndjson)  -> JSON on the output.
// The same path as runPlain (open, prepare, run with no blow), with the balance of the last day and with the year followed to its end.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = process.env.STRESS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), core = (f: string) => import(pathToFileURL(join(root, 'core/src', f)).href)
const { open } = await core('index.ts'), { prepare } = await core('model.ts')

const file = process.argv[2], text = readFileSync(file, 'utf8')
const list = file.endsWith('.ndjson') ? text.trim().split('\n').map((l) => JSON.parse(l)) : JSON.parse(text)
console.log(JSON.stringify(list.map(({ id, company, context }: any) => {
  const k = open(company, context, {}), c = k.company, sim = prepare(k.state, { keep: true }).run([], k.state.flat), last = 364, still = prepare({ ...k.state, company: { ...k.state.company, can_cut: { ...c.can_cut, lag_days: 9999 } } }, { keep: true }).run([], k.state.flat)
  const net = (s: typeof sim) => s.cash[last] - s.drawn[last] - (c.cash - c.line.drawn)
  let owed_to = 0, owed_by = 0                                  // what the engine has in its books before day 0
  for (const a of c.customers) owed_to += c.revenue_per_day * a.share * Math.max(0, a.pays_in_days)
  for (const s of c.suppliers) owed_by += c.revenue_per_day * s.cost_rate * s.paid_in_days
  return { id, change: net(sim), unmoved: net(still), broke: sim.broke, reacted: sim.reacted, sales: sim.sales_total, owed_to, owed_by, filled: k.filled.map((f) => f.field), blows: k.infos.filter((_, i) => !k.rows[i].off).map((b) => b.id) }
})))
