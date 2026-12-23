// The large readings. Each figure has its place: words may change around it, the figure does not jump.
import { $, el } from './format.js'

/** `reading`: { before: [..], n, after: [..], tone } · n null = still working, with `done` 0..1. */
export function dial({ before = [], n, after = [], note = '', tone = '', done = 0, digits = 0, second = false }) {
  const lines = words => words.flatMap((w, i) => (i ? [' ', el('br'), w] : [w]))
  const text = n === null ? null : String(n)
  return el('div', { class: `dial ${n === null ? 'wait' : tone}${second ? ' second' : ''}` },
    before.length ? el('span', { class: 'before' }, lines(before)) : null,
    text === null ? el('i', { class: 'n none', style: { '--done': done * 100 + '%' } }, el('i')) : el('b', { class: 'n' + (/^\d+$/.test(text) ? '' : ' words'), style: { '--digits': String(digits) } }, text),
    after.length ? el('span', { class: 'after' }, lines(after), note ? el('small', {}, note) : null) : null)
}

let shown = ''
export function show(...readings) {
  const key = JSON.stringify(readings)
  if (key === shown) return
  shown = key
  $('ask').hidden = true
  $('dials').hidden = false
  $('dials').replaceChildren(...readings.filter(Boolean).map(dial))
}
export function hide(company) { shown = ''; $('ask').hidden = false; $('dials').hidden = true; $('who').textContent = company ?? '' }

/** Of 100: never 100 when one ended, never 0 when one got through. The same rule as the core. */
export const ofHundred = (got, of) => (got >= of ? 100 : got <= 0 ? 0 : Math.max(1, Math.min(99, Math.round(100 * got / of))))

/** `range`: the same count with rarer and with more frequent blows. */
export const yearsDial = (n, tone = '', before = ['Gets', 'through'], range = null) => ({ before, n, after: ['of 100', 'simulated years'], note: range && range.of_100[0] < range.of_100[1] ? `between ${range.of_100[0]} and ${range.of_100[1]}` : '', tone, digits: 2, second: true })

const LEAVE = n => [n === 1 ? 'blow to leave' : 'blows to leave', 'it without cash']
/** «With normal sales it takes two blows»: the largest reading, because it is the idea to remember. */
export function blowsDial(needed, { tone = 'bad', now = false, done = 0, note = '' } = {}) {
  const first = now ? 'With the plan' : 'With normal sales'
  if (needed === null) return { before: [first, 'it takes'], n: null, after: LEAVE(2), done }
  const over = needed === 4, n = over ? 3 : needed
  if (over && !now) tone = ''                                         // nothing that was tried leaves it without cash
  return { before: [first, over ? 'it takes more than' : 'it takes'], n, after: LEAVE(n), tone, note }
}
/** Step 3: the set on the screen. `now` = the same set on the same days, with the plan of step 4. */
export function setDial(now, set) {
  if (now !== set && now.ran_out === null) return { before: ['That same year,', 'with the plan, it'], n: 'gets through', tone: 'good' }
  const n = set.blows.length
  return { before: [now !== set ? 'Even with the plan,' : 'In a year of', now !== set ? 'these' : 'normal sales'], n, after: LEAVE(n).map((w, i) => (i ? w : n === 1 ? 'blow leaves' : 'blows leave')), tone: 'bad' }
}
