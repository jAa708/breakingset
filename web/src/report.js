// Two clean pages for the owner and the accountant: the company, the result, what leaves it without cash, the plan, the sources and the limits.
import { $, about, cashPays, count, el, list, lower, monthBands, MONTHS, money, rounded, short, tidy, upper } from './format.js'
import { ofHundred } from './result.js'
import { linkOf } from './link.js'
import { roundTop } from './scope.js'
import { RANKS } from './proof.js'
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

const TAKES = ['It runs out of cash with no blow at all', 'With normal sales, one blow is enough to leave it without cash', 'With normal sales, it takes two blows to leave it without cash', 'With normal sales, it takes three blows to leave it without cash', 'With normal sales, no set of up to three blows was found that leaves it without cash, on the dates tried']
/** What is known of single blows and pairs, which is not the same as «none». */
function leftWith(plan, first) {
  if (plan.needed === 0) return 'With this plan it still runs out of cash with no blow at all: the plan buys time and does not close the gap.'
  if (plan.singles_left.length) return `Blows that are still enough on their own: ${plan.singles_left.length}, before ${first.singles_left.length}.`
  if (plan.pairs_left.length) return `Pairs of blows that still leave it without cash: ${plan.pairs_left.length}, before ${first.pairs_left.length}.`
  return 'With normal sales, no pair of the list was found that leaves it without cash, on the dates tried.'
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
  const first = plans.plans[0], plan = app.plan?.items.length ? app.plan : plans.plans[plans.first_step?.plan ?? plans.no_pair ?? plans.slider.at(-1)], p = (...x) => el('p', {}, ...x), top = app.scope.top
  const large = c.customers.filter(k => !k.crowd).sort((x, y) => y.share - x.share), today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const bands = chart(680, 150, top, (x, y, add) => {
    const b = years.bands, area = (lo, hi, colour) => add(svg('path', { d: path(x, y, hi, 364, 4) + [...lo].map((v, i) => [i, v]).reverse().map(([i, v]) => `L${x(Math.min(364, i * 4)).toFixed(1)} ${y(v).toFixed(1)}`).join('') + 'Z', fill: colour }))
    area(b.p5, b.p95, '#e4eae7'); area(b.p25, b.p75, '#c5d1cd'); add(svg('path', { d: path(x, y, b.p50, 364, 4), fill: 'none', stroke: INK, 'stroke-width': 1.6 }))
  })
  const facts = [['Sales in a year', rounded(a.sales)], [a.profit < 0 ? 'Lost before tax' : 'Earned before tax', rounded(Math.abs(a.profit))], ['Cash today', money(c.cash)], ['Unused credit', money(c.line.limit - c.line.drawn)], ['Cash pays', cashPays(a.cash_days, 'all its bills')], ...large.slice(0, 2).map(k => [k.name, `${Math.round(shareOf(c, k) * 100)}% of sales, ${k.pays_in_days < 0 ? `pays ${-k.pays_in_days} days before` : `pays in ${k.pays_in_days} days`}`])]
  const table = rows => el('table', {}, rows.map(([l, r]) => el('tr', {}, el('th', {}, l), el('td', {}, r))))
  const head = n => el('header', {}, el('b', {}, NAME), ` ${LINE}`, el('span', {}, `${c.name} · ${today} · page ${n} of 2`))
  const foot = () => el('footer', {}, `For the owner and the accountant. A simulation, not a forecast and not financial advice.${app.example ? ' This company is invented.' : ''} «Runs out of cash» means that it cannot pay its bills for ten days in a row.${CODE_URL ? ` The code: ${CODE_URL}` : ''}`)

  const repair = average.repair
  const one = el('section', { class: 'sheetOne' }, el('div', { class: 'content' }, head(1), el('h1', {}, c.name),
    el('div', { class: 'big' }, el('p', {}, 'Gets through ', el('b', {}, String(years.of_100)), ' of 100 simulated years', range ? el('small', {}, `Between ${range.of_100[0]} and ${range.of_100[1]} with rarer or more frequent blows`) : null), el('p', { class: 'red' }, TAKES[blows.needed])),
    p(tidy(average.text), ` Its lowest point in a normal year is ${average.ran_out === null ? about(average.lowest) : 'zero'}.`),
    repair?.urgent ? p(el('b', {}, tidy(repair.urgent))) : null,
    el('div', { class: 'two' }, el('div', {}, el('h2', {}, 'The company'), table(facts)),
      el('div', {}, el('h2', {}, 'Money left, day by day'), bands, el('p', { class: 'tiny' }, 'Cash and unused credit, less the bills of the month as they build up. Line: the year in the middle of the 10,000, not the normal year. Dark band: half of the years. Light band: nine of every ten.'))),
    why?.ran_out ? el('div', {}, el('h2', {}, 'The years that ran out of cash'), p(`${count(years.n - years.got_through)} of ${count(years.n)}; ${count(years.passing)} of them had money again before the year ended. Of every 100 of them, ${ofHundred(why.need).map((n, i) => `${n} needed ${['no blow', 'one blow', 'two blows', 'three blows or more'][i]}`).filter(t => !t.startsWith('0 ')).join(', ')}.`), p('Most often behind them: ', list(why.behind.slice(0, 4).map(b => `${lower(b.name)} (${Math.round(b.share * 100)} of 100)`)), '.')) : null,
    p(tidy(settings.sales_note), ' ', settings.crisis_per_year ? '' : tidy(settings.crisis_note), settings.costs_note ? ` ${tidy(settings.costs_note)}` : ''),
    el('div', {}, el('h2', {}, 'How far to trust it'), p(RANKS, ' It does not predict bankruptcy, and it was checked on listed companies, not on small private ones. Most chances and sizes of the blows come from published surveys and statistics, averages of many companies; the rest are assumptions, marked on the page.'))), foot())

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
      p('Each blow comes strong here: nine of every ten are weaker.', both ? ` Both came, of any size, in ${count(both[0])} of the ${count(counts.n)} simulated years; ${count(both[1])} of those ran out of cash.` : ''),
      el('ul', { class: 'src' }, used.map(b => el('li', {}, `${b.name}: ${b.once_in}, ${tidy(b.bad_case)}. `, b.sources.length ? `Source: ${[...new Set(b.sources.map(s => `${s.publisher}, ${s.year}`))].slice(0, 3).join('; ')}.` : 'An assumption.', b.edited ? ' Changed by hand.' : '')))) : null,
    plan?.items.length ? el('div', {}, el('h2', {}, `A plan to discuss: ${money(plan.price)} the first year${plan.price_next ? `, then ${money(plan.price_next)} a year` : ''}`), p(`With it, it gets through ${plan.of_100} of 100 simulated years instead of ${years.of_100}. ${leftWith(plan, first)}${plan.kept_apart ? ` Besides the price, the owners keep ${about(plan.kept_apart.month)} a month apart until there are ${about(plan.kept_apart.target)}.` : ''}${plan.back_with_debt > 0 ? ` ${count(plan.back_with_debt)} of the ${count(plan.back)} years that come back end owing ${about(plan.owes_after)} on average.` : ''}`),
      el('table', { class: 'plan' }, plan.items.map(i => { return el('tr', {}, el('th', {}, i.name, el('small', {}, tidy(i.what))), el('td', {}, tidy(i.monday), el('small', {}, `Ask ${lower(i.talk_to)}. ${tidy(i.limit)}`)), el('td', { class: 'n' }, money(i.price))) })), el('p', { class: 'tiny' }, 'A list to discuss with your bank, broker or accountant.')) : el('div', {}, el('h2', {}, 'The plan'), p(tidy(plans.text))),
    await address(app)), foot())

  $('report').replaceChildren(one, two)
  await fit([one, two])
  document.title = `${c.name}: stress test, ${today}`
  await new Promise(r => requestAnimationFrame(r))
  window.print()
  document.title = `${NAME}: ${LINE}`
  return true
}
async function address(app) {
  const link = await linkOf(app).catch(() => null)
  return link ? el('p', { class: 'tiny link' }, 'Its figures and names travel inside this link, and nowhere else: ', el('a', { href: link }, 'open this company again'), '.') : null
}
