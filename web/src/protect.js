// Step 4: the cheapest protection. One slider: how much to spend. The chart gives back the years, the list says what to do on Monday.
import { $, about, calm, count, days, el, large, money, narrow, priceOf, short, tidy, upper } from './format.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }

/** The plan of a budget: the last one that fits and that no cheaper plan beats, or the one of the mark. */
export function planFor({ plans, no_pair }, budget) {
  let k = plans.findLastIndex((p, i) => p.price <= budget + 1e-6 && (p.on_frontier || i === no_pair))
  return Math.max(0, k)
}
const offered = ({ plans, no_pair }) => plans.filter((p, i) => p.on_frontier || i === no_pair || i === 0)

/** The first stop, chosen by the core: a little money that closes most of what breaks it. */
const firstStep = ({ plans, first_step }) => (first_step ? plans[first_step.plan] : null)

/** Small budgets get more room: that is where the decision is. The scale shows its own figures. */
const POWER = 2.4
const placeOf = (budget, top) => (budget / top) ** (1 / POWER)
const budgetAt = (place, top) => { const b = top * place ** POWER, ten = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(10, b))) - 1); return Math.round(b / ten) * ten }
const topOf = plans => {
  const most = plans.at(-1).price, ten = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(100, most))) - 1)
  return Math.max(100, Math.ceil(most * 1.05 / ten) * ten)
}

/** The hand stops by itself at the first step and at the mark. */
function atStop(app, place, top) {
  const { plans } = app.result, stops = [firstStep(plans), plans.no_pair > 0 ? plans.plans[plans.no_pair] : null].filter(Boolean)
  const near = stops.find(p => Math.abs(placeOf(p.price, top) - place) < .014)
  return near ? near.price : budgetAt(place, top)
}
/** Goes to a budget as a hand would, so that the years are seen to come back. */
export function goTo(app, plan) {
  if (narrow()) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })            // on a phone the figures that change are above
  const slider = $('slider'), top = +slider.dataset.top, from = +slider.value, to = placeOf(plan.price, top) * 1000, t0 = performance.now(), whole = calm.matches ? 1 : 900
  const step = now => {
    const t = Math.min(1, Math.max(0, (now - t0) / whole))
    if (!slider.isConnected) return
    slider.value = from + (to - from) * (1 - (1 - t) ** 3)
    app.spend(t < 1 ? budgetAt(slider.value / 1000, top) : plan.price)
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export function drawProtect(app) {
  const { plans } = app.result, panel = $('p4')
  if (!plans) {
    panel.replaceChildren(el('h2', { class: 'pending' }, 'Trying plans on the same ten thousand years'), el('div', { class: 'stack', style: { height: '4px' } }, el('i', { id: 'plansBar', style: { flex: '0 0 ' + (app.plansDone ?? 0) * 100 + '%', background: 'var(--back)' } })), el('p', { class: 'small', style: { marginTop: '10px' } }, 'Every plan meets exactly the same bad luck, so the only difference is the plan.'))
    return
  }
  if (plans.plans.length < 2) {
    panel.replaceChildren(el('h2', {}, 'Nothing here is worth its price'), el('p', { class: 'lead' }, plans.text || 'No protection of the list gets more years through.'), refused(plans))
    return
  }
  if (!$('slider')) {
    const top = topOf(plans.plans)
    panel.replaceChildren(
      el('div', { class: 'budget' }, el('label', { for: 'slider' }, 'Yearly budget for protection'), el('output', { id: 'budget', for: 'slider' })),
      el('div', { class: 'curve' }, svg('svg', { id: 'curve', 'aria-hidden': 'true' }), el('input', { type: 'range', id: 'slider', min: 0, max: 1000, step: 1, 'data-top': top, oninput: e => app.spend(atStop(app, +e.target.value / 1000, top)) })),
      el('div', { id: 'bought' }))
    $('slider').value = placeOf(app.budget, top) * 1000
  }
  refreshProtect(app)
}

export function refreshProtect(app) {
  const { plans } = app.result
  if (!plans || !$('slider')) return
  const all = offered(plans), plan = app.plan ?? all[0]
  $('budget').textContent = large(app.budget)
  $('slider').setAttribute('aria-valuetext', `Budget ${money(app.budget)}. Plan of ${priceOf(plan)}: gets through ${plan.of_100} of 100 years, ${plan.pairs_left.length} pairs of blows break it`)
  curve(app, all, plan)
  if ($('bought').plan === plan) return                      // the hand moves, the plan is the same
  const before = all[0].pairs_left.length, now = plan.pairs_left.length, single = all[0].singles_left.length, left = plan.singles_left.length
  const bought = plan.items.map(item => {
    const info = plans.protections.find(p => p.id === item.protection)
    return el('li', {}, el('b', {}, item.name), el('span', { class: 'p' }, money(item.price)),
      el('span', { class: 'm' }, upper(tidy(item.what)).replace(/\.?$/, '.')), el('span', { class: 'm' }, el('em', {}, 'On Monday: '), info?.monday), info?.talk_to ? el('span', { class: 'm' }, 'Talk to: ', info.talk_to[0].toLowerCase() + info.talk_to.slice(1).replace(/\.?$/, '.')) : null,
      info?.proxy ? el('span', { class: 'm' }, tidy(info.proxy)) : null)
  })
  const next = all[all.indexOf(plan) + 1], first = firstStep(plans)
  const gain = (value, words, good) => el('p', { class: good ? 'good' : '' }, el('b', {}, value), words)
  const fill = $('bought')
  fill.plan = plan
  fill.replaceChildren(...[
    el('div', { class: 'gain' },
      gain(count(plan.back - plan.lost), 'years come back, of 10,000', plan.back > plan.lost),
      single + before === 0 ? null : single ? gain(plan.items.length ? `${single} → ${left}` : String(single), 'blows that break it alone', left < single) : gain(plan.items.length ? `${before} → ${now}` : String(before), 'pairs of blows that break it', now < before)),
    plan.items.length && (plan.sets_apart > 1 || plan.owes_after > 1) ? el('div', { class: 'gain owed' },
      gain(plan.sets_apart > 1 ? about(plan.sets_apart) : 'Nothing', plan.sets_apart > 1 ? 'to borrow and keep apart, besides the price' : 'to keep apart', false),
      gain(plan.owes_after > 1 ? about(plan.owes_after) : 'Nothing', 'still owed at the end, on average, in the years that come back', false)) : null,
    plan.items.length
      ? el('h3', {}, 'What it buys', el('em', {}, `ready in about ${days(plan.ready_in)}`))
      : el('h3', {}, 'No protection yet'),
    !plan.items.length && first ? el('div', { class: 'first' },
      el('p', {}, el('b', {}, single ? `${plans.first_step.singles_before} → ${plans.first_step.singles_after}` : `${before} → ${plans.first_step.pairs_after}`), single ? ' blows enough on their own' : ' pairs of blows that break it', `, for ${priceOf(first)} a year`.replace(' a year', first.sets_apart > 1 ? '' : ' in the first year')),
      el('p', { class: 'small' }, tidy(plans.first_step.text)),
      el('button', { class: 'go', id: 'first', onclick: () => goTo(app, first) }, 'Take the first step')) : null,
    plan.items.length ? el('ul', { class: 'buys' }, bought) : el('p', { class: 'lead' }, `Drag the budget. The same ten thousand years are lived again, with the same bad luck.${first ? '' : ` The first step costs ${money(next?.price ?? 0)}.`}`),
    plan.items.length ? null : el('p', { class: 'small', style: { marginTop: '8px' } }, tidy(plans.text)),
    plan.items.length ? el('div', { class: 'act' }, el('button', { class: 'plain', onclick: () => app.letters() }, 'Get the letters')) : null,
    refused(plans)].filter(Boolean))
}

/** What was tried and left out, with its reason. */
function refused(plans) {
  const out = plans.protections.filter(p => p.verdict !== 'in-a-plan')
  if (!out.length) return null
  return el('details', { class: 'all' }, el('summary', {}, `Not worth their price here: ${count(out.length)}`), el('ul', { class: 'buys left' }, out.map(p => el('li', {}, el('b', {}, p.name), el('span', { class: 'p' }, p.levels[0] ? money(p.levels[0].price) : ''), el('span', { class: 'm' }, tidy(p.reason))))))
}

/** Round figures of the scale that have room for their own words. */
function figures(max, x, w) {
  const out = [[0, 'start']]
  let last = x(0) + 30
  for (let ten = 10; ten <= max; ten *= 10) for (const k of [1, 2, 5]) {
    const v = k * ten, at = x(v)
    if (v <= max && at - last > 34 && at < w - 24) { out.push([v, 'middle']); last = at + 22 }
  }
  return out
}

function curve(app, all, plan) {
  const s = $('curve'), w = s.clientWidth, h = s.clientHeight
  if (!w) return
  const pad = 9, base = 34, roof = 26, max = +$('slider').dataset.top, low = Math.floor((all[0].of_100 - 1) / 10) * 10, high = Math.max(...all.map(p => p.of_100))
  const x = v => pad + placeOf(v, max) * (w - 2 * pad), y = v => h - base - 10 - (v - low) / Math.max(1, high - low) * (h - base - 10 - roof)
  let whole = `M${x(0)} ${y(all[0].of_100)}`, got = whole
  for (const p of all.slice(1)) { whole += `H${x(p.price)}V${y(p.of_100)}`; if (p.price <= app.budget) got += `H${x(p.price)}V${y(p.of_100)}` }
  whole += `H${x(max)}`; got += `H${x(app.budget)}`
  const nodes = [
    svg('path', { d: `${got}V${h - base}H${x(0)}Z`, fill: 'var(--back)', opacity: .2 }), svg('path', { d: whole, fill: 'none', stroke: 'var(--ink2)', 'stroke-width': 1.5 }), svg('path', { d: got, fill: 'none', stroke: 'var(--back)', 'stroke-width': 2.5 }),
    ...all.slice(1).map(p => svg('path', { d: `M${x(p.price)} ${h - base + 3}v9`, stroke: 'var(--ink)', 'stroke-width': 1.4 })),
    ...figures(max, x, w).map(([v, anchor]) => svg('text', { x: x(v), y: h - 1, 'text-anchor': anchor }, short(v)))
  ]
  const { no_pair, plans } = app.result.plans, first = firstStep(app.result.plans)
  if (first && first !== plans[no_pair]) {
    const at = x(first.price)
    nodes.push(svg('path', { d: `M${at} ${h - base}V8`, stroke: 'var(--ink)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }), svg('path', { d: `M${at} 4h9v10h-9z`, fill: 'var(--ink)' }), svg('text', { class: 'flag', x: at + 15, y: 13 }, 'first step'))
  }
  if (no_pair > 0) {
    const at = x(plans[no_pair].price), right = at < w * .52
    nodes.push(svg('path', { d: `M${at} ${h - base}V8`, stroke: 'var(--ink)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }), svg('path', { d: `M${at} 4h${right ? 9 : -9}v10h${right ? -9 : 9}z`, fill: 'var(--ink)' }),
      svg('text', { class: 'flag', x: at + (right ? 15 : -15), y: 13, 'text-anchor': right ? 'start' : 'end' }, plans.slice(1, no_pair).some(p => p.on_frontier && !p.pairs_left.length && !p.singles_left.length) ? 'safe from two, no new credit' : 'no two blows break it'))
  }
  nodes.push(svg('circle', { cx: x(app.budget), cy: y(plan.of_100), r: 5, fill: 'var(--back)' }))
  s.replaceChildren(...nodes)
}
