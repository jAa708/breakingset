// Step 1: the company told in a paragraph. Every number can be dragged, typed or moved with the arrows, and says where it comes from.
// What nobody gave is filled in by the core, each figure with its source: here it is shown with dots under it, and it can be changed too.

import { LIMIT } from './limits.js'
import { isPercent, otherCurrency, readNumber } from './numbers.js'
import { $, MONTHS, about, count, currencyName, days, el, inside, list, money, percent, rounded, tidy, upper } from './format.js'

export const MONTH = 30.4375
const at = (object, path) => path.split('.').reduce((o, key) => o?.[key], object)
function put(object, path, value) {
  const keys = path.split('.'), last = keys.pop()
  keys.reduce((o, key) => (o[key] ??= {}), object)[last] = value
}
const sum = (items, key) => items.reduce((a, x) => a + (x[key] ?? 0), 0)

// ---- the kinds of number -----------------------------------------------------------------------------------

const KINDS = {
  money: { show: money, read: v => v, write: v => v, min: 0, max: 1e12 },
  worked: { show: rounded, read: v => v, write: v => v, min: 0, max: 1e12 },
  share: { show: percent, read: v => v * 100, write: v => v / 100, min: 0, max: 100, unit: '%' },
  days: { show: days, read: v => v, write: Math.round, min: 0, max: 365, whole: true, unit: 'days' },
  terms: { show: v => (v < 0 ? `${days(-v)} before` : v === 0 ? 'at once' : `${days(v)} later`), read: v => v, write: Math.round, min: -LIMIT.before, max: 365, whole: true, unit: 'days; with a minus, in advance' },
  months: { show: v => `${count(v)} months`, read: v => v, write: Math.round, min: 0, max: 600, whole: true, unit: 'months' }
}
/** A step a hand can feel: about one hundredth of the number, always round. */
function stepOf(kind, value) {
  if (kind !== 'money' && kind !== 'worked') return 1
  const ten = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(100, value))) - 2)
  return value / ten >= 500 ? ten * 5 : ten
}

/** Changes one number and keeps the rest true: the shares of the customers always add up to all the sales, and somebody always buys. */
export function change(company, context, path, value) {
  if (path.startsWith('context.')) { put(context, path.slice(8), value); return }
  if (path === 'sales_month') { company.revenue_per_day = value / MONTH; return }
  if (path === 'purchases') {
    if (!company.suppliers.length) company.suppliers.push({ id: 'suppliers', name: 'Suppliers', cost_rate: 0, paid_in_days: 30, stops_share: 0, buffer_days: 0, replace_days: 30 })
    const now = sum(company.suppliers, 'cost_rate')
    for (const s of company.suppliers) s.cost_rate = now ? s.cost_rate * value / now : value / company.suppliers.length
    return
  }
  if (path === 'line.drawn') company.line.limit = Math.max(company.line.limit, value)
  if (path === 'line.limit') value = Math.max(value, company.line.drawn)
  const customer = /^customers\.(\d+)\.share$/.exec(path)
  if (customer) {
    const me = company.customers[+customer[1]], share = Math.max(0, Math.min(1, value))
    if (!me.crowd && !company.customers.some(c => c.crowd && c !== me)) company.customers.push({ id: 'the_rest', name: 'Other customers', share: 0, pays_in_days: Math.max(0, me.pays_in_days), crowd: true })
    const others = company.customers.filter(c => c !== me), crowd = others.filter(c => c.crowd), rest = crowd.length ? crowd : others
    const fixed = sum(others.filter(c => !rest.includes(c)), 'share'), now = sum(rest, 'share')
    me.share = Math.min(share, 1 - fixed)
    const free = Math.max(0, 1 - me.share - fixed)
    for (const c of rest) c.share = now ? c.share * free / now : free / rest.length
    if (!rest.length) me.share = 1
    return
  }
  put(company, path, value)
}

/** The blow that says how much of the sales stops when nobody gave the figure. */
const DEPENDS = { 'context.systems_share': 'cyberattack', 'context.key_person_share': 'key_person', 'context.premises_share': 'premises_stop' }
const supposed = (app, path) => app.run?.library?.find(b => b.id === DEPENDS[path])
/** The value that is really simulated: the person's, else the one that the core filled in. `null` = not known yet. */
export function valueOf(app, path) {
  const { company, context } = app
  if (path === 'sales_month') return company.revenue_per_day * MONTH
  if (path === 'purchases') return sum(company.suppliers, 'cost_rate')
  const inContext = path.startsWith('context.'), own = inContext ? at(context, path.slice(8)) : at(company, path)
  if (own !== undefined && own !== null) return own
  if (path === 'context.owner_needs') return 0                                  // nobody said it: in a bad year all their pay stops, and that is a guess like the others
  if (DEPENDS[path]) return supposed(app, path)?.share?.typical ?? null
  return at(inContext ? app.run?.context : app.run?.company, inContext ? path.slice(8) : path) ?? null
}

// ---- where a number comes from --------------------------------------------------------------------------------

const ORIGIN_OF = { purchases: 'suppliers.0.cost_rate', sales_month: 'revenue_per_day' }
export function originOf(app, path) {
  if (path === 'purchases' && !app.origins?.purchases) { const guess = app.company.suppliers.map((_, i) => app.origins?.[`suppliers.${i}.cost_rate`]).find((o, i) => o?.from === 'typical' && app.company.suppliers[i].cost_rate > 0); if (guess) return { ...guess, note: 'only a part of it: the rest is what you said' } }
  const own = app.origins?.[path] ?? app.origins?.[ORIGIN_OF[path]]
  if (own) return own
  if (path === 'context.owner_needs' && !(at(app.context, 'owner_needs') >= 0) && !app.example) return { from: 'typical', source: 'nobody said it: we took nothing, so in a bad year all the pay of the owners stops', assumption: true }
  const filled = app.run?.filled?.find(f => f.field === path)
  if (filled) return { from: 'typical', source: filled.why, assumption: filled.assumption, publisher: filled.source ? `${filled.source.publisher}, ${filled.source.year}` : '' }
  const inContext = path.startsWith('context.'), given = inContext ? at(app.context, path.slice(8)) : at(app.company, path)
  if (DEPENDS[path] && (given === undefined || given === null)) { const b = supposed(app, path); return { from: 'typical', source: b?.assumptions[0] ?? 'the typical value of the library of blows', assumption: true } }
  return null
}
/** The source of a usual figure, without the formula it was worked out with: that is in the evidence. */
const short_ = source => { const s = upper(tidy(source)), cut = /^(.{12,120}?, (?:19|20)\d\d[^:]{0,12}): /.exec(s); return (cut ? `From ${cut[1]}` : s).replace(/\.?$/, '.') }
export function originWords(origin, example) {
  if (!origin) return example ? 'Invented, like the rest of this company.' : 'Worked out from your other numbers.'
  const note = origin.note ? ` (${origin.note})` : ''
  switch (origin.from) {
    case 'said': return `You said: «${origin.quote}»${note}`
    case 'file': return `From ${origin.file}, cell ${origin.cell}: «${origin.quote}»${note}`
    case 'form': return 'You wrote it in the form.'
    case 'history': return `The average of the ${origin.months} months of sales you gave.`
    case 'edited': return `Changed by you.${note}`
    case 'typical': return `${example ? 'Not given' : 'Our guess: the usual in your trade. Put yours'}. ${short_(origin.source)}${origin.publisher ? ` ${origin.publisher}.` : ''}${origin.assumption ? ' An assumption.' : ''}${note}`
    default: return ''
  }
}

// ---- one number in the text -----------------------------------------------------------------------------------

export function number(app, path, kind, name) {
  const K = KINDS[kind], origin = originOf(app, path), value = () => valueOf(app, path) ?? 0
  const node = el('span', { class: 'num', role: 'spinbutton', tabindex: '0', 'data-path': path, 'data-kind': kind, 'data-from': origin?.from ?? '', 'aria-label': name })
  const show = () => {
    const v = value()
    node.textContent = K.show(v)
    node.setAttribute('aria-valuenow', Math.round(K.read(v) * 100) / 100); node.setAttribute('aria-valuemin', K.min); node.setAttribute('aria-valuemax', K.max); node.setAttribute('aria-valuetext', K.show(v))
  }
  const least = path === 'sales_month' ? 1 : K.min
  const set = (shown, done) => {
    if (!Number.isFinite(shown)) { show(); return }
    const v = K.write(Math.max(least, Math.min(K.max, shown)))
    if (Math.abs(v - value()) < 1e-9 && !done) return
    change(app.company, app.context, path, v)
    app.origins = { ...app.origins, [path]: { from: 'edited' } }
    // what a correction changes is said beside the account: against the normal year before this number was touched, also while it is dragged
    if (app.touch?.path !== path) app.touch = { path, was: app.average }
    node.dataset.from = 'edited'
    show(); app.edited(done, path, v)
    // a share can take only what the others leave: it is said, never stored in silence
    if (done && Math.abs(value() - v) > 1e-6 && /share$/.test(path)) { quiet = performance.now() + 4000; const others = app.company.customers.filter((c, i) => !c.crowd && path !== `customers.${i}.share`); app.tellOrigin(name, K.show(value()), null, `The most it can be is ${K.show(value())}, because ${list(others.map(c => `${inside(c.name)} ${verb(c.name, 'buys', 'buy')} ${percent(c.share)}`))}.`) }
  }
  let quiet = 0                                              // what was just said about a wrong figure stays: the mouse is still on the number and the focus comes back to it
  const tell = () => performance.now() < quiet || app.tellOrigin(name, K.show(value()), originOf(app, path))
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
    const input = el('input', { inputmode: K.min < 0 ? 'text' : 'decimal', 'aria-label': `${name}${K.unit ? ', ' + K.unit : ''}` }), now = K.read(value())
    input.value = first ?? String(K.whole ? Math.round(now) : Math.round(now * 100) / 100)
    node.replaceChildren(input); input.focus()
    if (first === null) input.select()
    let over = false
    const end = keep => {
      if (over) return
      over = true
      const written = input.value.trim(), typed = readNumber(written)
      input.remove(); show()
      if (!keep || written === '') return
      // never another number in the place of the one that was written, nor in another currency
      const odd = isPercent(written) && kind !== 'share' ? 'is a percentage, and this is not' : otherCurrency(written, kind === 'money' || kind === 'worked' ? app.company.currency : 'none') ? (kind === 'money' || kind === 'worked' ? `is not in ${app.company.currency}, like the rest` : 'is money, and this is not') : null
      if (odd) { quiet = performance.now() + 1500; app.tellOrigin(name, K.show(value()), null, `«${written}» ${odd}, so nothing changed.`); return }
      if (Number.isNaN(typed) || typed < least || typed > K.max) { quiet = performance.now() + 1500; app.tellOrigin(name, K.show(value()), null, Number.isNaN(typed) ? `«${written}» cannot be read as a number, so nothing changed.` : `«${written}» is out of what this can be (from ${count(least)} to ${count(K.max)}), so nothing changed.`); return }
      if (Math.abs(typed - now) > 1e-9) set(typed, true)
      tell()
    }
    input.addEventListener('blur', () => end(true))
    input.addEventListener('pointerdown', e => e.stopPropagation())
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { end(e.key === 'Enter'); node.focus({ preventScroll: true }) } })
  }
  show()
  return node
}

// ---- the paragraph -------------------------------------------------------------------------------------------------

/** «The growers buy», «the hotel buys». */
export const many = name => /[^s]s$|people|men$/i.test(name.trim()) && /^(the|our|my|your|its|their|other|small|many|some|\d|one|two|three|four|five|six|seven|eight|nine|ten|[a-z]+ty) ?/i.test(name)      // «Marrow Books» is one company
const verb = (name, one, more) => (many(name) ? more : one)
/** The same sign is used by many countries. */
const ambiguous = code => ['MXN', 'CAD', 'AUD', 'NZD', 'COP', 'CLP', 'ARS', 'SGD', 'HKD', 'CNY'].includes(code)

function tale(app) {
  const c = app.company, n = (path, kind, name) => number(app, path, kind, name), known = path => valueOf(app, path) !== null, out = ['It sells ', n('sales_month', 'worked', 'Sales in a month'), ' a month. ']
  const named = c.customers.map((k, i) => ({ ...k, i })).filter(k => !k.crowd).sort((a, b) => b.share - a.share), crowd = c.customers.filter(k => k.crowd && k.share > .005)
  named.slice(0, 2).forEach((k, j) => {
    out.push(j ? ` ${upper(k.name)} ${verb(k.name, 'buys', 'buy')} ` : `${upper(k.name)} ${verb(k.name, 'buys', 'buy')} `, n(`customers.${k.i}.share`, 'share', `Share of the sales bought by ${inside(k.name)}`), j ? ` and ${verb(k.name, 'pays', 'pay')} ` : ` of that and ${verb(k.name, 'pays', 'pay')} `,
      n(`customers.${k.i}.pays_in_days`, 'terms', `When ${inside(k.name)} ${verb(k.name, 'pays', 'pay')}`), '.')
  })
  if (named.length > 2) out.push(` ${count(named.length - 2)} more ${named.length === 3 ? 'customer takes' : 'customers take'} ${percent(sum(named.slice(2), 'share'))}.`)
  if (!named.length) out.push('No customer is large: many small ones buy everything.')
  // a group with a name of its own keeps it: the ideas of the AI speak of «forty small customers»
  else if (crowd.length === 1) out.push(/^(the rest|others?\b|other customers)/i.test(crowd[0].name) ? ' The rest pay ' : ` ${upper(crowd[0].name)} ${verb(crowd[0].name, 'pays', 'pay')} `, n(`customers.${c.customers.indexOf(crowd[0])}.pays_in_days`, 'terms', 'When the others pay'), '.')
  else if (crowd.length) { const terms = Math.round(sum(crowd.map(k => ({ v: k.share * k.pays_in_days })), 'v') / sum(crowd, 'share')); out.push(terms > 3 ? ` The rest pay in about ${days(terms)}.` : terms < 0 ? ` The rest pay ${days(-terms)} before.` : ' The rest pay almost at once.') }
  const from = c.suppliers.map(s => inside(s.name))
  if (from.length) out.push(` ${from.length > 3 ? 'Its suppliers' : upper(list(from))} ${from.length > 1 || many(from[0]) ? 'take' : 'takes'} `, n('purchases', 'share', 'Purchases as a share of sales'), ' of every sale')
  // a cost larger than the rent is not left in a closed list: with the figures of this paragraph the year has to add up
  if (valueOf(app, 'other_variable_rate') > 0) out.push(from.length ? ', and other costs of each sale ' : ' Other costs take ', n('other_variable_rate', 'share', 'Other costs of each sale: cards, delivery, commissions, energy'), from.length ? '.' : ' of every sale.')
  else if (from.length) out.push('.')
  out.push(' Each month go ', n('payroll_month', 'money', 'Wages in a month, with social security and taxes'), ' in wages, ', n('rent_month', 'money', 'Rent in a month'), ' in rent, ', n('other_fixed_month', 'money', 'Other bills in a month'), ' in other bills')
  if (c.loans.length) out.push(', ', n('loans.0.payment_month', 'money', 'Loan payment in a month'), c.loans.length > 1 ? ` for the first of ${count(c.loans.length)} loans` : ' for a loan')
  out.push(' and ', n('owner_month', 'money', 'What the owner takes in a month'), ' for the owner.')
  if (known('tax_month')) out.push(' Tax on profits takes ', n('tax_month', 'money', 'Tax on profits in a month'), ' a month', ...(known('context.equipment_year') ? [' and machines and vehicles ', n('context.equipment_year', 'money', 'Machines, vehicles and works bought in a year'), ' a year.'] : ['.']))
  out.push(' It has ', n('cash', 'money', 'Cash today'), ' in the bank')
  if (c.line.limit > 0) out.push(' and a credit line of ', n('line.limit', 'money', 'Limit of the credit line'), ', ', n('line.drawn', 'money', 'Part of the credit line already used'), ' of it in use.')
  else out.push(' and no credit line.')
  // the stop goes with its number to the next line, and never alone
  for (let i = out.length - 1; i > 0; i--) if (typeof out[i] === 'string' && /^[.,]/.test(out[i]) && typeof out[i - 1] !== 'string') { const stop = out[i][0]; out[i] = out[i].slice(1); out[i - 1] = el('span', { class: 'whole' }, out[i - 1], stop) }
  return el('p', { class: 'tale' }, out)
}

/** Who buys, as one bar. */
function split(c) {
  const parts = [...c.customers].filter(k => k.share > .001).sort((a, b) => a.crowd - b.crowd || b.share - a.share), shown = parts.slice(0, 4), others = sum(parts.slice(4), 'share')
  if (others) shown.push({ name: 'Others', share: others, pays_in_days: null })
  const terms = v => (v === null ? '' : v < 0 ? `${days(-v)} before` : v ? `in ${days(v)}` : 'at once')
  return el('div', { class: 'split' },
    el('div', { class: 'bars', 'aria-hidden': 'true' }, shown.map(k => el('i', { style: { flex: String(Math.max(.01, k.share)) } }))),
    el('div', { class: 'names' }, shown.map(k => el('span', { style: { flex: String(Math.max(.01, k.share)) } }, el('b', {}, `${k.name} ${percent(k.share)}`), terms(k.pays_in_days)))))
}

/** What it cannot do without, largest first. */
function depends(app) {
  const c = app.company, own = path => ({ v: valueOf(app, path), guess: originOf(app, path)?.from === 'typical' }), rows = [
    ['Its premises', own('context.premises_share')], ['Its computers', own('context.systems_share')], ['One key person', own('context.key_person_share')],
    ...c.suppliers.map((s, i) => [s.name, own(`suppliers.${i}.stops_share`)]), ...(app.context.channels ?? []).map(k => [k.name, { v: k.share }])
  ].filter(r => r[1].v >= .05).sort((a, b) => b[1].v - a[1].v).slice(0, 5)
  if (!rows.length) return null
  return [el('h3', {}, 'It depends on', el('em', {}, 'sales that stop without it, each one alone')), el('div', {}, rows.map(([name, { v, guess }]) => el('div', { class: 'measure' }, el('span', { class: guess ? 'guess' : '' }, name), el('i', { style: { '--w': v * 100 + '%' } }), el('b', {}, percent(v)))))]
}

/** The rest of its numbers, one by one. Those that nobody gave have dots. */
function every(app) {
  const c = app.company, row = (name, path, kind) => (valueOf(app, path) === null ? null : el('div', { class: 'r' }, el('span', {}, name), number(app, path, kind, name)))
  const rows = [
    ...c.customers.flatMap((k, i) => (k.crowd ? [row(`${k.name}: when they pay`, `customers.${i}.pays_in_days`, 'terms')]
      : [...(i < 2 ? [] : [row(`${k.name}: share of sales`, `customers.${i}.share`, 'share'), row(`${k.name}: when it pays`, `customers.${i}.pays_in_days`, 'terms')]), row(`If ${inside(k.name)} ${verb(k.name, 'leaves', 'leave')}, wages that stop too`, `customers.${i}.payroll_share`, 'share')])),
    ...c.suppliers.flatMap((s, i) => [row(`${s.name}: share of each sale`, `suppliers.${i}.cost_rate`, 'share'), row(`${s.name}: when you pay`, `suppliers.${i}.paid_in_days`, 'terms'), row(`${s.name}: days of stock bought ahead`, `suppliers.${i}.stock_days`, 'days'), row(`${s.name}: sales that stop without them`, `suppliers.${i}.stops_share`, 'share'), row(`${s.name}: days to replace them`, `suppliers.${i}.replace_days`, 'days')]),
    valueOf(app, 'other_variable_rate') > 0 ? null : row('Other costs of each sale', 'other_variable_rate', 'share'), row('When sales rise, how much of the rise the wages and bills follow', 'grow_costs', 'share'),
    row('Taxes already collected and still owed today', 'context.taxes_owed', 'money'),
    row('Sales that need the premises', 'context.premises_share', 'share'), row('Sales that need the computers', 'context.systems_share', 'share'), row('Sales that need one key person', 'context.key_person_share', 'share'),
    ...c.loans.flatMap((l, i) => [i ? row(`Loan ${i + 1}: payment in a month`, `loans.${i}.payment_month`, 'money') : null, row(c.loans.length > 1 ? `Loan ${i + 1}: months left` : 'Loan: months left', `loans.${i}.months_left`, 'months')]),
    c.line.limit > 0 ? null : row('Limit of a credit line', 'line.limit', 'money'), c.line.limit > 0 ? row('Yearly interest of the credit line', 'line.rate_year', 'share') : null,      // without a line it changes nothing: the price of a new one is in step 4
    c.owner_month > 0 ? row('Of what the owners take, what they need to live', 'context.owner_needs', 'money') : null,
    row('Wages that can be cut in a bad year', 'can_cut.payroll', 'share'), row('Other bills that can be cut', 'can_cut.other', 'share'), row('Time to decide it and do it', 'can_cut.lag_days', 'days')
  ].filter(Boolean)
  return el('details', { class: 'all', id: 'others' }, el('summary', {}, 'All its other numbers'), el('p', { class: 'small' }, 'Dots under a number: nobody gave it, it is our guess. Correct it.'), el('div', { class: 'every' }, rows))
}

/** Every figure that goes in, in words, and whether somebody gave it. */
export function figuresOf(app) {
  const c = app.company, out = [], add = (name, path, kind) => { const v = valueOf(app, path); if (v !== null && !(v === 0 && /stock_days|stops_share/.test(path))) out.push({ name, value: KINDS[kind].show(v), guess: originOf(app, path)?.from === 'typical' }) }
  add('Sales in a month', 'sales_month', 'worked')
  c.customers.forEach((k, i) => { add(`${k.name}: share of sales`, `customers.${i}.share`, 'share'); add(`${k.name}: when ${many(k.name) ? 'they pay' : 'it pays'}`, `customers.${i}.pays_in_days`, 'terms') })
  c.suppliers.forEach((s, i) => { add(`${s.name}: share of each sale`, `suppliers.${i}.cost_rate`, 'share'); add(`${s.name}: when you pay`, `suppliers.${i}.paid_in_days`, 'terms'); add(`${s.name}: stock, in days`, `suppliers.${i}.stock_days`, 'days'); add(`${s.name}: sales that stop without them`, `suppliers.${i}.stops_share`, 'share'); add(`${s.name}: days to replace them`, `suppliers.${i}.replace_days`, 'days') })
  for (const [name, path, kind] of [['Other costs of each sale', 'other_variable_rate', 'share'], ['Wages in a month', 'payroll_month', 'money'], ['Rent in a month', 'rent_month', 'money'], ['Other bills in a month', 'other_fixed_month', 'money'], ['For the owners, in a month', 'owner_month', 'money'], ['Tax on profits in a month', 'tax_month', 'money'], ['Machines and works in a year', 'context.equipment_year', 'money'], ['Cash today', 'cash', 'money'], ['Credit line: limit', 'line.limit', 'money'], ['Credit line: used', 'line.drawn', 'money'], ['Its interest in a year', 'line.rate_year', 'share']]) add(tidy(name), path, kind)
  c.loans.forEach((l, i) => { add(c.loans.length > 1 ? `Loan ${i + 1}: payment in a month` : 'Loan: payment in a month', `loans.${i}.payment_month`, 'money'); add(c.loans.length > 1 ? `Loan ${i + 1}: months left` : 'Loan: months left', `loans.${i}.months_left`, 'months') })
  for (const [name, path, kind] of [['Of that, what they need to live', 'context.owner_needs', 'money'], ['Extra pay in December', 'context.extra_pay', 'money'], ['Taxes collected, still owed', 'context.taxes_owed', 'money'], ['Sales that need the premises', 'context.premises_share', 'share'], ['Sales that need the computers', 'context.systems_share', 'share'], ['Sales that need one key person', 'context.key_person_share', 'share'], ['Wages that can be cut', 'can_cut.payroll', 'share'], ['Other bills that can be cut', 'can_cut.other', 'share'], ['Days to decide it and do it', 'can_cut.lag_days', 'days']]) add(name, path, kind)
  return out
}

/** The account of a normal year, in lines that add up, down to what is in the bank at its end. */
function account(app) {
  const now = app.result.average ?? app.average, a = now?.accounts, box = (...x) => el('div', { class: 'account', id: 'match' }, ...x)
  if (!a) return box()
  const rows = a.lines?.map(l => ({ name: l.label, value: l.year })) ?? [['Sales', a.sales], ['Goods and materials', -a.purchases], ['Wages', -a.wages], ['Rent, bills, other costs', -a.other_costs], ['Loans and their interest', -(a.sales - a.purchases - a.wages - a.other_costs - a.tax - a.equipment - a.owner - a.left)], ['Machines and works', -a.equipment], ['Tax on profits', -a.tax], ['For the owner', -a.owner], ['Left at the end', a.left]].filter(([, v], i) => !i || Math.abs(v) >= 1).map(([name, value]) => ({ name, value }))
  // without a balance nobody has said the interest of a loan, and it is not taken off
  const last = rows.at(-1), said = !app.example && !app.invented ? ' Does it match your last accounts? If not, correct the number that is wrong.' : '', loans = app.company.loans.filter(l => l.payment_month > 0), unsaid = loans.some(l => l.balance >= .995 * l.payment_month * l.months_left), borrowed = !loans.length ? '' : unsaid ? ` and before the payments of ${app.example ? 'its' : 'your'} ${loans.length > 1 ? 'loans' : 'loan'}` : ' and before paying back what it borrowed', bank = now.bank
  return box(el('h3', {}, app.example ? 'What a normal year leaves' : 'Your normal year, if this is right'),
    el('div', { class: 'sums' }, rows.map((r, i) => el('p', { class: r === last ? 'total' : '' }, el('span', {}, r.name), el('b', {}, i && r.value > 0 && r !== last ? `+${money(r.value)}` : money(r.value))))),
    // from what is left to what there is in the bank: every step has its name, and they add up to the unit
    now.to_bank ? el('div', { class: 'sums bridge_', id: 'toBank' }, now.to_bank.cuts ? el('p', { class: 'small cuts' }, 'Costs were cut in this normal year: without that it would run short.') : null, now.to_bank.lines.slice(1).map(l => el('p', {}, el('span', {}, tidy(l.label)), el('b', {}, `${l.amount > 0 ? '+' : ''}${money(l.amount)}`))), el('p', { class: 'total' }, el('span', {}, `In the bank: ${money(now.to_bank.start)} today, a year later`), el('b', {}, money(now.to_bank.end))))
      : bank ? el('p', { class: 'small' }, `In the bank: ${money(bank.start)} today, ${money(bank.end)} a year later.`) : null,
    app.touch?.was && app.whatChanged && !app.rough ? el('p', { class: 'small changed_', id: 'changed', role: 'status' }, tidy(app.whatChanged(app.touch.was, now, app.touch.path, undefined, app.company.currency).text)) : null,
    now.line_text ? el('details', { class: 'all', id: 'lineText' }, el('summary', {}, 'Why the line of the chart ends somewhere else'), el('div', { class: 'in' }, el('p', {}, tidy(now.line_text)))) : null, Number.isFinite(a.profit) ? el('p', { class: 'small', id: 'profit' }, `Before tax${borrowed} it ${a.profit < 0 ? 'loses' : 'earns'} about ${about(Math.abs(a.profit))} a year.${said}`) : null)
}
/** What the months that were pasted say: whether they rise so evenly that it can be growth, and whether they add up to the normal month that is used. */
export function drawGrowth(app) {
  const box = $('growth')
  if (!box) return
  // the sales of a month can have changed since the months were given
  if (app.history && app.growthOf) app.growth = app.growthOf(app.history, app.company)
  const g = app.growth, season = app.options.season
  const apart = g && g.total > 0 ? g.normal / g.total - 1 : 0
  box.className = g?.rises && !season ? 'check must' : g ? 'check' : ''
  box.replaceChildren(...(!g ? [] : [
    g.rises ? el('p', {}, `Your sales go up about ${percent(g.per_month)} each month. This page reads twelve months as a season and does not simulate growth: if you are growing, its answer does not hold for you, because it does not count the money that growth ties up.`) : null,
    g.rises && !season ? el('div', { class: 'row' }, el('button', { class: 'plain', id: 'isSeason', onclick: () => app.isSeason() }, 'It is my season'), el('button', { class: 'quiet', id: 'noMonths', onclick: () => app.useHistory(undefined) }, 'Take the months out')) : null,
    el('p', { class: 'small' }, Math.abs(apart) > .02 ? `Your months add up to ${money(Math.round(g.total))} a year. The normal month of this page comes to ${money(Math.round(g.normal))}: ${percent(Math.abs(apart))} ${apart > 0 ? 'more' : 'less'}. If your months are right, correct the sales of a month.` : `Your months and the normal month of this page agree: about ${money(Math.round(g.normal))} a year.`)
  ].filter(Boolean)))
}
/** Two taps instead of the season of others. Until somebody says it, the one that we took is written there, marked. */
function taps(app, best, worst, flat) {
  const said = app.monthsSaid?.() ?? [0, 0, false]
  if (!said[2]) return el('p', { class: 'small' }, flat ? 'We took the same sales every month.' : `We took ${best} as the best month and ${worst} as the weakest.`)
  const pick = (id, name, now, guess) => { const s = el('select', { id, 'aria-label': name, class: now ? '' : 'unsure', onchange: () => app.nameMonths(+$('bestMonth').value, +$('worstMonth').value) }, el('option', { value: '0' }, flat ? 'All the same?' : `${guess}?`), MONTHS.map((m, i) => el('option', { value: String(i + 1) }, m))); s.value = String(now); return el('label', {}, el('span', {}, name), s) }
  return [pick('bestMonth', 'Your best month', said[0], best), pick('worstMonth', 'Your weakest month', said[1], worst)]
}
/** The twelve months as they are simulated: whose they are is always said. */
function season(app) {
  const all = app.run?.company?.season ?? app.company.season, own = app.history || app.monthsSaid?.().slice(0, 2).some(Boolean) ? 'yours' : app.example || app.invented ? '' : 'our guess'
  if (!all?.length) return el('div', { id: 'season' })
  const mean = all.reduce((x, v) => x + v, 0) / 12, top = Math.max(...all), flat = Math.max(...all.map(v => Math.abs(v - mean))) < mean * .03, best = MONTHS[all.indexOf(top)], worst = MONTHS[all.indexOf(Math.min(...all))]
  return el('div', { id: 'season' }, el('h3', {}, 'Its season', own ? el('em', { class: own === 'yours' ? '' : 'guess' }, own) : null),
    el('div', { class: 'months', role: 'img', 'aria-label': flat ? 'The same sales every month' : `Best month, ${best}. Weakest, ${worst}.` }, all.map((v, m) => el('span', { title: `${MONTHS[m]}: ${percent(v / mean)} of a normal month` }, el('i', { style: { height: `${Math.max(3, Math.round(v / top * 34))}px` } }), MONTHS[m][0]))),
    own === 'our guess' ? el('div', { class: 'every twoTaps' }, taps(app, best, worst, flat), el('p', { class: 'small' }, el('button', { class: 'quiet', id: 'giveMonths', onclick: () => app.giveMonths?.() }, 'Or give your twelve months'))) : null)
}

/** What an ordinary month leaves: the first thing to look at when it runs out of cash with no blow. */
export function month(app) {
  const a = app.result.average?.accounts
  if (!a) return null
  const rows = [['Sales', a.sales], ['Purchases', -a.purchases], ['Wages', -a.wages], ['Rent, bills and other costs', -a.other_costs], ['Loan payments and interest', -(a.sales - a.purchases - a.wages - a.other_costs - a.tax - a.equipment - a.owner - a.left)], ['Tax on profits', -a.tax], ['Machines and works', -a.equipment], ['For the owner', -a.owner]].map(([name, v]) => [name, v / 12]).filter(r => Math.abs(r[1]) >= 1)
  const left = a.left / 12
  return el('div', { class: 'month' }, el('h3', {}, 'An average month of the year'), rows.map(([name, v]) => el('p', {}, el('span', {}, name), el('b', {}, money(v)))), el('p', { class: left < 0 ? 'left bad' : 'left' }, el('span', {}, left < 0 ? 'Missing, on average, in a month' : 'Left, on average, in a month'), el('b', {}, money(left))))
}

const shapeOf = app => [app.company.customers.filter(c => c.share > .005).length, app.company.line.limit > 0, app.company.loans.length, valueOf(app, 'tax_month') === null, valueOf(app, 'other_variable_rate') > 0].join()
export function drawCompany(app) {
  const panel = $('p1'), open = [...panel.querySelectorAll('details[open]')].map(d => d.id)
  const pick = el('div', { class: 'which', role: 'group', 'aria-label': 'Company' },
    app.core.examples.map(x => el('button', { 'aria-pressed': String(app.example === x.id), onclick: () => app.choose(x) }, x.tab ?? x.company.name)),
    app.own ? el('button', { 'aria-pressed': String(!app.example), onclick: () => app.choose(app.own) }, 'My company') : null,
    app.example ? null : el('button', { class: 'mine', onclick: () => app.openOwn() }, app.own ? 'Change it' : 'Use your company'))
  const place = app.about ? `${app.about.line}. ${app.about.place}.${ambiguous(app.company.currency) ? ` In ${currencyName()}.` : ''}` : `${app.invented === 'print-shop' ? 'An invented example. ' : app.invented ? 'An invented example that somebody changed. ' : ''}In ${currencyName()}.`
  const more = [split(app.company), ...(depends(app) ?? [])]
  panel.replaceChildren(pick, el('h2', {}, app.example ? el('small', {}, 'Example: ') : '', app.company.name), el('p', { class: 'where' }, place), tale(app), el('p', { class: app.example ? 'origin one' : 'origin', id: 'origin' }), el('div', { id: 'growth' }), ...(app.example ? [] : [el('div', { id: 'question' })]), account(app), season(app),
    el('details', { class: 'all', id: 'buyers' }, el('summary', {}, 'Who buys, and what it depends on'), more), every(app))
  panel.shape = shapeOf(app)
  for (const id of open) if (id && $(id)) $(id).open = true
  app.tellOrigin(); drawGrowth(app)
}
/** After a change only the parts that draw it are made again; the paragraph stays, so that the hand does not lose the number. */
export function refreshCompany(app) {
  const panel = $('p1')
  if (app.typing) return
  // a customer that takes everything leaves nobody else, and a credit line that appears needs its own words: then the paragraph is told again
  if (panel.shape !== undefined && panel.shape !== shapeOf(app) && !panel.querySelector('.num.on, .num input')) { app.redrawCompany(); return }
  panel.querySelector('.split')?.replaceWith(split(app.company))
  $('match')?.replaceWith(account(app))
  $('season')?.replaceWith(season(app)); drawGrowth(app)
  for (const node of panel.querySelectorAll('.num')) {
    if (node.classList.contains('on') || node.firstElementChild || node === document.activeElement) continue
    node.textContent = KINDS[node.dataset.kind].show(valueOf(app, node.dataset.path) ?? 0)
    node.dataset.from = originOf(app, node.dataset.path)?.from ?? ''
  }
}
