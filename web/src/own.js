// «Use my company»: a form, a file or your own words, in the place where the example was told. The chart stays.
import { $, count, el, lower, narrow, tidy } from './format.js'
import { MONTH, change } from './company.js'
import { isPercent, readNumber } from './numbers.js'
import { askAI, door, hasAI, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { FileProblem, readFile, readHistory, readLabels, squeeze, toCsv } from './files.js'
import { pasteBox } from './result.js'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'BRL', 'ARS', 'CLP', 'PEN', 'CAD', 'AUD', 'NZD', 'INR', 'IDR', 'PHP', 'NGN', 'KES', 'ZAR', 'EGP', 'TRY', 'PLN', 'CHF', 'SEK', 'NOK', 'DKK', 'JPY', 'CNY', 'KRW', 'VND']
const blank = () => ({ customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] })
const started = () => ({ draft: null, read: null, history: undefined, options: {}, edits: {}, asked: [], checks: [], settled: new Set(), lang: 'en', source: 'form', name: 'My company', country: '', question: null })

/** What the person has given so far; it survives closing and opening the panel, and is gone with the page. */
const mine = { way: 'form', form: {}, words: '', file: null, ...started() }

/** [key of the answer, name, unit]. The same keys as the questions of the interviewer. */
const BASIC = [
  ['sales', 'Sales in a normal month', 'money_month'], ['cash', 'Cash in the bank today', 'money'], ['payroll', 'Wages in a month, with social security and taxes', 'money_month'], ['rent', 'Rent in a month', 'money_month'], ['other_fixed', 'Other monthly bills', 'money_month'],
  ['owner', 'What the owners take in a month', 'money_month'], ['loan_payment', 'Loan payments in a month', 'money_month'], ['inputs', 'Purchases, % of sales', 'share'], ['share', 'Largest customer, % of sales', 'share'], ['pays', 'When it pays: days after the invoice', 'terms']
]
const MORE = [
  ['line_limit', 'Credit line: its limit', 'money'], ['line_drawn', 'Credit line: part already used', 'money'], ['tax_year', 'Tax on profits paid last year', 'money_year'], ['taxes_owed', 'Sales tax and wage tax collected and still owed', 'money'],
  ['stock_days', 'Days that goods wait before you sell them', 'days'], ['equipment_year', 'Machines, vehicles and works bought last year', 'money_year'], ['payroll_with_customer', 'Wages that stop if the largest customer leaves, %', 'share']
]

export async function open(app, way) {
  if (app.step !== 1) app.go(1)
  const panel = $('p1'), known = await askAI('sectors').catch(() => ({ sectors: [], countries: [] }))
  const body = el('div', {}), problem = el('p', { class: 'problem', role: 'alert' }), ways = { form: 'A short form', words: 'Your words', file: 'A file' }
  const tabs = el('div', { class: 'which', role: 'group', 'aria-label': 'Ways to tell it' }, Object.entries(ways).map(([k, name]) => el('button', { 'data-way': k, onclick: () => show(k) }, name)), el('button', { class: 'mine', onclick: () => app.redrawCompany() }, 'Back'))
  panel.replaceChildren(el('h2', {}, 'Your company'), el('p', { class: 'lead', style: { marginBottom: '10px' } }, 'Nothing is stored. Close the page and it is gone, unless you copy the link.'), tabs, body, problem)
  const show = to => {
    mine.way = to; problem.textContent = ''
    for (const b of tabs.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === to))
    body.replaceChildren(...{ form: theForm, words: theWords, file: theFile }[to]())
  }
  const fail = text => { problem.textContent = text; problem.scrollIntoView({ block: 'nearest' }) }
  const nameBox = () => el('label', { class: 'named' }, el('span', {}, 'Its name'), el('input', { id: 'f_name', class: 'wide', value: mine.form.name ?? '', maxlength: 60, autocomplete: 'off', placeholder: 'My company', oninput: e => { mine.form.name = e.target.value } }))
  const nameNow = () => mine.form.name?.trim() || 'My company'

  // ---- the form ----
  function theForm() {
    const f = mine.form
    const pick = (key, options) => { const s = el('select', { id: 'f_' + key, onchange: e => { f[key] = e.target.value } }, options.map(([value, name]) => el('option', { value }, name))); s.value = f[key] ?? options[0][0]; return s }
    const row = ([key, name]) => el('label', {}, el('span', {}, name), el('input', { id: 'f_' + key, class: 'box', inputmode: key === 'pays' ? 'text' : 'decimal', autocomplete: 'off', placeholder: 'typical', value: f[key] ?? '', oninput: e => { f[key] = e.target.value } }))
    const names = new Intl.DisplayNames('en', { type: 'region' })
    return [
      el('div', { class: 'every form' }, nameBox(),
        el('label', {}, el('span', {}, 'What it does'), pick('sector', [['', 'Choose'], ...known.sectors.map(s => [s.id, s.label])])),
        el('label', {}, el('span', {}, 'Currency'), pick('currency', [['', 'Choose'], ...CURRENCIES.map(c => [c, c])])),
        el('label', {}, el('span', {}, 'Country, for the tax rate'), pick('country', [['', 'Another one'], ...known.countries.map(c => [c, names.of(c)]).sort((a, b) => a[1].localeCompare(b[1]))])),
        BASIC.map(row)),
      el('details', { class: 'all', open: MORE.some(([k]) => f[k]) }, el('summary', {}, 'More, if you know it: it changes the answer'), el('div', { class: 'every form' }, MORE.map(row))),
      el('p', { class: 'small', style: { margin: '8px 0 12px' } }, 'Empty: the typical value of your sector, with dots under it. Write 0 when it is nothing. If customers pay before, write the days with a minus.'),
      el('button', { class: 'go', id: 'buildForm', onclick: fromForm }, 'Show my company')]
  }
  async function fromForm() {
    const f = mine.form, draft = blank(), bad = [], out = [], given = {}
    for (const [key, name, unit] of [...BASIC, ...MORE]) {
      const text = (f[key] ?? '').trim()
      if (!text) continue
      const v = readNumber(text), share = unit === 'share', low = unit === 'terms' ? -365 : 0, high = share ? 100 : unit === 'days' || unit === 'terms' ? 365 : 1e12
      if (Number.isNaN(v) || (isPercent(text) && !share)) { bad.push(lower(name)); continue }
      if (v < low || v > high) { out.push(lower(name)); continue }
      given[key] = { v: share ? v / 100 : v, quote: text }
    }
    if (bad.length) { fail(`This cannot be read as a number: ${bad.join('; ')}.`); return }
    if (out.length) { fail(`This is out of what it can be: ${out.join('; ')}.`); return }
    if (!given.sales && !given.payroll && !given.cash) { fail('Give at least the sales of a month. The rest can be typical.'); return }
    if (!f.currency) { fail('Choose the currency: the prices of the protections depend on it.'); return }
    if (given.sales?.v === 0) { fail('With no sales there is nothing to test yet. Write the sales of a normal month.'); return }
    if (given.line_drawn && given.line_limit && given.line_drawn.v > given.line_limit.v) { fail('The part of the credit line already used is larger than its limit.'); return }
    if (f.sector) draft.sector = f.sector
    draft.currency = f.currency
    const { share, pays, line_limit, line_drawn, ...answers } = given
    if (share?.v) draft.customers.push({ name: 'The largest customer', amount: { v: share.v * 100, unit: 'percent', quote: share.quote }, ...(pays && pays.v >= 0 ? { pays_in: { v: pays.v, unit: 'days', quote: pays.quote } } : {}) })
    if (share && !share.v) answers.biggest_customer = { v: 0, quote: share.quote }
    if (line_limit?.v || line_drawn?.v) draft.line = { limit: { v: line_limit?.v || line_drawn.v, unit: 'money', quote: (line_limit ?? line_drawn).quote }, ...(line_drawn ? { drawn: { v: line_drawn.v, unit: 'money', quote: line_drawn.quote } } : {}) }
    else if (line_limit) answers.line_limit = line_limit
    const edits = {}
    if (share?.v && pays?.v < 0) edits['customers.0.pays_in_days'] = Math.round(pays.v)
    await take(app, { draft, source: 'form', name: nameNow(), options: { answers }, edits, country: f.country ?? '' })
  }

  // ---- words ----
  function theWords() {
    const box = el('textarea', { id: 'words', rows: 9, maxlength: 12000, 'aria-label': 'Your company, in your words', placeholder: 'In any language. For example: We are a small print shop. We sell about 40,000 dollars a month, half of it to one publisher who pays after two months. Paper costs us a third of that…', oninput: e => { mine.words = e.target.value } })
    box.value = mine.words
    const where = el('p', { class: 'small where', id: 'where' }), go = el('button', { class: 'go', id: 'readWords' })
    const refresh = () => {
      where.replaceChildren(hasAI() ? whereItGoes('what you write here, word by word') + ' ' : 'Reading words needs a model, and none is connected. ', el('button', { class: 'quiet', onclick: async () => { await chooseDoor(); refresh() } }, hasAI() ? 'Change' : 'Choose one'), hasAI() ? '' : ' or use the short form.')
      go.textContent = 'Read it'; go.disabled = !hasAI()
    }
    go.onclick = async () => {
      if (mine.words.trim().length < 20) { fail('Write a few sentences: what it sells, to whom, what it pays each month and how much cash it has.'); return }
      go.disabled = true; go.textContent = 'Reading'; problem.textContent = ''
      try {
        const read = await askAI('read', { sources: [{ id: 'words', kind: 'words', text: mine.words }], door: { ...door }, allowed: ['typed'] })
        if (read.failed) { fail('The model did not answer. Try again, choose another one, or use the short form.'); refresh(); return }
        await take(app, { draft: read.draft, read, source: 'words', name: nameNow(), lang: read.lang })
      } catch (e) { console.warn(e); fail('The words could not be read. Try again or use the short form.'); refresh() }
    }
    refresh()
    return [nameBox(), box, where, go]
  }

  // ---- a file ----
  function theFile() {
    const input = el('input', { type: 'file', id: 'file', class: 'unseen', accept: '.csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', onchange: e => opened(e.target.files[0]) }), after = el('div', { id: 'fileAfter' })
    const drop = el('label', { class: 'drop', for: 'file' }, el('b', {}, 'Drop a file here, or choose one'), 'CSV, Excel (.xlsx) or text. It is opened on this device.')
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on') })
    drop.addEventListener('dragleave', () => drop.classList.remove('on'))
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); opened(e.dataTransfer.files[0]) })
    async function opened(file) {
      if (!file) return
      problem.textContent = ''; after.replaceChildren(el('p', { class: 'small' }, 'Opening it'))
      try { mine.file = await readFile(file) } catch (e) { after.replaceChildren(); fail(e instanceof FileProblem ? e.message : 'That file could not be opened.'); return }
      found()
    }
    function found() {
      const f = mine.file
      if (f.kind === 'words') { mine.words = f.text; show('words'); return }
      let sheet = f.sheets[0], rows = [], history = null
      for (const s of f.sheets) { const labels = readLabels(s.rows, readNumber); if (labels.length > rows.length) { rows = labels; sheet = s } history ??= readHistory(s.rows, readNumber) }
      if (!rows.length && history) sheet = f.sheets.find(s => readHistory(s.rows, readNumber)) ?? sheet
      const use = rows.length > 0 || history, currency = el('select', { id: 'fileCurrency', 'aria-label': 'Currency' }, [['', 'Which currency?'], ...CURRENCIES.map(c => [c, c])].map(([v, n]) => el('option', { value: v }, n))), last = el('select', { id: 'fileMonth', 'aria-label': 'Last month of the sales' }, ['Which is the last month?', ...MONTHS].map((m, i) => el('option', { value: i ? String(i) : '' }, m)))
      currency.value = mine.form.currency ?? ''
      after.replaceChildren(...[
        el('div', { class: 'peek' }, el('table', {}, sheet.rows.filter(r => r.some(Boolean)).slice(0, 7).map(r => el('tr', {}, r.slice(0, 4).map(c => el('td', {}, c.slice(0, 28))))))),
        el('p', { class: 'small' }, `${f.name}: ${count(sheet.rows.filter(r => r.some(Boolean)).length)} rows${f.sheets.length > 1 ? `, ${f.sheets.length} sheets` : ''}.${history ? ` ${history.values.length} months of sales found.` : ''}`),
        rows.length ? meanings(rows) : null,
        use ? el('div', { class: 'act' }, currency, history && !history.month ? last : null, el('button', { class: 'go', id: 'useFile', onclick: () => fromLabels(rows, history, currency.value, +last.value) }, 'Use these figures')) : el('p', { class: 'small' }, 'No row here says «sales», «wages» or «cash». A model can read it better, or use the short form.'),
        el('p', { class: 'small where' }, hasAI() ? whereItGoes('the cells of these tables, without the names of the file and of its sheets') + ' ' : '', el('button', { class: 'quiet', onclick: async () => { if (hasAI()) await withModel(); else { await chooseDoor(); found() } } }, hasAI() ? 'Read it with the model' : 'Connect a model to read it'))
      ].filter(Boolean))
    }
    /** Every row that was recognised, with its meaning, its cell and its period, before any of it is used. */
    function meanings(rows) {
      const seen = new Map()
      return el('div', { class: 'every found' }, el('h3', {}, 'What we understood', el('em', {}, 'correct it before using it')), rows.map(r => {
        r.on ??= r.doubt !== 'sign' && !seen.has(r.field)
        const twin = seen.get(r.field)
        seen.set(r.field, r)
        const period = ['day', 'week', 'month', 'quarter', 'year'].includes(r.unit) ? el('select', { 'aria-label': `${r.label}: per what`, class: r.doubt === 'period' ? 'unsure' : '', onchange: e => { r.unit = e.target.value } }, ['day', 'week', 'month', 'quarter', 'year'].map(p => el('option', { value: p }, `a ${p}`))) : null
        if (period) period.value = r.unit
        const pick = el('input', { type: 'checkbox', checked: r.on, 'aria-label': `Use ${r.label}`, onchange: e => { r.on = e.target.checked } })
        return el('label', {}, pick, el('span', {}, `${r.label}: ${r.written}`, el('small', {}, `${NAMES[r.field]}, cell ${r.cell}${r.doubt === 'sign' ? '. It has a minus: tick it only if it is right without it' : r.negative ? '. Its minus was taken as money that goes out' : ''}${twin ? `. The same as «${twin.label}»? If they add up, tick both` : ''}`)), period)
      }))
    }
    async function fromLabels(rows, history, currency, lastMonth) {
      const used = rows.filter(r => r.on), draft = blank(), evidence = {}, doubtful = used.filter(r => r.doubt === 'sign' && r.field === 'sales')
      if (!currency) { fail('Say in which currency the figures are.'); return }
      if (history && !history.month && !lastMonth) { fail('Say which is the last month of the sales.'); return }
      if (doubtful.length) { fail('Sales with a minus cannot be used. Untick that row, or correct the file.'); return }
      mine.form.currency = currency; draft.currency = currency
      const monthly = r => ({ v: r.unit === 'quarter' ? r.v / 3 : r.v, unit: r.unit === 'quarter' ? 'month' : r.unit }), perMonth = { day: 30.4375, week: 30.4375 / 7, month: 1, year: 1 / 12 }
      const by = new Map()
      for (const r of used) {
        const one = monthly(r), had = by.get(r.field)
        // two rows of the same thing that the person kept: they add up, in the same period
        by.set(r.field, had ? { ...had, v: had.unit === one.unit ? had.v + one.v : had.v * (perMonth[had.unit] ?? 1) + one.v * (perMonth[one.unit] ?? 1), unit: had.unit === one.unit ? had.unit : 'month', quote: `${had.quote} + ${r.label}: ${r.written}` } : { ...one, quote: `${r.label}: ${r.written}`, cell: r.cell })
      }
      const answers = {}, put = (path, key, target = draft, name = key) => { const r = by.get(key); if (!r) return; target[name] = { v: r.v, unit: r.unit, quote: r.quote }; evidence[path] = { source: mine.file.name, cell: r.cell, quote: r.quote, number: '', start: 0, end: 0, how: 'digits', period: 'said' } }
      for (const key of ['sales', 'cash', 'payroll', 'rent', 'owner', 'other_fixed']) { if (by.get(key)?.v === 0) answers[key] = { v: 0, quote: by.get(key).quote }; else put(key, key) }
      if (answers.sales) { fail('Sales of zero: there is nothing to test yet.'); return }
      if (by.has('loan')) { const loan = {}; put('loans.0.payment', 'loan', loan, 'payment'); draft.loans.push(loan) }
      if (by.has('line') || by.has('drawn')) { draft.line = {}; put('line.limit', 'line', draft.line, 'limit'); put('line.drawn', 'drawn', draft.line, 'drawn') }
      if (by.has('taxes_owed')) answers.taxes_owed = { v: by.get('taxes_owed').v, quote: by.get('taxes_owed').quote }
      const buys = by.get('inputs')
      if (buys) { if (buys.unit === 'percent') answers.inputs = { v: buys.v / 100, quote: buys.quote }; else { const s = { name: 'Suppliers' }; put('suppliers.0.amount', 'inputs', s, 'amount'); draft.suppliers.push(s) } }
      const whole = history ? { month: history.month ?? lastMonth, values: history.values } : undefined
      if (!draft.sales && whole) { const last = whole.values.slice(-12).filter(v => v !== null), v = last.reduce((a, x) => a + x, 0) / last.length; draft.sales = { v, unit: 'month', quote: `average of the last ${last.length} months` } }
      if (draft.sales && !draft.sales.v) { fail('All the months have zero sales: there is nothing to test yet.'); return }
      await take(app, { draft, read: { evidence, conflicts: [], mentioned: [] }, source: 'file', name: nameNow(), history: whole, options: { answers } })
    }
    async function withModel() {
      after.append(el('p', { class: 'small pending' }, 'Reading'))
      // the names of the file and of its sheets stay here: the model gets «table 1», and the page puts the name back
      const tables = mine.file.sheets.slice(0, 3).map((s, i) => ({ id: `table ${i + 1}`, name: mine.file.sheets.length > 1 ? `${mine.file.name}, ${s.name}` : mine.file.name, ...squeeze(s.rows.slice(0, 200)) }))
      const read = await askAI('read', { sources: tables.map(t => ({ id: t.id, kind: 'table', text: toCsv(t.rows) })), door: { ...door }, allowed: ['file'] }).catch(e => ({ failed: true, e }))
      if (read.failed) { found(); fail('The model did not answer. Try again, choose another one, or use the short form.'); return }
      for (const e of Object.values(read.evidence)) { const t = tables.find(x => x.id === e.source); if (t) { e.source = t.name; if (e.cell) e.cell = t.cellOf(e.cell) } }
      const history = mine.file.sheets.map(s => readHistory(s.rows, readNumber)).find(h => h?.month) ?? undefined
      await take(app, { draft: read.draft, read, source: 'file', name: nameNow(), lang: read.lang, history })
    }
    if (mine.file) queueMicrotask(found)
    return [nameBox(), input, drop, after]
  }
  show(way ?? mine.way)
  toPanel()
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const NAMES = { sales: 'Sales', cash: 'Cash', payroll: 'Wages', rent: 'Rent', owner: 'For the owners', loan: 'Loan payments', line: 'Limit of the credit line', drawn: 'Credit line, used', inputs: 'Purchases', other_fixed: 'Other bills', taxes_owed: 'Taxes owed' }
/** On a phone the panel is under the chart: it comes up, below the row of steps. */
function toPanel() { if (narrow()) scrollTo({ top: $('panel').getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }) }

/** The draft becomes a company, takes the place of the example, and the first question is looked for. */
async function take(app, { draft, read = null, source, name, lang = 'en', history, options = {}, edits = {}, country = '' }) {
  Object.assign(mine, started(), { draft, read, source, name, lang, history, country, edits, options: { ...options, name, ...(read ? { read: { evidence: read.evidence, conflicts: read.conflicts, mentioned: read.mentioned, doubts: read.doubts, people: read.people } } : {}) } })
  await build(app)
  toPanel()
  ask(app)
}
async function build(app) {
  const { company, context, origins, checks } = await askAI('build', { draft: mine.draft, options: mine.options })
  if (mine.source === 'form') for (const [k, o] of Object.entries(origins)) if (o.from === 'said' && Object.values(mine.form).includes(o.quote)) origins[k] = { from: 'form' }
  if (mine.history && !mine.options.answers?.sales && mine.draft.sales?.quote.startsWith('average of')) origins.revenue_per_day = { from: 'history', months: mine.history.values.length }
  for (const [path, value] of Object.entries(mine.edits)) { change(company, context, path, value); origins[path] = { from: 'edited' } }
  const x = Object.fromEntries(Object.entries(context).filter(([, v]) => v !== undefined))
  if (mine.country) x.country = mine.country
  mine.checks = checks.filter(c => !mine.settled.has(keyOf(c))).sort((a, b) => b.blocking - a.blocking)
  app.own = { own: true, id: 'mine', company, context: x, origins, history: mine.history, options: app.own?.id === 'mine' && app.own.company?.sector === company.sector ? app.own.options : {}, checks: mine.checks }
  await app.choose(app.own)
}
const keyOf = c => `${c.id}:${c.fields.join()}:${c.quotes?.join() ?? ''}`
/** A number changed by hand has to survive the next answer, and settles what it was asked about. */
export function remember(path, value) {
  if (!mine.draft) return
  mine.edits[path] = value
  const about = path === 'sales_month' || path.startsWith('customers.') ? 'customers-over-sales' : null
  if (about) { mine.checks = mine.checks.filter(c => c.id !== about); if (app().checks) app().checks = mine.checks }
}
const app = () => window.app

// ---- what does not add up: a contradiction is settled by the person, never by us ------------------------------------------------

function settle(app, c) {
  const again = () => build(app).then(() => ask(app)), button = (text, act) => el('button', { class: 'plain', onclick: act }, text), sure = text => button(text, () => { mine.settled.add(keyOf(c)); mine.checks = mine.checks.filter(x => x !== c); app.checks = mine.checks; app.keep(); drawQuestion(app); app.words() })
  const path = c.fields[0]
  if (c.id === 'no-currency') { const s = el('select', { id: 'askCurrency', 'aria-label': 'Currency', onchange: e => { mine.options.currency = e.target.value; mine.form.currency = e.target.value; again() } }, [['', 'Choose'], ...CURRENCIES.map(x => [x, x])].map(([v, n]) => el('option', { value: v }, n))); return [s] }
  if (c.id === 'two-figures') {
    const conflict = mine.options.read?.conflicts.find(x => x.field === path && x.settled === undefined)
    if (!conflict) return [sure('It is right')]
    return conflict.quotes.map((quote, i) => button(`«${quote}»`, async () => {
      const r = await askAI('answer', { text: quote, unit: path === 'cash' ? 'money' : 'money_month', salesPerDay: app.company.revenue_per_day, lang: mine.lang }).catch(() => null)
      conflict.settled = conflict.values[i]
      mine.options.answers = { ...mine.options.answers, [path]: r?.ok ? r.answer : { v: conflict.values[i], quote } }
      again()
    }))
  }
  if (c.id === 'customers-over-sales') {                   // what each one was said to buy, to be corrected; and the sales, when somebody was told in money
    const month = app.company.revenue_per_day * MONTH, times = { day: MONTH, week: MONTH / 7, month: 1, year: 1 / 12 }, say = el('p', { class: 'problem' })
    const boxes = mine.draft.customers.map(k => { const i = el('input', { class: 'box', inputmode: 'decimal', 'aria-label': `${k.name}, % of sales` }); i.value = String(Math.round(k.amount.unit === 'percent' ? k.amount.v : k.amount.v * (times[k.amount.unit] ?? 1) / month * 100)); return i }), told = mine.draft.customers.some(k => k.amount.unit !== 'percent')
    const sales = told ? el('input', { class: 'box', id: 'askSales', inputmode: 'decimal', 'aria-label': 'Sales in a month', placeholder: String(Math.round(month)) }) : null
    const use = () => {
      const v = sales?.value.trim() ? readNumber(sales.value) : null, shares = boxes.map(b => readNumber(b.value))
      if (v !== null && !(v > 0) || shares.some(x => !(x >= 0 && x <= 100))) { say.textContent = 'One of these is not a figure that fits here.'; return }
      if (v !== null) mine.options.answers = { ...mine.options.answers, sales: { v, quote: sales.value } }
      else if (shares.reduce((a, x) => a + x, 0) > 100) { say.textContent = `They still add up to ${Math.round(shares.reduce((a, x) => a + x, 0))}%.`; return }
      else mine.draft.customers.forEach((k, i) => { k.amount = { v: shares[i], unit: 'percent', quote: boxes[i].value } })
      again()
    }
    return [el('div', { class: 'every' }, mine.draft.customers.map((k, i) => el('label', {}, el('span', {}, `${k.name}, % of sales`), boxes[i])), sales ? el('label', {}, el('span', {}, 'Or the sales of a month'), sales) : null), button('Use these', use), say]
  }
  if (c.id === 'period-assumed') {
    const parts = path.split('.'), last = parts.pop(), figure = parts.reduce((o, k) => o?.[k], mine.draft)?.[last]
    if (figure) return ['day', 'week', 'month', 'year'].map(p => button(`a ${p}`, () => { figure.unit = p; const e = mine.options.read?.evidence[path]; if (e) e.period = 'said'; again() }))
  }
  if (c.id === 'doubt') {
    const d = mine.options.read?.doubts?.find(x => x.field === path && x.quote === c.quotes?.[0])
    if (d && ['denied', 'not-in-force', 'copies-are-not-a-policy'].includes(d.why)) return [button('I have it', () => { mine.draft.existing_protections.push({ id: d.field, quote: d.quote }); mine.options.read.doubts = mine.options.read.doubts.filter(x => x !== d); again() }), sure('I do not have it')]
  }
  return [sure('It is right')]
}

// ---- the interviewer: one question at a time, the one that moves the result most -------------------------------------------

let asking = 0
async function ask(app) {
  const turn = ++asking
  mine.question = 'looking'; drawQuestion(app)
  let next
  if (mine.checks.some(c => c.blocking)) next = null
  else try { next = await askAI('question', { draft: mine.draft, options: mine.options, asked: mine.asked, lang: mine.lang }) } catch (e) { console.warn(e); next = 'failed' }
  if (turn !== asking) return
  mine.question = next; drawQuestion(app)
}
/** Why there is no question: enough was said, the limit was reached, or it could not be worked out. They are three things. */
const silence = () => (mine.question === 'failed' ? 'We could not work out what to ask next. The result below still stands on what you gave.' : mine.question?.limit ? `That is the last of our ${mine.question.limit} questions. Any number with dots under it is still a guess.` : mine.asked.length ? 'Nothing left to ask would move the result by two years of 100.' : 'What you said is enough: no other answer would move the result much.')
const UNITS = { money_month: 'a month', money_year: 'a year', money: '', share: '%', days: 'days' }
export function drawQuestion(app) {
  const box = $('question')
  if (!box || app.example || !mine.draft || app.own?.id !== 'mine') return
  const q = mine.question, checks = mine.checks.map(c => el('div', { class: c.blocking ? 'check must' : 'check' }, el('p', {}, tidy(c.text)), el('div', { class: 'row' }, settle(app, c)))), more = app.history ? null : el('details', { class: 'all' }, el('summary', {}, 'Paste your last twelve months of sales'), el('div', { class: 'in' }, pasteBox(app, history => { mine.history = history; app.useHistory(history); drawQuestion(app) })))
  const put = (...nodes) => box.replaceChildren(...checks, ...nodes.filter(Boolean))
  if (mine.checks.some(c => c.blocking)) { put(); return }
  if (q === 'looking') { put(el('p', { class: 'small pending' }, 'Looking for the question that matters most')); return }
  if (!q || q === 'failed' || q.limit) { put(el('p', { class: 'small' }, silence(), q === 'failed' ? [' ', el('button', { class: 'quiet', onclick: () => ask(app) }, 'Try again')] : ''), more); return }
  const problem = el('p', { class: 'problem', role: 'alert' }), input = el('input', { class: 'box', id: 'answer', 'aria-label': q.text, autocomplete: 'off', style: { width: '120px' } })
  const send = async () => {
    const text = input.value.trim(), r = text ? await askAI('answer', { text, unit: q.unit, salesPerDay: app.company.revenue_per_day, lang: mine.lang }).catch(() => null) : null
    if (!r?.ok) { problem.textContent = !r || r.reason === 'no-number' ? 'A number is needed. «None» also works.' : r.reason === 'two-numbers' ? 'There are two numbers there. Leave one.' : 'That number is out of range.'; return }
    mine.options = { ...mine.options, answers: { ...mine.options.answers, [q.key]: r.answer } }; mine.asked.push(q.key)
    await build(app); ask(app)
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send() })
  put(el('div', { class: 'ask1' }, el('p', { class: 'why' }, mine.lang === 'en' ? `This answer can move your result by ${Math.round(q.points * 100)} of 100 years.` : q.why), el('p', { class: 'q' }, q.text),
    el('div', { class: 'row' }, input, el('span', { class: 'small' }, UNITS[q.unit]), el('button', { class: 'plain', id: 'sendAnswer', onclick: send }, 'Answer'), el('button', { class: 'quiet', onclick: () => { mine.asked.push(q.key); ask(app) } }, 'Skip')), problem), more)
}
