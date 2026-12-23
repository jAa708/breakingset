// The letters that start the plan: they ask, they never order nor buy. Who asks for what, the figures and the offers are written by hand
// beforehand; a model may write one paragraph without figures. It is always said who wrote what, and what left this device.
import { el } from './format.js'
import { askAI, door, hasAI, recordedFor, recordedWords, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { openSheet } from './sheet.js'
import { factsOf } from './core-port.js'
import { letterOf } from './letter-kinds.js'

const COVER = {
  credit_insurance: 'what our customers owe us, in case they do not pay', business_interruption: 'the income we would lose while the premises cannot be used',
  cyber_cover: 'the cost of a cyberattack and of the days it stops us', liability_insurance: 'claims that other people may bring against us'
}
const LANGS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', hi: 'हिन्दी' }
const BRIDGE = { bridge_bank: 'To the bank, about a bridge', bridge_supplier: 'To the supplier, about a bridge', bridge_customer: 'To the customer that owes, about a bridge' }
let lang = 'en'

/** The letters of the plan on the slider and, when a hole of this company closes by itself, the ones that ask for its bridge: they belong to the hole and not to a plan. `about`: 'bridge' opens with them. */
export async function open(app, about = '') {
  const { plans } = app.result.plans, at = Math.max(0, plans.indexOf(app.plan)), plan = plans[at], facts = await factsOf(app, at), kept = await recordedFor(app)
  // a letter is offered when the plan gives it something to ask
  const { average, blows, library } = app.result, set = blows.sets[blows.main], hole = average.bridge ? { bridge: average.bridge, blows: [] } : set?.bridge ? { bridge: set.bridge, blows: [...set.blows] } : null
  const asks = hole ? await askAI('bridgeLetters', { ...hole, library, company: app.run.company }).catch(e => { console.warn(e); return [] }) : []
  const letters = [['summary', 'Summary for the owner', null], ...plan.items.filter(letterOf).map(i => [...letterOf(i), i]), ...asks.map(a => [a.task, BRIDGE[a.task], null, a.facts])], factsAt = k => letters[k][3] ?? factsFor(letters[k][2])
  // the core gives the cover, the amount and the customers of one policy; for the others only what each one covers is known
  const main = plan.items.find(i => COVER[i.protection])?.protection
  const texts = new Map(), box = el('textarea', { id: 'letter', rows: 17, 'aria-label': 'Text of the letter' }), by = el('p', { class: 'small', id: 'by' }), goes = el('p', { class: 'small', id: 'goesLetter' }), said = el('blockquote', { id: 'byModel', hidden: true }), menu = el('div', { class: 'menu', role: 'group', 'aria-label': 'Letters' })
  const copy = el('button', { class: 'go', onclick: async () => { try { await navigator.clipboard.writeText(box.value); copy.textContent = 'Copied' } catch { box.select(); copy.textContent = 'Press Ctrl C' } setTimeout(() => { copy.textContent = 'Copy' }, 2200) } }, 'Copy')
  const model = el('button', { class: 'plain', id: 'withModel' }), tongue = el('select', { id: 'letterLang', 'aria-label': 'Language of the letters', onchange: e => { lang = e.target.value; texts.clear(); show(now) } }, Object.entries(LANGS).map(([k, n]) => el('option', { value: k }, n)))
  tongue.value = lang
  let now = 0
  box.addEventListener('input', () => { texts.set(now, { ...texts.get(now), text: box.value }) })
  const factsFor = item => (item && COVER[item.protection] && item.protection !== main ? [...facts.filter(f => !['COVER', 'AMOUNT', 'INSURED'].includes(f.id)), { id: 'COVER', text: 'what the insurance should cover', value: COVER[item.protection] }] : facts)
  /** The paragraph of a model that was kept for this example, when no model is connected. Only in English. */
  const stored = k => !hasAI() && lang === 'en' && kept?.letters.includes(letters[k][0])
  async function write(k, withModel) {
    const [task] = letters[k], old = withModel && stored(k), r = await askAI('advise', { task, facts: factsAt(k), lang, sector: app.company.sector, door: withModel && !old ? { ...door } : { kind: 'none' }, allowed: withModel ? ['company'] : [], example: old ? app.example : undefined })
    texts.set(k, { text: r.text, by: r.by, paragraph: r.paragraph, failed: withModel && r.by === 'hand', sent: withModel && !old, old })
  }
  async function show(k) {
    now = k
    // only the letters of the bridge are written in Hindi
    const all = Boolean(letters[k][3]); tongue.querySelector('[value=hi]').hidden = !all
    if (!all && lang === 'hi') { lang = tongue.value = 'en'; texts.clear() }
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.k === k))
    if (!texts.has(k)) { box.value = ''; await write(k, false) }
    if (now !== k) return
    const t = texts.get(k), letter = letters[k][0] !== 'summary'
    box.value = t.text
    said.hidden = !t.paragraph; said.replaceChildren(el('b', {}, 'The words of the model: '), t.paragraph ?? '')
    by.textContent = t.failed ? 'The model did not write something that passes our checks, so this is our standard text.' : t.by === 'model' ? (letter ? `One paragraph was written by ${t.old ? 'a model' : 'the model'}, without figures${t.old ? `, and ${recordedWords(kept)}` : ''}. The rest is our standard text.` : 'Written by the model. The engine put every figure.') : `Our standard text, with the figures of ${letters[k][3] ? 'that hole' : 'your plan'}.${t.sent ? '' : ' Nothing was sent anywhere.'}`
    model.textContent = hasAI() ? (letter ? 'Let the model write a paragraph' : 'Let the model write it') : stored(k) && !t.old ? 'Add the paragraph of a model' : 'Connect a model'
    const sends = await askAI('whatLetterSends', { task: letters[k][0], facts: factsAt(k) }).catch(() => null)
    if (now === k) goes.textContent = hasAI() && sends ? whereItGoes(sends.join(', ')).replace(/^Sent/, 'Pressing it sends') : ''
  }
  model.onclick = async () => {
    if (!hasAI() && !(stored(now) && !texts.get(now)?.old)) { await chooseDoor(); if (hasAI()) open(app); return }
    model.disabled = true; model.textContent = 'Writing'
    await write(now, true); model.disabled = false; show(now)
  }
  const bridge = letters.findIndex(l => l[0] === 'bridge_bank'), start = about === 'bridge' && bridge > 0 ? bridge : letters.length > 1 ? 1 : 0
  await write(start, false)                                  // written before the sheet opens, so that it does not open empty
  menu.append(...letters.map(([, name], k) => el('button', { 'data-k': k, onclick: () => show(k) }, name)))
  openSheet(about === 'bridge' ? 'Letters to ask for the bridge' : plan.items.length ? 'Letters to start the plan' : 'Summary',
    el('div', { class: 'letters' }, el('div', {}, menu, el('label', { class: 'tongue' }, el('span', {}, 'Language'), tongue)), el('div', {}, box, el('div', { class: 'act' }, copy, model), said, el('div', { class: 'under' }, by, goes, el('p', { class: 'small' }, 'Read it before you send it: you know the person on the other side.')))))
  await show(start)
}
