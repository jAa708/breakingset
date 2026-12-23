// The letters that start the plan, and those that ask for the bridge of a hole. Every word and every figure of them is written by code (ai/src/letters.ts), from the
// result on the screen: they ask, they never order nor promise. A model may suggest one paragraph: it stays apart until the person puts it in.
import { el, tidy } from './format.js'
import { askAI, door, hasAI, recordedFor, recordedWords, technical, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { openSheet } from './sheet.js'

/** Read by somebody who speaks them. The other four are not offered. */
const LANGS = { en: 'English', es: 'Español' }
let lang = 'en'
const maker = () => import('../ai/letters.js')

/** The result as the letters want it, with the plan on the screen, also when the person put it together. */
function given(app) {
  const { plans } = app.result, plan = app.plan?.items.length ? app.plan : null, at = plan ? plans.plans.indexOf(plan) : -1
  const r = { ...app.result, company: app.run.company, context: app.run.context, ...(plan && at < 0 ? { plans: { ...plans, plans: [...plans.plans, plan] } } : {}) }
  return { r, at: plan ? (at < 0 ? plans.plans.length : at) : null }
}
/** The result in the words of an owner, for step 2 and for the report. It can be told before there are plans. */
export async function summaryOf(app, withPlan = true) {
  const { summaryFor } = await maker(), { r, at } = app.result.plans ? given(app) : { r: { ...app.result, company: app.run.company, context: app.run.context }, at: null }
  return summaryFor(r, withPlan ? at : null, { lang: 'en' })
}

export async function open(app, about = '') {
  const { lettersFor, addParagraph } = await maker(), { r, at } = given(app), kept = await recordedFor(app)
  let letters = lettersFor(r, at, { lang }), now = Math.max(0, about === 'bridge' ? letters.findIndex(l => l.task.startsWith('bridge_')) : 0)
  if (!letters.length) { openSheet('Letters', el('p', { class: 'lead' }, 'This plan has nobody to write to.')); return }
  const changed = new Map(), box = el('textarea', { id: 'letter', rows: 17, 'aria-label': 'Text of the letter' }), before = el('div', { class: 'above', id: 'above' }), idea = el('section', { class: 'idea', id: 'idea' }), menu = el('div', { class: 'menu', role: 'group', 'aria-label': 'Letters' })
  box.addEventListener('input', () => changed.set(now, box.value))
  const copy = el('button', { class: 'go', onclick: async () => { try { await navigator.clipboard.writeText(box.value); copy.textContent = 'Copied' } catch { box.select(); copy.textContent = 'Press Ctrl C' } setTimeout(() => { copy.textContent = 'Copy the letter' }, 2200) } }, 'Copy the letter')
  const tongue = el('select', { id: 'letterLang', 'aria-label': 'Language of the letters', onchange: e => { lang = e.target.value; changed.clear(); letters = lettersFor(r, at, { lang }); show(now) } }, Object.entries(LANGS).map(([k, n]) => el('option', { value: k }, n)))
  tongue.value = lang
  const stored = k => !hasAI() && kept?.paragraphs.includes(`${letters[k].task} ${lang}`)
  function show(k) {
    now = Math.min(k, letters.length - 1)
    const l = letters[now]
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.k === now))
    before.replaceChildren(...[el('p', { class: 'check_' }, el('strong', {}, tidy(l.check))), l.warn ? el('p', { class: 'warn' }, tidy(l.warn)) : null, l.draft ? el('p', { class: 'small' }, tidy(l.draft)) : null].filter(Boolean))
    box.value = changed.get(now) ?? (lang === 'en' ? tidy(l.text) : l.text)
    suggest()
  }
  /** The paragraph of the AI: apart, said whose it is, and in the letter only when somebody presses. */
  function suggest(got = null, sent = false) {
    const can = hasAI() || stored(now), k = now
    if (!can && !technical) { idea.replaceChildren(); idea.hidden = true; return }
    idea.hidden = false
    if (!can) { idea.replaceChildren(el('button', { class: 'quiet', id: 'withModel', onclick: async () => { await chooseDoor(); if (hasAI()) show(k) } }, 'Connect a model to suggest a paragraph')); return }
    const old = stored(k), ask = async () => {
      idea.replaceChildren(el('p', { class: 'small pending' }, 'Writing'))
      const said = await askAI('suggest', { task: letters[k].task, lang, sector: app.company.sector, door: old ? { kind: 'none' } : { ...door }, allowed: old ? [] : ['company'], example: old ? app.example : undefined }).catch(e => { console.warn(e); return { paragraph: null } })
      if (now === k) suggest(said, !old)
    }
    if (!got) { idea.replaceChildren(el('button', { class: 'plain', id: 'withModel', onclick: ask }, old ? 'See the paragraph that an AI suggests' : 'Ask the AI for a paragraph'), hasAI() ? el('p', { class: 'small', id: 'goesLetter' }, whereItGoes('the kind of letter and your trade, without any figure or name')) : ''); return }
    idea.replaceChildren(...(got.paragraph ? [el('h3', {}, 'Suggested by the AI', el('em', {}, old ? recordedWords(kept) : 'without figures: they are written by code')), el('blockquote', { id: 'byModel' }, got.paragraph), el('div', { class: 'act' }, el('button', { class: 'plain', id: 'addIt', onclick: () => { box.value = addParagraph(box.value, got.paragraph); changed.set(k, box.value); idea.replaceChildren(el('p', { class: 'small' }, 'It is in the letter now. Read it whole: you sign it.')) } }, 'Add it to the letter'), sent ? el('button', { class: 'quiet', onclick: ask }, 'Another one') : null)]
      : [el('p', { class: 'small' }, 'The AI did not write anything that passes our checks. The letter does not need it.'), sent ? el('button', { class: 'quiet', onclick: ask }, 'Try again') : null]).filter(Boolean))
  }
  menu.append(...letters.map((l, k) => el('button', { 'data-k': k, onclick: () => show(k) }, tidy(l.title))))
  show(now)
  openSheet('Letters to send', el('div', { class: 'letters' }, el('div', {}, menu, el('label', { class: 'tongue' }, el('span', {}, 'Language'), tongue)),
    el('div', {}, before, box, el('div', { class: 'act' }, copy), el('p', { class: 'small', id: 'by' }, 'Written by code from the figures of this page. Nothing was sent anywhere.'), idea)))
}
