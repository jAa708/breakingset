// The letters that start the plan, and those that ask for the bridge of a hole. Every word and every figure of them is written by code (ai/src/letters.ts), from the
// result on the screen: they ask, they never order nor promise. No model writes in them.
import { el, tidy, upper, word } from './format.js'
import { openSheet } from './sheet.js'

/** Read by somebody who speaks them. The other four are not offered. */
const LANGS = { en: 'English', es: 'Español' }
let lang = 'en', whose = null
const maker = () => import('../ai/letters.js')

/** Which figures nobody gave: a letter leaves a blank there, and never writes a guess of ours as if its owner had said it. An example is an invented company, and its figures are given. */
const guessed = app => (!app.example ? { guessed: Object.entries(app.origins ?? {}).filter(([, o]) => o?.from === 'typical').map(([path]) => path) } : {})
/** The result as the letters want it, with the plan on the screen, also when the person put it together. */
function given(app) {
  const { plans } = app.result, plan = app.plan?.items.length ? app.plan : null, at = plan ? plans.plans.indexOf(plan) : -1
  const r = { ...app.result, company: app.run.company, context: app.run.context, ...guessed(app), ...(plan && at < 0 ? { plans: { ...plans, plans: [...plans.plans, plan] } } : {}) }
  return { r, at: plan ? (at < 0 ? plans.plans.length : at) : null }
}
/** The result in the words of an owner, for step 2 and for the report. It can be told before there are plans. */
export async function summaryOf(app, withPlan = true) {
  const { onMonday, summaryFor } = await maker(); app.onMonday = onMonday      // step 4 says one free thing to do under each fear
  const { r, at } = app.result.plans ? given(app) : { r: { ...app.result, company: app.run.company, context: app.run.context, ...guessed(app) }, at: null }
  return summaryFor(r, withPlan ? at : null, { lang: 'en' })
}

export async function open(app, about = '') {
  const { BLANKS, lettersFor, notWritten } = await maker(), { r, at } = given(app), key = app.example ?? app.own?.company?.name ?? ''
  // each company begins in the language in which its owner wrote, and not in the one of the letters that were read before
  if (whose !== key) { whose = key; lang = app.own?.lang === 'es' && !app.example ? 'es' : 'en' }
  let letters = lettersFor(r, at, { lang }), now = Math.max(0, about === 'bridge' ? letters.findIndex(l => l.task.startsWith('bridge_')) : 0)
  // a letter that would ask for what does not work is not written, and it is said why
  const without = () => notWritten(r, at, { lang }).map(n => el('p', { class: 'small notWritten' }, el('strong', {}, `${tidy(n.title)}. `), lang === 'en' ? tidy(n.why) : n.why))
  if (!letters.length) { openSheet('Letters', el('div', { class: 'noLetters' }, ...(without().length ? without() : [el('p', { class: 'lead' }, 'This plan has nobody to write to.')]))); return }
  const changed = new Map(), box = el('textarea', { id: 'letter', rows: 17, 'aria-label': 'Text of the letter' }), before = el('div', { class: 'above', id: 'above' }), menu = el('div', { class: 'menu', role: 'group', 'aria-label': 'Letters' })
  box.addEventListener('input', () => { changed.set(now, box.value); blanks() })
  const empty = el('p', { class: 'small', id: 'blanks' }), blanks = () => { const all = [...new Set(box.value.match(BLANKS) ?? [])]; empty.replaceChildren(...(all.length ? [el('strong', {}, `${upper(word(all.length))} ${all.length === 1 ? 'blank' : 'blanks'} to fill in: `), all.join(' ')] : ['Nothing left to fill in.'])) }
  const copy = el('button', { class: 'go', onclick: async () => { try { await navigator.clipboard.writeText(box.value); copy.textContent = 'Copied' } catch { box.select(); copy.textContent = 'Press Ctrl C' } setTimeout(() => { copy.textContent = 'Copy the letter' }, 2200) } }, 'Copy the letter')
  const tongue = el('select', { id: 'letterLang', 'aria-label': 'Language of the letters', onchange: e => { lang = e.target.value; changed.clear(); letters = lettersFor(r, at, { lang }); show(now) } }, Object.entries(LANGS).map(([k, n]) => el('option', { value: k }, n)))
  tongue.value = lang
  function show(k) {
    now = Math.min(k, letters.length - 1)
    const l = letters[now]
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.k === now))
    // first what to think about before sending this one, then what to fill in: the blanks are the ones that the text has between brackets
    const say = t => (lang === 'en' ? tidy(t) : t)
    before.replaceChildren(...[l.warn ? el('p', { class: 'warn' }, say(l.warn)) : null, l.story ? el('p', {}, el('strong', {}, say(l.story))) : null, el('p', { class: 'check_' }, say(l.check)), l.draft ? el('p', { class: 'small' }, say(l.draft)) : null].filter(Boolean))
    box.value = changed.get(now) ?? (lang === 'en' ? tidy(l.text) : l.text)
    blanks()
  }
  menu.append(...letters.map((l, k) => el('button', { 'data-k': k, onclick: () => show(k) }, tidy(l.title))))
  show(now)
  openSheet('Letters to send', el('div', { class: 'letters' }, el('div', {}, menu, el('label', { class: 'tongue' }, el('span', {}, 'Language'), tongue), ...without()),
    el('div', {}, before, box, empty, el('div', { class: 'act' }, copy), el('p', { class: 'small', id: 'by' }, 'Written by code from the figures of this page. Nothing was sent anywhere.'))))
}
