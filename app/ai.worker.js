// The AI side works here, away from the screen: it runs hundreds of tests to choose one question.
import * as ai from '../ai/index.js'
import * as core from '../core/index.js'
import { READER_FILES } from '../config.js'

const sectors = fetch(new URL('../data/sectors.json', import.meta.url)).then(r => r.json())
const sales = fetch(new URL('../data/sales/library.json', import.meta.url)).then(r => r.text()).then(core.loadSales, () => undefined)

/** The referee: the same company, blows, sales and choices as the page. */
const refereeOf = async (company, context, options = {}) => core.portFromCore(company, context, await sales, options)
/** The same company asks many times while somebody moves the days: its referee is made once. */
let last = { key: '', referee: null }
const sameReferee = async (company, context, options) => { const key = JSON.stringify([company, context, options]); if (last.key !== key) last = { key, referee: await refereeOf(company, context, options) }; return last.referee }
/** How long the page waits for a model that was asked for one cause. */
const WAIT = 25_000
const whole = context => ({ channels: [], in_place: [], ...context })

/** `door`: which model may be used; `allowed`: what the person agreed to send to it. The key is used here and kept nowhere. */
function provider(door, allowed) {
  if (door?.kind === 'own') return ai.ownKey({ baseUrl: door.address, model: door.model, key: door.key, allowed })
  if (door?.kind === 'hosted') return ai.hosted(door.address, { allowed })
  return ai.noAI()
}

// ---- the small reader of this browser: another worker, started by this one the first time that somebody opens it ----------------
let local = null, hears = null
/** One reader for the whole page, also when two ask for it at the same time: with two, one can have the model and the other one the question. */
const smallReader = () => (local ??= import('../reader/reader.js').then(({ Reader }) => { const one = new Reader({ files: READER_FILES }); one.addEventListener('message', ({ data }) => { if (data.id === undefined) hears?.(data) }); return one }).catch(e => { local = null; throw e }))

// ---- answers of the large model that were kept, for the examples, when no model is connected --------------------------------------
let kept = null
const recorded = () => (kept ??= fetch(new URL('../data/recorded.json', import.meta.url)).then(r => (r.ok ? r.json() : null), () => null))
/** Gives back what the model answered, in its order; the checks and the engine work as if it had just said it. */
const replay = texts => { let k = 0; return { id: 'recorded', where: 'this-computer', says: '', async ask() { if (k >= texts.length) throw new Error('nothing more was recorded'); return texts[k++] } } }

const sourceOf = s => (s.kind === 'table' ? ai.tableSource(s.id, s.text) : ai.wordsSource(s.text, s.id))

/** The two halves of a cause with the size and the days that the engine plays. */
const eventsOf = (p, referee) => ai.toExtraBlows(p, referee.library).map(b => ({ type: b.type, target: b.target, size: b.size.bad, duration: b.duration.bad, ...(b.share !== undefined && { share: b.share }) }))

/** A cause as the page draws it. */
const plainOf = (referee, from) => c => ({ id: c.id, text: c.proposal.story.text, fatal: c.fatal, least: c.least?.days ?? null, late: Boolean(c.least?.late), longest: c.longest, question: c.question, help: c.help ? { text: c.help.text, protection: c.help.protection, what: c.help.what, price: c.help.price } : null, source: c.source, model: c.model ?? null, cause: { proposal: c.proposal, longest: c.longest, reach: c.reach }, events: eventsOf(c.proposal, referee),
      // it counts, if the owner says so, as often as the rarer of its two blows comes by itself
      blow: c.fatal ? named({ ...core.oneBlow(ai.toExtraBlows(c.proposal, referee.library), c.proposal.later, c.proposal.fact.text), per_year: Math.min(...c.pair.blows.map(b => from.library[b].per_year)) }) : null })

/** What the strong models wrote beforehand, for each trade: data/causes.json, when the page has it. */
let shelf = null
const library = () => (shelf ??= fetch(new URL('../data/causes.json', import.meta.url)).then(r => (r.ok ? r.json() : null), () => null))
/** The causes of the trade of this company that are about its own pairs, each one played by the engine with its own figures. Nothing leaves the page. */
async function fromLibrary(company, known, referee, from, tell) {
  const all = await library(), plain = plainOf(referee, from); let done = 0
  const out = await ai.causesFor(company, known, referee, from, all, { most: 3, onCause: () => tell({ done: ++done }) })
  // the ones that need more days than its readers were asked about go after the others, and say it
  return { causes: [...out.causes.map(plain), ...(out.longer ?? []).map(c => ({ ...plain(c), beyond: all.read_for.days }))], judged: out.judged.map(plain), refused: [], pairs: out.pairs, on: all.written, counts: null, none: null, library: { trade: all.trades[company.sector]?.length ?? 0, played: out.judged.length, fatal: out.judged.filter(c => c.fatal).length, other: out.other_kind ?? 0 } }
}

const jobs = {
  async sectors() { const all = await sectors; return { sectors: Object.entries(all.sectors).map(([id, s]) => ({ id, label: s.label })), countries: Object.keys(all.outside?.tax_rate?.by_country ?? {}) } },
  async build({ draft, options }) { return ai.buildCompany(draft, { ...options, sectors: await sectors }) },
  /** Exactly what a model would get to read, taken from the reader itself with a model that only listens: `yours` is the part with what the person gave. */
  async whatRead({ sources }) {
    let first = null
    await ai.read(sources.map(sourceOf), { id: 'nobody', where: 'this-computer', says: '', async ask(messages) { first ??= messages; return '{}' } })
    return { yours: first.filter(m => m.role === 'user').map(m => m.content).join('\n'), ours: first.filter(m => m.role !== 'user').map(m => m.content).join('\n') }
  },
  async read({ sources, door, allowed }) {
    const made = sources.map(sourceOf)
    // the small reader has this job and no other: it was trained for it alone
    const result = await ai.read(made, door?.kind === 'browser' ? ai.browserModel(await smallReader(), { timeoutMs: 180_000 }) : provider(door, allowed))
    return { ...result, lang: ai.detectLang(sources.map(s => s.text).join(' ').slice(0, 4000)), failed: result.by === 'none' }
  },
  /** A reading of the small model that was kept. Its answers are played again, so the checks are the ones of today. */
  async recordedReading() { const r = await fetch(new URL('../data/reading.json', import.meta.url)).then(x => x.json()); return { words: r.words, on: r.on, seconds: r.seconds, read: { ...await ai.read([ai.wordsSource(r.words, 'words')], replay(r.answers)), lang: 'en' } } },
  /** null = nothing left worth asking; { limit } = there would be more, and we stop here. */
  /** `known`: what the owner has said in another way, and would be asked twice. */
  async question({ draft, options, asked, known = [], lang }) {
    if (asked.length >= ai.MAX_QUESTIONS) return { limit: ai.MAX_QUESTIONS }
    const all = { ...options, sectors: await sectors }, now = ai.buildCompany(draft, all)
    const next = await ai.nextQuestion(draft, all, await refereeOf(now.company, now.context), { asked: [...new Set([...known, ...asked])], lang: lang ?? 'en' })
    return next ?? (asked.length + known.length >= ai.MAX_QUESTIONS ? { limit: asked.length } : null)
  },
  async answer({ text, unit, salesPerDay, lang, currency }) { return ai.readAnswer(text, unit, salesPerDay, lang, currency) },
  /** Exactly what a model would get: the page shows it before anything leaves. */
  async whatGoes({ company, context, options, lang }) { const known = whole(context); return ai.whatAdversarySends(company, known, await refereeOf(company, known, options), lang ?? 'en') },
  /** Each attempt is told as soon as the engine has judged it. */
  /** What was recorded for an example: { on, model, blows }, or null. */
  async whatWasRecorded({ example }) { const r = await recorded(), own = r?.examples[example]; return own ? { on: r.on, model: r.model, blows: own.adversary?.length > 0, cause: r.causes?.[example]?.pairs.length > 0 } : null },
  readerHear(_, tell) { hears = tell; return new Promise(() => {}) },
  async readerDo({ type }) { (await smallReader()).postMessage({ type }); return true },
  /** Is there a library of causes written beforehand? */
  async hasLibrary() { return Boolean(await library()) },
  /** What a model would get to look for one cause: the company in labels and the pairs of the engine. */
  async whatCauseSends({ company, context, options, from }) { const known = whole(context); return ai.whatCauseSends(company, known, await sameReferee(company, known, options), from) },
  /** One cause that would bring two blows of the engine at once. For an example, the answers that were kept, checked and played again by the engine of today. */
  async causes({ company, context, options, from, door, example, library: written }, tell) {
    const known = whole(context), referee = await sameReferee(company, known, options)
    if (written) return fromLibrary(company, known, referee, from, tell)
    const kept_ = example ? (await recorded())?.causes?.[example] : null, about = { counts: kept_?.counts ?? null, none: kept_?.none ?? null }
    if (example && !kept_?.answers.length) return { causes: [], judged: [], refused: [], pairs: kept_?.pairs.length ?? 0, ...about }
    const stop = new AbortController(), late = kept_ ? null : setTimeout(() => stop.abort(), WAIT)      // the page has said by then that nothing came: nothing more is sent
    const out = await ai.causes(company, known, referee, from, kept_ ? replay(kept_.answers) : provider(door, ['company']), { signal: stop.signal, turns: kept_?.answers.length ?? 1, ...(kept_ && { pairs: kept_.pairs, known: kept_.known }) }).finally(() => clearTimeout(late))
    // first the one that ends it for more of the days that it can last
    const plain = plainOf(referee, from), part = c => (c.longest ? (c.longest - c.least) / c.longest : 1), causes = out.causes.map(plain).sort((a, b) => part(b) - part(a))
    return { causes, judged: out.judged.map(plain), refused: out.refused.map(({ reason, said }) => ({ reason, text: typeof said?.cause === 'string' ? said.cause : '' })), pairs: out.pairs.length, on: kept_?.on ?? null, ...about }
  },
  /** The same cause for so many days: its worst day, and the size and the days of each half. */
  async causeDay({ company, context, options, cause, days }) {
    const referee = await sameReferee(company, whole(context), options), p = ai.atDays(cause, days), { day } = referee.judge(ai.toExtraBlows(p, referee.library), p.later, null).alone
    return { day, later: p.later, events: eventsOf(p, referee) }
  },
  /** Where the answer changes, from one day to the longest: { days, how } one after another. And the most that is missing in any of them, for the scale of the chart. */
  async causeZones({ company, context, options, cause }) {
    const { longest } = cause, referee = await sameReferee(company, whole(context), options), out = [], step = Math.max(1, Math.round(longest / 60))
    let deepest = 0
    for (let from = 1, k = 0; from <= longest; from += step, k++) {
      const to = Math.min(longest, from + step - 1), p = ai.atDays(cause, to), v = referee.judge(ai.toExtraBlows(p, referee.library), p.later, null).alone, how = v.ran_out !== null ? 'out' : v.missing > 0 ? 'late' : 'fine', days = to - from + 1
      deepest = Math.max(deepest, v.missing ?? 0)
      if (out.at(-1)?.how === how) out.at(-1).days += days; else out.push({ how, days })
      if (k % 4 === 3) await new Promise(ok => setTimeout(ok))      // somebody may be moving the days meanwhile: that goes first
    }
    return { zones: out, deepest }
  },
  async adversary({ company, context, options, door, lang, example }, tell) {
    const known = whole(context), referee = await refereeOf(company, known, options)
    const out = await ai.adversary(company, known, referee, example ? replay((await recorded()).examples[example].adversary) : provider(door, ['company']), { lang: lang ?? 'en', onRound: round => tell({ round }), onFound: (one, round) => tell({ found: one, round }) })
    // a proposal is one event, or two that come together: for the core it is one blow, with the sentence that the engine ran
    const blowOf = p => {
      const parts = ai.toExtraBlows(p, referee.library), one = core.oneBlow(parts, p.later, p.fact.text)
      // «Premises closed, then sales fall»: with «and» it would read as two blows
      return named(parts[1] ? { ...one, name: `${parts[0].name}${p.later ? ', then' : ' while'} ${one.name.slice(parts[0].name.length + ' and '.length)}` } : one)
    }
    return { found: out.found, rounds: out.rounds, judged: out.judged.length, refused: out.refused.map(({ reason, said }) => ({ reason, story: typeof said?.story === 'string' ? said.story : typeof said === 'string' ? said : '' })), all: example ? (await recorded()).examples[example].adversary.length : 0, reached: out.reached, blows: Object.fromEntries(out.found.map(f => [f.proposal.id, [blowOf(f.proposal)]])) }
  }
}
/** The name of a blow comes from what it is, so that a second search never takes the place, or the acceptance, of another one. */
function named(blow) {
  const text = JSON.stringify([blow.type, blow.target, blow.size, blow.duration, blow.share ?? null, blow.also ?? null, blow.sentence])
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0
  return { ...blow, id: `ai_${blow.type}_${h.toString(36)}` }
}

onmessage = async ({ data }) => {
  const { id, op } = data
  try { postMessage({ id, result: await jobs[op](data, news => postMessage({ id, news })) }) }
  catch (error) { postMessage({ id, error: String(error?.message ?? error) }) }
}
