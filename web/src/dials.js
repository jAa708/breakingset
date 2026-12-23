// The large readings. Each figure has its place: words may change around it, the figure does not jump.
import { $, about, days, el, lasts } from './format.js'

/** `reading`: { before: [..], n, after: [..], tone } · n null = still working, with `done` 0..1. */
export function dial({ before = [], n, after = [], note = '', tone = '', done = 0, digits = 0, second = false }) {
  const lines = words => words.flatMap((w, i) => (i ? [' ', el('br'), w] : [w]))
  const text = n === null ? null : String(n)
  return el('div', { class: `dial ${n === null ? 'wait' : tone}${second ? ' second' : ''}` },
    before.length ? el('span', { class: 'before' }, lines(before)) : null,
    text === null ? el('i', { class: 'n none', 'data-hold': digits === 2 ? '00' : '2', style: { '--done': done * 100 + '%', '--digits': String(digits) } }, el('i')) : el('b', { class: 'n' + (/^\d+$/.test(text) ? '' : ' words'), style: { '--digits': String(digits) } }, text),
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
const NORMAL = 'in a year of normal sales'
/** «It takes two blows to leave it without cash»: the largest reading, because it is the idea to remember. Its condition goes under it, always. */
export function blowsDial(needed, { tone = 'bad', now = false, done = 0, note = '' } = {}) {
  const takes = now ? ['With the plan', 'it takes'] : ['It', 'takes']
  if (needed === null) return { before: takes, n: null, after: LEAVE(2), note: NORMAL, done }
  // nothing that was tried leaves it without cash: that is what was found on some dates, and not a promise for all of them
  if (needed === 4) return { before: now ? ['With the plan,', 'none with up to'] : ['None was found', 'with up to'], n: 3, after: ['blows, on the', 'dates tried'], tone: now ? tone : '', note: note || NORMAL }
  return { before: takes, n: needed, after: LEAVE(needed), tone, note: note || NORMAL }
}
/** Step 3: the hole of the set on the screen, how deep and whether it ends. `now` = the same set on the same days, with the plan of
 *  step 4; `bridge` = the money that closes it for those days. Red is for the ones that do not recover. */
export function setDial(now, set, bridge = null) {
  if (now !== set && now.ran_out === null) return { before: ['That same year,', 'with the plan, it'], n: 'gets through', tone: 'good' }
  if (bridge) return { before: ['That same year,', 'with a bridge of'], n: about(bridge.amount), after: ['it does not run', 'out of cash'], tone: 'good hole' }
  const { hole } = now, many = ['', 'One blow', 'Two blows', 'Three blows'][set.blows.length]
  return { before: [now === set ? many : 'Even with the plan,', now !== set ? 'it is short of' : set.blows.length === 1 ? 'leaves it short of' : 'leave it short of'], n: about(hole.deepest), after: hole.recovers === null ? ['and it does not', 'recover this year'] : [`for ${lasts(hole)},`, 'then it recovers'], tone: hole.recovers === null ? 'bad hole' : 'passing hole' }
}
