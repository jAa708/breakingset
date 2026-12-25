// The real companies that ran into insolvency: evidence/real-cases/cases.json, drawn. Every company is a line that ends where it fell; under it, what its papers say, and
// beside each thing that hit it, whether this page can play it. Nothing is counted by hand, and the build stops if a date, a link or an answer is missing, or if one that
// has no name could be found.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

type Fit = 'ours' | 'roughly' | 'not'
/** `filed`: the last line of one that reorganised and goes on. `label`: what happened, in a few words. `reason`: the company, its administrator or the court gives it as a reason. `signed`: when the accounts of that date were filed. */
interface Entry { date: string | null; date_known?: boolean; date_note?: string | null; kind: 'said' | 'came' | 'closed' | 'filed'; text: string; label?: string | null; quote?: string | null; on_image?: boolean; by?: string | null; url?: string | null; source?: string | null; page?: string | null; signed?: string | null; blow?: string | null; fit?: Fit | null; why?: string | null; reason?: boolean }
interface Case {
  id: string; name: string | null; named: boolean; what: string; where: string; people: number | null; size?: string | null; sales?: string | null; closed: string | null; reasons: number; line: Entry[]
  told_note?: string | null; lender?: boolean; court_read?: boolean; state?: string | null; already_told?: string | null; after?: string | null; silent?: string | null; press?: { title: string; publisher: string; date: string; url: string; how?: string }[] | null; today?: { looked_up: string; status: string; source?: string | null; url?: string | null } | null
}
export interface Real {
  no_names: string; rule: string; cases: Case[]; limits: string[]; left_out?: { n: number; limit: string }[]; counts: { companies: number; closed: number; reorganised: number; several: number; one: number; none: number; events: number; fit: Record<Fit, number>; lender: number; quotes: number; court_papers_not_read: number }
  beside?: { text: string; limits?: string; more_limits?: string[]; url: string; source: string }[]
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const safe = (s: unknown) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
/** «25 September 2023», «June 2023» or «2023», as exact as the paper is. */
const told = (d: string) => { const [y, m, day] = d.split('-'); return [day && String(+day), m && MONTHS[+m - 1], y].filter(Boolean).join(' ') }
/** Months since the year 0, for its place on the line. A year alone, or a month alone, goes in its middle. */
const monthOf = (d: string) => { const [y, m, day] = d.split('-').map(Number); return y * 12 + (m ? m - 1 : 6) + (day ? (day - 1) / 31 : m ? .5 : 0) }
const word = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? String(n), upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** «2010s»: one without a name whose year would lead to it. */
const DECADE = /^\d{3}0s$/
const last = (e: Entry) => e.kind === 'closed' || e.kind === 'filed', came = (c: Case) => c.line.filter(e => e.kind === 'came')
/** Its name, or what it is: «A machine shop». */
const titleOf = (c: Case) => upper(c.name ?? c.what)
/** What is not in our list has its name in its reason: «A lender that calls in its loan is not in our list.» */
const nameless = /^(.+?) (?:is|are) not in our list/
const namesOf = (root: string) => new Map((JSON.parse(readFileSync(join(root, 'data/blows.json'), 'utf8')).blows as { id: string; name: string }[]).map(b => [b.id, b.name]))
const fits = (all: Entry[]) => ({ ours: all.filter(e => e.fit === 'ours').length, roughly: all.filter(e => e.fit === 'roughly').length, not: all.filter(e => e.fit === 'not').length })

/** Reads the file and refuses what cannot be shown whole. */
export function readReal(root: string, path = 'evidence/real-cases/cases.json'): Real {
  const real = JSON.parse(readFileSync(join(root, path), 'utf8')) as Real, blows = namesOf(root), wrong = (c: Case, what: string) => { throw new Error(`${path}: ${c.id ?? '?'}: ${what}`) }
  if (!real.rule || !real.no_names || !real.cases?.length || !real.limits?.length) throw new Error(`${path}: it needs the rule by which the companies were chosen, why some have no name, the companies and the limits`)
  for (const c of real.cases) {
    for (const k of ['id', 'what', 'where'] as const) if (!c[k]) wrong(c, `«${k}» is missing`)
    if (c.line.filter(last).length !== 1 || !last(c.line.at(-1)!)) wrong(c, 'its line has to have one end, and only one, and there it stops')
    if (typeof c.reasons !== 'number') wrong(c, 'how many reasons its papers give')
    // one whose business may go on, under whoever it is, is not named, and nothing here leads to its name: no paper, no quote that can be searched, no day
    if (c.named) { if (!c.name || !c.closed || c.line.some(e => e.kind === 'filed')) wrong(c, 'only one that has ended for good is named') }
    else if (c.name || c.press?.length || c.today?.url || c.today?.source || c.line.some(e => e.url || e.source || e.quote || e.page || e.signed || (e.date && !/^\d{4}$/.test(e.date) && !DECADE.test(e.date)))) wrong(c, 'it has no name, and something here leads to it')
    for (const e of c.line) {
      if (e.date ? !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(e.date) && !DECADE.test(e.date) : c.named || c.closed) wrong(c, `the date «${e.date}»`)
      if (!e.text || (c.named && (!/^https?:\/\//.test(e.url ?? '') || !e.source))) wrong(c, `${e.date}: a text, a link and the name of the paper`)
      if (e.kind === 'came' && !['ours', 'roughly', 'not'].includes(e.fit ?? '')) wrong(c, `${e.date}: whether it is one of ours`)
      if (e.kind === 'came' && (!e.label || e.label.split(' ').length > 8)) wrong(c, `${e.date}: what happened, in a few words`)
      if (e.kind === 'came' && typeof e.reason !== 'boolean') wrong(c, `${e.date}: whether somebody gives it as a reason`)
      if (e.kind === 'came' && (e.fit === 'not' ? !nameless.test(e.why ?? '') : !blows.has(e.blow ?? ''))) wrong(c, `${e.date}: which blow it is`)
      if ((e.quote ?? '').split(/\s+/).length > 15) wrong(c, `${e.date}: the quote has more than 15 words`)
    }
  }
  // two programs count, and they have to agree
  const { counts: k, cases } = real, all = cases.flatMap(came), n = (f: (c: Case) => unknown) => cases.filter(f).length, mine = [cases.length, n(c => c.closed), n(c => !c.closed), n(c => c.reasons > 1), n(c => c.reasons === 1), n(c => !c.reasons), n(c => c.lender), n(c => c.court_read === false), all.length, ...Object.values(fits(all)), cases.flatMap(c => c.line.filter(e => e.quote)).length]
  const its = [k.companies, k.closed, k.reorganised, k.several, k.one, k.none, k.lender, k.court_papers_not_read, k.events, k.fit.ours, k.fit.roughly, k.fit.not, k.quotes]
  if (mine.join() !== its.join()) throw new Error(`${path}: its counts are ${its.join()} and here they are ${mine.join()}`)
  // the small ones first: they are the ones that this page is for
  cases.sort((a, b) => (a.people ?? 1e9) - (b.people ?? 1e9))
  return real
}

const KNP = 'evidence/real-cases/knp/RESULTS.md', RESULTS = 'evidence/real-cases/RESULTS.md'
const SPAN = 36, APART = 3.3                          // months before the end that the line shows (what is older is at its beginning), and the least part of the line between two marks
/** Where each mark goes. Two of the same date stand side by side: the first one steps back. One without years shows only the order, with equal
 *  spaces; and one without anything has no place, and none is made up. */
function places(c: Case) {
  if (c.line.some(e => !e.date)) return []
  const loose = c.line.some(e => DECADE.test(e.date!)), end = loose ? 0 : monthOf(c.line.at(-1)!.date!), out = c.line.map((e, i) => ({ at: loose ? 100 - 12 * (c.line.length - 1 - i) : Math.min(100, Math.max(0, 100 - (end - monthOf(e.date!)) / SPAN * 100)), kind: last(e) ? 'closed' : e.kind as string, fit: (e.kind === 'came' ? e.fit! : '') as string }))
  for (let i = out.length - 2; i >= 0; i--) out[i].at = Math.max(0, Math.min(out[i].at, out[i + 1].at - APART))
  return out.map(p => ({ ...p, at: +p.at.toFixed(1) }))
}

/** What the page says of all of them, and what step 5 draws: counted here. */
export function countReal(real: Real) {
  const { cases, counts: k } = real, all = cases.flatMap(came), n = { cases: cases.length, came: all.length, ...fits(all), named: cases.filter(c => c.named).length }
  return {
    ...n, title: `${upper(word(n.cases))} real companies that ran into insolvency: ${word(k.closed)} closed, ${word(k.reorganised)} reorganised`,
    // never a part of a hundred, and never the first count without the other two
    says: `${upper(word(k.several))} of them name more than one later event as the reason, ${word(k.one)} ${k.one === 1 ? 'names' : 'name'} one, and in ${word(k.none)} we found none in the papers that we read${k.court_papers_not_read ? `; for ${word(k.court_papers_not_read)} of these the court’s papers were not read` : ''}.`,
    lacks: `A lender called in its money or took over in ${word(k.lender)} of the ${word(n.cases)}: our list has that only roughly, for a credit line.`,
    read: `An AI read the papers. A program found each of the ${k.quotes} sentences quoted here in its paper, letter by letter.`,
    rows: cases.map(c => ({ id: c.id, line: !places(c).length ? 'none' : c.line.some(e => DECADE.test(e.date!)) ? 'loose' : '', name: titleOf(c), brief: titleOf(c).replace(/, Inc\.$/, ''), what: c.named ? c.what.replace(/^maker of /, '') : c.where, size: upper((c.size ?? '').split(/,| \(| when /)[0]), places: places(c), hit: came(c).map(e => ({ text: e.label!.replace(/\.$/, ''), fit: e.fit!, reason: e.reason! })) }))
  }
}
export const smallReal = (root: string, path?: string) => countReal(readReal(root, path))

export function realPage(root: string, path?: string): string {
  const real = readReal(root, path), names = namesOf(root), n = countReal(real), link = (url: string, text: string) => `<a href="${safe(url)}" target="_blank" rel="noopener">${safe(text)}</a>`
  const wrote = real.limits.find(l => l.startsWith('What the directors')), limits = real.limits.filter(l => l !== wrote)
  const fit = (e: Entry) => (e.fit === 'not' ? `<b>Not in our list</b> ${safe(nameless.exec(e.why!)![1])}` : `<b>${e.fit === 'ours' ? 'This page plays it' : 'Only roughly'}</b> ${safe(names.get(e.blow!))}${e.fit === 'roughly' ? `. ${safe(e.why)}` : ''}`) + (e.reason ? '' : ' <span>A dated event: the papers that we read do not give it as the reason.</span>')
  const row = (r: (typeof n.rows)[number]) => { const not = r.hit.filter(h => h.fit === 'not').length; return `<li><a href="#${safe(r.id)}"><b>${safe(r.name)}</b><span class="what">${safe([r.size, r.what].filter(Boolean).join(', '))}</span><span class="strip ${r.line}" aria-hidden="true">${r.places.map(p => `<i class="${p.kind} ${p.fit}" style="left:${p.at}%"></i>`).join('')}</span><span class="sum">${r.hit.length === 0 ? 'Nothing later in its papers' : r.hit.length === 1 ? 'One event' : `${upper(word(r.hit.length))} events`}${not ? `, <em>${not === r.hit.length ? (not === 1 ? '' : 'all of them ') : `${word(not)} `}not in our list</em>` : ''}</span></a></li>` }
  const when = (e: Entry) => (!e.date ? '<time></time>' : e.date_known === false ? `<time><small>${safe(e.date_note)}</small></time>` : `<time datetime="${e.date}">${e.signed ? 'Accounts to ' : ''}${told(e.date)}${e.signed ? `<small>filed on ${told(e.signed)}</small>` : ''}${e.date_note ? `<small>${safe(e.date_note)}</small>` : ''}</time>`)
  const entry = (e: Entry) => `<li class="${last(e) ? 'closed' : e.kind}${e.kind === 'came' ? ` ${e.fit}` : ''}">${when(e)}<div><p>${safe(e.text)}</p>${e.quote ? `<blockquote>«${safe(e.quote)}»</blockquote>` : ''}${e.by ? `<p class="from">${safe(upper(e.by))}${e.url ? `. ${link(e.url, e.source!)}${e.page ? `, ${safe(e.page)}` : ''}${e.on_image ? ', read on the image of the page' : ''}` : ''}</p>` : ''}</div>${e.kind === 'came' ? `<p class="fit">${fit(e)}</p>` : `<p class="fit quiet">${e.kind === 'said' ? 'What it said before' : 'The end'}</p>`}</li>`
  const facts = (c: Case) => ([['How it already was', c.state], ['Who says why', c.told_note, c.press], ['Its last report had already told', c.already_told], ['After the end', c.after], ['Where this page has nothing to say', c.silent]] as [string, string | null | undefined, Case['press']?][]).filter(([, t]) => t).map(([k, t, p]) => `<div><dt>${k}</dt><dd>${safe(t)}${(p ?? []).map(x => ` ${link(x.url, `${x.publisher}, ${told(x.date)}`)}`).join('')}</dd></div>`).join('') + (c.today ? `<div><dt>Today</dt><dd>${safe(c.today.status)}${c.today.url ? ` ${link(c.today.url, c.today.source ?? 'Source')}, looked up on ${told(c.today.looked_up)}` : ''}</dd></div>` : '')
  const one = (c: Case) => `<section id="${safe(c.id)}" class="case"><h2>${safe(titleOf(c))}</h2><p class="lead">${safe(c.named ? `${upper(c.what)}, ${c.where}` : c.where)}${c.size ? `, ${safe(c.size)}` : ''}${c.sales ? `, sales of ${safe(c.sales)}` : ''}.</p><ol class="line">${c.line.map(entry).join('')}</ol><dl>${facts(c)}</dl></section>`
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>%NAME%: real companies that ran into insolvency</title><link rel="icon" href="icon.svg"><link rel="stylesheet" href="styles/evidence.css"><link rel="stylesheet" href="styles/real.css"></head>
<body><header><a href="index.html"><b>%NAME%</b> %LINE%</a></header>
<main><h1>${n.title}</h1>
<p class="lead"><b>${n.says}</b> Of the ${n.came} events, this page plays ${n.ours}, ${n.roughly} only roughly, and ${n.not} are not in its list. ${n.lacks}</p>
<p class="small_">${safe(real.no_names)}</p>
<ul class="all">${n.rows.map(row).join('')}<li class="axis" aria-hidden="true"><span></span><span class="what"></span><span class="strip"><b style="left:0">3 years before</b><b style="left:33.3%">2 years</b><b style="left:66.7%">1 year</b><b style="left:100%">the end</b></span><span class="sum"></span></li></ul>
<p class="keys" aria-hidden="true"><span><i class="said"></i>what it said before</span><span><i class="came ours"></i>a later event: this page plays it</span><span><i class="came roughly"></i>only roughly</span><span><i class="came not"></i>not in our list</span><span><i class="closed"></i>the end</span></p>
<p class="small_">${safe(wrote)} Where only the year is given, its mark is in the middle of that year. A dotted line has no dates: only the order.</p>
<ul class="short"><li><b>This is not a test.</b> ${limits.map(safe).join(' ')}</li><li><b>How it was read.</b> ${n.read}${existsSync(join(root, RESULTS)) ? ' <a href="evidence/real-cases.html">The whole study</a>' : ''}</li>${(real.beside ?? []).map(b => `<li><b>A larger count, not ours.</b> ${safe(b.text)} ${safe(b.limits)} ${link(b.url, b.source)}<small>${(b.more_limits ?? []).map(safe).join(' ')}</small></li>`).join('')}${existsSync(join(root, KNP)) ? '<li><b>One more, not played on the page.</b> We played one real haulier from its last published accounts. Whether a bad cyberattack alone leaves it without cash depends on how much of its credit was unused, and nobody published that. <a href="evidence/real-haulier.html">The whole study</a></li>' : ''}</ul>
${real.cases.map(one).join('\n')}
<section id="chosen"><h2>How they were chosen</h2><p>${safe(real.rule)}</p>${real.left_out?.length ? `<p>Looked at and left out: ${real.left_out.map(l => `${word(l.n)}, because ${safe(l.limit)}`).join('; ')}.</p>` : ''}</section>
</main><footer><a href="evidence.html">All the evidence and the sources</a></footer></body></html>`
}

export interface Known { who: string; when: string; sentence: string; url: string; publisher: string }
/** One well-known real case for each kind of blow, by its id: the file is a list, and one that is not whole stops the build. */
export function readKnown(root: string, path = 'evidence/real-cases/known.json'): Record<string, Known> {
  const file = JSON.parse(readFileSync(join(root, path), 'utf8')), list = (Array.isArray(file) ? file : file.cases ?? file.known) as (Known & { id: string })[], blows = namesOf(root)
  for (const k of list) if (!blows.has(k.id) || !k.who || !k.when || !k.sentence || !k.publisher || !/^https?:\/\//.test(k.url ?? '')) throw new Error(`${path}: ${k.id}: who, when, a sentence, a link and who publishes it, of one of our blows`)
  return Object.fromEntries(list.map(({ id, who, when, sentence, url, publisher }) => [id, { who, when: String(when), sentence: sentence.replace(/\.?$/, '.'), url, publisher }]))
}
