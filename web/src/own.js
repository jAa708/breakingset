// «Use my company»: a form, a file or your own words, in the place where the example was told. The chart stays.
import { $, count, el, narrow } from './format.js'
import { readNumber, change } from './company.js'
import { askAI, door, hasAI, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { FileProblem, readFile, readHistory, readLabels, toCsv } from './files.js'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'BRL', 'ARS', 'CLP', 'PEN', 'CAD', 'AUD', 'INR', 'IDR', 'PHP', 'NGN', 'KES', 'ZAR', 'EGP', 'TRY', 'PLN', 'CHF', 'SEK', 'JPY', 'CNY', 'KRW', 'VND']
const blank = () => ({ customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] })

/** What the person has given so far; it survives closing and opening the panel, and is gone with the page. */
const mine = { way: 'form', form: {}, words: '', file: null, draft: null, read: null, history: undefined, options: {}, edits: {}, asked: [], lang: 'en', source: 'form', question: null }

const FIELDS = [
  ['sales', 'Sales in a normal month', 'money'], ['cash', 'Cash in the bank today', 'money'], ['payroll', 'Wages in a month', 'money'], ['rent', 'Rent in a month', 'money'], ['other', 'Other monthly bills', 'money'],
  ['loan', 'Loan payments in a month', 'money'], ['owner', 'What the owner takes in a month', 'money'], ['inputs', 'Purchases, % of sales', '%'], ['share', 'Largest customer, % of sales', '%'], ['pays', 'That customer pays after, days', 'days'], ['line', 'Credit line not used yet', 'money']
]

export async function open(app) {
  if (app.step !== 1) app.go(1)
  const panel = $('p1'), sectors = await askAI('sectors').catch(() => [])
  const body = el('div', {}), problem = el('p', { class: 'problem', role: 'alert' })
  const ways = { form: 'A short form', words: 'Your words', file: 'A file' }
  const tabs = el('div', { class: 'which', role: 'group', 'aria-label': 'Ways to tell it' }, Object.entries(ways).map(([k, name]) => el('button', { 'data-way': k, onclick: () => show(k) }, name)), el('button', { class: 'mine', onclick: () => app.redrawCompany() }, 'Back'))
  panel.replaceChildren(el('h2', {}, 'Your company'), el('p', { class: 'lead', style: { marginBottom: '10px' } }, 'Nothing is stored. Close the page and it is gone, unless you copy the link.'), tabs, body, problem)
  const show = way => {
    mine.way = way; problem.textContent = ''
    for (const b of tabs.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === way))
    body.replaceChildren(...{ form: theForm, words: theWords, file: theFile }[way]())
  }
  const fail = text => { problem.textContent = text; problem.scrollIntoView({ block: 'nearest' }) }

  // ---- the form ----
  function theForm() {
    const f = mine.form
    const pick = (key, options) => { const s = el('select', { id: 'f_' + key, onchange: e => { f[key] = e.target.value } }, options.map(([value, name]) => el('option', { value }, name))); s.value = f[key] ?? options[0][0]; return s }
    return [
      el('div', { class: 'every form' },
        el('label', {}, el('span', {}, 'Its name'), el('input', { id: 'f_name', class: 'wide', value: f.name ?? '', maxlength: 60, autocomplete: 'off', oninput: e => { f.name = e.target.value } })),
        el('label', {}, el('span', {}, 'What it does'), pick('sector', [['', 'Choose'], ...sectors.map(s => [s.id, s.label])])),
        el('label', {}, el('span', {}, 'Currency'), pick('currency', CURRENCIES.map(c => [c, c]))),
        FIELDS.map(([key, name]) => el('label', {}, el('span', {}, name), el('input', { id: 'f_' + key, class: 'box', inputmode: 'decimal', autocomplete: 'off', placeholder: 'typical', value: f[key] ?? '', oninput: e => { f[key] = e.target.value } })))),
      el('p', { class: 'small', style: { margin: '8px 0 12px' } }, 'Leave empty what you do not know: it takes the typical value of the sector, marked as such.'),
      el('button', { class: 'go', id: 'buildForm', onclick: fromForm }, 'Show my company')]
  }
  async function fromForm() {
    const f = mine.form, draft = blank(), bad = []
    const num = (key, unit) => {
      const text = (f[key] ?? '').trim()
      if (!text) return undefined
      const v = readNumber(text)
      if (!Number.isFinite(v) || v < 0 || ((unit === 'percent') && v > 100)) { bad.push(FIELDS.find(x => x[0] === key)[1].toLowerCase()); return undefined }
      return { v, unit, quote: text }
    }
    if (f.sector) draft.sector = f.sector
    draft.currency = f.currency ?? 'USD'
    const put = (key, value) => { if (value) draft[key] = value }
    put('sales', num('sales', 'month')); put('cash', num('cash', 'money')); put('payroll', num('payroll', 'month')); put('rent', num('rent', 'month')); put('other_fixed', num('other', 'month')); put('owner', num('owner', 'month'))
    const options = {}, loan = num('loan', 'month'), line = num('line', 'money'), inputs = num('inputs', 'percent'), share = num('share', 'percent'), pays = num('pays', 'days')
    if (loan?.v) draft.loans.push({ payment: loan })
    if (line) draft.line = { limit: line }
    if (inputs?.v) options.answers = { inputs: { v: inputs.v / 100, quote: inputs.quote } }
    if (share?.v) draft.customers.push({ name: 'The largest customer', amount: share, ...(pays ? { pays_in: pays } : {}) })
    if (bad.length) { fail(`This cannot be read as a number: ${bad.join(', ')}.`); return }
    if (!draft.sales && !draft.payroll && !draft.cash) { fail('Give at least the sales of a month. The rest can be typical.'); return }
    await take(app, { draft, source: 'form', name: f.name?.trim() || 'My company', options })
  }

  // ---- words ----
  function theWords() {
    const box = el('textarea', { id: 'words', rows: 9, maxlength: 12000, placeholder: 'In any language. For example: We are a small print shop. We sell about 40,000 a month, half of it to one publisher who pays after two months. Paper costs us a third of that…', oninput: e => { mine.words = e.target.value } })
    box.value = mine.words
    const where = el('p', { class: 'small where', id: 'where' })
    const go = el('button', { class: 'go', id: 'readWords' })
    const refresh = () => {
      where.replaceChildren(hasAI() ? whereItGoes() + ' ' : 'Reading words needs a model, and none is connected. ', el('button', { class: 'quiet', onclick: async () => { await chooseDoor(); refresh() } }, hasAI() ? 'Change' : 'Choose one'), hasAI() ? '' : ' or use the short form.')
      go.textContent = 'Read it'; go.disabled = !hasAI()
    }
    go.onclick = async () => {
      if (mine.words.trim().length < 20) { fail('Write a few sentences: what it sells, to whom, what it pays each month and how much cash it has.'); return }
      go.disabled = true; go.textContent = 'Reading'; problem.textContent = ''
      try {
        const read = await askAI('read', { sources: [{ id: 'words', kind: 'words', text: mine.words }], door: { ...door }, allowed: ['typed'] })
        if (read.failed) { fail('The model did not answer. Try again, choose another one, or use the short form.'); refresh(); return }
        await take(app, { draft: read.draft, read, source: 'words', name: 'My company', lang: read.lang })
      } catch (e) { fail('The words could not be read: ' + e.message); refresh() }
    }
    refresh()
    return [box, where, go]
  }

  // ---- a file ----
  function theFile() {
    const input = el('input', { type: 'file', id: 'file', class: 'unseen', accept: '.csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', onchange: e => opened(e.target.files[0]) })
    const after = el('div', { id: 'fileAfter' })
    const drop = el('label', { class: 'drop', for: 'file' }, el('b', {}, 'Drop a file here, or choose one'), 'CSV, Excel (.xlsx) or text. It is opened on this computer.')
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
      const labels = f.sheets.map(s => readLabels(s.rows, readNumber)).find(Boolean) ?? null, history = f.sheets.map(s => readHistory(s.rows, readNumber)).find(Boolean) ?? null
      const sheet = f.sheets[0], use = Boolean(labels || history)
      const names = { sales: 'sales', cash: 'cash', payroll: 'wages', rent: 'rent', owner: 'what the owner takes', loan: 'loan payments', line: 'credit line', inputs: 'purchases', other_fixed: 'other bills' }
      after.replaceChildren(...[
        el('div', { class: 'peek' }, el('table', {}, sheet.rows.filter(r => r.some(Boolean)).slice(0, 7).map(r => el('tr', {}, r.slice(0, 4).map(c => el('td', {}, c.slice(0, 28))))))),
        el('p', { class: 'small' }, `${f.name}: ${count(sheet.rows.length)} rows${f.sheets.length > 1 ? `, ${f.sheets.length} sheets` : ''}. `, history ? `${history.values.length} months of sales found. ` : '', labels ? `Found by its labels: ${Object.keys(labels).map(k => names[k]).join(', ')}.` : ''),
        use ? el('button', { class: 'go', id: 'useFile', onclick: () => fromLabels(labels, history) }, 'Use these figures') : el('p', { class: 'small' }, 'No row here says «sales», «wages» or «cash». A model can read it better, or use the short form.'),
        el('p', { class: 'small where' }, hasAI() ? whereItGoes('only these tables') + ' ' : '', el('button', { class: 'quiet', onclick: async () => { if (hasAI()) await withModel(); else { await chooseDoor(); found() } } }, hasAI() ? 'Read it with the model' : 'Connect a model to read it'))
      ].filter(Boolean))
    }
    async function fromLabels(labels, history) {
      const draft = blank(), evidence = {}, l = labels ?? {}
      const put = (path, key, target = draft, name = key) => { if (!l[key]) return; target[name] = { v: l[key].v, unit: l[key].unit, quote: l[key].quote }; evidence[path] = { source: mine.file.name, cell: l[key].cell, quote: l[key].quote, number: '', start: 0, end: 0, how: 'digits', period: 'said' } }
      for (const key of ['sales', 'cash', 'payroll', 'rent', 'owner', 'other_fixed']) put(key, key)
      if (l.loan) { const loan = {}; put('loans.0.payment', 'loan', loan, 'payment'); draft.loans.push(loan) }
      if (l.line) { draft.line = {}; put('line.limit', 'line', draft.line, 'limit') }
      if (l.inputs) { const s = { name: 'Suppliers' }; put('suppliers.0.amount', 'inputs', s, 'amount'); draft.suppliers.push(s) }
      if (!draft.sales && history) { const last = history.values.slice(-12), v = last.reduce((a, x) => a + (x ?? 0), 0) / last.length; draft.sales = { v, unit: 'month', quote: `average of the last ${last.length} months` } }
      await take(app, { draft, read: { evidence, conflicts: [], mentioned: [] }, source: 'file', name: 'My company', history: history ?? undefined })
    }
    async function withModel() {
      after.append(el('p', { class: 'small' }, 'Reading'))
      const sources = mine.file.sheets.slice(0, 3).map(s => ({ id: mine.file.sheets.length > 1 ? `${mine.file.name}, ${s.name}` : mine.file.name, kind: 'table', text: toCsv(s.rows.slice(0, 200)) }))
      const read = await askAI('read', { sources, door: { ...door }, allowed: ['file'] }).catch(e => ({ failed: true, e }))
      if (read.failed) { found(); fail('The model did not answer. Try again, choose another one, or use the short form.'); return }
      const history = mine.file.sheets.map(s => readHistory(s.rows, readNumber)).find(Boolean) ?? undefined
      await take(app, { draft: read.draft, read, source: 'file', name: 'My company', lang: read.lang, history })
    }
    if (mine.file) queueMicrotask(found)
    return [input, drop, after]
  }
  show(mine.way)
  toPanel()
}
/** On a phone the panel is under the chart: it comes up, below the row of steps. */
function toPanel() { if (narrow()) scrollTo({ top: $('panel').getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }) }

/** The draft becomes a company, takes the place of the example, and the first question is looked for. */
async function take(app, { draft, read = null, source, name, lang = 'en', history, options = {} }) {
  Object.assign(mine, { draft, read, source, name, lang, history, options: { ...options, name, ...(read ? { read: { evidence: read.evidence, conflicts: read.conflicts, mentioned: read.mentioned } } : {}) }, edits: {}, asked: [], question: null })
  await build(app)
  toPanel()
  ask(app)
}
async function build(app) {
  const built = await askAI('build', { draft: mine.draft, options: mine.options })
  const { company, context, origins, checks } = built
  if (mine.source === 'form') for (const [k, o] of Object.entries(origins)) if (o.from === 'said') origins[k] = { from: 'form' }
  for (const [path, value] of Object.entries(mine.edits)) { change(company, context, path, value); origins[path] = { from: 'edited' } }
  mine.checks = checks
  const x = Object.fromEntries(Object.entries(context).filter(([, v]) => v !== undefined))
  app.own = { own: true, id: 'mine', company, context: x, origins, history: mine.history }
  await app.choose(app.own)
}
/** A number changed by hand has to survive the next answer. */
export function remember(path, value) { if (mine.draft) mine.edits[path] = value }

// ---- the interviewer: one question at a time, the one that moves the result most -------------------------------------------

async function ask(app) {
  mine.question = 'looking'; drawQuestion(app)
  try { mine.question = await askAI('question', { draft: mine.draft, options: mine.options, asked: mine.asked, lang: mine.lang }) } catch { mine.question = null }
  drawQuestion(app)
}
export function drawQuestion(app) {
  const box = $('question')
  if (!box || app.example || !mine.draft) return
  const q = mine.question
  const checks = (mine.checks ?? []).map(c => el('p', { class: 'check' }, c.text))
  if (q === 'looking') { box.replaceChildren(...checks, el('p', { class: 'small pending' }, 'Looking for the question that matters most')); return }
  if (!q) { box.replaceChildren(...checks, el('p', { class: 'small' }, mine.asked.length ? 'Nothing left to ask would move the result by two years of 100.' : 'What you said is enough: no other answer would move the result much.')); return }
  const unit = { money_month: 'a month', money: '', share: '%', days: 'days' }[q.unit], problem = el('p', { class: 'problem', role: 'alert' })
  const input = el('input', { class: 'box', id: 'answer', 'aria-label': q.text, autocomplete: 'off', style: { width: '120px' } })
  const send = async () => {
    const text = input.value.trim(), r = text ? await askAI('answer', { text, unit: q.unit, salesPerDay: app.company.revenue_per_day, lang: mine.lang }) : null
    if (!r?.ok) { problem.textContent = !r || r.reason === 'no-number' ? 'A number is needed. «None» also works.' : r.reason === 'two-numbers' ? 'There are two numbers there. Leave one.' : 'That number is out of range.'; return }
    mine.options = { ...mine.options, answers: { ...mine.options.answers, [q.key]: r.answer } }; mine.asked.push(q.key)
    await build(app); ask(app)
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send() })
  box.replaceChildren(...checks, el('div', { class: 'ask1' }, el('p', { class: 'why' }, mine.lang === 'en' ? `This answer can move your result by ${Math.round(q.points * 100)} of 100 years.` : q.why), el('p', { class: 'q' }, q.text),
    el('div', { class: 'row' }, input, el('span', { class: 'small' }, unit), el('button', { class: 'plain', id: 'sendAnswer', onclick: send }, 'Answer'), el('button', { class: 'quiet', onclick: () => { mine.asked.push(q.key); ask(app) } }, 'Skip')), problem))
}
