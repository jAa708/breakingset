// Holds the state of the page and moves between its five steps. Calculations live in the core, drawing in scope.js, words in each step.
import { $, about, calm, count, date, el, lower, money, monthOfDay, narrow, rich, setUnits, tidy } from './format.js'
import { Core } from './core-port.js'
import { Scope } from './scope.js'
import { drawCompany, originWords, refreshCompany } from './company.js'
import { drawResult, yearAsSet } from './result.js'
import { aloneAsPlayed, averageAsPlayed, drawBlows, keysOf, lightStory, setAsPlayed, tellSet } from './blows.js'
import { drawAdversary } from './adversary.js'
import { drawProtect, goTo, planFor, refreshProtect } from './protect.js'
import { PROOF_DIAL, PROOF_NOTE, drawProof, drawProofChart } from './proof.js'
import * as dials from './dials.js'
import { shareOf } from './limits.js'
import { LinkProblem, companyFromLink, linkOf } from './link.js'

const SWEEP = 4600                                           // milliseconds that the year takes to be lived on the chart
const PLAY = 3600

const nothing = () => ({ bridged: false, result: {}, set: null, alone: null, proposedSet: null, proposedIn: null, single: null, plan: null, marked: false, touched: false, budget: 0, now: null, rough: null, plansDone: 0 })
const app = {
  core: new Core(), scope: null,
  example: null, about: null, company: null, context: {}, origins: null, history: undefined, own: null,
  options: {},                                               // edits: blows changed by hand · extra_blows, accepted: those of the AI · crisis, regain: switches
  run: null, average: null,                                  // the company as it is simulated, with what the core filled in, and its normal year
  checks: [],                                                // contradictions in what was given; a blocking one stops everything until it is settled
  state: 'idle', step: 1, changed: false, notice: '', ...nothing()
}
window.app = app                                             // for the tests

/** The one place where a question is put together: the same for every calculation, or two parts of the page would speak of two companies. */
app.question = () => {
  const { edits, extra_blows = [], accepted = [], crisis, regain } = app.options, taken = extra_blows.filter(b => accepted.includes(b.id))
  const options = { ...(edits && { edits }), ...(taken.length && { extra_blows: taken }), ...(crisis && { crisis }), ...(regain && { regain }), ...(app.history && { history: app.history }), ...(app.about?.focus && !app.changed && { focus: app.about.focus }) }
  return { company: app.company, context: app.context, options }
}
app.blocked = () => app.checks.filter(c => c.blocking)

// ---- which company ---------------------------------------------------------------------------------------------

let late = 0
app.choose = async source => {
  app.core.stop()                                            // whatever was being computed is of no use
  Object.assign(app, nothing(), {
    example: source.own ? null : source.id, company: structuredClone(source.company), context: structuredClone(source.context ?? {}), origins: source.origins ? { ...source.origins } : null,
    history: source.history ? structuredClone(source.history) : undefined, about: source.about ?? null, options: source.options ? structuredClone(source.options) : {}, checks: source.checks ?? [], run: null, average: null, state: 'idle', changed: false, notice: ''
  })
  // shares as the engine uses them: parts of what all of them buy
  for (const [k, part] of app.company.customers.map(k => [k, shareOf(app.company, k)])) k.share = part
  setUnits(app.company)
  $('invented').hidden = !app.example
  app.scope.begin(); app.scope.set = null; app.scope.average = null; app.scope.play = 1
  $('slider')?.remove()
  // drawn once, with its normal year, which takes some hundredths of a second: nothing is written twice, and the result of one company is never beside the name of another
  // (who is quicker than that and already runs it sees the new company beside its run)
  let drawn = false
  const show = () => { if (drawn) return; drawn = true; clearTimeout(late); setState('idle'); go(1, true); app.redrawCompany(); app.scope.draw(); words() }
  clearTimeout(late); late = setTimeout(() => { if (app.state === 'idle') show(); else app.redrawCompany() }, 250)
  await normalYear(true, show)
}
app.redrawCompany = () => { drawCompany(app); if (!app.example) import('./own.js').then(own => own.drawQuestion(app)) }
app.tellOrigin = (name, value, origin, problem) => {
  const line = $('origin')
  if (!line) return
  line.classList.toggle('problem', Boolean(problem))
  if (!name) line.replaceChildren('Drag any number, or click it and type yours.', app.example ? '' : ' Dots under a number: nobody gave it, it is our guess. Please correct it.')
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
  app.changed = true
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
    if (first) { app.scope.begin(); first = false }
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
app.change = change => { app.options = { ...app.options, ...change }; app.changed = true; app.keep(); if (app.state === 'idle') normalYear(false); else fresh(false) }
app.useHistory = history => { app.history = history; app.changed = true; app.origins = { ...app.origins, revenue_per_day: history ? { from: 'history', months: history.values.length } : app.origins?.revenue_per_day }; app.keep(); if (app.state === 'idle') normalYear(false); else fresh(false) }
app.editBlow = (blow, change) => {
  const edits = { ...app.options.edits }
  if (change) edits[blow.key] = { ...edits[blow.key], ...change }; else delete edits[blow.key]
  app.change({ edits: Object.keys(edits).length ? edits : undefined })
}

// ---- the ten thousand years ------------------------------------------------------------------------------------------

app.start = () => fresh(true)

/** Everything again. `sweep`: the year is lived in front of the person; without it the new result takes the place of the old. */
async function fresh(sweep) {
  if (app.blocked().length) { if (app.state !== 'idle') setState('idle'); go(1); words(); return }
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
        case 'blows': result.blows = p.blows; time('blows'); app.set = p.blows.main; app.alone = app.set === null ? weakest(p.blows) : null; panels(3); words(); break
        case 'counts': result.counts = p.counts; panels(3); break
        case 'remedy': result.remedy = p.for_main; break
        case 'first-step': result.first = p.first_step; panels(4); break
        case 'plans-working': app.plansDone = p.done / p.total; if ($('plansBar')) $('plansBar').style.flexBasis = app.plansDone * 100 + '%'; break
        case 'plans': result.plans = p.plans; time('plans'); panels(4); words(); prepare(turn); break
        case 'why': result.why = p.why; time('why'); panels(2); break
      }
      $('print').disabled = !ready()
    })
    if (mine()) { time('whole'); if (app.options.extra_blows?.length) app.tryProposed() }      // after everything: a worker leaves what it is doing for a new question
  } catch (error) { if (mine()) fail(error) }
}
/** When no set breaks it: the blow that leaves least, if one leaves less than the others. */
const weakest = blows => (blows.needed === 0 ? null : blows.alone.filter(a => a.money.length && !a.breaks).sort((a, b) => a.lowest - b.lowest)[0] ?? null)
/** Everything that the report speaks of is there. */
const ready = () => app.state === 'done' && ['average', 'years', 'blows', 'plans', 'why'].every(k => app.result[k])
function worstMonth(falls) {
  const months = new Array(12).fill(0)
  falls.forEach((n, day) => { months[monthOfDay(day)] += n })
  const most = Math.max(...months)
  return most ? months.indexOf(most) : null
}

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
app.acceptBlows = ids => { const now = app.options.accepted ?? [], all = ids.every(id => now.includes(id)); app.change({ accepted: all ? now.filter(x => !ids.includes(x)) : [...new Set([...now, ...ids])] }) }

// ---- choices inside a step ----------------------------------------------------------------------------------------------

app.openSet = (set, byHand) => {
  app.set = null; app.alone = null; app.now = null; app.proposedSet = null; app.bridged = false
  if (app.result.blows.sets.includes(set)) app.set = app.result.blows.sets.indexOf(set); else { app.proposedSet = set; app.proposedIn = app.result.proposed.library }   // a second search brings another library
  drawBlows(app); playSet(); words()
  if (byHand && narrow()) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })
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
  if (!app.plan?.items.length || app.proposedSet) { play(setAsPlayed(app, set), from); return }
  // with a plan, this very set on these very days is simulated again: the table of pairs may hold other days
  const mine = ++playing, now = await app.core.oneSet(app.question(), set.events, app.plan).catch(() => null)
  if (!now || mine !== playing || app.step !== 3) return
  app.now = now
  drawBlows(app); words(); play(setAsPlayed(app, now), from)
}
app.lookAt = k => {
  app.single = k
  drawResult(app); words()
  if (k === null) { stop(); app.scope.set = null; app.scope.draw(); return }
  play(yearAsSet(app, k), 0)
}
let playing = 0
const stop = () => { playing++; $('again').hidden = $('fill').hidden = true }
/** At the end of a year: play it again, and close its hole if there is a way. */
const after = () => { $('again').hidden = false; $('fill').hidden = !(app.step === 3 && !app.bridged && !app.now && app.shown().set?.bridge) }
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

function setState(state) {
  app.state = state
  document.body.dataset.state = state
  $('print').disabled = !ready()
  for (const k of [2, 3, 4]) { const off = state === 'idle' || (state === 'run' && k > 2); $('t' + k).disabled = off; $('t' + k).title = off ? 'It opens after the run' : '' }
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
  document.body.dataset.step = step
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
  if (step === 5) { drawProof(app); drawProofChart() }
  if (quiet) return
  if (narrow() && before !== step) scrollTo(0, 0)
  fit(); panels(); words(); app.scope.draw()
  if (step === 4) firstLook()
}
app.go = go
function pointer() {
  const tab = $('t' + app.step), bar = document.querySelector('.pointer')
  bar.style.width = tab.offsetWidth - parseFloat(getComputedStyle(tab).paddingRight) + 'px'
  bar.style.transform = `translateX(${tab.offsetLeft}px)`
}
document.querySelector('.steps').addEventListener('click', e => { const tab = e.target.closest('[role=tab]'); if (tab && !tab.disabled) go(+tab.id[1]) })
document.querySelector('.steps').addEventListener('keydown', e => {
  const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!way) return
  let k = app.step
  do k = (k - 1 + way + 5) % 5 + 1; while ($('t' + k).disabled)
  go(k); $('t' + k).focus()
})

// ---- the large reading, the words beside it and the one button -----------------------------------------------------------------

const NEXT = { 1: 'See the result', 2: 'See the blows', 3: 'What would help', 4: 'How right is it?', 5: 'Use my company' }
$('go').onclick = () => {
  if (app.state === 'idle' && app.step !== 5) app.start()
  else if (app.step === 5) { if (app.state === 'idle') go(1); else app.openOwn() }
  else if (app.step === 3 && app.plan?.items.length) go(4)
  else go(app.step + 1)
}

function words() {
  const { average, years, blows, range } = app.result, note = $('note'), takes = blows ? blows.needed : null, blocked = app.blocked().length
  let lines = [], small = ''
  const shortDay = text => text.replace(/^(\d+) (\w{3})\w*$/, '$1 $2')
  if (app.step === 5) { dials.show(PROOF_DIAL); lines = PROOF_NOTE() }
  else if (app.state === 'idle') {
    if (average?.ran_out != null && !blocked) { dials.show({ before: ['If nothing changes,', 'cash runs out on'], n: shortDay(average.ran_out_date), tone: 'bad' }); small = 'How many of 10,000 simulated years would it get through?' }
    else { dials.hide(app.company?.name); small = 'In a few seconds: how many it gets through, what leaves it without cash, and what to ask about first. All on this device.' }
    if (blocked) small = app.blocked().every(c => c.id === 'no-currency') ? 'First say in which currency: it is asked beside your company.' : 'First settle what does not add up in what you gave: it is marked beside your company.'
    if (app.notice) small = app.notice
  } else if (app.state === 'run') {
    const day = Math.floor(app.scope.head * 364), lived = app.scope.lived ?? 0, gone = app.scope.gone(day)
    // «100» has one digit more than what follows and would push the words aside: the number waits for the first year that ends, or for a third of the calendar
    dials.show(dials.yearsDial(lived && (gone || app.scope.head > .3) ? dials.ofHundred(lived - gone, lived) : null, '', ['Still', 'paying']), dials.blowsDial(app.scope.head > .3 ? takes : null))
    lines = !lived ? [] : [el('p', {}, el('strong', {}, date(day))), el('p', {}, `${count(gone)} of ${count(lived)} simulated years have run out of cash.`)]
  } else if (app.step === 3 && app.shown().set) {
    const { set } = app.shown(), now = app.now ?? set
    const bridge = app.bridged ? set.bridge : null; dials.show(dials.setDial(now, set, bridge)); lines = tellSet(app, set, now, bridge)
  } else {
    const plan = app.step === 4 && app.plan?.items.length ? app.plan : null
    const { scope } = app, n = scope.wipe < 1 && app.step === 4 ? dials.ofHundred(scope.standing(), scope.lived) : plan ? plan.of_100 : years?.of_100 ?? app.rough ?? null
    const first = dials.yearsDial(n, plan ? 'good' : '', undefined, !plan && app.step !== 4 ? range : null)
    if (takes === 0 && !plan && average?.ran_out != null) dials.show({ before: ['If nothing', 'changes, by'], n: shortDay(average.ran_out_date), after: ['cash', 'runs out'], tone: 'bad' }, first)
    else dials.show(first, plan ? dials.blowsDial(plan.needed, { now: true, note: fewer(plan), tone: plan.needed > takes ? 'good' : plan.needed === 4 ? '' : 'bad' }) : dials.blowsDial(takes))
    if (app.step === 4) lines = plan ? planLines(plan, years) : []
    else if (app.step === 3 && app.alone) lines = [el('p', {}, rich(`The one that leaves least: **${lower(app.result.library[app.alone.blow].name)}**. It gets through, with ${about(app.alone.lowest)} left on its worst day.`))]
    else if (years) lines = beside(years, blows)
  }
  // the button and its line first: the room for the note is what they leave
  $('under').textContent = small
  $('under').classList.toggle('problem', Boolean(app.notice || (blocked && app.state === 'idle')) && app.step !== 5)
  const button = $('go'), idle = app.state === 'idle'
  button.textContent = idle && app.step !== 5 ? 'Run 10,000 years' : app.step === 5 && idle ? 'Run the test' : app.step === 3 && app.plan?.items.length ? 'Back to the plan' : NEXT[app.step]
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
  const [now, before, one, more] = was.needed === 1 ? [plan.singles_left.length, was.singles_left.length, 'blow', 'blows'] : [plan.pairs_left.length, was.pairs_left.length, 'pair', 'pairs']
  return was.needed > 0 && was.needed < 3 && now < before ? `${count(now)} ${now === 1 ? one : more}, where there were ${count(before)}` : ''
}
function planLines(plan, years) {
  const out = [el('p', {}, rich(`It was ${years.of_100}. **${money(plan.price)}** the first year${plan.price_next ? `, then ${money(plan.price_next)} a year` : ''}${plan.kept_apart ? `, and **${about(plan.kept_apart.month)}** a month kept apart` : ''}.`))]
  if (plan.back_with_debt > 0) out.push(el('p', {}, `${count(plan.back_with_debt)} of the ${count(plan.back)} years that come back end owing about ${about(plan.owes_after)}.`))
  return out
}
/** One thing that the figures do not say by themselves: how many blows, or which one. */
function beside(years, blows) {
  if (years.got_through === years.n) return [el('p', {}, 'Not one of the 10,000 simulated years runs out of cash.')]
  const { library } = app.result, of = n => blows?.sets.filter(s => s.blows.length === n) ?? []
  if (blows?.needed === 1) { const all = of(1); return [el('p', {}, rich(all.length === 1 ? `One is enough: **${lower(library[all[0].blows[0]].name)}**.` : `**${count(all.length)} blows** are enough, each on its own.`))] }
  if (blows?.needed === 2) return [el('p', {}, rich(`With normal sales no blow of our list was found that does it alone. **${count(of(2).length)}\u00a0${of(2).length === 1 ? 'pair\u00a0does' : 'pairs\u00a0do'}.**`))]
  if (blows?.needed === 3) return [el('p', {}, rich('No pair of blows was found that does it. **Three at once do.**'))]
  return []
}

// ---- tools -----------------------------------------------------------------------------------------------------------------------

const say = (button, text, back) => { button.textContent = text; clearTimeout(button.back); button.back = setTimeout(() => { button.textContent = back }, 4200) }
$('copy').onclick = async () => {
  const button = $('copy')
  if (app.blocked().length) { say(button, 'First settle what does not add up', 'Copy link'); return }
  let address
  try { address = await linkOf(app) } catch (error) { say(button, error instanceof LinkProblem ? error.message : 'It could not be put in a link', 'Copy link'); return }
  try { await navigator.clipboard.writeText(address); say(button, 'Copied. Whoever has it sees these figures', 'Copy link') }
  catch { history.replaceState(null, '', address); say(button, 'The link is in the address bar', 'Copy link') }
}
$('print').onclick = async () => {
  const button = $('print')
  if (!ready()) { say(button, 'Wait for the whole result', 'Report'); return }
  const ok = await (await import('./report.js')).print(app).catch(error => { console.warn(error); return false })
  if (!ok) say(button, 'It did not load. Try again', 'Report')
}
app.letters = async about => (await import('./letters.js')).open(app, about)
app.drawAdversary = () => drawAdversary(app)
app.openOwn = async way => (await import('./own.js')).open(app, way)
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
  settling = setTimeout(() => { fit(); pointer(); if (app.step === 3) drawBlows(app); if (app.step === 4) refreshProtect(app); if (app.step === 5) { drawProof(); drawProofChart() }; app.scope.draw(); fillYears() }, 60)
})

// ---- start -------------------------------------------------------------------------------------------------------------------------

const starting = app.core.start()
await Promise.all([document.fonts.load('400 12px B612'), document.fonts.load('700 12px B612'), document.fonts.load('700 30px Dial')]).catch(() => 0)
app.scope = new Scope($('scope'), $('cloud'), $('ink'))
await starting
let given = null, broken = ''
try { given = await companyFromLink() } catch (error) { broken = error instanceof LinkProblem ? error.message : 'The link is broken or incomplete.' }
if (given) app.own = given
await app.choose(given ?? app.core.examples[0])
if (broken) { app.notice = `${tidy(broken).replace(/\.?$/, '.')} This is an example company, not the one of the link.`; words() }
app.ready = true
// what makes the page work without a network waits: on a slow line the sales go first
app.core.loadSales().finally(() => { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {}) })
