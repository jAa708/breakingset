// The AI side works here, away from the screen: it runs hundreds of tests to choose one question.
import * as ai from '../ai/index.js'
import * as engine from '../engine/index.js'
import * as core from '../core/index.js'

const sectors = fetch(new URL('../data/sectors.json', import.meta.url)).then(r => r.json())
const sales = fetch(new URL('../data/sales/library.json', import.meta.url)).then(r => r.text()).then(core.loadSales, () => undefined)

/** The referee: the same blows and the same sales as the page. */
const refereeOf = async (company, context) => ai.engineFromCore(core, engine, company, context, { sales: await sales })
const whole = context => ({ channels: [], in_place: [], ...context })

/** `door`: which model may be used; `allowed`: what the person agreed to send to it. The key is used here and kept nowhere. */
function provider(door, allowed) {
  if (door?.kind === 'own') return ai.ownKey({ baseUrl: door.address, model: door.model, key: door.key, allowed })
  if (door?.kind === 'hosted') return ai.hosted(door.address, { allowed })
  if (door?.kind === 'browser') return ai.browserModel(door.port)
  return ai.noAI()
}

const jobs = {
  async sectors() { return Object.entries((await sectors).sectors).map(([id, s]) => ({ id, label: s.label })) },
  async build({ draft, options }) { return ai.draftToCompany(draft, { ...options, sectors: await sectors }) },
  async read({ sources, door, allowed }) {
    const made = sources.map(s => (s.kind === 'table' ? ai.tableSource(s.id, s.text) : ai.wordsSource(s.text, s.id)))
    const result = await ai.read(made, provider(door, allowed))
    return { ...result, lang: ai.detectLang(sources.map(s => s.text).join(' ').slice(0, 4000)), failed: result.by === 'none' }
  },
  async question({ draft, options, asked, lang }) {
    const all = { ...options, sectors: await sectors }, now = ai.draftToCompany(draft, all)
    return ai.nextQuestion(draft, all, await refereeOf(now.company, now.context), { asked }, ai.noAI(), lang ?? 'en')
  },
  async answer({ text, unit, salesPerDay, lang }) { return ai.readAnswer(text, unit, salesPerDay, lang) },
  /** Each attempt is told as soon as the engine has judged it. */
  async adversary({ company, context, door, lang }, tell) {
    const known = whole(context), referee = await refereeOf(company, known)
    const options = { lang: lang ?? 'en', onRound: round => tell({ round }), onFound: (found, round) => tell({ found, round }) }
    const { found, rounds } = await ai.adversary(company, known, referee, provider(door, ['company']), options)
    return { found, rounds, blows: Object.fromEntries(found.map(f => [f.proposal.id, ai.toExtraBlow(f.proposal, referee.library)])) }
  },
  async advise({ task, facts, door, allowed, lang }) { return ai.advise(task, facts, provider(door, allowed ?? []), lang ?? 'en') }
}

onmessage = async ({ data }) => {
  const { id, op } = data
  try { postMessage({ id, result: await jobs[op](data, news => postMessage({ id, news })) }) }
  catch (error) { postMessage({ id, error: String(error?.message ?? error) }) }
}
