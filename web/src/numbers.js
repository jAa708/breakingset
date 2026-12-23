// What people and programs write for a number. It is read whole or not at all: «12 apples» is not 12.

const ZEROS = [0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0x1040, 0x17e0, 0x1810, 0xff10]
/** Digits of any script to ours; full-width signs (．，％（）) to the plain ones; every space, minus and separator to one of each. */
export function plain(text) {
  const digits = String(text ?? '').replace(/\p{Nd}/gu, d => { const code = d.codePointAt(0), zero = ZEROS.find(z => code >= z && code < z + 10); return zero === undefined ? d : String(code - zero) })
  return digits.replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[\u200b-\u200f\u061c\u2060\ufeff]/g, '').replace(/[\s\u00a0\u2007\u2009\u202f]+/g, ' ')
    .replace(/[\u2212\u2012\u2013\u2014\ufe63]/g, '-').replace(/[\u066c\u2019\u02bc`´]/g, "'").replace(/[\u066b\ufe52]/g, '.').replace(/[\u060c\ufe50]/g, ',').replace(/\u066a/g, '%').trim()
}

// ---- which currency a figure says it is in ---------------------------------------------------------------------------

const DOLLARS = ['USD', 'CAD', 'AUD', 'NZD', 'SGD', 'HKD', 'TWD', 'MXN', 'COP', 'CLP', 'ARS', 'UYU', 'DOP', 'CUP', 'JMD', 'TTD', 'BBD', 'BSD', 'BZD', 'FJD', 'NAD', 'LRD', 'GYD', 'SRD', 'XCD', 'BMD', 'KYD', 'SBD', 'BND']
/** A sign and the currencies that use it. A sign that is not here says nothing. The longer ones first: «R$» is not «$». */
const SIGNS = [['US$', ['USD']], ['NZ$', ['NZD']], ['HK$', ['HKD']], ['NT$', ['TWD']], ['MX$', ['MXN']], ['AU$', ['AUD']], ['CA$', ['CAD']], ['R$', ['BRL']], ['A$', ['AUD']], ['C$', ['CAD', 'NIO']], ['S$', ['SGD']], ['S/', ['PEN']], ['$', DOLLARS],
  ['€', ['EUR']], ['£', ['GBP', 'EGP', 'LBP', 'SDG', 'SYP', 'GIP', 'FKP', 'SHP']], ['¥', ['JPY', 'CNY']], ['₹', ['INR']], ['₨', ['INR', 'PKR', 'LKR', 'NPR', 'MUR', 'SCR']], ['₦', ['NGN']], ['₱', ['PHP', 'CUP']], ['₩', ['KRW']], ['₫', ['VND']], ['₺', ['TRY']], ['₽', ['RUB']], ['₴', ['UAH']], ['₪', ['ILS']], ['฿', ['THB']], ['₡', ['CRC']], ['₲', ['PYG']], ['₵', ['GHS']],
  ['Rs', ['INR', 'PKR', 'LKR', 'NPR', 'MUR', 'SCR']], ['Rp', ['IDR']], ['KSh', ['KES']], ['kr', ['SEK', 'NOK', 'DKK', 'ISK']], ['zł', ['PLN']], ['Kč', ['CZK']], ['Ft', ['HUF']], ['lei', ['RON', 'MDL']]]
const CODES = new Set(typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'BRL', 'ARS', 'CLP', 'PEN', 'CAD', 'AUD', 'NZD', 'INR', 'IDR', 'PHP', 'NGN', 'KES', 'ZAR', 'EGP', 'TRY', 'PLN', 'CHF', 'SEK', 'NOK', 'DKK', 'JPY', 'CNY', 'KRW', 'VND'])
const quoted = s => s.replace(/[$/.]/g, '\\$&'), wordy = s => /^\p{L}+$/u.test(s)
const SIGN = new RegExp(SIGNS.map(([s]) => (wordy(s) ? `(?<!\\p{L})${s}(?!\\p{L})` : quoted(s))).join('|'), 'gu')

/** The currencies that a text can be speaking of: null when it names none, [] when it names two that cannot be the same. */
export function currenciesIn(text) {
  const s = plain(text), said = [...s.matchAll(/(?<![\p{L}])[A-Z]{3}(?![\p{L}])/gu)].map(m => m[0]).filter(c => CODES.has(c)).map(c => [c])
  for (const [sign] of s.matchAll(SIGN)) said.push(SIGNS.find(([x]) => x === sign)[1])
  return said.length ? said.reduce((a, b) => a.filter(c => b.includes(c))) : null
}
/** Does this text speak of another currency than the one that was chosen? */
export const otherCurrency = (text, currency) => { const said = currenciesIn(text); return Boolean(said && (said.length === 0 || (currency && !said.includes(currency)))) }

// ---- the number ------------------------------------------------------------------------------------------------------

const MONEY = String.raw`(?:[A-Z]{1,3}\p{Sc}|\p{Sc}|[A-Z]{3}|S/\.?|Rs\.?|Rp\.?|KSh|kr\.?|zł|Kč|Ft|lei|R(?= ?\d))`
const TIMES = { k: 1e3, thousand: 1e3, mil: 1e3, m: 1e6, mn: 1e6, mio: 1e6, million: 1e6, millions: 1e6, millones: 1e6, 'millón': 1e6, bn: 1e9, billion: 1e9, lakh: 1e5, crore: 1e7 }
const anyCase = w => [...w].map(c => (c.toLowerCase() === c.toUpperCase() ? c : `[${c.toLowerCase()}${c.toUpperCase()}]`)).join('')
const SHAPE = new RegExp(String.raw`^(${MONEY} ?)?(-?) ?(${MONEY} ?)?(\d[\d.,' ]*(?:[eE][+-]?\d{1,3})?) ?(${Object.keys(TIMES).sort((a, b) => b.length - a.length).map(anyCase).join('|')})? ?(${MONEY})? ?(%)?$`, 'u')

/** «12,500», «12.500», «12 500», «12.5k», «(4,000)», «800-», «1.2E+06», «１２３４．５６», «١٢٣٤». NaN for anything that is not one number. */
export function readNumber(text) {
  let s = plain(text), sign = 1
  const bracket = /^\((.+)\)$/.exec(s) ?? /^(\p{Sc}|[A-Z]{3}) ?\((.+)\)$/u.exec(s)
  if (bracket) { s = (bracket[2] ?? bracket[1]).trim(); sign = -1 }
  else if (/\d ?-$/.test(s)) { s = s.slice(0, -1).trim(); sign = -1 }
  const m = SHAPE.exec(s)
  if (!m) return NaN
  const coins = [m[1], m[3], m[6]].filter(Boolean).map(c => c.trim())
  if (coins.some(c => /^[A-Z]{3}$/.test(c) && !CODES.has(c)) || (m[7] && coins.length) || currenciesIn(text)?.length === 0) return NaN      // «TAX 500», «€5%», «USD 5 EUR»
  if (m[2]) { if (sign < 0) return NaN; sign = -1 }
  const v = digitsOf(m[4].trim(), Boolean(m[5])) * (TIMES[m[5]?.toLowerCase()] ?? 1) * sign
  return Number.isFinite(v) ? v : NaN
}
function digitsOf(s, scaled) {
  if (/e/i.test(s)) return /^\d+(?:[.,]\d+)?e[+-]?\d+$/i.test(s) ? Number(s.replace(',', '.')) : NaN
  if (/^\d+$/.test(s)) return Number(s)
  for (const [group, point] of [[',', '.'], ['.', ','], [' ', ','], [' ', '.'], ["'", '.'], ["'", ',']]) {
    const G = group === '.' ? '\\.' : group, P = point === '.' ? '\\.' : point
    // groups of three, or of two and three as in India
    if (new RegExp(`^\\d{1,3}(?:${G}\\d{3})+(?:${P}\\d+)?$|^\\d{1,2}(?:${G}\\d{2})+${G}\\d{3}(?:${P}\\d+)?$`).test(s)) {
      const single = s.split(group).length === 2 && !s.includes(point)
      // «0.250» and «1.250 k» have a decimal point, not a group
      if (single && (s[0] === '0' || scaled)) break
      return Number(s.replaceAll(group, '').replace(point, '.'))
    }
  }
  return /^\d+[.,]\d+$/.test(s) ? Number(s.replace(',', '.')) : NaN
}
/** «25%», «(25%)», «25％», «25% -». */
export const isPercent = text => /%\s*\)?\s*-?$/.test(plain(text))
