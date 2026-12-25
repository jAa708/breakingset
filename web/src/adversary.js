// A model proposes blows that only this company could suffer, and the engine judges each one in front of the person. What leaves it without
// cash is shown apart: it changes neither the figures nor the triangle until the person counts it in.
import { $, about, calm, count, date, el, list, lower, rich, tidy, upper } from './format.js'
import { askable, askAI, recordedFor, recordedWords, technical, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'

/** Why an idea was put aside before it was played, in plain words. */
export const WHY = {
  'no-pair': 'it is of a pair that the engine did not find', 'not-the-pair': 'it does not bring the two blows of its pair',
  'bad-shape': 'it was badly written', 'unknown-type': 'it is not a kind of event that the engine plays', 'no-like': 'this business does not have that', 'no-target': 'it does not say who', 'in-library': 'the list already has it', 'common-cause': 'any company could suffer it', 'not-about-it': 'it is not about this business',
  'says-figures': 'it gives figures that it cannot know', accuses: 'it accuses somebody', 'names-somebody': 'it names a real firm or authority', words: 'it is not one clear sentence', opposite: 'it says the opposite of what it plays', 'says-more': 'it tells more than what would be played', 'not-told': 'what would be played is not in the story',
  repeated: 'it is another one again', 'wrong-date': 'it cannot fall on the date that it tells', contained: 'one half already holds the other'
}
const fresh = () => ({ state: 'closed', tried: [], through: [], judged: 0, refused: [], reached: true, round: 0, problem: '', goes: '', kept: null })
let now = fresh(), of = null

export function drawAdversary(app) {
  const box = $('adversary')
  if (!box) return
  if (of !== app.company) {
    now = fresh(); of = app.company
    // without a model the examples still show this step, with ideas that were kept
    // (until they are here there is no button: it would open the door to connect a model, which is not what this example offers)
    const mine = now; mine.bringing = Boolean(app.example) && !askable(app)
    recordedFor(app).catch(() => null).then(kept => { mine.bringing = false; if (now === mine && now.state === 'closed') { if (kept?.blows) now.kept = kept; drawAdversary(app) } })
  }
  if (now.kept && askable(app) && now.state === 'closed') now.kept = null
  const out = [el('h3', {}, 'A reason nobody listed', now.kept ? el('em', {}, recordedWords(now.kept)) : now.state === 'running' ? el('em', {}, `round ${Math.max(1, now.round)} of 4`) : null)], another = text => !technical ? '' : el('button', { class: 'quiet', onclick: async () => { await chooseDoor(); if (askable(app)) { now = fresh(); drawAdversary(app) } } }, text)
  // with somebody's own company nothing disappears in silence: it is said what does not run here
  if (!askable(app) && !now.kept && !now.bringing && !technical && now.state === 'closed') { box.replaceChildren(el('h3', {}, 'A reason nobody listed'), el('p', { class: 'small', id: 'noIdeas' }, 'The model that proposes blows does not run in this page: here it works only for the six examples, with recorded answers.')); return }
  if (now.bringing && now.state === 'closed') out.push(el('p', { class: 'small pending', id: 'bringing' }, 'Bringing the ideas that were kept for this example'))
  else if (now.state === 'closed' || now.state === 'failed') {
    out.push(el('button', { class: 'plain', id: 'seek', onclick: async () => { if (!askable(app) && !now.kept) { await chooseDoor(); drawAdversary(app); return } run(app) } }, now.kept ? 'Judge its ideas now' : askable(app) ? 'Look for it' : 'Connect a model to look for one'),
      el('p', { class: 'small', style: { marginTop: '6px' } }, askable(app) ? whereItGoes('the kind of business and its country, how many people work in it, its sales of a month and its cash, what it buys, what kind of customers and suppliers it has with their shares and days, and how much it depends on its premises and its machines. No name travels', askable(app)) : now.kept ? [`An AI, ${now.kept.model}, was asked for blows that only this business could suffer. Its answers were kept on ${now.kept.on}; the engine judges them now, on this device. `, another('Connect a model')] : 'A model that knows this kind of business proposes; the engine judges.'),
      askable(app) ? el('details', { class: 'all', ontoggle: async e => { if (!e.target.open || now.goes) return; const mine = now; mine.goes = await askAI('whatGoes', { company: app.company, context: app.context, options: app.question().options }).catch(() => 'It could not be shown.'); if (now === mine) $('goes').textContent = mine.goes } }, el('summary', {}, 'See exactly what is sent'), el('pre', { id: 'goes' }, now.goes)) : null)
    if (now.problem) out.push(el('p', { class: 'problem' }, now.problem))
  }
  if (now.tried.length) out.push(el('p', { class: 'small' }, 'Size and days proposed by the AI, inside the range of the library. Judged by the engine.'), el('ul', { class: 'tries' }, now.tried.map(t => attempt(app, t))))
  if (now.state === 'running') out.push(el('p', { class: 'small pending', id: 'playing' }, now.kept ? `Playing the next recorded idea in the engine: ${count(now.tried.length + 1)}` : 'The model is writing the next ones'))
  if (now.state === 'done') {
    const broke = now.tried.filter(t => t.found.lethal).length, fold = (id, title, rows) => (rows.length ? el('details', { class: 'all', id }, el('summary', {}, title), el('div', { class: 'in' }, rows)) : null)
    out.push(el('p', { class: 'small', style: { marginTop: '8px' } }, broke ? 'They are not counted in the 10,000 years, nor among the pairs, unless you add them.' : 'None of its ideas leaves it without cash. This is the one that came closest.', ' ', now.kept ? another('Connect a model to look for others') : el('button', { class: 'quiet', onclick: () => run(app) }, 'Look again')),
      // what was seen while they were played does not go away, and what was refused can be read with its reason
      fold('ideasThrough', `${count(now.through.length)} that it gets through`, [el('ul', { class: 'tries' }, now.through.map(t => attempt(app, t)))]) ,
      fold('ideasRefused', `${count(now.refused.length)} refused, with the reason`, now.refused.map(r => el('p', {}, r.story ? `«${tidy(withNames(app, r.story))}» ` : '', el('strong', {}, upper(`${WHY[r.reason] ?? 'it did not pass the checks'}.`))))))
  }
  out.push(...years(app))
  // what somebody has opened stays open when the list is drawn again
  const open = [...box.querySelectorAll('details[open]')].map(d => d.id).filter(Boolean)
  box.replaceChildren(...out.filter(Boolean))
  for (const id of open) if ($(id)) $(id).open = true
}
/** The model never saw a name: only «C1» or «S2». Here they are the ones of the company. */
export const withNames = (app, text) => text.replace(/\b([CS])(\d+)\b/g, (all, kind, n) => { const k = (kind === 'C' ? app.company.customers : app.company.suppliers)[n - 1]; return k ? lower(k.name) : all })
/** Their worst years, to be played on the chart like the others. */
function years(app) {
  const p = app.result.proposed
  if (!p?.sets.length) return []
  // the pair that each idea tells of goes first: whoever has just read it finds it
  const has = (s, id) => s.blows.some(b => p.library[b].id === id || p.library[b].key === id), told_ = new Set(now.tried.filter(t => t.found.lethal && t.blows?.length).map(t => p.sets.find(s => s.blows.length === t.blows.length + t.found.lethal.with.length && t.blows.every(b => has(s, b.id)) && t.found.lethal.with.every(w => has(s, w.id)))).filter(Boolean))
  const sets = [...told_, ...p.sets.filter(s => !told_.has(s))].slice(0, Math.max(5, told_.size))
  return [el('div', { class: 'sets' }, sets.map(s => el('button', { class: `${s.hole.recovers === null ? '' : 'passes'} ${app.proposedSet === s ? 'sel' : ''}`, onclick: () => app.openSet(s, true) }, ...told(s.blows.map(b => p.library[b])), el('b', {}, about(s.hole.deepest)))))]
}

/** The blow of the list first and the one of the AI under it, apart: together they would read as one long list. */
function told(blows) {
  const mine = blows.filter(b => !b.proposed_by_ai), its = blows.filter(b => b.proposed_by_ai).map(b => `«${lower(b.name)}»`)
  return [mine.length ? el('span', {}, list(mine.map((b, i) => (i ? lower(b.name) : b.name))), el('small', {}, `with ${list(its)}, proposed by the AI`)) : el('span', {}, upper(list(blows.map(b => lower(b.name)))), el('small', {}, 'proposed by the AI'))]
}

function attempt(app, { found, blows }) {
  const p = found.proposal, lethal = found.lethal, known = blows?.length > 0 && blows.every(b => app.options.extra_blows?.some(x => x.id === b.id)), added = known && blows.every(b => app.options.accepted?.includes(b.id)), once = text => tidy(text).replace(/([\p{Ll},] )The (?=\p{Ll})/gu, '$1the ').replace(/\.?$/, '.')
  const named = w => { const k = app.result.library?.find(b => b.key === w.id); return k ? lower(k.name) : w.name }, others = lethal?.with.map(named).join(' and ')
  const verdict = lethal ? rich(found.sooner ? `**It runs out of cash on ${date(lethal.broke)}**, ${count(found.sooner)} days sooner than with no blow.` : others ? `Alone it gets through. Together with «${others}», **it runs out of cash on ${date(lethal.broke)}**.` : `**Runs out of cash on ${date(lethal.broke)}**, on its own.`) : [`It gets through, with ${about(Math.max(0, found.alone.min_room))} left on its worst day.`]
  return el('li', { class: lethal ? 'broke' : '' }, el('p', {}, once(p.fact.text)), el('p', { class: 'verdict' }, verdict), found.todo ? el('p', { class: 'small todo' }, el('strong', {}, 'What you can do: '), tidy(found.todo)) : null, p.fact.text !== p.story.text ? el('p', { class: 'small why' }, el('em', {}, 'The AI’s reason: '), once(p.story.text)) : null,
    found.plays?.length ? el('details', { class: 'all', open: false }, el('summary', {}, found.plays.length > 1 ? 'What the engine played: one linked idea, two effects' : 'What the engine played'), el('div', { class: 'in' }, found.plays.map(t => el('p', {}, tidy(t))))) : null,
    lethal && known ? el('button', { class: 'quiet', onclick: () => app.acceptBlows(blows.map(b => b.id)) }, added ? 'Take it out of the 10,000 years' : 'Count it in the 10,000 years') : null)
}

async function run(app) {
  const mine = now = { ...fresh(), state: 'running', kept: askable(app) ? null : now.kept }
  drawAdversary(app)
  const company = app.company, still = () => app.company === company && now === mine
  const add = found => { if (!mine.tried.some(t => t.found.proposal.id === found.proposal.id)) mine.tried.push({ found, blows: null }) }
  try {
    const { options } = app.question(), result = await askAI('adversary', { company, context: app.context, options, door: askable(app) ?? { kind: 'none' }, example: mine.kept ? app.example : undefined }, news => {
      if (!still()) return
      if (news.round) mine.round = news.round
      if (news.found) add(news.found)
      drawAdversary(app)
    })
    if (!still()) return
    // while it works every attempt is seen; at the end stay the ones worth keeping, the ones that leave it without cash on top
    const ended = result.found.map(found => ({ found, blows: result.blows[found.proposal.id] ?? null })).sort((a, b) => Boolean(b.found.lethal) - Boolean(a.found.lethal))
    mine.through = mine.tried.filter(t => !ended.some(e => e.found.proposal.id === t.found.proposal.id)); mine.tried = ended; mine.judged = result.judged; mine.refused = result.refused; mine.reached = result.reached; mine.rounds = result.rounds
    mine.state = result.rounds ? 'done' : 'failed'
    if (!result.rounds) mine.problem = 'The model did not answer. Try again or choose another one.'
    const lethal = mine.tried.filter(t => t.found.lethal && t.blows).flatMap(t => t.blows)
    drawAdversary(app)
    $('adversary')?.querySelector('.tries li')?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' })      // the verdict is what was asked for
    if (lethal.length) app.addFound(lethal)
  } catch (error) { console.warn(error); if (still()) { mine.state = 'failed'; mine.problem = 'It stopped before the end. Try again or choose another model.'; drawAdversary(app) } }
}
