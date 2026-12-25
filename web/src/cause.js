// «One cause, two blows». The engine has the pairs that leave the company without cash. An AI looked for one single thing that would bring two of them at once; the
// engine plays it here, for as many days as the person wants, and says from how many it is fatal. No figure on this screen is of the AI.
import { $, MONTHS, about, calm, count, days, el, narrow, outcomeOf, percent, tidy, upper, word } from './format.js'
import { askable, askAI } from './ai-port.js'
import { many } from './company.js'
import { helpSays } from './says.js'
import { shareOf } from './limits.js'
import { WHY, withNames } from './adversary.js'

const NS = 'http://www.w3.org/2000/svg', WAIT = 25_000
/** From one thing to the two that it brings. */
const fork = () => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 100 24'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('class', 'fork'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M50 0V11M24 24V11H76V24'); s.append(p); return s }

/** Three places give causes: the answers kept for an example, the library written beforehand for each trade, and a model that somebody connects. `state`: closed, waiting and looking
 *  (the engine plays what is there), asking (a model), open. */
const fresh = () => ({ state: 'closed', from: '', played: '', found: null, k: 0, days: 0, set: null, events: null, problem: '', goes: '', out: [], back: false })
let now = fresh(), of = '', turn = 0

/** One half of a cause in few words: from what the engine plays, not from what the model wrote. */
function half(app, e) {
  const c = app.company, buyer = c.customers.find(k => k.id === e.target), seller = c.suppliers.find(k => k.id === e.target), name = (buyer ?? seller)?.name ?? '', s = many(name) ? '' : 's', part = percent(e.size), sales = buyer ? `${percent(shareOf(c, buyer))} of its sales` : ''
  const say = (text, note = '') => ({ ...e, text, note, name: upper(text.replace(/^The /, '')) })
  switch (e.type) {
    case 'demand_fall': return buyer ? say(e.size > .95 ? `${name} stop${s} buying` : `${name} buy${s} ${part} less`, sales) : say(`Sales fall ${part}`)
    case 'customer_late': return say(`${name} pay${s} late`, sales)
    case 'customer_lost': return say(`${name} leave${s}`, sales)
    case 'supplier_fails': return say(`${name} cannot deliver`)
    case 'input_price': return say(name ? `${name} cost${s} ${part} more` : `What it buys costs ${part} more`)
    case 'credit_cut': return say(e.size > .95 ? 'The bank ends its credit' : `The bank cuts ${part} of its credit`, `${about(c.line.limit * e.size)} less to use`)
    case 'premises_stop': return say('Its premises stop')
    case 'lawsuit': return say('A claim to pay')
    case 'channel_closed': return say('A platform closes its account')
    case 'staff_cost': return say(`Its people cost ${part} more`)
    case 'currency': return say('The currency falls')
    default: return say('Its work stops')
  }
}
/** The library does not let every blow last as long as the cause: then it is said how long this one does. */
const NO_DAYS = ['lawsuit', 'customer_lost', 'credit_cut']      // a claim, a customer that leaves, a line that is cut: they happen, and have no days
const shorter = (c, h) => (!c.late && c.longest && !NO_DAYS.includes(h.type) && h.duration < now.days ? `for ${days(h.duration)}, the most in our list` : '')
/** «114 days», or «38 days late». */
const lasting = (c, n) => (c.late ? `${days(n)} late` : days(n))
/** «25 December», from the date of the file. */
const day = iso => { const [, m, d] = /^\d{4}-(\d{2})-(\d{2})$/.exec(iso ?? '') ?? []; return m ? `${+d} ${MONTHS[m - 1]}` : iso }
/** Only the cause: what comes after «so» is the fork. */
const only = text => tidy(text).split(/,? so (?=\S)/)[0].replace(/[.,]$/, '')

/** The section of step 3. */
export function drawCause(app) {
  const box = $('cause'), top = $('causeTop')
  if (!box) return
  const { accepted: _, extra_blows: __, ...options } = app.options, key = JSON.stringify([app.company, app.context, options, app.example ?? null])
  if (of !== key) { now = { ...fresh(), state: 'finding' }; of = key; if (app.example && app.isGiven()) kept(app); else written(app) }
  if (now.state === 'waiting' && app.result.blows?.final && app.result.library) look(app)
  // the owner has just answered, and the years were run again with it: back to this cause, with what the answer changed
  if (now.back && app.result.blows?.final && app.result.library && app.result.years) { now.back = false; open(app, now.k, 'causeAnswer'); return }
  const c = now.found?.causes[now.k], showing = now.state === 'open' && now.set && app.proposedSet === now.set
  top?.replaceChildren(...(showing && narrow() ? [el('p', { class: 'cause_' }, only(c.text)), c.longest ? slider(app, c) : null].filter(Boolean) : []))
  box.classList.toggle('closed_', now.state !== 'open')
  if (now.state !== 'open') { box.replaceChildren(...way(app)); return }
  const { judged, counts, library } = now.found, fatal = judged.filter(j => j.fatal).length, through = judged.length - fatal, { refused } = now.found, all = judged.length + refused.length, was = $('causeWork')?.open, counted = app.options.accepted?.includes(c.blow?.id)
  box.replaceChildren(...[
    el('h3', {}, 'One cause, two blows', el('em', { class: 'byAI wrote_' }, now.from === 'library' ? whoWrote(app) : now.from === 'model' ? 'Found by a model just now, judged by the engine' : `Written beforehand by ${c.model}, ${day(now.found.on)}; played now by the engine`)),
    el('p', { class: 'small' }, 'Two at once? One cause could bring both:'),
    el('p', { class: 'cause_' }, only(c.text)), fork(),
    el('div', { class: 'halves_' }, (now.events ?? c.events).map(e => half(app, e)).map(h => el('p', {}, el('b', {}, h.text), el('span', { class: 'note_' }, h.note), el('span', { class: 'most_' }, shorter(c, h))))),
    c.cause.proposal.later ? el('p', { class: 'small gap_' }, `The engine tried both at once, and the second one later. The worst for this company: ${days(c.cause.proposal.later)} later.`) : null,
    c.longest ? el('label', { class: 'lasts_', for: 'causeDays' }, el('span', {}, c.late ? 'If it is paid' : 'If it lasts'), el('output', { id: 'causeFor', for: 'causeDays' })) : null,
    c.longest && !(narrow() && showing) ? slider(app, c) : null,
    el('p', { class: 'verdict_', id: 'causeSays', role: 'status' }),
    c.beyond ? el('p', { class: 'small', id: 'causeBeyond' }, `It would have to last ${days(c.least)}: longer than the ${word(Math.round(c.beyond / 30.5))} months that the readers were asked about.`) : null,
    counted ? el('div', { class: 'ask1 owner_', id: 'causeAnswer' }, el('p', { class: 'q', id: 'causeCounted' }, countedSays(app, c)), often(app, c), el('div', { class: 'row' },
      el('button', { class: 'plain', id: 'causeYes', onclick: () => answer(app, c) }, 'Take it out of the 10,000 years'), others(1).length ? el('button', { class: 'plain', id: 'causeNext', onclick: () => open(app, others(1)[0]) }, 'See another cause') : null))
      // the questions of the models go in both directions («Do both ask for it?», «Do you have other rooms?»): what is answered is whether the cause could happen, never the question
      : el('div', { class: 'ask1 owner_', id: 'causeAnswer' }, el('p', { class: 'small' }, 'Could this happen to this company? To decide, think of this:'), el('p', { class: 'q' }, tidy(c.question)), el('div', { class: 'row two_' },
        el('button', { class: 'plain', id: 'causeYes', onclick: () => { c.before = app.result.years; answer(app, c) } }, 'It could happen here: count it in the 10,000 years'), el('button', { class: 'plain', id: 'causeNo', onclick: () => refuse(app, c) }, others(1).length ? 'Not here: another cause' : 'Not here'))),
    ...from_(c.source),
    c.help ? el('p', { class: 'small', id: 'causeHelp' }, el('strong', {}, 'The cheapest help we found: '), helpSays(typeof c.help === 'string' ? { text: c.help } : c.help)) : null,
    el('details', { class: 'all', id: 'causeWork', open: Boolean(was) }, el('summary', {}, library ? `The library of this trade: ${count(library.fatal)} of the ${count(library.played)} played ${library.fatal === 1 ? 'leaves' : 'leave'} it without cash` : counts ? `The AI wrote ${count(counts.written)} causes: ${counts.shown === 1 ? 'one is' : `${word(counts.shown)} are`} shown` : `The AI wrote ${count(all)}: ${count(fatal)} ${fatal === 1 ? 'leaves' : 'leave'} it without cash, ${count(through)} ${through === 1 ? 'does' : 'do'} not${refused.length ? `, ${count(refused.length)} refused` : ''}`), el('div', { class: 'in' },
      library ? el('p', {}, shelf(library), ` This one is of ${c.model}. `, app.causeStudy ? el('a', { href: app.causeStudy }, 'The whole test') : null) : counts ? el('p', {}, asked(counts), ` Shown: the ones with a public page behind them. This one is of ${c.model}, recorded on ${day(now.found.on)}. `, app.causeStudy ? el('a', { href: app.causeStudy }, 'The whole test') : null) : null,
      el('p', {}, library ? 'It was written for the trade, with «the largest customer» and «the main supplier» where you read names, and it does not know this company. It gave no figure that is used here: the days, the dates and the money are of the engine, played now.' : 'It got the pairs that the engine had found, with labels and no names, and looked for what could bring both. It gave no figure that is used here: the days, the dates and the money are of the engine, played now.'),
      counts || library ? null : [judged.map(j => el('p', {}, `${tidy(j.text).replace(/\.$/, '')}. `, el('strong', {}, j.fatal ? (j.least ? `Without cash from ${lasting(j, j.least)}.` : 'Without cash.') : 'It gets through.'))),
        refused.map(r => el('p', {}, r.text ? `«${tidy(withNames(app, r.text))}» ` : '', el('strong', {}, upper(`${WHY[r.reason] ?? 'it did not pass the checks'}.`))))].flat()))
  ].filter(Boolean))
  tell(app)
}
/** The causes that the owner has not refused, by their place: with `1`, without the one on the screen. */
const others = without => now.found.causes.map((_, i) => i).filter(i => !now.out.includes(i) && !(without && i === now.k))
/** It counts, or it stops counting: the years run again, and the page comes back here. */
function answer(app, c) { now.back = true; app.countCause(c.blow) }
/** One that could not happen here does not come back. After the last one it is said, and the year of the pair takes the chart again. */
function refuse(app, c) {
  now.out.push(now.found.causes.indexOf(c))
  const [k] = others()
  if (k !== undefined) { open(app, k); return }
  now.state = 'closed'; now.set = null; app.openSet(app.result.blows.sets[app.result.blows.main ?? 0]); $('cause')?.scrollIntoView({ block: 'center' })
}
/** How often it comes is our assumption: it is said, and whoever knows better writes it. */
function often(app, c) {
  const box = el('input', { type: 'number', id: 'causeOften', min: 1, max: 1000, step: 1, inputmode: 'numeric', 'aria-label': 'About once in how many years', onchange: e => { const n = Math.min(1000, Math.max(1, Math.round(+e.target.value) || 1)); c.blow = { ...c.blow, per_year: 1 / n }; c.said = true; now.back = true; app.recount(c.blow) } })
  box.value = Math.round(1 / c.blow.per_year)
  return el('p', { class: 'small often_' }, el('label', { for: 'causeOften' }, 'It comes about once in '), box, c.said ? ' years, you said.' : ' years. That is our assumption: as often as the rarer of its two blows comes by itself. Write yours if you know better.')
}
/** What the answer of the owner changed: the two counts of the years, before and now, never one without the other. */
function countedSays(app, c) {
  const { years } = app.result, was = c.before, say = y => `gets through ${count(y.got_through)} of the ${count(y.n)} years, and in ${count(y.all_paid)} it misses no payday`
  return `Counted. ${years ? `It ${say(years)}.` : 'Running the years again.'}${years && was && was !== years ? ` Without it: ${count(was.got_through)} and ${count(was.all_paid)}.` : ''}`
}
/** What is known of the link between the cause and its two blows: it happened to somebody, there is a rule, only a part is documented, or nobody has looked. */
const from_ = s => (!s ? [el('p', { class: 'small', id: 'causeFrom' }, 'Not checked: nobody has confirmed that one brings the other. Ask them.')]
  : [el('p', { class: 'small', id: 'causeFrom' }, el('strong', {}, { happened: 'It happened to others. ', rule: 'The rule that links them. ', partly: 'Partly documented. ' }[s.standing] ?? ''), [s.says, s.lasted, s.but].filter(Boolean).map(tidy).join(' '), ' ', [s, ...(s.also ?? [])].map((p, i) => [i ? ' · ' : '', el('a', { href: p.url, target: '_blank', rel: 'noopener' }, tidy(p.title))]).flat())])
/** How it was looked for, with what was left at each step: also the ones that are not shown. */
const asked = n => (n ? `We asked ${count(n.questions)} times, to three models: they wrote ${count(n.written)} causes. The engine played ${count(n.played)}, and ${n.fatal ? count(n.fatal) : 'none'} ${n.fatal === 1 ? 'leaves' : 'leave'} it without cash. ${n.believed_by_both ? upper(count(n.believed_by_both)) : 'None'} of these ${n.believed_by_both === 1 ? 'was' : 'were'} believed by two readers that did not know who wrote them.` : '')
/** Who wrote the library, and that it was before: the engine is what plays it now. */
const whoWrote = app => `Written beforehand by Claude Opus 5.6 and GPT-6.3 Astra; played now on ${app.example ? 'this' : 'your'} company by the engine`
/** What the library has for this trade, and what was left of it in this company. */
const shelf = n => !n.trade ? 'Nothing was written for this trade.' : `${upper(count(n.trade))} ${n.trade === 1 ? 'cause was' : 'causes were'} written for this trade and believed by two readers that did not know who wrote them${n.other ? `; ${count(n.other)} of these ${n.other === 1 ? 'is' : 'are'} for another kind of company` : ''}. ${n.played === 0 ? 'None is about two blows that empty the cash of this company together' : `${upper(count(n.played))} ${n.played === 1 ? 'is' : 'are'} about two blows that empty the cash of this company together. The engine played ${n.played === 1 ? 'it' : 'them'}, and ${n.fatal ? count(n.fatal) : 'none'} ${n.fatal === 1 ? 'leaves' : 'leave'} it without cash alone`}.`
/** The days, under the finger. On a phone it is beside the large number, and only there. */
function slider(app, c) {
  const at = el('input', { type: 'range', id: 'causeDays', min: 1, max: c.longest, step: 1, 'aria-label': c.late ? 'How many days late it is paid' : 'How many days it lasts', oninput: e => wish(app, +e.target.value) })
  at.value = now.days
  return el('div', { class: 'track' }, el('div', { class: 'zones', id: 'causeZones', 'aria-hidden': 'true' }), at)
}
/** The way in, or nothing. With an example, what was kept for it; with any other company, the library of its trade; and a model, when there is one to ask, only after what goes has been seen. */
function way(app) {
  const wait = ['finding', 'waiting', 'looking'].includes(now.state), lib = now.from === 'library', ready = now.found && now.from !== 'model', model = askModel(app), wrote = [...new Set((now.found?.causes ?? []).map(c => c.model).filter(Boolean))]
  // where one blow is enough, two at once are not the question: only a cause that was found is shown. An example always says what was found for it, also when it was nothing
  if (app.result.blows?.needed === 1 && !(app.example && app.isGiven()) && !model.length && (wait || (ready && !now.found.causes.length))) return []
  const head = el('h3', {}, 'Could one single thing bring two blows at once?', el('em', { class: 'byAI wrote_' }, lib ? whoWrote(app) : ready && wrote.length ? `Written beforehand by ${wrote.join(' and ')}, ${day(now.found.on)}; played now by the engine` : ready || wait ? 'Three AIs looked for it beforehand' : 'An AI can look for it'))
  if (wait) return [head, el('p', { class: 'small pending', id: 'causeWait' }, lib ? `The engine is playing them${now.played}` : 'The engine is judging what they proposed')]
  if (ready && now.found.causes.length && !others().length) return [head, el('p', { class: 'small', id: 'causesOver' }, now.out.length === 1 ? 'You said that the one we have could not happen here. It does not count.' : `You said that none of the ${word(now.out.length)} could happen here. None of them counts.`), el('button', { class: 'quiet', id: 'causesAgain', onclick: () => { now.out = []; open(app, 0) } }, 'See them again'), ...model]
  if (ready && now.found.causes.length) return [head, el('button', { class: 'plain found_', id: 'seeCause', onclick: () => open(app, others()[0]) }, lib ? 'See which one' : 'See what it found'), ...model]
  // the sentence, and how it was looked for one touch away: while the engine works the place is already as high, and nothing moves when it comes
  const fold = text => el('details', { class: 'all' }, el('summary', {}, 'How they were looked for'), el('div', { class: 'in' }, el('p', {}, text)))
  if (ready && lib && !now.found.pairs) return [head, el('p', { class: 'small', id: 'noCause' }, 'No two blows were found that empty its cash together, so there is nothing to look for.'), ...model]
  if (ready && (lib || now.found.none)) return [head, el('p', { class: 'small', id: 'noCause' }, lib ? 'None of the causes written for this trade would empty its cash by itself.' : now.found.none), fold(lib ? shelf(now.found.library) : asked(now.found.counts)), ...model]
  return model.length ? [head, ...model] : []
}
/** The button of a model, with what it would get. Without a model, nothing. */
function askModel(app) {
  const wrong = now.problem ? el('p', { class: 'problem', role: 'alert' }, now.problem) : null
  if (!askable(app) || (app.example && app.isGiven()) || !app.result.blows?.final || !app.result.library) return []
  if (now.state === 'asking') return [el('p', { class: 'small pending', id: 'causeWait' }, `The model is looking for it. If it does not answer in ${WAIT / 1000} seconds, nothing changes`)]
  if (!now.goes) return [el('button', { class: 'plain', id: 'lookCause', onclick: () => show(app) }, 'Look for one in this company'), wrong].filter(Boolean)
  return [el('p', { class: 'small' }, askable(app).kind === 'hosted' ? 'This is all that is sent to the hosted model: labels and sizes. No name, and not one word of yours.' : 'This is all that is sent to your model: labels and sizes. No name, and not one word of yours.'), el('pre', { id: 'causeGoes' }, now.goes),
    el('div', { class: 'row' }, el('button', { class: 'plain', id: 'sendCause', onclick: () => look(app, true) }, 'Send it and look'), el('button', { class: 'quiet', onclick: () => { now.goes = ''; drawCause(app) } }, 'Do not send it'))]
}
const plain = app => ({ company: app.company, context: app.context, options: app.question().options })
const from = app => ({ blows: { sets: app.result.blows.sets.map(({ blows }) => ({ blows })) }, library: app.result.library })
/** An example: its answers wait for the last pairs of the engine, the ones that the model was asked about. */
async function kept(app) { const mine = now, has = await askAI('whatWasRecorded', { example: app.example }).catch(() => null); if (now !== mine) return; if (has?.cause) { mine.from = 'kept'; mine.state = 'waiting' } else mine.state = 'closed'; if (app.step === 3) drawCause(app) }
/** Any other company: the causes that were written beforehand for its trade. Where there is no library, a changed example still has its own. */
async function written(app) {
  const mine = now, any = await askAI('hasLibrary', { company: app.company, context: app.context }).catch(() => 0)
  if (now !== mine) return
  if (!any) { if (app.example) kept(app); else { mine.state = 'closed'; if (app.step === 3) drawCause(app) } return }
  mine.from = 'library'; mine.state = 'waiting'; if (app.step === 3) drawCause(app)
}
async function show(app) {
  const mine = now; mine.problem = ''
  mine.goes = await askAI('whatCauseSends', { ...plain(app), from: from(app) }).catch(() => '')
  if (!mine.goes) mine.problem = 'It could not be prepared. Nothing was sent.'
  if (now === mine) drawCause(app)
}
/** The causes of this company. When a model does not answer, it is said, and the page stays as it was. */
async function look(app, live = false) {
  const mine = now
  mine.state = live ? 'asking' : 'looking'; if (live) drawCause(app)
  let late
  try {
    const asked = askAI('causes', { ...plain(app), from: from(app), ...(live ? { door: askable(app) } : mine.from === 'library' ? { library: true } : { example: app.example }) }, news => { mine.played = `: ${count(news.done)} so far`; if (now === mine && $('causeWait')) $('causeWait').textContent = `The engine is playing them${mine.played}` }), found = await (live ? Promise.race([asked, new Promise((_, no) => { late = setTimeout(() => no(new Error('no answer in time')), WAIT) })]) : asked)
    if (now !== mine) return
    // a model that found nothing does not take away what was there
    if (!live || found.causes.length) { mine.found = found; mine.out = []; if (live) mine.from = 'model' }
    mine.state = 'closed'; mine.goes = ''; mine.found?.causes.forEach(c => bar(app, c))
    if (live && found.causes.length) { open(app, 0); return }
    if (live) mine.problem = found.pairs ? 'It found none that leaves this company without cash. The page is as it was.' : 'The engine found no pair to ask about, so nothing was asked.'
  } catch (e) { console.warn(e); if (now !== mine) return; mine.state = 'closed'; mine.goes = ''; mine.problem = !live ? '' : `${/limit|free answers/i.test(e.message) ? 'The answers of today are used up' : 'The model did not answer'}. Nothing has changed here. The examples have one that was kept: try the haulier.` } finally { clearTimeout(late) }
  if (app.step === 3) drawCause(app)
}
/** What these days do, in words and in the bar. The hand is on the slider: nothing else is drawn again. */
function tell(app) {
  const c = now.found.causes[now.k], { set } = now, how = set ? outcomeOf(set) : '', short = set?.hole?.dates?.first_short, early = c.bar?.zones.some((z, i, all) => z.how === 'out' && i < all.length - 1), from = c.least && now.days < c.least ? ` From ${lasting(c, c.least)}${early ? ' on, cash always runs out; at some shorter lengths it already does.' : ', cash runs out.'}` : ''
  if ($('causeFor')) $('causeFor').textContent = lasting(c, now.days)
  $('causeDays')?.setAttribute('aria-valuetext', lasting(c, now.days))
  if (now.events) document.querySelectorAll('#cause .most_').forEach((p, i) => { p.textContent = shorter(c, now.events[i]) })
  if ($('causeZones') && c.bar) $('causeZones').replaceChildren(...c.bar.zones.map(z => el('i', { class: z.how, style: { flex: `${z.days} 0 0` } })))
  if (!set || !$('causeSays')) return
  $('causeSays').replaceChildren(...(how === 'runs-out' ? [el('strong', { class: 'bad' }, `Cash runs out on ${tidy(set.ran_out_date)}.`), now.days === c.least && c.least > 1 ? ` ${c.late ? 'At' : 'With'} ${lasting(c, c.least - 1)}, it does not.` : c.least && now.days < c.least ? ` Not at every length near this one: from ${lasting(c, c.least)} on, always.` : ''] : how === 'gets-through' ? [el('strong', { class: 'good' }, 'It gets through.'), from] : [el('strong', {}, `It gets through, but misses a payday${short ? `: ${about(short.missing)} short on ${tidy(short.date)}` : ''}.`), from]))
}
async function open(app, k, to = 'cause') {
  const mine = now, c = mine.found.causes[k]
  await bar(app, c)                                                        // almost always there already: with it the chart has one scale for all its days
  if (now !== mine) return
  Object.assign(mine, { state: 'open', k, set: null, events: null, days: c.least ?? 0 })
  try { await last(app, mine.days, true) } catch (e) { if (!e.cancelled) console.warn(e); if (now === mine) { mine.state = 'closed'; drawCause(app) } return }
  if (now !== mine || mine.k !== k) return
  $('causeDays')?.focus({ preventScroll: true })                             // the arrows of the keyboard move the days at once
  if (!narrow() || to !== 'cause') $(to)?.scrollIntoView({ block: to === 'cause' ? 'start' : 'center', behavior: calm.matches ? 'auto' : 'smooth' })
}
/** Where the answer of this cause changes, worked out once, and before anybody asks. */
const bar = (app, c) => (c.longest ? c.working ??= askAI('causeZones', { ...plain(app), cause: c.cause }).then(b => { c.bar = b }, () => { c.working = null }) : null)
/** The finger goes faster than some computers: one number is played at a time, and after it the last one that was asked for. */
let busy = false, next = null
async function wish(app, n) {
  now.days = n; if ($('causeFor')) $('causeFor').textContent = lasting(now.found.causes[now.k], n)
  if (busy) { next = n; return }
  busy = true
  try { await last(app, n) } catch (e) { if (!e.cancelled) console.warn(e) } finally { busy = false }
  if (next !== null) { const n_ = next; next = null; if (now.state === 'open') wish(app, n_) }
}
/** The same cause for these days. The first time the year is played; while the hand moves, only its end is drawn. */
async function last(app, n, play = false) {
  const mine = now, c = mine.found.causes[mine.k], me = ++turn
  mine.days = n
  if ($('causeFor')) $('causeFor').textContent = lasting(c, n)
  const at = await askAI('causeDay', { ...plain(app), cause: c.cause, days: n })
  if (me !== turn || now !== mine) return
  const halves = at.events.map(e => half(app, e)), set = await app.core.oneCause(app.question(), { ...at, events: halves }, app.result.library.length)
  if (me !== turn || now !== mine || app.step !== 3) return
  set.cause = { late: c.late, says: c.longest ? lasting(c, n) : '', room: c.bar?.deepest ?? 0 }; mine.events = at.events; mine.set = set
  app.openCause(set, play); if (!play) tell(app)
}
