// «Use my company»: a form, a file or your own words, in the place where the example was told. The chart stays.
import { $, about, count, el, lower, narrow, tidy, upper, word } from './format.js'
import { MONTH, change, number, originOf } from './company.js'
import { isPercent, otherCurrency, readNumber } from './numbers.js'
import { LIMIT, companyProblem } from './limits.js'
import { HOSTED_AI } from '../config.js'
import { askAI, canRead, door, hasAI, technical, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'
import { FileProblem, cutWords, hiddenWords, monthsIn, readFile, readLabels, squeeze, toCsv } from './files.js'
import { offered, reachable, readerBlock, sentences } from './local.js'
import { pasteBox } from './result.js'
import { READING } from './reading.js'
import { reviewPanel } from './review.js'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'BRL', 'ARS', 'CLP', 'PEN', 'CAD', 'AUD', 'NZD', 'INR', 'IDR', 'PHP', 'NGN', 'KES', 'ZAR', 'EGP', 'TRY', 'PLN', 'CHF', 'SEK', 'NOK', 'DKK', 'JPY', 'CNY', 'KRW', 'VND']
const blank = () => ({ customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] })
const started = () => ({ draft: null, read: null, history: undefined, options: {}, edits: {}, asked: [], guesses: [], taken: null, checks: [], settled: new Set(), lang: 'en', source: 'form', name: 'My company', country: '', question: null })

/** What the person has given so far; it survives closing and opening the panel, and is gone with the page. */
/** Whether the files of the small reader are where they should be: null while nobody has asked. */
let readerHere = null
const mine = { way: 'form', form: {}, words: '', file: null, ...started() }

/** A file that is being opened, or words that a model is reading. A newer one, or going back, leaves the older ones without effect when they arrive. */
let reading = 0
/** What a model can be given at once, in letters, and of a workbook: its first sheets, and of each one its first rows under the heading. */
const SENT = { letters: 12_000, sheets: 3, rows: 60 }

/** [key of the answer, name, unit, what an empty box means]. The same keys as the questions of the interviewer, in the words and the order in which an owner thinks of them. */
const USUAL = 'usual', NONE = 'none'
const BASIC = [
  ['What comes in', [['sales', 'Sales in a normal month, without VAT', 'money_month', 'needed'], ['share', 'Largest customer, % of sales', 'share', USUAL], ['pays', 'Days it takes to pay you', 'terms', USUAL], ['customers_pay_days', 'Days the others take to pay you', 'days', USUAL]]],
  ['What goes out', [['inputs', 'Goods and materials, % of sales', 'share', USUAL], ['suppliers_paid_days', 'Days you take to pay suppliers', 'days', USUAL], ['payroll', 'Wages in a month, with taxes', 'money_month', USUAL], ['rent', 'Rent in a month', 'money_month', USUAL], ['other_fixed', 'Other bills in a month', 'money_month', USUAL], ['owner', 'What the owners take in a month', 'money_month', USUAL]]],
  ['What you have and what you owe', [['cash', 'In the bank today', 'money', USUAL], ['line_limit', 'Overdraft or credit line: its limit', 'money', NONE], ['line_drawn', 'Already used of it', 'money', NONE], ['loan_payment', 'Loan payments in a month', 'money_month', NONE], ['loan_months', 'Months left of the loan', 'months', USUAL]]]
]
const MORE = [
  ['taxes_owed', 'VAT and wage tax collected, still owed', 'money', NONE], ['tax_year', 'Tax on profits paid last year', 'money_year', USUAL], ['stock_days', 'Days that goods wait before you sell them', 'days', USUAL],
  ['equipment_year', 'Machines, vehicles and works, last year', 'money_year', USUAL], ['payroll_with_customer', 'Wages that stop if the largest customer leaves, %', 'share', USUAL]
]
const FIELDS = [...BASIC.flatMap(([, rows]) => rows), ...MORE]
/** What is changed by hand on the page answers the question about it. */
const ANSWERS = [[/^customers\.\d+\.pays_in_days$/, 'customers_pay_days'], [/^suppliers\.\d+\.paid_in_days$/, 'suppliers_paid_days'], [/^suppliers\.\d+\.stock_days$/, 'stock_days'], [/^customers\.\d+\.share$/, 'biggest_customer'], [/^sales_month$/, 'sales'], [/^cash$/, 'cash'], [/^payroll_month$/, 'payroll'], [/^rent_month$/, 'rent'], [/^other_fixed_month$/, 'other_fixed'],
  [/^owner_month$/, 'owner'], [/^purchases$/, 'inputs'], [/^line\.limit$/, 'line_limit'], [/^line\.drawn$/, 'line_drawn'], [/^tax_month$/, 'tax_year'], [/^loans\.0\.payment_month$/, 'loan_payment'], [/^context\.(\w+)$/, null]]
const answerOf = path => { for (const [shape, key] of ANSWERS) { const m = shape.exec(path); if (m) return key ?? m[1] } return null }

export async function open(app, way) {
  app.blank()
  const panel = $('p1'), known = await askAI('sectors').catch(() => ({ sectors: [], countries: [] }))
  const body = el('div', {}), problem = el('p', { class: 'problem', role: 'alert' }), ways = { ...(canRead() && { words: 'Your own words' }), form: 'A short form', file: 'A file' }
  const tabs = el('div', { class: 'which', role: 'group', 'aria-label': 'Ways to tell it' }, Object.entries(ways).map(([k, name]) => el('button', { 'data-way': k, onclick: () => show(k) }, name)), el('button', { class: 'mine', onclick: () => { reading++; app.leave() } }, 'Back'))
  panel.replaceChildren(el('h2', { id: 'formTitle' }, 'Your company'), el('p', { class: 'small', style: { marginBottom: '10px' } }, 'Nothing is stored and nothing is sent. Close the page and it is gone.'), tabs, body, problem)
  const show = to => {
    $('marked').hidden = true; app.form = null; app.words()
    if (!ways[to]) to = 'form'
    mine.way = to; problem.textContent = ''
    for (const b of tabs.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === to))
    body.replaceChildren(...{ form: theForm, words: theWords, file: theFile }[to]())
  }
  /** What is wrong is said beside its box, or at the end when it belongs to none. */
  const fail = (text, key) => {
    const box = key && $('f_' + key), row = box?.closest('label')
    if (!row) { problem.textContent = text; problem.scrollIntoView({ block: 'center' }); return false }
    const say = row.querySelector('.problem') ?? row.appendChild(el('span', { class: 'problem', role: 'alert' }))
    say.textContent = text; box.setAttribute('aria-invalid', 'true')
    const clear = () => { say.remove(); box.removeAttribute('aria-invalid') }
    box.addEventListener('input', clear, { once: true }); box.addEventListener('change', clear, { once: true })
    box.focus({ preventScroll: true }); row.scrollIntoView({ block: 'center' }); return false
  }
  const nameBox = () => el('label', { class: 'named' }, el('span', {}, 'Its name'), el('input', { id: 'f_name', class: 'wide', value: mine.form.name ?? '', maxlength: 60, autocomplete: 'off', placeholder: 'My company', oninput: e => { mine.form.name = e.target.value } }))
  const nameNow = () => mine.form.name?.trim() || 'My company'

  // ---- the form ----
  function theForm() {
    const f = mine.form
    const pick = (key, options) => { const s = el('select', { id: 'f_' + key, onchange: e => { f[key] = e.target.value } }, options.map(([value, name]) => el('option', { value }, name))); s.value = f[key] ?? options[0][0]; return s }
    const row = ([key, name, unit, empty]) => el('label', {}, el('span', {}, name), el('input', { id: 'f_' + key, class: 'box', inputmode: unit === 'terms' ? 'text' : 'decimal', autocomplete: 'off', placeholder: empty, value: f[key] ?? '', oninput: e => { f[key] = e.target.value; if (key === 'sales') problem.textContent = '' } }))
    const names = new Intl.DisplayNames('en', { type: 'region' })
    return [
      el('div', { class: 'every form' }, nameBox(),
        el('label', {}, el('span', {}, 'What it does'), pick('sector', [['', 'Choose'], ...known.sectors.map(s => [s.id, s.label])])),
        el('label', {}, el('span', {}, 'Country, for its taxes'), pick('country', [['', 'Another one'], ...known.countries.map(c => [c, names.of(c)]).sort((a, b) => a[1].localeCompare(b[1]))])),
        el('label', {}, el('span', {}, 'Currency'), pick('currency', [['', 'Choose'], ...CURRENCIES.map(c => [c, c])]))),
      ...BASIC.map(([title, rows]) => el('div', { class: 'every form' }, el('h3', {}, title), rows.map(row))),
      el('details', { class: 'all', open: MORE.some(([k]) => f[k]) }, el('summary', {}, 'More, if you know it'), el('div', { class: 'every form' }, MORE.map(row))),
      el('p', { class: 'small', style: { margin: '10px 0 4px' } }, '«Usual»: if it is empty we take the usual figure of your trade, and mark it. «None»: empty means none. If customers pay you before, write the days with a minus.')]
  }
  async function fromForm() {
    const f = mine.form, draft = blank(), given = {}
    problem.textContent = ''
    for (const [key, name, unit] of FIELDS) {
      const text = (f[key] ?? '').trim()
      if (!text) continue
      const v = readNumber(text), share = unit === 'share', time = unit === 'days' || unit === 'terms' || unit === 'months', low = unit === 'terms' ? -LIMIT.before : 0, high = share ? 100 : unit === 'months' ? 600 : time ? 365 : LIMIT.sales
      if (Number.isNaN(v) || (isPercent(text) && !share)) return fail('This cannot be read as a number.', key)
      if (!f.currency && !share && !time) return fail('Choose the currency first: the prices of the protections depend on it.', 'currency')
      if (otherCurrency(text, share || time ? 'none' : f.currency)) return fail(share || time ? 'This is money, and here goes something else.' : `This is not in ${f.currency}. Give all the figures in one currency.`, key)
      if (v < low || v > high) return fail(`From ${count(low)} to ${count(high)}.`, key)
      given[key] = { v: share ? v / 100 : time ? Math.round(v) : v, quote: text }
    }
    if (!given.sales) return fail('This one is needed: the sales of a normal month. The rest can wait.', 'sales')
    if (given.sales.v === 0) return fail('With no sales there is nothing to test yet.', 'sales')
    if (!f.currency) return fail('Choose the currency.', 'currency')
    if (given.line_drawn && !(given.line_limit?.v >= given.line_drawn.v)) return fail(given.line_limit ? 'This is more than its limit.' : 'Write its limit too.', given.line_limit ? 'line_drawn' : 'line_limit')
    if (given.loan_months && !given.loan_payment) return fail('Write what you pay each month for it.', 'loan_payment')
    if (!given.share && (given.pays || given.payroll_with_customer)) return fail('How much does it buy? Write 0 if there is no large customer.', 'share')
    if (f.sector) draft.sector = f.sector
    draft.currency = f.currency
    const { share, pays, line_limit, line_drawn, loan_payment, loan_months, ...answers } = given
    if (share?.v) draft.customers.push({ name: 'The largest customer', amount: { v: share.v * 100, unit: 'percent', quote: share.quote }, ...(pays && pays.v >= 0 ? { pays_in: { v: pays.v, unit: 'days', quote: pays.quote } } : {}) })
    if (share && !share.v) answers.biggest_customer = { v: 0, quote: share.quote }
    if (line_limit?.v || line_drawn?.v) draft.line = { limit: { v: line_limit?.v || line_drawn.v, unit: 'money', quote: (line_limit ?? line_drawn).quote }, ...(line_drawn ? { drawn: { v: line_drawn.v, unit: 'money', quote: line_drawn.quote } } : {}) }
    else answers.line_limit = { v: 0, quote: line_limit?.quote ?? 'none' }                                      // an empty box says «none» there: it is not asked again
    if (loan_payment?.v) draft.loans.push({ payment: { v: loan_payment.v, unit: 'month', quote: loan_payment.quote }, ...(loan_months ? { months_left: { v: loan_months.v, unit: 'months', quote: loan_months.quote } } : {}) })
    else answers.loan_payment = { v: 0, quote: loan_payment?.quote ?? 'none' }
    const edits = {}
    if (share?.v && pays?.v < 0) edits['customers.0.pays_in_days'] = pays.v
    return accept({ draft, source: 'form', name: nameNow(), options: { answers }, edits, country: f.country ?? '' })
  }

  /** The company takes its place on the page, or the panel stays and says why it cannot. */
  async function accept(what) { const wrong = await take(app, what); return wrong ? fail(wrong) : true }
  /** The large button and the one under the panel: whatever the way, first it has to be a company. `run`: then its years. */
  app.submit = async run => {
    const good = await (mine.way === 'form' ? fromForm() : mine.way === 'file' ? useFile() : useWords(run))
    if (good && run && !app.typing && !app.blocked().length) app.start()
  }
  let useFile = () => fail('Choose a file first, or use the short form.'), useWords = () => false
  /** The very text that a model would get, before it gets it. */
  const exactly = sources => askAI('whatRead', { sources })

  // ---- words ----
  function theWords() {
    // nobody here can read: it is said before anybody writes, and shown how it is done
    if (!hasAI() && !technical && readerHere !== true) {
      if (!offered || readerHere === false) queueMicrotask(() => theRecorded())
      else reachable().then(yes => { readerHere = yes; if (mine.way === 'words' && app.typing) show('words') })
      return [el('p', { class: 'small pending' }, 'One moment')]
    }
    const box = el('textarea', { id: 'words', rows: 9, 'aria-label': 'Your company, in your words', placeholder: 'In any language. For example: We are a small print shop. We sell about 40,000 dollars a month, half of it to one publisher who pays after two months. Paper costs us a third of that…', oninput: e => { mine.words = e.target.value } })
    box.value = mine.words
    const where = el('p', { class: 'small where', id: 'where' }), go = el('button', { class: 'go', id: 'readWords' })
    const refresh = () => {
      where.hidden = !hasAI() && !technical
      where.replaceChildren(hasAI() ? whereItGoes('what you write here, word by word') + ' ' : 'No model is connected. ', technical ? el('button', { class: 'quiet', onclick: async () => { await chooseDoor(); refresh() } }, hasAI() ? 'Change' : 'Connect one') : '')
      go.textContent = 'Read it'; go.disabled = go.hidden = !hasAI()
    }
    /** Is there something to read, and does it fit? */
    const enough = () => {
      problem.textContent = ''
      if (mine.words.trim().length < 20) { fail('Write a few sentences: what it sells, to whom, what it pays each month and how much cash it has.'); return false }
      if (mine.words.length > SENT.letters) { fail(`That is ${count(mine.words.length)} letters, and ${count(SENT.letters)} can be read at once. Nothing was cut and nothing was sent: leave the part about sales, customers, bills and cash.`); return false }
      return true
    }
    /** With the small reader of this browser: what it fills in is shown line by line, and used only when the person has seen it. */
    const readHere = async () => {
      const turn = ++reading, read = await askAI('read', { sources: [{ id: 'words', kind: 'words', text: mine.words }], door: { kind: 'browser' }, allowed: [] })
      if (turn !== reading) return true
      if (read.failed) return false
      const { SAY, OWNER } = await sentences()
      showWords(mine.words, read, 'What the AI read in your words', 'Check each line before it is used. Nothing left this computer.')
      body.replaceChildren(...reviewPanel({
        read, sectors: known.sectors, currencies: CURRENCIES, exam: OWNER.en, say: SAY,
        ask: (text, currency) => (otherCurrency(text, currency) ? { ok: false, say: `that is not in ${currency}, the currency that is chosen.` } : askAI('answer', { text, unit: 'money_month', salesPerDay: 0, lang: read.lang, currency: currency || undefined })),
        accept: ({ read: left, answers }) => take(app, { draft: left.draft, read: left, source: 'words', name: nameNow(), lang: read.lang, options: { answers } }).then(running), back: () => show('words')
      }))
      useWords = fromReview
      toPanel()
      return true
    }
    go.onclick = async () => {
      if (!enough()) return false
      const turn = ++reading
      go.disabled = true; go.textContent = 'Reading'; problem.textContent = ''
      try {
        const read = await askAI('read', { sources: [{ id: 'words', kind: 'words', text: mine.words }], door: { ...door }, allowed: ['typed'] })
        if (turn !== reading) return false
        if (read.failed) { refresh(); return fail('The model did not answer. Try again, or use the short form: it does the same job.') }
        const good = await accept({ draft: read.draft, read, source: 'words', name: nameNow(), lang: read.lang }); if (turn === reading) refresh()
        return good
      } catch (e) { console.warn(e); if (turn !== reading) return false; refresh(); return fail('The words could not be read. Try again, or use the short form.') }
    }
    // what was read is seen before its years are run
    useWords = async () => { if (hasAI()) await go.onclick(); else if (!enough()) return false; else fail('Press the button under your words to read them, or use the short form.'); return false }
    refresh()
    const exact = el('details', { class: 'all exact' }, el('summary', {}, 'See exactly what would be sent'), el('pre', { id: 'exactWords' }))
    exact.addEventListener('toggle', async () => { if (exact.open) $('exactWords').textContent = mine.words.trim() ? (await exactly([{ id: 'words', kind: 'words', text: mine.words }]).catch(() => ({ yours: '' }))).yours : 'Nothing yet.' })
    const here = readerBlock({ enough, read: readHere, cannot: why => { if (mine.way === 'words' && !mine.words.trim()) theRecorded(why) } })
    const seen = READING && !hasAI() ? el('p', { class: 'small' }, 'Not on this computer, or no time to wait? ', el('button', { class: 'quiet', id: 'seeRecorded', onclick: () => theRecorded() }, 'See a recorded reading')) : null
    return (hasAI() || !here ? [box, nameBox(), where, hasAI() ? exact : null, go, here] : [box, nameBox(), here, seen, where, go]).filter(Boolean)
  }

  /** After the review: whoever pressed the large button wants its years too. */
  let runs = false
  const running = wrong => { if (!wrong && runs) app.start(); runs = false; return wrong }, fromReview = async run => { runs = run; $('r_use')?.click(); return false }
  /** The words of the owner, large, in the place of the chart, with each fact marked where it is. That is all that the model does: the number is read by code. */
  function showWords(words, read, q, how) {
    app.form = { q, how }; app.words()
    $('marked').hidden = false; $('marked').replaceChildren(el('blockquote', {}, markedText(words, read)), el('p', {}, el('mark', {}, 'Underlined'), ': a fact that the AI marked. Code reads the number in it: the AI never writes one.'), ...(read.unused ?? []).slice(0, 2).map(u => el('p', { class: 'unused' }, (READING?.unused ?? 'It did not know where to put {figure}: «{context}».').replace('{figure}', u.text).replace('{context}', u.context))))
  }
  function markedText(words, read) {
    const spots = Object.values(read.evidence).filter(e => e.end > e.start && (e.source === 'words' || !e.source)).sort((a, b) => a.start - b.start), told = []
    let at = 0
    for (const e of spots) { if (e.start < at) continue; told.push(words.slice(at, e.start), el('mark', {}, words.slice(e.start, e.end))); at = e.end }
    return [...told, words.slice(at)]
  }
  /** What the small reader did once with the words of an invented print shop: the same review that a visitor gets, with the words marked, and it can be run. */
  async function theRecorded(why = '') {
    const turn = ++reading, r = await askAI('recordedReading').catch(e => { console.warn(e); return null })
    if (turn !== reading) return
    if (!r) { show('form'); fail('The recorded reading did not load. The short form does the same job.'); return }
    const say = { sector: 'The small model often misses the trade, so it is always asked.', sales: 'Is this the total of everything it sells? It is always asked.', loan: 'What is this payment?', who: 'who is it' }
    const said = `${why ? `${why} ` : ''}${READING.said.replace('{date}', dayOf(READING.on))}`
    showWords(r.words, r.read, 'What the AI reads in the words of an owner', said)
    body.replaceChildren(narrow() ? el('p', { class: 'small', id: 'recorded' }, el('strong', {}, said)) : el('span', { id: 'recorded' }), narrow() ? el('blockquote', { class: 'told_' }, markedText(r.words, r.read)) : '', ...reviewPanel({
      read: r.read, sectors: known.sectors, currencies: CURRENCIES, exam: READING.exam, say, unused: READING.unused, backWords: 'Back',
      ask: (text, currency) => askAI('answer', { text, unit: 'money_month', salesPerDay: 0, lang: 'en', currency: currency || undefined }),
      accept: ({ read: left, answers }) => take(app, { draft: left.draft, read: left, source: 'words', name: 'Tidewater Print', lang: 'en', options: { answers }, invented: 'print-shop' }).then(running), back: () => show(readerHere || hasAI() || technical ? 'words' : 'form')
    }))
    useWords = fromReview
    toPanel()
  }
  const dayOf = iso => { const [, m, d] = iso.split('-'); return `${+d} ${MONTHS[+m - 1]}` }

  // ---- a file ----
  function theFile() {
    const input = el('input', { type: 'file', id: 'file', class: 'unseen', accept: '.csv,.tsv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', onchange: async e => { const [file] = e.target.files; await opened(file); if (typeof e.target.value === 'string') e.target.value = '' } }), after = el('div', { id: 'fileAfter' })
    const drop = el('label', { class: 'drop', for: 'file' }, el('b', {}, 'Drop a file here, or choose one'), 'CSV, Excel (.xlsx) or text. Useful: your sales month by month, or the profit and loss of last year. It is opened on this device.'), sample = el('p', { class: 'small', style: { marginTop: '8px' } }, 'Not sure what to ask for? ', el('a', { href: `data:text/csv;charset=utf-8,${encodeURIComponent('Item,In a month\nSales,40000\nPurchases,14000\nWages,12000\nRent,2200\nOther bills,3100\nLoan payment,900\nCash in the bank,25000\n')}`, download: 'sample.csv' }, 'A sample with the rows that help'), '.')
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on') })
    drop.addEventListener('dragleave', () => drop.classList.remove('on'))
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); if (e.dataTransfer.files.length > 1) { fail('One file at a time, please: none of them was opened.'); return } opened(e.dataTransfer.files[0]) })
    async function opened(file) {
      if (!file) return
      const turn = ++reading                                                 // the last one that was chosen is the one that counts, whichever is opened first
      problem.textContent = ''; mine.file = null; after.replaceChildren(el('p', { class: 'small' }, 'Opening it'))
      let read
      try { read = await readFile(file) } catch (e) { if (turn === reading) { after.replaceChildren(); fail(e instanceof FileProblem ? e.message : 'That file could not be opened.') } return }
      if (turn !== reading) return
      mine.file = read
      if (read.kind === 'table') {
        const many = read.sheets.length > 1
        read.rows = read.sheets.flatMap(s => readLabels(s.rows, readNumber).map(r => ({ ...r, at: many ? `«${s.name}», cell ${r.cell}` : `cell ${r.cell}` })))
        const months = read.sheets.map(s => ({ name: s.name, ...monthsIn(s.rows, readNumber) }))
        read.months = months.filter(m => m.history); read.trouble = read.months.length ? null : months.find(m => m.trouble)?.trouble ?? null
        read.sheet = read.sheets.toSorted((x, y) => y.rows.filter(r => r.some(Boolean)).length - x.rows.filter(r => r.some(Boolean)).length)[0]
        choose(read.rows)
      }
      found()
    }
    /** What is ticked before anybody touches it: only what can mean one thing. Two rows of the same thing are asked; each of the other bills is another bill. */
    function choose(rows) {
      const seen = new Map()
      for (const r of rows) {
        const twin = seen.get(r.field)
        r.twin = twin && !(r.field === 'other_fixed' && !rows.some(x => x !== r && x.field === r.field && x.label === r.label)) ? twin.label : null
        r.on = (!r.doubt || r.doubt === 'period') && !r.twin
        if (!twin) seen.set(r.field, r)
      }
    }
    function found() {
      const f = mine.file
      if (f.kind === 'words') { mine.words = f.text; show('words'); return }
      const { rows, months, sheet } = f, use = rows.length > 0 || months.length > 0, coins = [...rows.map(r => r.coin), ...months.map(m => m.history.coin)].filter(Boolean), same = coins.length ? coins.reduce((a, b) => a.filter(c => b.includes(c))) : []
      const pick = (id, name, options) => el('select', { id, 'aria-label': name }, options.map(([v, n]) => el('option', { value: v }, n)))
      const currency = pick('fileCurrency', 'Currency', [['', 'Which currency?'], ...CURRENCIES.map(c => [c, c])]), last = pick('fileMonth', 'Last month of the sales', ['Which is the last month?', ...MONTHS].map((m, i) => [i ? String(i) : '', m]))
      const which = months.length > 1 ? pick('fileMonths', 'Which months of sales', [['', 'Which months of sales?'], ...months.map((m, i) => [String(i), `Those of «${m.name}»`]), ['none', 'None of them']]) : null
      currency.value = same.length === 1 && CURRENCIES.includes(same[0]) ? same[0] : ''                   // only when the file says it: never the one of another company
      const total = sheet.rows.filter(r => r.some(Boolean)).length, told = months.length === 1 ? months[0].history : null, less = cutWords(f.cut), know = less ? el('input', { type: 'checkbox', id: 'cutKnown' }) : null
      const ready = () => { if (know && !know.checked) { fail('Part of this file was left out. Tick that you know it, or choose a smaller file.'); return false } return true }
      const undated = months.some(m => !m.history.month)
      useFile = () => {
        if (!use) return fail('Nothing in this file could be used. Try the short form.')
        if (!ready()) return false
        const m = which ? months[+which.value] : months[0]
        return which && which.value === '' ? fail('Say which months of sales are the ones to use.') : fromLabels(rows, which?.value === 'none' ? null : m?.history ?? null, currency.value, +last.value)
      }
      after.replaceChildren(...[
        el('div', { class: 'peek' }, el('table', {}, sheet.rows.filter(r => r.some(Boolean)).slice(0, 7).map(r => el('tr', {}, r.slice(0, 4).map(c => el('td', {}, c.slice(0, 28))))))),
        el('p', { class: 'small' }, `${f.name}: ${count(total)} rows${f.sheets.length > 1 ? `, ${f.sheets.length} sheets` : ''}.${told ? ` ${told.values.length} months of sales found${told.of ? `: the last ones of ${told.of}` : ''}.${rows.length ? '' : ' Nothing else of that table is used.'}` : ''}`),
        f.trouble && rows.every(r => r.field !== 'sales' || !r.on) ? el('p', { class: 'small problem' }, f.trouble) : null,
        hiddenWords(f.hidden) ? el('p', { class: 'small', id: 'fileHidden' }, el('strong', {}, hiddenWords(f.hidden))) : null,
        f.unsolved ? el('p', { class: 'small problem' }, `${count(f.unsolved)} ${f.unsolved === 1 ? 'cell has a formula' : 'cells have a formula'} without its result. Open the file in Excel, save it and choose it again.`) : null,
        know ? el('label', { class: 'small problem', id: 'fileCut' }, know, ` ${less} I know it.`) : null,
        rows.length ? meanings(rows) : null,
        use ? el('div', { class: 'act' }, currency, which, undated ? last : null) : el('p', { class: 'small' }, 'No row here says «sales», «wages» or «cash». Use the short form.'),
        !hasAI() && !technical ? null : el('p', { class: 'small where' }, hasAI() ? whereItGoes('the cells of these tables, without the names of the file and of its sheets') + ' ' : '', el('button', { class: 'quiet', id: 'readFile', onclick: async () => { if (!hasAI()) { await chooseDoor(); found() } else if (ready()) await look() } }, hasAI() ? 'Read it with the model' : 'Connect a model to read it')),
        el('div', { id: 'sending' })
      ].filter(Boolean))
    }
    /** Every row that was recognised, with its meaning, its cell and its period, before any of it is used. */
    function meanings(rows) {
      const PER = ['day', 'week', 'month', 'quarter', 'year'], unsaid = rows.filter(r => r.doubt === 'period'), marks = new Map()
      const every = unsaid.length > 1 ? el('label', { class: 'per' }, el('span', {}, 'Nothing in the file says for how long these figures are. We took a month:'), select('Every figure without a period: per what', PER.map(p => [p, `a ${p}`]), 'month', v => { for (const r of unsaid) { r.unit = v; const s = marks.get(r)?.period; if (s) s.value = v } })) : null
      function select(name, options, value, act, unsure) { const s = el('select', { 'aria-label': name, class: unsure ? 'unsure' : '', onchange: e => act(e.target.value) }, options.map(([v, n]) => el('option', { value: v }, n))); s.value = value; return s }
      const list = rows.map(r => {
        const tick = el('input', { type: 'checkbox', checked: r.on, disabled: r.doubt === 'sign', 'aria-label': `Use ${r.label}`, onchange: e => { r.on = e.target.checked } }), on = () => { r.on = true; tick.checked = true }, asked = []
        if (r.doubt === 'several') asked.push(select(`${r.label}: which figure`, [['', 'Which figure?'], ...r.others.map((o, i) => [String(i), `${o.written}${o.heading ? ` (${o.heading.slice(0, 20)})` : ''}`])], '', v => { if (v === '') { r.on = tick.checked = false; return } const { heading, ...o } = r.others[+v]; Object.assign(r, o); r.picked = true; on() }, true))
        if (r.doubt === 'flow') asked.push(select(`${r.label}: what is it`, [['', 'What is it?'], ...PER.map(p => [p, `paid each ${p}`]), ['owed', 'still owed in all']], '', v => { if (v === '') { r.on = tick.checked = false; return } r.field = v === 'owed' ? 'loan_left' : 'loan'; r.unit = v === 'owed' ? 'money' : v; r.picked = true; on() }, true))
        else if (PER.includes(r.unit)) { const s = select(`${r.label}: per what`, PER.map(p => [p, `a ${p}`]), r.unit, v => { r.unit = v }, r.doubt === 'period'); marks.set(r, { period: s }); asked.push(s) }
        const note = { sign: `. It has a minus, and ${lower(NAMES[r.field])} cannot have one: correct it in the file, or use the rest and write it by hand`, meaning: `. We are not sure: tick it only if it is that`, ratio: '. Its percentage has a minus: tick it only if it is what you spend', several: '. Its row has more than one figure', flow: '. It can be a payment or the whole debt' }[r.doubt] ?? (r.negative ? '. Its minus was taken as money that goes out' : '')
        return el('label', {}, tick, el('span', {}, `${r.label}: ${r.written}`, el('small', {}, `${r.doubt === 'flow' ? 'A loan' : NAMES[r.field]}, ${r.at}${note}${r.twin ? `. The same as «${r.twin}»? If they add up, tick both` : ''}`)), asked.length ? el('span', { class: 'asks' }, asked) : null)
      })
      const owed = rows.some(r => r.field === 'loan_left' || r.doubt === 'flow') ? el('label', { class: 'per' }, el('span', {}, 'Paid each month for the loan', el('small', {}, 'Only if no row above says it: what is owed is not what is paid')), el('input', { id: 'loanPays', class: 'box', inputmode: 'decimal', autocomplete: 'off' })) : null
      return el('div', { class: 'every found' }, el('h3', {}, 'What we understood', el('em', {}, 'correct it before using it')), ...[every, ...list, owed].filter(Boolean))
    }
    async function fromLabels(rows, history, currency, lastMonth) {
      const used = rows.filter(r => r.on), draft = blank(), evidence = {}, per = { day: MONTH, week: MONTH / 7, month: 1, quarter: 1 / 3, year: 1 / 12 }
      if (!used.length && !history) return fail('Tick at least one row to use.')
      if (!currency) return fail('Say in which currency the figures are.')
      if (history && !history.month && !lastMonth) return fail('Say which is the last month of the sales.')
      const open = used.find(r => (r.doubt === 'several' || r.doubt === 'flow') && !r.picked), foreign = used.filter(r => r.coin && !r.coin.includes(currency)), minus = used.find(r => r.v < 0)
      if (open) return fail(`Say ${open.doubt === 'flow' ? 'what' : 'which figure of'} «${open.label}» is.`)
      if (minus) return fail(`«${minus.label}» has a minus and cannot be used. Untick that row, or correct the file.`)
      if (foreign.length || (history?.coin && !history.coin.includes(currency))) return fail(`${foreign.length ? foreign.map(r => `«${r.written}»`).slice(0, 3).join(' and ') : 'The sales of each month'}: this is not in ${currency}. All the figures have to be in one currency.`)
      if (used.some(r => r.v > LIMIT.money)) return fail(`«${used.find(r => r.v > LIMIT.money).written}» is too large. Look for zeros too many.`)
      mine.form.currency = currency; draft.currency = currency
      const whole = history ? { month: history.month ?? lastMonth, values: history.values } : undefined, rowsOf = key => used.filter(r => r.field === key), quoteOf = list => list.map(r => `${r.label}: ${r.written}`).join(' + ')
      // the sales first: the rest can be a part of them
      const sold = rowsOf('sales'), year = whole ? whole.values.slice(-12).filter(v => v !== null) : [], sales = sold.length ? sold.reduce((a, r) => a + r.v * per[r.unit], 0) : year.length ? year.reduce((a, v) => a + v, 0) / year.length : null
      if (sales === 0) return fail(sold.length ? 'Sales of zero: there is nothing to test yet.' : 'All the months have zero sales: there is nothing to test yet.')
      const inMonth = r => (r.unit === 'percent' ? (sales === null ? NaN : r.v / 100 * sales) : r.unit === 'money' ? r.v : r.v * per[r.unit]), answers = {}
      /** One row keeps its period, to be told as it was written; two or more that the person kept add up, each with its own. */
      const figure = key => { const list = rowsOf(key); if (!list.length) return null; const [r] = list; return { v: list.length > 1 || r.unit === 'quarter' ? list.reduce((a, x) => a + inMonth(x), 0) : r.v, unit: IN_ALL.includes(key) ? 'money' : list.length > 1 || r.unit === 'quarter' ? 'month' : r.unit, quote: quoteOf(list), cell: r.cell } }
      const put = (path, key, target = draft, name = key) => { const r = figure(key); if (!r) return; target[name] = { v: r.v, unit: r.unit, quote: r.quote }; evidence[path] = { source: mine.file.name, cell: r.cell, quote: r.quote, number: '', start: 0, end: 0, how: 'digits', period: 'said' } }
      for (const key of ['sales', 'cash', 'payroll', 'rent', 'owner', 'other_fixed']) { const r = figure(key); if (r && Number.isNaN(r.v)) return fail(`«${r.quote}» is a part of the sales, and the file does not say the sales.`); if (r?.v === 0) answers[key] = { v: 0, quote: r.quote }; else put(key, key) }
      if (!draft.sales && sales !== null) draft.sales = { v: sales, unit: 'month', quote: `average of the last ${year.length} months` }
      const owed = figure('loan_left'), written = $('loanPays')?.value?.trim(), pays = written ? readNumber(written) : null
      if (written && !(pays >= 0) || (written && (isPercent(written) || otherCurrency(written, currency)))) return fail(`«${written}» is not what can be paid each month for the loan.`)
      if (owed && owed.v > 0 && !rowsOf('loan').length && !pays) return fail(`«${owed.quote}» is what is still owed, not what is paid. Write what is paid each month for the loan, or untick that row.`)
      if (rowsOf('loan').length || pays) {
        const loan = {}
        if (rowsOf('loan').length) put('loans.0.payment', 'loan', loan, 'payment'); else loan.payment = { v: pays, unit: 'month', quote: written }
        if (owed?.v > 0) put('loans.0.balance', 'loan_left', loan, 'balance')
        draft.loans.push(loan)
      }
      const limit = figure('line'), drawn = figure('drawn')
      if (limit && drawn && drawn.v > limit.v) return fail('The part of the credit line already used is larger than its limit.')
      if (limit || drawn) { draft.line = {}; put('line.limit', 'line', draft.line, 'limit'); put('line.drawn', 'drawn', draft.line, 'drawn') }
      const taxes = figure('taxes_owed'), buys = rowsOf('inputs')
      if (taxes) answers.taxes_owed = { v: taxes.v, quote: taxes.quote }
      // a total of purchases takes the place of the typical ones, in the same period as the sales
      if (buys.length) {
        if (sales === null && buys.some(r => r.unit !== 'percent')) return fail('The file says what is bought and not what is sold: tick a row with the sales, or untick the purchases.')
        if (figure('inputs').v === 0) answers.inputs = { v: 0, quote: quoteOf(buys) }; else put('purchases', 'inputs', draft, 'purchases')
      }
      return accept({ draft, read: { evidence, conflicts: [], mentioned: [] }, source: 'file', name: nameNow(), history: whole, options: { answers } })
    }

    /** The tables as a model gets them. The names of the file and of its sheets stay here: the model gets «table 1», and the page puts the name back. */
    const forModel = () => mine.file.sheets.slice(0, SENT.sheets).map((s, i) => { const all = squeeze(s.rows); return { id: `table ${i + 1}`, name: mine.file.sheets.length > 1 ? `${mine.file.name}, ${s.name}` : mine.file.name, rows: all.rows.slice(0, SENT.rows + 1), more: Math.max(0, all.rows.length - SENT.rows - 1), cellOf: all.cellOf } })
    const sourcesOf = tables => tables.map(t => ({ id: t.id, kind: 'table', text: toCsv(t.rows) }))
    /** First it is shown, letter by letter; it goes when the person says so. */
    async function look() {
      const tables = forModel(), box = $('sending'), said = await exactly(sourcesOf(tables)).catch(() => null)
      if (!said) { fail('What would be sent could not be prepared, so nothing was sent.'); return }
      const rows = tables.reduce((a, t) => a + t.more, 0), sheets = Math.max(0, mine.file.sheets.length - SENT.sheets), long = said.yours.length > SENT.letters
      box.replaceChildren(...[
        el('p', { class: 'small' }, el('strong', {}, 'This is all that would be sent, letter by letter.'), ' Before it go our instructions, which hold nothing of yours. If a figure is left over, the same text goes once more with the list of the ones that were missed.'),
        rows || sheets ? el('p', { class: 'small problem' }, `The model reads ${SENT.rows} rows of each sheet and ${SENT.sheets} sheets: ${[rows ? `${count(rows)} rows` : '', sheets ? `${count(sheets)} sheets` : ''].filter(Boolean).join(' and ')} of this file do not go.`) : null,
        el('pre', { id: 'exactFile' }, said.yours),
        long ? el('p', { class: 'small problem' }, `That is ${count(said.yours.length)} letters, and ${count(SENT.letters)} can be read at once. Leave only the rows with the figures.`) : el('div', { class: 'act' }, el('button', { class: 'go', id: 'sendFile', onclick: () => withModel(tables) }, 'Send it'), el('button', { class: 'quiet', onclick: () => box.replaceChildren() }, 'Do not send it'))
      ].filter(Boolean))
    }
    async function withModel(tables) {
      const turn = ++reading, file = mine.file
      $('sending').replaceChildren(el('p', { class: 'small pending' }, 'Reading'))
      const read = await askAI('read', { sources: sourcesOf(tables), door: { ...door }, allowed: ['file'] }).catch(e => ({ failed: true, e }))
      if (turn !== reading) return
      if (read.failed) { $('sending').replaceChildren(); fail('The model did not answer. Try again, choose another one, or use the short form.'); return }
      for (const e of Object.values(read.evidence)) { const t = tables.find(x => x.id === e.source); if (t) { e.source = t.name; if (e.cell) e.cell = t.cellOf(e.cell) } }
      const [only, other] = file.months, history = only && !other && only.history.month ? { month: only.history.month, values: only.history.values } : undefined
      await accept({ draft: read.draft, read, source: 'file', name: nameNow(), lang: read.lang, history })
    }
    if (mine.file) queueMicrotask(found)
    return [nameBox(), input, drop, sample, after]
  }
  show(way ?? mine.way)
  toPanel()
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const IN_ALL = ['cash', 'line', 'drawn', 'taxes_owed', 'loan_left']
const NAMES = { sales: 'Sales', cash: 'Cash', payroll: 'Wages', rent: 'Rent', owner: 'For the owners', loan: 'Loan payments', loan_left: 'What is still owed of a loan', line: 'Limit of the credit line', drawn: 'Credit line, used', inputs: 'Purchases', other_fixed: 'Other bills', taxes_owed: 'Taxes owed' }
/** On a phone the panel is under the chart: it comes up, below the row of steps. */
function toPanel() { if (narrow()) requestAnimationFrame(() => { const top = (app().typing ? $('panel') : document.querySelector('.tale') ?? $('panel')).getBoundingClientRect().top + scrollY; scrollTo({ top: Math.max(0, top - 56), behavior: 'instant' }) }) }

/** The draft becomes a company, takes the place of the example, and the first question is looked for. null, or why it cannot be a company: then nothing changes. */
async function take(app, { draft, read = null, source, name, lang = 'en', history, options = {}, edits = {}, country = '', invented = null }) {
  const before = { ...mine }
  Object.assign(mine, started(), { draft, read, source, name, lang, history, country, edits, invented, options: { ...options, name, ...(read ? { read: { evidence: read.evidence, conflicts: read.conflicts, mentioned: read.mentioned, doubts: read.doubts, people: read.people } } : {}) } })
  try { await build(app, true) } catch (error) { if (!(error instanceof Impossible)) throw error; Object.assign(mine, before); return error.message }
  toPanel()
  ask(app)
  return null
}
class Impossible extends Error {}
/** `fresh`: another company, or the same one told again. The blows changed by hand, the ones of the AI and the switches are of the one before, and do not go with it. */
async function build(app, fresh = false) {
  const { company, context, origins, checks } = await askAI('build', { draft: mine.draft, options: mine.options })
  if (mine.source === 'form') for (const [k, o] of Object.entries(origins)) if (o.from === 'said' && Object.values(mine.form).includes(o.quote)) origins[k] = { from: 'form' }
  if (mine.history && !mine.options.answers?.sales && mine.draft.sales?.quote.startsWith('average of')) origins.revenue_per_day = { from: 'history', months: mine.history.values.length }
  for (const [path, value] of Object.entries(mine.edits)) { change(company, context, path, value); origins[path] = { from: 'edited' } }
  const x = Object.fromEntries(Object.entries(context).filter(([, v]) => v !== undefined))
  if (mine.country) x.country = mine.country
  // the currency and the sales are asked on the page, and nothing runs until then; anything else that the engine cannot run is said before the company takes its place
  const asked = checks.some(c => c.id === 'no-sales'), wrong = companyProblem({ ...company, currency: company.currency || 'XXX', ...(asked ? { revenue_per_day: 1 } : {}) }, x)
  if (wrong) throw new Impossible(`${wrong} Look at the figures you gave.`)
  mine.checks = checks.filter(c => !mine.settled.has(keyOf(c))).sort((a, b) => b.blocking - a.blocking)
  app.own = { own: true, id: 'mine', invented: mine.invented ?? null, company, context: x, origins, history: mine.history, options: !fresh && app.own?.id === 'mine' ? app.own.options : {}, checks: mine.checks }
  await app.choose(app.own)
}
const keyOf = c => `${c.id}:${c.fields.join()}:${c.quotes?.join() ?? ''}`
/** A number changed by hand has to survive the next answer, and settles what it was asked about. */
export function remember(path, value) {
  if (!mine.draft) return
  mine.edits[path] = value
  const key = answerOf(path)
  if (key && !mine.asked.includes(key)) { mine.asked.push(key); if (mine.question?.key === key) ask(app()) }
  const about = path === 'sales_month' || path.startsWith('customers.') ? 'customers-over-sales' : null
  if (about) { mine.checks = mine.checks.filter(c => c.id !== about); if (app().checks) app().checks = mine.checks }
}
const app = () => window.app

// ---- what does not add up: a contradiction is settled by the person, never by us ------------------------------------------------

/** What somebody typed, read by the code of the AI side with the currency of the company: { ok, answer } or { ok: false, say }. */
const readText = (app, text, unit) => askAI('answer', { text, unit, salesPerDay: app.company.revenue_per_day, lang: mine.lang, currency: app.company.currency || undefined }).then(r => r ?? { ok: false, say: 'A number is needed.' }, () => ({ ok: false, say: 'That could not be read. Try again.' }))
/** A box for a figure that only the person knows. Nothing is guessed in its place: it stays until there is one. */
function askBox(app, { key, unit }, name, done) {
  const input = el('input', { class: 'box', id: `ask_${key}`, autocomplete: 'off', 'aria-label': name, style: { width: '120px' } }), say = el('p', { class: 'problem', role: 'alert' })
  const send = async () => {
    const text = input.value.trim(), r = text ? await readText(app, text, unit) : { ok: false, say: 'Write the figure.' }
    if (!r.ok) { say.textContent = r.say; return }
    if (key === 'sales' && !(r.answer.v > 0)) { say.textContent = 'Without sales there is nothing to test.'; return }
    mine.options.answers = { ...mine.options.answers, [key]: r.answer }; done()
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send() })
  return [input, el('span', { class: 'small' }, UNITS[unit]), el('button', { class: 'plain', onclick: send }, 'Use it'), say]
}

function settle(app, c) {
  const again = () => build(app).then(() => ask(app), error => { if (!(error instanceof Impossible)) throw error; app.notice = error.message; app.words() }), button = (text, act) => el('button', { class: 'plain', onclick: act }, text), sure = text => button(text, () => { mine.settled.add(keyOf(c)); mine.checks = mine.checks.filter(x => x !== c); app.checks = mine.checks; app.keep(); drawQuestion(app); app.words() })
  const path = c.fields[0]
  if (c.id === 'no-currency') { const s = el('select', { id: 'askCurrency', 'aria-label': 'Currency', onchange: e => { mine.options.currency = e.target.value; mine.form.currency = e.target.value; again() } }, [['', 'Choose'], ...CURRENCIES.map(x => [x, x])].map(([v, n]) => el('option', { value: v }, n))); return [s] }
  if (c.ask) return askBox(app, c.ask, tidy(c.text), again)
  if (c.id === 'two-figures') {
    const conflict = mine.options.read?.conflicts.find(x => x.field === path && x.settled === undefined)
    if (!conflict) return [sure('It is right')]
    const unit = path === 'cash' ? 'money' : 'money_month', row = el('span', { class: 'row' })
    row.append(...conflict.quotes.map((quote, i) => button(`«${quote}»`, async () => {
      const r = await readText(app, quote, unit)
      // the person said which one, and it cannot be read by itself: the figure is asked, never taken from the first reading
      if (!r.ok) { row.replaceChildren(el('span', { class: 'small' }, `«${quote}» cannot be read by itself. Write the figure:`), ...askBox(app, { key: path, unit }, tidy(c.text), () => { conflict.settled = mine.options.answers[path].v; again() })); return }
      conflict.settled = conflict.values[i]; mine.options.answers = { ...mine.options.answers, [path]: r.answer }
      again()
    })))
    return [row]
  }
  if (c.id === 'customers-over-sales') {                   // what each one was said to buy, to be corrected; and the sales, when somebody was told in money
    const month = app.company.revenue_per_day * MONTH, times = { day: MONTH, week: MONTH / 7, month: 1, year: 1 / 12 }, say = el('p', { class: 'problem' })
    const boxes = mine.draft.customers.map(k => { const i = el('input', { class: 'box', inputmode: 'decimal', 'aria-label': `${k.name}, % of sales` }); i.value = String(Math.round(k.amount.unit === 'percent' ? k.amount.v : k.amount.v * (times[k.amount.unit] ?? 1) / month * 100)); return i }), told = mine.draft.customers.some(k => k.amount.unit !== 'percent')
    const sales = told ? el('input', { class: 'box', id: 'askSales', inputmode: 'decimal', 'aria-label': 'Sales in a month', placeholder: String(Math.round(month)) }) : null
    const use = () => {
      const v = sales?.value.trim() ? readNumber(sales.value) : null, shares = boxes.map(b => readNumber(b.value))
      if (v !== null && (!(v > 0 && v <= LIMIT.sales) || isPercent(sales.value) || otherCurrency(sales.value, app.company.currency)) || shares.some(x => !(x >= 0 && x <= 100))) { say.textContent = 'One of these is not a figure that fits here.'; return }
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
/** Our guesses that move the result most: they are shown to be corrected, and nobody has to open a list to find them. */
async function weigh(app, turn) {
  const all = await askAI('matters', { draft: mine.draft, options: mine.options }).catch(() => [])
  if (turn !== asking) return
  mine.guesses = all; drawQuestion(app)
}
/** Where a guess lives on the page. */
const PLACE = {
  customers_pay_days: c => { const i = c.customers.findIndex(k => k.crowd); return i < 0 ? null : [`customers.${i}.pays_in_days`, 'terms', 'When the other customers pay'] }, suppliers_paid_days: c => (c.suppliers.length ? ['suppliers.0.paid_in_days', 'days', 'When you pay suppliers'] : null), stock_days: c => (c.suppliers.length ? ['suppliers.0.stock_days', 'days', 'Goods wait before they are sold'] : null),
  inputs: () => ['purchases', 'share', 'Goods and materials'], payroll: () => ['payroll_month', 'money', 'Wages in a month'], rent: () => ['rent_month', 'money', 'Rent in a month'], other_fixed: () => ['other_fixed_month', 'money', 'Other bills in a month'], owner: () => ['owner_month', 'money', 'What the owners take in a month'], cash: () => ['cash', 'money', 'In the bank today'],
  equipment_year: () => ['context.equipment_year', 'money', 'Machines and works in a year'], systems_share: () => ['context.systems_share', 'share', 'Sales that need the computers'], premises_share: () => ['context.premises_share', 'share', 'Sales that need the premises'], key_person_share: () => ['context.key_person_share', 'share', 'Sales that need one key person']
}
async function ask(app) {
  const turn = ++asking
  mine.guesses = []
  mine.question = 'looking'; drawQuestion(app)
  let next
  if (mine.checks.some(c => c.blocking)) next = null
  else try { next = await askAI('question', { draft: mine.draft, options: mine.options, asked: mine.asked, lang: mine.lang }) } catch (e) { console.warn(e); next = 'failed' }
  if (turn !== asking) return
  mine.question = next; drawQuestion(app)
  if (!mine.checks.some(c => c.blocking)) weigh(app, turn)
}
/** Why there is no question: enough was said, the limit was reached, or it could not be worked out. They are three things. */
const silence = () => (mine.question === 'failed' ? 'We could not work out what to ask next. The result below still stands on what you gave.' : mine.question?.limit ? `That is the last of our ${mine.question.limit} questions. Any number with dots under it is still a guess.` : mine.asked.length ? 'Nothing left to ask would move the result by two years of 100.' : 'What you said is enough: no other answer would move the result much.')
/** What an answer changed in the normal year, in one sentence. */
function effectOf(was, now) {
  if (!was || !now) return ''
  if (was.ran_out !== null || now.ran_out !== null) return was.ran_out === now.ran_out ? 'The normal year stays the same.' : now.ran_out === null ? 'Now a normal year gets through.' : was.ran_out === null ? `Now a normal year runs out of cash on ${now.ran_out_date}.` : `Now it runs out on ${now.ran_out_date}; before, on ${was.ran_out_date}.`
  return about(was.lowest) === about(now.lowest) ? 'The normal year stays the same.' : `On its lowest day a normal year has ${about(now.lowest)}; before, ${about(was.lowest)}.`
}
const UNITS = { money_month: 'a month', money_year: 'a year', money: '', share: '%', days: 'days' }
export function drawQuestion(app) {
  const box = $('question')
  if (!box || app.example || !mine.draft || app.own?.id !== 'mine') return
  const q = mine.question, checks = mine.checks.map(c => el('div', { class: c.blocking ? 'check must' : 'check' }, el('p', {}, tidy(c.text)), el('div', { class: 'row' }, settle(app, c)))), more = app.history ? null : el('details', { class: 'all' }, el('summary', {}, 'Paste your last twelve months of sales'), el('div', { class: 'in' }, pasteBox(app, history => { mine.history = history; app.useHistory(history); drawQuestion(app) })))
  const rows = (mine.guesses ?? []).filter(g => g.points >= .01 && g.key !== q?.key && !mine.asked.includes(g.key)).map(g => PLACE[g.key]?.(app.company)).filter(p => p && originOf(app, p[0])?.from === 'typical').slice(0, 4)
  const guessed = rows.length ? el('div', { class: 'every guesses' }, el('h3', {}, `${rows.length === 1 ? 'One thing' : `${upper(word(rows.length))} things`} we guessed that matter`, el('em', {}, 'check them')), rows.map(([path, kind, name]) => el('div', { class: 'r' }, el('span', {}, name), number(app, path, kind, name)))) : null
  const taken = mine.taken ? el('p', { class: 'small taken', role: 'status' }, el('strong', {}, `Taken: ${mine.taken.said}. `), mine.taken.changed) : null
  const put = (...nodes) => box.replaceChildren(...checks, ...[taken, ...nodes, guessed].filter(Boolean))
  if (mine.checks.some(c => c.blocking)) { put(); return }
  if (q === 'looking') { put(el('p', { class: 'small pending' }, 'Looking for the question that matters most')); return }
  if (!q || q === 'failed' || q.limit) { put(el('p', { class: 'small' }, silence(), q === 'failed' ? [' ', el('button', { class: 'quiet', onclick: () => ask(app) }, 'Try again')] : ''), more); return }
  const problem = el('p', { class: 'problem', role: 'alert' }), input = el('input', { class: 'box', id: 'answer', 'aria-label': q.text, autocomplete: 'off', style: { width: '120px' } })
  const send = async () => {
    const text = input.value.trim()
    const r = text ? await readText(app, text, q.unit) : { ok: false, say: 'A number is needed. «None» also works.' }
    if (!r.ok) { problem.textContent = r.say; return }
    const was = app.average
    mine.options = { ...mine.options, answers: { ...mine.options.answers, [q.key]: r.answer } }; mine.asked.push(q.key)
    try { await build(app) } catch (error) { if (!(error instanceof Impossible)) throw error; delete mine.options.answers[q.key]; mine.asked.pop(); problem.textContent = error.message; return }
    mine.taken = { said: `${text}${q.unit === 'days' && /^\d+$/.test(text) ? ' days' : q.unit === 'share' && /^\d+$/.test(text) ? '%' : ''}`, changed: effectOf(was, app.average) }
    ask(app)
  }
  input.addEventListener('keydown', e => { if (e.key === 'Enter') send() })
  put(el('div', { class: 'ask1' }, el('p', { class: 'why' }, mine.lang === 'en' ? `This answer can move your result by ${Math.round(q.points * 100)} of 100 years.` : q.why), el('p', { class: 'q' }, q.text),
    el('div', { class: 'row' }, input, el('span', { class: 'small' }, UNITS[q.unit]), el('button', { class: 'plain', id: 'sendAnswer', onclick: send }, 'Answer'), el('button', { class: 'quiet', onclick: () => { mine.asked.push(q.key); ask(app) } }, 'Skip')), problem), more)
}
