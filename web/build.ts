// node web/build.ts  ->  web/dist/, ready for any static host and any sub-folder. No packages.
// Strips the types of engine/, core/ and ai/, copies the page, squeezes the data and writes the evidence page.
import { createHash } from 'node:crypto'
import { stripTypeScriptTypes } from 'node:module'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as own from './config.js'
import { evidenceFile, evidencePage, FILES_OF_EVIDENCE } from './evidence.ts'
import { readKnown, realPage, smallReal } from './real.ts'
import { checkReader, figures } from './figures.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
/** The addresses can also come from outside, for a trial: HOSTED_AI=http://127.0.0.1:8141/ OUT=<folder> node web/build.ts */
const config: Record<string, string> = Object.fromEntries(Object.entries(own).map(([k, v]) => [k, process.env[k] ?? v]))
config.CODE_URL = config.CODE_URL.replace(/\/+$/, '')                 // links are made from it
const out = process.env.OUT ?? join(root, 'web/dist')
const at = (...parts: string[]) => join(root, ...parts)

/** The page as text: names and links come from config.js. */
function fill(html: string): string {
  return html
    .replaceAll(/<!--(if|unless) (\w+)-->([\s\S]*?)<!--end-->/g, (_, how, key, inside) => (Boolean(config[key]) === (how === 'if') ? inside : ''))
    .replaceAll(/%([A-Z_]+)%/g, (_, key) => config[key] ?? '')
}

/** One folder of TypeScript modules -> JavaScript in dist/<name>/. Imports between folders keep working. */
function modules(from: string, name: string): void {
  mkdirSync(join(out, name), { recursive: true })
  for (const file of readdirSync(at(from))) {
    if (!file.endsWith('.ts')) continue
    const js = stripTypeScriptTypes(readFileSync(at(from, file), 'utf8'))
      .replaceAll(/((?:from|import)\s*\(?\s*['"][^'"]+)\.ts(['"])/g, '$1.js$2')
      .replaceAll(/(new URL\(\s*['"][^'"]+)\.ts(['"])/g, '$1.js$2')
      .replaceAll(/(['"])\.\.\/\.\.\/(engine|core|ai)\/src\//g, '$1../$2/')
      .replaceAll(/(from\s*['"])\.\.\/\.\.\/(data\/[^'"]+\.json)(['"])\s*with\s*\{[^}]*\}/g, '$1../$2.js$3')   // data as a module: older browsers cannot import JSON
      .replaceAll(/[ \t]+$/gm, '').replaceAll(/\n{3,}/g, '\n\n').trimStart()
    writeFileSync(join(out, name, file.slice(0, -3) + '.js'), js)
  }
}

function data(folder: string): void {
  if (!existsSync(at(folder))) return
  mkdirSync(join(out, folder), { recursive: true })
  for (const file of readdirSync(at(folder))) {
    if (statSync(at(folder, file)).isDirectory()) data(join(folder, file))
    else if (file.endsWith('.json')) {
      const small = JSON.stringify(JSON.parse(readFileSync(at(folder, file), 'utf8')))
      if (imported.has(join(folder, file))) writeFileSync(join(out, folder, file + '.js'), 'export default ' + small)
      if (fetched.test(join(folder, file).replaceAll('\\', '/'))) writeFileSync(join(out, folder, file), small)
    }
  }
}

/** Which data files the modules import, and which ones the page asks for by address. */
const imported = new Set<string>()
for (const folder of ['core/src', 'ai/src']) if (existsSync(at(folder))) for (const file of readdirSync(at(folder)))
  for (const m of readFileSync(at(folder, file), 'utf8').matchAll(/from\s*['"]\.\.\/\.\.\/(data\/[^'"]+\.json)/g)) imported.add(join(m[1]))
const fetched = /^data\/(sectors\.json|sales\/library\.json|examples\/)/

// it empties the folder first: only one that this program made
if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'sw.js'))) throw new Error(`${out} is not a folder made by this program`)
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const name of ['engine', 'core', 'ai']) if (existsSync(at(name, 'src'))) modules(join(name, 'src'), name)
data('data')
// the small reader is optional: without its folder the page is complete, and the door is left out in the open, never in silence
const reader = existsSync(at('model/src/texts.js')) ? await import('../model/src/texts.js') as { SAY: Record<string, string>, OWNER: Record<string, string[]>, RECORDED: any } : null, reading = reader && existsSync(at('model/recorded/print-shop.json')) ? JSON.parse(readFileSync(at('model/recorded/print-shop.json'), 'utf8')) : null
if (config.READER_FILES && !reader) { console.warn('READER_FILES has an address, but there is no model/src in this folder: the page is made without the small reader.'); config.READER_FILES = '' }
cpSync(at('web/src'), join(out, 'app'), { recursive: true })
// the page opens with its examples: one file instead of a list and then each one
const list = JSON.parse(readFileSync(at('data/examples/index.json'), 'utf8'))
writeFileSync(join(out, 'data/examples/all.json'), JSON.stringify({ examples: list.examples.map((entry: { file: string }) => ({ entry, example: JSON.parse(readFileSync(at('data/examples', entry.file), 'utf8')) })) }))
// what the large model answered for the examples, for a page without a model: made by tests/record.ts
// the causes that were written beforehand for each trade, when they are here. LIBRARY: another file, to draw with
const shelf = process.env.LIBRARY ?? 'evidence/cause/library/library.json'
if (existsSync(at(shelf))) writeFileSync(join(out, 'data/causes.json'), JSON.stringify(JSON.parse(readFileSync(at(shelf), 'utf8'))))
// what the models answered for the examples: the blows that they proposed, and the causes that passed the blind readers (made by evidence/cause/record.ts)
if (existsSync(at('web/recorded.json'))) writeFileSync(join(out, 'data/recorded.json'), JSON.stringify({ ...JSON.parse(readFileSync(at('web/recorded.json'), 'utf8')), ...(existsSync(at('evidence/cause/recorded.json')) && { causes: JSON.parse(readFileSync(at('evidence/cause/recorded.json'), 'utf8')) }) }))
const F = figures(root)
// the real companies, when their papers are here. REAL: another file, to draw with
const papers = process.env.REAL ?? 'evidence/real-cases/cases.json', real = existsSync(at(papers)) ? smallReal(root, papers) : null
const cases = process.env.KNOWN ?? 'evidence/real-cases/known.json', known = existsSync(at(cases)) ? readKnown(root, cases) : null
writeFileSync(join(out, 'app/figures.js'), `// made by web/figures.ts from evidence/\nexport default ${JSON.stringify({ ...F, real, known, cause_study: existsSync(at('evidence/cause/RESULTS.md')) ? 'evidence/one-cause.html' : '' }, null, 1)}\n`)
cpSync(at('web/styles'), join(out, 'styles'), { recursive: true })
cpSync(at('web/fonts'), join(out, 'fonts'), { recursive: true })
// a reading of the small reader that was kept, for whoever cannot run it, with the sentences of its author
if (reading) writeFileSync(join(out, 'data/reading.json'), JSON.stringify({ on: reading.on, seconds: reading.seconds, words: reading.words, answers: reading.answers }))
writeFileSync(join(out, 'app/reading.js'), `// made by web/build.ts from model/\nexport const READING = ${JSON.stringify(reading && reader ? { on: reading.on, said: reader.RECORDED.en, unused: reader.RECORDED.unused.en, exam: reader.OWNER.en } : null)}\n`)
writeFileSync(join(out, 'config.js'), Object.entries(config).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)}\n`).join(''))
for (const file of ['icon.svg', 'favicon.ico', 'icon-180.png', 'share.png']) cpSync(at('web', file), join(out, file))
// the small reader: its code goes beside the page only when its files have an address, and nothing of it is asked for on arrival
if (config.READER_FILES) cpSync(at('model/src'), join(out, 'reader'), { recursive: true })
if (reader) checkReader(F, reader.SAY)
writeFileSync(join(out, '404.html'), fill(readFileSync(at('web/404.html'), 'utf8')))
writeFileSync(join(out, 'app/sizes.js'), `// made by web/build.ts\nexport const SALES = ${statSync(join(out, 'data/sales/library.json')).size}\n`)
writeFileSync(join(out, 'index.html'), fill(readFileSync(at('web/index.html'), 'utf8').replace('%MODULES%', needed('app/main.js').map(f => `<link rel="modulepreload" href="${f}">`).join('\n'))))
writeFileSync(join(out, 'evidence.html'), fill(evidencePage(root, { ...F, real, known })))
if (real) writeFileSync(join(out, 'real-companies.html'), fill(realPage(root, papers)))
// the working notes and the cases behind the evidence page, as they are
mkdirSync(join(out, 'evidence'), { recursive: true })
for (const [from, to, title] of FILES_OF_EVIDENCE) if (existsSync(at(from))) { if (to.endsWith('.html')) writeFileSync(join(out, 'evidence', to), fill(evidenceFile(root, from, title))); else cpSync(at(from), join(out, 'evidence', to)) }
writeFileSync(join(out, '.nojekyll'), '')

/** Every module that the first screen needs, asked for at once instead of one after the other. */
function needed(first: string): string[] {
  const seen = new Set<string>(), visit = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    for (const m of readFileSync(join(out, file), 'utf8').matchAll(/^(?:import|export)\b[^'"]*?from\s*['"](\.[^'"]+)['"]/gm)) visit(relative(out, join(out, file, '..', m[1])).replaceAll('\\', '/'))
  }
  visit(first)
  return [...seen]
}

/** Works without network after the first visit: everything of the site is kept, nothing of the company is. The network goes first, so a new version is never late. */
function keeper(): string {
  const files: string[] = [], hash = createHash('sha256')
  const list = (dir: string) => { for (const f of readdirSync(dir).sort()) { const p = join(dir, f); if (statSync(p).isDirectory()) list(p); else { files.push('./' + relative(out, p).replaceAll('\\', '/')); hash.update(readFileSync(p)) } } }
  list(out)
  // the store carries the name of the page and its address: other pages of the same host keep theirs
  return `const MINE = ${JSON.stringify(config.NAME.toLowerCase() + ' ')} + new URL(registration.scope).pathname + ' ', CACHE = MINE + '${hash.digest('hex').slice(0, 12)}'
const FILES = ${JSON.stringify(['./', ...files.filter(f => !f.endsWith('.nojekyll') && !f.endsWith('.txt') && !f.startsWith('./evidence/') && !f.startsWith('./reader/') && !['./share.png', './icon-180.png', './favicon.ico', './404.html'].includes(f))])}
const READER = ${JSON.stringify(config.READER_FILES)} && new URL(${JSON.stringify(config.READER_FILES)}, registration.scope).href
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))) })
addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith(MINE) && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())))
addEventListener('fetch', e => {
  const to = new URL(e.request.url)
  // the small reader keeps its own files: 309 MB do not pass through here
  if (e.request.method !== 'GET' || to.origin !== location.origin || to.pathname.startsWith(new URL('reader/', registration.scope).pathname) || (READER && to.href.startsWith(READER))) return
  e.respondWith(fetch(e.request).catch(async () => (await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true })) ?? Response.error()))
})
`
}
writeFileSync(join(out, 'sw.js'), keeper())

let total = 0
const heavy: [number, string][] = []
const walk = (dir: string) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f), s = statSync(p)
    if (s.isDirectory()) walk(p)
    else { total += s.size; heavy.push([s.size, relative(out, p)]) }
  }
}
walk(out)
heavy.sort((a, b) => b[0] - a[0])
console.log(`${relative(root, out).replaceAll('\\', '/')}: ${(total / 1e6).toFixed(2)} MB. Largest: ` + heavy.slice(0, 4).map(([n, f]) => `${f} ${(n / 1e3).toFixed(0)} kB`).join(', '))
