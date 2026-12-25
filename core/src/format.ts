// Words and figures for the screen. Plain English, no currency symbols: the page adds the currency.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const LENGTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

export const monthName = (m: number): string => MONTHS[m]
/** Day 0 is company.start_day of the year. */
export function dateOf(startDay: number, day: number): string {
  let d = (startDay + day) % 365, m = 0
  while (d >= LENGTH[m]) { d -= LENGTH[m]; m++ }
  return `${d + 1} ${MONTHS[m]}`
}

/** Three significant figures from one thousand on, with separators and the sign of the currency: «€77,800», «MXN 807,000». The same rule as the page:
 *  signs that are not known everywhere give way to the code. */
export function moneyIn(currency: string): (x: number) => string {
  let sign = ''
  if (currency) {
    try { sign = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value ?? currency } catch { sign = currency }
    if (!/^[$€£¥]$/.test(sign)) sign = currency + ' '
  }
  return (x) => {
    const a = Math.abs(x), k = a < 1000 ? 1 : 10 ** (Math.floor(Math.log10(a)) - 2)
    return (x < 0 && Math.round(a / k) > 0 ? '-' : '') + sign + (Math.round(a / k) * k).toLocaleString('en-US', { maximumFractionDigits: 0 })
  }
}
/** To the unit: for figures that somebody adds up. */
export function exactIn(currency: string): (x: number) => string {
  const sign = moneyIn(currency)(1).replace(/1$/, '')
  return (x) => (Math.round(x) < 0 ? '-' : '') + sign + Math.abs(Math.round(x)).toLocaleString('en-US')
}
export const percent = (x: number): string => `${x > 0 && x < 0.0995 ? Number((x * 100).toFixed(x < 0.02 ? 1 : 0)) : Math.round(x * 100)}%`
export const count = (n: number, one: string, many = one + 's'): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
export const word = (n: number): string => SMALL[n] ?? String(n)
export const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
export const bare = (name: string): string => upper(name.replace(/^(the|a|an) /i, ''))
export const inside = (name: string): string => name.replace(/^(The|A|An) |^(Other|Your|All) (?=[a-z])/, (x) => x.toLowerCase())
/** «The mill gets», «Other suppliers get»: names of a group take the plural («Subcontracted crews get»). «Fábrica de azulejos» is one. */
export const many = (name: string): boolean => /^(other|your|all|many|several) .*[^s]s$/i.test(name) || (/^(?!The |A |An )\S+ (.* )?[a-z]+[^csui]s$/.test(name) && !/ (de|del|du|di|da|des) /i.test(name))
/** «The guests», «The readers»: one word in the plural after the article. «The gas», «The glass» are not. And whatever ends in customers, guests, shops… */
const group = (name: string) => /^The [a-z]+[^suia]s$|\b(customers|clients|guests|readers|buyers|shops|firms|companies|people)$/i.test(name.trim())
export const verb = (name: string, one: string): string => !many(name) && !group(name) ? one : one === 'goes' ? 'go' : one.replace(/s$/, '')

export function onceIn(chance: number): string {
  if (!(chance > 0)) return 'never drawn'
  const years = 1 / chance
  if (years < 1.5) return 'almost every year'
  if (years < 9.5) return `about once in ${Math.round(years)} years`
  if (years < 950) { const k = years < 100 ? 5 : years < 300 ? 25 : 100; return `about once in ${Math.max(10, Math.round(years / k) * k)} years` }
  return 'less than once in 1,000 years'
}

/** Three significant figures: the amounts of a plan are the ones that are printed. */
export const round3 = (x: number): number => { if (!(x > 0)) return 0; const k = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(x / k) * k }
/** «a», «a and b», «a, b and c» */
export const list = (xs: string[]): string => xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
/** Prices are estimates: two significant figures, rounded up. */
export function price(x: number): number {
  if (!(x > 0)) return 0
  const k = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1)
  return Math.ceil(x / k - 1e-9) * k
}
