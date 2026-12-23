// The letters that start the plan: they ask, they never order nor buy. Who asks for what, the figures and the offers are written by hand
// beforehand; a model may write one paragraph without figures. It is always said who wrote what, and what left this device.
import { el } from './format.js'
import { askAI, door, hasAI, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { openSheet } from './sheet.js'
import { factsOf } from './core-port.js'

const LETTER = {
  credit_line: ['bank_credit_line', 'To the bank, about a credit line'], faster_collection: ['customer_shorter_terms', 'To the customer, about paying sooner'], supplier_terms: ['supplier_longer_terms', 'To the supplier, about more time to pay'],
  second_supplier: ['second_supplier', 'To a second supplier'], credit_insurance: ['insurance_quote', 'To an insurer, about unpaid invoices'], business_interruption: ['insurance_quote', 'To an insurer, about days closed'],
  cyber_cover: ['insurance_quote', 'To an insurer, about a cyberattack'], liability_insurance: ['insurance_quote', 'To an insurer, about claims'], variable_costs: ['landlord_terms', 'To the landlord']
}
const COVER = {
  credit_insurance: 'what our customers owe us, in case they do not pay', business_interruption: 'the income we would lose while the premises cannot be used',
  cyber_cover: 'the cost of a cyberattack and of the days it stops us', liability_insurance: 'claims that other people may bring against us'
}
const LANGS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch' }
let lang = 'en'

export async function open(app) {
  const { plans } = app.result.plans, at = Math.max(0, plans.indexOf(app.plan)), plan = plans[at], facts = await factsOf(app, at)
  // a letter is offered when the plan gives it something to ask: with an advance on the invoices, the letter goes to who gives it and not to the customer
  const letterOf = i => (i.protection === 'faster_collection' && i.level > 1 ? ['invoice_finance', 'To an invoice finance company'] : LETTER[i.protection])
  const letters = [['summary', 'Summary for the owner', null], ...plan.items.filter(letterOf).map(i => [...letterOf(i), i])]
  // the core gives the cover, the amount and the customers of one policy; for the others only what each one covers is known
  const main = plan.items.find(i => COVER[i.protection])?.protection
  const texts = new Map(), box = el('textarea', { id: 'letter', rows: 17, 'aria-label': 'Text of the letter' }), by = el('p', { class: 'small', id: 'by' }), goes = el('p', { class: 'small', id: 'goesLetter' }), said = el('blockquote', { id: 'byModel', hidden: true }), menu = el('div', { class: 'menu', role: 'group', 'aria-label': 'Letters' })
  const copy = el('button', { class: 'go', onclick: async () => { try { await navigator.clipboard.writeText(box.value); copy.textContent = 'Copied' } catch { box.select(); copy.textContent = 'Press Ctrl C' } setTimeout(() => { copy.textContent = 'Copy' }, 2200) } }, 'Copy')
  const model = el('button', { class: 'plain', id: 'withModel' }), tongue = el('select', { id: 'letterLang', 'aria-label': 'Language of the letters', onchange: e => { lang = e.target.value; texts.clear(); show(now) } }, Object.entries(LANGS).map(([k, n]) => el('option', { value: k }, n)))
  tongue.value = lang
  let now = 0
  box.addEventListener('input', () => { texts.set(now, { ...texts.get(now), text: box.value }) })
  const factsFor = item => (item && COVER[item.protection] && item.protection !== main ? [...facts.filter(f => !['COVER', 'AMOUNT', 'INSURED'].includes(f.id)), { id: 'COVER', text: 'what the insurance should cover', value: COVER[item.protection] }] : facts)
  async function write(k, withModel) {
    const [task, , item] = letters[k], r = await askAI('advise', { task, facts: factsFor(item), lang, sector: app.company.sector, door: withModel ? { ...door } : { kind: 'none' }, allowed: withModel ? ['company'] : [] })
    texts.set(k, { text: r.text, by: r.by, paragraph: r.paragraph, failed: withModel && r.by === 'hand', sent: withModel })
  }
  async function show(k) {
    now = k
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.k === k))
    if (!texts.has(k)) { box.value = ''; await write(k, false) }
    if (now !== k) return
    const t = texts.get(k), letter = letters[k][0] !== 'summary'
    box.value = t.text
    said.hidden = !t.paragraph; said.replaceChildren(el('b', {}, 'The words of the model: '), t.paragraph ?? '')
    by.textContent = t.failed ? 'The model did not write something that passes our checks, so this is our standard text.' : t.by === 'model' ? (letter ? 'One paragraph was written by the model, without figures. The rest is our standard text.' : 'Written by the model. The engine put every figure.') : `Our standard text, with the figures of your plan.${t.sent ? '' : ' Nothing was sent anywhere.'}`
    model.textContent = hasAI() ? (letter ? 'Let the model write a paragraph' : 'Let the model write it') : 'Connect a model'
    const sends = await askAI('whatLetterSends', { task: letters[k][0], facts: factsFor(letters[k][2]) }).catch(() => null)
    if (now === k) goes.textContent = hasAI() && sends ? whereItGoes(sends.join(', ')).replace(/^Sent/, 'Pressing it sends') : ''
  }
  model.onclick = async () => {
    if (!hasAI()) { await chooseDoor(); if (hasAI()) open(app); return }
    model.disabled = true; model.textContent = 'Writing'
    await write(now, true); model.disabled = false; show(now)
  }
  menu.append(...letters.map(([, name], k) => el('button', { 'data-k': k, onclick: () => show(k) }, name)))
  openSheet(plan.items.length ? 'Letters to start the plan' : 'Summary',
    el('div', { class: 'letters' }, el('div', {}, menu, el('label', { class: 'tongue' }, el('span', {}, 'Language'), tongue)), el('div', {}, box, el('div', { class: 'act' }, copy, model), said, el('div', { class: 'under' }, by, goes, el('p', { class: 'small' }, 'Read it before you send it: you know the person on the other side.')))))
  await show(letters.length > 1 ? 1 : 0)
}
