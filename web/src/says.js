// Sentences that more than one step writes, so that they never say two things: how often a blow comes, what the longer terms and the longer loan cost, and that it can pay again.
import { longerLoanText } from '../ai/loan.js'
import { count, percent, tidy, upper } from './format.js'

/** How often a blow comes. The library gives how often it comes by itself, and the 10,000 years count more: other blows and bad times for everybody bring it too. And when what varies is the part of
 *  the sales that stops, the years take the usual part: one as strong as the one that is played never comes in them. Both are said here, or the page would give two figures that do not agree. */
export function oftenSays(app, b) {
  if (!b.often) return { short: b.once_in, text: `${upper(b.once_in)}.`, note: '', few: `${upper(b.once_in)}.` }
  const { counts, library } = app.result ?? {}, i = library?.findIndex(x => x.key === b.key) ?? -1, came = i >= 0 && counts ? counts.came[i] : null, more = came !== null && came > 1.15 * counts.n * (1 - Math.exp(-b.per_year)), always = b.often.strong >= b.often.any
  const weaker = Boolean(b.share && b.share.bad > b.share.typical * (1 + 1e-9)), once = tidy(b.once_in), any = tidy(b.often.any_text), from = b.often.from_text ? ` ${tidy(b.often.from_text)}` : ''
  const note = more ? `By itself it comes ${once}. In the ${count(counts.n)} years it came in ${count(came)}, because other blows and bad times for everybody bring it too.` : ''
  const strong = weaker ? ` The random years take the usual case, ${percent(b.share.typical)} of the sales, so none is as strong as the one played here.` : always ? ' It is always this strong.' : ` ${tidy(b.often.strong_text)}`
  return { short: more && always ? `${upper(once)}, by itself` : weaker ? any.replace(/\.$/, '') : tidy(b.often.strong_text), text: `${more && always && !weaker ? 'It is always this strong.' : any + strong}${note ? ` ${note}` : ''}${from}`, note, few: `${any}${weaker ? ' Never as strong as here in the random years.' : always ? ' Always this strong.' : ` ${tidy(b.often.strong_text)}`}${more ? ` With the ones that others bring, ${count(came)} of ${count(counts.n)} years.` : ''}` }
}

/** What a remedy says. How much longer a loan would be depends on its interest, that nobody gave: it is worked out with one, and it says whose. */
export function remedySays(company, repair, m) {
  if (m.id !== 'longer_loan') return { text: tidy(m.text), enough: m.enough }
  return { text: tidy(longerLoanText(company, repair.gap_month, 'en')), enough: m.enough && m.amount !== 0 }
}

/** The days of the longer terms with suppliers: with them, the same help has a price or has none. */
export const termDays = item => (item.protection === 'supplier_terms' ? /(\d+) days later/.exec(item.what ?? '')?.[1] ?? null : null)
/** The help of a cause in few words. What is missing there is of the worst of all the dates that were tried, and not of the date on the screen. */
export function helpSays(help) {
  const k = termDays(help), text = tidy(help.text).replace(/^What there is for this: /, '').replace(/, short of up to (\S+) on some days and never ten in a row/, '. On the worst of those dates it is still short on some days, up to $1, and never ten in a row')
  return !k ? text : text.replace(/^longer payment terms with suppliers/i, `$&, ${k} days more`).replace(/ (?:It has no price of its own|\S+ in the first year)\.$/, help.price > 0 ? ` About ${/(\S+) in the first year\.$/.exec(text)?.[1]} in the first year, for the days beyond the usual term.` : ' It costs nothing: still inside the usual term.')
}
