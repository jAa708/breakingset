// Step 3: what leaves it without cash. The triangle of pairs, the year of the chosen set day by day, and where each figure comes from.
import { $, about, count, credit, days, el, list, lower, money, narrow, outcomeOf, rich, tidy, upper, word, lasts } from './format.js'
import { month } from './company.js'
import { oftenSays, remedySays } from './says.js'
import { PARTS } from './limits.js'
import { isPercent, otherCurrency, readNumber } from './numbers.js'

const MOST = 12                                              // rows of the triangle, if they fit: a square is never under 24 pixels

/** What each blow of a set is, whatever the library it came from. */
export const keysOf = (library, set) => set.blows.map(b => library[b].key).sort().join('+')

// ---- the plan of step 4, looked at from here ----------------------------------------------------------------------------

/** Only when the person asks for it: this step opens as the company is today, and says so. */
export const inPlan = app => (app.withPlan && app.plan?.items.length ? app.plan : null)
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
  const of = n => blows.sets.filter(s => s.blows.length === n), singles = of(1), pairs = of(2), triples = of(3), plan = inPlan(app), final = blows.final !== false, { set, library } = app.shown()
  // while every pair is tried on every date the places are already there: the title, the triangle and its key. Only the counts wait, and nothing moves when they come
  const out = [el('h2', { class: final ? 'counted' : 'counted pending' }, final ? (plan ? withPlan(app, plan, singles) : title(app, blows, singles, pairs, triples)) : 'With steady sales, trying every pair of blows on 37 start days')]
  if (app.plan?.items.length) out.push(el('div', { class: 'view', role: 'group', 'aria-label': 'Which company' }, [[false, 'Today'], [true, `With the plan of ${money(app.plan.price)}`]].map(([on, words]) => el('button', { 'aria-pressed': String(Boolean(app.withPlan) === on), onclick: () => app.lookWith(on) }, words))))
  // on a phone it is under the number; on a wide screen here, where it always fits, whatever the number is
  if (set && !app.now && !narrow() && set.guess) out.push(restsOn(app, set))
  if (set && !app.now && !app.proposedSet && set === blows.sets[blows.main] && !blows.focus_note) out.push(oftenBehind(app, set))
  if (average?.repair || blows.needed === 0) out.push(...repair(average, app.run?.company ?? app.company))
  if (blows.needed === 0) out.push(month(app))
  if (singles.length) out.push(el('h3', {}, 'Enough on its own', el('em', {}, MISSING)), setList(app, singles.slice(0, 5)), pairs.length ? null : happened(app), singles.length > 5 ? el('details', { class: 'all', id: 'moreSingles' }, el('summary', {}, `${upper(word(singles.length - 5))} more`), setList(app, singles.slice(5))) : null)
  if (final && openedAlone(app).length) out.push(el('p', { class: 'small' }, `With this plan, ${list(openedAlone(app).map(b => lower(app.result.library[b].name)))} would now be enough on its own.`))
  if (pairs.length) out.push(el('h3', {}, singles.length ? 'Not alone, but two together' : pairs.length > 2 ? 'This pair, and the two worst' : 'Two together', el('em', {}, MISSING)), final ? null : el('div', { class: 'over' }, progress('pairs', app.looking.pairs)), ...inWords(app, pairs, final))
  else if (!final) out.push(progress('pairs', app.looking.pairs))
  if (app.example) out.push(el('button', { class: 'quiet', id: 'toIdeas', onclick: () => { $('adversary').scrollIntoView({ block: 'start', behavior: 'smooth' }) } }, 'See the blows that an AI proposed'))
  if (triples.length && !pairs.length) out.push(el('h3', {}, 'Three at once', el('em', {}, MISSING)), setList(app, triples.slice(0, 6)))
  if (final && blows.needed >= 3) out.push(...oneByOne(app))
  if (set) out.push(story(app, app.now ?? set, set))
  out.push(el('div', { id: 'adversary' }))
  const mine = set ? set.blows : [], rest = app.result.library.filter(b => !mine.some(i => library[i].key === b.key))
  if (set && !set.cause) out.push(el('h3', {}, 'How often, and from where'), ...mine.map(b => source(app, library[b])))
  out.push(el('div', { class: 'more' }, el('details', { class: 'all', id: 'catalogue' }, el('summary', {}, set ? `The other ${count(rest.length)} blows of the list` : `The ${count(rest.length)} blows of the list`), rest.map(b => source(app, b))), leftOut(app), final && pairs.length ? quiet(app, pairs) : null,
    blows.how ? el('details', { class: 'all', id: 'how' }, el('summary', {}, 'How this was searched'), el('div', { class: 'in' }, [...new Set([blows.how, app.result.settings?.dates_note, app.result.settings?.costs_note].filter(Boolean))].map(t => el('p', {}, tidy(t))))) : null))
  const open = [...panel.querySelectorAll('.more > details[open], #moreSingles[open]')].map(d => d.id)
  panel.replaceChildren(...out.filter(Boolean))
  for (const id of open) if (id && $(id)) $(id).open = true
  if (app.scope.set) lightStory(app.scope.play * 364)       // drawn again in the middle of a year or after it: the days that have passed stay lit
  app.drawAdversary?.(); app.drawCause?.()
}
/** Every pair on every date takes some seconds more: how far it is, in one line that main.js moves. */
export const progress = (what, done = 0) => el('div', { class: 'loading', 'data-looking': what, role: 'progressbar', 'aria-label': 'Trying dates' }, el('i', { style: { width: `${Math.round(done * 100)}%` } }))

function title(app, blows, singles, pairs, triples) {
  const n = blows.count?.all ?? blows.pairs_out?.length ?? pairs.length
  if (blows.needed === 0) return 'It runs out of cash with no blow at all'
  if (blows.needed === 1) return singles.length === 1 ? 'With steady sales, one blow is enough' : `With steady sales, any of these ${word(singles.length)} blows is enough on its own`
  if (blows.needed === 2) return `With steady sales, no single blow is enough${blows.sets.some(s => s.only.some(o => /\bcuts?\b/.test(o.text))) ? ' if costs are cut in time' : ''}. At least ${word(n)} ${n === 1 ? 'pair is' : 'pairs are'}`
  if (blows.needed === 3) return `With steady sales, no pair was found that leaves it without cash. ${upper(word(triples.length))} ${triples.length === 1 ? 'set of three does' : 'sets of three do'}`
  return 'With steady sales, no failure was found with up to three blows'
}
/** The same question once a plan is on the slider of step 4: what is still there, and what only the plan brings. */
function withPlan(app, plan, singles) {
  const left = plan.pairs_left.length, alone = plan.singles_left.length, kept = plan.pairs_kept?.length ?? left - (plan.pairs_new?.length ?? 0), fresh = plan.pairs_new?.length ?? 0
  if (plan.needed === 0) return 'With the plan it still runs out of cash with no blow at all'
  if (alone) return `With the plan, ${word(alone)} ${alone === 1 ? 'blow is' : 'blows are'} still enough on ${alone === 1 ? 'its' : 'their'} own${singles.length > alone ? `. Today, ${word(singles.length)}` : ''}`
  if (!left) return 'With the plan, no pair was found that leaves it without cash'
  return fresh ? `With the plan, ${word(kept)} of today’s pairs still leave it without cash, and ${word(fresh)} that we had not found before` : `With the plan, ${word(left)} ${left === 1 ? 'pair still leaves' : 'pairs still leave'} it without cash`
}
/** A figure that nobody gave can decide the story, and it can be corrected from here. */
const restsOn = (app, set) => el('p', { class: 'rests' }, tidy(set.guess.text), ' ', el('button', { class: 'quiet', id: 'fixGuess', onclick: () => app.fixGuess(set.guess.field) }, 'Correct it'))
/** The year on the chart can open with another blow than the one that is behind more of the years that ran out: then it is said, with what that one needs. */
function oftenBehind(app, set) {
  const { why, blows, library } = app.result, first = why?.behind.filter(b => b.blow !== null).sort((a, b) => b.share - a.share)[0]
  if (!first || first.share < .01 || set.blows.includes(first.blow)) return null
  return el('p', { class: 'small', id: 'oftenBehind' }, `Most often behind the years that ran out: ${lower(library[first.blow].name)}, ${Math.round(first.share * 100)} of 100${blows.alone[first.blow]?.breaks ? '' : ', but alone it is not enough'}.`)
}
/** No protection mends a company that loses money every month: these do. */
function repair(average, company) {
  const r = average?.repair
  // it earns over the year and still runs short before its season: that is a hole to bridge, not a gap to close
  if (!r) return average?.hole ? [el('h3', {}, 'A hole in the year, not a loss'), el('p', {}, tidy(average.hole.text)), average.bridge ? el('p', { class: 'bridge' }, tidy(average.bridge.text)) : null] : []
  return [r.urgent ? el('p', { class: 'urgent' }, tidy(r.urgent)) : null, el('h3', {}, tidy(r.text).replace(/\.$/, '')), el('ul', { class: 'repair' }, r.remedies.map(m => [m, remedySays(company, r, m)]).map(([m, s]) => el('li', { class: s.enough ? 'enough' : '' }, el('b', {}, m.name), el('span', {}, s.text), s.enough ? el('em', {}, 'Enough by itself: cash lasts three years.') : null)))]
}
/** When no single blow and no pair is enough, what each one leaves on its worst day. */
function oneByOne(app) {
  const { library, blows } = app.result, rows = blows.alone.filter(a => a.money.length && !a.breaks).sort((a, b) => a.lowest - b.lowest).slice(0, 10)
  return [el('h3', {}, 'What each blow leaves', el('em', {}, 'money left on the worst day')), el('div', { class: 'sets' }, rows.map(a => el('button', { class: `saved ${app.alone === a ? 'sel' : ''}`, onclick: () => app.openAlone(a) }, el('span', {}, library[a.blow].name), el('b', {}, about(a.lowest)))))]
}

// ---- the sets -----------------------------------------------------------------------------------------------------------

const MISSING = 'missing, worst day'
const ends = set => set.hole?.recovers == null              // short and it does not recover: the only strong red of this step
const chosen = app => app.result.blows.sets[app.set] ?? null
const waits = s => (ends(s) ? 'it does not recover this year' : `short for ${lasts(s.hole)}, then it can pay again`)

/** «Cash ends 209 days after the first blow»: from the blow, and not from January. With a plan, of the year that was lived with it. */
/** The same days with the plan: a pair can still fail on others. */
const lived = now => (outcomeOf(now) === 'runs-out' ? `with the plan, ${about(now.hole.deepest)} missing; ${ended(now)}` : now.hole?.deepest > 0 ? `with the plan, ${about(now.hole.deepest)} short on some days` : 'with the plan it gets through on these days, and not on others')
const ended = of => (of.lasts > 0 ? `cash ends ${days(of.lasts)} after the first blow` : tidy(of.lasts_text ?? 'Cash ends the same day.').replace(/\.$/, '').replace(/^C/, 'c'))
const lasted = (app, s) => { const now = chosen(app) === s && app.now, of = now || (inPlan(app) ? null : s); return !of || of.ran_out === null || of.ran_out === undefined ? '' : ended(of) }
function setList(app, sets) {
  const { library } = app.result
  return el('div', { class: 'sets' }, sets.map(s => {
    // with a plan only the year on the screen has been lived again: of the others it is known whether they still end without cash, and not how much is missing
    const held = heldBy(app, s), now = chosen(app) === s ? app.now : null
    return el('button', { class: `${held ? (now && outcomeOf(now) === 'gets-through' ? 'saved' : 'saved plain_') : ends(s) ? '' : 'passes'} ${chosen(app) === s ? 'sel' : ''}`, onclick: () => app.openSet(s, true) }, el('span', {}, list(s.blows.map((b, i) => (i ? lower(library[b].name) : library[b].name))), s.proposed_by_ai ? el('span', { class: 'kind', style: { marginLeft: '8px' } }, 'proposed by the AI') : null, el('small', {}, now && held && now.hole?.deepest > 0 ? 'with the plan, short on some days and never ten in a row' : held ? '' : [lasted(app, s), now ? (outcomeOf(now) === 'runs-out' ? waits(now) : lived(now)) : inPlan(app) ? 'still leaves it without cash' : waits(s), oftenOf(app, s)].filter(Boolean).join(' · '))), el('b', {}, now?.hole?.deepest > 0 ? about(now.hole.deepest) : held ? 'no longer' : inPlan(app) ? '' : about(s.hole.deepest)))
  }))
}

/** How many of the simulated years brought both. */
const cameOf = (app, s) => { const { counts, library } = app.result; return counts && s.blows.length === 2 && !app.proposedSet ? counts.pair_came[s.blows[0] * library.length + s.blows[1]] : null }
const oftenOf = (app, s) => { const n = cameOf(app, s); return n === null ? '' : n ? `both came in ${count(n)} of 10,000 years` : 'both never came in 10,000 years' }
/** The worst three, in sentences: the one on the screen first. All of them, in a triangle, are one click away; on a phone, in a list. */
let everyPair = false                   // once somebody has opened them, they stay open while other plans are tried
/** One well-known real case of a blow, checked at its source: whom and when, and what happened one touch away. Where there is none, nothing is said. */
const caseOf = (app, b) => { const k = app.known?.[b.id]; return k && !b.proposed_by_ai ? el('details', { class: 'happened' }, el('summary', {}, el('span', {}, el('b', {}, `${b.name}.`), ` It happened to ${k.who}, ${k.when}`)), el('p', {}, `${k.sentence} `, el('a', { href: k.url, target: '_blank', rel: 'noopener' }, k.publisher.split(/,| \(/)[0]))) : null }
/** One for each blow of the pair that is on the screen. */
function happened(app) {
  const { set, library } = app.shown(), known = set && !set.cause ? set.blows.map(b => caseOf(app, library[b])).filter(Boolean) : []
  return known.length ? el('div', { id: 'happened' }, known) : null
}
function inWords(app, pairs, final = true) {
  const here = chosen(app), all = [...pairs].sort((a, b) => (b === here) - (a === here) || ends(b) - ends(a) || b.hole.deepest - a.hole.deepest)
  const whole = () => (innerWidth <= 600 ? setList(app, all.slice(3)) : triangle(app, pairs)), rest = !final ? el('p', { class: 'small pending', style: { minHeight: '26px' } }, 'Looking for more') : all.length > 3 || opened(app).length ? el('details', { class: 'all', id: 'allPairs', open: everyPair, ontoggle: e => { everyPair = e.target.open; const box = e.target.querySelector('.in'); if (everyPair && !box.firstChild) box.append(whole()) } }, el('summary', {}, `See all the pairs: at least ${count(inPlan(app) ? app.plan.pairs_left.length : app.result.blows.count?.all ?? pairs.length)}`), el('div', { class: 'in wide_' }, everyPair ? whole() : null)) : null
  return [setList(app, all.slice(0, 3)), happened(app), el('div', { id: 'cause' }), rest]
}
/** The blows that are in no pair: true, and nobody needs it to decide. */
function quiet(app, pairs) {
  const { library, blows } = app.result, used = new Set(pairs.flatMap(s => s.blows)), out = library.filter((b, i) => !used.has(i) && !blows.alone[i]?.breaks)
  return out.length ? el('details', { class: 'all', id: 'quiet' }, el('summary', {}, 'Blows that are in no pair'), el('div', { class: 'in' }, el('p', {}, `No failure was found with ${list(out.map(b => lower(b.name)))}, together with any other one, on the dates tried.`))) : null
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
    const came = s ? cameOf(app, s) : null, says = s ? (held ? 'leaves it without cash today, and not for ten days in a row with the plan' : `${plan ? (s === here && app.now ? lived(app.now) : 'still leaves it without cash with the plan') : `${about(s.hole.deepest)} missing; ${ended(s)}; ${waits(s)}`}${came === null ? '' : `. ${upper(oftenOf(app, s))}`}`) : opens ? 'not found today on the dates tried, and found with this plan' : never ? 'these two cannot happen together' : 'no failure was found on the dates tried'
    const b = el('button', {
      class: s ? (held ? 'saved' : plan || ends(s) ? 'lit' : 'passes') : opens ? 'lit opens' : never ? 'never' : 'ok', disabled: !s, 'data-i': i, 'data-j': j, 'aria-label': `${what}: ${says}`,
      style: { left: j * cell + 'px', top: i * tall + 'px', width: cell + 'px', height: tall + 'px', '--often': `${came ? Math.min(100, Math.max(8, 25 * Math.log10(came * 3))) : 0}%` },
      onclick: s ? () => app.openSet(s, true) : null
    }, s && !held ? (plan ? '' : s.lasts > 0 ? count(s.lasts) : 'same day') : opens ? '+' : '')
    b.told = [what, says]
    if (s && s === here) { b.classList.add('sel'); names[i].classList.add('on'); names[j].classList.add('on'); box.now = b }
    box.append(b)
  }
  const cells = [...box.querySelectorAll('button')]
  const tell = b => reading.replaceChildren(...(b ? [el('b', {}, b.told[0], ': '), `${b.told[1]}.`] : [`Choose a square and watch that year.${plan ? '' : ' The number: days from the first blow until the cash ends.'}`]))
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
  const left = pairs.length - shown
  const lit = pairs.filter(s => !heldBy(app, s))
  return el('div', {}, reading, box, el('div', { class: 'key' }, lit.length && (plan || lit.some(ends)) ? el('span', {}, el('i', { class: 'lit' }), plan ? 'still leaves it without cash' : 'does not recover this year') : null, !plan && lit.some(s => !ends(s)) ? el('span', {}, el('i', { class: 'passes' }), 'short for a time, then it can pay again') : null, plan ? el('span', {}, el('i', { class: 'saved' }), 'no longer ten days without money') : null, el('span', {}, el('i', { class: 'ok' }), 'no failure found'), counts && lit.length ? el('span', {}, el('i', { class: 'line_' }), 'how often the two come together') : null, blows.pairs.some(p => p.state === 'impossible' && uses.has(p.a) && uses.has(p.b)) ? el('span', {}, el('i', { class: 'never' }), 'cannot happen together') : null),
    left ? el('details', { class: 'all', id: 'morePairs' }, el('summary', {}, `${upper(word(left))} more ${left === 1 ? 'pair' : 'pairs'}`), setList(app, pairs.filter(s => !s.blows.every(b => rows.includes(b))))) : null)
}

// ---- the chosen year ------------------------------------------------------------------------------------------------------

/** Day by day. The lines light up as the chart reaches them. */
function story(app, now, set) {
  const facts = now.story.filter(f => f.kind !== 'start' && f.kind !== 'payday').slice(0, 11), { counts } = app.result, one = set.blows.length === 1 && counts && !app.proposedSet
  const { waits: price } = now.hole ?? {}, note = app.result.blows.focus_note, cut = now.story.find(f => f.kind === 'cuts')?.day ?? Infinity
  return el('div', {}, el('h3', {}, now !== set ? 'That year with the plan' : 'That year, day by day'),
    now !== set && now.still_short ? el('p', {}, el('strong', {}, tidy(now.still_short))) : null,
    now === set && set.behind_text && !note ? el('p', { class: 'small' }, lookedAt(app, tidy(set.behind_text))) : null,
    // an example can open with a pair that we chose: it is said, with the way to the one that is behind more years
    now === set && note && !app.proposedSet && set === app.result.blows.sets[app.result.blows.main] ? el('p', { class: 'small focus' }, tidy(note.text), ' ', el('button', { class: 'quiet', id: 'otherSet', onclick: () => app.openSet(app.result.blows.sets[note.set], true) }, 'See that one')) : null,
    app.proposedSet ? null : set.came_text ? el('p', { class: 'small came' }, tidy(set.came_text), one && oftenSays(app, app.result.library[set.blows[0]]).note ? ` By itself it comes ${tidy(app.result.library[set.blows[0]].once_in)}: here other blows and bad times for everybody bring it too.` : '') : one ? el('p', { class: 'small came' }, `It came, of any size, in ${count(counts.came[set.blows[0]])} of ${count(counts.n)} years, almost always weaker than here. ${count(counts.ran_out[set.blows[0]])} of those ran out.`) : counts && set.blows.length === 2 ? el('p', { class: 'small came' }, `Both came, of any size, in ${count(cameOf(app, set))} of ${count(counts.n)} years, almost always weaker than here. ${count(counts.pair_ran_out[set.blows[0] * app.result.library.length + set.blows[1]])} of those ran out.`) : null,
    el('ul', { class: 'days', id: 'story' }, facts.map(f => el('li', { class: { blow: 'blow', 'ran-out': 'end', short: 'end', deepest: 'end', recovers: 'safe', lowest: 'safe' }[f.kind] ?? '', 'data-day': f.day }, el('b', {}, shortOf(f.date)), el('span', {}, tidy(f.text).replace('the other bills of the month come', f.day > cut ? 'the bills that are still paid come' : 'the other bills of the month, with the loan, the owner and taxes, come'), f.kind === 'recovers' && now.ends?.owed >= 1 ? ` On the last day of the year it still owes ${about(now.ends.owed)} of its ${credit()}: what came back is not all its own.` : '')))),
    // what was still not paid when the year ended is told with the year, not left out of it
    // what was not paid is told once: here, or in the line of the day on which it can pay again
    price ? el('div', { class: 'waits' }, now.story.some(f => f.text.includes(price.text)) ? null : el('p', {}, tidy(price.text)), price.tax_note || price.dismissals_note ? el('p', { class: 'small' }, tidy([price.tax_note, price.dismissals_note && `${price.dismissals_note} How much of the wages can be cut is one of the numbers of step 1.`].filter(Boolean).join(' '))) : null) : null,
    now.ran_out !== null && now.ran_out !== undefined ? el('p', { class: 'small duty' }, 'If it were real: speak to your accountant before the first payday you cannot pay. Who directs a company in that place has duties, and dates to meet.') : null,
    now === set && set.bridge ? el('p', { class: 'bridge' }, tidy(set.bridge.text)) : null)
}
/** «214 of the 600 years that ran out», when 1,425 did: 600 of them, evenly spread, were looked at one by one, and that is said. */
const lookedAt = (app, text) => { const y = app.result.years, all = y ? y.n - y.got_through : 0; return text.replace(/of the ([\d,]+) years that ran out/, (was, n) => (+n.replaceAll(',', '') < all ? `of ${n} years that we looked at one by one, out of the ${count(all)} that ran out` : was)) }
const shortOf = text => tidy(text).replace(/^(\d+) (\w{3})\w*/, '$1 $2')
export function lightStory(day) { for (const li of document.querySelectorAll('#story li')) li.classList.toggle('past', +li.dataset.day <= day) }

/** Blows that do not apply to this company, each with its reason. */
function leftOut(app) {
  const out = (app.result.left_out ?? []).filter(b => b.what === 'blow')
  return out.length ? el('details', { class: 'all' }, el('summary', {}, `Left out for this company, with the reason: ${out.length}`), el('div', { class: 'in' }, out.map(b => el('p', {}, el('strong', {}, b.name + '. '), tidy(b.reason))))) : null
}
const KIND = { measured: 'measured', survey: 'from surveys', assumption: 'assumption', chosen: 'chosen for it' }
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
    el('summary', {}, b.name, el('em', {}, b.edited ? `${b.once_in}, changed` : oftenSays(app, b).short)),
    el('div', { class: 'in' },
      el('p', { class: 'case' }, b.proposed_by_ai ? tidy(b.sentence) : `${tidy(b.sentence)} Here, a strong one: ${tidy(b.bad_case)}.`), b.often ? el('p', {}, oftenSays(app, b).text, b.often.changed ? ` ${tidy(b.often.changed)}` : '') : null,
      b.proposed_by_ai ? null : el('div', { class: 'set' }, el('span', {}, often), counted ? el('b', { class: 'fixed' }, String(Math.round(b.per_year * 100))) : box(b.per_year, often, 'per_year', 100, 1), el('span', { class: `kind ${b.confidence.per_year}` }, counted ? 'counted in the sales' : KIND[b.confidence.per_year]),
        ...(unit ? [el('span', {}, `Strong case, ${unit}`), box(b.bad_value, `Strong case, ${unit}`, 'size_bad', scale, part ? 1 : scale === 1 ? 3650 : b.bad_unit === 'points of interest' ? 1 : 20), el('span', { class: `kind ${b.confidence.size}` }, KIND[b.confidence.size])] : []),
        el('span', {}, 'Strong case, days it goes on'), box(b.days.bad, 'Strong case, days it goes on', 'days_bad', 1, 3650), el('span', { class: `kind ${b.confidence.duration}` }, KIND[b.confidence.duration])),
      problem,
      counted ? el('p', {}, 'How often comes from the stretches of sales that real businesses lived, the same ones that the 10,000 years follow. It cannot be set apart from them.') : null,
      app.known?.[b.id] ? el('p', {}, el('strong', {}, `It happened to ${app.known[b.id].who}, ${app.known[b.id].when}. `), `${app.known[b.id].sentence} `, el('a', { href: app.known[b.id].url, target: '_blank', rel: 'noopener' }, app.known[b.id].publisher.split(/,| \(/)[0])) : null,
      ...b.sources.slice(0, 3).map(s => el('p', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.publisher}, ${s.year}`), ` (${s.geography}). ${tidy(s.says)}`)),
      b.same_measure && !/^Yes/.test(b.same_measure) ? el('p', {}, 'Do its chance and its size come from the same place? ', tidy(b.same_measure)) : null, b.wait_days ? el('p', {}, `It is paid about ${days(b.wait_days)} after it arrives.`) : null,
      b.assumptions.length ? el('p', {}, 'Assumptions: ', tidy(b.assumptions.join(' '))) : null,
      b.edited ? el('p', {}, 'Changed by you. ', el('button', { class: 'quiet', onclick: () => app.editBlow(b, null) }, 'Go back to the source')) : null))
}

// ---- the words beside the large figure, and the shape the chart plays --------------------------------------------------

/** «Short of £49,100 at worst, for 53 days. Then it recovers.» */
const holeWords = hole => hole.recovers === null ? `up to ${about(hole.deepest)} is missing, and it does not recover within the year` : `${about(hole.deepest)} short at worst, for ${lasts(hole)}. Then it can pay again`

export function tellSet(app, set, now, bridge) {
  // on a phone what the story rests on goes under the red number; on a wide screen it is under the headline of the panel, and is never dropped
  if (narrow() && now === set && set.guess && !bridge) return [restsOn(app, set), ...told(app, set, now, bridge)]
  return told(app, set, now, bridge)
}
function told(app, set, now, bridge) {
  const { library } = app.shown(), names = list(set.blows.map((b, i) => (i ? lower(library[b].name) : library[b].name))), first = el('p', {}, el('strong', {}, upper(names)), '.')
  if (now !== set) return [narrow() ? first : null, outcomeOf(now) !== 'runs-out' && now.hole?.dates?.first_short ? el('p', {}, rich(`**${tidy(now.hole.dates.first_short.date)}:** it cannot pay in full, ${about(now.hole.dates.first_short.missing)} missing.`)) : el('p', {}, now.still_short ? tidy(now.still_short) : outcomeOf(now) === 'runs-out' ? `With the plan, cash still runs out on ${tidy(now.ran_out_date)}: ${holeWords(now.hole)}.` : heldBy(app, set) ? `On its worst day it has ${about(Math.min(...now.money))} left, in cash and unused credit.${now.ends?.owed > 0 ? ` ${tidy(now.ends.text)}` : ''}` : 'With the plan it gets through on these days, and not on others.')].filter(Boolean)
  // on a large screen their names are already on the chart and in the panel
  const names_ = narrow() ? [first] : []
  if (bridge) return [...names_, el('p', {}, rich(`From ${tidy(bridge.from_date)} to ${tidy(bridge.to_date)}. **Agree it before.**`))]
  if (set.cause && outcomeOf(set) === 'gets-through') return [...names_, el('p', {}, `On its worst day it has ${about(Math.min(...set.money))} left, in cash and unused credit.`)]
  const { first_short: first_, ten_days: ten } = set.hole.dates ?? {}
  if (!first_) return [...names_, el('p', {}, rich(`**Cash runs out on ${tidy(set.ran_out_date)}.**${set.hole.recovers === null ? '' : ` It can pay again from ${tidy(set.hole.recovers_date)}.`}`))]
  // the first one is the date that matters to who pays the wages; the second is the rule that the page counts with
  const same = !ten || ten.day === first_.day
  return [...names_, el('p', {}, rich(`**${tidy(first_.date)}:** ${first_.payday ? 'first payday it cannot pay in full' : 'the money runs out for the first time'}, ${about(first_.missing)} missing.${same ? '' : ` **${tidy(ten.date)}:** ten days in a row without money.`}`))]
}

/** Short lines for the end of a line of the chart: two, or three when the name is long. */
function twoLines(name) {
  const out = ['']
  for (const w of name.split(' ')) { if (out.at(-1) && (out.at(-1) + ' ' + w).length > 15 && out.length < 3) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim() }
  return out
}
/** What else happens on the way down, in few words. */
const MARKS = { cuts: 'Costs are cut', 'wages-stop': 'Its wages stop too', 'credit-used': 'Starts to use the credit line', 'credit-full': 'Credit line used up', 'credit-due': 'The bank wants it back' }
function marksOf(set) {
  const out = set.story.filter(f => MARKS[f.kind]).map(f => ({ day: f.day, text: tidy(MARKS[f.kind]) })), first = set.hole?.dates?.first_short, dry = first ? first.day : set.money.findIndex((v, day) => v <= 0 && day >= set.events[0].day)
  if (dry < 0 || dry >= (set.ran_out ?? 0) - 2) return out
  return [...out.filter(m => Math.abs(m.day - dry) > 25), { day: dry, text: `${first?.payday === false ? 'No money for the first time' : 'First payday it cannot pay'}${first ? `: ${tidy(first.date)}` : ''}`, first: true }]
}
export function setAsPlayed(app, set) {
  const { library } = app.shown(), first = set.events[0].day, low = Math.min(...set.money.slice(first))
  return {
    plan: Boolean(app.now), blows: set.events.flatMap(e => [{ day: e.day, label: library[e.blow].name }, ...(e.also && e.also.day !== e.day ? [{ day: e.also.day, label: `Its second event, ${days(e.also.day - e.day)} later` }] : [])]).sort((a, b) => a.day - b.day), ran_out: set.ran_out ?? null, hole: set.hole && (set.ran_out !== null || set.hole.deepest > 0) ? { ...set.hole, bridge: app.bridged ? set.bridge : null } : null, outcome: outcomeOf(set), money: set.money, text: tidy(set.text), note: outcomeOf(set) === 'delays' ? `${about(set.ends.owed)} owed on the last day` : set.ran_out === null && !(set.hole?.deepest > 0) ? `Lowest point: ${about(low)}` : '', marks: marksOf(set), rule: Boolean(set.hole?.dates?.first_short && set.hole.dates.first_short.day < set.ran_out - 2), names: ['Both', 'together'], lowest_day: set.money.indexOf(low), room: set.cause?.room ?? 0, fill: Boolean(set.bridge) && !set.cause,
    only: set.only.length > 1 ? set.only.map(o => ({ money: o.money, names: ['Only:', ...(library[o.blow].proposed_by_ai && library[o.blow].name.length > 24 ? ['The blow', 'of the AI'] : twoLines(library[o.blow].name)), ...(/\bcut\b|\bcuts\b/.test(o.text) ? ['after cutting costs'] : [])] })) : []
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
