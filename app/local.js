// The small reader that runs inside this browser: offered after the form, as a helper, because of the result of its sealed exam. Nothing of it is asked for until
// somebody opens «Your words», and its 309 MB only when somebody presses the button. Nothing of what is written leaves this computer.
import { READER_FILES } from '../config.js'
import { askAI } from './ai-port.js'
import { count, el, list, narrow } from './format.js'

/** Without an address for its files there is no door. */
export const offered = Boolean(READER_FILES)
let there = null
/** Are its files really at that address? One question without a body, the first time that somebody opens the door. */
export const reachable = () => (there ??= offered ? fetch(new URL('config.json.gz', new URL(READER_FILES, location.href)), { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false) : Promise.resolve(false))
const MB = n => `${count(n / 1e6)} MB`, SLOW = 40
const state = { phase: 'new', kept: { bytes: 0, total: 0, complete: false }, code: '', loaded: 0, total: 0, stays: true, since: 0, wants: false }
let texts = null, listening = false, box = null, on = null, clock = 0, move = null      // `move`: puts the bar where the download is

const tell = type => askAI('readerDo', { type }).catch(() => { state.phase = 'error'; state.code = 'failed'; draw() })
export const sentences = async () => { texts ??= { ...await import('../reader/texts.js'), detect: (await import('../reader/numbers.js')).detectLanguage }; return texts }
/** How right it was in the exam in the language of these words, as soon as there are enough of them to know it. It is seen before anything is read. */
export function sayExam(words = on?.words?.() ?? '') {
  const line = document.getElementById('examOf')
  if (line && texts) line.textContent = `${words.trim().length >= 40 ? `${texts.EXAM[texts.detect(words)] ?? ''} ` : ''}${texts.SAY.short}`
}

/** `on`: { read(): true when it was read and shown, enough(quiet): is there something to read; if not, and not quiet, it says so, cannot(why), told(): the button says another thing }. */
export function readerBlock(does) {
  on = does; box = el('section', { class: 'local', id: 'reader' })
  if (!offered) return null
  open()
  return box
}
async function open() {
  try {
    await sentences()
    if (!listening) { listening = true; askAI('readerHear', {}, hear) }
    if (state.phase === 'new') await tell('check')
  } catch (e) { console.warn(e); state.phase = 'no'; state.code = 'failed' }
  draw()
}
function hear(m) {
  if (m.type === 'check') { state.kept = m.kept; if (!m.ok) { Object.assign(state, { phase: 'no', code: m.code }); on?.cannot?.((texts?.WHY[m.code] ?? texts?.WHY.failed)) } else if (state.phase === 'new') state.phase = 'offer' }
  if (m.type === 'progress') {
    if (state.phase !== 'downloading') return                 // two files come at once: one can still speak after the pause
    const going = move
    // after a pause the first message does not count yet the halves of files that are here: the bar does not go back for a moment
    Object.assign(state, { phase: 'downloading', loaded: Math.max(m.loaded, state.kept.bytes), total: m.total })
    if (going) { move(); return }                            // only the bar moves: a button that is drawn again ten times a second cannot be pressed
  }
  if (m.type === 'preparing') state.phase = 'preparing'
  if (m.type === 'paused') { state.phase = 'paused'; tell('check') }
  if (m.type === 'ready') { Object.assign(state, { phase: 'ready', stays: m.stays, kept: { ...state.kept, complete: m.stays, bytes: state.kept.total } }); draw(); if (state.wants) { state.wants = false; if (on.enough(true)) read() } return }
  if (m.type === 'freed') { if (state.phase !== 'no') state.phase = 'offer'; tell('check') }
  if (m.type === 'forgotten') { state.phase = 'offer'; tell('check') }
  if (m.type === 'restarted') state.again = true
  if (m.type === 'error') { console.warn(m.message); state.phase = 'error'; state.code = m.code ?? 'failed'; tell('check') }
  draw()
}
/** Downloads it, or loads it if it has to, and reads. It can come down while somebody writes; when it is here it reads by itself, if there is something to read. */
async function read() {
  if ((state.kept.complete || state.phase === 'ready') && !on.enough()) return
  if (state.phase !== 'ready') { state.wants = true; state.phase = state.kept.complete ? 'preparing' : 'downloading'; Object.assign(state, { loaded: state.kept.bytes, total: state.kept.total }); draw(); tell('load'); return }
  Object.assign(state, { phase: 'reading', since: performance.now(), again: false }); draw()
  const good = await on.read().catch(e => { console.warn(e); return false })
  if (state.phase !== 'reading') return
  if (good) { state.phase = 'offer'; tell('free') } else { state.phase = 'error'; state.code = 'failed' }        // read and shown: its memory is given back, the files stay
  draw()
}

/** What the button does now, in its own words; '' when it cannot be used here. The large button of the page says and does the same. */
export const doing = () => {
  const { phase, kept } = state
  if (!offered || phase === 'no') return ''
  if (['downloading', 'preparing', 'reading', 'new'].includes(phase)) return phase === 'reading' ? 'Reading' : phase === 'downloading' ? 'Downloading' : 'One moment'
  return kept.complete || phase === 'ready' ? 'Read my words' : kept.bytes ? `Go on: ${MB(kept.total - kept.bytes)} left` : (texts?.SAY.download ?? 'Download the reader ({size})').replace('{size}', MB(kept.total))
}
function draw() {
  clearInterval(clock); move = null
  if (!box || !texts) return
  const { SAY, WHY, OWNER } = texts, { phase, kept, code } = state, words = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]), size = MB(kept.total), small = (...x) => el('p', { class: 'small' }, ...x), button = (id, text, act, kind = 'plain') => el('button', { class: kind, id, onclick: act }, text)
  const out = [el('h3', {}, 'A small AI that we trained, inside your browser')]
  if (phase === 'new') out.push(small('Looking at the graphics card…'))
  else if (phase === 'no') out.push(small(WHY[code] ?? WHY.failed))
  else {
    out.push(small(el('strong', {}, 'Nothing leaves this computer. '), kept.complete ? 'The small model is already here.' : words(SAY.offerSize, { size }), narrow() && !kept.complete ? el('strong', {}, ` ${words(SAY.wifi, { size })}`) : ''), el('p', { class: 'small', id: 'examOf' }), el('details', { class: 'all' }, el('summary', {}, 'How often it is wrong'), el('div', { class: 'in' }, [...OWNER.en, `It was tried in ${list(texts.LANGUAGES)}.`].map(t => el('p', {}, t)))))
    if (phase === 'offer') out.push(el('div', { class: 'act' }, button('readerGo', doing(), read)))
    if (phase === 'downloading') {
      const bar = el('i'), line = el('div', { class: 'loading', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'Download of the small model' }, bar), told = small('')
      move = () => { const part = state.loaded / (state.total || 1) * 100; bar.style.width = `${part}%`; line.setAttribute('aria-valuenow', String(Math.round(part))); told.textContent = words(SAY.downloading, { loaded: MB(state.loaded), size: MB(state.total) }) }
      move(); out.push(line, el('div', { class: 'act' }, told, button('readerPause', 'Pause', e => { e.target.disabled = true; e.target.textContent = 'Pausing'; tell('pause') }, 'quiet')))
    }
    if (phase === 'paused') out.push(el('div', { class: 'act' }, button('readerGo', doing(), read), small(SAY.paused)))
    if (phase === 'preparing') out.push(el('p', { class: 'small pending' }, SAY.preparing))
    if (phase === 'ready') out.push(small(SAY.ready, state.stays ? '' : ` ${SAY.notKept}`), el('div', { class: 'act' }, button('readerGo', doing(), read)))
    if (phase === 'reading') {
      const spent = el('p', { class: 'small pending' }), more = el('div'), tick = () => { const s = Math.round((performance.now() - state.since) / 1000); spent.textContent = `${state.again ? SAY.restarted : SAY.reading} ${s} s`; if (s >= SLOW && !more.firstChild) more.append(small(SAY.slow), button('readerStop', 'Stop', () => tell('stop'), 'quiet')) }
      tick(); clock = setInterval(tick, 500); out.push(spent, more)
    }
    if (phase === 'error') out.push(el('p', { class: 'small problem', role: 'alert' }, WHY[code] ?? WHY.failed), el('div', { class: 'act' }, button('readerGo', kept.complete ? 'Try again' : kept.bytes ? words(SAY.goOn, { left: MB(kept.total - kept.bytes) }) : 'Try again', read)))
    if (kept.bytes && ['offer', 'paused', 'error', 'ready'].includes(phase)) out.push(el('p', { class: 'small forget' }, button('readerForget', SAY.forget, () => tell('forget'), 'quiet')))
  }
  box.replaceChildren(...out)
  sayExam()
  on?.told?.()
}
