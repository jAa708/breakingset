// Plays company.json as PLAN.md says. From the root of the repository: node evidence/real-cases/knp/play.ts > evidence/real-cases/knp/out.txt
import { readFileSync } from 'node:fs'
import { loadSales, runNow, oneSet, open, survival, dateOf } from '../../../core/src/index.ts'

const here = new URL('.', import.meta.url), doc = JSON.parse(readFileSync(new URL('company.json', here), 'utf8')), lib = loadSales(readFileSync(new URL('../../../data/sales/library.json', here), 'utf8'))
type Root = { company: any; context: any }
const strict: Root = { company: doc.company, context: doc.context }
const kind: Root = structuredClone(strict); kind.company.line.limit = doc.kind.limit; Object.assign(kind.company.loans[0], doc.kind.loan)
const k = (v: number) => `${v < 0 ? '-' : ''}£${Math.abs(Math.round(v / 1000)).toLocaleString('en-US')}k`
// The usual case of the two blows, written in the place of the bad one: median size, median days, half of the sales.
const LIB = JSON.parse(readFileSync(new URL('../../../data/blows.json', here), 'utf8')).blows, of = (id: string) => LIB.find((b: any) => b.id === id)
const usualEdits = { cyberattack: { size_bad: of('cyberattack').size.median, days_bad: of('cyberattack').duration.median }, credit_cut: { size_bad: of('credit_cut').size.median } }
const ATTACK = 12, CREDIT = 36                                                   // 13 June and 7 July 2023, from 1 June 2023

function four(r: Root, usual: boolean) {
  const x = structuredClone(r.context); if (usual && x.systems_share === undefined) x.systems_share = of('cyberattack').share.typical
  const o: any = { sales: lib, years: 1, edits: usual ? usualEdits : {} }, rows = open(r.company, x, o).rows, at = (id: string) => rows.findIndex((b: any) => b.id === id)
  const a = { blow: at('cyberattack'), day: ATTACK }, c = { blow: at('credit_cut'), day: CREDIT }
  return [[], [a], [c], [a, c]].map((events) => oneSet(r.company, x, o, events))
}
const word = (s: any) => s.outcome === 'runs-out' ? `OUT ${s.ran_out_date} (day ${s.ran_out}), misses pay from ${s.hole.from_date}, worst ${k(-s.hole.deepest)}${s.hole.recovers === null ? ', does not recover' : `, back ${s.hole.recovers_date}`}` : `${s.outcome}, lowest room ${k(Math.min(...s.money))}`
const NAMES = ['no blow', 'attack alone', 'credit cut alone', 'both']
const short = (r: Root, usual: boolean) => four(r, usual).map((s: any) => s.outcome === 'runs-out' ? `out d${s.ran_out}` : s.outcome === 'gets-through' ? 'through' : s.outcome).map((v) => v.padEnd(16)).join('')
const verdict = (r: Root, usual: boolean) => { const o = four(r, usual).map((s: any) => s.outcome === 'runs-out'); return o[0] ? 'NONE' : o[1] || o[2] ? `ONE(${[o[1] && 'attack', o[2] && 'credit'].filter(Boolean).join('+')})` : o[3] ? 'TWO' : 'NEVER' }

for (const [name, r] of [['STRICT', strict], ['KIND', kind]] as const) {
  console.log(`\n================ ${name} · day 0 = ${dateOf(r.company.start_day, 0)}`)
  for (const usual of [false, true]) { console.log(`--- ${usual ? 'usual' : 'bad'} case, real dates`); four(r, usual).forEach((s, i) => console.log(`${NAMES[i].padEnd(17)} ${word(s)}`)) }
}

console.log('\n================ SENSITIVITY, one row at a time. Columns: no blow, attack, credit cut, both')
const set = (r: Root, f: (c: any, x: any) => void): Root => { const n = structuredClone(r); f(n.company, n.context); return n }
const others = (v: any) => (c: any) => { c.suppliers[1].cost_rate = v.others; c.other_fixed_month = v.fixed }
const ROWS: [string, (c: any, x: any) => void][] = [
  ['as it is', () => {}],
  ['credit limit = used', (c) => { c.line.limit = c.line.drawn }], ['credit limit 80 % of invoices', (c) => { c.line.limit = doc.kind.limit }], ['credit limit 90 % of invoices', (c) => { c.line.limit = doc.other.limit_90 }],
  ['bank loans as the accounts', (c) => { Object.assign(c.loans[0], strict.company.loans[0]) }], ['bank loans at the real pace', (c) => { Object.assign(c.loans[0], doc.kind.loan) }],
  ['bills that move: 55 %', others(doc.other.costs_low)], ['bills that move: 91 %', others(doc.other.costs_high)],
  ['customers pay in 57', (c) => { c.customers[0].pays_in_days = 57 }], ['customers pay in 77', (c) => { c.customers[0].pays_in_days = 77 }],
  ['suppliers in 33', (c) => c.suppliers.forEach((s: any) => { s.paid_in_days = 33 })], ['suppliers in 70', (c) => c.suppliers.forEach((s: any) => { s.paid_in_days = 70 })],
  ['computers: 25 % of sales', (_, x) => { x.systems_share = .25 }], ['computers: 100 % of sales', (_, x) => { x.systems_share = 1 }],
  ['taxes owed, on day 20', (_, x) => { x.taxes_owed = doc.other.taxes_owed }], ['interest 8.75 %', (c) => { c.line.rate_year = doc.other.rate_high }],
  ['machines: none', (_, x) => { x.equipment_year = 0 }], ['machines: £1.1m', (_, x) => { x.equipment_year = doc.other.equipment_high }],
  ['tax on profits, 25 %', (c) => { delete c.tax_month }], ['no cuts', (c) => { c.can_cut.payroll = 0; c.can_cut.other = 0 }], ['deeper cuts', (c) => { c.can_cut.payroll = .4; c.can_cut.other = .5 }],
  ['cyber policy of £1m', (c) => { c.insurance.cyber_cover = Math.min(1, 1e6 / (of('cyberattack').size.bad * c.revenue_per_day)) }],
  ['cash 10 % less', (c) => { c.cash = Math.round(c.cash * .9) }], ['cash 10 % more', (c) => { c.cash = Math.round(c.cash * 1.1) }], ['cash of a year before', (c) => { c.cash = doc.other.cash_before }],
]
for (const [name, r] of [['STRICT', strict], ['KIND', kind]] as const) for (const usual of [false, true]) {
  console.log(`--- ${name}, ${usual ? 'usual' : 'bad'} case`)
  for (const [what, f] of ROWS) { const n = set(r, f); console.log(`${what.padEnd(30)} ${short(n, usual)} ${verdict(n, usual)}`) }
}

console.log('\n================ KIND: from how much unused credit each result changes (bisection, £10k)')
for (const usual of [false, true]) for (const i of [0, 1, 2, 3]) {
  const out = (room: number) => (four(set(kind, (c) => { c.line.limit = c.line.drawn + room }), usual)[i] as any).outcome === 'runs-out'
  let a = 0, b = 60e6; if (!out(a)) { console.log(`${usual ? 'usual' : 'bad  '} ${NAMES[i].padEnd(17)} gets through with no unused credit`); continue } if (out(b)) { console.log(`${usual ? 'usual' : 'bad  '} ${NAMES[i].padEnd(17)} runs out even with £60m`); continue }
  while (b - a > 1e4) { const m = (a + b) / 2; if (out(m)) a = m; else b = m }
  console.log(`${usual ? 'usual' : 'bad  '} ${NAMES[i].padEnd(17)} gets through from ${k(b)} of unused credit`)
}

console.log('\n================ AFTER THE FACT: £3.2m of the tax office due on day 36 (7 July 2023), which the administrators do say')
for (const [name, r] of [['STRICT', strict], ['KIND', kind]] as const) for (const usual of [false, true]) { const n = set(r, (c) => { c.scheduled = [{ day: CREDIT, amount: 3_200_000 }] }), s = four(n, usual); console.log(`${name} ${usual ? 'usual' : 'bad'} · that alone: ${word(s[0])} · with the attack: ${word(s[1])}`) }

if (process.argv.includes('--quick')) process.exit(0)
for (const [name, r] of [['STRICT', strict], ['KIND', kind]] as const) {
  const v: any = runNow(r.company, r.context, { sales: lib })
  console.log(`\n================ ${name} as the page plays it · ${v.years.got_through} of ${v.years.n} years · range ${v.range.text}`)
  console.log('accounts:', v.average.accounts.text); console.log('today:', v.average.text); if (v.average.repair) console.log('repair:', v.average.repair.text)
  console.log('alone:', v.blows.alone.map((a: any) => `${v.library[a.blow].name}: ${a.breaks ? 'out ' + a.breaks_day : 'lowest ' + k(a.lowest)}`).join(' | '))
  console.log('needed:', v.blows.needed, '· pairs:', v.blows.sets.length); for (const s of v.blows.sets.slice(0, 8)) console.log('  ', s.came_text, '·', s.text)
  console.log('first step:', v.plans.first_step?.text ?? 'none'); console.log('plans:', v.plans.text); for (const p of v.plans.plans.slice(0, 12)) console.log(`   £${Math.round(p.money)} -> ${p.got_through} · ${p.items.map((t: any) => t.protection + t.level).join(', ')}`)
  console.log('why:', v.why.text); console.log('left out:', v.left_out?.map((l: any) => l.id ?? l.name).join(', '))
}
