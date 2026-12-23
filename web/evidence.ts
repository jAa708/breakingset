// The evidence page, made from the files of evidence/ and data/ when the site is built. Here the words are those of the trade.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Figures } from './figures.ts'

const safe = (s: unknown) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
/** A link of one of our reports to another file: to its copy beside the page, or only its name. */
const own = (words: string, file: string) => { const to = FILES_OF_EVIDENCE.find(([from]) => from.endsWith('/' + file)); return to ? `<a href="evidence/${to[1]}">${words}</a>` : words }
const inline = (s: string) => safe(s).replaceAll(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replaceAll(/`(.+?)`/g, '<code>$1</code>').replaceAll(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>').replaceAll(/\[([^\]]+)\]\(([\w./-]+\.(?:md|json))\)/g, (_, words, file) => own(words, file.split('/').at(-1)))

/** Figures stay in one line; a sentence in a table is read whole, in as many as it needs. */
const cell = (c: string) => `<td${c.replaceAll(/\]\([^)]*\)/g, '').length > 44 ? ' class="long"' : ''}>${inline(c)}</td>`
/** The little Markdown that our own reports use: headings, lists, tables and paragraphs. */
function markdown(text: string): string {
  const out: string[] = [], lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    const title = /^(#+) (.*)/.exec(line)
    if (title) { const n = Math.min(4, title[1].length + 1); out.push(`<h${n}>${inline(title[2])}</h${n}>`); continue }
    if (line.startsWith('|')) {
      const rows: string[][] = []
      while (lines[i]?.startsWith('|')) { rows.push(lines[i].split('|').slice(1, -1).map(c => c.trim())); i++ }
      i--
      const [head, , ...body] = rows
      out.push(`<div class="wide-table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (/^(-|\d+\.) /.test(line)) {
      const tag = line.startsWith('-') ? 'ul' : 'ol', items: string[] = []
      while (/^(-|\d+\.) /.test(lines[i] ?? '')) { items.push(inline(lines[i].replace(/^(-|\d+\.) /, ''))); i++ }
      i--
      out.push(`<${tag}>${items.map(t => `<li>${t}</li>`).join('')}</${tag}>`)
      continue
    }
    out.push(`<p>${inline(line)}</p>`)
  }
  return out.join('\n')
}

const KIND: Record<string, string> = { measured: 'measured', survey: 'from surveys', assumption: 'assumption' }
const chance = (p: number, per?: string) => `${(p * 100).toFixed(p < .1 ? 1 : 0)} of 100 years${per ? ', ' + safe(per) : ''}`   // «9.9 of 100 years, each customer»

function blows(root: string): string {
  const file = join(root, 'data/blows.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).blows as any[]
  return `<section id="blows"><h2>The ${all.length} blows</h2><p>How often each one happens and how hard it hits, with its source. The page uses the typical chance unless the sector, the size or the kind of economy points to another one. Every figure can be changed on the page.</p>` + all.map(b => `<details><summary><strong>${safe(b.name)}</strong> <span>${chance(b.per_year.typical, b.per_year.per)} · ${KIND[b.confidence.per_year]}</span></summary>
<p>Chance of one year: low ${chance(b.per_year.low)}, typical ${chance(b.per_year.typical)}, high ${chance(b.per_year.high, b.per_year.per)}. ${safe(b.per_year.basis ?? '')}</p>
<p>Size: ${KIND[b.confidence.size]}. Duration: ${KIND[b.confidence.duration]}, usually ${b.duration.median} days, ${b.duration.bad} in the bad case.</p>
${b.assumptions?.length ? `<p>Assumptions: ${b.assumptions.map(safe).join(' ')}</p>` : ''}
<ul>${b.sources.map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}, ${safe(s.year)}</a> (${safe(s.geography)}). ${safe(s.says)}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}
function protections(root: string): string {
  const file = join(root, 'data/protections.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).protections as any[]
  return `<section id="protections"><h2>The ${all.length} protections</h2><p>How each one works in the calculation and how its price is made.</p>` + all.map(p => `<details><summary><strong>${safe(p.name)}</strong> <span>confidence: ${safe(p.confidence)}</span></summary>
<p>${safe(p.plain)}</p><p>${safe(p.how)}</p>${p.proxy ? `<p>${safe(p.proxy)}</p>` : ''}${p.assumptions?.length ? `<p>Assumptions: ${p.assumptions.map(safe).join(' ')}</p>` : ''}${p.limits?.length ? `<p>Limits: ${p.limits.map(safe).join(' ')}</p>` : ''}
<ul>${(p.sources ?? []).map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}${s.year ? ', ' + safe(s.year) : ''}</a>${s.geography ? ` (${safe(s.geography)})` : ''}. ${safe(s.says ?? s.title ?? '')}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}

/** Published beside the page, so that every figure can be followed to its notes. */
export const FILES_OF_EVIDENCE = [
  ['evidence/real-engine/REGISTRO.md', 'real-engine-plan.md'], ['evidence/real-engine/SECOND_RUN.md', 'real-engine-second-plan.md'], ['evidence/real-engine/RESULTS_FIRST_RUN.md', 'real-engine-first-run.md'], ['evidence/real-engine/CHECKS.md', 'real-engine-checks.md'], ['evidence/real-engine/for_page.json', 'real-engine-figures.json'],
  ['evidence/failures/notas.md', 'failures-notes.md'], ['evidence/failures/casos.json', 'failures-cases.json'], ['evidence/sales/resultados.md', 'sales-results.md'], ['evidence/sales/notas.md', 'sales-notes.md'], ['evidence/reader-exam/RESULTS.md', 'reader-exam.md']
] as const
const part = (root: string, id: string, file: string, notes: string) => (existsSync(join(root, file)) ? `<section id="${id}">${markdown(readFileSync(join(root, file), 'utf8').replaceAll(/^(#+) /gm, '$1# ').replace(/^## /, '# '))}${notes}</section>` : '')

/** Who tried to break it: the table of evidence/reviews/README.md, row by row. The reports are in the repository, so there are links only when it has an address. */
function reviews(root: string): string {
  const file = 'evidence/reviews/README.md', text = readFileSync(join(root, file), 'utf8'), rows = text.split(/\r?\n/).map(l => /^\| \[([\w-]+\.md)\]\([^)]*\) \|(.*)\|\s*$/.exec(l)).filter(m => m !== null).map(m => ({ report: m![1], cells: m![2].split('|').map(c => c.trim()) }))
  const of = (code: boolean) => rows.filter(r => r.report.startsWith('code') === code), found = (r: { cells: string[] }) => Number(r.cells[2])
  if (of(false).length !== 3 || of(true).length !== 2 || rows.some(r => !(found(r) > 0))) throw new Error(`${file}: the page tells of three readers and two reviews of the code, and the table has another shape`)
  const link = (r: { report: string }, words: string) => `<!--if CODE_URL--><a href="%CODE_URL%/blob/HEAD/evidence/reviews/${r.report}">${words}</a><!--end--><!--unless CODE_URL-->${words}<!--end-->`, name: Record<string, string> = { 'stranger.md': 'The stranger', 'finance-director.md': 'The finance director', 'auditor.md': 'The auditor', 'code.md': 'The code, first time', 'code-2.md': 'The code, second time' }
  return `<section id="reviews"><h2>Who tried to break it</h2><p>Five reviews, all made by AI on 23 December 2026. <strong>No person has reviewed it yet.</strong> Three readers who knew nothing of the project left ${of(false).reduce((a, r) => a + found(r), 0)} findings on the first version. An AI of another family of models read the whole code twice, blind: it left ${found(of(true)[0])} findings on the first version and, when those had been answered, ${found(of(true)[1])} on the second.</p>
<div class="wide-table"><table><thead><tr><th>Review</th><th>Who</th><th>What it saw</th><th>Findings</th></tr></thead><tbody>${rows.map(r => `<tr><td>${link(r, name[r.report] ?? r.report)}</td>${cell(r.cells[0])}${cell(r.cells[1])}<td>${found(r)}</td></tr>`).join('')}</tbody></table></div>
<p>The worst of the last one: the program decided a cut of wages knowing the rest of the year, hidden sheets of a spreadsheet reached the AI, and «it takes more than three blows» was said of dates that had not been tried. Its author left a script for each of the 50 gravest findings: all failed on the version that was read, and all pass on this one. They were errors of the program, so the test against real bankruptcies was run again: that is why it has two runs.</p>
<!--if CODE_URL--><p><a href="%CODE_URL%/tree/HEAD/evidence/reviews">The five reports whole, with where each finding was answered, and the 50 scripts</a></p><!--end--></section>`
}

export function evidencePage(root: string, F: Figures): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>%NAME%: evidence and sources</title><link rel="icon" href="icon.svg"><link rel="stylesheet" href="styles/evidence.css"></head>
<body><header><a href="index.html"><b>%NAME%</b> %LINE%</a></header>
<main><h1>Evidence and sources</h1>
<p class="lead">What was checked, how, and what came out, good and bad. A stress test of this kind is not a new idea: bank regulators ask for the «reverse stress test», and safety engineers search for the «minimal cut set». Here the same question is asked for an ordinary company.</p>
<nav><a href="#engine-test">Against real bankruptcies</a> <a href="#sales">How real sales move</a> <a href="#reader">The reader of words</a> <a href="#engine">The engine</a> <a href="#reviews">Who tried to break it</a> <a href="#blows">The blows</a> <a href="#protections">The protections</a> <a href="#first">The first program</a></nav>
${part(root, 'engine-test', 'evidence/real-engine/RESULTS.md', '')}
${part(root, 'sales', 'evidence/sales/resultados.md', '<p><a href="evidence/sales-notes.md">Working notes</a></p>')}
${part(root, 'reader', 'evidence/reader-exam/RESULTS.md', '<!--unless READER_FILES--><p class="lead">The small reader of the third row is not connected in this copy of the page: its 309 MB have no public address yet. The form and the files work without any model.</p><!--end-->')}
<section id="engine"><h2>The engine</h2><p>Two programs, one in TypeScript (this page) and one in Python, were written from the same specification by authors who did not see each other's code. On ${F.said.programs} random companies they give the same cash every day; the largest relative difference is ${F.said.apart}. The searches (${F.said.searches}) were compared on ${F.said.searched} companies. «Runs out of cash» means that the company cannot pay its bills for ten days in a row.</p>
<p>Each simulated year takes its sales from one of ${F.said.stretches} stretches that real businesses lived: seven of every ten, the drinks sold by bars and restaurants of Texas; the rest, listed firms of Taiwan, car services of New York and liquor stores of Oregon. On ${F.sales.businesses} businesses never seen, ${F.sales.ours} % of the simulated years go down more than 30 %, against ${F.sales.real} % in reality: a little kinder than reality. A formula with 12 numbers says ${F.sales.formula} %; supposing that next year repeats this one says ${F.sales.repeat} %. It is not a forecast.</p></section>
${reviews(root)}
${blows(root)}
${protections(root)}
<section id="first"><h2>History: the first program that was tested</h2><p>Before the engine of this page, an earlier and simpler program was tried on the same bankruptcies: it worked month by month, had seven blows and called a company out of cash when a month ended with none. The page showed its result until the page's own engine was run. Both put the companies in nearly the same order. This is what was written then.</p></section>
${part(root, 'failures', 'evidence/failures/resultados.md', '<p><a href="evidence/failures-notes.md">Working notes, written while it was done</a> · <a href="evidence/failures-cases.json">Eight closed cases, day by day</a></p>')}
</main><footer>A simulation, not a forecast and not financial advice.<!--if CODE_URL--> <a href="%CODE_URL%">The code</a><!--end--></footer></body></html>`
}
