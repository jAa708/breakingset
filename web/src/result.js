// Step 2: what the ten thousand years say, and one of them at a time.
import { $, about, count, date, days, el, lower, money, narrow, tidy } from './format.js'
import { outgoings } from './company.js'

const NEEDED = ['no blow', 'one blow', 'two blows', 'three or more']

/** Shares of a whole as numbers of 100 that really add up to 100. */
export function ofHundred(shares) {
  const raw = shares.map(s => s * 100), out = raw.map(Math.floor)
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.round(raw.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++)
  return out
}

export function drawResult(app) {
  const living = app.state === 'run', { average, library } = app.result, panel = $('p2'), out = []
  const { years, why } = living ? {} : app.result              // while the year is being lived its end is not told
  if (average) {
    const cover = app.company.cash / (outgoings(app.company) / 30.4375)
    out.push(el('h2', {}, tidy(average.text).replace(/\.$/, '')))
    out.push(el('p', { class: 'lead' }, average.ran_out === null
      ? [`On its lowest day, ${date(average.lowest_day)}, a normal year still has ${about(average.lowest)} left.`, average.later ? ` Going on like this, cash would run out in about ${Math.round(average.later / 30.4)} months.` : '']
      : 'That is before any blow: only its sales, its bills and its payment terms.',
    ` Its cash today pays ${days(cover)} of wages, rent and other fixed bills.`))
  } else out.push(el('h2', { class: 'pending' }, 'Living a normal year'))

  if (living) { panel.replaceChildren(...out, ...meeting(library)); return }
  const out_of = years ? years.n - years.got_through : null
  out.push(el('h3', {}, years && !out_of ? 'No year ran out of cash' : 'The years that ran out of cash', el('em', {}, years && out_of ? `${count(out_of)} of ${count(years.n)}` : '')))
  if (why && why.ran_out) {
    const parts = ofHundred(why.need)
    out.push(el('p', { class: 'small' }, 'How many blows it took, of every 100 of them'),
      el('div', { class: 'stack', 'aria-hidden': 'true' }, parts.map(p => el('i', { style: { flex: String(p) }, hidden: !p }))),
      el('div', { class: 'stackNames' }, parts.map((p, i) => (p ? el('span', { style: { flex: String(p) } }, el('b', {}, String(p)), NEEDED[i]) : null))))
    out.push(el('h3', {}, 'What was behind them', el('em', {}, 'in how many of every 100')),
      el('div', {}, why.by_blow.slice(0, narrow() ? 5 : 7).map(({ blow, share }) => el('div', { class: 'measure' }, el('span', {}, library[blow].name), el('i', { style: { '--w': share * 100 + '%' } }), el('b', {}, String(Math.round(share * 100)))))))
  } else if (!years || out_of) out.push(el('p', { class: 'pending', style: { minHeight: '64px' } }, 'Looking for what was behind each one'))

  if (years?.examples?.length) out.push(oneYear(app, years.examples, library))
  if (years && app.result.settings) out.push(el('p', { class: 'aside', style: { marginTop: '6px' } }, tidy(app.result.settings.sales_note)))
  if (years && app.about?.lesson && !app.changed) out.push(el('h3', {}, 'What this example shows'), el('p', { class: 'small' }, app.about.lesson))
  panel.replaceChildren(...out)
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
      year.ran_out === null ? `It gets through, with ${money(Math.round(year.money[364]))} left at the end.` : `Cash runs out on ${date(year.ran_out)}.`]
  return el('div', {}, el('h3', {}, year === null ? 'One year at a time' : `Year ${count(year.year + 1)} of ${count(app.result.years.n)}`,
    el('span', { class: 'pager' }, year === null ? null : el('button', { class: 'quiet', style: { width: 'auto', fontSize: '12px', padding: '0 8px' }, onclick: () => app.lookAt(null) }, 'All the years'), el('button', { 'aria-label': 'The year before', onclick: () => turn(-1) }, '←'), el('button', { 'aria-label': 'The next year', onclick: () => turn(1) }, '→'))),
  el('p', { class: 'small' }, text))
}

/** An example year in the shape the chart plays. */
export function yearAsSet(app, k) {
  const y = app.result.years.examples[k], { library } = app.result
  let lowest = Infinity, lowest_day = 0
  for (let t = 0; t < 365; t++) if (y.money[t] < lowest) { lowest = y.money[t]; lowest_day = t }
  return { blows: y.events.map(e => ({ day: e.day, label: library[e.blow].name })), ran_out: y.ran_out, money: y.money, only: [], lowest_day, note: '', names: [], marks: [], text: `One simulated year. ${y.ran_out === null ? 'It gets through.' : `Cash runs out on ${date(y.ran_out)}.`}` }
}
