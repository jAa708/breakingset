// What the small reader of the browser filled in, line by line, before any of it is used. In its sealed exam it was right in 80 of every 100 and put some figures in
// the wrong place: so the trade and the total sales are always asked, with nothing chosen, each loan has to be confirmed, each name can change sides, and every line
// has the words it comes from and one click to take it out.
import { count, el, list, upper, word } from './format.js'
import { MONTH } from './company.js'

const UNIT = { day: ' a day', week: ' a week', month: ' a month', quarter: ' a quarter', year: ' a year', percent: '%', days: ' days', months: ' months', times: ' times', money: '' }
/** «62,000 a month», «33%», «60 days». */
export const figure = n => `${Number.isInteger(n.v) ? count(n.v) : +n.v.toFixed(2)}${UNIT[n.unit] ?? ''}`
const SINGLE = {
  cash: 'Cash in the bank', payroll: 'Wages', rent: 'Rent', other_fixed: 'Other bills', owner: 'For the owners', purchases: 'Everything it buys', 'line.limit': 'Credit line: its limit', 'line.drawn': 'Credit line: used', 'line.rate': 'Credit line: interest',
  'small_customers.amount': 'Its small customers', 'small_customers.pays_in': 'When the small ones pay', systems_share: 'Sales that stop without computers', premises_share: 'Sales that need the premises', 'key_person.share': 'Sales that depend on one person', 'key_person.replace_in': 'Time to replace that person'
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o), isNum = n => n && typeof n === 'object' && Number.isFinite(n.v)

/** Every line that the reader filled in: { id, kind, label, value, quotes }. kind: single · party (buys from us, or we from it) · loan. The sales and the trade are not here: they are asked. */
export function linesOf({ draft }) {
  const out = [], say = (parts, of) => parts.filter(([, n]) => isNum(n)).map(([words, n]) => words.replace('{}', figure(n))).join(', ') || of, quotes = (...all) => [...new Set(all.filter(isNum).map(n => n.quote).filter(Boolean))]
  draft.customers.forEach((k, i) => out.push({ id: `customers.${i}`, kind: 'party', side: 'buys', label: k.name, value: say([['{} of what it sells', k.amount], ['pays in {}', k.pays_in]], 'no figure'), quotes: quotes(k.amount, k.pays_in) }))
  draft.suppliers.forEach((k, i) => out.push({ id: `suppliers.${i}`, kind: 'party', side: 'sells', label: k.name, value: say([['{}', k.amount], ['paid in {}', k.paid_in], ['replaced in {}', k.replace_in]], 'no figure'), quotes: quotes(k.amount, k.paid_in, k.replace_in) }))
  draft.loans.forEach((k, i) => out.push({ id: `loans.${i}`, kind: 'loan', label: k.name || 'A payment', short: isNum(k.payment) ? count(k.payment.v) : isNum(k.balance) ? count(k.balance.v) : 'payment', value: say([['{}', k.payment], ['{} left', k.months_left], ['{} still owed', k.balance]], 'no figure'), quotes: quotes(k.payment, k.months_left, k.balance) }))
  for (const [id, label] of Object.entries(SINGLE)) { const n = at(draft, id); if (isNum(n)) out.push({ id, kind: 'single', label, value: figure(n), quotes: quotes(n) }) }
  draft.channels.forEach((k, i) => out.push({ id: `channels.${i}`, kind: 'single', label: `Sells through ${k.name}`, value: say([['{}', k.share]], ''), quotes: quotes(k.share) }))
  for (const [id, label] of [['best_months', 'Best months'], ['worst_months', 'Worst months']]) if (draft[id]?.length) out.push({ id, kind: 'single', label, value: draft[id].map(m => MONTHS[m - 1]).join(', '), quotes: [] })
  draft.existing_protections.forEach((k, i) => out.push({ id: `existing_protections.${i}`, kind: 'single', label: 'It already has', value: k.id.replaceAll('_', ' '), quotes: [k.quote] }))
  return out
}

/** What a trade calls itself. It is looked for only where the owner says what they are («We are a small bakery in Leeds»), so that a hotel that buys from them is not taken for them. */
const TRADES = {
  food: /\b(?:baker(?:y|ies|s)?|restaurants?|caf[eé]s?|coffee (?:shops?|house)|bars?|pubs?|kitchens?|catering|caterers?|pizzeria|panader[ií]a|restaurante|cafeter[ií]a)\b/i, manufacturing: /\b(?:workshops?|factor(?:y|ies)|manufactur\w+|print(?:ing)? (?:shop|house)|printers?|f[aá]brica|imprenta)\b/i,
  construction: /\b(?:construction|builders?|roof(?:ers?|ing)|plumb(?:ers?|ing)|electricians?|constructora)\b/i, transport: /\b(?:haul(?:iers?|age)|transport(?:es)?|truck(?:ing|ers?)|couriers?|freight|warehous\w+)\b/i, 'health services': /\b(?:clinics?|dentists?|dental|physiotherap\w+|cl[ií]nica)\b/i,
  education: /\b(?:schools?|academy|academies|kindergarten|tutor(?:s|ing)|colegio|academia)\b/i, tourism: /\b(?:hotels?|hostels?|guest ?houses?|travel agency|campsite|hostal)\b/i, farming: /\b(?:farms?|farmers?|orchards?|vineyards?|granja|finca)\b/i, software: /\b(?:software|web (?:agency|studio)|app developers?)\b/i,
  'professional services': /\b(?:consultan(?:cy|ts?)|consulting|accountan(?:cy|ts?)|law firm|lawyers?|architects?|notary|consultor[ií]a)\b/i, repairs: /\b(?:repair(?:s| shop)?|garage|mechanics?|taller)\b/i, retail: /\b(?:shops?|stores?|boutiques?|grocer(?:s|y)|florists?|tienda)\b/i
}
const COINS = [['GBP', /£|\bpounds?\b|\bsterling\b/i], ['EUR', /€|\beuros?\b/i], ['USD', /\bUS ?\$|\bUS dollars?\b/i]]
/** The trade and the currency that the words name, to be proposed and never chosen: { id, said }, or null when there is none, or more than one. */
export function selfSaid(words, sectors, currencies) {
  const self = /(?:\bwe are|\bwe're|\bwe run|\bwe own|\bi run|\bi own|\bi have|\bi am|\bi'm|\bsomos|\btenemos|\btengo|\bsoy)\s+([^.;\n]{0,70})/i.exec(words ?? '')?.[1]?.split(/,| (?:that|which|who|and we|in) /)[0] ?? ''
  const trades = Object.entries(TRADES).map(([id, re]) => ({ id, said: re.exec(self)?.[0] })).filter(x => x.said && sectors.some(s => s.id === x.id)), own = trades.length > 1 ? trades.filter(x => x.id !== 'retail') : trades
  const coins = [...COINS.map(([id, re]) => ({ id, said: re.exec(words ?? '')?.[0] })), ...currencies.map(id => ({ id, said: new RegExp(`\\b${id}\\b`).exec(words ?? '')?.[0] }))].filter((x, i, all) => x.said && currencies.includes(x.id) && all.findIndex(y => y.id === x.id && y.said) === i)
  return { trade: own.length === 1 ? own[0] : null, coin: coins.length === 1 ? coins[0] : null }
}
/** Machines and vehicles have their own line in the company, of a year, and the list of the small reader has no place for them: without it a van would be counted twice, once as a bill and once as our guess. */
const YEARLY = 'equipment', yearly = (left, chosen) => { const all = left.filter(x => chosen[x.id]?.as === YEARLY); return all.length ? { v: Math.round(all.reduce((s, x) => { const p = chosen[x.id].period; return s + 12 * (p === 'fortnight' ? x.v * x.fortnights / 12 : monthOf({ v: x.v, unit: p }, 0)) }, 0)), quote: [...new Set(all.map(x => x.sentence))].join('» + «') } : null }
const OVER = { other_fixed: 'my other bills', payroll: 'the wages', rent: 'my rent', owner: 'what I take for myself', cash: 'the cash that I have' }
/** How often a figure comes: money of a company does not go in without it. */
const EVERY = { day: 'a day', week: 'a week', fortnight: 'every two weeks', month: 'a month', quarter: 'a quarter', year: 'a year' }
/** What can be on two lines of the same words: both count. Of the days of somebody, or of a part of the sales, only one can be true. */
const ADDS = ['payroll', 'rent', 'other_fixed', 'owner', 'cash', 'line.limit', 'people'], ONE = /(?:pays_in|paid_in|replace_in|months_left|balance|small_customers\.amount|premises_share|systems_share|key_person\.share)$/
const LISTS = { customer: ['customers', 'amount', 'A customer'], supplier: ['suppliers', 'amount', 'A supplier'], channel: ['channels', 'share', 'A place where it sells'], loan: ['loans', 'payment', 'Loan'] }
const same_ = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
/** An amount for a month: a percentage is of the sales. */
const monthOf = (n, sales) => (n.unit === 'percent' ? n.v / 100 * sales : n.v * ({ day: MONTH, week: MONTH / 7, quarter: 1 / 3, year: 1 / 12 }[n.unit] ?? 1))
/** Two amounts of the same line, with the words of both. */
export function both(a, b, sales = 0) {
  const quote = [a.quote, b.quote].filter((q, i, all) => q && all.indexOf(q) === i).join('» + «')
  return a.unit === b.unit ? { ...a, v: a.v + b.v, quote } : { v: monthOf(a, sales) + monthOf(b, sales), unit: 'month', quote }
}
/** Every figure where the person put it. `place` writes one in each line, so the second one that goes to the same line would take the place of the first without a word: here they add up. `sales`: of a month. */
export function placeAll(read, left, choices, place, sales = 0, lines = {}) {
  const from = { ...read, draft: structuredClone(read.draft), evidence: { ...read.evidence } }, chosen = { ...choices }, kept = { ...lines }, more = [], taken = new Map(), sent = new Map(), names = new Set()
  const empty = () => ({ draft: { customers: [], suppliers: [], channels: [], loans: [] }, evidence: {} })
  for (const list of ['customers', 'suppliers', 'channels', 'loans']) (from.draft[list] ?? []).forEach((x, i) => { if (x.name) { names.add(`${list}:${same_(x.name)}`); if (x.amount ?? x.share ?? x.payment) taken.set(`${list}:${same_(x.name)}`, `${list}.${i}`) } })
  for (const x of left) {
    const c = chosen[x.id], as = c?.as; if (!as || as === 'out' || x.v === null) continue
    if (ADDS.includes(as)) {
      // a line that was taken out does not come back with the new figure
      if (kept[as]?.out) { const [a, b] = as.split('.'); if (b) delete from.draft[a]?.[b]; else delete from.draft[a]; delete from.evidence[as]; kept[as] = { ...kept[as], out: false } }
      if (taken.has(as) || at(from.draft, as) || (as === 'people' && from.people)) { more.push([as, x]); delete chosen[x.id] } else taken.set(as, x.id)
      continue
    }
    const kind = LISTS[as]; if (!kind) continue
    const [list, , nobody] = kind, said = c.name?.trim() || x.name || '', key = name => `${list}:${same_(name)}`
    if (as === 'loan' || !said) {                                          // two loans are two loans, and two customers without a name are two customers
      let name = said || (as === 'loan' ? '' : nobody); for (let n = 2; name && names.has(key(name)); n++) name = `${said || nobody} ${n}`
      if (name) names.add(key(name)); chosen[x.id] = { ...c, name }
    } else if (taken.has(key(said))) { more.push([kind, x, taken.get(key(said))]); delete chosen[x.id]; sent.set(x.id, taken.get(key(said))) }
    else { taken.set(key(said), x.id); names.add(key(said)) }
  }
  // the days that were given to a figure that is now part of another line go to that line
  for (const [id, c] of Object.entries(chosen)) { const [, of, key] = /^(left\.\d+)\.(\w+)$/.exec(c?.as ?? '') ?? []; if (sent.has(of)) chosen[id] = { ...c, as: `${sent.get(of)}.${key}` } }
  const got = place(from, left, chosen), { draft } = got
  for (const [where, x, of] of more) {
    const alone = place(empty(), left, { [x.id]: choices[x.id] })
    if (where === 'people') { got.people = { v: (got.people?.v ?? 0) + x.v, quote: [got.people?.quote, x.sentence].filter(Boolean).join('» + «') }; continue }
    if (typeof where === 'string') { const parts = where.split('.'), key = parts.pop(), o = parts.reduce((o, k) => o[k], draft); o[key] = both(o[key], at(alone.draft, where), sales); continue }
    const [list, key] = where, name = of.startsWith('left.') ? same_(choices[of]?.name?.trim() || left.find(y => y.id === of).name) : same_(draft[list][+of.split('.')[1]].name), row = draft[list].find(r => same_(r.name) === name)
    row[key] = both(row[key], alone.draft[list][0][key], sales)
  }
  return { read: got, lines: kept }
}
const fill = (text, o) => text.replace(/\{(\w+)\}/g, (all, k) => o[k] ?? all)
/** The reading as the person leaves it: { read, answers }. `said`: { sector, currency, sales: { v, quote } (of a month), lines: { id: { out, side, name } } }. Whoever changes sides takes its figures and the words they come from. */
export function applyReview(read, said) {
  const { draft: was } = read, of = id => said.lines[id] ?? {}, moved = new Map(), draft = structuredClone(was)
  for (const list of ['customers', 'suppliers', 'loans', 'channels', 'existing_protections']) draft[list] = []
  draft.sector = said.sector; draft.currency = said.currency || was.currency
  if (!draft.sector) delete draft.sector
  if (!draft.currency) delete draft.currency
  // the sales are the ones that the person confirmed, never the ones that were read
  delete draft.sales; moved.set('sales', null)
  const named = (x, line) => line.name?.trim() || x.name
  const party = (x, from, line, side, terms) => {
    const list = side === 'buys' ? 'customers' : 'suppliers', term = side === 'buys' ? 'pays_in' : 'paid_in', to = `${list}.${draft[list].length}`, { pays_in, paid_in, ...rest } = x
    if (side === 'buys') { delete rest.only_source; delete rest.replace_in; delete rest.what }
    draft[list].push({ ...rest, name: named(x, line), ...((pays_in ?? paid_in) ? { [term]: pays_in ?? paid_in } : {}) })
    moved.set(from, null); for (const k of ['amount', 'replace_in', 'only_source']) if (k in draft[list].at(-1)) moved.set(`${from}.${k}`, `${to}.${k}`)
    moved.set(`${from}.${terms}`, `${to}.${term}`)
  }
  // a place where it sells, and not somebody who buys
  const through = (x, id) => { const to = `channels.${draft.channels.length}`; draft.channels.push({ name: named(x, of(id)), ...((x.share ?? x.amount) && { share: x.share ?? x.amount }) }); moved.set(id, to); moved.set(`${id}.amount`, `${to}.share`) }
  was.customers.forEach((x, i) => { const id = `customers.${i}`, line = of(id); if (line.out) moved.set(id, null); else if (line.side === 'through') through(x, id); else party(x, id, line, line.side ?? 'buys', 'pays_in') })
  was.suppliers.forEach((x, i) => { const id = `suppliers.${i}`, line = of(id); if (line.out) moved.set(id, null); else if (line.side === 'through') through(x, id); else party(x, id, line, line.side ?? 'sells', 'paid_in') })
  for (const id of Object.keys(SINGLE)) if (of(id).out && at(draft, id)) { const [a, b] = id.split('.'); if (b) delete draft[a][b]; else delete draft[a]; moved.set(id, null) }
  // what could not be true was asked: the figure goes where its owner says
  if (said.drawnIs === 'bank' && draft.line?.drawn) { draft.cash = draft.line.drawn; delete draft.line.drawn; moved.set('line.drawn', 'cash') }
  if (said.limit && draft.line) { draft.line.limit = { v: said.limit.v, unit: 'money', quote: said.limit.quote }; moved.set('line.limit', null) }
  for (const id of ['best_months', 'worst_months']) if (of(id).out) { delete draft[id]; moved.set(id, null) }
  was.loans.forEach((x, i) => {
    const id = `loans.${i}`, { side } = of(id)
    moved.set(id, null)
    if (side === 'loan') { const to = `loans.${draft.loans.length}`; draft.loans.push(structuredClone(x)); moved.set(id, to) }
    else if (side === 'rent' || side === 'other') {
      const field = side === 'rent' ? 'rent' : 'other_fixed', had = draft[field]
      if (!had) { draft[field] = x.payment; moved.set(`${id}.payment`, field) }
      else if (!(had.v === x.payment.v && had.unit === x.payment.unit)) { draft[field] = both(had, x.payment, said.sales.v); moved.set(field, null) }      // the same figure twice is one bill
    } else if (side === 'buys' || side === 'sells') party({ name: x.name || (side === 'buys' ? 'A customer' : 'A supplier'), amount: x.payment }, id, of(id), side, 'pays_in')
  })
  for (const list of ['channels', 'existing_protections']) was[list].forEach((x, i) => { const id = `${list}.${i}`, { side } = of(id); if (side === 'buys' || side === 'sells') { const { share, ...rest } = x; party({ ...rest, ...(share && { amount: share }) }, id, of(id), side, 'pays_in') } else if (of(id).out) moved.set(id, null); else { moved.set(id, `${list}.${draft[list].length}`); draft[list].push(structuredClone(x)) } })
  /** Where a path is now: the longest part of it that moved decides. null = it is gone. */
  const now = path => { const parts = path.split('.'); for (let n = parts.length; n > 0; n--) { const head = parts.slice(0, n).join('.'); if (moved.has(head)) { const to = moved.get(head); return to === null ? null : [to, ...parts.slice(n)].join('.') } } return path }
  const evidence = Object.fromEntries(Object.entries(read.evidence).map(([k, e]) => [now(k), e]).filter(([k]) => k !== null))
  const keep = (list, key) => (list ?? []).map(x => ({ ...x, [key]: now(x[key]) })).filter(x => x[key] !== null)
  const doubts = (read.doubts ?? []).map(d => ({ ...d, ...(d.path ? { path: now(d.path) } : {}), field: now(d.field) })).filter(d => d.field !== null && d.path !== null)
  return { read: { ...read, draft, evidence, conflicts: keep(read.conflicts, 'field'), doubts }, answers: { sales: said.sales, ...(said.cash && { cash: said.cash }), ...(said.equipment && { equipment_year: said.equipment }) } }
}

/** The lines on the page: { nodes, use, missing }. `ask(text)` reads a figure of a month as the rest of the page does: { ok, answer } or { ok: false, say }. `said`: what the person has answered already, when the list is opened again.
 *  `sides`: what the words of the owner say of each name, to be read beside the choice, that is never made for anybody. `left`: every figure that no line uses, with the places where it can go; `place(read, left, choices)` puts them there.
 *  `after`: what the small reader's side knows of those places: which ones need a period, how a figure is written with it, and the places as they are after each choice.
 *  `missing()`: what has to be answered before it can run, in the words that go beside the button. `changed()` is called when that changes. */
export function reviewPanel({ read, words = '', sectors, currencies, exam, say, ask, accept, back, said = {}, changed = () => {}, sides = {}, left = [], place = r => r, after = {}, was = {}, toForm = null, backWords = 'Back to my words' }) {
  said.left ??= {}
  const offer = selfSaid(words, sectors, currencies), use_ = (id, text, act) => [' ', el('button', { class: 'quiet', id, type: 'button', onclick: e => { e.preventDefault(); act() } }, text)]
  const { draft } = read, line = id => (said.lines[id] ??= {}), problem = el('p', { class: 'problem', role: 'alert' }), boxes = {}
  said.lines ??= {}
  const calmed = box => { box.classList.remove('unsure'); box.removeAttribute('aria-invalid'); box.closest('label, .line2')?.querySelector('.problem')?.remove() }
  const pick = (id, name, options, value, act) => { const s = el('select', { id, 'aria-label': name, onchange: e => { act(e.target.value); if (e.target.value) calmed(s); else s.classList.add('unsure'); changed() } }, options.map(([v, n]) => el('option', { value: v }, n))); s.value = value; if (!value) s.classList.add('unsure'); return s }
  const quote = l => el('small', {}, [l.value, ...l.quotes.map(q => `«${q}»`)].filter(Boolean).join(' · '))
  const sector = pick('r_sector', 'What the business does', [['', 'Choose it'], ...sectors.map(s => [s.id, s.label])], said.sector ?? '', v => { said.sector = v }), currency = pick('r_currency', 'Currency', [['', 'Choose it'], ...currencies.map(c => [c, c])], said.currency ?? (currencies.includes(draft.currency) ? draft.currency : ''), v => { said.currency = v })
  said.currency = currency.value
  const sales = el('input', { id: 'r_sales', class: `box${said.salesText ? '' : ' unsure'}`, value: said.salesText ?? '', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Everything you sell in a month', oninput: e => { said.salesText = e.target.value; if (e.target.value.trim()) calmed(sales); changed() } }), read_ = isNum(draft.sales) ? draft.sales : null
  // two that cannot both be true: more used than its limit. The figure is put before its owner; and money in the bank is never guessed here: it was read, or it is asked
  const drawn = at(draft, 'line.drawn'), limitNow = () => (line('line.limit').out ? 0 : at(draft, 'line.limit')?.v ?? 0), clash = () => isNum(drawn) && !line('line.drawn').out && !(limitNow() >= drawn.v)
  const cashKnown = () => (isNum(draft.cash) && !line('cash').out) || Object.values(said.left).some(x => x?.as === 'cash') || (clash() && said.drawnIs === 'bank')
  const cash = el('input', { id: 'r_cash', class: `box${said.cashText ? '' : ' unsure'}`, value: said.cashText ?? '', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Money in the bank today', oninput: e => { said.cashText = e.target.value; if (e.target.value.trim()) calmed(cash); changed() } })
  const cashRow = el('label', { class: 'tall', id: 'r_cashRow' }, el('span', {}, 'Money in the bank today', el('small', {}, 'It did not find it, and we never guess it. Write 0 if there is none.')), cash)
  const limit_ = el('input', { id: 'r_limit', class: 'box unsure', value: said.limitText ?? '', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Limit of the credit line', oninput: e => { said.limitText = e.target.value; if (e.target.value.trim()) calmed(limit_); changed() } })
  const which = [['bank', 'Money in the bank'], ['used', 'Credit already used']].map(([v, name]) => el('button', { class: 'plain', id: `r_${v}`, type: 'button', 'aria-pressed': String(said.drawnIs === v), onclick: () => { said.drawnIs = v; settle() } }, name))
  const limitRow = el('label', { class: 'tall' }, el('span', {}, 'Then its limit is larger. How much is it?'), limit_)
  const clashRow = isNum(drawn) ? el('div', { class: 'line2 clash_', id: 'r_clash' }, el('b', {}, `${count(drawn.v)}: is it money in the bank, or credit already used?`), el('small', {}, `${limitNow() ? `The credit line that was read is of ${count(limitNow())}, and nobody can use more than its limit.` : 'No limit of a credit line was read.'} «${drawn.quote}»`), el('div', { class: 'row' }, which), limitRow) : null
  const settle = () => { cashRow.hidden = cashKnown(); if (clashRow) { clashRow.hidden = !clash(); limitRow.hidden = said.drawnIs !== 'used'; which.forEach((b, i) => b.setAttribute('aria-pressed', String(said.drawnIs === ['bank', 'used'][i]))); if (said.drawnIs) calmed(which[0]) } changed() }
  const lines = linesOf(read).map(l => (sides[l.id]?.channel ? { ...l, kind: 'party', through: true, ...(l.id.startsWith('channels.') && { label: draft.channels[l.id.split('.')[1]].name }) } : l)), single = lines.filter(l => l.kind === 'single'), parties = lines.filter(l => l.kind === 'party'), loans = lines.filter(l => l.kind === 'loan')
  /** What the words say of this name. It is shown beside the choice, and it is not the choice. */
  const sign = l => { const s = sides[l.id]; return !s || !say.sign ? null : el('small', { class: 'sign' }, s.words && s.said ? `${fill(say.sign[s.said], { words: s.words })}${s.agrees || s.channel || l.kind === 'loan' ? '' : ` ${say.sign.other}`}` : say.sign.none) }
  const named = l => el('input', { class: 'wide', value: line(l.id).name ?? l.label, maxlength: 60, autocomplete: 'off', 'aria-label': `Name of ${l.label}`, oninput: e => { line(l.id).name = e.target.value } })
  const rowOf = l => el('div', { class: 'line2', 'data-line': l.id }, l.kind === 'party' ? named(l) : el('b', {}, l.label),
    // who buys and who sells is never supposed: the small model turns one into the other, and the whole result turns with it
    l.kind === 'party' ? (boxes[l.id] = pick(`r_${l.id}`, `${l.label}: ${say.who}`, [['', 'Choose'], ['buys', 'buys from us'], ['sells', 'we buy from it'], ...(l.through ? [['through', 'we sell through it']] : []), ['out', 'leave it out']], line(l.id).out ? 'out' : line(l.id).side ?? '', v => { Object.assign(line(l.id), v === 'out' ? { out: true, side: undefined } : { out: false, side: v || undefined }) }))
      : l.kind === 'loan' ? (boxes[l.id] = pick(`r_${l.id}`, say.loan, [['', 'What is it?'], ['loan', 'a loan we pay back'], ['rent', 'the rent'], ['other', 'another bill'], ['buys', 'a customer who pays us'], ['sells', 'a supplier we pay'], ['out', 'leave it out']], line(l.id).side ?? '', v => { line(l.id).side = v || undefined }))
        : el('button', { class: 'quiet', 'aria-pressed': String(Boolean(line(l.id).out)), onclick: e => { const x = line(l.id); x.out = !x.out; e.target.textContent = x.out ? 'Put it back' : 'Take it out'; e.target.setAttribute('aria-pressed', String(x.out)); e.target.closest('.line2')?.classList.toggle('out', x.out); settle() } }, line(l.id).out ? 'Put it back' : 'Take it out'), sign(l), quote(l))
  /** A figure that no line uses: it says so, and it has a list with the places where it can go. Nothing is chosen by itself. */
  const where = {}, days = [], needs = x => said.left[x.id]?.as === YEARLY || Boolean(after.needsPeriod?.(x, said.left[x.id]?.as ?? ''))
  /** Two figures that are both sales: the box says what they add up to. */
  const soldBy = (x, c) => { const all = left.filter(y => said.left[y.id]?.as === 'sales' && said.left[y.id].period); return all.length < 2 ? after.written(x, c.period) : `${Math.round(all.reduce((s, y) => { const p = said.left[y.id].period; return s + (p === 'fortnight' ? y.v * y.fortnights / 12 : monthOf({ v: y.v, unit: p }, 0)) }, 0))} a month` }
  /** A line that has a figure already can take another one, on top of it. */
  const onTop = x => { if (x.kind !== 'money' && x.kind !== 'count') return x.places; const own = [YEARLY, 'machines, vehicles and works'], at_ = x.places.findIndex(([v]) => v === 'other_fixed'), has = Object.entries(OVER).filter(([k]) => isNum(at(draft, k)) && !x.places.some(([v]) => v === k)); return [...x.places.filter(([v]) => v !== 'out').flatMap((p, i) => (i === at_ ? [p, own] : [p])), ...(at_ < 0 ? [own] : []), ...has.map(([k, name]) => [k, `${name}, on top of the ${figure(at(draft, k))}`]), ...x.places.filter(([v]) => v === 'out')] }
  const leftRow = x => {
    const now = () => said.left[x.id]?.as ?? '', set = more => { said.left[x.id] = { ...said.left[x.id], ...more } }, options = (box, all) => box.replaceChildren(...all.map(([v, n]) => el('option', { value: v }, n)))
    // the period of its own sentence is chosen; if the sentence does not say it, it is asked, and the run waits
    const every = boxes[x.id] = el('select', { id: `r_${x.id}_every`, 'aria-label': `${x.figure}: a month or a year?`, onchange: e => { set({ period: e.target.value || undefined }); if (e.target.value) calmed(every); else every.classList.add('unsure'); again() } })
    options(every, [['', 'a month or a year?'], ...Object.entries(EVERY).filter(([k]) => k === 'month' || k === 'year' || k === x.period)]); every.value = said.left[x.id]?.period ?? x.period ?? ''; if (!every.value) every.classList.add('unsure')
    const name = el('input', { class: 'wide', maxlength: 60, autocomplete: 'off', value: said.left[x.id]?.name ?? x.name ?? '', placeholder: 'Its name', 'aria-label': `Name for ${x.figure}`, oninput: e => { set({ name: e.target.value }); renew() } })
    const again = () => { const c = said.left[x.id]; if (c?.as === 'sales' && c.period) { sales.value = said.salesText = soldBy(x, c); calmed(sales) } name.hidden = !['customer', 'supplier', 'channel', 'loan'].includes(now()); every.hidden = !needs(x); changed() }
    const place_ = x.places?.length ? where[x.id] = el('select', { id: `r_${x.id}`, 'aria-label': `Where ${x.figure} goes`, onchange: e => { set({ as: e.target.value, period: every.value || undefined }); calmed(where[x.id]); again(); renew(); settle() } }) : null
    if (place_) { options(place_, onTop(x)); place_.value = now() }
    // the days of somebody can go in only when that somebody is there: their list changes with the other choices
    if (place_ && x.kind === 'span' && after.placesNow) days.push(() => { const kept = now(), all = after.placesNow(x, read, left, said.left); options(place_, all); place_.value = all.some(([v]) => v === kept) ? kept : ''; if (place_.value !== kept) set({ as: '' }) })
    again()
    return el('div', { class: 'line2 left_', 'data-left': x.id }, el('b', {}, x.figure), place_ ?? '', every, name, el('small', {}, [`«${x.sentence}»`, x.same ? fill(say.leftSame, { same: x.same }) : '', x.was ? fill(say.leftWas, { was: was[x.was] ?? x.was }) : '', x.hint && x.words ? fill(say.leftHint[x.hint], { words: x.words }) : '', place_ ? '' : say.leftOut].filter(Boolean).join(' ')))
  }
  const renew = () => { for (const f of days) f(); changed() }
  const unused = () => left.filter(x => !said.left[x.id]?.as && !x.same).length
  const missing = () => [
    !said.sector && { box: sector, short: 'the trade', say: 'Choose what the business does.' },
    !sales.value.trim() && { box: sales, short: 'the sales', say: 'Write everything you sell in a normal month.' },
    !said.currency && { box: currency, short: 'the currency', say: 'Choose the currency.' },
    clash() && !said.drawnIs && { box: which[0], short: `what the ${count(drawn.v)} is`, say: 'Say which of the two it is.' },
    clash() && said.drawnIs === 'used' && !limit_.value.trim() && { box: limit_, short: 'the limit of the credit line', say: 'Write its limit.' },
    !cashKnown() && !cash.value.trim() && { box: cash, short: 'the money in the bank', say: 'Write what it has in the bank today, or 0.' },
    ...loans.filter(l => !line(l.id).side).map(l => ({ box: boxes[l.id], short: `what the ${l.short} is`, say: 'Say what this payment is.' })),
    ...parties.filter(l => !line(l.id).side && !line(l.id).out).map(l => ({ box: boxes[l.id], short: `who «${l.label}» is`, say: 'Does it buy from you, or do you buy from it?' })), ...untimed()
  ].filter(Boolean)
const ofWhom = id => { const of = /^(left\.\d+)\./.exec(said.left[id]?.as ?? '')?.[1]; return said.left[of]?.name?.trim() || left.find(x => x.id === of)?.name || left.find(x => x.id === of)?.figure || 'this customer' }
  /** Two figures for one thing that can only be one of them: one takes the place of the other, so it is asked which. */
  const twice = () => { const seen = new Set(); return left.filter(x => { const as = said.left[x.id]?.as; if (!as || !ONE.test(as)) return false; if (seen.has(as)) return true; seen.add(as); return false }).map(x => ({ box: where[x.id], short: `which of two figures is the right one («${x.figure}»)`, say: 'Another figure of the list says this same thing, and only one can be right. Leave one of them out.' })) }
  const untimed = () => [...twice(), ...left.filter(x => needs(x) && !said.left[x.id].period).map(x => ({ box: boxes[x.id], short: `whether the ${x.figure} is of a month or of a year`, say: 'Is it of a month or of a year?' })),
    ...(after.waiting?.(left, said.left) ?? []).map(id => ({ box: where[id], short: `what ${ofWhom(id)} buys`, say: fill(say.leftFirst ?? 'Say first what {name} buys from you.', { name: ofWhom(id) }) }))]
  /** Goes to the box, marks it and writes beside it what is wrong. */
  const mark = (box, text) => {
    const row = box.closest('label, .line2') ?? box.parentElement, note = row.querySelector('.problem') ?? row.appendChild(el('span', { class: 'problem', role: 'alert' }))
    note.textContent = text; box.setAttribute('aria-invalid', 'true')
  }
  const goTo = box => { box.focus({ preventScroll: true }); (box.closest('label, .line2') ?? box).scrollIntoView({ block: 'center' }) }
  /** true when it could be used. If not, every box that is missing is marked and the first one is on the screen. */
  const use = async () => {
    problem.textContent = ''
    const open = missing()
    if (open.length) { for (const o of open) mark(o.box, o.say); goTo(open[0].box); return false }
    const r = await ask(sales.value.trim(), said.currency)
    if (!r.ok || !(r.answer.v > 0)) { mark(sales, r.ok ? 'Without sales there is nothing to test.' : upper(r.say)); goTo(sales); return false }
    const money = {}
    for (const [k, box, on, least] of [['cash', cash, !cashKnown(), 0], ['limit', limit_, clash() && said.drawnIs === 'used', drawn?.v ?? 0]]) if (on) {
      const m = await ask(box.value.trim(), said.currency, 'money')
      if (!m.ok || !(m.answer.v >= least)) { mark(box, m.ok ? `It has to be ${count(least)} or more.` : upper(m.say)); goTo(box); return false }
      money[k] = m.answer
    }
    // the figures that the person has placed go in as if the reader had put them there; a loan that was placed is one because somebody has said it
    const { read: placed, lines: lines_ } = placeAll(read, left, Object.fromEntries(Object.entries(said.left).filter(([, c]) => c?.as !== YEARLY)), place, r.answer.v, said.lines)
    placed.draft.loans.forEach((_, i) => { if (i >= draft.loans.length) lines_[`loans.${i}`] = { side: 'loan' } })
    const wrong = await accept(applyReview(placed, { ...said, drawnIs: clash() ? said.drawnIs : undefined, equipment: yearly(left, said.left), ...money, lines: lines_, sales: r.answer }))
    if (wrong) { problem.textContent = wrong; problem.scrollIntoView({ block: 'center' }) }
    return !wrong
  }
  settle()
  // most of its figures without a place: whoever goes on from here has to know that it is not a good reading
  const lost = left.filter(x => x.places?.length && !x.same).length, badly = lost >= 4 && lost >= lines.length
  return { use, missing: () => { const all = missing(); return all.length ? `${upper(word(all.length))} ${all.length === 1 ? 'answer' : 'answers'} missing: ${list(all.map(o => o.short))}.` : '' }, note: () => { const n = unused(); return n && say.leftCount ? fill(n === 1 ? say.leftCount.one : say.leftCount.many, { n }) + '.' : '' }, nodes: [
    badly ? el('p', { class: 'problem', id: 'badReading' }, `It placed few of your figures: ${count(lost)} are without a place. This reading went badly, and the short form is safer. `, toForm ? el('button', { class: 'quiet', onclick: toForm }, 'Use the short form') : '') : null, el('h2', {}, 'Check what it filled in'), ...exam.map(t => el('p', { class: 'small' }, t)),
    el('div', { class: 'every form' }, el('label', { class: 'tall' }, el('span', {}, 'What your business does', el('small', {}, say.sector, offer.trade ? use_('r_sectorYes', `Use «${sectors.find(s => s.id === offer.trade.id).label}»: you wrote «${offer.trade.said}»`, () => { sector.value = said.sector = offer.trade.id; calmed(sector); changed() }) : '')), sector),
      el('label', { class: 'tall' }, el('span', {}, 'Everything you sell in a normal month', el('small', {}, read_ ? [`It read ${figure(read_)}. ${say.sales} `, el('button', { class: 'quiet', id: 'r_salesYes', type: 'button', onclick: e => { e.preventDefault(); sales.value = said.salesText = read_.quote; calmed(sales); changed() } }, `Use «${read_.quote}»`)] : 'It found no total. Write it.')), sales),
      el('label', offer.coin && !said.currency ? { class: 'tall' } : {}, el('span', {}, 'Currency', offer.coin && !said.currency ? el('small', {}, use_('r_currencyYes', `Use ${offer.coin.id}: you wrote «${offer.coin.said}»`, () => { currency.value = said.currency = offer.coin.id; calmed(currency); changed() })) : ''), currency), cashRow), clashRow,
    loans.length ? el('h3', {}, 'Is this a loan?', el('em', {}, 'a rent, a fee or a customer can land here')) : null, ...loans.map(rowOf),
    parties.length ? el('h3', {}, 'Who buys and who sells', el('em', {}, 'the names can be corrected')) : null, ...parties.map(rowOf),
    single.length ? el('h3', {}, 'The rest', el('em', {}, 'with your words beside each one')) : null, ...single.map(rowOf),
    left.length ? el('h3', {}, 'Figures of your words that it did not use', el('em', {}, 'say where they go')) : null, ...left.map(leftRow),
    lines.length ? null : el('p', { class: 'small' }, 'It found nothing else in your words. The rest can be typical, or go back to the form.'),
    problem, el('div', { class: 'act' }, el('button', { class: 'quiet', id: 'r_back', onclick: back }, backWords))
  ].filter(Boolean) }
}
