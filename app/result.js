// Step 2: what the ten thousand years say, and one of them at a time.
import { $, about, cashPays, count, credit, date, days, el, lower, narrow, percent, tidy, word } from './format.js'
import { pastedMonths } from './files.js'

const NEEDED = ['no blow', 'one blow', 'two blows', 'three or more']

/** Shares of a whole as numbers of 100 that really add up to 100. */
export function ofHundred(shares) {
  const raw = shares.map(s => s * 100), out = raw.map(Math.floor)
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.round(raw.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++)
  return out
}
/** «Of the others» says of how many: the reader has just read the other figure. */
const whoseOthers = (text, years) => { const rest = years ? 100 - years.of_100 : 0; return rest > 1 && rest < 100 ? text.replace('of the others', `of the other ${rest}`) : text }
/** Under one of 100 there is still somebody. */
const of100 = share => (share > 0 && share < .005 ? '<1' : String(Math.round(share * 100)))

export function drawResult(app) {
  const living = app.state === 'run', { average, library } = app.result, panel = $('p2'), out = []
  const { years, why, range } = living ? {} : app.result       // while the year is being lived its end is not told
  if (living) { panel.replaceChildren(average ? el('h2', {}, tidy(average.text).replace(/\.$/, '')) : el('h2', { class: 'pending' }, 'Living a normal year'), ...meeting(library)); return }
  const open = [...panel.querySelectorAll('details[open]')].map(d => d.id), out_of = years ? years.n - years.got_through : null
  // first the answer in one sentence, then what is behind it, then the normal year. The rest is one click away
  out.push(why?.headline ? el('h2', { class: 'answer' }, whoseOthers(tidy(why.headline), years)) : years && !out_of ? el('h2', { class: 'answer' }, 'Not one of the 10,000 simulated years runs out of cash') : el('h2', { class: 'pending' }, 'Looking for what was behind each one'))
  // what was asked and nobody answered stays beside the result that rests on it
  for (const q of (app.example ? [] : app.skipped ?? []).filter(q => q.points > 0).slice(0, 2)) out.push(el('p', { class: 'small skipped' }, `You skipped: «${tidy(q.text)}» We took the usual, or nothing, and it can move this result by ${q.points} of 100 years. `, el('button', { class: 'quiet', onclick: () => app.askAgain(q.key) }, 'Answer it')))
  if (why?.ran_out) {
    const rows = why.behind.map(({ name, share }) => el('div', { class: 'measure' }, el('span', {}, name), el('i', { style: { '--w': share * 100 + '%' } }), el('b', {}, of100(share))))
    out.push(el('h3', { class: 'large' }, 'What was behind them', el('em', {}, 'of every 100 that ran out')), el('div', { class: 'behind' }, rows.slice(0, 5)), why.behind.reduce((a, b) => a + b.share, 0) > 1.02 ? el('p', { class: 'small' }, 'Some years have two causes, so they add up to more than 100.') : null)
    const parts = ofHundred(why.need)
    out.push(el('details', { class: 'all', id: 'howMany' }, el('summary', {}, 'The rest, and how many blows each one took'), el('div', { class: 'in' }, el('div', { class: 'behind' }, rows.slice(5)),
      el('p', { style: { marginTop: '8px' } }, why.own ? 'This company runs short in a normal year, so none is needed.' : 'Of every 100, how many blows it took. Weak sales can be enough.'),
      el('div', { class: 'stack', 'aria-hidden': 'true' }, parts.map(p => el('i', { style: { flex: `${p} 0 0` }, hidden: !p }))), el('div', { class: 'stackNames' }, parts.map((p, i) => (p ? el('span', {}, el('b', {}, String(p)), NEEDED[i]) : null))))))
  }
  if (average) out.push(el('h3', { class: 'large' }, 'A normal year'), el('p', {}, tidy(average.text)), average.ran_out === null ? el('p', { id: 'daysOfCash' }, Number.isFinite(average.accounts.cash_days) ? `Its cash today pays ${cashPays(average.accounts.cash_days, 'all its bills, suppliers included')}. ` : 'It has no bills to pay. ', `Its lowest day is ${date(average.lowest_day)}, with ${about(average.lowest)} to pay with.`) : null, average.waits ? el('p', { class: 'small waits' }, average.text.includes(average.waits.text) ? '' : `${tidy(average.waits.text)} `, `Costs are cut ${days(app.company.can_cut.lag_days)} after the money left, with the unused ${credit()}, goes under half of what it has today, or under a month of its fixed bills if that is less: the rule is ours. That it can cut ${percent(app.company.can_cut.payroll)} of its wages and ${percent(app.company.can_cut.other)} of its other bills is ${app.example ? 'part of this example' : app.origins?.['can_cut.payroll']?.from === 'typical' ? 'our guess: it is in «All its other numbers» of step 1' : 'what you gave'}.`) : null)
  if (years) {
    const taken = app.question().options.extra_blows?.length ?? 0
    if (taken) out.push(el('p', { class: 'small', style: { marginTop: '10px' } }, `These years count ${taken === 1 ? 'one blow' : `${count(taken)} blows`} proposed by the AI, because you added ${taken === 1 ? 'it' : 'them'} in step 3.`))
    out.push(el('div', { id: 'summary' }), el('p', { class: 'small whoseSales' }, app.result.settings.sales_from === 'history' ? 'Its sales go up and down as they did in your own months. ' : 'Its sales go up and down as those of real firms did: how much they move, not what they sell. ', el('button', { class: 'quiet', onclick: () => { $('ownSales').open = true; $('ownSales').scrollIntoView({ block: 'center' }) } }, 'Whose?')),
      el('div', { class: 'more' }, sure(app, average, years, range), sales(app), switches(app), years.examples?.length ? oneYear(app, years.examples, library) : null,
        app.about?.lesson && !app.changed ? el('details', { class: 'all', id: 'lesson' }, el('summary', {}, 'What this example shows'), el('div', { class: 'in' }, el('p', {}, tidy(app.about.lesson)))) : null))
  }
  panel.replaceChildren(...out.filter(Boolean))
  for (const id of open) if (id && $(id)) $(id).open = true
  if (years && why) tellSummary(app)
}
let telling = 0
/** The result as somebody would tell it, with its dates and its money. */
async function tellSummary(app) {
  const mine = ++telling, said = await import('./letters.js').then(m => m.summaryOf(app, false)).catch(e => { console.warn(e); return null }), box = $('summary')
  if (mine !== telling || !box || !said) return
  // the headline and the bars above already say how many years, and what was behind the others
  const parts = tidy(said.text).split(/\n+/).filter(t => t && !/^(As it is today, your company gets through|What is most often behind)/.test(t) && !(app.example && /^Look first at the figures that we guessed/.test(t)))
  if (parts.length) box.replaceChildren(el('h3', { class: 'large' }, 'In plain words'), ...parts.map(t => el('p', {}, t)))
}
/** How far the figure can be trusted: the range, how many recover, and what the normal year has on its worst day. */
function sure(app, average, years, range) {
  const out_of = years.n - years.got_through, line = app.company.line.limit - app.company.line.drawn
  return el('details', { class: 'all', id: 'normal' }, el('summary', {}, 'How sure is this figure'), el('div', { class: 'in' },
    range ? el('p', {}, range.of_100[0] < range.of_100[1] ? `${range.of_100[0]} of 100 if blows were more frequent, as far as the sources allow, and ${range.of_100[1]} if they were rarer.` : `The same ${range.of_100[0]} of 100 with more or fewer blows.`) : null,
    out_of ? el('p', {}, years.passing ? `${count(years.passing)} of the ${count(out_of)} years that ran out could pay again before they ended.` : 'None of the years that ran out could pay again before it ended.') : null,
    average ? el('p', {}, average.ran_out === null
      ? [line > 0 ? `What it has on its lowest day counts the ${about(line)} of ${credit()} that is not used.` : '', average.later ? ` Going on like this, cash would run out in about ${Math.round(average.later / 30.4)} months.` : '']
      : 'A normal year runs out before any blow: only its sales, its bills and its payment terms.') : null))
}

// ---- whose sales these are: the figure that a person can improve most --------------------------------------------------

function sales(app) {
  const { settings } = app.result, own = settings.sales_from === 'history'
  const head = own ? `Its own ${app.history.values.length} months of sales` : settings.sales_from === 'formula' ? 'Sales made with a formula' : 'Whose sales these are'
  return el('details', { class: 'all', id: 'ownSales' }, el('summary', {}, own ? head : app.example ? head : 'Whose sales these are, and how to use yours'), el('div', { class: 'in' }, own ? null : el('p', {}, 'We use how much the sales of real firms go up and down, not what they sell.'), el('p', {}, tidy(settings.sales_note)), settings.sales_cap_note ? el('p', {}, tidy(settings.sales_cap_note)) : null,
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
  const { crisis, regain } = app.options, { settings, years } = app.result, out = years.n - years.got_through
  // what it changed is said beside the box: the large figure of 100 may not move
  const moved = id => (app.was?.id === id ? ` Years that run out: ${count(app.was.out)} → ${count(out)}.` : '')
  const one = (id, on, name, note, change) => el('label', { class: 'switch', for: id }, el('input', { type: 'checkbox', id, checked: on, onchange: e => { app.was = { id, out }; app.change(change(e.target.checked)) } }), el('span', {}, el('b', {}, name), note, el('strong', {}, moved(id))))
  return el('details', { class: 'all', id: 'whatIf', open: Boolean(crisis || regain) }, el('summary', {}, 'What if there is another 2020, or a lost customer is replaced?'), el('div', { class: 'in' },
    one('crisis', Boolean(crisis), 'There can be a year like 2020', crisis ? tidy(settings.crisis_note) : 'Off: such years are not among the 10,000.', on => ({ crisis: on ? {} : undefined })),
    one('regain', Boolean(regain), 'A customer that leaves is half replaced', regain ? 'Half of its sales come back after three months.' : 'Off: nobody takes its place in twelve months.', on => ({ regain: on ? { part: .5, days: 90 } : undefined }))))
}

/** While the years are being lived: what each one can meet, with how often it happens. */
function meeting(library = []) {
  const can = library.filter(b => b.per_year > 0).sort((a, b) => b.per_year - a.per_year), often = can.slice(0, narrow() ? 5 : 14), rest = can.length - often.length
  return [el('h3', {}, 'What each year can meet'), el('p', { class: 'small', style: { marginBottom: '6px' } }, 'Every line is one possible year. Its sales follow a stretch that a real business lived, and on top of it fall these blows, by luck.'),
    el('div', { class: 'meet' }, often.map(b => el('p', {}, el('span', {}, b.name), el('span', {}, b.once_in)))), rest > 0 ? el('p', { class: 'small', style: { marginTop: '8px' } }, `And ${word(rest)} more, less often. Sales fall too, inside each year’s own sales.`) : null].filter(Boolean)
}

/** Any of the first sixty years, with what happened in it. */
function oneYear(app, examples, library) {
  const k = app.single, year = k === null ? null : examples[k]
  const turn = way => app.lookAt(k === null ? 0 : (k + way + examples.length) % examples.length)
  // the list ends where the cash ends; and a year whose sales move a lot is not «nothing unusual»
  const met = year?.events.filter(e => year.ran_out === null || e.day <= year.ran_out).map(e => `${e.date}: ${lower(library[e.blow].name)}`)
  const text = year === null
    ? ['Each line on the chart is one possible year. ', el('button', { class: 'quiet', onclick: () => app.lookAt(0) }, 'Follow one of them')]
    : [`${tidy(year.sales_text ?? '')} `, met.length ? met.join('. ') + '. ' : 'No blow. ', year.ran_out === null ? `It gets through, with ${about(year.money[364])} left at the end.` : `Cash runs out on ${date(year.ran_out)}.`]
  return el('details', { class: 'all', id: 'oneYear', open: year !== null }, el('summary', {}, year === null ? 'One year at a time' : `Year ${count(k + 1)} of the ${count(examples.length)} that can be followed`), el('div', { class: 'in' },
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
