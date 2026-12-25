// The evidence page, made from the files of evidence/ and data/ when the site is built. Here the words are those of the trade.
import type { Known, smallReal } from './real.ts'
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import type { Figures } from './figures.ts'

const safe = (s: unknown) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
/** The file of ours that is being told: its links are of its own folder. */
let here = ''
/** A link of one of our reports to another file: to its page beside this one, with a name that says what it is, or only its words. */
const own = (words: string, file: string) => {
  const to = FILES_OF_EVIDENCE.find(([from]) => from === posix.normalize(posix.join(posix.dirname(here), file))), name = /\.(?:md|json|txt|ts|py|csv)$/.test(words.replaceAll('`', '')) ? to?.[2] ?? words : words
  return to ? `<a href="${inside}${to[1]}">${name}</a>` : name
}
let inside = 'evidence/'
const inline = (s: string) => safe(s).replaceAll(/(\d) %/g, '$1%').replaceAll(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replaceAll(/(^|[\s(«])\*([^*\s][^*]*?)\*(?=[\s).,;:»]|$)/g, '$1<em>$2</em>').replaceAll(/`(.+?)`/g, '<code>$1</code>').replaceAll(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>').replaceAll(/\[([^\]]+)\]\(([\w./-]+\.(?:md|json|txt|ts|py|csv))\)/g, (_, words, file) => own(words, file))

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
      while (/^(-|\d+\.) /.test(lines[i] ?? '')) { let item = lines[i].replace(/^(-|\d+\.) /, ''); while (/^ {2,}\S/.test(lines[i + 1] ?? '')) item += ' ' + lines[++i].trim(); items.push(inline(item)); i++ }
      i--
      out.push(`<${tag}>${items.map(t => `<li>${t}</li>`).join('')}</${tag}>`)
      continue
    }
    // a sentence that goes on in the next line of the file is one sentence
    let whole = line.trim()
    while (lines[i + 1]?.trim() && !/^(?:#+ |\||- |\d+\. |```)/.test(lines[i + 1])) whole += ' ' + lines[++i].trim()
    out.push(`<p>${inline(whole)}</p>`)
  }
  return out.join('\n')
}

const KIND: Record<string, string> = { measured: 'measured', survey: 'from surveys', assumption: 'assumption', chosen: 'chosen among its sources' }
const chance = (p: number, per?: string) => `${(p * 100).toFixed(p < .1 ? 1 : 0)} of 100 years${per ? ', ' + safe(per) : ''}`   // «9.9 of 100 years, each customer»

function blows(root: string, known: Record<string, Known> = {}): string {
  const file = join(root, 'data/blows.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).blows as any[]
  return `<section id="blows"><h2>The ${all.length} blows</h2><p>How often each one happens and how hard it hits, with its source. The page uses the typical chance unless the sector, the size or the kind of economy points to another one. Every figure can be changed on the page.</p>` + all.map(b => `<details><summary><strong>${safe(b.name)}</strong> <span>${chance(b.per_year.typical, b.per_year.per)} · ${KIND[b.confidence.per_year]}</span></summary>
${known[b.id] ? `<p><strong>It happened to ${safe(known[b.id].who)}, ${safe(known[b.id].when)}.</strong> ${safe(known[b.id].sentence)} <a href="${safe(known[b.id].url)}">${safe(known[b.id].publisher)}</a></p>\n` : ''}<p>Chance of one year: low ${chance(b.per_year.low)}, typical ${chance(b.per_year.typical)}, high ${chance(b.per_year.high, b.per_year.per)}. ${safe(b.per_year.basis ?? '')}</p>
<p>Size: ${KIND[b.confidence.size]}. Duration: ${KIND[b.confidence.duration]}, ${b.duration.median >= 3650 ? 'it does not end' : `usually ${b.duration.median === 1 ? 'one day' : `${b.duration.median} days`}, ${b.duration.bad >= 3650 ? 'and in the bad case it does not end' : `${b.duration.bad} in the bad case`}`}.</p>
${b.assumptions?.length ? `<p>Assumptions: ${b.assumptions.map(safe).join(' ')}</p>` : ''}
<ul>${b.sources.map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}, ${safe(s.year)}</a> (${safe(s.geography)}). ${safe(s.says)}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}
/** «10, 20 or 30»: a sentence with a gap is told with every level that can fill it. */
const orList = (v: unknown[]) => { const all = [...new Set(v.filter(x => x !== undefined).map(String))]; return all.length > 1 ? `${all.slice(0, -1).join(', ')} or ${all.at(-1)}` : all[0] ?? 'some' }
function protections(root: string): string {
  const file = join(root, 'data/protections.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).protections as any[]
  return `<section id="protections"><h2>The ${all.length} protections</h2><p>How each one works in the calculation and how its price is made.</p>` + all.map(p => `<details><summary><strong>${safe(p.name)}</strong> <span>confidence: ${safe(p.confidence)}</span></summary>
<p>${safe(p.plain)}</p><p>${safe(p.how).replaceAll(/\{(\w+)\}/g, (_, k) => orList((p.levels ?? []).map((l: any) => l[k])))}</p>${p.proxy ? `<p>${safe(p.proxy)}</p>` : ''}${p.assumptions?.length ? `<p>Assumptions: ${p.assumptions.map(safe).join(' ')}</p>` : ''}${p.limits?.length ? `<p>Limits: ${p.limits.map(safe).join(' ')}</p>` : ''}
<ul>${(p.sources ?? []).map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}${s.year ? ', ' + safe(s.year) : ''}</a>${s.geography ? ` (${safe(s.geography)})` : ''}. ${safe(s.says ?? s.title ?? '')}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}

/** Published beside the page, so that every figure can be followed to its notes. */
export const FILES_OF_EVIDENCE = [
  ['evidence/real-engine/REGISTRO.md', 'real-engine-plan.html', 'the plan of the first run'], ['evidence/real-engine/SECOND_RUN.md', 'real-engine-second-plan.html', 'the plan of the second run'], ['evidence/real-engine/RESULTS_FIRST_RUN.md', 'real-engine-first-run.html', 'the results of the first run'], ['evidence/real-engine/CHECKS.md', 'real-engine-checks.html', 'the checks before scoring'], ['evidence/real-engine/for_page.json', 'real-engine-figures.json', 'the figures of this page'],
  ['evidence/real-engine/THIRD_RUN.md', 'real-engine-third-plan.html', 'the plan of the third run'], ['evidence/real-engine/RESULTS_SECOND_RUN.md', 'real-engine-second-run.html', 'the results of the second run'], ['evidence/private-companies/PLAN.md', 'small-companies-plan.html', 'the plan of the test on small companies'], ['evidence/private-companies/CHECKS.md', 'small-companies-checks.html', 'its checks before scoring'], ['evidence/private-companies/for_page.json', 'small-companies-figures.json', 'the figures of this page'],
  ['evidence/failures/resultados.md', 'first-program-results.html', 'the results of the first program'], ['evidence/failures/notas.md', 'first-program-notes.html', 'its working notes'], ['evidence/failures/casos.json', 'closed-cases.json', 'eight closed cases, day by day'], ['evidence/sales/resultados.md', 'sales-results.html', 'the study of sales'], ['evidence/sales/notas.md', 'sales-notes.html', 'its working notes'], ['evidence/reader-exam/RESULTS.md', 'reader-exam.html', 'the exam of the reader'],
  ['evidence/real-cases/RESULTS.md', 'real-cases.html', 'the study of the real companies'], ['evidence/real-cases/PLAN.md', 'real-cases-plan.html', 'the plan of the study of real companies'], ['evidence/real-cases/check_quotes.py', 'check_quotes.py', 'the program that checks the quotes'], ['evidence/real-cases/knp/RESULTS.md', 'real-haulier.html', 'one real haulier, from its published accounts'], ['evidence/real-cases/knp/PLAN.md', 'real-haulier-plan.html', 'the plan of the real haulier'], ['evidence/cause/PLAN.md', 'one-cause-plan.html', 'the plan of one cause'], ['evidence/cause/RESULTS.md', 'one-cause.html', 'the results of one cause'], ['evidence/cause/library/PLAN.md', 'cause-library-plan.html', 'the plan of the library of causes'], ['evidence/cause/library/RESULTS.md', 'cause-library.html', 'the library of causes, with what was refused']
] as const
/** One of those files as a page of its own, with the style of this one. */
export function evidenceFile(root: string, from: string, title: string): string {
  here = from; inside = ''
  const body = markdown(readFileSync(join(root, from), 'utf8')); inside = 'evidence/'
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n<title>%NAME%: ${safe(title)}</title><link rel="icon" href="../icon.svg"><link rel="stylesheet" href="../styles/evidence.css"></head>\n<body><header><a href="../evidence.html"><b>%NAME%</b> Back to the evidence</a></header><main>${body}</main></body></html>`
}
/** A long report shows its title and its answer; the rest is one click away. */
function folded(html: string, table = false): string {
  // the result of the exam is its first table: it stays in view
  if (table && html.includes('<div class="wide-table"')) { const end = html.indexOf('</div>', html.indexOf('<div class="wide-table"')) + 6; return `${html.slice(0, end)}<details><summary><strong>The whole report</strong></summary>${html.slice(end)}</details>` }
  const cuts = [...html.matchAll(/<h[34]|<div class="wide-table"/g)].map(m => m.index), title = html.indexOf('</h2>') + 5, cut = cuts.find(i => html.slice(title, i).replace(/<[^>]+>/g, '').trim().length > 200)
  return cut === undefined ? html : `${html.slice(0, cut)}<details><summary><strong>The whole report</strong></summary>${html.slice(cut)}</details>`
}
const part = (root: string, id: string, file: string, notes: string) => (existsSync(join(root, file)) ? `<section id="${id}">${folded(told(file, readFileSync(join(root, file), 'utf8').replaceAll(/^(#+) /gm, '$1# ').replace(/^## /, '# ')), id === 'reader')}${notes}</section>` : '')

const WORDS: Record<number, string> = { 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 15: 'Fifteen' }
/** Who tried to break it: the table of evidence/reviews/README.md, row by row. The reports are in the repository, so there are links only when it has an address. */
function reviews(root: string): string {
  const file = 'evidence/reviews/README.md', text = readFileSync(join(root, file), 'utf8'), rows = text.split(/\r?\n/).map(l => /^\| \[([\w-]+\.md)\]\([^)]*\)(?:, (\w))? \|(.*)\|\s*$/.exec(l)).filter(m => m !== null).map(m => ({ report: m![1], id: m![2] ? `${m![1]} ${m![2]}` : m![1], cells: m![3].split('|').map(c => c.trim()) }))
  const found = (r: { cells: string[] }) => Number(r.cells[2]), first = rows.filter(r => ['stranger.md', 'finance-director.md', 'auditor.md'].includes(r.report)), code = rows.filter(r => r.report.startsWith('code')), later = rows.filter(r => !first.includes(r) && !code.includes(r)), sum = (list: typeof rows) => list.reduce((a, r) => a + found(r), 0)
  if (first.length !== 3 || code.length !== 2 || rows.some(r => !(found(r) > 0))) throw new Error(`${file}: the page tells of three readers and two reviews of the code, and the table has another shape`)
  // «N of 50 pass on this version; M tested code that is no longer there»: said there, by whoever ran them. Without that line nothing is said of today
  const ran = /(\d+) of (\d+) pass on this version(?:; (\d+) tested code that is no longer there)?/.exec(text), left = { of: ran?.[2] ?? '50', now: !ran ? '' : ran[1] === ran[2] ? 'All pass on this one.' : `${ran[1]} pass on this one${ran[3] ? `, and ${ran[3]} tested code that is no longer there` : ''}.` }
  if (!ran) console.warn(`${file}: it does not say how many of the scripts pass on this version, so the page does not say it either.`)
  const link = (r: { report: string }, words: string) => `<!--if CODE_URL--><a href="%CODE_URL%/blob/HEAD/evidence/reviews/${r.report}">${words}</a><!--end--><!--unless CODE_URL-->${words}<!--end-->`, name: Record<string, string> = { 'stranger.md': 'The stranger', 'finance-director.md': 'The finance director', 'auditor.md': 'The auditor', 'code.md': 'The code, first time', 'code-2.md': 'The code, second time', 'judge-in-a-hurry.md': 'A judge in a hurry', 'technical-judge.md': 'A technical judge', 'visitors.md J': 'A visitor, as a judge', 'visitors.md O': 'The owner of a workshop', 'visitors.md A': 'An accountant',
    'judge-in-a-hurry-2.md': 'Another judge in a hurry', 'technical-judge-2.md': 'Another technical judge', 'visitors-2.md K': 'A judge who builds AI products', 'visitors-2.md B': 'A baker', 'visitors-2.md L': 'A bank loan officer' }
  for (const r of rows) if (!name[r.id]) throw new Error(`${file}: ${r.id} has no name for the page`)
  return `<section id="reviews"><h2>Who tried to break it</h2><p>${WORDS[rows.length] ?? rows.length} reviews, all made by AI on 23 December 2026. <strong>No person has reviewed it yet.</strong> Three readers who knew nothing of the project left ${sum(first)} findings on the first version. An AI of another family of models read the whole code twice, blind: it left ${found(code[0])} findings on the first version and, when those had been answered, ${found(code[1])} on the second.${later.length ? ` Then ${(WORDS[later.length] ?? String(later.length)).toLowerCase()} more who knew nothing judged and used the two versions that came after: ${sum(later)} findings, each with its answer.` : ''}</p>
<div class="wide-table"><table><thead><tr><th>Review</th><th>Who</th><th>What it saw</th><th>Findings</th></tr></thead><tbody>${rows.map(r => `<tr><td>${link(r, name[r.id])}</td>${cell(r.cells[0])}${cell(r.cells[1])}<td>${found(r)}</td></tr>`).join('')}</tbody></table></div>
<p>The worst of the second reading of the code: the program decided a cut of wages knowing the rest of the year, hidden sheets of a spreadsheet reached the AI, and «it takes more than three blows» was said of dates that had not been tried. Its author left a script for each of the ${left.of} gravest findings: all failed on the version that was read. ${left.now} They were errors of the program, so the test against real bankruptcies was run again on the corrected program, with its plan written before: all its runs are above.</p>
<!--if CODE_URL--><p><a href="%CODE_URL%/tree/HEAD/evidence/reviews">The reports whole, with where each finding was answered, and the scripts</a></p><!--end--></section>`
}

/** Our own files, without the names of the scripts that wrote them: nobody who reads this has them. */
const told = (file: string, text: string) => { here = file; return markdown(text.replace(/, and chosen by `scripts\/say\.py`:/g, ':').replace(/\[\.\.\/[^\]]*\]\(/g, '[the first program](')) }

/** The third job of the AI, in one item: what was asked, and what was left at each step. */
function causes(root: string): string {
  const file = join(root, 'evidence/cause/recorded.json')
  if (!existsSync(file) || !existsSync(join(root, 'evidence/cause/RESULTS.md'))) return ''
  const all = Object.values(JSON.parse(readFileSync(file, 'utf8'))) as { counts: Record<string, number> }[], n = (k: string) => all.reduce((s, x) => s + x.counts[k], 0)
  const written = join(root, 'evidence/cause/library/library.json'), trades = existsSync(written) ? Object.values(JSON.parse(readFileSync(written, 'utf8')).trades) as unknown[][] : null, shelf = trades && { n: trades.reduce((s, t) => s + t.length, 0), trades: trades.filter(t => t.length).length }
  // how many companies get one: only in the group that nobody had looked at while it was written
  const tried = join(root, 'evidence/cause/library/reach.json'), unseen = existsSync(tried) ? (JSON.parse(readFileSync(tried, 'utf8')) as { group: string; both: { shown: number } }[]).filter(x => x.group === 'not looked at') : []
  return `<li><b>One cause, two blows.</b> Three models wrote ${n('written')} causes; ${n('shown')} are on the page. <a href="evidence/one-cause.html">Every question and answer</a><details><summary>How it was tried</summary><p>The engine finds the pairs of blows that leave a company without cash. The models were asked, ${n('questions')} times, which one thing would bring two of them at once. Of their ${n('written')} causes, ${n('fatal')} leave the company without cash alone, ${n('believed_by_both')} of these were believed by two readers that did not know who wrote them, and ${n('shown')} are on the page. We saw no gain from showing them what the engine had said.</p>${shelf ? `<p>For the company of anybody, two of them wrote beforehand a library of causes by trade: it has ${shelf.n} that both readers believed, in ${shelf.trades} trades. ${unseen.length ? `Of ${unseen.length} companies made by program, that nobody had looked at, ${unseen.filter(x => x.both.shown > 0).length} get at least one.` : ''}</p>` : ''}</details></li>\n`
}
export function evidencePage(root: string, F: Figures & { real?: ReturnType<typeof smallReal> | null; known?: Record<string, Known> | null }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>%NAME%: evidence and sources</title><link rel="icon" href="icon.svg"><link rel="stylesheet" href="styles/evidence.css"></head>
<body><header><a href="index.html"><b>%NAME%</b> %LINE%</a></header>
<main><h1>Evidence and sources</h1>
<section id="short"><p class="lead">Half a page first. The rest is for whoever wants to check it.</p>
<ul class="short">
<li><b>What it is good for.</b> Seeing what would hurt a company, on what date and by how much, and what a measure changes. One average year tells you if you are weak. The 10,000 tell you when, why, and what a measure changes.</li>
<li><b>What it is not for.</b> Telling whether a company will go bankrupt. A formula trained on past bankruptcies does that better: ${F.tried.small.ways.formula} times in 100 against ${F.tried.small.ways.us} on small companies, ${F.tried.listed.ways.formula} against ${F.tried.listed.ways.us} on listed ones. Tossing a coin gets 50.</li>
${F.real ? `<li><b>${F.real.title.split(':')[0].replace(' that ran into insolvency', '')}, by their own papers.</b> <a href="real-companies.html">${F.real.title.split(': ')[1].replace(/^./, x => x.toUpperCase())}</a><details><summary>How many reasons they give</summary><p>${F.real.says}</p></details></li>\n` : ''}${causes(root)}<li><b>Tried on small and medium companies.</b> ${safe(F.tried.small.sample)} ${safe(F.tried.small.says)}</li>
<li><b>Tried on listed companies.</b> ${safe(F.tried.listed.sample)} ${safe(F.tried.listed.says)}</li>
<li><b>Its sales and its sums.</b> Against ${F.sales.businesses} businesses never seen, ${F.sales.ours}% of the simulated years go down more than 30%, and ${F.sales.real}% of the real ones. Two programs, written apart, give the same cash every day in ${F.said.programs} random companies.</li>
<li><b>What was not tried.</b> What the page is about: large customers, key suppliers and credit lines. Neither set has them. And no owner has used it yet, so nobody knows whether it helps to decide better.</li>
<li><b>What it leaves out.</b> The quarterly payment of VAT and wage taxes, small customers who never pay, extra pays, and the conditions that a bank writes in a loan. Most prices of the measures are of the United States or the United Kingdom.</li>
<li><b>Who has reviewed it.</b> AI reviewers, several times, and each finding has its answer. <strong>No person yet.</strong></li>
</ul>
<p class="lead">A stress test of this kind is not a new idea: bank regulators ask for the «reverse stress test», and safety engineers search for the «minimal cut set». Here the same question is asked for an ordinary company.</p></section>
<nav aria-label="The rest"><a href="#private-test">On small companies</a> <a href="#engine-test">On listed companies</a> <a href="#sales">How real sales move</a> <a href="#reader">The reader of words</a> <a href="#engine">The engine</a> <a href="#reviews">Who tried to break it</a> <a href="#technical">Your own model</a> <a href="#blows">The blows</a> <a href="#protections">The protections</a> <a href="#first">The first program</a></nav>
${part(root, 'private-test', 'evidence/private-companies/RESULTS.md', '')}
${part(root, 'engine-test', 'evidence/real-engine/RESULTS.md', '')}
${part(root, 'sales', 'evidence/sales/resultados.md', '<p><a href="evidence/sales-notes.html">Working notes</a></p>')}
${part(root, 'reader', 'evidence/reader-exam/RESULTS.md', '<!--unless READER_FILES--><p class="lead">The small reader of the third row is not connected in this copy of the page: its 309 MB have no public address yet. The form and the files work without any model.</p><!--end-->')}
<section id="engine"><h2>The engine</h2><p>Two programs, one in TypeScript (this page) and one in Python, were written from the same specification by authors who did not see each other's code. On ${F.said.programs} random companies they give the same cash every day; the largest relative difference is ${F.said.apart}. The searches (${F.said.searches}) were compared on ${F.said.searched} companies. «Runs out of cash» means that the company cannot pay its bills for ten days in a row.</p>
<p>Each simulated year takes its sales from one of ${F.said.stretches} stretches that real businesses lived: seven of every ten, the drinks sold by bars and restaurants of Texas; the rest, listed firms of Taiwan, car services of New York and liquor stores of Oregon. On ${F.sales.businesses} businesses never seen, ${F.sales.ours}% of the simulated years go down more than 30%, against ${F.sales.real}% in reality: a little kinder than reality. A month never sells more than 1.5 times the normal month: an assumption of ours. ${F.sales.limit.over}% of the real months of that exam do, and with a higher limit, or none, its error is ${F.sales.limit.worse} smaller. A formula with 12 numbers says ${F.sales.formula}%; supposing that next year repeats this one says ${F.sales.repeat}%. It is not a forecast.</p></section>
${reviews(root)}
<section id="technical"><h2>For technical people: your own model</h2><p>The page works without any key. Whoever wants to try the reader and the search of blows with a model of their own opens <a href="index.html?model=own">the page with that door</a>: any service that speaks the common chat format, or a model on the same computer. The address, the name of the model and the key stay in the memory of the page and are gone when it is closed. Before each use it says what is sent, letter by letter.</p></section>
${blows(root, F.known ?? {})}
${protections(root)}
<section id="first"><h2>History: the first program that was tested</h2><p>Before the engine of this page, an earlier and simpler program was tried on the same bankruptcies: it worked month by month, had seven blows and called a company out of cash when a month ended with none. The page showed its result until the page's own engine was run. Both put the companies in nearly the same order. This is what was written then.</p></section>
${part(root, 'failures', 'evidence/failures/resultados.md', '<p><a href="evidence/first-program-notes.html">Working notes, written while it was done</a> · <a href="evidence/closed-cases.json">Eight closed cases, day by day</a></p>')}
</main><footer>A simulation, not a forecast and not financial advice.<!--if CODE_URL--> <a href="%CODE_URL%">The code</a><!--end--></footer></body></html>`
}
