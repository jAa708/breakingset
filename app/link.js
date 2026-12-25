// The company inside the address, after the # sign: browsers never send that part to a server.
// What goes in comes out equal, or it is refused with words: a company is never cut or mended in silence. Whatever comes in a
// link was written by somebody else, so every field has a shape and a field without one is refused, and the company that they make has to be one
// that the engine can run.

import { LIMIT, TYPES, blowProblem, companyProblem } from './limits.js'

const KEY = 'c=', EXAMPLE = 'e=', VERSION = 2
const MOST = { packed: 60_000, open: 400_000, list: 300, text: 120 }
export class LinkProblem extends Error {}

// ---- the shape of what travels --------------------------------------------------------------------------------------

const fail = (where, why) => { throw new LinkProblem(`${where}: ${why}`) }
const number = (min, max, whole = false) => (v, at) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max && (!whole || Number.isInteger(v)) ? v : fail(at, 'not a number it can take'))
const text = (most = MOST.text) => (v, at) => (typeof v === 'string' && v.length <= most ? v : fail(at, 'not a text it can take'))
const flag = (v, at) => (typeof v === 'boolean' ? v : fail(at, 'not yes or no'))
const oneOf = (...all) => (v, at) => (all.includes(v) ? v : fail(at, 'not one of the known words'))
const maybe = shape => Object.assign((v, at) => shape(v, at), { missing: true })
const list = (shape, least = 0, most = MOST.list) => (v, at) => (Array.isArray(v) && v.length >= least && v.length <= most ? v.map((x, i) => shape(x, `${at}.${i}`)) : fail(at, 'not a list it can take'))
const map = shape => (v, at) => (isObject(v) && Object.keys(v).length <= MOST.list ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k.length <= MOST.text && k !== '__proto__' ? k : fail(at, 'a strange name'), shape(x, `${at}.${k}`)])) : fail(at, 'not a list of names'))
const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v)
const object = fields => (v, at) => {
  if (!isObject(v)) fail(at, 'missing')
  for (const key of Object.keys(v)) if (!Object.hasOwn(fields, key)) fail(`${at}.${key}`, 'not a known field')
  const out = {}
  for (const [key, shape] of Object.entries(fields)) { if (v[key] !== undefined) out[key] = shape(v[key], `${at}.${key}`); else if (!shape.missing) fail(`${at}.${key}`, 'missing') }
  return out
}
const money = number(0, 1e13), share = number(0, 1), days = number(0, 3650, true), rate = number(0, 20), id = text(80)

/** Every field of the engine's Company and of the core's Context and Options that can change a result. */
export const SHAPES = {
  company: object({
    name: text(), sector: text(60), currency: v => (/^[A-Z]{3}$/.test(v) ? v : fail('currency', v === '' ? 'nobody has said it yet' : 'not a currency')), start_day: number(0, 364, true), revenue_per_day: number(1e-6, 1e12), season: list(number(0, 100), 12, 12), cash: money,
    customers: list(object({ id, name: text(), share, pays_in_days: number(-LIMIT.before, LIMIT.days, true), crowd: flag, payroll_share: maybe(share) }), 1),
    suppliers: list(object({ id, name: text(), cost_rate: rate, paid_in_days: days, stops_share: share, buffer_days: days, replace_days: days, stock_days: maybe(days) })),
    other_variable_rate: rate, payroll_month: money, rent_month: money, other_fixed_month: money, owner_month: money, grow_costs: maybe(share), tax_month: maybe(money), scheduled: maybe(list(object({ day: days, amount: money }))), owner_keeps: maybe(list(money, 0, 12)),
    loans: list(object({ id, balance: money, payment_month: money, months_left: number(0, 1200, true) })), line: object({ limit: money, drawn: money, rate_year: number(0, 10) }),
    can_cut: object({ payroll: share, other: share, lag_days: days, notice_days: maybe(days) }),
    insurance: object({ credit_cover: share, interruption_cover: share, interruption_wait_days: days, cyber_cover: share, credit_wait_days: maybe(days), cyber_interruption_cover: maybe(share) })
  }),
  context: object({
    country: maybe(text(2)), tax_rate: maybe(share), taxes_owed: maybe(money), equipment_year: maybe(money), channels: maybe(list(object({ id, name: text(), share, paid_by: maybe(id) }))), systems_share: maybe(share), key_person_share: maybe(share),
    key_person_days: maybe(days), premises_share: maybe(share), buys: maybe(map(text())), imports_share: maybe(share), people: maybe(number(0, 1e7)), region: maybe(oneOf('advanced', 'emerging')), equipment_price: maybe(money), in_place: maybe(list(text(60))), extra_pay: maybe(money), owner_needs: maybe(money)
  }),
  history: object({ month: number(1, 12, true), values: list((v, at) => (v === null ? null : money(v, at)), 12, 36) }),
  options: object({
    edits: maybe(map(object({ per_year: maybe(share), size_median: maybe(money), size_bad: maybe(money), days_median: maybe(days), days_bad: maybe(days), off: maybe(flag) }))),
    extra_blows: maybe(list(object({ id, name: text(), sentence: text(400), type: oneOf(...TYPES), target: (v, at) => (v === null ? null : id(v, at)), per_year: share, size: object({ median: money, bad: money, max: money }), duration: object({ median: rate1(), bad: rate1() }), share: maybe(share),
      also: maybe(object({ type: oneOf(...TYPES), target: (v, at) => (v === null ? null : id(v, at)), size: object({ median: money, bad: money, max: money }), duration: object({ median: rate1(), bad: rate1() }), share: maybe(share), later: days })) }), 0, 40)),
    accepted: maybe(list(id)), crisis: maybe(object({ per_year: maybe(share) })), regain: maybe(object({ part: share, days })), frequency: maybe(oneOf('by-company', 'low', 'high')), season: maybe(flag)
  })
}
function rate1() { return number(0, 36500) }

// ---- there and back --------------------------------------------------------------------------------------------------

async function pour(stream, most) {
  const reader = stream.getReader(), parts = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > most) { reader.cancel().catch(() => {}); throw new LinkProblem('What the link holds is too large.') }
    parts.push(value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const p of parts) { all.set(p, at); at += p.length }
  return all
}
const through = (bytes, stream) => new Blob([bytes]).stream().pipeThrough(stream)
const toText = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') }
const toBytes = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))

/** An example as it came: its name is enough, and it opens with its story, its label and the same years. */
export const isExample = ({ example, changed, history, options = {} }) => Boolean(example) && !changed && !history && !Object.entries(options).some(([k, v]) => k !== 'extra_blows' && v !== undefined && Object.keys(v).length)      // ideas of the AI that nobody counted change nothing
const filled = o => (o && Object.keys(o).length ? o : undefined)
/** Throws a LinkProblem when the company does not fit: half a company would give another result. */
export async function linkOf(app) {
  if (isExample(app)) return location.href.split('#')[0] + '#' + EXAMPLE + app.example
  const { company, context, history, options = {}, origins } = app, guessed = Object.entries(origins ?? {}).filter(([, o]) => o.from === 'typical').map(([path]) => path).slice(0, MOST.list), from = app.example ?? app.invented ?? undefined
  const { edits, extra_blows, accepted, crisis, regain, frequency, season } = options
  const said = { v: VERSION, from, guessed: guessed.length ? guessed : undefined, company, context, history, options: filled(Object.fromEntries(Object.entries({ edits: filled(edits), extra_blows: extra_blows?.length ? extra_blows : undefined, accepted: accepted?.length ? accepted : undefined, crisis, regain, frequency, season: season || undefined }).filter(([, v]) => v !== undefined))) }
  check(said)
  const plain = new TextEncoder().encode(JSON.stringify(said))
  if (plain.length > MOST.open) throw new LinkProblem('This company is too long for a link.')
  const packed = toText(await pour(through(plain, new CompressionStream('deflate-raw')), MOST.packed))
  if (packed.length > MOST.packed) throw new LinkProblem('This company is too long for a link.')
  return location.href.split('#')[0] + '#' + KEY + packed
}
function check(given) {
  const said = shaped(given), wrong = companyProblem(said.company, said.context) ?? strange(said)
  if (wrong) throw new LinkProblem(wrong)
  return said
}
/** What no shape can see: a history without sales, a fall of more than everything, a blow on nobody, something counted that is not there. */
function strange({ company, context, history, options }) {
  if (history && !history.values.some(v => v > 0)) return 'Its months have no sales.'
  for (const [key, edit] of Object.entries(options.edits ?? {})) if (/^(?:sales_fall|credit_cut)\b/.test(key) && (edit.size_bad > 1 || edit.size_median > 1)) return 'It has a fall larger than everything there is.'
  for (const b of options.extra_blows ?? []) { const wrong = blowProblem(b, company, context); if (wrong) return wrong }
  if ((options.accepted ?? []).some(id => !options.extra_blows?.some(b => b.id === id))) return 'It counts a blow that it does not bring.'
  return null
}
function shaped({ company, context, history, options }) {
  return { company: SHAPES.company(company, 'company'), context: SHAPES.context(context ?? {}, 'context'), history: history === undefined ? undefined : SHAPES.history(history, 'history'), options: options === undefined ? {} : SHAPES.options(options, 'options') }
}

/** null = the address carries no company. A LinkProblem = it carries one that cannot be opened: the page says so. */
export async function companyFromLink(hash = location.hash) {
  const asked = new URLSearchParams(hash.replace(/^#/, '')), packed = asked.get('c')
  if (packed === null) return /^[a-z][a-z0-9_]{1,30}$/.test(asked.get('e') ?? '') ? { example: asked.get('e') } : null
  if (packed.length > MOST.packed) throw new LinkProblem('The link is too long.')
  let said
  try { said = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await pour(through(toBytes(packed), new DecompressionStream('deflate-raw')), MOST.open))) }
  catch (error) { throw error instanceof LinkProblem ? error : new LinkProblem('The link is broken or incomplete.') }
  if (!isObject(said) || said.v !== VERSION) throw new LinkProblem('The link is of another version of this page.')
  const { company, context, history, options } = check(said)
  const from = said.from === undefined ? null : id(said.from, 'from'), guessed = said.guessed === undefined ? [] : list(text(80))(said.guessed, 'guessed')
  return { own: true, id: 'link', company, context, origins: Object.fromEntries(guessed.map(path => [path, { from: 'typical', source: 'a guess of the page where this link was made' }])), invented: from, history, options }
}
