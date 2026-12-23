// Runs the program of the page (core: runPlain) over a file of companies, one per line. Never sees an outcome.
//   node run.ts companies.ndjson out.ndjson [--part 0/3] [--years 10000] [--limit n]
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, readdirSync, readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// STRESS_ROOT: a frozen copy of engine/, core/ and data/, so that nobody changes the code while thousands of companies run.
const root = process.env.STRESS_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const { loadSales, runPlain } = await import(pathToFileURL(join(root, 'core/src/index.ts')).href)
const [input, output] = process.argv.slice(2), arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }
const [part, parts] = arg('part', '0/1').split('/').map(Number), years = Number(arg('years', '10000')), limit = Number(arg('limit', 'Infinity'))

/** One fingerprint for all the code and the data that decide a result. */
export function fingerprint(): string {
  const h = createHash('sha256'), files = [...['engine/src', 'core/src'].flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`)), 'data/blows.json', 'data/protections.json', 'data/sectors.json', 'data/sales/library.json', 'data/sales/sectors.json'].sort()
  for (const f of files) h.update(f).update(readFileSync(join(root, f)).toString('utf8').replaceAll('\r\n', '\n'))
  return h.digest('hex')
}

const sales = loadSales(readFileSync(join(root, 'data/sales/library.json'), 'utf8')), before = fingerprint(), out = createWriteStream(output)
let i = 0, n = 0
const t0 = performance.now()
for await (const line of createInterface({ input: createReadStream(input) })) {
  if (i++ % parts !== part || n >= limit || !line) continue
  const { id, company, context, costs } = JSON.parse(line), t = performance.now()
  let r: Record<string, unknown>
  try { r = runPlain(company, context, { sales, years, seed: 1 }) } catch (e) { r = { error: String(e) } }
  out.write(JSON.stringify({ id, costs, ...r, ms: Math.round(performance.now() - t) }) + '\n'); n++
  if (n % 200 === 0) console.log(`part ${part}: ${n} companies, ${((performance.now() - t0) / n).toFixed(0)} ms each`)
}
await new Promise((ok) => out.end(ok))
const after = fingerprint()
console.log(`part ${part}: ${n} companies in ${((performance.now() - t0) / 1000).toFixed(0)} s, ${years} years each. Code ${before === after ? after : `CHANGED WHILE RUNNING: ${before} -> ${after}`}`)
