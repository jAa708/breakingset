// The large readings. Each figure has its place: words may change around it, the figure does not jump.
import { $, about, days, el, lasts, outcomeOf, tidy } from './format.js'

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
/** Before there is a result: a question, and in one sentence how it is answered. */
export function ask(kicker, question, how) { shown = ''; $('ask').hidden = false; $('dials').hidden = true; $('askFor').textContent = kicker; $('askQ').textContent = question; $('askHow').textContent = how }

/** Of 100: never 100 when one ended, never 0 when one got through. The same rule as the core. */
export const ofHundred = (got, of) => (got >= of ? 100 : got <= 0 ? 0 : Math.max(1, Math.min(99, Math.round(100 * got / of))))

/** The first reading, and the largest: it is the answer. `note`: the stricter count, always beside it. */
export const yearsDial = (n, tone = '', before = ['Gets', 'through'], note = '') => ({ before, n, after: ['of 100', 'simulated years'], note, tone, digits: 2 })

const STEADY = ['With steady', 'sales, it takes']
/** «With steady sales, no single blow is enough: it takes two». It is another question than the years, and it says so: here the sales do not move, unless the fall is the blow. */
export function blowsDial(needed, { tone = 'bad', now = false, done = 0, note = '', fall = '' } = {}) {
  const small = note || fall || '', second = true
  if (needed === null) return { before: now ? ['With the plan,', 'it takes'] : STEADY, n: null, after: ['blows to leave', 'it without cash'], note: small, done, second }
  // nothing that was tried leaves it without cash: that is what was found on some dates, and not a promise for all of them
  if (needed === 4) return { before: now ? ['With the plan,', 'not even'] : ['With steady sales,', 'not even'], n: 3, after: ['blows left it', 'without cash'], tone: now ? tone : '', note: small || 'On the dates tried', second }
  if (needed === 1) return { before: now ? ['With the plan,', 'still'] : ['With steady', 'sales,'], n: 1, after: ['blow is enough', 'to leave it without cash'], tone, note: small, second }
  return { before: now ? ['With the plan,', 'it takes'] : STEADY, n: needed, after: ['blows to leave', 'it without cash'], tone, note: small, second }
}
/** Step 3: the hole of the set on the screen, how deep and whether it ends. `now` = the same set on the same days, with the plan of
 *  step 4; `bridge` = the money that closes it for those days. Red is for the ones that do not recover. */
export function setDial(now, set, bridge = null) {
  const how = outcomeOf(now)
  // one cause that lasts so many days: the days are the number, and what they do is said beside it
  // one that is for good has no days: then the number is the date
  if (set.cause && !set.cause.says && !bridge) return { before: ['If it happens, cash', 'runs out on'], n: tidy(now.ran_out_date ?? ''), tone: 'bad hole' }
  if (set.cause && !bridge) return { before: [set.cause.late ? 'If it is paid' : 'If it lasts', ''], n: set.cause.says, ...(how === 'runs-out' ? { after: ['cash runs out', `on ${tidy(now.ran_out_date)}`], tone: 'bad hole' } : how === 'gets-through' ? { after: ['it gets', 'through'], tone: 'good hole' } : { after: ['it gets through, but', 'misses a payday'], tone: 'passing hole' }) }
  // a plan that only changes how the year ends has to say how it ends: never a large green word over a payment that is missed, or over a credit that is used up
  if (now !== set && how === 'misses-payments') return { before: ['Even with the plan,', 'it is'], n: about(now.hole.deepest), after: ['short on some days,', 'never ten in a row'], tone: 'passing hole' }
  if (now !== set && how === 'delays') return { before: ['With the plan, it', 'ends the year owing'], n: about(now.ends.owed), after: [`of ${about(now.ends.limit)}:`, 'it only delays it'], tone: 'bad hole' }
  if (now !== set && how === 'gets-through') return { before: ['That same year,', 'with the plan, it'], n: 'gets through', tone: 'good' }
  if (bridge) return { before: ['That same year,', 'with a bridge of'], n: about(bridge.amount), after: ['it does not run', 'out of cash'], tone: 'good hole' }
  const { hole } = now, many = ['', 'One blow', 'Two blows', 'Three blows'][set.blows.length]
  return { before: [now === set ? many : 'Even with the plan,', now !== set ? 'it is' : set.blows.length === 1 ? 'leaves it' : 'leave it'], n: about(hole.deepest), after: hole.recovers === null ? ['short, and it does', 'not recover this year'] : [`short, for ${lasts(hole)}.`, 'Then it can pay again'], tone: hole.recovers === null ? 'bad hole' : 'passing hole' }
}
