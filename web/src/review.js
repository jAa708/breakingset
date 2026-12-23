// What the small reader of the browser filled in, line by line, before any of it is used. In its sealed exam it was right in 80 of every 100 and put some figures in
// the wrong place: so the trade and the total sales are always asked, with nothing chosen, each loan has to be confirmed, each name can change sides, and every line
// has the words it comes from and one click to take it out.
import { count, el } from './format.js'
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
  draft.loans.forEach((k, i) => out.push({ id: `loans.${i}`, kind: 'loan', label: k.name || 'A payment', value: say([['{}', k.payment], ['{} left', k.months_left], ['{} still owed', k.balance]], 'no figure'), quotes: quotes(k.payment, k.months_left, k.balance) }))
  for (const [id, label] of Object.entries(SINGLE)) { const n = at(draft, id); if (isNum(n)) out.push({ id, kind: 'single', label, value: figure(n), quotes: quotes(n) }) }
  draft.channels.forEach((k, i) => out.push({ id: `channels.${i}`, kind: 'single', label: `Sells through ${k.name}`, value: say([['{}', k.share]], ''), quotes: quotes(k.share) }))
  for (const [id, label] of [['best_months', 'Best months'], ['worst_months', 'Worst months']]) if (draft[id]?.length) out.push({ id, kind: 'single', label, value: draft[id].map(m => MONTHS[m - 1]).join(', '), quotes: [] })
  draft.existing_protections.forEach((k, i) => out.push({ id: `existing_protections.${i}`, kind: 'single', label: 'It already has', value: k.id.replaceAll('_', ' '), quotes: [k.quote] }))
  return out
}

/** The reading as the person leaves it: { read, answers }. `said`: { sector, currency, sales: { v, quote } (of a month), lines: { id: { out, side, name } } }. Whoever changes sides takes its figures and the words they come from. */
export function applyReview(read, said) {
  const { draft: was } = read, of = id => said.lines[id] ?? {}, moved = new Map(), draft = structuredClone(was), monthly = n => (n.unit === 'percent' ? n.v / 100 * said.sales.v : n.v * ({ day: MONTH, week: MONTH / 7, quarter: 1 / 3, year: 1 / 12 }[n.unit] ?? 1))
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
  was.customers.forEach((x, i) => { const id = `customers.${i}`, line = of(id); if (line.out) moved.set(id, null); else party(x, id, line, line.side ?? 'buys', 'pays_in') })
  was.suppliers.forEach((x, i) => { const id = `suppliers.${i}`, line = of(id); if (line.out) moved.set(id, null); else party(x, id, line, line.side ?? 'sells', 'paid_in') })
  for (const id of Object.keys(SINGLE)) if (of(id).out && at(draft, id)) { const [a, b] = id.split('.'); if (b) delete draft[a][b]; else delete draft[a]; moved.set(id, null) }
  for (const id of ['best_months', 'worst_months']) if (of(id).out) { delete draft[id]; moved.set(id, null) }
  was.loans.forEach((x, i) => {
    const id = `loans.${i}`, { side } = of(id)
    moved.set(id, null)
    if (side === 'loan') { const to = `loans.${draft.loans.length}`; draft.loans.push(structuredClone(x)); moved.set(id, to) }
    else if (side === 'rent' || side === 'other') {
      const field = side === 'rent' ? 'rent' : 'other_fixed', had = draft[field]
      if (!had) { draft[field] = x.payment; moved.set(`${id}.payment`, field) }
      else if (!(had.v === x.payment.v && had.unit === x.payment.unit)) { draft[field] = { v: monthly(had) + monthly(x.payment), unit: 'month', quote: `${had.quote} + ${x.payment.quote}` }; moved.set(field, null) }      // the same figure twice is one bill
    } else if (side === 'buys') party({ name: x.name || 'A customer', amount: x.payment }, id, of(id), 'buys', 'pays_in')
  })
  for (const list of ['channels', 'existing_protections']) was[list].forEach((x, i) => { const id = `${list}.${i}`; if (of(id).out) moved.set(id, null); else { moved.set(id, `${list}.${draft[list].length}`); draft[list].push(structuredClone(x)) } })
  /** Where a path is now: the longest part of it that moved decides. null = it is gone. */
  const now = path => { const parts = path.split('.'); for (let n = parts.length; n > 0; n--) { const head = parts.slice(0, n).join('.'); if (moved.has(head)) { const to = moved.get(head); return to === null ? null : [to, ...parts.slice(n)].join('.') } } return path }
  const evidence = Object.fromEntries(Object.entries(read.evidence).map(([k, e]) => [now(k), e]).filter(([k]) => k !== null))
  const keep = (list, key) => (list ?? []).map(x => ({ ...x, [key]: now(x[key]) })).filter(x => x[key] !== null)
  const doubts = (read.doubts ?? []).map(d => ({ ...d, ...(d.path ? { path: now(d.path) } : {}), field: now(d.field) })).filter(d => d.field !== null && d.path !== null)
  return { read: { ...read, draft, evidence, conflicts: keep(read.conflicts, 'field'), doubts }, answers: { sales: said.sales } }
}

/** The lines on the page. `ask(text)` reads a figure of a month as the rest of the page does: { ok, answer } or { ok: false, say }. */
export function reviewPanel({ read, sectors, currencies, exam, say, ask, accept, back, unused = 'It did not know where to put {figure}: «{context}».', backWords = 'Back to my words' }) {
  const { draft } = read, said = { lines: {} }, line = id => (said.lines[id] ??= {}), problem = el('p', { class: 'problem', role: 'alert' })
  const pick = (id, name, options, value, act) => { const s = el('select', { id, 'aria-label': name, onchange: e => { s.classList.remove('unsure'); act(e.target.value) } }, options.map(([v, n]) => el('option', { value: v }, n))); s.value = value; return s }
  const quote = l => el('small', {}, [l.value, ...l.quotes.map(q => `«${q}»`)].filter(Boolean).join(' · '))
  const sector = pick('r_sector', 'What the business does', [['', 'Choose it'], ...sectors.map(s => [s.id, s.label])], '', v => { said.sector = v }), currency = pick('r_currency', 'Currency', [['', 'Choose it'], ...currencies.map(c => [c, c])], currencies.includes(draft.currency) ? draft.currency : '', v => { said.currency = v })
  said.currency = currency.value
  const sales = el('input', { id: 'r_sales', class: 'box', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Everything you sell in a month' }), read_ = isNum(draft.sales) ? draft.sales : null
  const lines = linesOf(read), single = lines.filter(l => l.kind === 'single'), parties = lines.filter(l => l.kind === 'party'), loans = lines.filter(l => l.kind === 'loan')
  const named = l => el('input', { class: 'wide', value: l.label, maxlength: 60, autocomplete: 'off', 'aria-label': `Name of ${l.label}`, oninput: e => { line(l.id).name = e.target.value } })
  const rowOf = l => el('div', { class: 'line2', 'data-line': l.id }, l.kind === 'party' ? named(l) : el('b', {}, l.label),
    l.kind === 'party' ? pick(`r_${l.id}`, `${l.label}: ${say.who}`, [['buys', 'buys from us'], ['sells', 'we buy from it'], ['out', 'leave it out']], l.side, v => { Object.assign(line(l.id), v === 'out' ? { out: true } : { out: false, side: v }) })
      : l.kind === 'loan' ? Object.assign(pick(`r_${l.id}`, say.loan, [['', 'What is it?'], ['loan', 'a loan we pay back'], ['rent', 'the rent'], ['other', 'another bill'], ['buys', 'a customer who pays us'], ['out', 'leave it out']], '', v => { line(l.id).side = v || undefined }), { className: 'unsure' })
        : el('button', { class: 'quiet', 'aria-pressed': 'false', onclick: e => { const x = line(l.id); x.out = !x.out; e.target.textContent = x.out ? 'Put it back' : 'Take it out'; e.target.setAttribute('aria-pressed', String(x.out)); e.target.closest('.line2')?.classList.toggle('out', x.out) } }, 'Take it out'), quote(l))
  const use = async () => {
    problem.textContent = ''
    if (!said.sector) { problem.textContent = 'Choose what the business does.'; return }
    const text = sales.value.trim(), r = text ? await ask(text, said.currency) : { ok: false, say: 'Write everything you sell in a normal month.' }
    if (!r.ok || !(r.answer.v > 0)) { problem.textContent = r.ok ? 'Without sales there is nothing to test.' : `Sales: ${r.say}`; return }
    const open = loans.find(l => !line(l.id).side)
    if (open) { problem.textContent = `Say what «${open.quotes[0] ?? open.label}» is.`; return }
    said.sales = r.answer
    const wrong = await accept(applyReview(read, said))
    if (wrong) problem.textContent = wrong
  }
  return [
    el('h2', {}, 'Check what it filled in'), ...exam.map(t => el('p', { class: 'small' }, t)),
    el('div', { class: 'every form' }, el('label', { class: 'tall' }, el('span', {}, 'What your business does', el('small', {}, say.sector)), sector),
      el('label', { class: 'tall' }, el('span', {}, 'Everything you sell in a normal month', el('small', {}, read_ ? [`It read ${figure(read_)}. ${say.sales} `, el('button', { class: 'quiet', id: 'r_salesYes', type: 'button', onclick: e => { e.preventDefault(); sales.value = read_.quote } }, `Use «${read_.quote}»`)] : 'It found no total. Write it.')), sales),
      el('label', {}, el('span', {}, 'Currency'), currency)),
    loans.length ? el('h3', {}, 'Is this a loan?', el('em', {}, 'a rent, a fee or a customer can land here')) : null, ...loans.map(rowOf),
    parties.length ? el('h3', {}, 'Who buys and who sells', el('em', {}, 'the names can be corrected')) : null, ...parties.map(rowOf),
    single.length ? el('h3', {}, 'The rest', el('em', {}, 'with your words beside each one')) : null, ...single.map(rowOf),
    ...(read.unused ?? []).slice(0, 4).map(u => el('p', { class: 'small unused' }, unused.replace('{figure}', u.figure ?? u.number ?? u.text ?? '').replace('{context}', u.context ?? u.quote ?? ''))),
    lines.length ? null : el('p', { class: 'small' }, 'It found nothing else in your words. The rest can be typical, or go back to the form.'),
    problem, el('div', { class: 'act' }, el('button', { class: 'go', id: 'r_use', onclick: use }, 'Use what is left'), el('button', { class: 'quiet', onclick: back }, backWords))
  ].filter(Boolean)
}
