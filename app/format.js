// Money, dates and small words. Every figure on the page passes through here, so that it always looks the same.

export const DAYS = 365
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const STARTS = LENGTHS.reduce((all, n) => [...all, all.at(-1) + n], [0])

let currency = '', symbol = '', startDay = 0, british = false, year = 0, dollars = false

/** The company decides the currency and the day of the year on which day 0 falls. With no currency, no sign: never one that nobody gave. */
/** `real`: it is somebody's company, so its twelve months have a year. The one of an example has none. */
export function setUnits(company, context = {}, real = false) {
  british = ['GB', 'IE'].includes(context.country) || (!context.country && company.currency === 'GBP')
  currency = /^[A-Z]{3}$/.test(company.currency ?? '') ? company.currency : ''
  startDay = company.start_day ?? 0
  own = [...(company.customers ?? []).filter(c => !c.crowd), ...(company.suppliers ?? []), ...(context.channels ?? [])].map(k => k.name ?? '').filter(n => /^\p{Lu}/u.test(n) && !/^(The|An?|Our|Your|My|Its|Other|All|Several|Many|Some|Small|Large|Main|Largest|Suppliers?|Customers?|Website|Web|Online|Shop)\b/i.test(n))
  year = 0; dollars = false
  if (real) { const now = new Date(), today = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 1)) / 864e5), gap = startDay - today; year = now.getFullYear() + (gap > 183 ? -1 : gap < -183 ? 1 : 0) }
  if (!currency) { symbol = ''; return }
  try {
    symbol = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'symbol' })
      .formatToParts(1).find(p => p.type === 'currency').value
  } catch { symbol = currency }
  dollars = /^[A-Z]+\$$/.test(symbol)
  if (!/^(?:[A-Z]{0,2}\$|[€£¥])$/.test(symbol)) symbol = currency + ' '      // signs that the type does not have: the code reads better than a borrowed letter. «MX$» is not «$»
}

/** «Mexican pesos», or the code when the browser does not know its name. */
export function currencyName() {
  if (!currency) return 'a currency that is not known yet'
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'name' }).formatToParts(2).find(p => p.type === 'currency').value } catch { return currency }
}
export const count = n => Math.round(n).toLocaleString('en-US')
export const money = v => (v < 0 ? '−' : '') + symbol + count(Math.abs(v))

/** A figure that we worked out: four digits that matter. */
export const rounded = v => { const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, Math.abs(v)))) - 3); return money(Math.round(v / step) * step) }
/** A figure for a sentence: three digits that matter, the same rule as the sentences of the core, so that one sum is never told in two ways. */
export function about(v) {
  const size = Math.abs(v)
  if (size < 1000) return money(v)
  const step = 10 ** (Math.floor(Math.log10(size)) - 2)
  return money(Math.round(v / step) * step)
}

/** For a large reading: millions in two figures that matter. */
export function large(v) {
  if (Math.abs(v) < 1e6) return money(v)
  const n = v / (Math.abs(v) >= 1e9 ? 1e9 : 1e6)
  return symbol + +n.toFixed(n < 10 ? 2 : 1) + (Math.abs(v) >= 1e9 ? 'B' : 'M')
}

/** For the scale of the chart. A long code of currency goes in its title, not in every figure. */
export function short(v) {
  const size = Math.abs(v)
  const [n, unit] = size >= 1e9 ? [v / 1e9, 'B'] : size >= 1e6 ? [v / 1e6, 'M'] : size >= 1e3 ? [v / 1e3, 'k'] : [v, '']
  return (symbol.length > 2 ? '' : symbol) + (Number.isInteger(n) ? n : n.toFixed(1)) + unit
}
export const unitNote = () => (symbol.length > 2 && currency ? `, in ${currency}` : '')

export const percent = v => {
  const p = v * 100
  return (p > 0 && p < 10 && Math.abs(p - Math.round(p)) > 0.05 ? p.toFixed(1) : Math.round(p)) + '%'
}
/** How a year of blows ends: 'runs-out' (ten days in a row), 'misses-payments', 'delays' (all is paid and the credit is used up on the last day) or 'gets-through'. Only the last one is good news. */
export const outcomeOf = set => set.outcome ?? (set.ran_out !== null && set.ran_out !== undefined ? 'runs-out' : set.hole?.deepest > 0 ? 'misses-payments' : 'gets-through')
/** How long a hole lasts: «25 days», and «25 days in all» when they are not in a row. */
export const lasts = hole => `${days(hole.days)}${hole.times > 1 ? ' in all' : ''}`
/** «42 days of all its bills». A company without bills has no such number, and it is said in words. */
export const cashPays = (n, bills) => (typeof n === 'number' && Number.isFinite(n) ? `${days(n)} of ${bills}` : 'It has no bills to pay')
export const days = n => `${count(n)} ${Math.round(n) === 1 ? 'day' : 'days'}`

// ---- the calendar ------------------------------------------------------------------------------------

/** Month (0..11) and day of the month of a day of the simulation. */
export function dateOf(day) {
  const d = (((startDay + Math.round(day)) % DAYS) + DAYS) % DAYS
  let m = 11
  while (STARTS[m] > d) m--
  return { month: m, day: d - STARTS[m] + 1 }
}
export const monthOfDay = day => dateOf(day).month
/** The year of a date, only when it is needed: the twelve months end in the same month in which they began, and «23 December» and «17 December» would go backwards. */
const yearOf = (day, month) => { const start = dateOf(0); return !year || month !== start.month || start.day === 1 ? '' : ` ${year + (day < start.day ? 1 : 0)}` }
export const date = at => { const { day, month } = dateOf(at); return `${day} ${MONTHS[month]}${yearOf(day, month)}` }
export const shortDate = at => { const { day, month } = dateOf(at); return `${day} ${MONTHS[month].slice(0, 3)}${yearOf(day, month)}` }
const DATE = new RegExp(`\\b(\\d{1,2}) (${MONTHS.join('|')})\\b(?! \\d{4})`, 'g')
const dated = text => (year ? text.replace(DATE, (all, day, month) => all + yearOf(+day, MONTHS.indexOf(month))) : text)

/** The twelve months as the chart draws them: from the day it starts, the first one may be split in two. */
export function monthBands() {
  const bands = []
  for (let day = 0; day < DAYS;) {
    const { month, day: of } = dateOf(day)
    const end = Math.min(DAYS, day + LENGTHS[month] - of + 1)
    bands.push({ month, from: day, to: end })
    day = end
  }
  return bands
}

// ---- words ---------------------------------------------------------------------------------------------

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
export const word = n => WORDS[n] ?? count(n)
let own = []
/** «Sorriso leaves» keeps its capital letter in the middle of a sentence: it is a name. «Supermarket leaves» does not. */
export const lower = s => (/^[A-Z][a-z ]/.test(s) && !own.some(n => s.startsWith(n)) ? s[0].toLowerCase() + s.slice(1) : s)
/** «The hotel» in the middle of a sentence. */
export const inside = s => s.replace(/^(The|A|An|Its|Your|Other|Small|Many|Several|Three|Forty|Main|Largest) /, w => w.toLowerCase())
export const upper = s => (s ? s[0].toUpperCase() + s.slice(1) : s)
export const list = items => (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items.at(-1))
export const plural = (n, one, many = one + 's') => `${count(n)} ${n === 1 ? one : many}`

/** Small builder of nodes. Text always goes in as text: nothing a person or a model wrote is read as HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class') node.className = value
    else if (key === 'style') for (const [name, v] of Object.entries(value)) name.startsWith('--') ? node.style.setProperty(name, v) : (node.style[name] = v)
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else if (key in node && typeof value !== 'string') node[key] = value
    else node.setAttribute(key, value === true ? '' : value)
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false))
  return node
}
/** Sentences of the core: the same percent sign as the rest of the page. */
/** An owner in the United Kingdom or Ireland has an overdraft, not a credit line. */
export const credit = () => (british ? 'overdraft' : 'credit line')
/** What comes back can be the credit line and not money of its own: it can pay, and that is what is said. */
const again = s => s.replace(/There is money again/g, 'It can pay again').replace(/\b([Ii])t has money again from/g, '$1t can pay again from').replace(/had money again/g, 'could pay again').replace(/it ends the year with ((?:[A-Z]{3} )?\S*\d)(?=[.\s]|$)/g, 'it ends the year with $1 that it can still use')
export const tidy = text => { const s = dated(again(String(text ?? '')).replace(/(\d) %/g, '$1%').replace(/(^|[\s(])-(?=(?:[A-Z]{0,2}[$€£¥]|[A-Z]{3} )\d)/g, '$1−')).replace(dollars ? /(?<![A-Z])\$(?=\d)/g : /(?!)/g, symbol); return british ? s.replace(/\b([Cc])redit line(s?)\b/g, (_, c, many) => (c === 'C' ? 'Overdraft' : 'overdraft') + many).replace(/\ba overdraft/g, 'an overdraft').replace(/\bA overdraft/g, 'An overdraft') : s }
/** `Together, **on 31 March** it cannot pay` -> text with <strong>. */
export function rich(text) {
  return text.split('**').map((piece, i) => (i % 2 ? el('strong', {}, piece) : piece)).filter(p => p !== '')
}
export const $ = id => document.getElementById(id)
export const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const narrow = () => innerWidth <= 900
