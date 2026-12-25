// Step 4: what would help, and for how much. One slider: the money of the first year. The chart gives back the years, the list says what to ask on Monday.
import { progress } from './blows.js'
import { termDays } from './says.js'
import { $, about, calm, count, credit, days, el, large, list, lower, money, narrow, short, tidy, upper, word, lasts } from './format.js'

const NS = 'http://www.w3.org/2000/svg'
const svg = (tag, props, text) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); if (text !== undefined) n.textContent = text; return n }

/** The step of a budget: the last one it reaches. The core says which plans are steps: more money, more years, always. */
export function planFor({ plans, slider }, budget) {
  let k = 0
  for (const i of slider) if (plans[i].money <= budget + 1e-6) k = i
  return k
}
const steps = ({ plans, slider }) => slider.map(i => plans[i])
const firstStep = ({ plans, first_step }) => (first_step ? plans[first_step.plan] : null)
/** The plan with which no two blows are enough. A mark, not a step: it may give fewer years than the slider for the same money. */
const markOf = ({ plans, no_pair }) => (no_pair > 0 ? plans[no_pair] : null)

/** Small budgets get more room: that is where the decision is. The scale shows its own figures. */
const POWER = 2.4
const placeOf = (budget, top) => (budget / top) ** (1 / POWER)
const budgetAt = (place, top) => { const b = top * place ** POWER, ten = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(10, b))) - 1); return Math.round(b / ten) * ten }
/** The scale ends at the dearest plan there is: beyond it, more money buys nothing. */
const topOf = plans => Math.max(100, ...plans.map(p => p.money))
/** The hand stops by itself at the first step. */
function atStop(app, place, top) {
  const first = firstStep(app.result.plans)
  if (place > .994) return top                             // rounded down, the last plan could not be reached
  return first && Math.abs(placeOf(first.money, top) - place) < .014 ? first.money : budgetAt(place, top)
}
/** Goes to a plan: the thumb moves as a hand would move it, and the year is lived again across the chart. `alone` = nobody pressed anything. */
export function goTo(app, plan, alone = false) {
  if (narrow() && !alone) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })            // on a phone the figures that change are above
  const slider = $('slider'), top = +slider.dataset.top, from = +slider.value, to = placeOf(plan.money, top) * 1000, t0 = performance.now(), whole = calm.matches ? 1 : 700
  app.live(plan)
  const step = now => {
    const t = Math.min(1, Math.max(0, (now - t0) / whole))
    if (!slider.isConnected || app.plan !== plan) return
    slider.value = from + (to - from) * (1 - (1 - t) ** 3)
    if (t < 1) requestAnimationFrame(step)
  }
  step(t0)
}

/** The first time that the word is said it is explained. */
export const bridgeWords = text => tidy(text).replace(/\b([Bb])ridge of\b/, '$1ridge (a short loan) of')
/** What goes before the plans of every year: the gap of the month, which no protection closes, or the bridge of a hole that passes. */
function before(app) {
  const { average, blows, plans } = app.result, first = plans?.first_step ?? app.result.first, main = blows?.sets[blows.main], known = plans || app.result.first !== undefined
  const repair = plans?.repair ?? average?.repair
  if (repair) return el('div', { class: 'gapFirst' }, el('p', {}, tidy(repair.text), ' No protection closes that. What does is in step 3.'), el('button', { class: 'quiet', id: 'seeRepair', onclick: () => app.go(3) }, repair.remedies.length === 1 ? 'See the remedy' : `See the ${word(repair.remedies.length)} remedies`))
  // the letters need the plans of the core: until then there is no button
  const letter = plans ? el('button', { class: 'plain', id: 'bridgeLetter', onclick: () => app.letters('bridge') }, 'Get the letter') : null
  if (average?.hole && average.bridge) return el('div', { class: 'bridgeFirst' }, el('h2', {}, `First, the hole of a normal year: ${about(average.hole.deepest)} for ${lasts(average.hole)}`), el('p', {}, bridgeWords(average.bridge.text)), plans?.with_bridge ? el('p', { id: 'withBridge' }, el('strong', {}, tidy(plans.with_bridge.text))) : null, letter)
  // the core says which one goes first: a yearly plan that is dear for this company comes after a hole that closes by itself
  if (!known || !main?.bridge || first?.first === 'plan') return null
  return el('div', { class: 'bridgeFirst' }, el('h2', {}, `First, the size of the hole: ${about(main.hole.deepest)} for ${lasts(main.hole)}`), el('p', {}, bridgeWords(first?.bridge_text ?? main.bridge.text).replace(/^Where to start: (\w)/, (_, l) => l.toUpperCase())), el('div', { class: 'act' }, letter, el('button', { class: letter ? 'quiet' : 'plain', id: 'seeBridge', onclick: () => { app.openSet(main); app.go(3); app.fill() } }, 'See it on the chart')))
}

export function drawProtect(app) {
  const { plans } = app.result, panel = $('p4'), top_ = before(app)
  if (!plans) {
    panel.replaceChildren(...[top_, el('h2', { class: 'pending' }, 'Trying plans on the same ten thousand years'), el('div', { class: 'stack', style: { height: '4px' } }, el('i', { id: 'plansBar', style: { flex: '0 0 ' + (app.plansDone ?? 0) * 100 + '%', background: 'var(--back)' } })), el('p', { class: 'small', style: { marginTop: '10px' } }, 'Every plan meets exactly the same bad luck, so the only difference is the plan.'), app.result.first ? el('div', { class: 'first' }, el('p', { class: 'small' }, tidy(app.result.first.plan_text))) : null].filter(Boolean))
    return
  }
  if (plans.slider.length < 2) {
    panel.replaceChildren(...[top_, el('h2', {}, 'Nothing on this list gets more years through'), el('p', { class: 'lead' }, tidy(plans.text)), ...lists(app, plans, plans.plans[0])].filter(Boolean))
    return
  }
  if (!$('slider')) {
    const top = topOf(plans.plans)
    panel.replaceChildren(...[top_, el('div', { id: 'decision' }),
      el('div', { class: 'budget' }, el('label', { for: 'slider' }, 'Money to spend in the first year'), el('output', { id: 'budget', for: 'slider' })),
      top_?.className === 'bridgeFirst' ? el('p', { class: 'small' }, 'The years below do not count the bridge.') : null,
      el('div', { class: 'curve' }, svg('svg', { id: 'curve', 'aria-hidden': 'true' }), el('input', { type: 'range', id: 'slider', min: 0, max: 1000, step: 1, 'data-top': top, oninput: e => app.spend(atStop(app, +e.target.value / 1000, top)) })),
      el('div', { id: 'bought' })].filter(Boolean))
    $('slider').value = placeOf(app.budget, top) * 1000
  }
  refreshProtect(app)
}

/** Where to start, its price and its debt; what it does to the years, with all its counts together, is one click away: the button that shows it has to be seen. */
function startWith(text) {
  const at = text.search(/(?<=\. )[\d,]+ saved, /)
  return at < 0 ? [el('p', {}, text)] : [el('p', {}, text.slice(0, at).trim()), el('details', { class: 'all', id: 'firstYears' }, el('summary', {}, 'What it does to the years'), el('div', { class: 'in' }, el('p', {}, text.slice(at))))]
}
/** What has to be decided, large: the credit that is asked for, or what is bought; and under it what it costs, what it leaves owing and, when there is one, the way without a debt. */
function decision(app, plan, all) {
  if (!plan.items.length) return before(app) ? [] : [el('h2', {}, 'What would help')]
  const c = plan.credit, others = plan.items.filter(i => i.protection !== 'credit_line').map(i => lower(tidy(i.name))), years = app.result.years
  const free = !c ? null : all.filter(p => p.items.length && !p.credit).sort((a, b) => b.got_through - a.got_through)[0]
  return [
    // a measure without a debt goes before the debt, with what it reaches
    free ? el('p', { class: 'free' }, el('strong', {}, `Without a debt: ${lower(list(free.items.map(i => tidy(i.name) + (termDays(i) ? `, ${termDays(i)} days more` : ''))))}.`), ` ${count(free.got_through - app.result.years.got_through)} more years of 10,000 get through, for ${money(free.price)} in the first year. `, el('button', { class: 'quiet', id: 'noDebt', onclick: () => goTo(app, free) }, 'See it')) : null,
    c ? el('h2', { class: 'large_' }, el('b', {}, about(c.more)), ` more credit${others.length ? `, and ${list(others)}` : ''}`) : el('h2', { class: 'large_' }, upper(list(plan.items.map(i => lower(tidy(i.name)))))),
    el('p', { class: 'cost' }, `${money(plan.price)} the first year${plan.price_next && plan.price_next !== plan.price ? `, then ${money(plan.price_next)} a year` : c ? ' and every year, to have it' : ''}.`,
      c?.owed > 0 ? [` If it is used, about ${about(c.interest_year)} a year of interest. `, el('span', { class: 'debt' }, `${count(c.owed_years)} of the ${count(plan.back)} years that it saves end owing ${about(c.owed)} on average.`)] : c ? ' Interest only on what is used.' : ''),
    plan.kept_apart ? el('p', { class: 'cost' }, `And ${about(plan.kept_apart.month)} a month kept apart by the owners until there are ${about(plan.kept_apart.target)}.`) : null
  ].filter(Boolean)
}

const costs = plan => (plan.kept_apart ? `${money(plan.price)} and ${about(plan.kept_apart.first_year)} kept apart` : money(plan.price))

export function refreshProtect(app) {
  const { plans } = app.result
  if (!plans || !$('slider')) return
  const all = steps(plans), now = plans.plans[0], plan = app.plan ?? now, mark = plans.final === false ? null : markOf(plans), first = plans.final === false ? null : firstStep(plans)
  $('budget').textContent = large(app.marked ? plan.money : app.budget)
  $('slider').setAttribute('aria-valuetext', `${money(app.budget)}. Plan of ${costs(plan)}: gets through ${plan.of_100} of 100 simulated years`)
  curve(app, all, plan, mark, first)
  if ($('bought').plan === plan) return                      // the hand moves, the plan is the same
  $('decision').replaceChildren(...decision(app, plan, all))
  const some = plan.items.length > 0, fill = $('bought'), kept = plan.kept_apart, own = app.marked && plan !== mark, from = plan.price_countries ?? [...new Set(plan.items.flatMap(i => (i.price_from ?? '').split(/ and (?:the )?/)).filter(Boolean).map(t => t.replace(/^the /, '')))]
  const figure = (value, words, cls = '') => el('p', { class: cls }, el('b', {}, value), words)
  fill.plan = plan
  $('p4').querySelector('.bridgeFirst')?.classList.toggle('brief', some)
  const open = [...fill.querySelectorAll('details[open]')].map(d => d.id)
  fill.replaceChildren(...[...(some ? [
    app.marked ? el('p', { class: 'marked' }, el('strong', {}, own ? 'Your own choice. ' : 'Without a new loan. '), better(plans, plan, own)) : app.budget > plan.price * 1.02 + 1 && !kept ? el('p', { class: 'small' }, `The plan uses ${money(plan.price)} of it: with this money nothing on the list gets more years through.`) : null,
    el('ul', { class: 'facts' }, el('li', { class: 'good' }, 'Of 10,000 years: ', tidy(plan.years_text ?? `${count(plan.back)} saved, ${count(plan.lost)} lost.`)), plan.paid_text ? el('li', {}, tidy(plan.paid_text)) : null, plan.late > 0 ? el('li', {}, tidy(plan.late_text)) : null, plans.final === false ? el('li', { class: 'pairs' }, 'Pairs of blows: trying them all, on 37 start days', progress('plans', app.looking.plans)) : plan.pairs_text ? el('li', { class: 'pairs' }, el('details', { class: 'all', id: 'whichPairs' }, el('summary', {}, `Pairs of blows that leave it without cash: ${count(plan.pairs_left.length)}, where there were ${count(now.pairs_left.length)}`), el('div', { class: 'in' }, el('p', {}, tidy(plan.pairs_text))))) : null, from.length ? el('li', {}, `Prices of ${list(from.map(t => (/^(United|Netherlands)/.test(t) ? `the ${t}` : t)))}: ask yours.`) : null, plan.when_text ? el('li', {}, tidy(plan.when_text)) : null, plans.final !== false && plan.credit && !plan.closes && plan.closes_why ? el('li', { id: 'noLetter' }, tidy(plan.closes_why)) : null),
    el('button', { class: 'quiet', id: 'sameYear', onclick: () => app.lookWith(true) }, 'See the year of step 3 with this plan'),
    el('h3', {}, 'What to ask about', el('em', {}, plan.ready_in ? `about ${days(plan.ready_in)} to have it` : '')), el('p', { class: 'small untried' }, 'This advice has not been tried on real companies: talk about it with your accountant first.'),
    el('ul', { class: 'buys' }, plan.items.map(item => bought(app, plans, item)))]
    : [el('div', { class: 'gain' }, figure(count(now.through.length - now.got_through), 'years run out of cash, of 10,000'), now.needed === 0 || plans.final === false ? null : now.singles_left.length ? figure(count(now.singles_left.length), now.singles_left.length === 1 ? 'blow enough on its own' : 'blows enough on their own') : figure(count(now.pairs_left.length), 'or more pairs of blows leave it without cash')),
      plans.final === false ? el('div', {}, el('p', { class: 'small pending', style: { marginTop: '10px' } }, 'Looking for where to start: every pair, on 37 start days'), progress('plans', app.looking.plans)) : first ? el('div', { class: 'first' }, ...startWith(tidy(plans.first_step.plan_text)), el('button', { class: 'go', id: 'first', onclick: () => goTo(app, first) }, plans.first_step.first === 'bridge' ? 'See the yearly plan' : 'See the first step')) : null,
      el('p', { class: 'small' }, 'Move the money, or tick what you want in the lists. The same 10,000 years are lived again, with the same bad luck.'),
      plans.for_main && !(first && first.price === plans.for_main.price) ? el('p', { class: 'small', style: { marginTop: '8px' } }, tidy(plans.for_main.text)) : null, !first && plans.final !== false ? el('p', { class: 'small', style: { marginTop: '8px' } }, tidy(plans.text)) : null]),
    // what the owner is afraid of, when the plan does nothing for it
    ...fears(app, plans, plan),
    mark && plan !== mark ? el('div', { class: 'markBox' }, el('p', {}, el('strong', {}, 'Without a new loan: '), `${costs(mark)} in the first year. No pair of these blows was found that leaves it without cash then. It gets through ${mark.of_100} of 100 years.`), el('button', { class: 'plain', id: 'mark', onclick: () => app.usePlan(mark) }, 'See that plan')) : null,
    app.marked ? el('button', { class: 'quiet', id: 'backToSlider', onclick: () => app.spend(app.budget) }, 'Back to the slider') : null,
    lists(app, plans, plan)].flat().filter(Boolean))
  for (const id of open) if (id && $(id)) $(id).open = true
}

/** What the slider gives for the same money: whoever leaves it has to see it. */
function better(plans, plan, own) {
  const same = plans.plans[planFor(plans, plan.money)], more = same.got_through - plan.got_through
  return `${own ? '' : 'It answers another question: that no pair of these blows is found to leave it short. '}${more > 0 ? `For the same money the slider gets ${count(more)} more years through.` : own && more < 0 ? `It gets ${count(-more)} more years through than the slider with the same money.` : ''}`
}
/** The largest customer, the premises, what is enough alone: if the plan has nothing for it, one line says what there is and why it was not chosen. */
const fears = (app, plans, plan) => {
  const all = (plans.fears ?? []).filter(f => !f.answers.some(a => plan.items.some(i => i.protection === a.protection))).slice(0, 4)
  return all.length ? [el('h3', {}, 'And for what you fear most?'), ...all.map(f => el('details', { class: 'all fear', id: `fear_${f.blow}` }, el('summary', {}, upper(tidy(f.name))), el('div', { class: 'in' }, el('p', {}, upper(tidy(f.text).replace(new RegExp(`^${f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: `), ''))), app.onMonday ? el('p', {}, el('strong', {}, 'On Monday, free: '), lower(app.onMonday(app.result.library[f.blow].type))) : null)))] : []
}

function bought(app, plans, item) {
  const info = plans.protections.find(x => x.id === item.protection), line = (label, text) => (text ? el('span', { class: 'm' }, el('em', {}, label), ' ', tidy(text)) : null)
  return el('li', {}, tick(app, item.protection, item.level, true, item.name), el('span', { class: 'p' }, money(item.price)), el('span', { class: 'm' }, upper(tidy(item.what)).replace(/\.?$/, '.')),
    line('On Monday:', item.monday), item.talk_to ? el('span', { class: 'm' }, `Ask ${lower(item.talk_to).replace(/\.?$/, '.')}`) : null, line('But:', item.limit),
    el('details', { class: 'all from', id: `from_${item.protection}` }, el('summary', {}, item.price_from ? `A price of ${item.price_from}: ask yours` : 'Where the price comes from'), el('div', { class: 'in' }, [info?.waits, info?.proxy].filter(Boolean).map(t => el('p', {}, tidy(t))), ...(info?.sources ?? []).slice(0, 3).map(s => el('p', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.publisher}, ${s.year}`), ` (${s.geography}). ${tidy(s.says)}`)), info?.assumptions.length ? el('p', {}, 'Assumptions: ', tidy(info.assumptions.join(' '))) : null, info?.limits.length > 1 ? el('p', {}, 'Also: ', tidy(info.limits.slice(1).join(' '))) : null)))
}
/** A box that works: it puts this protection in the plan, or takes it out, and the years are lived again. Its name is part of it: whoever presses the words presses the box. */
function tick(app, protection, level, on, name) {
  return el('label', { class: 'tick' }, el('input', { type: 'checkbox', checked: on, 'data-pick': protection, onchange: e => {
    const now = (app.plan?.items ?? []).map(x => ({ protection: x.protection, level: x.level })).filter(x => x.protection !== protection)
    app.pick(e.target.checked ? [...now, { protection, level }] : now)
  } }), el('b', {}, tidy(name)))
}

/** What is not in the plan, in lists that say why, each with its box. */
const WHY = ['in-a-plan', 'helps', 'beyond-a-year', 'changes-little', 'changes-nothing', 'harms', 'cannot-be-used']
function lists(app, plans, plan) {
  const groups = WHY.map(verdict => [verdict, plans.titles[verdict], plans.protections.filter(x => x.verdict === verdict && !plan.items.some(i => i.protection === x.id))]).filter(([, , all]) => all.length)
  if (!groups.length) return []
  return [el('h3', {}, 'The rest of the list', el('em', {}, 'tick one to try it')), ...groups.map(([verdict, name, all]) => el('details', { class: 'all', id: `list_${verdict}` }, el('summary', {}, `${tidy(name)}: ${word(all.length)}`), el('ul', { class: 'buys left' }, all.map(x => {
    // the level that was tried alone, or the one of the first plan that has it. The core counts them from one
    const level = x.judged?.level ?? plans.plans.flatMap(p => p.items).find(i => i.protection === x.id)?.level ?? 1, l = x.levels[level - 1], can = l && verdict !== 'cannot-be-used'
    return el('li', {}, can ? tick(app, x.id, level, false, x.name) : el('span', { class: 'tick' }, el('i', {}), el('b', {}, tidy(x.name))), el('span', { class: 'p' }, !can ? '' : l.price > 0 ? money(l.price) : /reserve/.test(x.id) ? 'your savings' : 'no price'), el('span', { class: 'm' }, tidy(x.reason)))
  })))), el('p', { class: 'small keep' }, tidy(plans.keep_cover ?? 'Do not cancel cover that the law, a contract or your bank requires.'))]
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

function curve(app, all, plan, mark, first) {
  const s = $('curve'), w = s.clientWidth, h = s.clientHeight
  if (!w) return
  const pad = 9, base = 34, roof = 44, max = +$('slider').dataset.top, budget = app.budget, low = Math.max(0, Math.floor(Math.min(...all.map(p => p.of_100), mark?.of_100 ?? 100)) - 1), high = Math.max(...all.map(p => p.of_100))
  const x = v => pad + placeOf(v, max) * (w - 2 * pad), y = v => h - base - 8 - (v - low) / Math.max(1, high - low) * (h - base - 8 - roof)
  let whole = `M${x(0)} ${y(all[0].of_100)}`, got = whole
  for (const p of all.slice(1)) { whole += `H${x(p.money)}V${y(p.of_100)}`; if (p.money <= budget) got += `H${x(p.money)}V${y(p.of_100)}` }
  whole += `H${x(max)}`; got += `H${x(budget)}`
  const nodes = [
    svg('text', { class: 'what', x: pad, y: 10 }, 'Years it gets through, of 100, for that much money'),
    svg('path', { d: `${got}V${h - base}H${x(0)}Z`, fill: 'var(--back)', opacity: .2 }), svg('path', { d: whole, fill: 'none', stroke: 'var(--ink2)', 'stroke-width': 1.5 }), svg('path', { d: got, fill: 'none', stroke: 'var(--back)', 'stroke-width': 2.5 }),
    ...all.slice(1).map(p => svg('path', { d: `M${x(p.money)} ${h - base + 3}v9`, stroke: 'var(--ink)', 'stroke-width': 1.4 })),
    svg('text', { class: 'end', x: x(max) - 9, y: y(high) + ([first, mark].some(p => p && x(p.money) > w - 70) ? 16 : -3), 'text-anchor': 'end' }, String(high)), high !== all[0].of_100 ? svg('text', { class: 'end', x: x(0) + 2, y: y(all[0].of_100) - 5 }, String(all[0].of_100)) : null,
    ...figures(max, x, w).map(([v, anchor]) => svg('text', { x: x(v), y: h - 1, 'text-anchor': anchor }, short(v)))
  ].filter(Boolean)
  // two flags at most, and one word when they stand too close for two
  const flags = [first && [first, app.result.plans.first_step.first === 'bridge' ? 'yearly plan' : 'first step'], mark && mark !== first && [mark, 'any two blows']].filter(Boolean).map(([p, text]) => ({ at: x(p.money), text }))
  const close = flags.length === 2 && Math.abs(flags[0].at - flags[1].at) < 96
  flags.forEach((f, i) => {
    const right = close ? i === (flags[0].at < flags[1].at ? 1 : 0) && f.at < w - 100 : f.at < w * .6, up = close && !right && f.at < 78 ? 0 : 1
    nodes.push(svg('path', { d: `M${f.at} ${h - base}V20`, stroke: 'var(--ink)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }), svg('path', { d: `M${f.at} 17h${right ? 9 : -9}v10h${right ? -9 : 9}z`, fill: 'var(--ink)' }))
    if (up) nodes.push(svg('text', { class: 'flag', x: f.at + (right ? 14 : -14), y: 26, 'text-anchor': right ? 'start' : 'end' }, f.text))
  })
  const at = app.marked ? plan.money : budget
  nodes.push(svg('circle', { cx: x(at), cy: y(plan.of_100), r: 5, fill: app.marked ? 'var(--ink)' : 'var(--back)' }))
  s.replaceChildren(...nodes)
}
