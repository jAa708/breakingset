// Step 3: what leaves it without cash. The triangle of pairs, the year of the chosen set day by day, and where each figure comes from.
import { $, about, count, days, el, list, lower, money, narrow, plural, rich, tidy, upper, word, lasts } from './format.js'
import { month } from './company.js'
import { PARTS } from './limits.js'
import { isPercent, otherCurrency, readNumber } from './numbers.js'

const MOST = 12                                              // rows of the triangle, if they fit: a square is never under 24 pixels

/** What each blow of a set is, whatever the library it came from. */
export const keysOf = (library, set) => set.blows.map(b => library[b].key).sort().join('+')

// ---- the plan of step 4, looked at from here ----------------------------------------------------------------------------

const inPlan = app => (app.plan?.items.length ? app.plan : null)
const holds = (pairs, [a, b]) => pairs.some(p => p.includes(a) && p.includes(b))
/** With the plan on the slider, does this set still leave it without cash? The core says which singles and pairs are left. */
export function heldBy(app, set) {
  const plan = inPlan(app)
  if (!plan || !app.result.blows.sets.includes(set)) return false
  if (set.blows.some(b => plan.singles_left.includes(b))) return false
  if (set.blows.length === 1) return true
  if (set.blows.length === 2) return !holds(plan.pairs_left, set.blows)
  return plan.needed > set.blows.length
}
/** Pairs that only the plan opens: it has a price, so a year that passed by little may not pass any more. */
const opened = app => inPlan(app)?.pairs_new ?? []
const openedAlone = app => { const plan = inPlan(app); return plan ? plan.singles_left.filter(b => !app.result.blows.sets.some(s => s.blows.length === 1 && s.blows[0] === b)) : [] }

export function drawBlows(app) {
  const { blows, average } = app.result, panel = $('p3')
  if (!blows) { panel.replaceChildren(el('h2', { class: 'pending' }, 'Trying every blow, alone and in pairs')); return }
  const of = n => blows.sets.filter(s => s.blows.length === n), singles = of(1), pairs = of(2), triples = of(3), plan = inPlan(app), { set, library } = app.shown()
  const out = [el('h2', {}, plan ? withPlan(app, plan, singles, pairs) : title(blows.needed, singles, pairs, triples)), el('p', { class: 'lead' }, lead(blows.needed, pairs))]
  if (blows.needed === 0) out.push(...repair(average), month(app))
  if (singles.length) out.push(el('h3', {}, 'Enough on its own', el('em', {}, 'days until the cash ends')), setList(app, singles.slice(0, 5)), singles.length > 5 ? el('details', { class: 'all' }, el('summary', {}, plural(singles.length - 5, 'more', 'more')), setList(app, singles.slice(5))) : null)
  if (openedAlone(app).length) out.push(el('p', { class: 'small' }, `With the price of this plan, ${list(openedAlone(app).map(b => lower(app.result.library[b].name)))} would now be enough on its own.`))
  if (pairs.length) out.push(singles.length ? el('h3', {}, 'Got through one by one, but not together') : null, triangle(app, pairs))
  if (triples.length && !pairs.length) out.push(el('h3', {}, 'Three at once', el('em', {}, 'days until the cash ends')), setList(app, triples.slice(0, 6)))
  if (blows.needed >= 3) out.push(...oneByOne(app))
  if (set) out.push(story(app, app.now ?? set, set))
  const mine = set ? set.blows : []
  if (set) out.push(el('h3', {}, 'Where these figures come from'), ...mine.map(b => source(app, library[b])))
  const rest = app.result.library.filter(b => !mine.some(i => library[i].key === b.key))
  out.push(el('details', { class: 'all', id: 'catalogue' }, el('summary', {}, set ? `The other ${count(rest.length)} blows of the list, with their sources` : `The ${count(rest.length)} blows of the list, with their sources`), rest.map(b => source(app, b))), leftOut(app))
  if (blows.how) out.push(el('p', { class: 'aside', style: { marginTop: '8px' } }, tidy(blows.how), app.result.settings?.costs_note ? ` ${tidy(app.result.settings.costs_note)}` : ''))
  out.push(el('div', { id: 'adversary' }))
  const open = panel.querySelector('#catalogue')?.open
  panel.replaceChildren(...out.filter(Boolean))
  if (open) panel.querySelector('#catalogue').open = true
  if (app.scope.set) lightStory(app.scope.play * 364)       // drawn again in the middle of a year or after it: the days that have passed stay lit
  app.drawAdversary?.()
}

function title(needed, singles, pairs, triples) {
  if (needed === 0) return 'It runs out of cash with no blow at all'
  if (needed === 1) return singles.length === 1 ? 'With normal sales, one blow is enough' : `With normal sales, ${word(singles.length)} blows are enough on their own`
  if (needed === 2) return `With normal sales it gets through every blow of the list alone. ${upper(word(pairs.length))} ${pairs.length === 1 ? 'pair leaves' : 'pairs leave'} it without cash`
  if (needed === 3) return `With normal sales, no pair was found that leaves it without cash. ${upper(word(triples.length))} ${triples.length === 1 ? 'set of three leaves' : 'sets of three leave'} it without cash`
  return 'With normal sales, no set of up to three blows was found that leaves it without cash'
}
/** The same question once a plan is on the slider of step 4. */
function withPlan(app, plan, singles, pairs) {
  const price = `With the plan of ${money(plan.price)}`, left = plan.pairs_left.length, alone = plan.singles_left.length, was = app.result.blows.pairs_out.length      // one count of pairs, the one of the core
  if (plan.needed === 0) return `${price}, it still runs out of cash with no blow at all`
  if (alone) return `${price}, ${word(alone)} ${alone === 1 ? 'blow is' : 'blows are'} still enough on ${alone === 1 ? 'its' : 'their'} own${singles.length > alone ? `. It was ${word(singles.length)}` : ''}`
  if (!was && !left) return `${price}, no blow of the list is enough on its own`
  return left ? `${price}, ${word(left)} ${left === 1 ? 'pair still leaves' : 'pairs still leave'} it without cash. ${left === was || !was ? '' : `It was ${word(was)}`}`.replace(/\. $/, '') : `${price}, no pair was found that leaves it without cash`
}
function lead(needed, pairs) {
  if (needed === 0) return 'Before asking which blow it can take, its normal year has to end with cash.'
  return `Each blow comes strong, on the worst of the dates that were tried.${pairs.length ? ' Choose a square and watch that year.' : ' Nine of every ten are weaker.'}`
}
/** No protection mends a company that loses money every month: these do. */
function repair(average) {
  const r = average?.repair
  // it earns over the year and still runs short before its season: that is a hole to bridge, not a gap to close
  if (!r) return average?.hole ? [el('h3', {}, 'A hole in the year, not a loss'), el('p', {}, tidy(average.hole.text)), average.bridge ? el('p', { class: 'bridge' }, tidy(average.bridge.text)) : null] : []
  return [r.urgent ? el('p', { class: 'urgent' }, tidy(r.urgent)) : null, el('h3', {}, tidy(r.text).replace(/\.$/, '')), el('ul', { class: 'repair' }, r.remedies.map(m => el('li', { class: m.enough ? 'enough' : '' }, el('b', {}, m.name), el('span', {}, tidy(m.text)), m.enough ? el('em', {}, 'Enough by itself: cash lasts three years.') : null)))]
}
/** When no single blow and no pair is enough, what each one leaves on its worst day. */
function oneByOne(app) {
  const { library, blows } = app.result, rows = blows.alone.filter(a => a.money.length && !a.breaks).sort((a, b) => a.lowest - b.lowest).slice(0, 10)
  return [el('h3', {}, 'What each blow leaves', el('em', {}, 'money left on the worst day')), el('div', { class: 'sets' }, rows.map(a => el('button', { class: `saved ${app.alone === a ? 'sel' : ''}`, onclick: () => app.openAlone(a) }, el('span', {}, library[a.blow].name), el('b', {}, about(a.lowest)))))]
}

// ---- the sets -----------------------------------------------------------------------------------------------------------

const ends = set => set.hole?.recovers == null              // short and it does not recover: the only strong red of this step
const chosen = app => app.result.blows.sets[app.set] ?? null
const waits = s => (ends(s) ? 'it does not recover this year' : `short for ${lasts(s.hole)}, then it recovers`)

function setList(app, sets) {
  const { library } = app.result
  return el('div', { class: 'sets' }, sets.map(s => {
    const held = heldBy(app, s)
    return el('button', { class: `${held ? 'saved' : ends(s) ? '' : 'passes'} ${chosen(app) === s ? 'sel' : ''}`, onclick: () => app.openSet(s, true) }, el('span', {}, list(s.blows.map((b, i) => (i ? lower(library[b].name) : library[b].name))), s.proposed_by_ai ? el('span', { class: 'kind', style: { marginLeft: '8px' } }, 'proposed by the AI') : null, el('small', {}, held ? '' : waits(s))), el('b', {}, held ? 'gets through' : count(s.lasts)))
  }))
}

function triangle(app, pairs) {
  const { library, blows, counts } = app.result, plan = inPlan(app), box = el('div', { class: 'tri', role: 'group', 'aria-label': 'Pairs of blows' })
  const extra = opened(app), uses = new Map()
  for (const blowsOf of [...pairs.map(s => s.blows), ...extra]) for (const b of blowsOf) uses.set(b, (uses.get(b) ?? 0) + 1)
  const all = [...uses.keys()].sort((a, b) => uses.get(b) - uses.get(a) || a - b), wide = innerWidth >= 1700
  const width = $('p3').clientWidth || 388, ruler = document.createElement('canvas').getContext('2d')
  ruler.font = `700 ${wide ? 13.5 : 12}px B612, sans-serif`
  // the name of a blow of the AI is a sentence: here it is short, and whole in the line above when somebody points at it
  const its = all.filter(b => library[b].proposed_by_ai), called = b => (library[b].proposed_by_ai ? `The AI’s blow${its.length > 1 ? ' ' + (its.indexOf(b) + 1) : ''}` : library[b].name)
  const long = b => ruler.measureText(called(b)).width + 9
  /** Side of a square with which the first n names fit, each one at the end of its row. */
  const side = n => Math.min(wide ? 52 : 46, ...all.slice(0, n).map((b, i) => (i ? Math.floor((width - long(b)) / i) : 99)))
  let n = Math.min(MOST, all.length)
  while (n > 3 && side(n) < 24) n--
  // a square is as wide as the names allow; when they are many it grows in height, so that the figures can be read
  // the pair of the chart is always in it, and what the person counted in, also when there is no room for all
  const here = chosen(app), must = [...new Set([...(here?.blows.length === 2 ? here.blows : []), ...its])].filter(b => all.includes(b)).slice(0, n)
  const kept = new Set([...must, ...all.filter(b => !must.includes(b)).slice(0, n - must.length)])
  all.sort((a, b) => kept.has(b) - kept.has(a))
  const cell = Math.max(24, side(n)), tall = Math.max(cell, wide ? 38 : narrow() ? 30 : 33), rows = all.slice(0, n)
  box.style.height = n * tall + 'px'; box.style.setProperty('--f', Math.min(21, Math.max(16, Math.round(cell * .5))) + 'px')
  const names = rows.map((b, i) => el('div', { class: 'name', style: { left: i * cell + 'px', top: i * tall + 'px', height: tall + 'px' } }, called(b)))
  box.append(...names)
  // the two names of a square, always in the same place: nobody has to climb the stairs to read them
  const reading = el('p', { class: 'both', 'aria-hidden': 'true' })
  const cellOf = (a, b) => blows.pairs.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a))
  let shown = 0
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
    const pair = [rows[j], rows[i]], s = pairs.find(p => pair.every(b => p.blows.includes(b))), held = s && heldBy(app, s), opens = !s && holds(extra, pair), never = !s && cellOf(...pair)?.state === 'impossible'
    if (s) shown++
    const what = `${library[rows[j]].name} and ${lower(library[rows[i]].name)}`
    const says = s ? (held ? 'left it without cash, now it gets through' : `cash ends after ${days(s.lasts)}; ${waits(s)}`) : opens ? 'gets through both today, not with this plan: its price is missing' : never ? 'these two cannot happen together' : 'it gets through both'
    const b = el('button', {
      class: s ? (held ? 'saved' : ends(s) ? 'lit' : 'passes') : opens ? 'lit opens' : never ? 'never' : 'ok', disabled: !s, 'data-i': i, 'data-j': j, 'aria-label': `${what}: ${says}`,
      style: { left: j * cell + 'px', top: i * tall + 'px', width: cell + 'px', height: tall + 'px' },
      onclick: s ? () => app.openSet(s, true) : null
    }, s && !held ? count(s.lasts) : opens ? '!' : '')
    b.told = [what, says]
    if (s && s === here) { b.classList.add('sel'); names[i].classList.add('on'); names[j].classList.add('on'); box.now = b }
    box.append(b)
  }
  const cells = [...box.querySelectorAll('button')]
  const tell = b => reading.replaceChildren(...(b ? [el('b', {}, b.told[0], ': '), `${b.told[1]}.`] : [`${upper(word(pairs.length))} ${pairs.length === 1 ? 'pair' : 'pairs'}. The number is the days until the cash ends.`]))
  const point = b => {
    const i = b ? +b.dataset.i : -1, j = b ? +b.dataset.j : -1
    names.forEach((node, k) => node.classList.toggle('on', b ? k === i || k === j : false))
    for (const o of cells) o.classList.toggle('cross', b !== box.now && b !== null && o !== b && (+o.dataset.i === i || +o.dataset.j === j))
    tell(b)
  }
  box.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b) point(b) })
  box.addEventListener('pointerleave', () => point(box.now ?? null))
  box.addEventListener('focusin', e => point(e.target.closest('button')))
  point(box.now ?? null)
  const left = pairs.length - shown, quiet = library.filter((b, i) => !uses.has(i) && !blows.alone[i]?.breaks)
  const often = here?.blows.length === 2 && counts ? together(app, here) : null
  const lit = pairs.filter(s => !heldBy(app, s))
  return el('div', {}, reading, box, el('div', { class: 'key' }, lit.some(ends) ? el('span', {}, el('i', { class: 'lit' }), 'does not recover this year') : null, lit.some(s => !ends(s)) ? el('span', {}, el('i', { class: 'passes' }), 'short for a time, then recovers') : null, plan ? el('span', {}, el('i', { class: 'saved' }), 'now gets through') : null, el('span', {}, el('i', { class: 'ok' }), 'gets through both'), blows.pairs.some(p => p.state === 'impossible' && uses.has(p.a) && uses.has(p.b)) ? el('span', {}, el('i', { class: 'never' }), 'cannot happen together') : null),
    often, left ? el('details', { class: 'all' }, el('summary', {}, `${upper(word(left))} more ${left === 1 ? 'pair' : 'pairs'}`), setList(app, pairs.filter(s => !s.blows.every(b => rows.includes(b))))) : null,
    quiet.length ? el('p', { class: 'aside', style: { marginTop: '7px' } }, `In no pair that leaves it without cash: ${list(quiet.map(b => lower(b.name)))}.`) : null)
}
/** How often both came in the simulated years, of any size and on any day: never the chance of this very story. */
function together(app, set) {
  const { counts, library } = app.result, [a, b] = set.blows, at = a * library.length + b, came = counts.pair_came[at], out = counts.pair_ran_out[at]
  return el('p', { class: 'small', style: { marginTop: '8px' } }, came ? `Both came, of any size, in ${count(came)} of the ${count(counts.n)} simulated years. ${count(out)} of those ran out of cash.` : `Both together did not come in any of the ${count(counts.n)} simulated years.`)
}

// ---- the chosen year ------------------------------------------------------------------------------------------------------

/** Day by day. The lines light up as the chart reaches them. */
function story(app, now, set) {
  const facts = now.story.filter(f => f.kind !== 'start' && f.kind !== 'payday' && f.kind !== 'short').slice(0, 11), { counts } = app.result, one = set.blows.length === 1 && counts && !app.proposedSet
  const why = app.proposedSet || set !== app.result.blows.sets[app.result.blows.main] ? '' : app.question().options.focus ? 'the one that this example shows' : 'the likeliest we found'
  return el('div', {}, el('h3', {}, now !== set ? 'That year with the plan, day by day' : 'That year, day by day', why ? el('em', {}, why) : null),
    one ? el('p', { class: 'small' }, `It came, of any size, in ${count(counts.came[set.blows[0]])} of the ${count(counts.n)} simulated years. ${count(counts.ran_out[set.blows[0]])} of those ran out of cash.`) : null,
    el('ul', { class: 'days', id: 'story' }, facts.map(f => el('li', { class: { blow: 'blow', 'ran-out': 'end', deepest: 'end', recovers: 'safe', lowest: 'safe' }[f.kind] ?? '', 'data-day': f.day }, el('b', {}, shortOf(f.date)), el('span', {}, tidy(f.text))))),
    now === set && set.bridge ? el('p', { class: 'bridge' }, tidy(set.bridge.text)) : null)
}
const shortOf = text => text.replace(/^(\d+) (\w{3})\w*$/, '$1 $2')
export function lightStory(day) { for (const li of document.querySelectorAll('#story li')) li.classList.toggle('past', +li.dataset.day <= day) }

/** Blows that do not apply to this company, each with its reason. */
function leftOut(app) {
  const out = (app.result.left_out ?? []).filter(b => b.what === 'blow')
  return out.length ? el('details', { class: 'all' }, el('summary', {}, `Left out for this company, with the reason: ${out.length}`), el('div', { class: 'in' }, out.map(b => el('p', {}, el('strong', {}, b.name + '. '), tidy(b.reason))))) : null
}
const KIND = { measured: 'measured', survey: 'from surveys', assumption: 'assumption' }
const UNIT = { 'days late': ['days late', 1], 'price rise': ['% dearer', 100], 'cost rise': ['% more', 100], 'days of sales': ['days of sales', 1], 'points of interest': ['points of interest', 100], 'part of the line': ['% of the line', 100] }

/** A chance is of one customer, of one supplier, of one platform or of the whole company. */
const whose = b => (!b.target ? 'the company' : b.type.startsWith('customer') || b.type === 'demand_fall' ? 'this customer' : b.type.startsWith('channel') ? 'this platform' : 'this supplier')

function source(app, b) {
  const [unit, scale] = b.type === 'demand_fall' ? ['% less sales', 100] : UNIT[b.bad_unit] ?? [null, 1]
  const problem = el('p', { class: 'problem', role: 'alert' }), part = PARTS.includes(b.type)
  const box = (value, label, field, k, most) => {
    const i = el('input', { class: 'box', inputmode: 'decimal', 'aria-label': label }), was = String(Math.round(value * k * 100) / 100)
    i.value = was
    i.addEventListener('change', () => {
      const v = readNumber(i.value)
      if (Number.isNaN(v) || v < 0 || v / k > most || otherCurrency(i.value, 'none') || (isPercent(i.value) && !/%/.test(label))) { problem.textContent = `«${i.value}» does not fit here (from 0 to ${count(most * k)}), so nothing changed.`; i.value = was; return }
      app.editBlow(b, { [field]: v / k })
    })
    return i
  }
  // how often the sales fall is counted in the sales of real businesses, where the years come from: it is told, and there is nothing to set
  const often = `How often, in 100 years, ${whose(b)}`, counted = b.per_year_from === 'sales'
  return el('details', { class: 'blow' },
    el('summary', {}, b.name, el('em', {}, b.edited ? `${b.once_in}, changed` : b.once_in)),
    el('div', { class: 'in' },
      el('p', { class: 'case' }, `${tidy(b.sentence)} The strong case, one in ten: ${tidy(b.bad_case)}.`),
      b.proposed_by_ai ? null : el('div', { class: 'set' }, el('span', {}, often), counted ? el('b', { class: 'fixed' }, String(Math.round(b.per_year * 100))) : box(b.per_year, often, 'per_year', 100, 1), el('span', { class: `kind ${b.confidence.per_year}` }, counted ? 'counted in the sales' : KIND[b.confidence.per_year]),
        ...(unit ? [el('span', {}, `Strong case, ${unit}`), box(b.bad_value, `Strong case, ${unit}`, 'size_bad', scale, part ? 1 : scale === 1 ? 3650 : b.bad_unit === 'points of interest' ? 1 : 20), el('span', { class: `kind ${b.confidence.size}` }, KIND[b.confidence.size])] : []),
        el('span', {}, 'Strong case, days it goes on'), box(b.days.bad, 'Strong case, days it goes on', 'days_bad', 1, 3650), el('span', { class: `kind ${b.confidence.duration}` }, KIND[b.confidence.duration])),
      problem,
      counted ? el('p', {}, 'How often comes from the stretches of sales that real businesses lived, the same ones that the 10,000 years follow. It cannot be set apart from them.') : null,
      ...b.sources.slice(0, 3).map(s => el('p', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.publisher}, ${s.year}`), ` (${s.geography}). ${tidy(s.says)}`)),
      b.same_measure ? el('p', {}, tidy(b.same_measure)) : null, b.wait_days ? el('p', {}, `It is paid about ${days(b.wait_days)} after it arrives.`) : null,
      b.assumptions.length ? el('p', {}, 'Assumptions: ', tidy(b.assumptions.join(' '))) : null,
      b.edited ? el('p', {}, 'Changed by you. ', el('button', { class: 'quiet', onclick: () => app.editBlow(b, null) }, 'Go back to the source')) : null))
}

// ---- the words beside the large figure, and the shape the chart plays --------------------------------------------------

/** «Short of £49,100 at worst, for 53 days. Then it recovers.» */
const holeWords = hole => hole.recovers === null ? `up to ${about(hole.deepest)} is missing, and it does not recover within the year` : `short of ${about(hole.deepest)} at worst, for ${lasts(hole)}. Then it recovers`

export function tellSet(app, set, now, bridge) {
  const { library } = app.shown(), names = list(set.blows.map((b, i) => (i ? lower(library[b].name) : library[b].name))), first = el('p', {}, el('strong', {}, upper(names)), '.')
  if (now !== set) return [first, el('p', {}, now.ran_out === null ? (heldBy(app, set) ? (Math.min(...now.money) < 1 ? 'It has nothing left on its worst day, but not for ten days in a row.' : `With the plan, on its worst day it has ${about(Math.min(...now.money))} left, in cash and unused credit.`) : 'With the plan it gets through on these days, and not on others.') : `With the plan, cash still runs out on ${now.ran_out_date}: ${holeWords(now.hole)}.`)]
  // on a large screen their names are already on the chart and in the panel
  const names_ = narrow() ? [first] : []
  if (bridge) return [...names_, el('p', {}, rich(`From ${bridge.from_date} to ${bridge.to_date}. **Agree it before.**`))]
  return [...names_, el('p', {}, rich(`**Cash runs out on ${set.ran_out_date}.**${set.hole.recovers === null ? '' : ` There is money again from ${set.hole.recovers_date}.`}`))]
}

/** Two short lines for the end of a line of the chart. */
function twoLines(name) {
  const words = name.split(' ')
  let cut = 1
  while (cut < words.length && words.slice(0, cut + 1).join(' ').length <= 14) cut++
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')].filter(Boolean)
}
/** What else happens on the way down, in few words. */
const MARKS = { cuts: 'Costs are cut', 'wages-stop': 'Its wages stop too', 'credit-used': 'Starts to use the credit line', 'credit-full': 'Credit used up', 'credit-due': 'The bank wants it back' }
function marksOf(set) {
  const out = set.story.filter(f => MARKS[f.kind]).map(f => ({ day: f.day, text: MARKS[f.kind] })), dry = set.money.findIndex((v, day) => v <= 0 && day >= set.events[0].day)
  if (dry < 0 || dry >= (set.ran_out ?? 0) - 8) return out
  return [...out.filter(m => Math.abs(m.day - dry) > 25), { day: dry, text: 'Not enough for the next payday' }]
}
export function setAsPlayed(app, set) {
  const { library } = app.shown(), first = set.events[0].day, low = Math.min(...set.money.slice(first))
  return {
    plan: Boolean(app.now), blows: set.events.flatMap(e => [{ day: e.day, label: library[e.blow].name }, ...(e.also && e.also.day !== e.day ? [{ day: e.also.day, label: `Its second event, ${days(e.also.day - e.day)} later` }] : [])]).sort((a, b) => a.day - b.day), ran_out: set.ran_out ?? null, hole: set.ran_out === null ? null : { ...set.hole, bridge: app.bridged ? set.bridge : null }, money: set.money, text: tidy(set.text), note: set.ran_out === null ? `Lowest point: ${about(low)}` : '', marks: marksOf(set), names: ['Both', 'together'], lowest_day: set.money.indexOf(low),
    only: set.only.length > 1 ? set.only.map(o => ({ money: o.money, names: ['Only:', ...(library[o.blow].proposed_by_ai && library[o.blow].name.length > 24 ? ['The blow', 'of the AI'] : twoLines(library[o.blow].name))] })) : []
  }
}
/** One blow that the company gets through, or its normal year, in the shape that the chart plays. */
export function aloneAsPlayed(app, a) {
  const { library } = app.result
  return { blows: [{ day: a.start, label: library[a.blow].name }], ran_out: null, hole: null, money: a.money, only: [], text: `${library[a.blow].name}: it gets through, with ${about(a.lowest)} left on its worst day.`, note: `Lowest point: ${about(a.lowest)}`, marks: [], names: [library[a.blow].name], lowest_day: a.lowest_day }
}
export function averageAsPlayed(average) {
  const dry = average.money.findIndex(v => v <= 0)
  return { blows: [], ran_out: average.ran_out, hole: average.hole, money: average.money, only: [], text: average.text, note: '', marks: dry >= 0 && dry < average.ran_out - 8 ? [{ day: dry, text: 'Not enough for the next payday' }] : [], names: [], lowest_day: 0 }
}
