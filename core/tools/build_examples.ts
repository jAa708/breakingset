// Writes data/examples/: six invented companies. Each figure is the typical one of its sector (data/sectors.json) unless `chosen` says why not.
// node core/tools/build_examples.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { accountsOf, complete } from '../src/complete.ts'
const S = JSON.parse(readFileSync('data/sectors.json', 'utf8')).sectors as Record<string, any>
const nice = (x: number) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, x))) - 1) / 2; return Math.round(x / k) * k }
interface Spec {
  file: string; name: string; sector: string; currency: string; place: string; people: number; sales_year: number; start: number; south?: boolean; country?: string; season?: number[]; cash?: number; equipment_year?: number; taxes_owed?: number
  shares?: { inputs?: number; payroll?: number; owner?: number; rent?: number; other?: number; other_variable?: number }
  cash_days?: number; customers: { id: string; name: string; share: number; pays_in_days: number; crowd: boolean; payroll_share?: number }[]
  suppliers: { id: string; name: string; part: number; paid_in_days?: number; stops_share: number; buffer_days?: number; stock_days?: number; replace_days: number }[]
  loans?: { id: string; payment_month: number; months_left: number; balance: number }[]; line?: { limit: number; drawn: number; rate_year: number }; can_cut?: { payroll: number; other: number; lag_days: number; notice_days?: number }
  insurance?: { credit_cover: number; interruption_cover: number; interruption_wait_days: number; cyber_cover: number }; context: any
  tab: string; line_under: string; lesson: string; shows: string; focus?: string[]; chosen: string[]
}
const SPECS: Spec[] = JSON.parse(readFileSync('core/tools/examples_spec.json', 'utf8'))
const index: any[] = [], books: { name: string; a: ReturnType<typeof accountsOf> }[] = []
for (const e of SPECS) {
  const s = S[e.sector], sh = { inputs: s.inputs.typical, payroll: s.payroll.typical, owner: s.owner.typical, rent: s.rent.typical, other: s.other.typical, other_variable: s.other_variable_part.typical, ...e.shares }
  const rev = nice(e.sales_year / 365), m = rev * 30.4375
  let season = e.season ?? (s.season.typical as number[])
  if (e.south && !e.season && s.season.hemisphere) season = season.map((_: number, i: number) => season[(i + 6) % 12])
  const fixed = { payroll_month: nice(m * sh.payroll), rent_month: nice(m * sh.rent), other_fixed_month: nice(m * sh.other * (1 - sh.other_variable)), owner_month: nice(m * sh.owner) }
  const loans = e.loans ?? [], variable = Math.round(sh.other * sh.other_variable * 1000) / 1000, inputs = Math.round(sh.inputs * 1000) / 1000
  const spend = rev * (inputs + variable) + (Object.values(fixed).reduce((a, b) => a + b, 0) + loans.reduce((a, l) => a + l.payment_month, 0)) / 30.4375
  const company = {
    name: e.name, sector: e.sector, currency: e.currency, start_day: e.start, revenue_per_day: rev, season, cash: e.cash ?? nice(spend * e.cash_days!),
    customers: e.customers, suppliers: e.suppliers.map((k) => ({ id: k.id, name: k.name, cost_rate: Math.round(k.part * inputs * 1000) / 1000, paid_in_days: k.paid_in_days ?? s.suppliers_paid_days.typical, stops_share: k.stops_share, buffer_days: k.buffer_days ?? s.stock_days.typical, stock_days: k.stock_days ?? k.buffer_days ?? s.stock_days.typical, replace_days: k.replace_days })),
    other_variable_rate: variable, ...fixed, loans, line: e.line ?? { limit: 0, drawn: 0, rate_year: 0.12 }, can_cut: e.can_cut ?? { payroll: 0.2, other: 0.3, lag_days: 30 },
    insurance: e.insurance ?? { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 },
  }
  const share = company.customers.reduce((a, c) => a + c.share, 0)
  if (Math.abs(share - 1) > 1e-9) throw new Error(`${e.file}: customers add up to ${share}`)
  const out = { invented: true, about: { tab: e.tab, line: e.line_under, place: e.place, people: e.people, shows: e.shows, lesson: e.lesson, focus: e.focus ?? null, note: 'An invented company. No figure belongs to a real one.', built_from: `Typical shares of the sector «${s.label}» in data/sectors.json`, chosen: e.chosen }, company, context: { people: e.people, country: e.country, equipment_year: e.equipment_year ?? nice(rev * 365 * s.equipment.typical), taxes_owed: e.taxes_owed ?? 0, ...e.context } }
  writeFileSync(`data/examples/${e.file}.json`, JSON.stringify(out, null, 1) + '\n')
  index.push({ file: `${e.file}.json`, name: e.name, tab: e.tab, line: e.line_under, place: e.place, people: e.people })
  // Does this profit match these accounts? Every example has to answer it.
  const done = complete(company as any, out.context), a = accountsOf(done.company, done.context), pct = (v: number) => (v / a.sales * 100).toFixed(1) + '%', n = Math.round
  books.push({ name: `${e.name} (${e.currency})`, a })
  console.log(e.file.padEnd(11), `sales ${n(a.sales)} ${e.currency} | profit before tax ${n(a.profit)} ${pct(a.profit)} | tax ${n(a.tax)} | machines ${n(a.equipment)} | owner takes ${n(a.owner)} | loans ${n(a.loan_payments)} | stays ${n(a.left)} | wages per person ${n(a.wages / Math.max(1, e.people - 1))} | cash ${company.cash} = ${a.cash_days.toFixed(0)} days of bills`)
}
const whole = (v: number) => Math.round(v / 1000).toLocaleString('en-US')
writeFileSync('data/examples/README.md', `# The six examples

Invented companies. No figure belongs to a real one. Written by \`core/tools/build_examples.ts\`; \`about.chosen\` in each file says which figures are not the typical ones of its sector.

| File | Company | What it teaches |
|---|---|---|
${SPECS.map((e) => `| \`${e.file}.json\` | ${e.name}: ${e.line_under}. ${e.place} | ${e.shows} |`).join('\n')}

## Does this profit match these accounts?

A normal year of each one, in thousands of its currency. Profit is before tax, and after what the owners take. Tax is the top rate of the country on that profit; machines are what the sector wears out in a year.

| Company | Sales | Purchases | Wages | Other costs | Owners | Interest | Machines | Profit | Tax | Stays in the company | Cash, in days of bills |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
${books.map(({ name, a }) => `| ${name} | ${[a.sales, a.purchases, a.wages, a.other_costs, a.owner, a.interest, a.equipment, a.profit, a.tax, a.left].map(whole).join(' | ')} | ${Math.round(a.cash_days)} |`).join('\n')}
`)
writeFileSync('data/examples/index.json', JSON.stringify({ note: 'Six invented companies, in the order of the tabs. The first one is on the first screen.', examples: index }, null, 1) + '\n')
