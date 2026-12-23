// Holds the state of the page and moves between its five steps. Calculations live in the core, drawing in scope.js, words in each step.
import { $, about, calm, count, date, el, lower, money, narrow, rich, setUnits } from './format.js'
import { Core } from './core-port.js'
import { Scope } from './scope.js'
import { drawCompany, originWords, refreshCompany } from './company.js'
import { drawResult, yearAsSet } from './result.js'
import { aloneAsPlayed, averageAsPlayed, drawBlows, heldBy, lightStory, setAsPlayed, tellSet } from './blows.js'
import { drawAdversary } from './adversary.js'
import { drawProtect, planFor, refreshProtect } from './protect.js'
import { PROOF_DIAL, PROOF_NOTE, drawProof, drawProofChart } from './proof.js'
import * as dials from './dials.js'
import { companyFromLink, linkOf } from './link.js'

const SWEEP = 4600                                           // milliseconds that the year takes to be lived on the chart
const PLAY = 3600

const app = {
  core: new Core(), scope: null,
  example: null, about: null, company: null, context: {}, origins: null, history: undefined, own: null,
  options: {},                                               // blows changed by hand, blows added by the AI
  result: {}, state: 'idle', step: 1,
  set: null, single: null, plan: null, budget: 0, held: false, plansDone: 0
}
window.app = app                                             // for the tests

// ---- which company ---------------------------------------------------------------------------------------------

app.choose = async source => {
  app.core.turn = (app.core.turn ?? 0) + 1                   // whatever was being computed is of no use
  Object.assign(app, {
    example: source.own ? null : source.id, company: structuredClone(source.company), context: structuredClone(source.context ?? {}), origins: source.origins ? { ...source.origins } : null,
    history: source.history, about: source.about ?? null, options: source.options ? structuredClone(source.options) : {}, result: {}, state: 'idle', set: null, single: null, plan: null, budget: 0, held: false, plansDone: 0, changed: false
  })
  setUnits(app.company)
  $('invented').hidden = !app.example
  app.scope.begin(); app.scope.set = null; app.scope.average = null; app.scope.play = 1
  $('slider')?.remove()
  setState('idle'); go(1, true); app.redrawCompany()
  await normalYear(true)
}
app.redrawCompany = () => { drawCompany(app); if (!app.example) import('./own.js').then(own => own.drawQuestion(app)) }
app.tellOrigin = (name, value, origin) => {
  const line = $('origin')
  if (!line) return
  if (!name) line.replaceChildren('Drag any number, or click it and type yours.')
  else line.replaceChildren(el('strong', {}, `${name}: ${value}. `), originWords(origin, Boolean(app.example)))
}

let yearTurn = 0
async function normalYear(entrance) {
  const turn = ++yearTurn
  const average = await app.core.average(app.company, app.context, app.options).catch(() => null)
  if (!average || turn !== yearTurn || app.state !== 'idle') return
  app.result.average = average
  app.scope.setAverage(average)
  words()
  if (entrance && !calm.matches) animate(1000, t => { if (turn !== yearTurn || app.state !== 'idle') return false; app.scope.play = t; app.scope.draw() })
  else { app.scope.play = 1; app.scope.draw() }
}

// ---- a number changes ---------------------------------------------------------------------------------------------

let busy = false, again = null
app.edited = (done, path, value) => {
  app.changed = true
  if (!app.example && path) import('./own.js').then(own => own.remember(path, value))
  app.own &&= app.example ? app.own : { ...app.own, company: structuredClone(app.company), context: structuredClone(app.context), origins: app.origins }
  refreshCompany(app)
  if (app.state === 'idle') { normalYear(false); return }
  if (done) { again = null; fresh(false); return }
  again = quick
  if (!busy) spin()
}
async function spin() {
  busy = true
  while (again) { const next = again; again = null; await next() }
  busy = false
}
/** While the hand moves: the normal year and six hundred years. */
async function quick() {
  forget()
  let first = true
  await app.core.quick(app.company, app.context, app.options, p => {
    if (p.kind === 'start') app.result.library = p.library
    if (p.kind === 'average') { app.result.average = p.average; app.scope.average = p.average }
    if (p.kind !== 'years-chunk') return
    if (first) { app.scope.begin(); first = false }
    app.scope.add(p.chunk, 92, 4, p.chunk.total)
    app.scope.head = 1; app.rough = Math.round(100 * p.chunk.got_through / p.chunk.done)
    app.scope.draw(); words()
  })
}
/** What was known of the company before the change is no longer true. */
function forget() {
  const { library, settings, average } = app.result
  app.result = { library, settings, average }
  Object.assign(app, { set: null, alone: null, single: null, plan: null, budget: 0, held: false, heldSet: null, plansDone: 0 })
  app.scope.set = null; app.scope.plan = null; app.scope.said = null
  $('slider')?.closest('.curve')?.remove()
}
app.editBlow = (blow, change) => {
  const edits = { ...app.options.edits }
  if (!change) delete edits[blow.key]
  else {
    const next = { ...edits[blow.key] }
    if ('per_year' in change) change.per_year = Math.min(.99, change.per_year)
    edits[blow.key] = { ...next, ...change }
  }
  app.options = { ...app.options, edits }
  fresh(false)
}

// ---- the ten thousand years ------------------------------------------------------------------------------------------

app.run = () => fresh(true)
/** Blows that the AI found: they go to the triangle, marked. The years stay as they were. */
app.addBlows = async blows => {
  app.options = { ...app.options, extra_blows: [...(app.options.extra_blows ?? []).filter(b => !blows.some(n => n.id === b.id)), ...blows] }
  const turn = app.turn, keys = set => set.blows.map(b => app.result.library[b].key).sort().join(), open = app.result.blows?.sets[app.set], was = open && keys(open)
  await app.core.again(app.company, app.context, app.options, p => {
    if (turn !== app.turn) return
    if (p.kind === 'start') app.result.library = p.library
    if (p.kind !== 'blows') return
    app.result.blows = p.blows
    const same = p.blows.sets.findIndex(s => keys(s) === was)
    app.set = same >= 0 ? same : firstSet(p.blows)
    if (app.step === 3) drawBlows(app)
    words()
  })
}
app.acceptBlow = id => {
  const now = app.options.accepted ?? []
  app.options = { ...app.options, accepted: now.includes(id) ? now.filter(x => x !== id) : [...now, id] }
  fresh(false)
}
/** The set that is open at first: the one that the example is about, or the likeliest of the smallest. */
function firstSet(blows) {
  const { library } = app.result, focus = app.about?.focus
  const k = !focus ? -1 : blows.sets.findIndex(s => s.blows.length === focus.length && s.blows.every(b => focus.includes(library[b].key)))
  if (k >= 0) return k
  const own = blows.sets.findIndex(s => s.blows.every(taken))
  return own >= 0 ? own : blows.main
}
app.counted = set => set.blows.every(taken)
/** Blows it takes, without counting those of the AI that nobody accepted. */
const taken = b => !app.result.library[b].proposed_by_ai || app.options.accepted?.includes(app.result.library[b].id)
const needed = () => {
  const { blows } = app.result
  if (!blows) return null
  if (blows.needed === 0 || !app.options.extra_blows?.length) return blows.needed
  return Math.min(4, ...blows.sets.filter(s => s.blows.every(taken)).map(s => s.blows.length))
}
app.needed = needed

/** Everything again. `sweep`: the year is lived in front of the person; without it the new result takes the place of the old. */
async function fresh(sweep) {
  const { scope } = app, t0 = performance.now(), turn = (app.turn = (app.turn ?? 0) + 1), mine = () => turn === app.turn
  forget()
  app.problem = null
  app.ms = {}
  if (sweep) { scope.begin(); scope.head = 0; setState('run'); go(2, true); scope.draw() } else setState('done')
  panels(); words()
  let swept = !sweep, started = 0
  const live = () => {
    started = performance.now(); app.ms.first = Math.round(started - t0)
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
    await app.core.run(app.company, app.context, app.options, (p, line) => {
      if (!mine()) return
      switch (p.kind) {
        case 'start': if (line === 'blows' || !app.result.library) app.result.library = p.library; app.result.settings = p.settings; app.result.left_out = p.left_out; break
        case 'average': app.result.average = p.average; scope.average = p.average; panels(); break
        case 'years-chunk':
          if (!sweep) break
          scope.add(p.chunk, app.result.settings.points, app.result.settings.step, p.chunk.total)
          if (!started) live()
          break
        case 'years':
          app.result.years = p.years; app.rough = null; app.ms.years = Math.round(performance.now() - t0)
          if (!sweep) { scope.begin(); scope.add({ money: p.years.money, ran_out: p.years.ran_out, count: p.years.n }, app.result.settings.points, app.result.settings.step, p.years.n); scope.head = 1 }
          scope.finish(p.years); scope.said = p.years.of_100
          scope.worstMonth = worstMonth(scope.falls)
          if (sweep) { if (swept) settle() } else settle()
          break
        case 'blows': app.result.blows = p.blows; app.set = firstSet(p.blows); app.alone = app.set === null && p.blows.needed > 0 ? p.blows.alone.filter(a => a.money.length).sort((a, b) => a.lowest - b.lowest)[0] ?? null : null; app.ms.blows = Math.round(performance.now() - t0); panels(3); words(); break
        case 'plans-working': app.plansDone = p.done / p.total; if ($('plansBar')) $('plansBar').style.flexBasis = app.plansDone * 100 + '%'; break
        case 'plans': app.result.plans = p.plans; app.ms.plans = Math.round(performance.now() - t0); panels(4); words(); prepare(turn); break
        case 'why': app.result.why = p.why; app.ms.why = Math.round(performance.now() - t0); panels(2); break
      }
    })
    if (mine()) app.ms.whole = Math.round(performance.now() - t0)
  } catch (error) { if (mine()) fail(error) }
}
function worstMonth(falls) {
  const months = new Array(12).fill(0)
  falls.forEach((n, day) => { const name = date(day).split(' ')[1]; months[NAMES.indexOf(name)] += n })
  const most = Math.max(...months)
  return most ? months.indexOf(most) : null
}
const NAMES = Array.from({ length: 12 }, (_, m) => new Date(2023, m, 1).toLocaleString('en-US', { month: 'long' }))

function fail(error) {
  app.problem = /Invalid|Expected|Missing|share total/.test(error.message) ? 'One of the numbers cannot be right. Look at the last one you changed.' : 'The calculation stopped. Load the page again; your company is still in the link.'
  console.warn(error)
  setState('idle'); go(1, true); words()
}

/** Nobody is dragging yet: the light of every plan is drawn in advance, so that the slider answers at once. */
async function prepare(turn) {
  while (app.state !== 'done' && turn === app.turn) await pause(120)
  for (const plan of app.result.plans?.plans ?? []) {
    if (turn !== app.turn || !app.scope.cloud) return
    app.scope.lightOf(plan)
    await pause(12)
  }
}
const pause = ms => new Promise(ok => setTimeout(ok, ms))

// ---- choices inside a step ----------------------------------------------------------------------------------------------

app.openSet = (k, byHand) => {
  app.set = k; app.alone = null
  drawBlows(app); playSet(); words()
  if (byHand && narrow()) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })
}
function playSet() {
  const set = app.result.blows?.sets[app.set]
  app.held = Boolean(set && heldBy(app, set))
  app.heldSet = null
  if (!set) {
    const { blows, average } = app.result
    if (blows?.needed === 0 && average?.ran_out != null) play(averageAsPlayed(average), 0)
    else if (app.alone) play(aloneAsPlayed(app, app.alone), Math.max(0, app.alone.start / 365 - .07))
    else { app.scope.set = null; app.scope.draw() }
    return
  }
  const from = Math.max(0, set.events[0].day / 365 - .07)
  if (!app.held) { play(setAsPlayed(app, set), from); return }
  const mine = ++playing                                     // the same year, with what the plan changes
  app.core.withPlan(app.company, app.context, app.options, set, app.plan).then(now => {
    if (mine !== playing || app.step !== 3) return
    app.heldSet = { ...now, ran_out: now.ran_out >= 0 ? now.ran_out : null }
    drawBlows(app); play(setAsPlayed(app, app.heldSet), from)
  }, () => {})
}
/** One blow that it gets through, when there is no set that breaks it. */
app.openAlone = a => { app.alone = a; app.set = null; drawBlows(app); playSet(); words() }
app.lookAt = k => {
  app.single = k
  drawResult(app); words()
  if (k === null) { stop(); app.scope.set = null; app.scope.draw(); return }
  play(yearAsSet(app, k), 0)
}
let playing = 0
const stop = () => { playing++; $('again').hidden = true }
function play(shape, from) {
  const mine = ++playing, { scope } = app
  scope.set = shape; $('again').hidden = true
  const at = t => { scope.play = t; scope.draw(); lightStory(t * 364) }
  if (calm.matches) { at(1); return }
  animate(PLAY * (1 - from), t => { if (mine !== playing) return false; at(from + (1 - from) * t) }, 'linear').then(ok => { if (ok && mine === playing) $('again').hidden = false })
}
$('again').onclick = () => { const s = app.scope.set; if (s) play(s, Math.max(0, (s.blows[0]?.day ?? 0) / 365 - .07)) }

app.spend = budget => {
  const { plans } = app.result.plans, t0 = performance.now()
  app.budget = budget
  const plan = plans[planFor(app.result.plans, budget)]
  if (plan !== (app.plan ?? plans[0])) { app.plan = plan; app.scope.setPlan(plan); app.scope.said = plan.of_100; words(); app.scope.drawInk() }
  refreshProtect(app)
  app.ms.slider = Math.max(app.ms.slider ?? 0, performance.now() - t0)
}

// ---- the five steps ---------------------------------------------------------------------------------------------------------

function setState(state) {
  app.state = state
  document.body.dataset.state = state
  $('print').disabled = state !== 'done'
  for (const k of [2, 3, 4]) $('t' + k).disabled = state === 'idle' || (state === 'run' && k > 2)
}
/** Draws again the panel on screen (or the one that has news, if it is on screen). */
function panels(only) {
  if (only && only !== app.step) return
  if (app.step === 2) drawResult(app)
  if (app.step === 3) { drawBlows(app); if (only || !app.scope.set) playSet() }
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
  if (step === 5) { drawProof(); drawProofChart() }
  if (quiet) return
  if (narrow() && before !== step) scrollTo(0, 0)
  fit(); panels(); words(); app.scope.draw()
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

const NEXT = { 1: 'See the result', 2: 'What brings it down', 3: 'The cheapest protection', 4: 'How right is it?', 5: 'Use my company' }
$('go').onclick = () => {
  if (app.state === 'idle' && app.step !== 5) app.run()
  else if (app.step === 5) { if (app.state === 'idle') go(1); else app.openOwn() }
  else go(app.step + 1)
}

function words() {
  const { average, years, blows } = app.result, note = $('note'), under = $('under'), takes = needed()
  let lines = [], small = ''
  if (app.step === 5) { dials.show(PROOF_DIAL); lines = PROOF_NOTE() }
  else if (app.state === 'idle') {
    if (average?.ran_out != null) { dials.show({ before: ['If nothing changes,', 'cash runs out on'], n: average.ran_out_date.replace(/^(\d+) (\w{3})\w*$/, '$1 $2'), tone: 'bad' }); small = 'How many simulated years would it get through?' }
    else { dials.hide(); small = 'Computed on this computer, in a few seconds.' }
    if (app.problem) small = app.problem
  } else if (app.state === 'run') {
    const day = Math.floor(app.scope.head * 364), left = app.scope.cloud ? app.scope.stillGoing(day) : 100
    dials.show(dials.yearsDial(Math.round(left), '', ['Still', 'paying']), dials.blowsDial(app.scope.head > .3 ? takes : null))
    lines = [el('p', {}, el('strong', {}, date(day))), el('p', {}, `${count((100 - left) * 100)} of 10,000 years have run out of cash.`)]
  } else if (app.step === 3 && blows?.sets[app.set]) {
    const set = blows.sets[app.set]
    app.held = heldBy(app, set)
    dials.show(app.held ? { before: ['It gets', 'through'], n: set.blows.length, after: [set.blows.length === 1 ? 'blow' : 'blows', set.blows.length === 1 ? 'like this' : 'together'], tone: 'good' } : { before: ['Cash', 'lasts'], n: set.lasts, after: [set.lasts === 1 ? 'day' : 'days'], tone: 'bad' })
    lines = tellSet(app, set)
  } else {
    const plan = app.step === 4 && app.plan?.items.length ? app.plan : null
    const n = plan ? plan.of_100 : years?.of_100 ?? app.rough ?? null
    const first = n === null ? { ...dials.yearsDial(null), done: 0 } : dials.yearsDial(n, plan ? 'good' : '')
    const second = plan ? dials.blowsDial(plan.needed, { now: true, tone: plan.needed > takes ? 'good' : plan.needed === 4 ? '' : 'bad' }) : dials.blowsDial(takes)
    if (takes === 0 && !plan && average?.ran_out != null) dials.show({ before: ['If nothing', 'changes, by'], n: average.ran_out_date.replace(/^(\d+) (\w{3})\w*$/, '$1 $2'), after: ['cash', 'runs out'], tone: 'bad' }, first)
    else dials.show(first, second)
    if (app.step === 4) lines = plan ? [el('p', {}, rich(`It was ${years.of_100}. **${money(plan.price)}** the first year${plan.sets_apart > 1 ? `, and **${about(plan.sets_apart)}** kept apart` : ''}.`))] : []
    else if (app.step === 3 && app.alone) lines = [el('p', {}, `${app.alone.start ? date(app.alone.start) : 'First day'}: ${lower(app.result.library[app.alone.blow].name)}.`), el('p', {}, rich(`**It gets through**, with ${about(app.alone.lowest)} left on its worst day.`))]
    else if (years) lines = beside(years)
  }
  note.replaceChildren(...lines)
  if (note.clientWidth < 140 && !narrow()) note.replaceChildren()      // no room beside two wide readings
  under.textContent = small
  $('go').textContent = app.state === 'idle' && app.step !== 5 ? 'Run 10,000 years' : app.step === 5 && app.state === 'idle' ? 'Run the test' : NEXT[app.step]
  if (app.state !== 'run') { const said = $('dials').hidden ? '' : $('dials').innerText.replace(/\s+/g, ' '); if ($('spoken').textContent !== said) $('spoken').textContent = said }
  $('ink').setAttribute('aria-label', app.step === 5 ? '' : app.scope.describe())
  if (narrow()) document.body.style.setProperty('--stick', document.querySelector('.readout').offsetHeight + 'px')
}
/** One thing that the figures do not say by themselves: how many blows, or which one, bring it down. */
function beside(years) {
  const { blows, library } = app.result, own = blows?.sets.filter(app.counted) ?? [], takes = needed()
  if (takes === 1) { const all = own.filter(s => s.blows.length === 1); return [el('p', {}, rich(all.length === 1 ? `One is enough: **${lower(library[all[0].blows[0]].name)}**.` : `**${count(all.length)} blows** are enough, each on its own.`))] }
  if (takes === 2) return [el('p', {}, rich(`No blow brings it down alone. **${count(own.filter(s => s.blows.length === 2).length)} pairs do.**`))]
  if (takes === 3) return [el('p', {}, rich('No pair of blows brings it down. **Three at once do.**'))]
  if (years.got_through === years.n) return [el('p', {}, 'Not one of the ten thousand years runs out of cash.')]
  const month = app.scope.worstMonth
  return month === null || month === undefined ? [] : [el('p', {}, rich(`When cash runs out, it is most often in **${NAMES[month]}**.`))]
}

// ---- tools -----------------------------------------------------------------------------------------------------------------------

$('copy').onclick = async () => {
  const address = await linkOf(app), button = $('copy')
  let ok = true
  try { await navigator.clipboard.writeText(address) } catch { ok = false; history.replaceState(null, '', address) }
  button.textContent = ok ? 'Copied: the company goes inside the link' : 'The link is in the address bar'
  clearTimeout(button.back); button.back = setTimeout(() => { button.textContent = 'Copy link' }, 3200)
}
$('print').onclick = async () => {
  const ok = await (await import('./report.js')).print(app).catch(() => false)
  if (!ok) { $('print').textContent = 'It did not load. Try again'; setTimeout(() => { $('print').textContent = 'Report' }, 3200) }
}
app.letters = async () => (await import('./letters.js')).open(app)
app.drawAdversary = () => drawAdversary(app)
app.openOwn = async () => (await import('./own.js')).open(app)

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
function fit() {
  if (app.scope.layout()) app.scope.draw()
}
addEventListener('resize', () => {
  clearTimeout(settling)
  settling = setTimeout(() => { fit(); pointer(); if (app.step === 3) drawBlows(app); if (app.step === 4) refreshProtect(app); if (app.step === 5) drawProofChart(); app.scope.draw() }, 60)
})

// ---- start -------------------------------------------------------------------------------------------------------------------------

await Promise.all([document.fonts.load('400 12px B612'), document.fonts.load('700 12px B612'), document.fonts.load('700 30px Dial')]).catch(() => 0)
app.scope = new Scope($('scope'), $('cloud'), $('ink'))
await app.core.start()
const given = await companyFromLink().catch(() => null)
if (given) app.own = given
await app.choose(given ?? app.core.examples[0])
app.ready = true
app.core.loadSales()
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {})
