// The letters that put the plan in motion. The figures come from the engine; without a model the text is the one written by hand.
import { count, el } from './format.js'
import { askAI, door, hasAI, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { openSheet } from './sheet.js'
import { factsOf } from './core-port.js'

const LETTER = {
  credit_line: ['bank_credit_line', 'To the bank, for the credit line'], faster_collection: ['customer_shorter_terms', 'To the customer, to be paid sooner'], supplier_terms: ['supplier_longer_terms', 'To the supplier, for more time to pay'],
  second_supplier: ['second_supplier', 'To a second supplier'], credit_insurance: ['insurance_quote', 'To an insurer, for unpaid invoices'], business_interruption: ['insurance_quote', 'To an insurer, for the days closed'],
  cyber_cover: ['insurance_quote', 'To an insurer, for a cyberattack'], liability_insurance: ['insurance_quote', 'To an insurer, for claims'], variable_costs: ['landlord_terms', 'To the landlord']
}

const COVER = {
  credit_insurance: 'what our customers owe us, in case they do not pay', business_interruption: 'the income we would lose while the premises cannot be used',
  cyber_cover: 'the cost of a cyberattack and of the days it stops us', liability_insurance: 'claims that other people may bring against us'
}

export async function open(app) {
  const { plans } = app.result.plans, at = Math.max(0, plans.indexOf(app.plan)), plan = plans[at]
  const facts = await factsOf(app, at)
  const letters = [['summary', 'Summary for the owner', null], ...plan.items.filter(i => LETTER[i.protection]).map(i => [...LETTER[i.protection], i])]
  const texts = new Map(), box = el('textarea', { id: 'letter', rows: 17, 'aria-label': 'Text of the letter' }), by = el('p', { class: 'small' }), menu = el('div', { class: 'menu', role: 'group', 'aria-label': 'Letters' })
  const copy = el('button', { class: 'go', onclick: async () => { try { await navigator.clipboard.writeText(box.value); copy.textContent = 'Copied' } catch { box.select(); copy.textContent = 'Press Ctrl C' } setTimeout(() => { copy.textContent = 'Copy' }, 2200) } }, 'Copy')
  const model = el('button', { class: 'plain' })
  let open = 0
  box.addEventListener('input', () => { texts.set(open, { ...texts.get(open), text: box.value }) })
  const factsFor = item => {
    const own = facts.filter(f => f.id !== 'COVER' && !(item?.protection === 'supplier_terms' && f.id === 'DAYS_NOW'))
    const supplier = [...app.company.suppliers].sort((a, b) => b.stops_share - a.stops_share)[0]
    if (item?.protection === 'supplier_terms' && supplier) own.push({ id: 'DAYS_NOW', text: 'days to pay today', value: count(supplier.paid_in_days) })
    if (item && COVER[item.protection]) own.push({ id: 'COVER', text: 'what the insurance should cover', value: COVER[item.protection] })
    return own
  }
  async function write(k, withModel) {
    const [task, , item] = letters[k]
    const r = await askAI('advise', { task, facts: factsFor(item), door: withModel ? { ...door } : { kind: 'none' }, allowed: withModel ? ['company'] : [] })
    texts.set(k, { text: r.text, by: r.by, failed: withModel && r.by === 'hand' })
  }
  async function show(k) {
    open = k
    for (const b of menu.children) b.setAttribute('aria-pressed', String(+b.dataset.k === k))
    if (!texts.has(k)) { box.value = ''; await write(k, false) }
    if (open !== k) return
    const t = texts.get(k)
    box.value = t.text
    by.textContent = t.failed ? 'The model did not give a text that respects the figures, so this one is written by hand.' : t.by === 'model' ? 'Written by the model. Every figure was put by the engine.' : 'Written by hand beforehand. Every figure was put by the engine.'
    model.textContent = hasAI() ? 'Write it with the model' : 'Connect a model to write it'
    model.title = hasAI() ? whereItGoes('the figures of the plan') : ''
  }
  model.onclick = async () => {
    if (!hasAI()) { await chooseDoor(); if (hasAI()) open_(app); return }
    model.disabled = true; model.textContent = 'Writing'
    await write(open, true); model.disabled = false; show(open)
  }
  menu.append(...letters.map(([, name], k) => el('button', { 'data-k': k, onclick: () => show(k) }, name)))
  openSheet(plan.items.length ? 'Letters to start the plan' : 'Summary',
    el('div', { class: 'letters' }, menu, el('div', {}, box, el('div', { class: 'act' }, copy, model), el('div', { class: 'under' }, by, el('p', { class: 'small' }, hasAI() ? whereItGoes('the figures of the plan') : 'Read it before you send it: you know the person on the other side.')))))
  await show(letters.length > 1 ? 1 : 0)
}
const open_ = open
