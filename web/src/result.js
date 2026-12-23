// Step 2: what the ten thousand years say, and one of them at a time.
import { $, about, cashPays, count, date, days, el, lower, narrow, tidy } from './format.js'
import { pastedMonths } from './files.js'

const NEEDED = ['no blow', 'one blow', 'two blows', 'three or more']

/** Shares of a whole as numbers of 100 that really add up to 100. */
export function ofHundred(shares) {
  const raw = shares.map(s => s * 100), out = raw.map(Math.floor)
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.round(raw.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++)
  return out
}
/** Under one of 100 there is still somebody. */
const of100 = share => (share > 0 && share < .005 ? '<1' : String(Math.round(share * 100)))

export function drawResult(app) {
  const living = app.state === 'run', { average, library } = app.result, panel = $('p2'), out = []
  const { years, why, range } = living ? {} : app.result       // while the year is being lived its end is not told
  out.push(average ? el('h2', {}, tidy(average.text).replace(/\.$/, '')) : el('h2', { class: 'pending' }, 'Living a normal year'))
  if (living) { panel.replaceChildren(...out, ...meeting(library)); return }
  const open = [...panel.querySelectorAll('details[open]')].map(d => d.id), out_of = years ? years.n - years.got_through : null
  out.push(el('h3', { class: 'large' }, years && !out_of ? 'No year ran out of cash' : `Why ${years ? count(out_of) : ''} years ran out of cash`, el('em', {}, years && out_of ? `of ${count(years.n)}` : '')))
  if (why && why.ran_out) {
    const parts = ofHundred(why.need)
    out.push(el('p', { class: 'small' }, 'How many blows it took, of every 100. A blow is one bad event, like a customer who pays late or a machine that stops. ' + (why.own ? 'This company runs short in a normal year, so none is needed.' : 'Weak sales can be enough.')),
      el('div', { class: 'stack', 'aria-hidden': 'true' }, parts.map(p => el('i', { style: { flex: `${p} 0 0` }, hidden: !p }))),
      el('div', { class: 'stackNames' }, parts.map((p, i) => (p ? el('span', {}, el('b', {}, String(p)), NEEDED[i]) : null))))
    out.push(el('h3', { class: 'large' }, 'What was behind them', el('em', {}, 'of every 100; some years had two')),
      el('div', { class: 'behind' }, why.behind.slice(0, narrow() ? 6 : 8).map(({ name, share }) => el('div', { class: 'measure' }, el('span', { title: name }, name), el('i', { style: { '--w': share * 100 + '%' } }), el('b', {}, of100(share))))))
  } else if (!years || out_of) out.push(el('p', { class: 'pending', style: { minHeight: '64px' } }, 'Looking for what was behind each one'))

  if (years) {
    const taken = app.question().options.extra_blows?.length ?? 0
    if (taken) out.push(el('p', { class: 'small', style: { marginTop: '10px' } }, `These years count ${taken === 1 ? 'one blow' : `${count(taken)} blows`} proposed by the AI, because you added ${taken === 1 ? 'it' : 'them'} in step 3.`))
    out.push(el('div', { class: 'more' }, normal(average, years, range), sales(app), switches(app), years.examples?.length ? oneYear(app, years.examples, library) : null,
      app.about?.lesson && !app.changed ? el('details', { class: 'all', id: 'lesson' }, el('summary', {}, 'What this example shows'), el('div', { class: 'in' }, el('p', {}, tidy(app.about.lesson)))) : null))
  }
  panel.replaceChildren(...out.filter(Boolean))
  for (const id of open) if (id && $(id)) $(id).open = true
}
/** The normal year, the range and how many recover: true and secondary. */
function normal(average, years, range) {
  const out_of = years.n - years.got_through
  return el('details', { class: 'all', id: 'normal' }, el('summary', {}, 'The normal year, and how sure the figure is'), el('div', { class: 'in' },
    average ? el('p', {}, average.ran_out === null
      ? [`On its lowest day, ${date(average.lowest_day)}, a normal year still has ${about(average.lowest)} left.`, average.later ? ` Going on like this, cash would run out in about ${Math.round(average.later / 30.4)} months.` : '']
      : 'It runs out before any blow: only its sales, its bills and its payment terms.', Number.isFinite(average.accounts.cash_days) ? ` Its cash today pays ${cashPays(average.accounts.cash_days, 'all its bills, suppliers included')}.` : ' It has no bills to pay.') : null,
    out_of ? el('p', {}, years.passing ? `${count(years.passing)} of the ${count(out_of)} years had money again before they ended.` : 'None of those years had money again before it ended.') : null,
    range ? el('p', {}, `If blows were rarer or more frequent, as the sources allow, it would get through ${range.of_100[0] < range.of_100[1] ? `${range.of_100[0]} to ${range.of_100[1]}` : `the same ${range.of_100[0]}`} of 100.`) : null))
}

// ---- whose sales these are: the figure that a person can improve most --------------------------------------------------

function sales(app) {
  const { settings } = app.result, own = settings.sales_from === 'history'
  const head = own ? `Its own ${app.history.values.length} months of sales` : settings.sales_from === 'formula' ? 'Sales made with a formula' : 'Sales borrowed from other companies'
  return el('details', { class: 'all', id: 'ownSales', open: !own && !app.example }, el('summary', {}, head), el('div', { class: 'in' }, el('p', {}, tidy(settings.sales_note)),
    own ? el('button', { class: 'quiet', onclick: () => app.useHistory(undefined) }, 'Take them out') : app.example ? null : [el('p', {}, el('strong', {}, 'Paste your last twelve months:'), ' it improves the answer more than anything else.'), pasteBox(app)]))
}
/** Twelve figures or more, oldest first. Nothing is used until it has been read whole and shown back. */
export function pasteBox(app, done = history => app.useHistory(history)) {
  const area = el('textarea', { rows: 5, 'aria-label': 'Sales of the last twelve months or more, oldest first', placeholder: 'One month per line, oldest first:\n31,400\n29,800\n…' }), said = el('p', { class: 'problem', role: 'alert' })
  const last = el('select', { 'aria-label': 'Which month is the last one' }, el('option', { value: '' }, 'Which is the last month?'), ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => el('option', { value: String(i + 1) }, m)))
  const button = el('button', { class: 'plain', onclick: () => use() }, 'Use them'), use = () => {
    const { history: read, trouble } = pastedMonths(area.value)
    if (!read) { said.textContent = trouble; return }
    if (read.coin && !read.coin.includes(app.company.currency)) { said.textContent = `These are not in ${app.company.currency}, like the rest of the company.`; return }
    if (read.of && button.dataset.cut !== area.value) { button.dataset.cut = area.value; button.textContent = 'Use the last 36'; said.textContent = `There are ${read.of} months, and the last 36 can be used.`; return }
    const month = read.month ?? +last.value
    if (!month) { said.textContent = 'Say which month the last figure belongs to.'; return }
    if (!read.values.some(v => v > 0)) { said.textContent = 'All of them are zero.'; return }
    done({ month, values: read.values })
  }
  return el('div', { class: 'paste' }, area, el('div', { class: 'act' }, last, button), said)
}

/** The same company under two other assumptions. */
function switches(app) {
  const { crisis, regain } = app.options, { settings } = app.result
  const one = (id, on, name, note, change) => el('label', { class: 'switch', for: id }, el('input', { type: 'checkbox', id, checked: on, onchange: e => app.change(change(e.target.checked)) }), el('span', {}, el('b', {}, name), note))
  return el('details', { class: 'all', id: 'whatIf', open: Boolean(crisis || regain) }, el('summary', {}, 'What if there is another 2020, or a lost customer is replaced?'), el('div', { class: 'in' },
    one('crisis', Boolean(crisis), 'There can be a year like 2020', crisis ? tidy(settings.crisis_note) : 'Off: such years are not among the 10,000.', on => ({ crisis: on ? {} : undefined })),
    one('regain', Boolean(regain), 'A customer that leaves is half replaced', regain ? 'Half of its sales come back after three months.' : 'Off: nobody takes its place in twelve months.', on => ({ regain: on ? { part: .5, days: 90 } : undefined }))))
}

/** While the years are being lived: what each one can meet, with how often it happens. */
function meeting(library = []) {
  const often = library.filter(b => b.in_years && b.per_year > 0).sort((a, b) => b.per_year - a.per_year).slice(0, narrow() ? 5 : 14)
  return [el('h3', {}, 'What each year can meet'), el('p', { class: 'small', style: { marginBottom: '6px' } }, 'Every line is one possible year. Its sales follow a stretch that a real business lived, and on top of it fall these blows, by luck.'),
    el('div', { class: 'meet' }, often.map(b => el('p', {}, el('span', {}, b.name), el('span', {}, b.once_in))))]
}

/** Any of the first sixty years, with what happened in it. */
function oneYear(app, examples, library) {
  const k = app.single, year = k === null ? null : examples[k]
  const turn = way => app.lookAt(k === null ? 0 : (k + way + examples.length) % examples.length)
  const text = year === null
    ? ['Each line on the chart is one possible year. ', el('button', { class: 'quiet', onclick: () => app.lookAt(0) }, 'Follow one of them')]
    : [year.events.length ? year.events.map(e => `${e.date}: ${lower(library[e.blow].name)}`).join('. ') + '. ' : 'Nothing unusual, only sales that go up and down. ',
      year.ran_out === null ? `It gets through, with ${about(year.money[364])} left at the end.` : `Cash runs out on ${date(year.ran_out)}.`]
  return el('details', { class: 'all', id: 'oneYear', open: year !== null }, el('summary', {}, year === null ? 'One year at a time' : `Year ${count(year.year + 1)} of ${count(app.result.years.n)}`), el('div', { class: 'in' },
    el('span', { class: 'pager' }, year === null ? null : el('button', { class: 'quiet', style: { width: 'auto', fontSize: '12px', padding: '0 8px' }, onclick: () => app.lookAt(null) }, 'All the years'), el('button', { 'aria-label': 'The year before', onclick: () => turn(-1) }, '←'), el('button', { 'aria-label': 'The next year', onclick: () => turn(1) }, '→')),
    el('p', {}, text)))
}

/** An example year in the shape the chart plays. */
export function yearAsSet(app, k) {
  const y = app.result.years.examples[k], { library } = app.result
  let lowest = Infinity, lowest_day = 0
  for (let t = 0; t < 365; t++) if (y.money[t] < lowest) { lowest = y.money[t]; lowest_day = t }
  return { blows: y.events.map(e => ({ day: e.day, label: library[e.blow].name })), ran_out: y.ran_out, money: y.money, only: [], hole: null, lowest_day, note: '', names: [], marks: [], text: `One simulated year. ${y.ran_out === null ? 'It gets through.' : `Cash runs out on ${date(y.ran_out)}.`}` }
}
