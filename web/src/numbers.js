// What people and programs write for a number. It is read whole or not at all: «12 apples» is not 12.

const ZEROS = [0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0x1040, 0x17e0, 0x1810, 0xff10]
/** Digits of any script to ours; every space, minus and separator to one of each. */
function plain(text) {
  const digits = String(text).replace(/\p{Nd}/gu, d => { const code = d.codePointAt(0), zero = ZEROS.find(z => code >= z && code < z + 10); return zero === undefined ? d : String(code - zero) })
  return digits.replace(/[\s\u00a0\u2007\u2009\u202f]+/g, ' ').replace(/[\u2212\u2012\u2013\u2014\ufe63\uff0d]/g, '-').replace(/[\u066c\u2019\u02bc`´]/g, "'").replace(/\u066b/g, '.').replace(/[\u200e\u200f\u061c]/g, '').trim()
}
const MONEY = String.raw`(?:\p{Sc}|[A-Z]{1,3}\p{Sc}|[A-Z]{3}|Rs\.?|kr\.?|zł|Kč|Ft|lei|CHF)`
const TIMES = { k: 1e3, thousand: 1e3, mil: 1e3, m: 1e6, mn: 1e6, mio: 1e6, million: 1e6, millions: 1e6, millones: 1e6, 'millón': 1e6, bn: 1e9, billion: 1e9, lakh: 1e5, crore: 1e7 }
const anyCase = w => [...w].map(c => (c.toLowerCase() === c.toUpperCase() ? c : `[${c.toLowerCase()}${c.toUpperCase()}]`)).join('')
const SHAPE = new RegExp(String.raw`^(?:${MONEY} ?)?(-?) ?(?:${MONEY} ?)?(\d[\d.,' ]*(?:[eE][+-]?\d{1,3})?) ?(${Object.keys(TIMES).sort((a, b) => b.length - a.length).map(anyCase).join('|')})? ?(?:${MONEY})? ?%?$`, 'u')

/** «12,500», «12.500», «12 500», «12.5k», «(4,000)», «800-», «1.2E+06», «١٢٣٤». NaN for anything that is not one number. */
export function readNumber(text) {
  let s = plain(text), sign = 1
  const bracket = /^\((.+)\)$/.exec(s)
  if (bracket) { s = bracket[1].trim(); sign = -1 }
  else if (/\d ?-$/.test(s)) { s = s.slice(0, -1).trim(); sign = -1 }
  const m = SHAPE.exec(s)
  if (!m) return NaN
  if (m[1]) { if (sign < 0) return NaN; sign = -1 }
  const v = digitsOf(m[2].trim(), Boolean(m[3])) * (TIMES[m[3]?.toLowerCase()] ?? 1) * sign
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
export const isPercent = text => /%\s*\)?$/.test(plain(text))
