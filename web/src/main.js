// Holds the state of the page and moves between its five steps. Calculations live in the core, drawing in scope.js, words in each step.
import { $, about, calm, count, date, el, lower, money, monthOfDay, narrow, rich, setUnits, tidy } from './format.js'
import { Core } from './core-port.js'
import { Scope } from './scope.js'
import { drawCompany, drawGrowth, originWords, refreshCompany } from './company.js'
import { drawResult, yearAsSet } from './result.js'
import { aloneAsPlayed, averageAsPlayed, drawBlows, inPlan, keysOf, progress, lightStory, setAsPlayed, tellSet } from './blows.js'
import { drawAdversary } from './adversary.js'
import { drawCause } from './cause.js'
import { canRead } from './ai-port.js'
import { drawProtect, goTo, planFor, refreshProtect } from './protect.js'
import { CAUSE_STUDY, KNOWN, PROOF_DIAL, PROOF_NOTE, drawProof, drawProofChart } from './proof.js'
import * as dials from './dials.js'
import { shareOf } from './limits.js'
import { LinkProblem, companyFromLink, isExample, linkOf } from './link.js'

const SWEEP = 4600                                           // milliseconds that the year takes to be lived on the chart
const PLAY = 3600

const nothing = () => ({ bridged: false, result: {}, set: null, alone: null, proposedSet: null, proposedIn: null, single: null, plan: null, marked: false, touched: false, budget: 0, now: null, rough: null, plansDone: 0, looking: { pairs: 0, plans: 0 }, withPlan: false })
const app = {
  core: new Core(), scope: null,
  example: null, about: null, company: null, context: {}, origins: null, history: undefined, growth: null, own: null, touch: null, skipped: [],
  options: {},                                               // edits: blows changed by hand · extra_blows, accepted: those of the AI · crisis, regain: switches
  run: null, average: null,                                  // the company as it is simulated, with what the core filled in, and its normal year
  checks: [],                                                // contradictions in what was given; a blocking one stops everything until it is settled
  state: 'idle', step: 1, changed: false, notice: '', typing: false, invented: null, ...nothing()
}
window.app = app                                             // for the tests

/** The one place where a question is put together: the same for every calculation, or two parts of the page would speak of two companies. */
app.question = () => {
  const { edits, extra_blows = [], accepted = [], crisis, regain } = app.options, taken = extra_blows.filter(b => accepted.includes(b.id))
  const options = { ...(edits && { edits }), ...(taken.length && { extra_blows: taken }), ...(crisis && { crisis }), ...(regain && { regain }), ...(app.history && { history: app.history }), ...(app.about?.focus && !app.changed && { focus: app.about.focus }), 
    // which figures nobody gave: a story that rests on one of them says so
    ...(app.origins && !app.example && { guessed: Object.entries(app.origins).filter(([, o]) => o?.from === 'typical').map(([path]) => path) }) }
  return { company: app.company, context: app.context, options }
}
app.blocked = () => [...app.checks.filter(c => c.blocking), ...(app.growth?.rises && !app.options.season ? [{ id: 'growth', blocking: true }] : [])]

// ---- which company ---------------------------------------------------------------------------------------------

let late = 0
app.choose = async source => {
  app.core.stop()                                            // whatever was being computed is of no use
  Object.assign(app, nothing(), {
    example: source.own ? null : source.id, company: structuredClone(source.company), context: structuredClone(source.context ?? {}), origins: source.origins ? { ...source.origins } : null,
    history: source.history ? structuredClone(source.history) : undefined, about: source.about ?? null, options: source.options ? structuredClone(source.options) : {}, checks: source.checks ?? [], run: null, average: null, state: 'idle', changed: false, notice: '', typing: false, growth: null, reading_: null, touch: null, skipped: source.own ? app.skipped : [], invented: source.invented ?? null
  })
  app.scope.empty = false; app.form = null; $('marked').hidden = true
  // shares as the engine uses them: parts of what all of them buy
  for (const [k, part] of app.company.customers.map(k => [k, shareOf(app.company, k)])) k.share = part
  setUnits(app.company, app.context, !app.example)
  $('invented').hidden = !(app.example || app.invented)
  app.scope.begin(); app.scope.set = null; app.scope.average = null; app.scope.play = 1
  $('slider')?.remove()
  // drawn once, with its normal year, which takes some hundredths of a second: nothing is written twice, and the result of one company is never beside the name of another
  // (who is quicker than that and already runs it sees the new company beside its run)
  let drawn = false
  const show = () => { if (drawn) return; drawn = true; clearTimeout(late); setState('idle'); go(1, true); app.redrawCompany(); app.scope.draw(); words() }
  clearTimeout(late); late = setTimeout(() => { if (app.state === 'idle') show(); else app.redrawCompany() }, 250)
  if (app.history) await readGrowth()
  await normalYear(true, show)
}
/** Somebody is going to write a company: from here on nothing of the one before is on the screen, and the large button runs what is written. */
app.blank = () => {
  if (app.typing) return
  app.from = app.example ? app.core.examples.find(x => x.id === app.example) : app.own
  clearTimeout(late); yearTurn++; app.turn = (app.turn ?? 0) + 1; app.core.stop(); stop()
  Object.assign(app, nothing(), { run: null, average: null, notice: '', typing: true })
  app.scope.begin(); Object.assign(app.scope, { set: null, average: null, hover: null, empty: true })
  $('invented').hidden = true
  setState('idle'); go(1)
}
/** Out of the form without using it. */
app.leave = () => app.choose(app.from ?? app.core.examples[0])
app.redrawCompany = () => { drawCompany(app); if (!app.example) import('./own.js').then(own => own.drawQuestion(app)) }
app.tellOrigin = (name, value, origin, problem) => {
  const line = $('origin')
  if (!line) return
  line.classList.toggle('problem', Boolean(problem))
  if (!name) line.replaceChildren(narrow() ? 'Tap any number and write yours.' : 'Click any number and write yours, or drag it.', app.example ? '' : ' Dots under a number: nobody gave it, it is our guess. Please correct it.')
  else line.replaceChildren(el('strong', {}, `${name}: ${value}. `), problem ?? originWords(origin, Boolean(app.example)))
}

let yearTurn = 0
async function normalYear(entrance, show = () => {}) {
  const turn = ++yearTurn, first = !app.run
  if (app.blocked().length) { show(); app.scope.play = 1; app.scope.draw(); words(); return }      // what does not add up is settled before anything is computed
  const said = await app.core.average(app.question()).catch(error => ({ error }))
  if (turn !== yearTurn || app.state !== 'idle') return
  if (said.error) { show(); fail(said.error); return }
  app.run = said.start; app.average = said.average; app.result.average = said.average
  app.notice = ''
  show()
  app.scope.setAverage(said.average)
  if (first) app.redrawCompany(); else refreshCompany(app)
  words()
  if (entrance && !calm.matches) animate(1000, t => { if (turn !== yearTurn || app.state !== 'idle') return false; app.scope.play = t; app.scope.draw() })
  else { app.scope.play = 1; app.scope.draw() }
}

// ---- something changes ---------------------------------------------------------------------------------------------

let busy = false, again = null
app.edited = (done, path, value) => {
  app.changed = !asGiven()
  if (!app.example) {
    if (path) import('./own.js').then(own => own.remember(path, value))
    app.keep()
  }
  refreshCompany(app)
  if (app.state === 'idle') { normalYear(false); return }
  if (done) { again = null; fresh(false); return }
  again = quick
  if (!busy) spin()
}
/** «My company» is what is on the screen, not what it was when it was read. */
/** An example that is as it was at the start is not «changed», however many things were tried in between. */
const asGiven = (counted = false) => {
  const e = app.example && app.core.examples.find(x => x.id === app.example)
  if (!e) return false
  const c = structuredClone(e.company), { edits, accepted, crisis, regain } = app.options; c.customers.map(k => [k, shareOf(c, k)]).forEach(([k, part]) => { k.share = part })
  return !edits && (counted || !accepted?.length) && !crisis && !regain && !app.history && JSON.stringify(c) === JSON.stringify(app.company) && JSON.stringify(e.context ?? {}) === JSON.stringify(app.context)
}
/** The same, also when one more blow was counted: its figures are still the ones that the models saw. */
app.isGiven = () => asGiven(true)
app.keep = () => { if (app.own && !app.example) app.own = { ...app.own, company: structuredClone(app.company), context: structuredClone(app.context), origins: app.origins, history: app.history, options: structuredClone(app.options), checks: app.checks } }
async function spin() {
  busy = true
  while (again) { const next = again; again = null; await next() }
  busy = false
}
/** While the hand moves: the normal year and six hundred years. */
async function quick() {
  if (app.blocked().length) return
  forget()
  let first = true
  await app.core.quick(app.question(), p => {
    if (p.kind === 'start') { app.run = p; app.result.library = p.library; app.result.settings = p.settings }
    if (p.kind === 'average') { app.result.average = app.average = p.average; app.scope.average = p.average; refreshCompany(app) }
    if (p.kind !== 'years-chunk') return
    if (first) { app.scope.begin(false); first = false }
    app.scope.add(p.chunk, app.result.settings.points, app.result.settings.step, p.chunk.total)
    app.scope.head = 1; app.rough = dials.ofHundred(p.chunk.got_through, p.chunk.done)
    app.scope.draw(); words()
  })
}
/** What was known of the company before the change is no longer true. */
function forget() {
  const { library, settings, average } = app.result
  Object.assign(app, nothing(), { result: { library, settings, average } })
  app.scope.set = null; app.scope.plan = null; app.scope.said = null
  $('slider')?.closest('.curve')?.remove()
}
/** A switch or a blow changed: { crisis }, { regain }, … `undefined` puts it back as it was. */
app.change = change => { app.options = { ...app.options, ...change }; app.changed = !asGiven(); app.keep(); if (app.state === 'idle') normalYear(false); else fresh(false) }
/** Twelve months that rise can be a season or a company that grows, and this page only knows how to live a season: nothing runs until somebody says that it is one.
 *  That word travels with the company, in its options, and is not for the core. */
const readGrowth = async () => { if (app.history) app.growthOf ??= (await import('../core/guesses.js')).growthOf; app.growth = app.history ? app.growthOf(app.history, app.company) : null }
app.isSeason = () => { app.options = { ...app.options, season: true }; app.keep(); drawGrowth(app); if (app.state === 'idle') { words(); normalYear(false) } else fresh(false) }
app.useHistory = async history => {
  app.history = history; app.options = { ...app.options, season: undefined }; await readGrowth()
  app.changed = true; app.origins = { ...app.origins, revenue_per_day: history ? { from: 'history', months: history.values.length } : app.origins?.revenue_per_day }; app.keep(); drawGrowth(app)
  if (app.state === 'idle') { normalYear(false); words() } else fresh(false)
}
app.editBlow = (blow, change) => {
  const edits = { ...app.options.edits }
  if (change) edits[blow.key] = { ...edits[blow.key], ...change }; else delete edits[blow.key]
  app.change({ edits: Object.keys(edits).length ? edits : undefined })
}

// ---- the ten thousand years ------------------------------------------------------------------------------------------

app.start = () => fresh(true)
/** The result again, in its place: an answer does what a corrected number does. */
app.renew = () => fresh(false)

/** Everything again. `sweep`: the year is lived in front of the person; without it the new result takes the place of the old. */
async function fresh(sweep) {
  if (app.typing) return
  if (app.blocked().length) {
    // the result that was on the screen is of the company before the question: it does not stay behind it
    if (app.state !== 'idle') { app.core.stop(); app.turn = (app.turn ?? 0) + 1; stop(); forget(); app.average = null; app.scope.begin(); app.scope.average = null; app.scope.play = 1; setState('idle') }
    go(1); refreshCompany(app); app.scope.draw(); words(); return
  }
  const { scope } = app, t0 = performance.now(), turn = (app.turn = (app.turn ?? 0) + 1), mine = () => turn === app.turn, time = k => { app.ms[k] = Math.round(performance.now() - t0) }
  forget()
  app.notice = ''
  app.ms = {}
  if (sweep) { scope.begin(); scope.head = 0; setState('run'); go(2, true); scope.draw() } else setState('done')
  panels(); words()
  let swept = !sweep, started = 0
  // pressed before the sales are here, on a slow line: it says what it is waiting for
  const waiting = () => { if (mine() && !started && app.core.arrived !== undefined) { scope.waiting = app.core.arrived; scope.drawInk() } }, late = sweep && setTimeout(() => { if (mine() && !started) { app.core.onArrive = waiting; waiting() } }, 300)
  const live = () => {
    started = performance.now(); time('first'); clearTimeout(late); scope.waiting = null; app.core.onArrive = null
    if (calm.matches) { scope.head = 1; swept = true; return }
    let last = 0
    animate(SWEEP, t => {
      if (!mine()) return false
      const lived = scope.lived
      scope.head = t
      const edge = Math.floor(t * scope.g.cw)
      scope.paintCloud(lived === app.paintedLines ? Math.max(0, last - 18) : 0, Math.min(scope.g.cw, edge + 1))
      app.paintedLines = lived; last = edge
      scope.drawInk(); words()
    }, 'linear').then(ok => { if (ok && mine()) { swept = true; settle() } })
  }
  const settle = () => { if (swept && app.result.years && mine()) { scope.head = 1; setState('done'); panels(); words(); scope.draw() } }
  try {
    await app.core.run(app.question(), p => {
      if (!mine()) return
      const { result } = app
      switch (p.kind) {
        case 'start': app.run = p; result.library = p.library; result.settings = p.settings; result.left_out = p.left_out; result.filled = p.filled; break
        case 'average': result.average = app.average = p.average; scope.average = p.average; refreshCompany(app); panels(); break
        case 'years-chunk':
          if (!sweep) break
          scope.add(p.chunk, result.settings.points, result.settings.step, p.chunk.total)
          if (!started) live()
          break
        case 'years':
          result.years = p.years; app.rough = null; time('years')
          if (!sweep) { scope.begin(); scope.add({ money: p.years.money, ran_out: p.years.ran_out, count: p.years.n }, result.settings.points, result.settings.step, p.years.n); scope.head = 1 }
          scope.finish(p.years, result.settings); scope.said = p.years.of_100
          scope.worstMonth = worstMonth(scope.falls)
          if (sweep) { if (swept) settle() } else settle()
          break
        case 'range': result.range = p.range; time('range'); panels(2); words(); break
        // it comes twice: soon, with its years and without its counts; and after every pair was tried on every date. What the person was looking at stays
        case 'blows': {
          const was = result.blows?.sets[app.set], key = was && was !== result.blows.sets[result.blows.main] ? keysOf(result.library, was) : null, same = key ? p.blows.sets.findIndex(s => keysOf(result.library, s) === key) : -1
          result.blows = p.blows; time(p.blows.final ? 'blows' : 'blows_soon'); app.looking.pairs = p.blows.final ? 1 : 0
          app.set = same >= 0 ? same : p.blows.main; app.alone = app.set === null ? weakest(p.blows) : null
          if (app.step === 3 && !app.proposedSet && app.state === 'done') { stop(); app.now = null; app.scope.set = null }
          panels(3); panels(2); words(); break
        }
        case 'looking': app.looking[p.what] = p.done / p.total; for (const node of document.querySelectorAll(`[data-looking=${p.what}] i`)) node.style.width = `${Math.round(100 * p.done / p.total)}%`; break
        case 'counts': result.counts = p.counts; panels(3); break
        case 'remedy': result.remedy = p.for_main; break
        case 'first-step': result.first = p.first_step; panels(4); break
        case 'plans-working': app.plansDone = p.done / p.total; if ($('plansBar')) $('plansBar').style.flexBasis = app.plansDone * 100 + '%'; break
        case 'plans': {
          // the second round brings the counts of the same plans: they stay the same objects, with their light and their place on the slider
          const of = plan => plan.items.map(x => x.protection + x.level).join(), old = new Map((result.plans?.plans ?? []).map(x => [of(x), x])), soon = !result.plans
          p.plans.plans = p.plans.plans.map(x => (old.has(of(x)) ? Object.assign(old.get(of(x)), x) : x))
          result.plans = p.plans; time(p.plans.final ? 'plans' : 'plans_soon'); app.looking.plans = p.plans.final ? 1 : 0
          if (p.plans.final && $('bought')) $('bought').plan = null
          panels(4); words(); if (soon) prepare(turn); else firstLook(); break
        }
        case 'why': result.why = p.why; time('why'); panels(2); panels(3); break
      }
      reportReady()
    })
    if (mine()) { time('whole'); if (app.options.extra_blows?.length) app.tryProposed() }      // after everything: a worker leaves what it is doing for a new question
  } catch (error) { if (mine()) fail(error) }
}
/** When no set breaks it: the blow that leaves least, if one leaves less than the others. */
const weakest = blows => (blows.needed === 0 ? null : blows.alone.filter(a => a.money.length && !a.breaks).sort((a, b) => a.lowest - b.lowest)[0] ?? null)
/** Everything that the report speaks of is there. */
const ready = () => app.state === 'done' && ['average', 'years', 'blows', 'plans', 'why'].every(k => app.result[k]) && app.result.blows.final !== false && app.result.plans.final !== false
/** The month of the day on which most years run out: the day that the chart writes. */
function worstMonth(falls) { const most = Math.max(...falls); return most ? monthOfDay(falls.indexOf(most)) : null }

function fail(error) {
  console.warn(error)
  app.core.stop(); app.turn = (app.turn ?? 0) + 1          // half a result is not a result: what was still on its way is dropped
  forget(); app.scope.begin()
  const said = String(error.message).replace(/^\w*Error: /, '')
  app.notice = /^[A-Z][^{}<>_]{8,160}\.$/.test(said) ? said : /Invalid|Expected|Missing|total|RangeError|TypeError/.test(said) ? `One of the numbers cannot be simulated (${said.slice(0, 90)}). Look at the last one you changed.` : 'The calculation stopped. Load the page again.'
  setState('idle'); go(1, true); words()
}

/** Nobody is dragging yet: the light of every plan is drawn in advance, so that the slider answers at once. */
async function prepare(turn) {
  while (app.state !== 'done' && turn === app.turn) await pause(120)
  if (turn !== app.turn || !app.scope.cloud || !app.result.plans) return
  app.scope.scalePlans(app.result.plans.plans)
  if (app.step === 4) app.scope.draw()
  fillYears(); firstLook()
  for (const plan of app.result.plans.plans) {
    if (turn !== app.turn || !app.scope.cloud) return
    app.scope.lightOf(plan)
    await pause(12)
  }
}
const pause = ms => new Promise(ok => setTimeout(ok, ms))

// ---- the blows of the AI: tried apart, so that they never change what was found without them -----------------------------------

app.addFound = blows => {
  const old = app.options.extra_blows ?? [], next = [...old.filter(b => app.options.accepted?.includes(b.id)), ...blows]
  app.options = { ...app.options, extra_blows: next.filter((b, i) => next.findIndex(x => x.id === b.id) === i) }   // the id comes from what the blow is: the same id is the same blow
  app.keep()
  if (app.result.why && app.result.plans) app.tryProposed()                                  // else the run that is going does it at its end
}
app.tryProposed = async () => {
  const turn = app.turn, company = app.company, still = () => turn === app.turn && company === app.company, all = app.options.extra_blows
  let found = null, blows = all
  try { found = await app.core.proposed(app.question(), blows) }
  catch {                                                  // one that the core cannot run does not take the others with it: it is found and left out
    const good = []
    for (const b of all) if (still() && await app.core.proposed(app.question(), [b]).then(Boolean, () => false)) good.push(b)
    if (!still()) return
    app.options = { ...app.options, extra_blows: blows = good }; app.keep()
    found = good.length ? await app.core.proposed(app.question(), good).catch(() => null) : null
    if (app.step === 3) drawAdversary(app)
  }
  if (!found || !still()) return
  app.result.proposed = { library: found.library, sets: found.blows.sets.filter(s => s.blows.some(b => found.library[b].proposed_by_ai && !app.options.accepted?.includes(found.library[b].id))) }
  panels(3)
}
/** The same blow, with how often the owner says that it comes. */
app.recount = blow => app.change({ extra_blows: (app.options.extra_blows ?? []).map(b => (b.id === blow.id ? blow : b)) })
/** A cause that the owner knows to be possible: it counts like any other blow, or it stops counting. */
app.countCause = blow => {
  const { extra_blows = [], accepted = [] } = app.options, others = extra_blows.filter(b => b.id !== blow.id), on = accepted.includes(blow.id)
  app.change(on ? { extra_blows: others, accepted: accepted.filter(id => id !== blow.id) } : { extra_blows: [...others, blow], accepted: [...accepted, blow.id] })
}
app.acceptBlows = ids => { const now = app.options.accepted ?? [], all = ids.every(id => now.includes(id)); app.change({ accepted: all ? now.filter(x => !ids.includes(x)) : [...new Set([...now, ...ids])] }) }

// ---- choices inside a step ----------------------------------------------------------------------------------------------

app.openSet = (set, byHand) => {
  app.set = null; app.alone = null; app.now = null; app.proposedSet = null; app.bridged = false
  if (app.result.blows.sets.includes(set)) app.set = app.result.blows.sets.indexOf(set); else { app.proposedSet = set; app.proposedIn = app.result.proposed.library }   // a second search brings another library
  drawBlows(app); playSet(); words()
  if (byHand && narrow()) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })
}
/** One cause on the chart. Its two halves are not in any list: their names come with it. */
app.openCause = (set, play_) => {
  app.set = null; app.alone = null; app.now = null; app.bridged = false; app.proposedSet = set; app.withPlan = false      // it is played on the company as it is today, and the page says so
  app.proposedIn = [...app.result.library]; set.names.forEach((name, i) => { app.proposedIn[set.first + i] = { name, key: `ai_cause_${i}` } })
  if (play_) { drawBlows(app); playSet(); if (narrow()) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) } else { stop(); app.scope.set = setAsPlayed(app, set); app.scope.play = 1; app.scope.draw(); after() }
  words()
}
app.openAlone = a => { app.alone = a; app.set = null; app.proposedSet = null; app.now = null; drawBlows(app); playSet(); words() }
/** The set on the screen and the library in which its blows are positions. */
app.shown = () => (app.proposedSet ? { set: app.proposedSet, library: app.proposedIn } : { set: app.result.blows?.sets[app.set] ?? null, library: app.result.library })
/** The hole of the year on the screen, filled with the money it needs and only for the days it needs it. */
app.fill = () => {
  const { set } = app.shown()
  if (!set?.bridge) return
  if (app.step !== 3) go(3)
  app.bridged = true; app.now = null
  words(); play(setAsPlayed(app, set), Math.max(0, set.hole.from / 365 - .04))
}
$('fill').onclick = () => app.fill()
async function playSet() {
  app.bridged = false
  const { set } = app.shown(), { blows, average } = app.result
  if (!set) {
    if (blows?.needed === 0 && average?.ran_out != null) play(averageAsPlayed(average), 0)
    else if (app.alone) play(aloneAsPlayed(app, app.alone), Math.max(0, app.alone.start / 365 - .07))
    else { app.scope.set = null; app.scope.draw() }
    return
  }
  const from = Math.max(0, set.events[0].day / 365 - .07)
  if (!inPlan(app) || app.proposedSet) { play(setAsPlayed(app, set), from); return }
  // with a plan, this very set on these very days is simulated again: the table of pairs may hold other days
  const mine = ++playing, now = await app.core.oneSet(app.question(), set.events, app.plan).catch(() => null)
  if (!now || mine !== playing || app.step !== 3) return
  app.now = now
  drawBlows(app); words(); play(setAsPlayed(app, now), from)
}
/** Step 3 as the company is today, or with the plan of step 4: the person says which. */
app.lookWith = on => { app.withPlan = on; app.now = null; if (on && app.proposedSet?.cause) { app.proposedSet = null; app.set = app.result.blows.main ?? 0 } if (app.step !== 3) { go(3); return } drawBlows(app); words(); playSet() }
app.lookAt = k => {
  app.single = k
  drawResult(app); words()
  if (k === null) { stop(); app.scope.set = null; app.scope.draw(); return }
  play(yearAsSet(app, k), 0)
}
let playing = 0
const stop = () => { playing++; $('again').hidden = $('fill').hidden = true }
/** At the end of a year: play it again, and close its hole if there is a way. */
const after = () => { $('again').hidden = false; $('fill').hidden = !(app.step === 3 && !app.bridged && !app.now && app.shown().set?.bridge && !(narrow() && app.shown().set.cause)) }
function play(shape, from) {
  const mine = ++playing, { scope } = app
  scope.set = shape; $('again').hidden = $('fill').hidden = true
  const at = t => { scope.play = t; scope.draw(); lightStory(t * 364) }
  if (calm.matches) { at(1); after(); return }
  animate(PLAY * (1 - from), t => { if (mine !== playing) return false; at(from + (1 - from) * t) }, 'linear').then(ok => { if (ok && mine === playing) after() })
}
$('again').onclick = () => { const s = app.scope.set; if (s) play(s, Math.max(0, (s.blows[0]?.day ?? 0) / 365 - .07)) }

/** The slider: the plan that gets most years through with this much money. */
app.spend = budget => {
  const t0 = performance.now(), { plans } = app.result.plans
  app.budget = budget; app.marked = false; app.touched = true
  use(plans[planFor(app.result.plans, budget)])
  app.ms.slider = Math.max(app.ms.slider ?? 0, performance.now() - t0)
}
/** A plan that the person puts together, one tick after another. The last tick is the one that counts. */
let picking = 0
app.pick = async items => {
  const mine = ++picking, turn = app.turn
  if (!items.length) { app.spend(0); refreshProtect(app); return }
  $('p4').classList.add('trying')
  const plan = await app.core.planOf(app.question(), items).catch(e => { console.warn(e); return null })
  if (mine !== picking || turn !== app.turn) return
  $('p4').classList.remove('trying')
  if (!plan) { tell('That plan could not be tried. The one before is still here.'); refreshProtect(app); return }
  app.touched = true; app.usePlan(plan)
}
/** A plan chosen for another reason than the years: it is shown apart, and the slider stays where it was. */
app.usePlan = plan => { app.marked = true; use(plan) }
function use(plan, sweep = false) {
  if (plan !== (app.plan ?? app.result.plans.plans[0])) {
    app.plan = plan; app.now = null; app.scope.said = plan.of_100; app.scope.setPlan(plan, sweep)
    if (sweep && !calm.matches) app.scope.sweep(1500, words); else { words(); app.scope.drawInk() }
  }
  refreshProtect(app)
  fillYears()
}
/** Goes to a step of the slider and the year is lived again with it. */
app.live = plan => { app.budget = plan.money; app.marked = false; use(plan, true) }

/** The first time that step 4 opens, the years come back by themselves. When a bridge goes first the slider waits at zero: the bridge is the answer. */
async function firstLook() {
  const { plans } = app.result, turn = app.turn
  if (app.looked === turn || app.step !== 4 || !plans?.first_step || plans.first_step.first === 'bridge' || app.plan || calm.matches) return
  app.looked = turn
  const plan = plans.plans[plans.first_step.plan], t0 = performance.now()
  while (!app.scope.lives.has(plan) && performance.now() - t0 < 1600) await pause(40)
  if (turn === app.turn && app.step === 4 && !app.plan && !app.touched) goTo(app, plan, true)
}
/** The ten thousand years living with each plan, prepared while nobody waits: first the one on the screen, then the first step, then the rest of the slider. */
async function fillYears() {
  const turn = app.turn, { scope } = app
  if (app.filling === turn) return
  app.filling = turn
  try {
    while (turn === app.turn && app.state === 'done' && scope.cloud && app.result.plans) {
      const { plans, slider, first_step } = app.result.plans, size = scope.g.cw, high = scope.g.ch, light = scope.whole()
      const all = [app.plan, first_step && plans[first_step.plan], ...slider.map(i => plans[i])].filter(p => p?.items.length), redraw = all.find(p => scope.lives.has(p) && !scope.wholes.has(p)), plan = redraw ?? all.find(p => !scope.lives.has(p))
      if (!plan) break
      if (redraw) { scope.wholeOf(plan); if (plan === app.plan) scope.draw(); await pause(16); continue }
      const slices = []
      const whole = await app.core.yearsWith(app.question(), plan, chunk => { slices.push(chunk); if (scope.cloud && scope.g.cw === size && scope.g.ch === high) scope.addWhole(light, chunk) })
      if (!whole || turn !== app.turn) break
      if (scope.g.cw === size && scope.g.ch === high && light.lines === app.result.years?.n) scope.showWhole(plan, light, slices); else scope.lives.set(plan, slices)
    }
  } catch (error) { console.warn(error) }
  if (app.filling === turn) app.filling = null
}

// ---- the five steps ---------------------------------------------------------------------------------------------------------

/** The report needs the whole result, and while it is not there the button says why it waits. */
const reportReady = () => { const b = $('print'); b.disabled = !ready(); b.textContent = b.disabled && ['run', 'done'].includes(app.state) ? 'Report: preparing' : 'Report' }
function setState(state) {
  app.state = state
  document.body.dataset.state = state
  reportReady()
  // before the run they lead to it: a grey word that does nothing when it is pressed explains nothing
  for (const k of [2, 3, 4]) { const t = $('t' + k); t.disabled = state === 'run' && k > 2; t.title = state === 'idle' ? 'It runs the years first' : '' }
}
/** Draws again the panel on screen (or the one that has news, if it is on screen). */
function panels(only) {
  if (only && only !== app.step) return
  if (app.step === 2) drawResult(app)
  if (app.step === 3) { drawBlows(app); if (!app.scope.set && app.state === 'done') playSet() }
  if (app.step === 4) drawProtect(app)
}
function go(step, quiet) {
  const before = app.step
  app.step = step
  if (before !== step || app.typing !== app.wasTyping) remember()
  document.body.dataset.step = step; document.body.dataset.form = app.typing && step === 1 ? '1' : ''
  for (let k = 1; k <= 5; k++) {
    $('p' + k).hidden = k !== step
    const tab = $('t' + k)
    tab.setAttribute('aria-selected', String(k === step)); tab.tabIndex = k === step ? 0 : -1
  }
  $('panel').scrollTop = 0
  pointer()
  stop(); app.scope.set = null; app.single = null
  app.scope.mode = ['', 'company', 'result', 'blows', 'protect', 'proof'][step]
  $('proof').hidden = step !== 5
  if (step !== 1) $('marked').hidden = true
  if (step === 5) { drawProof(app); drawProofChart() }
  if (quiet) return
  if (narrow() && before !== step) scrollTo(0, 0)
  fit(); panels(); words(); app.scope.draw()
  if (step === 4) firstLook()
}
app.go = go
/** The browser's own Back goes to the step before, and never out of the page by surprise. */
let stepping = false
function remember() {
  app.wasTyping = app.typing
  if (stepping || !app.ready) return
  const here = { step: app.step, typing: app.typing }, last = history.state
  if (last?.step !== here.step || Boolean(last?.typing) !== here.typing) history.pushState(here, '')
}
addEventListener('popstate', async e => {
  const to = e.state
  if (!to?.step || !app.ready) return
  stepping = true
  try {
    if (app.typing && !to.typing) await app.leave()
    else if (to.typing && !app.typing) await app.openOwn()
    if (!to.typing && to.step !== app.step) { if (to.step > 1 && to.step < 5 && app.state === 'idle') go(1); else go(to.step) }
  } finally { stepping = false; app.wasTyping = app.typing }
})
/** A company that somebody wrote lives only in this page. */
addEventListener('beforeunload', e => { if (app.own && !app.own.linked && !app.invented) e.preventDefault() })
function pointer() {
  const tab = $('t' + app.step), bar = document.querySelector('.pointer')
  bar.style.width = tab.offsetWidth - parseFloat(getComputedStyle(tab).paddingRight) + 'px'
  bar.style.transform = `translateX(${tab.offsetLeft}px)`
}
document.querySelector('.steps').addEventListener('click', e => { const tab = e.target.closest('[role=tab]'); if (tab && !tab.disabled) toStep(+tab.id[1]) })
document.querySelector('.steps').addEventListener('keydown', e => {
  const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!way) return
  let k = app.step
  do k = (k - 1 + way + 5) % 5 + 1; while ($('t' + k).disabled)
  toStep(k); $('t' + app.step).focus()
})
/** By hand: the steps that need the years run them. */
function toStep(k) { if (app.state === 'idle' && k > 1 && k < 5) next(); else go(k) }

// ---- the large reading, the words beside it and the one button -----------------------------------------------------------------

const NEXT = { 1: 'See the result', 2: 'See the blows', 3: 'What would help', 4: 'Can I trust it?' }
/** What the large button says and does now. The same one waits at the end of the panel on a phone. */
const nextWords = () => (app.typing && app.step === 1 ? (app.reading_ ?? (app.form ? 'Run this company' : 'Run my company')) : app.state === 'idle' && app.step !== 5 ? 'Run 10,000 years' : app.step === 5 ? (app.typing ? 'Back to my company' : app.state === 'idle' ? 'Back to the company' : app.example ? 'Use your company' : 'Back to my result') : app.step === 3 && app.withPlan ? 'Back to the plan' : NEXT[app.step])
function next() {
  if (app.typing && app.step !== 5) { if (app.step !== 1) go(1); app.submit?.(true) }
  else if (app.state === 'idle' && app.step !== 5) app.start()
  else if (app.step === 5) { if (app.typing || app.state === 'idle') go(1); else if (app.example) app.openOwn(); else go(2) }
  else if (app.step === 3 && app.withPlan) go(4)
  else go(app.step + 1)
}
// the button changes under the finger: the second half of a double click is not a second step
$('go').onclick = e => { if (!(e?.detail > 1)) next() }
$('mine').onclick = () => app.openOwn()
$('tellAI').onclick = () => app.openOwn('words')
/** Whose this is, in every step; and the buttons of the step, under the panel and out of its fade. */
function around() {
  const name = app.typing ? '' : app.company?.name ?? '', kind = app.example ? (app.changed ? 'an invented example, changed' : 'an invented example') : app.invented === 'print-shop' ? 'an invented example' : app.invented ? 'an invented example, changed' : ''
  for (const node of document.querySelectorAll('.whose')) { node.hidden = !name || app.step === 1; node.replaceChildren(el('b', {}, name), kind ? `, ${kind}` : '') }
  const first = app.step === 1 && app.state === 'idle' && !app.typing && Boolean(app.example)
  $('mine').hidden = !first; $('tellAI').hidden = $('alsoES').hidden = !first || !canRead()
  const plan = app.step === 4 && app.state === 'done' && app.result.plans, out = [], button = (cls, id, words, act) => el('button', { class: cls, id, onclick: act }, words)
  // one main button, the large one: here only the way to look before running. On a phone the large one is far above, and it is repeated
  if (app.typing && app.step === 1) { if (narrow()) out.push(button('go', 'runMine', nextWords(), next)); if (!app.reading_) out.push(button('plain', 'buildForm', 'See it first', () => app.submit?.(false))) }
  else if (plan && app.plan?.items.length) out.push(button('go', 'letters', 'Get the letters', () => app.letters()))
  if (!app.typing && app.example && app.state === 'done' && app.step < 5) out.push(button('plain own', 'mineToo', 'Use your company', () => app.openOwn()))
  // after a run the large reading takes the place of that door: it stays here, in step 1
  if (!app.typing && app.step === 1 && app.state === 'done' && canRead()) out.push(button('quiet', 'tellAgain', 'Describe it in your own words', () => app.openOwn('words')))
  if (!app.typing && app.state !== 'run') out.push(button('go again_', 'next', nextWords(), next))
  const key = out.map(b => b.id + b.textContent).join('|')
  if ($('foot').key !== key) { $('foot').key = key; $('foot').replaceChildren(...out) }
}

function words() {
  const { average, years, range } = app.result, blows = app.result.blows?.final === false ? undefined : app.result.blows, note = $('note'), takes = blows ? blows.needed : null, blocked = app.blocked().length
  let lines = [], small = ''
  const shortDay = text => tidy(text).replace(/^(\d+) (\w{3})\w*/, '$1 $2')
  if (app.step === 5) { dials.show(PROOF_DIAL); lines = PROOF_NOTE() }
  else if (app.state === 'idle') {
    if (average?.ran_out != null && !blocked) { dials.show({ before: ['If nothing changes,', 'cash runs out on'], n: shortDay(average.ran_out_date), tone: 'bad' }); small = 'And with other sales, or with a blow?' }
    else if (app.typing) dials.ask('', app.form?.q ?? 'Your company', app.form?.how ?? 'Write what you know. What you leave empty takes the usual figure of your trade, with dots under it, and you can correct it.')
    else dials.ask('For the owner of a small company and its accountant', app.example ? 'Would your company get through a bad year?' : 'Would it get through a bad year?', 'We play the next twelve months 10,000 times, with other sales and with blows: bad events, like a customer who leaves or a fire.')
    if (blocked) small = app.blocked().every(c => c.id === 'growth') ? 'First say whether those twelve months are your season: it is asked beside your company.' : app.blocked().every(c => c.id === 'no-currency') ? 'First say in which currency: it is asked beside your company.' : 'First settle what does not add up in what you gave: it is marked beside your company.'
    if (app.typing && app.step === 1) small = app.form?.missing?.() || app.form?.note?.() || ''
    if (app.notice) small = app.notice
  } else if (app.state === 'run') {
    const day = Math.floor(app.scope.head * 364), lived = app.scope.lived ?? 0, gone = app.scope.gone(day)
    // «100» has one digit more than what follows and would push the words aside: the number waits for the first year that ends, or for a third of the calendar
    dials.show(dials.yearsDial(lived && (gone || app.scope.head > .3) ? dials.ofHundred(lived - gone, lived) : null, '', ['Still', 'going']), dials.blowsDial(app.scope.head > .3 ? takes : null, { fall: blows?.fall_note, done: app.looking.pairs }))
    lines = !lived ? [] : [el('p', {}, el('strong', {}, date(day))), el('p', {}, `${count(gone)} of ${count(lived)} simulated years have run out of cash.`)]
  } else if (app.step === 3 && app.shown().set) {
    const { set } = app.shown(), now = app.now ?? set
    const bridge = app.bridged ? set.bridge : null; dials.show(dials.setDial(now, set, bridge)); lines = tellSet(app, set, now, bridge)
  } else {
    const plan = app.step === 4 && app.plan?.items.length ? app.plan : null
    const { scope } = app, n = scope.wipe < 1 && app.step === 4 ? dials.ofHundred(scope.standing(), scope.lived) : plan ? plan.of_100 : years?.of_100 ?? app.rough ?? null
    // two counts, always together: ten days in a row without money, and one payment that is missed
    const paid = plan ? plan.all_paid : years?.all_paid, first = dials.yearsDial(n, plan ? 'good' : '', undefined, paid === undefined ? null : `In ${dials.ofHundred(paid, years.n)} it misses no payday`)
    if (takes === 0 && !plan && average?.ran_out != null) dials.show({ before: ['If nothing', 'changes, by'], n: shortDay(average.ran_out_date), after: ['cash', 'runs out'], tone: 'bad' }, first)
    else dials.show(first, plan ? dials.blowsDial(app.result.plans.final === false ? null : plan.needed, { now: true, note: fewer(plan), tone: plan.needed > takes ? 'good' : plan.needed === 4 ? '' : 'bad' }) : dials.blowsDial(takes, { fall: blows?.fall_note, done: app.looking.pairs }))
    if (app.step === 4) lines = plan ? planLines(plan, years) : []
    else if (app.step === 3 && app.alone) lines = [el('p', {}, rich(`The one that leaves least: **${lower(app.result.library[app.alone.blow].name)}**. It gets through, with ${about(app.alone.lowest)} left on its worst day.`))]
    else if (years) lines = beside(years, blows)
  }
  // the button and its line first: the room for the note is what they leave
  $('under').textContent = small
  $('under').classList.toggle('problem', Boolean(app.notice || (blocked && app.state === 'idle') || (app.typing && app.form?.missing?.())) && app.step !== 5)
  const button = $('go'), idle = app.state === 'idle'
  button.textContent = nextWords()
  around()
  button.disabled = idle && app.step !== 5 && blocked > 0
  note.replaceChildren(...lines)
  if (note.clientWidth < 150 && !narrow()) note.replaceChildren()      // no room beside two wide readings
  while (!narrow() && note.lastElementChild && note.scrollHeight > document.querySelector('.readout').clientHeight - 14) note.lastElementChild.remove()      // nor over the edges
  if (app.state !== 'run') { const said = $('dials').hidden ? '' : $('dials').innerText.replace(/\s+/g, ' '); if ($('spoken').textContent !== said) $('spoken').textContent = said }
  $('ink').setAttribute('aria-label', app.step === 5 ? '' : app.scope.describe())
  if (narrow()) document.body.style.setProperty('--stick', document.querySelector('.readout').offsetHeight + 'px')
}
/** «Still two, but one pair where there were seven»: a figure that does not move can hide a change. */
function fewer(plan) {
  const was = app.result.plans.plans[0]
  if (plan.needed !== was.needed) return ''
  if (app.result.plans.final === false || plan.pairs_left === undefined) return ''
  const [now, before, one, more] = was.needed === 1 ? [plan.singles_left.length, was.singles_left.length, 'blow', 'blows'] : [plan.pairs_left.length, was.pairs_left.length, 'pair', 'pairs']
  return was.needed > 0 && was.needed < 3 && now < before ? `${count(now)} ${now === 1 ? one : more}, where there were ${count(before)}` : ''
}
function planLines(plan, years) {
  const out = [el('p', {}, rich(`It was ${years.of_100}${years.all_paid === undefined ? '' : `, and ${dials.ofHundred(years.all_paid, years.n)} with no payday missed`}.${plan.saved_short ? ` Of the ${count(plan.back)} years that it saves, **${count(plan.saved_short)} still miss a payday** on some day.` : ''}`))]
  return out
}

/** One thing that the figures do not say by themselves: which ones, or how many pairs. */
function beside(years, blows) {
  if (years.got_through === years.n) return [el('p', {}, 'Not one of the 10,000 simulated years runs out of cash.')]
  if (!blows) return [el('p', {}, 'Trying every pair of blows, on 37 start days.'), progress('pairs', app.looking.pairs)]
  if (blows.needed === 1 && blows.enough_text) return [el('p', {}, tidy(blows.enough_text))]
  if (blows.needed === 2) { const n = blows.count?.all ?? blows.pairs_out.length; return [el('p', {}, rich(`No failure was found with one blow of our list. **At least ${count(n)}\u00a0${n === 1 ? 'pair\u00a0does' : 'pairs\u00a0do'}\u00a0it.**`))] }
  if (blows.needed === 3) return [el('p', {}, rich('No pair was found that does it. **Three at once do.**'))]
  return []
}

// ---- tools -----------------------------------------------------------------------------------------------------------------------

/** One line under the bar, where nothing else is written. It goes by itself, unless it asks something. */
let telling = 0
function tell(nodes, stays = false) { const box = $('told'); clearTimeout(telling); box.replaceChildren(...[nodes].flat()); box.hidden = false; if (!stays) telling = setTimeout(() => { box.hidden = true }, 5200) }
$('copy').onclick = async () => {
  if (app.typing) { tell('First run your company, or see it told back. Then there is something to copy.'); return }
  if (app.blocked().length) { tell('First settle what does not add up.'); return }
  let address
  try { address = await linkOf(app) } catch (error) { tell(error instanceof LinkProblem ? error.message : 'It could not be put in a link.'); return }
  const send = async () => {
    try { await navigator.clipboard.writeText(address); tell(isExample(app) ? 'Copied. It opens this example with its result.' : 'Copied. Whoever has it can read the figures and names of this company.') }
    catch { history.replaceState(history.state, '', address); tell('The link is in the address bar.') }
  }
  if (isExample(app)) { send(); return }
  // it is said before, not after: what is in a link cannot be called back
  tell([el('span', {}, 'The link holds every figure and name of this company. Whoever has it can read them. They do not go to any server.'), el('button', { class: 'plain', id: 'copyIt', onclick: send }, 'Copy it'), el('button', { class: 'quiet', onclick: () => { $('told').hidden = true } }, 'Not now')], true)
}
$('print').onclick = async () => {
  const button = $('print')
  if (!ready()) { tell('The report opens when the whole result is here.'); return }
  const ok = await (await import('./report.js')).print(app).catch(error => { console.warn(error); return false })
  if (!ok) tell('The report did not load. Try again.')
}
app.letters = async about => (await import('./letters.js')).open(app, about)
app.drawAdversary = () => drawAdversary(app)
app.drawCause = () => drawCause(app)
app.known = KNOWN; app.causeStudy = CAUSE_STUDY
app.openOwn = async way => (await import('./own.js')).open(app, way)
import('./own.js').then(own => { app.askAgain = key => { go(1); own.askAgain(app, key); $('question')?.scrollIntoView({ block: 'center' }) }; app.nameMonths = (a, b) => own.nameMonths(app, a, b); app.monthsSaid = () => (app.own?.id === 'mine' && !app.example ? own.monthsSaid() : [0, 0, false]) })
/** To the number that a story rests on, open to be corrected. */
app.fixGuess = path => {
  go(1)
  const node = document.querySelector(`.num[data-path="${path}"]`)
  if (!node) return
  for (let up = node.parentElement; up; up = up.parentElement) if (up.tagName === 'DETAILS') up.open = true
  node.scrollIntoView({ block: 'center' }); node.focus({ preventScroll: true }); node.click()
}
app.giveMonths = () => { const box = $('question')?.querySelector('details.all') ?? null; if (box) { box.open = true; box.scrollIntoView({ block: 'center' }); box.querySelector('textarea')?.focus() } }
/** What is opened is seen: its first lines come into the panel. */
$('panel').addEventListener('click', e => {
  const head = e.target.closest('summary')
  if (head) requestAnimationFrame(() => { const all = head.parentElement, room = narrow() ? { bottom: innerHeight } : $('panel').getBoundingClientRect(), own = all.getBoundingClientRect(); if (all.open && own.bottom > room.bottom - 30) head.scrollIntoView({ block: own.height > 260 ? 'start' : 'center', behavior: calm.matches ? 'auto' : 'smooth' }) })
})
app.panels = panels; app.words = words; app.keysOf = keysOf

$('scope').addEventListener('pointermove', e => { app.scope.hover = app.state === 'run' || app.step === 5 ? null : app.scope.dayAt(e.clientX); app.scope.drawInk() })
$('scope').addEventListener('pointerleave', () => { app.scope.hover = null; app.scope.drawInk() })

/** Calls `draw` with t from 0 to 1. `draw` can stop it by returning false. */
function animate(ms, draw, how) {
  return new Promise(end => {
    const t0 = performance.now()
    const frame = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms))
      if (draw(how === 'linear' ? t : 1 - (1 - t) ** 3) === false) { end(false); return }
      t < 1 ? requestAnimationFrame(frame) : end(true)
    }
    requestAnimationFrame(frame)
  })
}
let settling = 0
function fit() { if (app.scope.layout()) app.scope.draw() }
addEventListener('resize', () => {
  clearTimeout(settling)
  settling = setTimeout(() => { fit(); pointer(); if (app.step === 3) drawBlows(app); if (app.step === 4) refreshProtect(app); if (app.step === 5) { drawProof(app); drawProofChart() }; app.scope.draw(); fillYears() }, 60)
})

// ---- start -------------------------------------------------------------------------------------------------------------------------

const starting = app.core.start()
await Promise.all([document.fonts.load('400 12px B612'), document.fonts.load('700 12px B612'), document.fonts.load('700 30px Dial')]).catch(() => 0)
app.scope = new Scope($('scope'), $('cloud'), $('ink'))
// the height of the chart depends on the step, on the form and on the screen: it is measured again whenever its box changes, whatever the reason
new ResizeObserver(() => { fit(); clearTimeout(settling); settling = setTimeout(() => { if (app.step === 5) { drawProof(app); drawProofChart() }; fillYears() }, 60) }).observe($('scope'))
await starting
let given = null, broken = ''
try { given = await companyFromLink() } catch (error) { broken = error instanceof LinkProblem ? error.message : 'The link is broken or incomplete.' }
const shared = given?.example ? app.core.examples.find(x => x.id === given.example) : given
if (given && !shared) broken = 'The link asks for an example that this page does not have.'
if (given && !given.example) app.own = { ...given, linked: true }                      // what came in a link is still in the link
await app.choose(shared ?? app.core.examples[0])
if (shared && !broken && !app.blocked().length) app.start()                                     // what was shared is a result: it opens with it
if (broken) { app.notice = `${tidy(broken).replace(/\.?$/, '.')} This is an example company, not the one of the link.`; words() }
history.replaceState({ step: app.step, typing: false }, '')
app.ready = true
// what a correction changes, before and after, in the words of the core: they come after the page, and are here before anybody has corrected anything
import('../core/guesses.js').then(x => { app.whatChanged = x.whatChanged; if (app.touch) refreshCompany(app) }).catch(e => console.warn(e))
// what makes the page work without a network waits: on a slow line the sales go first
app.core.loadSales().finally(() => { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {}) })
