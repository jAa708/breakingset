// The only file that knows where the figures come from. The page asks here and gets the messages of core/src/types.ts.
//
// A question is one object, { company, context, options }, made in one place (main.js): the history of sales, the blows changed by hand
// and the switches travel with it to every worker, or none of them could be trusted to answer about the same company.
// Three workers share it so that nothing waits for something slower: the years (the drawing), what breaks the company, and the plans.
// A new question cancels the one before.

import { SALES } from './sizes.js'

const CORE = new URL('../core/worker.js', import.meta.url)
const DATA = new URL('../data/', import.meta.url)

/** One worker that answers jobs by number. */
class Line {
  constructor(url) {
    this.waiting = new Map(); this.next = 1
    this.worker = new Worker(url, { type: 'module' })
    this.worker.onmessage = ({ data }) => {
      const job = this.waiting.get(data.id)
      if (!job) return
      if (data.type === 'progress') { job.tell?.(data.progress); return }
      this.waiting.delete(data.id)
      if (data.type === 'result' || data.type === 'loaded') job.yes(data.result)
      else job.no(Object.assign(new Error(data.message ?? data.type), { cancelled: data.type === 'cancelled' }))
    }
    this.worker.onerror = e => { for (const job of this.waiting.values()) job.no(new Error(e.message || 'The calculation stopped')); this.waiting.clear() }
  }
  ask(message, tell) {
    const id = this.next++
    return new Promise((yes, no) => { this.waiting.set(id, { yes, no, tell }); this.worker.postMessage({ ...message, id }) })
  }
}
const quietly = e => { if (!e.cancelled) throw e }

export class Core {
  async start() {
    this.lines = { years: new Line(CORE), blows: new Line(CORE), plans: new Line(CORE) }
    this.examples = await this.readExamples()
  }

  async readExamples() {
    const all = await fetch(new URL('examples/all.json', DATA)).then(r => r.json())
    return all.examples.map(({ entry, example }) => {
      const about = { ...example.about, ...entry }
      return { id: entry.file.replace(/\.json$/, ''), tab: about.tab, about, company: example.company, context: example.context, history: example.history }
    })
  }

  /** The sales that real businesses lived. 1.6 MB, asked for after the first paint; every question waits for it. */
  loadSales() {
    this.sales ??= fetch(new URL('sales/library.json', DATA)).then(r => { if (!r.ok) throw new Error('missing'); return this.received(r) })
      .then(sales => Promise.all(Object.values(this.lines).map(line => line.ask({ op: 'load', sales }))))
      .catch(() => { this.sales = null })                    // the core falls back on a formula and `settings.sales_from` says so
    return this.sales
  }
  /** The text of an answer, telling on the way how much of it is here. */
  async received(answer) {
    if (!answer.body?.getReader) return answer.text()
    const reader = answer.body.getReader(), words = new TextDecoder()
    let text = '', bytes = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return text + words.decode()
      text += words.decode(value, { stream: true }); bytes += value.length; this.arrived = Math.min(.99, bytes / SALES); this.onArrive?.()
    }
  }
  stop() { this.turn = (this.turn ?? 0) + 1; return this.turn }

  /** The whole test. `tell` gets the parts as they are ready. */
  async run(question, tell) {
    const turn = this.stop(), mine = () => turn === this.turn
    await this.loadSales()
    if (!mine()) return
    const part = (line, parts, own) => this.lines[line].ask({ op: 'run', ...ask(question, { parts }) }, p => { if (mine() && own.includes(p.kind)) tell(p) }).catch(quietly)
    // whoever asks for something that can wait, waits for this: a worker leaves what it is doing for a new question
    await (this.whole = Promise.all([
      part('years', ['average', 'years', 'range'], ['start', 'average', 'years-chunk', 'years', 'range']),
      part('blows', ['blows', 'why'], ['blows', 'counts', 'why', 'looking']),
      part('plans', ['plans'], ['remedy', 'first-step', 'plans-working', 'plans', 'looking'])
    ]))
  }

  /** The blows that the AI proposed, tried apart: they never touch what was found without them. */
  async proposed(question, extra_blows) {
    // what breaks the company does not depend on the random years, so a few are enough
    const out = {}
    await this.lines.blows.ask({ op: 'run', ...ask(question, { parts: ['blows'], extra_blows, years: 200 }) }, p => { if (p.kind === 'start') out.library = p.library; if (p.kind === 'blows') out.blows = p.blows }).catch(quietly)
    return out.blows ? out : null
  }

  /** One set of blows, on its days, with a plan in place or without it. */
  oneSet(question, events, plan) {
    return this.lines.blows.ask({ op: 'set', ...ask(question), events: events.map(({ blow, day }) => ({ blow, day })), plan: plan?.items.map(({ protection, level }) => ({ protection, level })) })
      .then(set => ({ ...set, ran_out: set.ran_out >= 0 ? set.ran_out : null }))
  }

  /** One cause that brings two things: both are played from its worst day. Each half is an event of its own, so the chart also has the year with only one of them. `L`: how many blows the library of this question has. */
  async oneCause(question, cause, L) {
    const { company, context, options } = question, had = options.extra_blows ?? []
    const halves = cause.events.map((e, i) => ({ id: `ai_cause_${i}`, name: e.name, sentence: e.text, type: e.type, target: e.target ?? null, per_year: .02, size: { median: e.size, bad: e.size, max: e.size }, duration: { median: e.duration, bad: e.duration }, ...(e.share !== undefined && { share: e.share }) }))
    const set = await this.oneSet({ company, context, options: { ...options, extra_blows: [...had, ...halves] } }, halves.map((_, i) => ({ blow: L + i, day: cause.day + (i ? cause.later ?? 0 : 0) })))
    return Object.assign(set, { names: halves.map(h => h.name), first: L })
  }

  /** Any plan, also one that a person puts together: its years, its price and its pairs, on every date. */
  planOf(question, items, tell) {
    const turn = this.turn
    return this.lines.plans.ask({ op: 'plan', ...ask(question), plan: items }, p => { if (turn === this.turn) tell?.(p) }).then(r => (turn === this.turn ? r?.plan ?? r : null), e => { if (!e.cancelled) throw e; return null })
  }

  /** The ten thousand years living with a plan, slice by slice. Only the last plan asked for goes on. */
  yearsWith(question, plan, tell) {
    const turn = this.turn
    return this.lines.years.ask({ op: 'plan-years', ...ask(question), plan: plan.items.map(({ protection, level }) => ({ protection, level })) }, p => { if (turn === this.turn && p.kind === 'years-chunk') tell(p.chunk) }).then(() => turn === this.turn, e => { if (!e.cancelled) throw e; return false })
  }

  /** What nobody gave, from the figure that moves the result most: one or two seconds, and never before the result that somebody waits for. `still`: is it still wanted. */
  async guesses(question, still = () => true) {
    await this.loadSales()
    for (;;) {
      await Promise.resolve(this.whole).catch(() => {})
      if (!still()) return []
      try { return await this.lines.blows.ask({ op: 'guesses', ...ask(question) }) } catch (e) { if (!e.cancelled) { console.warn(e); return [] } await new Promise(ok => setTimeout(ok, 300)) }
    }
  }

  /** While a number is being dragged: the average year and a few hundred years. */
  async quick(question, tell) {
    const turn = this.stop()
    await this.loadSales()
    if (turn !== this.turn) return
    return this.lines.years.ask({ op: 'run', ...ask(question, { parts: ['average', 'years'], years: 600 }) }, p => { if (turn === this.turn) tell(p) }).catch(() => {})
  }

  /** The average year alone, and what the core filled in: what the page shows before anybody presses the button. */
  average(question) {
    return new Promise((yes, no) => {
      let start
      this.lines.years.ask({ op: 'run', ...ask(question, { parts: ['average'] }) }, p => { if (p.kind === 'start') start = p; if (p.kind === 'average') yes({ start, average: p.average }) }).then(() => no(new Error('No average year')), no)
    })
  }
}
const ask = ({ company, context, options }, more = {}) => ({ company, context, options: { ...options, ...more } })

/** The facts that a letter may use, made by the core from the result on screen. */
export async function factsOf(app, plan) {
  const r = { ...app.result, company: app.run.company, context: app.run.context }
  return (await import('../core/facts.js')).facts(r, plan)
}
