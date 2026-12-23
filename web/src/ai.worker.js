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
  adversary: hunt,
  async advise({ task, facts, door, allowed, lang }) { return ai.advise(task, facts, provider(door, allowed ?? []), lang ?? 'en') }
}

/** Up to four rounds, told one by one: the model proposes, the engine judges, and the next round starts from what happened. */
async function hunt({ company, context, door, lang }, tell) {
  const known = whole(context), engine_ = await refereeOf(company, known), model = provider(door, ['company']), found = [], blows = {}
  let news = '', rounds = 0
  const teller = { ...model, ask: (messages, o) => model.ask(news ? messages.map(m => (m.role === 'user' ? { ...m, content: m.content.replace('This is the first round.', news) } : m)) : messages, o) }
  for (let round = 1; round <= 4 && found.filter(f => f.lethal).length < 3; round++) {
    tell({ round })
    const r = await ai.adversary(company, known, engine_, teller, { rounds: 1, lang: lang ?? 'en' })
    if (!r.rounds) break
    rounds = round
    const fresh = r.found.filter(f => !found.some(g => g.proposal.type === f.proposal.type && g.proposal.target === f.proposal.target && g.proposal.size === f.proposal.size && g.proposal.duration === f.proposal.duration))
    for (const f of fresh) {
      f.proposal.id = `R${round}${f.proposal.id}`
      blows[f.proposal.id] = ai.toExtraBlow(f.proposal, engine_.library)
      found.push(f); tell({ found: f, round })
    }
    news = [`Results of round ${round}, given by the engine:`, ...fresh.map(outcome), 'Propose others: more likely, or able to break the company together with a blow it survives alone. Do not repeat a proposal.'].join('\n')
  }
  return { found, blows, rounds }
}
function outcome({ proposal: p, alone, lethal }) {
  const what = `- ${p.type}${p.target_name ? ` on ${p.target_name}` : ''}, size ${p.size.toPrecision(3)}, ${p.duration} days`
  if (!lethal) return `${what}: survived, lowest cash and credit left ${Math.round(alone.min_room)}, also with every blow of the library`
  return lethal.with.length ? `${what}: survived alone, ran out of cash on day ${lethal.broke} together with ${lethal.with.map(w => w.name).join(' and ')}` : `${what}: the company ran out of cash on day ${lethal.broke}`
}

onmessage = async ({ data }) => {
  const { id, op } = data
  try { postMessage({ id, result: await jobs[op](data, news => postMessage({ id, news })) }) }
  catch (error) { postMessage({ id, error: String(error?.message ?? error) }) }
}
