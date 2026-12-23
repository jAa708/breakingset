// The company inside the address, after the # sign: browsers never send that part to a server.
// Whatever comes in a link was written by somebody else, so every field is checked before it is used.

const KEY = 'c='
const LIMITS = { text: 80, list: 12, size: 40000 }

const pipe = async (bytes, through) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer())
const toText = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const toBytes = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))

export async function linkOf(app) {
  const plain = JSON.stringify({ v: 1, company: app.company, context: app.context, history: app.history, edits: app.options.edits, example: app.example }, (_, v) => (typeof v === 'number' ? +v.toPrecision(7) : v))
  const packed = await pipe(new TextEncoder().encode(plain), new CompressionStream('deflate-raw'))
  return location.href.split('#')[0] + '#' + KEY + toText(packed)
}

export async function companyFromLink(hash = location.hash) {
  const packed = new URLSearchParams(hash.replace(/^#/, '')).get('c')
  if (!packed || packed.length > LIMITS.size) return null
  const text = new TextDecoder().decode(await pipe(toBytes(packed), new DecompressionStream('deflate-raw')))
  if (text.length > LIMITS.size * 5) return null
  const said = JSON.parse(text)
  if (said.v !== 1) return null
  const company = cleanCompany(said.company), context = cleanContext(said.context)
  return { own: true, id: 'link', company, context, origins: null, history: cleanHistory(said.history), options: said.edits ? { edits: cleanEdits(said.edits) } : {} }
}

const text = (v, other) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, LIMITS.text) : other)
const number = (v, most = 1e13, other = 0) => (Number.isFinite(v) && v >= 0 ? Math.min(v, most) : other)
const whole = (v, most, other = 0) => Math.round(number(v, most, other))
const some = v => (Array.isArray(v) ? v.slice(0, LIMITS.list).filter(x => x && typeof x === 'object') : [])
const share = v => (v === undefined || v === null ? undefined : number(v, 1))

export function cleanCompany(c) {
  if (!c || typeof c !== 'object') throw new TypeError('No company in the link')
  const season = Array.isArray(c.season) && c.season.length === 12 ? c.season.map(v => number(v, 100, 1)) : new Array(12).fill(1)
  const out = {
    name: text(c.name, 'My company'), sector: text(c.sector, ''), currency: /^[A-Z]{3}$/.test(c.currency) ? c.currency : 'USD', start_day: whole(c.start_day, 364),
    revenue_per_day: number(c.revenue_per_day), season: season.some(v => v > 0) ? season : new Array(12).fill(1), cash: number(c.cash),
    customers: some(c.customers).map((k, i) => ({ id: text(k.id, 'c' + i), name: text(k.name, 'Customer ' + (i + 1)), share: number(k.share, 1), pays_in_days: whole(k.pays_in_days, 365), crowd: k.crowd === true })),
    suppliers: some(c.suppliers).map((s, i) => ({ id: text(s.id, 's' + i), name: text(s.name, 'Supplier ' + (i + 1)), cost_rate: number(s.cost_rate, 5), paid_in_days: whole(s.paid_in_days, 365), stops_share: number(s.stops_share, 1), buffer_days: whole(s.buffer_days, 365), replace_days: whole(s.replace_days, 365) })),
    other_variable_rate: number(c.other_variable_rate, 5), payroll_month: number(c.payroll_month), rent_month: number(c.rent_month), other_fixed_month: number(c.other_fixed_month), owner_month: number(c.owner_month),
    loans: some(c.loans).map((l, i) => ({ id: text(l.id, 'l' + i), balance: number(l.balance), payment_month: number(l.payment_month), months_left: whole(l.months_left, 600) })),
    line: { limit: number(c.line?.limit), drawn: number(c.line?.drawn), rate_year: number(c.line?.rate_year, 5) },
    can_cut: { payroll: number(c.can_cut?.payroll, 1), other: number(c.can_cut?.other, 1), lag_days: whole(c.can_cut?.lag_days, 365, 30) },
    insurance: { credit_cover: number(c.insurance?.credit_cover, 1), interruption_cover: number(c.insurance?.interruption_cover, 1), interruption_wait_days: whole(c.insurance?.interruption_wait_days, 365), cyber_cover: number(c.insurance?.cyber_cover, 1) }
  }
  if (!out.customers.some(k => k.share > 0)) out.customers = [{ id: 'all', name: 'Customers', share: 1, pays_in_days: 0, crowd: true }]
  return out
}
export function cleanContext(x = {}) {
  x = x && typeof x === 'object' ? x : {}
  const out = {
    channels: some(x.channels).map((k, i) => ({ id: text(k.id, 'k' + i), name: text(k.name, 'Channel ' + (i + 1)), share: number(k.share, 1) })),
    systems_share: share(x.systems_share), key_person_share: share(x.key_person_share), premises_share: share(x.premises_share), imports_share: share(x.imports_share),
    key_person_days: x.key_person_days ? whole(x.key_person_days, 365) : undefined, people: x.people ? whole(x.people, 1e6) : undefined, equipment_price: x.equipment_price ? number(x.equipment_price) : undefined,
    region: x.region === 'advanced' || x.region === 'emerging' ? x.region : undefined, in_place: Array.isArray(x.in_place) ? x.in_place.filter(v => typeof v === 'string').slice(0, 30) : undefined
  }
  for (const key of Object.keys(out)) if (out[key] === undefined) delete out[key]
  return out
}
function cleanHistory(h) {
  if (!h || !Array.isArray(h.values) || h.values.length < 12) return undefined
  return { month: Math.min(12, Math.max(1, whole(h.month, 12, 12))), values: h.values.slice(-36).map(v => (v === null ? null : number(v))) }
}
function cleanEdits(edits) {
  const fields = ['per_year', 'size_median', 'size_bad', 'days_median', 'days_bad']
  return Object.fromEntries(Object.entries(edits).slice(0, 40).filter(([, e]) => e && typeof e === 'object').map(([key, e]) => [key.slice(0, 120), Object.fromEntries(fields.filter(f => f in e).map(f => [f, number(e[f], 1e6)]))]))
}
