// Two clean pages for the bank, the accountant or the partner: the company, the result, what breaks it, the plan, the sources and the limits.
import { $, about, count, date, el, list, lower, monthBands, MONTHS, money, priceOf, short, tidy } from './format.js'
import { outgoings } from './company.js'
import { ofHundred } from './result.js'
import { linkOf } from './link.js'
import { roundTop } from './scope.js'
import { NAME, LINE } from '../config.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }
const INK = '#14272a', RED = '#c23a1f', GREEN = '#0b7f78', GREY = '#6c7c7d'

/** A chart in ink. `draw(x, y, add)` puts the lines. */
function chart(w, h, top, draw) {
  const L = 46, B = 24, s = svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }), x = d => L + d / 364 * (w - L - 4), y = v => h - B - Math.min(1, Math.max(0, v / top)) * (h - B - 8), add = n => s.append(n)
  for (let k = 0; k <= 4; k++) { add(svg('path', { d: `M${L} ${y(top * k / 4)}H${w - 4}`, stroke: k ? '#dfe5e3' : INK, 'stroke-width': k ? .7 : 1 })); add(svg('text', { x: L - 6, y: y(top * k / 4) + 3, 'text-anchor': 'end', 'font-size': 8.5, fill: GREY }, short(top * k / 4))) }
  for (const m of monthBands()) if (m.to - m.from > 12) add(svg('text', { x: (x(m.from) + x(Math.min(364, m.to))) / 2, y: h - 9, 'text-anchor': 'middle', 'font-size': 8.5, fill: GREY }, MONTHS[m.month].slice(0, 3)))
  draw(x, y, add)
  return s
}
const path = (x, y, values, end = 364, step = 1) => { let d = ''; for (let i = 0; i * step <= end && i < values.length; i++) d += (i ? 'L' : 'M') + x(i * step).toFixed(1) + ' ' + y(values[i]).toFixed(1); return d }

const TAKES = ['It runs out of cash with no blow at all', 'One blow is enough to bring it down', 'It takes two blows to bring it down', 'It takes three blows to bring it down', 'It takes more than three blows to bring it down']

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

export async function print(app) {
  if (!await dressed()) return false
  const { average, years, blows, plans, why, library, settings } = app.result, c = app.company
  const takes = app.needed(), mine = blows?.sets.filter(app.counted) ?? [], set = mine.includes(blows?.sets[app.set]) && blows.sets[app.set].blows.length === takes ? blows.sets[app.set] : mine[0], at = plans ? (app.plan ? plans.plans.indexOf(app.plan) : plans.no_pair > 0 ? plans.no_pair : plans.plans.length - 1) : 0, plan = plans?.plans[at]
  const p3 = (...x) => el('p', {}, ...x), top = app.scope.top
  const large = c.customers.filter(k => !k.crowd).sort((a, b) => b.share - a.share)
  const bands = chart(680, 150, top, (x, y, add) => {
    const b = years.bands, area = (lo, hi, colour) => add(svg('path', { d: path(x, y, hi, 364, 4) + [...lo].map((v, i) => [i, v]).reverse().map(([i, v]) => `L${x(Math.min(364, i * 4)).toFixed(1)} ${y(v).toFixed(1)}`).join('') + 'Z', fill: colour }))
    area(b.p5, b.p95, '#e4eae7'); area(b.p25, b.p75, '#c5d1cd'); add(svg('path', { d: path(x, y, b.p50, 364, 4), fill: 'none', stroke: INK, 'stroke-width': 1.6 }))
  })
  const facts = [['Sales in a day', money(c.revenue_per_day)], ['Cash today', money(c.cash)], ['Unused credit', money(c.line.limit - c.line.drawn)], ['Fixed bills in a month', money(outgoings(c))], ...large.slice(0, 2).map(k => [k.name, `${Math.round(k.share * 100)}% of sales, pays in ${k.pays_in_days} days`]), ['Purchases', Math.round(c.suppliers.reduce((a, s) => a + s.cost_rate, 0) * 100) + '% of each sale']]
  const table = rows => el('table', {}, rows.map(([a, b]) => el('tr', {}, el('th', {}, a), el('td', {}, b))))
  const head = n => el('header', {}, el('b', {}, NAME), ` ${LINE}`, el('span', {}, `${c.name} · page ${n} of 2`))
  const foot = () => el('footer', {}, `A simulation, not a forecast and not financial advice.${app.example ? ' This company is invented.' : ''} «Runs out of cash» means that it cannot pay its bills for ten days in a row.`)

  const one = el('section', { class: 'sheetOne' }, head(1), el('h1', {}, c.name),
    el('div', { class: 'big' }, el('p', {}, 'Gets through ', el('b', {}, String(years.of_100)), ' of 100 simulated years'), el('p', { class: 'red' }, takes === null ? '' : TAKES[takes])),
    p3(tidy(average.text)), el('div', { class: 'two' }, el('div', {}, el('h2', {}, 'The company'), table(facts)),
      el('div', {}, el('h2', {}, 'Money left, day by day'), bands, el('p', { class: 'tiny' }, 'Cash and unused credit after setting aside the bills of the month. Line: the year in the middle. Dark band: half of the years. Light band: nine of every ten.'))),
    why?.ran_out ? el('div', {}, el('h2', {}, 'The years that ran out of cash'), p3(`${count(years.n - years.got_through)} of ${count(years.n)}. Of every 100 of them, ${ofHundred(why.need).map((n, i) => `${n} needed ${['no blow', 'one blow', 'two blows', 'three blows or more'][i]}`).filter(t => !t.startsWith('0 ')).join(', ')}.`), p3('Most often behind them: ', list(why.by_blow.slice(0, 4).map(b => `${lower(library[b.blow].name)} (${Math.round(b.share * 100)} of 100)`)), '.')) : null,
    p3(tidy(settings.sales_note)), foot())

  const used = set ? set.blows.map(b => library[b]) : []
  const two = el('section', { class: 'sheetTwo' }, head(2),
    set ? el('div', {}, el('h2', {}, set.blows.length === 1 ? 'The blow that brings it down' : 'The smallest set of blows that brings it down'),
      chart(680, 170, roundTop(Math.max(...set.money, ...set.only.flatMap(o => [...o.money])) * 1.02), (x, y, add) => {
        set.only.length > 1 && set.only.forEach((o, i) => add(svg('path', { d: path(x, y, o.money), fill: 'none', stroke: GREY, 'stroke-width': 1.1, 'stroke-dasharray': i ? '7 4' : '2 3' })))
        add(svg('path', { d: path(x, y, set.money, set.ran_out), fill: 'none', stroke: RED, 'stroke-width': 2.2 })); add(svg('circle', { cx: x(set.ran_out), cy: y(0), r: 3.5, fill: RED }))
      }),
      p3(tidy(set.text), set.only.length > 1 ? ` ${set.only.map(o => `With only «${lower(library[o.blow].name)}» it gets through, ${o.lowest > 1 ? `with ${about(o.lowest)} left on its worst day` : 'with nothing to spare'}`).join('. ')}.` : ''),
      el('ul', { class: 'src' }, used.map(b => el('li', {}, `${b.name}: ${b.once_in}, ${tidy(b.bad_case)}. `, b.sources.length ? `Source: ${[...new Set(b.sources.map(s => `${s.publisher}, ${s.year}`))].slice(0, 3).join('; ')}.` : 'An assumption.', b.edited ? ' Changed by hand.' : '')))) : null,
    plan?.items.length ? el('div', {}, el('h2', {}, `The plan: ${priceOf(plan)}`), p3(`Gets through ${plan.of_100} of 100 simulated years instead of ${years.of_100}. ${plan.pairs_left.length || plan.singles_left.length ? `Pairs of blows that still break it: ${plan.pairs_left.length}, before ${plans.plans[0].pairs_left.length}.` : 'No single blow and no pair of blows of the list breaks it.'}${plan.owes_after > 1 ? ` The years it brings back end still owing about ${about(plan.owes_after)}: borrowed money buys time and has to be paid back.` : ''}`),
      el('table', { class: 'plan' }, plan.items.map(i => { const info = plans.protections.find(p => p.id === i.protection); return el('tr', {}, el('th', {}, i.name, el('small', {}, tidy(i.what))), el('td', {}, info.monday, el('small', {}, 'Talk to: ' + info.talk_to)), el('td', { class: 'n' }, money(i.price))) }))) : el('div', {}, el('h2', {}, 'The plan'), p3(plans?.text || 'No protection of the list is worth its price here.')),
    el('div', {}, el('h2', {}, 'How far to trust it'), p3('Ranking listed companies that later went bankrupt, this test scores 0.78, where 0.5 is a coin and 1 is perfect; months of cash score 0.71, the Altman score 0.72, a model trained on past bankruptcies 0.82. It does not predict bankruptcy and was not checked on small private companies. How often blows happen comes from published surveys and statistics: averages, not your company.')),
    el('p', { class: 'tiny link' }, 'The whole company travels inside a link. In the PDF: ', el('a', { href: await linkOf(app) }, 'open this company again'), '.'), foot())

  $('report').replaceChildren(one, two)
  document.title = `${c.name}: stress test, ${date(0)}`
  await new Promise(r => requestAnimationFrame(r))
  window.print()
  document.title = `${NAME}: ${LINE}`
  return true
}
