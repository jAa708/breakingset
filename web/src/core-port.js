// The only file that knows where the figures come from. The page asks here and gets the messages of core/src/types.ts.
//
// Three workers share one question, so that nothing waits for something slower: the years (the drawing), what breaks the
// company, and the plans. A new question cancels the one before.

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

export class Core {
  async start() {
    this.lines = { years: new Line(CORE), blows: new Line(CORE), plans: new Line(CORE) }
    this.examples = await this.readExamples()
  }

  async readExamples() {
    const names = await fetch(new URL('examples/index.json', DATA)).then(r => r.json())
    return Promise.all((names.examples ?? names).map(async entry => {
      const file = typeof entry === 'string' ? entry : entry.file
      const example = await fetch(new URL('examples/' + file, DATA)).then(r => r.json())
      const about = { ...example.about, ...(typeof entry === 'string' ? {} : entry) }
      return { id: file.replace(/\.json$/, ''), tab: about.tab, about, company: example.company, context: example.context, history: example.history }
    }))
  }

  /** The sales that real businesses lived. 1.6 MB, asked for after the first paint; every question waits for it. */
  loadSales() {
    this.sales ??= fetch(new URL('sales/library.json', DATA)).then(r => r.text())
      .then(sales => Promise.all(Object.values(this.lines).map(line => line.ask({ op: 'load', sales }))))
      .catch(() => { this.withoutSales = true })
    return this.sales
  }

  /** The whole test. `tell` gets the parts as they are ready. */
  async run(company, context, options, tell) {
    const turn = this.turn = (this.turn ?? 0) + 1
    await this.loadSales()
    if (turn !== this.turn) return
    // Blows found by the AI are tried in the triangle; only those the person accepted are counted in the years and in the plans.
    const { extra_blows = [], accepted = [], ...rest } = options
    const taken = extra_blows.filter(b => accepted.includes(b.id)), others = extra_blows.filter(b => !accepted.includes(b.id))
    const part = (line, parts, own) => this.lines[line].ask({ op: 'run', company, context, options: { ...rest, extra_blows: parts.includes('blows') ? [...taken, ...others] : taken, parts } },
      p => { if (turn === this.turn && own.includes(p.kind)) tell(p, line) }).catch(e => { if (!e.cancelled) throw e })
    await Promise.all([
      part('years', ['average', 'years'], ['start', 'average', 'years-chunk', 'years']),
      part('blows', ['blows'], ['start', 'blows']).then(() => part('blows', ['why'], ['why'])),
      part('plans', ['years', 'plans'], ['plans-working', 'plans'])
    ])
  }

  /** Only the triangle, with the blows of the AI in it. */
  again(company, context, { extra_blows = [], accepted = [], ...rest }, tell) {
    const order = [...extra_blows.filter(b => accepted.includes(b.id)), ...extra_blows.filter(b => !accepted.includes(b.id))]
    return this.lines.blows.ask({ op: 'run', company, context, options: { ...rest, extra_blows: order, parts: ['blows'] } }, tell).catch(e => { if (!e.cancelled) throw e })
  }

  /** The same set of blows with a plan in place. */
  withPlan(company, context, { extra_blows = [], accepted = [], ...rest }, set, plan) {
    const order = [...extra_blows.filter(b => accepted.includes(b.id)), ...extra_blows.filter(b => !accepted.includes(b.id))]
    return this.lines.blows.ask({ op: 'set', company, context, options: { ...rest, extra_blows: order }, events: set.events.map(({ blow, day }) => ({ blow, day })), plan: plan.items.map(({ protection, level }) => ({ protection, level })) })
  }

  /** While a number is being dragged: the average year and a few hundred years. */
  async quick(company, context, options, tell, parts = ['average', 'years']) {
    const turn = this.turn = (this.turn ?? 0) + 1
    await this.loadSales()
    if (turn !== this.turn) return
    return this.lines.years.ask({ op: 'run', company, context, options: { ...options, extra_blows: (options.extra_blows ?? []).filter(b => options.accepted?.includes(b.id)), accepted: undefined, parts, years: 600 } }, p => { if (turn === this.turn) tell(p) }).catch(() => {})
  }

  /** The average year alone: what the chart shows before anybody presses the button. */
  average(company, context, options = {}) {
    return new Promise((yes, no) => {
      this.lines.years.ask({ op: 'run', company, context, options: { edits: options.edits, parts: ['average'] } }, p => { if (p.kind === 'average') yes(p.average) }).catch(no)
    })
  }
}

/** The facts that a letter may use, made by the core from the result on screen. */
export async function factsOf(app, plan) {
  const r = { company: app.company, context: app.context, ...app.result }
  try { return (await import('../core/facts.js')).facts(r, plan) } catch { return [{ id: 'COMPANY', text: 'name of the company', value: app.company.name }] }
}
