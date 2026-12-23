// The adversary: a model proposes blows that only this company could suffer, the engine judges each one in front of the person.
// What breaks the company goes to the triangle, marked. It is not counted in the ten thousand years unless the person adds it.
import { $, about, count, date, el, lower, rich, tidy } from './format.js'
import { askAI, door, hasAI, whereItGoes } from './ai-port.js'
import { chooseDoor } from './doors.js'

const fresh = () => ({ state: 'closed', tried: [], round: 0, problem: '' })
let now = fresh(), of = null

export function drawAdversary(app) {
  const box = $('adversary')
  if (!box) return
  if (of !== app.company) { now = fresh(); of = app.company }
  const start = () => run(app), line = el('p', { class: 'small', style: { marginTop: '6px' } })
  const out = [el('h3', {}, 'A blow nobody listed', now.state === 'running' ? el('em', {}, `round ${Math.max(1, now.round)} of 4`) : null)]
  if (now.state === 'closed' || now.state === 'failed') {
    line.append(hasAI() ? whereItGoes('the figures and names of this company') : 'A model that knows this kind of business proposes; the engine judges. ')
    out.push(el('button', { class: 'plain', id: 'seek', onclick: async () => { if (!hasAI()) { await chooseDoor(); drawAdversary(app); if (!hasAI()) return } else start() } }, hasAI() ? 'Look for it' : 'Look for a blow nobody listed'), line)
    if (now.problem) out.push(el('p', { class: 'problem' }, now.problem))
  }
  if (now.tried.length) out.push(el('ul', { class: 'tries' }, now.tried.map(t => attempt(app, t))))
  if (now.state === 'running') out.push(el('p', { class: 'small pending' }, 'Thinking of the next ones'))
  if (now.state === 'done') {
    const broke = now.tried.filter(t => t.found.lethal).length
    out.push(el('p', { class: 'small', style: { marginTop: '8px' } }, broke ? `${count(broke)} of ${count(now.tried.length)} broke it. They are in the triangle, marked, and are not counted in the 10,000 years.` : `It got through all ${count(now.tried.length)}.`, ' ', el('button', { class: 'quiet', onclick: start }, 'Look again')))
  }
  box.replaceChildren(...out)
}

function attempt(app, { found, blow }) {
  const p = found.proposal, lethal = found.lethal, added = app.options.accepted?.includes(blow?.id)
  const named = w => { const k = app.result.library?.find(b => b.key === w.id); return k ? lower(k.name) : w.name }, others = lethal?.with.map(named).join(' and ')
  const verdict = lethal ? rich(`**Runs out on ${date(lethal.broke)}**${others ? `, together with «${others}»` : ', on its own'}.`) : [`It gets through, with ${about(Math.max(0, found.alone.min_room))} left on its worst day.`]
  return el('li', { class: lethal ? 'broke' : '' }, el('p', {}, tidy(p.story.text).replace(/\.?$/, '.')), el('p', { class: 'verdict' }, verdict),
    el('p', { class: 'aside' }, 'Proposed by the AI, judged by the engine.', lethal && blow ? [' ', el('button', { class: 'quiet', onclick: () => app.acceptBlow(blow.id) }, added ? 'Take it out of the 10,000 years' : 'Count it in the 10,000 years')] : ''))
}

async function run(app) {
  now = { ...fresh(), state: 'running' }
  drawAdversary(app)
  const company = app.company, still = () => app.company === company
  const add = found => { if (still() && !now.tried.some(t => t.found.proposal.id === found.proposal.id)) now.tried.push({ found, blow: null }) }
  try {
    const result = await askAI('adversary', { company, context: app.context, door: { ...door } }, news => {
      if (!still()) return
      if (news.round) now.round = news.round
      if (news.found) add(news.found)
      drawAdversary(app)
    })
    if (!still()) return
    result.found.forEach(add)
    for (const t of now.tried) t.blow = result.blows[t.found.proposal.id] ?? null
    now.state = result.rounds ? 'done' : 'failed'
    if (!result.rounds) now.problem = 'The model did not answer. Try again or choose another one.'
    const lethal = now.tried.filter(t => t.found.lethal && t.blow).map(t => t.blow)
    drawAdversary(app)
    if (lethal.length) app.addBlows(lethal)
  } catch (error) { if (still()) { now.state = 'failed'; now.problem = 'It stopped: ' + error.message; drawAdversary(app) } }
}
