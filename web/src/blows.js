// Step 3: what brings it down. The triangle of pairs, the year of the chosen set day by day, and where each figure comes from.
import { $, about, count, days, el, inside, list, lower, money, plural, priceOf, rich, tidy, upper, word } from './format.js'
import { month } from './company.js'
import { COLOURS } from './scope.js'

const MOST = 12                                              // rows of the triangle, if they fit: a square is never under 24 pixels

const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`
/** Two families of colour, so that the number inside can always be read. */
function heat(lasts) {
  const fast = lasts <= 45, t = fast ? lasts / 45 * .12 : .62 + .38 * Math.min(1, (lasts - 45) / 200)
  return { '--c': mix(COLOURS.danger, [128, 52, 42], t), '--t': fast ? '#0a2428' : '#f4ecda' }
}

/** With the plan on the slider, does this set still break it? */
export function heldBy(app, set) {
  const plan = app.plan
  if (!plan?.items.length) return false
  if (set.blows.length === 1) return !plan.singles_left.includes(set.blows[0])
  if (set.blows.length === 2) {
    const [a, b] = set.blows
    return !plan.singles_left.includes(a) && !plan.singles_left.includes(b) && !plan.pairs_left.some(p => p.includes(a) && p.includes(b))
  }
  return plan.needed > set.blows.length
}

export function drawBlows(app) {
  const { blows, library } = app.result, panel = $('p3')
  if (!blows) { panel.replaceChildren(el('h2', { class: 'pending' }, 'Trying every blow, alone and in pairs')); return }
  const singles = blows.sets.filter(s => s.blows.length === 1), pairs = blows.sets.filter(s => s.blows.length === 2), triples = blows.sets.filter(s => s.blows.length === 3)
  const plan = app.plan?.items.length ? app.plan : null
  const out = [el('h2', {}, plan ? withPlan(plan, singles, pairs) : title(app.needed(), ...[singles, pairs, triples].map(all => all.filter(app.counted)))), el('p', { class: 'lead' }, lead(app.needed(), pairs))]
  if (singles.length) out.push(el('h3', {}, 'Enough on its own', el('em', {}, 'days it lasts')), setList(app, singles.slice(0, 5)), singles.length > 5 ? el('p', { class: 'aside', style: { marginTop: '6px' } }, `And ${plural(singles.length - 5, 'more', 'more')}.`) : null)
  if (pairs.length) out.push(singles.length ? el('h3', {}, 'Got through one by one, but not together') : null, triangle(app, pairs))
  if (triples.length && !pairs.length) out.push(el('h3', {}, 'Three at once', el('em', {}, 'days it lasts')), setList(app, triples.slice(0, 6)))
  const set = blows.sets[app.set]
  if (blows.needed === 0) out.push(month(app))
  if (blows.needed >= 3) out.push(...oneByOne(app))
  if (set) out.push(story(app.heldSet && heldBy(app, set) ? { ...app.heldSet, once_in: set.once_in } : set), el('h3', {}, 'Where these figures come from'), ...set.blows.map(b => source(app, b)), leftOut(app))
  out.push(el('div', { id: 'adversary' }))
  panel.replaceChildren(...out.filter(Boolean))
  app.drawAdversary?.()
}

function title(needed, singles, pairs, triples) {
  if (needed === 0) return 'It runs out of cash with no blow at all'
  if (needed === 1) return singles.length === 1 ? 'One blow is enough to bring it down' : `${upper(word(singles.length))} blows are enough on their own`
  if (needed === 2) return `It gets through every blow alone. ${upper(word(pairs.length))} ${pairs.length === 1 ? 'pair brings' : 'pairs bring'} it down`
  if (needed === 3) return `It gets through any two blows. ${upper(word(triples.length))} ${triples.length === 1 ? 'set' : 'sets'} of three ${triples.length === 1 ? 'brings' : 'bring'} it down`
  return 'No set of up to three blows brings it down'
}
/** When no single blow and no pair is enough, what each one leaves on its worst day. */
function oneByOne(app) {
  const { library, blows } = app.result, rows = blows.alone.filter(a => a.money.length && !a.breaks && app.counted({ blows: [a.blow] })).sort((a, b) => a.lowest - b.lowest).slice(0, 10)
  return [el('h3', {}, 'What each blow leaves', el('em', {}, 'money left on the worst day')), el('div', { class: 'sets' }, rows.map(a => el('button', { class: `saved ${app.alone === a ? 'sel' : ''}`, onclick: () => app.openAlone(a) }, el('span', {}, library[a.blow].name), el('b', {}, about(a.lowest)))))]
}
/** One blow that the company gets through, or its normal year, in the shape that the chart plays. */
export function aloneAsPlayed(app, a) {
  const { library } = app.result
  return { blows: [{ day: a.start, label: library[a.blow].name }], ran_out: null, money: a.money, only: [], text: `${library[a.blow].name}: it gets through, with ${about(a.lowest)} left on its worst day.`, note: `Lowest point: ${about(a.lowest)}`, marks: [], names: [library[a.blow].name], lowest_day: a.lowest_day }
}
export function averageAsPlayed(average) {
  const dry = average.money.findIndex(v => v <= 0)
  return { blows: [], ran_out: average.ran_out, money: average.money, only: [], text: average.text, note: '', marks: dry >= 0 && dry < average.ran_out - 8 ? [{ day: dry, text: 'Not enough for the next payday' }] : [], names: [], lowest_day: 0 }
}

/** The same question once a plan is on the slider of step 4. */
function withPlan(plan, singles, pairs) {
  const price = `With the plan of ${money(plan.price)}`, left = plan.pairs_left.length
  if (singles.length && plan.singles_left.length) return `${price}, ${word(plan.singles_left.length)} of ${word(singles.length)} blows ${plan.singles_left.length === 1 ? 'is' : 'are'} still enough on ${plan.singles_left.length === 1 ? 'its' : 'their'} own`
  return left ? `${price}, ${word(left)} of ${pairs.length} pairs still ${left === 1 ? 'brings' : 'bring'} it down` : `${price}, no pair of blows brings it down`
}
function lead(needed, pairs) {
  if (needed === 0) return 'Before asking which blow it can take, its normal year has to end with cash. Change a number in step 1, or see the plans in step 4.'
  const size = 'Every blow comes at the size seen one time in ten, on its worst day.'
  return pairs.length ? size + ' The number is the days it lasts. Choose a square and watch that year.' : size
}

const pick = (app, set) => () => app.openSet(app.result.blows.sets.indexOf(set), true)

function setList(app, sets) {
  const { library } = app.result
  return el('div', { class: 'sets' }, sets.map(s => {
    const held = heldBy(app, s)
    return el('button', { class: `${held ? 'saved' : ''} ${app.result.blows.sets[app.set] === s ? 'sel' : ''}`, onclick: pick(app, s) }, el('span', {}, list(s.blows.map((b, i) => (i ? lower(library[b].name) : library[b].name))), s.proposed_by_ai ? el('span', { class: 'kind', style: { marginLeft: '8px' } }, 'proposed by the AI') : null), el('b', {}, held ? 'gets through' : count(s.lasts)))
  }))
}

function triangle(app, pairs) {
  const { library, blows } = app.result, box = el('div', { class: 'tri', role: 'group', 'aria-label': 'Pairs of blows' })
  const uses = new Map()
  for (const s of pairs) for (const b of s.blows) uses.set(b, (uses.get(b) ?? 0) + 1)
  const all = [...uses.keys()].sort((a, b) => uses.get(b) - uses.get(a) || a - b), wide = innerWidth >= 1700
  const width = $('p3').clientWidth || 388, ruler = document.createElement('canvas').getContext('2d')
  ruler.font = `700 ${wide ? 13.5 : 12}px B612, sans-serif`
  const long = all.map(b => ruler.measureText(library[b].name).width + (library[b].proposed_by_ai ? 40 : 9))
  /** Side of a square with which the first n names fit, each one at the end of its row. */
  const side = n => Math.min(wide ? 38 : 32, ...long.slice(0, n).map((w, i) => (i ? Math.floor((width - w) / i) : 99)))
  let n = Math.min(MOST, all.length)
  while (n > 3 && side(n) < 24) n--
  const cell = Math.max(24, side(n)), rows = all.slice(0, n)
  box.style.height = n * cell + 'px'
  const names = rows.map((b, i) => el('div', { class: 'name', style: { left: i * cell + 'px', top: i * cell + 'px', height: cell + 'px' } }, library[b].name, library[b].proposed_by_ai ? el('span', { class: 'kind', title: 'Proposed by the AI, judged by the engine' }, 'AI') : null))
  box.append(...names)
  const chosen = blows.sets[app.set]
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
    const s = pairs.find(p => p.blows.includes(rows[i]) && p.blows.includes(rows[j])), held = s && heldBy(app, s)
    const what = `${library[rows[j]].name} and ${lower(library[rows[i]].name)}`
    const b = el('button', {
      class: s ? (held ? 'saved' : 'lit') : 'ok', disabled: !s, title: what, 'data-i': i, 'data-j': j,
      'aria-label': `${what}: ${s ? (held ? 'broke it before, now it gets through' : `lasts ${days(s.lasts)}`) : 'it gets through both'}`,
      style: { left: j * cell + 'px', top: i * cell + 'px', width: cell + 'px', height: cell + 'px', ...(s && !held ? heat(s.lasts) : {}) },
      onclick: s ? pick(app, s) : null, onpointerenter: () => mark(i, j, true), onpointerleave: () => mark(i, j, false)
    }, s && !held ? count(s.lasts) : '')
    if (s && s === chosen) { b.classList.add('sel'); names[i].classList.add('on'); names[j].classList.add('on') }
    box.append(b)
  }
  function mark(i, j, on) {
    const keep = chosen ? chosen.blows.map(b => rows.indexOf(b)) : []
    names.forEach((node, k) => node.classList.toggle('on', on ? k === i || k === j : keep.includes(k)))
    for (const o of box.querySelectorAll('button')) o.classList.toggle('cross', on && !(+o.dataset.i === i && +o.dataset.j === j) && (+o.dataset.i === i || +o.dataset.j === j))
  }
  const quiet = library.filter((b, i) => b.in_years !== undefined && !uses.has(i) && !blows.alone[i]?.breaks).length
  return el('div', {}, box, el('div', { class: 'key' }, el('span', {}, el('i', { class: 'lit' }), 'runs out of cash, in days'), app.plan?.items.length ? el('span', {}, el('i', { class: 'saved' }), 'now gets through') : null, el('span', {}, el('i', { class: 'ok' }), 'gets through both')),
    quiet || all.length > n ? el('p', { class: 'aside', style: { marginTop: '7px' } }, [all.length > n ? `${upper(word(all.length - n))} more ${all.length - n === 1 ? 'blow takes' : 'blows take'} part in fewer pairs.` : '', quiet ? `${upper(word(quiet))} other ${quiet === 1 ? 'blow is' : 'blows are'} in no pair that breaks it.` : ''].filter(Boolean).join(' ')) : null)
}

/** The chosen year, day by day. The lines light up as the chart reaches them. */
function story(set) {
  const facts = set.story.filter(f => f.kind !== 'start' && f.kind !== 'payday').slice(0, 9)
  return el('div', {}, el('h3', {}, 'That year, day by day', el('em', {}, set.once_in ? `both in one year: ${set.once_in}`.replace('both', set.blows.length === 2 ? 'both' : set.blows.length === 1 ? 'it' : 'the three').replace('it in one year: ', '') : '')),
    el('ul', { class: 'days', id: 'story' }, facts.map(f => el('li', { class: f.kind === 'blow' ? 'blow' : f.kind === 'ran-out' ? 'end' : f.kind === 'lowest' ? 'safe' : '', 'data-day': f.day }, el('b', {}, shortOf(f.date)), el('span', {}, tidy(f.text))))))
}
const shortOf = text => text.replace(/^(\d+) (\w{3})\w*$/, '$1 $2')
export function lightStory(day) { for (const li of document.querySelectorAll('#story li')) li.classList.toggle('past', +li.dataset.day <= day) }

/** Blows that do not apply to this company, each with its reason. */
function leftOut(app) {
  const out = (app.result.left_out ?? []).filter(b => b.what === 'blow')
  return out.length ? el('details', { class: 'all' }, el('summary', {}, `Not tried on this company: ${out.length}`), el('div', { class: 'in' }, out.map(b => el('p', {}, el('strong', {}, b.name + '. '), tidy(b.reason))))) : null
}
const KIND = { measured: 'measured', survey: 'from surveys', assumption: 'assumption' }
const UNIT = { 'days late': ['days late', 1], 'price rise': ['% dearer', 100], 'cost rise': ['% more', 100], 'days of sales': ['days of sales', 1], 'points of interest': ['points of interest', 100] }

function source(app, index) {
  const b = app.result.library[index], [unit, scale] = b.type === 'demand_fall' ? ['% less sales', 100] : UNIT[b.bad_unit] ?? [null, 1]
  const edit = (field, node, k) => { const v = parseFloat(node.value.replace(',', '.')); if (Number.isFinite(v) && v >= 0) app.editBlow(b, { [field]: v / k }) }
  const box = (value, label, field, k) => { const i = el('input', { class: 'box', inputmode: 'decimal', 'aria-label': label }); i.value = String(Math.round(value * k * 100) / 100); i.addEventListener('change', () => edit(field, i, k)); return i }
  return el('details', { class: 'blow' },
    el('summary', {}, b.name, el('em', {}, b.once_in)),
    el('div', { class: 'in' },
      el('p', { class: 'case' }, `${b.sentence} In the bad case, seen one time in ten: ${tidy(b.bad_case)}.`),
      el('div', { class: 'set' }, el('span', {}, 'How often, of 100 years'), box(b.per_year, 'How often it happens, of 100 years', 'per_year', 100), el('span', { class: `kind ${b.confidence.per_year}` }, KIND[b.confidence.per_year]),
        ...(unit ? [el('span', {}, `Bad case, ${unit}`), box(b.bad_value, `Bad case, ${unit}`, 'size_bad', scale), el('span', { class: `kind ${b.confidence.size}` }, KIND[b.confidence.size])] : []),
        el('span', {}, 'Bad case, days it lasts'), box(b.days.bad, 'Bad case, days it lasts', 'days_bad', 1), el('span', { class: `kind ${b.confidence.duration}` }, KIND[b.confidence.duration])),
      ...b.sources.slice(0, 3).map(s => el('p', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.publisher}, ${s.year}`), ` (${s.geography}). ${tidy(s.says)}`)),
      b.assumptions.length ? el('p', {}, 'Assumptions: ', tidy(b.assumptions.join(' '))) : null,
      b.edited ? el('p', {}, 'Changed by you. ', el('button', { class: 'quiet', onclick: () => app.editBlow(b, null) }, 'Go back to the source')) : null))
}

// ---- the words beside the large figure, and the shape the chart plays --------------------------------------------------

export function tellSet(app, set) {
  const held = app.held
  const fell = `${set.events[0].date}: ${inside(tidy(set.text).split(/: (?:cash|it gets)/)[0]).replace(/^[A-Z](?=[a-z])/, l => l.toLowerCase())}.`
  if (held) return [el('p', {}, fell), el('p', {}, rich(`**With the plan of ${priceOf(app.plan)}, it gets through that year.**`))]
  if (set.only.length < 2) return [el('p', {}, fell), el('p', {}, rich(`**Cash runs out on ${set.ran_out_date}**, ${days(set.lasts)} later.`))]
  const low = Math.min(...set.only.map(o => o.lowest)), alone = set.only.length === 2 ? 'Either one alone, it gets through' : 'Any of them alone, it gets through'
  return [el('p', {}, fell), el('p', {}, rich(`${alone}${low > 1 ? `, with at least ${about(low)} left` : ', with nothing to spare'}. **Together, cash runs out on ${set.ran_out_date}.**`))]
}

/** Two short lines for the end of a line of the chart. */
function twoLines(name) {
  const words = name.split(' ')
  let cut = 1
  while (cut < words.length && words.slice(0, cut + 1).join(' ').length <= 14) cut++
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].filter(Boolean)
}
/** What else happens on the way down, in few words. */
const MARKS = { cuts: 'Costs are cut', 'credit-used': 'Starts to use the credit line', 'credit-full': 'Credit used up', 'credit-due': 'The bank wants it back' }
function marksOf(set) {
  const out = set.story.filter(f => MARKS[f.kind]).map(f => ({ day: f.day, text: MARKS[f.kind] })), dry = set.money.findIndex((v, day) => v <= 0 && day >= set.events[0].day)
  if (dry < 0 || dry >= (set.ran_out ?? 0) - 8) return out
  return [...out.filter(m => Math.abs(m.day - dry) > 25), { day: dry, text: 'Not enough for the next payday' }]
}
export function setAsPlayed(app, set) {
  const { library } = app.result, first = set.events[0].day, low = Math.min(...set.money.slice(first))
  return {
    blows: set.events.map(e => ({ day: e.day, label: library[e.blow].name })), ran_out: set.ran_out ?? null, money: set.money, text: tidy(set.text), note: set.ran_out === null ? `Lowest point: ${about(low)}` : '', marks: marksOf(set), names: ['Both', 'together'], lowest_day: set.money.indexOf(low),
    only: set.only.length > 1 ? set.only.map(o => ({ money: o.money, names: ['Only:', ...twoLines(library[o.blow].name)] })) : []
  }
}
