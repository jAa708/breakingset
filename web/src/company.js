// Step 1: the company told in a paragraph. Every number can be dragged, typed or moved with the arrows, and says where it comes from.

import { $, count, currencyName, days, el, inside, list, money, percent, upper } from './format.js'

const at = (object, path) => path.split('.').reduce((o, key) => o?.[key], object)
function put(object, path, value) {
  const keys = path.split('.'), last = keys.pop()
  keys.reduce((o, key) => o[key], object)[last] = value
}
const sum = (items, key) => items.reduce((a, x) => a + x[key], 0)
export const outgoings = c => c.payroll_month + c.rent_month + c.other_fixed_month + c.owner_month + sum(c.loans, 'payment_month')

// ---- the kinds of number -----------------------------------------------------------------------------------

const KINDS = {
  money: { show: money, read: v => v, write: v => v, max: 1e12 },
  share: { show: percent, read: v => v * 100, write: v => v / 100, max: 100, unit: '%' },
  days: { show: days, read: v => v, write: Math.round, max: 365, whole: true, unit: 'days' },
  months: { show: v => `${count(v)} months`, read: v => v, write: Math.round, max: 600, whole: true, unit: 'months' }
}
/** A step a hand can feel: about one hundredth of the number, always round. */
function stepOf(kind, value) {
  if (kind !== 'money') return 1
  const ten = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(100, value))) - 2)
  return value / ten >= 500 ? ten * 5 : ten
}

/** Changes one number and keeps the rest true: the shares of the customers always add up to all the sales. */
export function change(company, context, path, value) {
  if (path.startsWith('context.')) { put(context, path.slice(8), value); return }
  if (path === 'purchases') {
    const now = sum(company.suppliers, 'cost_rate')
    for (const s of company.suppliers) s.cost_rate = now ? s.cost_rate * value / now : value / company.suppliers.length
    return
  }
  if (path === 'credit') { company.line.limit = company.line.drawn + value; return }
  const customer = /^customers\.(\d+)\.share$/.exec(path)
  if (customer) {
    const me = company.customers[+customer[1]], others = company.customers.filter(c => c !== me)
    const crowd = others.filter(c => c.crowd), rest = crowd.length ? crowd : others
    const fixed = sum(others.filter(c => !rest.includes(c)), 'share'), free = Math.max(0, 1 - value - fixed), now = sum(rest, 'share')
    me.share = Math.min(value, 1 - fixed)
    for (const c of rest) c.share = now ? c.share * free / now : free / rest.length
    return
  }
  put(company, path, value)
}
export function valueOf(company, context, path) {
  if (path.startsWith('context.')) return at(context, path.slice(8)) ?? 0
  if (path === 'purchases') return sum(company.suppliers, 'cost_rate')
  if (path === 'credit') return company.line.limit - company.line.drawn
  return at(company, path) ?? 0
}

// ---- where a number comes from --------------------------------------------------------------------------------

const ORIGIN_OF = { purchases: 'suppliers.0.cost_rate', credit: 'line.limit' }
export function originOf(app, path) { return app.origins?.[path] ?? app.origins?.[ORIGIN_OF[path]] ?? null }
export function originWords(origin, example) {
  if (!origin) return example ? 'Invented, like the rest of this company.' : 'Worked out from your other numbers.'
  const note = origin.note ? ` (${origin.note})` : ''
  switch (origin.from) {
    case 'said': return `You said: «${origin.quote}»${note}`
    case 'file': return `From ${origin.file}, cell ${origin.cell}: «${origin.quote}»${note}`
    case 'form': return 'You wrote it in the form.'
    case 'edited': return 'Changed by you.'
    case 'typical': return origin.assumption ? `Not said. An assumption: ${origin.source}${note}` : `Not said. Typical for the sector: ${origin.source}${note}`
    default: return ''
  }
}

// ---- one number in the text -----------------------------------------------------------------------------------

export function number(app, path, kind, name) {
  const K = KINDS[kind], company = () => app.company, origin = originOf(app, path)
  const value = () => valueOf(company(), app.context, path)
  const node = el('span', { class: 'num', role: 'spinbutton', tabindex: '0', 'data-path': path, 'data-from': origin?.from ?? '', 'aria-label': name })
  const show = () => {
    const v = value()
    node.textContent = K.show(v)
    node.setAttribute('aria-valuenow', Math.round(K.read(v) * 100) / 100); node.setAttribute('aria-valuemin', 0); node.setAttribute('aria-valuemax', K.max); node.setAttribute('aria-valuetext', K.show(v))
  }
  const set = (shown, done) => {
    if (!Number.isFinite(shown)) { show(); return }
    const v = K.write(Math.max(0, Math.min(K.max, shown)))
    if (Math.abs(v - value()) < 1e-9 && !done) return
    change(app.company, app.context, path, v)
    app.origins = { ...app.origins, [path]: { from: 'edited' } }
    node.dataset.from = 'edited'
    show(); app.edited(done, path, v)
  }
  const tell = () => app.tellOrigin(name, K.show(value()), originOf(app, path))
  node.addEventListener('pointerenter', tell); node.addEventListener('focus', tell)

  let from = null, start = 0, moved = false
  node.addEventListener('pointerdown', e => { if (node.firstElementChild || e.button) return; from = e.clientX; start = K.read(value()); moved = false; node.setPointerCapture(e.pointerId) })
  node.addEventListener('pointermove', e => {
    if (from === null) return
    const far = e.clientX - from
    if (!moved && Math.abs(far) < 4) return
    moved = true; node.classList.add('on')
    const step = stepOf(kind, start)
    set(Math.round((start + Math.round(far / 3) * step) / step) * step, false)
  })
  const release = () => {
    if (from === null) return
    from = null; node.classList.remove('on')
    if (moved) app.edited(true); else type()
  }
  node.addEventListener('pointerup', release)
  node.addEventListener('pointercancel', () => { from = null; node.classList.remove('on'); if (moved) app.edited(true) })
  node.addEventListener('keydown', e => {
    if (node.firstElementChild) return
    const way = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]
    if (way) { e.preventDefault(); const now = K.read(value()), step = stepOf(kind, now); set(Math.round(now / step + way) * step, true) }
    else if (e.key === 'Enter' || /^[0-9]$/.test(e.key)) { e.preventDefault(); type(/^[0-9]$/.test(e.key) ? e.key : null) }
  })
  function type(first = null) {
    const input = el('input', { inputmode: 'decimal', 'aria-label': `${name}${K.unit ? ', ' + K.unit : ''}` })
    const now = K.read(value())
    input.value = first ?? String(K.whole ? Math.round(now) : Math.round(now * 100) / 100)
    node.replaceChildren(input); input.focus()
    if (first === null) input.select()
    let over = false
    const end = keep => {
      if (over) return
      over = true
      const typed = readNumber(input.value)
      input.remove(); show()
      if (keep && Number.isFinite(typed) && Math.abs(typed - now) > 1e-9) set(typed, true)
    }
    input.addEventListener('blur', () => end(true))
    input.addEventListener('pointerdown', e => e.stopPropagation())
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { end(e.key === 'Enter'); node.focus() } })
  }
  show()
  return node
}

/** «12,500», «12.500», «12 500», «12.5k», «1,2 m»: what people type for a number. */
export function readNumber(text) {
  const m = /(-?\d[\d.,\s'’]*)\s*([kKmM])?/.exec(text.replaceAll(' ', ' '))
  if (!m) return NaN
  let digits = m[1].replace(/[\s'’]/g, '')
  const marks = [...digits.matchAll(/[.,]/g)]
  if (marks.length) {
    const last = marks.at(-1), after = digits.length - last.index - 1
    const thousands = marks.length > 1 && marks.every(k => k[0] === last[0]) || (after === 3 && !m[2] && digits.indexOf(last[0]) > 0 && digits[0] !== '0')
    digits = thousands ? digits.replace(/[.,]/g, '') : digits.slice(0, last.index).replace(/[.,]/g, '') + '.' + digits.slice(last.index + 1)
  }
  return parseFloat(digits) * ({ k: 1e3, m: 1e6 }[m[2]?.toLowerCase()] ?? 1)
}

/** «The growers buy», «the hotel buys». */
const many = name => /[^s]s$|people|men$/i.test(name.trim()) && !/^(a|an) /i.test(name)
const buys = name => (many(name) ? 'buy' : 'buys'), pays = name => (many(name) ? 'pay' : 'pays')

/** The same sign is used by many countries. */
const ambiguous = code => ['MXN', 'CAD', 'AUD', 'NZD', 'COP', 'CLP', 'ARS', 'SGD', 'HKD', 'CNY'].includes(code)

// ---- the paragraph -------------------------------------------------------------------------------------------------

function tale(app) {
  const c = app.company, n = (path, kind, name) => number(app, path, kind, name), out = ['It sells ', n('revenue_per_day', 'money', 'Sales in a day'), ' a day. ']
  const named = c.customers.map((k, i) => ({ ...k, i })).filter(k => !k.crowd).sort((a, b) => b.share - a.share)
  const crowd = c.customers.filter(k => k.crowd)
  named.slice(0, 2).forEach((k, j) => {
    out.push(j ? ` ${upper(k.name)} ${buys(k.name)} ` : `${upper(k.name)} ${buys(k.name)} `, n(`customers.${k.i}.share`, 'share', `Share of the sales bought by ${inside(k.name)}`), j ? `, and ${pays(k.name)} ` : ` of that and ${pays(k.name)} `,
      n(`customers.${k.i}.pays_in_days`, 'days', `Days that ${inside(k.name)} takes to pay`), ' later.')
  })
  if (named.length > 2) out.push(` ${count(named.length - 2)} more ${named.length === 3 ? 'customer takes' : 'customers take'} ${percent(sum(named.slice(2), 'share'))}.`)
  if (!named.length) out.push('No customer is large: many small ones buy everything.')
  else if (crowd.length && sum(crowd, 'share') > .005) out.push(crowd[0].pays_in_days > 3 ? ` The rest pay in about ${days(crowd[0].pays_in_days)}.` : crowd[0].pays_in_days ? ' The rest pay almost at once.' : ' The rest pay at once.')
  const from = c.suppliers.map(s => inside(s.name))
  if (from.length) out.push(` ${from.length > 3 ? 'Its suppliers' : upper(list(from))} ${from.length > 1 || many(from[0]) ? 'take' : 'takes'} `, n('purchases', 'share', 'Purchases as a share of sales'), ' of every sale.')
  out.push(' Each month go ', n('payroll_month', 'money', 'Wages in a month'), ' in wages, ', n('rent_month', 'money', 'Rent in a month'), ' in rent, ', n('other_fixed_month', 'money', 'Other bills in a month'), ' in other bills')
  if (c.loans.length) out.push(', ', n('loans.0.payment_month', 'money', 'Loan payment in a month'), ' for a loan')
  out.push(' and ', n('owner_month', 'money', 'What the owner takes in a month'), ' for the owner. It has ', n('cash', 'money', 'Cash today'), ' in the bank and ', n('credit', 'money', 'Unused credit'), ' of unused credit.')
  return el('p', { class: 'tale' }, out)
}

/** Who buys, as one bar. */
function split(c) {
  const parts = [...c.customers].sort((a, b) => a.crowd - b.crowd || b.share - a.share), shown = parts.slice(0, 4)
  const others = sum(parts.slice(4), 'share')
  if (others) shown.push({ name: 'Others', share: others, pays_in_days: null })
  return el('div', { class: 'split' },
    el('div', { class: 'bars', 'aria-hidden': 'true' }, shown.map(k => el('i', { style: { flex: String(Math.max(.01, k.share)) } }))),
    el('div', { class: 'names' }, shown.map(k => el('span', { style: { flex: String(Math.max(.01, k.share)) } }, el('b', {}, `${k.name} ${percent(k.share)}`), k.pays_in_days === null ? '' : k.pays_in_days ? `in ${days(k.pays_in_days)}` : 'at once'))))
}

/** What it cannot do without, largest first. */
function depends(app) {
  const c = app.company, x = app.context, rows = [
    ['Its premises', x.premises_share], ['Its computers', x.systems_share], ['One key person', x.key_person_share],
    ...c.suppliers.map(s => [s.name, s.stops_share]), ...(x.channels ?? []).map(k => [k.name, k.share])
  ].filter(r => r[1] >= .05).sort((a, b) => b[1] - a[1]).slice(0, 5)
  if (!rows.length) return null
  return [el('h3', {}, 'It depends on', el('em', {}, 'share of sales that stops without it')), el('div', {}, rows.map(([name, v]) => el('div', { class: 'measure' }, el('span', {}, name), el('i', { style: { '--w': v * 100 + '%' } }), el('b', {}, percent(v)))))]
}

/** The rest of its numbers, one by one. */
function every(app) {
  const c = app.company, x = app.context, row = (name, path, kind) => el('div', { class: 'r' }, el('span', {}, name), number(app, path, kind, name))
  const rows = [
    ...c.customers.flatMap((k, i) => (k.crowd ? [row(`${k.name}: pay in`, `customers.${i}.pays_in_days`, 'days')] : i < 2 ? [] : [row(`${k.name}: share of sales`, `customers.${i}.share`, 'share'), row(`${k.name}: pays in`, `customers.${i}.pays_in_days`, 'days')])),
    ...c.suppliers.flatMap((s, i) => [row(`${s.name}: share of each sale`, `suppliers.${i}.cost_rate`, 'share'), row(`${s.name}: paid in`, `suppliers.${i}.paid_in_days`, 'days'), row(`${s.name}: sales that stop without it`, `suppliers.${i}.stops_share`, 'share'), row(`${s.name}: time to replace it`, `suppliers.${i}.replace_days`, 'days')]),
    row('Other costs of each sale', 'other_variable_rate', 'share'),
    row('Sales that need the premises', 'context.premises_share', 'share'), row('Sales that need the computers', 'context.systems_share', 'share'), row('Sales that need one key person', 'context.key_person_share', 'share'),
    ...c.loans.map((l, i) => row(c.loans.length > 1 ? `Loan ${i + 1}: months left` : 'Loan: months left', `loans.${i}.months_left`, 'months')),
    row('Credit already used', 'line.drawn', 'money'), row('Yearly interest of the credit', 'line.rate_year', 'share'),
    row('Wages that can be cut in a bad year', 'can_cut.payroll', 'share'), row('Other bills that can be cut', 'can_cut.other', 'share')
  ]
  return el('details', { class: 'all' }, el('summary', {}, 'All its other numbers'), el('div', { class: 'every' }, rows))
}

/** What an ordinary month leaves: the first thing to look at when it runs out of cash with no blow. */
export function month(app) {
  const c = app.company, sales = c.revenue_per_day * 30.4375, buys = sales * (sum(c.suppliers, 'cost_rate') + c.other_variable_rate)
  const rows = [['Sales', sales], ['Purchases and other costs of each sale', -buys], ['Wages', -c.payroll_month], ['Rent', -c.rent_month], ['Other bills', -c.other_fixed_month], ['Loan payments', -sum(c.loans, 'payment_month')], ['For the owner', -c.owner_month]].filter(r => Math.abs(r[1]) >= 1)
  const left = rows.reduce((a, r) => a + r[1], 0)
  return el('div', { class: 'month' }, el('h3', {}, 'An ordinary month'), rows.map(([name, v]) => el('p', {}, el('span', {}, name), el('b', {}, money(v)))), el('p', { class: left < 0 ? 'left bad' : 'left' }, el('span', {}, left < 0 ? 'Missing every month' : 'Left every month'), el('b', {}, money(left))))
}

export function drawCompany(app) {
  const panel = $('p1'), open = panel.querySelector('details.all')?.open
  const pick = el('div', { class: 'which', role: 'group', 'aria-label': 'Company' },
    app.core.examples.map(x => el('button', { 'aria-pressed': String(app.example === x.id), onclick: () => app.choose(x) }, x.tab ?? x.title ?? x.company.name)),
    app.own ? el('button', { 'aria-pressed': String(!app.example), onclick: () => app.choose(app.own) }, 'My company') : null,
    el('button', { class: 'mine', onclick: () => app.openOwn() }, app.own ? 'Change it' : 'Use my company'))
  const origin = el('p', { class: 'origin', id: 'origin' })
  const more = depends(app)
  panel.replaceChildren(pick, el('h2', {}, app.company.name), el('p', { class: 'where' }, app.about ? `${app.about.line}. ${app.about.place}.${ambiguous(app.company.currency) ? ` In ${currencyName()}.` : ''}` : `In ${currencyName()}.`), tale(app), origin, ...(app.example ? [] : [el('div', { id: 'question' })]), split(app.company), ...(more ?? []), every(app))
  if (open) panel.querySelector('details.all').open = true
  app.tellOrigin()
}
/** After a change only the parts that draw it are made again; the paragraph stays, so that the hand does not lose the number. */
export function refreshCompany(app) {
  const panel = $('p1')
  panel.querySelector('.split')?.replaceWith(split(app.company))
  for (const node of panel.querySelectorAll('.num')) {
    if (node.classList.contains('on') || node.firstElementChild || node === document.activeElement) continue
    const path = node.dataset.path, v = valueOf(app.company, app.context, path)
    const kind = /share|rate|purchases|can_cut/.test(path) ? 'share' : /days/.test(path) ? 'days' : /months/.test(path) ? 'months' : 'money'
    node.textContent = KINDS[kind].show(v)
  }
}
