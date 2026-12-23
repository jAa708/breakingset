// The evidence page, made from the files of evidence/ and data/ when the site is built. Here the words are those of the trade.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const safe = (s: unknown) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const inline = (s: string) => safe(s).replaceAll(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replaceAll(/`(.+?)`/g, '<code>$1</code>').replaceAll(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')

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
      out.push(`<div class="wide-table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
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
const chance = (p: number) => `${(p * 100).toFixed(p < .1 ? 1 : 0)} of 100 years`

function blows(root: string): string {
  const file = join(root, 'data/blows.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).blows as any[]
  return `<section id="blows"><h2>The ${all.length} blows</h2><p>How often each one happens and how hard it hits, with its source. The page uses the typical chance unless the sector, the size or the kind of economy points to another one. Every figure can be changed on the page.</p>` + all.map(b => `<details><summary><strong>${safe(b.name)}</strong> <span>${chance(b.per_year.typical)} · ${KIND[b.confidence.per_year]}</span></summary>
<p>Chance of one year: low ${chance(b.per_year.low)}, typical ${chance(b.per_year.typical)}, high ${chance(b.per_year.high)}. ${safe(b.per_year.basis ?? '')}</p>
<p>Size: ${KIND[b.confidence.size]}. Duration: ${KIND[b.confidence.duration]}, usually ${b.duration.median} days, ${b.duration.bad} in the bad case.</p>
${b.assumptions?.length ? `<p>Assumptions: ${b.assumptions.map(safe).join(' ')}</p>` : ''}
<ul>${b.sources.map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}, ${safe(s.year)}</a> (${safe(s.geography)}). ${safe(s.says)}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}
function protections(root: string): string {
  const file = join(root, 'data/protections.json')
  if (!existsSync(file)) return ''
  const all = JSON.parse(readFileSync(file, 'utf8')).protections as any[]
  return `<section id="protections"><h2>The ${all.length} protections</h2><p>How each one works in the calculation and how its price is made.</p>` + all.map(p => `<details><summary><strong>${safe(p.name)}</strong> <span>confidence: ${safe(p.confidence)}</span></summary>
<p>${safe(p.plain)}</p><p>${safe(p.how)}</p>${p.proxy ? `<p>${safe(p.proxy)}</p>` : ''}${p.assumptions?.length ? `<p>Assumptions: ${p.assumptions.map(safe).join(' ')}</p>` : ''}
<ul>${(p.sources ?? []).map((s: any) => `<li><a href="${safe(s.url)}">${safe(s.publisher)}${s.year ? ', ' + safe(s.year) : ''}</a>${s.geography ? ` (${safe(s.geography)})` : ''}. ${safe(s.says ?? s.title ?? '')}</li>`).join('')}</ul></details>`).join('\n') + '</section>'
}

export function evidencePage(root: string): string {
  const failures = join(root, 'evidence/failures/resultados.md')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>%NAME%: evidence and sources</title><link rel="icon" href="icon.svg"><link rel="stylesheet" href="styles/evidence.css"></head>
<body><header><a href="index.html"><b>%NAME%</b> %LINE%</a></header>
<main><h1>Evidence and sources</h1>
<p class="lead">What was checked, how, and what came out, good and bad. A stress test of this kind is not a new idea: bank regulators ask for the «reverse stress test», and safety engineers search for the «minimal cut set». Here the same question is asked for an ordinary company.</p>
<nav><a href="#failures">Against real bankruptcies</a> <a href="#blows">The blows</a> <a href="#protections">The protections</a> <a href="#engine">The engine</a></nav>
<section id="failures">${existsSync(failures) ? markdown(readFileSync(failures, 'utf8')) : ''}</section>
${blows(root)}
${protections(root)}
<section id="engine"><h2>The engine</h2><p>Two programs, one in TypeScript (this page) and one in Python, were written from the same specification by authors who did not see each other's code. On 1,500 of 1,500 random companies they give the same daily cash; the largest difference is 2e-14. «Runs out of cash» means that the company cannot pay its bills for ten days in a row.</p>
<p>Each simulated year takes its sales from a stretch that a real business lived: 29,139 bars and restaurants. Checked on businesses and years never seen, 5.1 % of the simulated years go down more than 30 %, against 6.2 % in reality; supposing that next year repeats this one says 0 %. It is not a forecast.</p></section>
</main><footer>A simulation, not a forecast and not financial advice.</footer></body></html>`
}
