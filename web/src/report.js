// Three clean pages for the owner and the accountant: the result, what leaves it without cash with the plan of the screen, and every figure it was made with.
import { $, about, cashPays, count, credit, days, el, list, lower, monthBands, MONTHS, money, percent, short, tidy, upper } from './format.js'
import { figuresOf } from './company.js'
import { summaryOf } from './letters.js'
import { ofHundred } from './result.js'
import { isExample, linkOf } from './link.js'
import { roundTop } from './scope.js'
import { TRIED } from './proof.js'
import { shareOf } from './limits.js'
import { CODE_URL, LINE, NAME } from '../config.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }
const INK = '#14272a', RED = '#c23a1f', GREY = '#5f7071'

/** A chart in ink. `draw(x, y, add)` puts the lines; `R` = room at the right for their names. */
function chart(w, h, top, draw, R = 4) {
  const L = 46, B = 24, s = svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }), x = d => L + d / 364 * (w - L - R), y = v => h - B - Math.min(1, Math.max(0, v / top)) * (h - B - 8), add = n => s.append(n)
  for (let k = 0; k <= 4; k++) { add(svg('path', { d: `M${L} ${y(top * k / 4)}H${w - R}`, stroke: k ? '#dfe5e3' : INK, 'stroke-width': k ? .7 : 1 })); add(svg('text', { x: L - 6, y: y(top * k / 4) + 3, 'text-anchor': 'end', 'font-size': 8.5, fill: GREY }, short(top * k / 4))) }
  for (const m of monthBands()) if (m.to - m.from > 12) add(svg('text', { x: (x(m.from) + x(Math.min(364, m.to))) / 2, y: h - 9, 'text-anchor': 'middle', 'font-size': 8.5, fill: GREY }, MONTHS[m.month].slice(0, 3)))
  draw(x, y, add)
  return s
}
const path = (x, y, values, end = 364, step = 1, start = 0) => { let d = ''; for (let i = start; i * step <= end && i < values.length; i++) d += (d ? 'L' : 'M') + x(i * step).toFixed(1) + ' ' + y(values[i]).toFixed(1); return d }

const TAKES = ['It runs out of cash with no blow at all', 'With steady sales, one blow is enough to leave it without cash', 'With steady sales, it takes two blows to leave it without cash', 'With steady sales, it takes three blows to leave it without cash', 'With steady sales, no failure was found with up to three blows, on the dates tried']
/** What the plan leaves: in the words of the core, and never «before 0». */
function leftWith(plan, first) {
  if (plan.needed === 0) return 'With this plan it still runs out of cash with no blow at all: the plan buys time and does not close the gap.'
  if (plan.singles_left.length) return first.singles_left.length ? `Blows that are still enough on their own: ${plan.singles_left.length} of the ${first.singles_left.length} of today.` : `Before the plan no blow was needed. With it, ${plan.singles_left.length} ${plan.singles_left.length === 1 ? 'blow is' : 'blows are'} enough on ${plan.singles_left.length === 1 ? 'its' : 'their'} own.`
  return plan.pairs_text ? tidy(plan.pairs_text) : 'No pair of the list was found that leaves it without cash, on the dates tried.'
}

/** The two pages have their own style. If it has not arrived, the printer would get the screen instead of the report. */
async function dressed() {
  // a style that failed to load still has a `sheet`, but its rules cannot be read
  const ready = link => { try { return link.sheet.cssRules.length > 0 } catch { return false } }
  const link = document.querySelector('link[media=print]')
  if (ready(link)) return true
  const again = link.cloneNode()
  await new Promise(end => { again.onload = again.onerror = end; setTimeout(end, 6000); link.replaceWith(again) })
  return ready(again)
}

/** The texts of the core can grow, and a page of paper does not. Each page is measured apart, with the style of the printer, and its content is made smaller by what is missing and no more. */
async function fit(pages) {
  const frame = el('iframe', { 'aria-hidden': 'true', tabindex: '-1', style: { position: 'absolute', left: '-9999px', top: '0', width: '178mm', height: '560mm', border: '0', visibility: 'hidden' } })
  document.body?.append(frame)
  const inside = frame.contentDocument
  if (!inside) return
  try {
    const styles = [...document.querySelectorAll('link[rel=stylesheet]')].map(l => { const s = inside.createElement('link'); s.rel = 'stylesheet'; s.href = l.href; return new Promise(end => { s.onload = s.onerror = end; setTimeout(end, 4000); inside.head.append(s) }) }), copy = inside.importNode($('report'), true)
    inside.body.append(copy); await Promise.all(styles); await inside.fonts.ready
    pages.forEach((page, i) => {
      const other = copy.querySelectorAll('section')[i], body = other.querySelector('.content'), foot = other.querySelector('footer')
      let size = 1
      while (size > .75 && foot.getBoundingClientRect().top - body.getBoundingClientRect().bottom < 6) { size -= .01; body.style.zoom = size }
      page.querySelector('.content').style.zoom = size === 1 ? '' : size
    })
  } finally { frame.remove() }
}

export async function print(app) {
  if (!await dressed()) return false
  const { average, years, range, blows, counts, plans, why, library, settings } = app.result, c = app.run.company, a = average.accounts
  // the set on the screen if it is one of the smallest; else the first one
  const small = blows.sets.filter(s => s.blows.length === blows.needed), set = small.includes(blows.sets[app.set]) ? blows.sets[app.set] : blows.sets[blows.main] ?? small[0]
  const first = plans.plans[0], plan = app.plan?.items.length ? app.plan : null, starts = plans.first_step ? plans.plans[plans.first_step.plan] : null, told = await summaryOf(app).catch(() => null), p = (...x) => el('p', {}, ...x), top = app.scope.top
  const large = c.customers.filter(k => !k.crowd).sort((x, y) => y.share - x.share), today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const bands = chart(680, 150, top, (x, y, add) => {
    const b = years.bands, area = (lo, hi, colour) => add(svg('path', { d: path(x, y, hi, 364, 4) + [...lo].map((v, i) => [i, v]).reverse().map(([i, v]) => `L${x(Math.min(364, i * 4)).toFixed(1)} ${y(v).toFixed(1)}`).join('') + 'Z', fill: colour }))
    area(b.p5, b.p95, '#e4eae7'); area(b.p25, b.p75, '#c5d1cd'); add(svg('path', { d: path(x, y, b.p50, 364, 4), fill: 'none', stroke: INK, 'stroke-width': 1.6 }))
  })
  const year = v => money(Math.round(v)), lines = a.lines ?? [], sold = lines[0]?.year ?? a.sales
  const facts = [['Sales in a year', year(sold)], [a.profit < 0 ? 'Lost before tax' : 'Earned before tax', year(Math.abs(a.profit))], ['Cash today', money(c.cash)], ['Cash pays', cashPays(a.cash_days, 'all its bills')], ...large.slice(0, 1).map(k => [k.name, `${Math.round(shareOf(c, k) * 100)}% of sales, ${k.pays_in_days < 0 ? `pays ${-k.pays_in_days} days before` : `pays in ${k.pays_in_days} days`}`])]
  const table = rows => el('table', {}, rows.map(([l, r]) => el('tr', {}, el('th', {}, l), el('td', {}, r))))
  const head = n => el('header', {}, el('b', {}, NAME), ` ${LINE}`, el('span', {}, `${c.name} · ${today} · page ${n} of 3`))
  const foot = () => el('footer', {}, `For the owner and the accountant. A simulation, not a forecast and not financial advice.${app.example ? ' This company is invented.' : ''} «Runs out of cash» means that it cannot pay its bills for ten days in a row.${CODE_URL ? ` The code: ${CODE_URL}` : ''}`)

  const repair = average.repair
  const one = el('section', { class: 'sheetOne' }, el('div', { class: 'content' }, head(1), el('h1', {}, c.name),
    el('div', { class: 'big' }, el('p', {}, 'Gets through ', el('b', {}, String(years.of_100)), ' of 100 simulated years', range && range.of_100[0] < range.of_100[1] ? el('small', {}, `${range.of_100[0]} to ${range.of_100[1]} with more or fewer blows`) : null), el('p', { class: 'red' }, TAKES[blows.needed])),
    why?.headline ? p(tidy(why.headline)) : null, p(tidy(average.text), average.ran_out === null ? ` Its lowest point in a normal year is ${about(average.lowest)}, counting the ${credit()} that is not used.` : average.hole ? ` ${tidy(average.hole.dates?.text ?? average.hole.text)}` : ''),
    average.bridge ? p(el('b', {}, 'First, the hole of a normal year. '), tidy(average.bridge.text)) : null,
    repair?.urgent ? p(el('b', {}, tidy(repair.urgent))) : null,
    told ? el('div', { class: 'inwords' }, tidy(told.text).split(/\n+/).filter(t => t && !/^(As it is today, your company gets through|What is most often behind)/.test(t) && !(app.example && /^Look first at the figures that we guessed/.test(t))).slice(0, 3).map(t => p(t))) : null,
    el('div', { class: 'two' }, el('div', {}, el('h2', {}, 'The company'), table(facts)),
      el('div', {}, el('h2', {}, 'Money left, day by day'), bands, el('p', { class: 'tiny' }, `Cash and unused ${credit()}, less the bills waiting to be paid. Line: the year in the middle of the 10,000, not the normal year. Dark band: half of the years. Light band: nine of every ten.`))),
    why?.ran_out ? el('div', {}, el('h2', {}, 'The years that ran out of cash'), p(`${count(years.n - years.got_through)} of ${count(years.n)}; ${count(years.passing)} of them had money again before the year ended. Of every 100 of them, ${ofHundred(why.need).map((n, i) => `${n} needed ${['no blow', 'one blow', 'two blows', 'three blows or more'][i]}`).filter(t => !t.startsWith('0 ')).join(', ')}.`), p('Most often behind them: ', list(why.behind.slice(0, 4).map(b => `${lower(b.name)} (${Math.round(b.share * 100)} of 100)`)), '.')) : null), foot())

  const used = set ? set.blows.map(b => library[b]) : [], both = set?.blows.length === 2 && counts ? [counts.pair_came, counts.pair_ran_out].map(m => m[set.blows[0] * library.length + set.blows[1]]) : null, again = set?.hole.recovers ?? null
  const two = el('section', { class: 'sheetTwo' }, el('div', { class: 'content' }, head(2),
    repair ? el('div', {}, el('h2', {}, tidy(repair.text).replace(/\.$/, '')), el('ul', { class: 'src' }, repair.remedies.map(m => el('li', {}, `${m.name}. ${tidy(m.text)}${m.enough ? ' Enough by itself.' : ''}`)))) : null,
    set ? el('div', {}, el('h2', {}, set.blows.length === 1 ? 'The blow that is enough' : `${upper(['', '', 'Two', 'Three'][set.blows.length])} blows that together leave it without cash`),
      chart(680, 165, roundTop(Math.max(...set.money, ...set.only.flatMap(o => [...o.money])) * 1.02), (x, y, add) => {
        const ends = set.only.length > 1 ? set.only.map((o, i) => ({ at: y(o.money[364]) + 3, name: `only ${lower(library[o.blow].name)}`, dash: i ? '7 4' : '2 3', o })) : []
        ends.sort((m, n) => m.at - n.at).forEach((e, i) => { if (i) e.at = Math.max(e.at, ends[i - 1].at + 11); add(svg('path', { d: path(x, y, e.o.money), fill: 'none', stroke: GREY, 'stroke-width': 1.1, 'stroke-dasharray': e.dash })); add(svg('text', { x: x(364) + 5, y: e.at, 'font-size': 8.5, fill: GREY }, e.name)) })
        add(svg('path', { d: path(x, y, set.money, set.ran_out), fill: 'none', stroke: RED, 'stroke-width': 2.2 })); add(svg('circle', { cx: x(set.ran_out), cy: y(0), r: 3.5, fill: RED }))
        if (again !== null) add(svg('path', { d: path(x, y, set.money, 364, 1, again), fill: 'none', stroke: INK, 'stroke-width': 2 }))
        add(svg('text', { x: x(set.ran_out) + 7, y: y(0) - 6, 'font-size': 9.5, 'font-weight': 700, fill: RED }, set.blows.length > 1 ? 'together' : library[set.blows[0]].name))
      }, 134),
      p(tidy(set.text), set.only.length > 1 ? ` ${set.only.map(o => `With only «${lower(library[o.blow].name)}» it gets through, ${o.lowest > 1 ? `with ${about(o.lowest)} left on its worst day` : 'with nothing to spare'}`).join('. ')}.` : ''),
      set.bridge ? p(el('b', {}, 'First, the size of the hole. '), tidy(set.bridge.text)) : null,
      set.hole.waits?.tax_note ? p(tidy(set.hole.waits.tax_note)) : null,
      p('Each blow comes strong here: nine of every ten are weaker.', both ? ` Both came, of any size, in ${count(both[0])} of the ${count(counts.n)} simulated years; ${count(both[1])} of those ran out of cash.` : ''),
      el('ul', { class: 'src' }, used.map(b => el('li', {}, `${b.name}: ${tidy(b.bad_case)}. ${b.often ? tidy(b.often.text) : `${upper(b.once_in)}.`} `, b.sources.length ? `Source: ${[...new Set(b.sources.map(s => `${s.publisher}, ${s.year}`))].slice(0, 3).join('; ')}.` : 'An assumption.', b.edited ? ' Changed by hand.' : '')))) : null,
    plan ? el('div', {}, el('h2', {}, `The plan on the screen: ${money(plan.price)} the first year${plan.price_next ? `, then ${money(plan.price_next)} a year` : ''}`),
      p(`With it, it gets through ${plan.of_100} of 100 simulated years instead of ${years.of_100}. ${tidy(plan.years_text ?? '')} ${leftWith(plan, first)}`), plan.credit ? p(el('b', {}, 'What it leaves owing. '), tidy(plan.credit.text)) : null,
      plan.kept_apart ? p(`Besides the price, the owners keep ${about(plan.kept_apart.month)} a month apart until there are ${about(plan.kept_apart.target)}.`) : null, p([plan.when_text, plan.price_text].filter(Boolean).map(tidy).join(' ')),
      el('table', { class: 'plan' }, plan.items.map(i => el('tr', {}, el('th', {}, tidy(i.name), el('small', {}, tidy(i.what))), el('td', {}, tidy(i.monday), el('small', {}, `Ask ${lower(i.talk_to)}. ${tidy(i.limit)}`)), el('td', { class: 'n' }, money(i.price))))), el('p', { class: 'tiny' }, 'A list to discuss with your bank, broker or accountant.'))
      : el('div', {}, el('h2', {}, 'No plan was chosen on the screen'), p(starts ? tidy(plans.first_step.plan_text) : tidy(plans.text)))), foot())
  // everything that went in, so that it can be checked by somebody who was not there
  const all = figuresOf(app), given_ = all.filter(f => !f.guess), guessed = all.filter(f => f.guess), rows = list => list.map(f => el('tr', {}, el('th', {}, f.name), el('td', {}, f.value)))
  const three = el('section', { class: 'sheetThree' }, el('div', { class: 'content' }, head(3), el('h2', {}, 'The figures it was made with'),
    el('div', { class: 'columns' }, el('div', {}, el('h3', {}, app.example ? 'Of this invented company' : 'Given by the owner'), el('table', {}, rows(given_))), el('div', {}, el('h3', {}, 'Our guesses: correct them'), guessed.length ? el('table', {}, rows(guessed)) : p('None.'),
      el('h3', {}, 'The normal year'), el('table', { class: 'sums' }, lines.map((l, i) => el('tr', { class: i === lines.length - 1 ? 'total' : '' }, el('th', {}, l.label), el('td', {}, year(l.month)), el('td', {}, year(l.year))))), average.bank ? p(tidy(average.bank.text)) : null,
      el('h3', {}, 'What was supposed'), p([settings.sales_note, settings.sales_cap_note, settings.crisis_per_year ? '' : settings.crisis_note, settings.costs_note].filter(Boolean).map(tidy).join(' ')),
      el('h3', {}, 'How far to trust it'), p('It does not predict bankruptcy. ', TRIED, ' Most chances and sizes of the blows come from published surveys and statistics, averages of many companies; the rest are assumptions, marked on the page.'),
      el('h3', {}, 'Its season'), p(`${app.history ? 'From the months that were given.' : app.example ? 'Of the example.' : 'Our guess, of its trade.'} Of a normal month: ${(c.season ?? []).map((v, m) => `${MONTHS[m].slice(0, 3)} ${percent(v / ((c.season.reduce((x, y) => x + y, 0) / 12) || 1))}`).join(', ')}.`))),
    await address(app)), foot())

  $('report').replaceChildren(one, two, three)
  await fit([one, two, three])
  document.title = `${c.name}: stress test, ${today}`
  await new Promise(r => requestAnimationFrame(r))
  window.print()
  document.title = `${NAME}: ${LINE}`
  return true
}
async function address(app) {
  if (!isExample(app)) return el('p', { class: 'tiny link' }, 'These pages hold the figures and the names of this company. «Copy link», on the page, makes an address that opens it again.')
  return el('p', { class: 'tiny link' }, el('a', { href: await linkOf(app) }, 'Open this company again'), ' on the page.')
}
