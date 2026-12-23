// The large readings. Each figure has its place: words may change around it, the figure does not jump.
import { $, el } from './format.js'

/** `reading`: { before: [..], n, after: [..], tone } · n null = still working, with `done` 0..1. */
export function dial({ before = [], n, after = [], tone = '', done = 0, digits = 0 }) {
  const lines = words => words.flatMap((w, i) => (i ? [' ', el('br'), w] : [w]))
  const text = n === null ? null : String(n)
  return el('div', { class: `dial ${n === null ? 'wait' : tone}` },
    before.length ? el('span', { class: 'before' }, lines(before)) : null,
    text === null ? el('i', { class: 'n none', style: { '--done': done * 100 + '%' } }, el('i')) : el('b', { class: 'n' + (/^\d+$/.test(text) ? '' : ' words'), style: { '--digits': String(digits) } }, text),
    after.length ? el('span', {}, lines(after)) : null)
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
export function hide() { shown = ''; $('ask').hidden = false; $('dials').hidden = true }

const YEARS = ['of 100', 'years']
export const yearsDial = (n, tone = '', before = ['Gets', 'through']) => ({ before, n, after: YEARS, tone, digits: 2 })
/** «It takes two blows to bring it down»: as large as the years, because it is the idea to remember. */
export function blowsDial(needed, { tone = 'bad', now = false, asIs = false, done = 0 } = {}) {
  if (needed === null) return { before: ['It', 'takes'], n: null, after: ['blows to', 'bring it down'], done }
  const over = needed === 4 || (now && needed === 3)
  if (needed === 4) tone = ''                                 // good news: nothing that was tried brings it down
  const n = over ? (needed === 4 ? 3 : 2) : needed
  return { before: over ? [asIs ? 'As it is,' : now ? 'Now it takes' : 'It takes', 'more than'] : now ? ['Now it', 'takes'] : ['It', 'takes'], n, after: [n === 1 ? 'blow to' : 'blows to', 'bring it down'], tone }
}
