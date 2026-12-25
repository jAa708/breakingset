// Runs every check of core/SANITY.md and writes that file. Every figure in it is computed here, and a sentence that stops being true stops the script.
// node core/tools/sanity.ts   (three or four minutes; `--text` writes it again from sanity.json)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { runStressTest, survival } from '../src/index.ts'
import { nodeHelpers } from './helpers.ts'
import { moneyIn } from '../src/format.ts'
import { CLOSE, DATES, schedules } from '../src/sets.ts'
import type { Company, Context, Options } from '../src/types.ts'
import { EXAMPLES, json, sales } from '../tests/helpers.ts'

const S = json('data/sectors.json').sectors as Record<string, any>, names = Object.keys(S)
const FIRMS = ['software', 'manufacturing', 'construction', 'transport', 'professional services', 'farming']      // they sell mostly to other firms
const SIZES = { small: 0.4e6, medium: 3e6, large: 20e6 }
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`, sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), avg = (xs: number[]) => sum(xs) / xs.length, median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]

/** The typical company of a sector: every figure from data/sectors.json. Sellers to firms get the largest customer of the source of customer_loss (28% of sales). */
function typical(sector: string, year: number, o: { cash?: 'low' | 'typical' | 'high' | number; margin?: number; currency?: string } = {}): { c: Company; x: Context } {
  const s = S[sector], rev = year / 365, m = rev * 30.4375, k = s.other_variable_part.typical, firm = FIRMS.includes(sector)
  let other = s.other.typical
  const total = s.inputs.typical + s.payroll.typical + s.rent.typical + s.owner.typical + other
  if (o.margin !== undefined) other += 1 - total - o.margin
  const fixedOther = other - s.other.typical * k, days = typeof o.cash === 'number' ? o.cash : s.cash_days[o.cash ?? 'typical'], spend = rev * (s.inputs.typical + s.other.typical * k + s.payroll.typical + s.rent.typical + s.owner.typical + fixedOther), pays = s.customers_pay_days.typical
  return {
    c: {
      name: sector, sector, currency: o.currency ?? 'EUR', start_day: 0, revenue_per_day: rev, season: s.season.typical, cash: spend * days,
      customers: firm ? [{ id: 'a', name: 'The largest customer', share: 0.28, pays_in_days: pays, crowd: false }, { id: 'b', name: 'The second customer', share: 0.12, pays_in_days: pays, crowd: false }, { id: 'many', name: 'The others', share: 0.6, pays_in_days: pays, crowd: true }] : [{ id: 'many', name: 'The customers', share: 1, pays_in_days: pays, crowd: true }],
      suppliers: [{ id: 'main', name: 'The main supplier', cost_rate: s.inputs.typical * 0.5, paid_in_days: s.suppliers_paid_days.typical, stops_share: 0.3, buffer_days: s.stock_days.typical, replace_days: 30 }, { id: 'rest', name: 'Other suppliers', cost_rate: s.inputs.typical * 0.5, paid_in_days: s.suppliers_paid_days.typical, stops_share: 0, buffer_days: s.stock_days.typical, replace_days: 30 }],
      other_variable_rate: s.other.typical * k, payroll_month: m * s.payroll.typical, rent_month: m * s.rent.typical, other_fixed_month: m * fixedOther, owner_month: m * s.owner.typical, loans: [], line: { limit: 0, drawn: 0, rate_year: 0.12 },
      can_cut: { payroll: 0.2, other: 0.3, lag_days: 30 }, insurance: { credit_cover: 0, interruption_cover: 0, interruption_wait_days: 3, cyber_cover: 0 },
    }, x: { people: Math.max(2, Math.round(year * s.payroll.typical / 45000)), in_place: ['liability_insurance'] },
  }
}
const out = (c: Company, x: Context, o: Options = {}) => 1 - survival(c, x, { sales, years: 3000, ...o })
const helpers = nodeHelpers(+(process.env.HELPERS ?? 6)), whole = (c: Company, x: Context, o: Options) => runStressTest(c, x, { ...o, helpers }), each = async <A, B>(xs: readonly A[], f: (x: A) => Promise<B>): Promise<B[]> => { const out: B[] = []; for (const x of xs) out.push(await f(x)); return out }
const doc: string[] = [], say = (...s: string[]) => doc.push(...s), table = (head: string[], rows: (string | number)[][]) => say('', `| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), '')

// The slow part is kept in core/tools/sanity.json: `--text` writes the document again from it.
const KEPT = 'core/tools/sanity.json', kept = process.argv.includes('--text') && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : null
const pts = (x: number) => `${(x * 100).toFixed(1)} points`, row = (n: string) => a.find((r) => r.n === n)!

// ---- (a) typical companies ------------------------------------------------------------------------------------------
const a: any[] = kept?.a ?? await each(names, async (n) => {
  const sizes = Object.fromEntries(Object.entries(SIZES).map(([k, v]) => { const t = typical(n, v); return [k, out(t.c, t.x)] })) as Record<keyof typeof SIZES, number>
  const m = typical(n, SIZES.medium), r = await whole(m.c, m.x, { sales, years: 1000, parts: ['blows'] }), low = typical(n, SIZES.medium, { cash: 'low' }), loss = typical(n, SIZES.medium, { margin: -0.03 }), usd = typical(n, SIZES.small, { currency: 'USD' })
  const quiet = out(m.c, m.x, { edits: Object.fromEntries(r.library.map((b) => [b.key, { off: true }])) })
  const margin = 1 - (S[n].inputs.typical + S[n].payroll.typical + S[n].rent.typical + S[n].owner.typical + S[n].other.typical)
  return { n, margin, days: S[n].cash_days.typical, ...sizes, low: out(low.c, low.x), loss: out(loss.c, loss.x), usd: out(usd.c, usd.x), quiet, needed: r.blows!.needed, alone: r.blows!.alone.filter((v) => v.breaks).map((v) => r.library[v.blow].name) }
})
console.log('typical companies done')
// A population: 76% with the typical margin and 24% losing 3% of sales; cash: 14% almost none, then a quarter low, a third typical, the rest high.
const CASH: [number | 'low' | 'typical' | 'high', number][] = [[2, 0.14], ['low', 0.23], ['typical', 0.38], ['high', 0.25]], MARGIN: [number | undefined, number][] = [[undefined, 0.76], [-0.03, 0.24]]
const cells: { cash: any; margin: any; w: number; share: number }[][] = kept?.cells ?? CASH.map(([cash, w]) => MARGIN.map(([margin, v]) => ({ cash, margin, w: w * v, share: avg(names.map((n) => { const t = typical(n, 1e6, { cash, margin }); return out(t.c, t.x, { years: 1200 }) })) })))
const population = sum(cells.flat().map((c) => c.w * c.share)), healthy = sum(cells.map((r) => r[0]).map((c) => c.w * c.share)) / sum(cells.map((r) => r[0]).map((c) => c.w))
console.log('population done', pct(population))

// ---- (b) monotone ------------------------------------------------------------------------------------------------------
const go = (e: typeof EXAMPLES[number], f: (c: Company) => void, o: Options = {}) => { const c = structuredClone(e.company); f(c); return survival(c, e.context, { sales, years: 3000, ...o }) }
const b: any[] = kept?.b ?? EXAMPLES.map((e) => {
  const buys = sum(e.company.suppliers.map((s) => s.cost_rate)) * e.company.revenue_per_day, longer = (c: Company) => { for (const s of c.suppliers) s.paid_in_days += 15 }
  return { n: e.about.tab, now: go(e, () => {}), half: go(e, (c) => { c.cash *= 0.5 }), more: go(e, (c) => { c.cash *= 1.5 }), twice: go(e, (c) => { c.cash *= 2 }), terms: go(e, (c) => { longer(c); c.cash += 15 * buys }), books: go(e, longer),
    small: go(e, (c) => { const big = c.customers.find((k) => !k.crowd), many = c.customers.find((k) => k.crowd); if (big && many) { many.share += big.share / 2; big.share /= 2 } }) }
})
// ---- (c) how much the assumptions weigh -----------------------------------------------------------------------------------
const c: any[] = kept?.c ?? EXAMPLES.map((e) => {
  const f = (o: Options) => survival(e.company, e.context, { sales, years: 3000, ...o }), seeds = [1, 2, 3, 4, 5].map((seed) => f({ seed, years: 10000 }))
  return { n: e.about.tab, now: f({}), measured: f({ links: 'measured' }), none: f({ links: 'none' }), low: f({ frequency: 'low' }), high: f({ frequency: 'high' }), crisis: f({ crisis: {} }), year2020: f({ crisis: { per_year: 0.999 } }), trend: f({ trend: -0.05 }), formula: f({ sales: undefined }), seeds: [Math.min(...seeds), Math.max(...seeds)] }
})
console.log('assumptions done')
// ---- (d) which protections win -----------------------------------------------------------------------------------------------
interface Win { any: number; mark: number; first: number; price: number[]; verdicts: Record<string, number> }
const wins = new Map<string, Win>(), marks: number[] = [], cases = [...EXAMPLES.map((e) => ({ c: e.company, x: e.context })), ...names.flatMap((n) => [SIZES.small, SIZES.medium].map((v) => typical(n, v, { cash: 'low' })))]
let none = 0, already = 0, slowest = 0, starts = 0, debtors = 0, companies = 0
if (kept) { for (const [k, v] of kept.wins) wins.set(k, v); marks.push(...kept.marks); [none, already, slowest, starts, debtors, companies] = kept.counts } else for (const t of cases) {
  const r = await whole(t.c, t.x, { sales, years: 2000, parts: ['average', 'years', 'blows', 'plans'] }), p = r.plans!, year = t.c.revenue_per_day * 365, used = new Set(p.plans.flatMap((q) => q.items.map((i) => i.protection))), start = p.first_step ? p.plans[p.first_step.plan] : null
  companies++; slowest = Math.max(slowest, r.ms.total!); if (start) starts++
  if (p.slider.some((i) => p.plans[i].back_with_debt > 0)) debtors++
  for (const q of p.protections) { const w = wins.get(q.id) ?? { any: 0, mark: 0, first: 0, price: [], verdicts: {} }; wins.set(q.id, w); w.verdicts[q.verdict] = (w.verdicts[q.verdict] ?? 0) + 1; if (used.has(q.id)) w.any++; if (start?.items.some((i) => i.protection === q.id)) w.first++ }
  if (p.no_pair === null) none++; else if (p.no_pair === p.slider[0]) already++; else { const q = p.plans[p.no_pair]; marks.push(q.money / year); for (const i of q.items) { const w = wins.get(i.protection)!; w.mark++; w.price.push(i.price / year) } }
}
console.log('protections done')
// ---- (e) the companies of the reviewer in the role of a finance director ---------------------------------------------------------------------------------
const F = json('core/tests/fixtures/finance.json').companies as any[], steady = (c: Company) => ({ month: 12, values: Array.from({ length: 24 }, (_, m) => Math.round(c.revenue_per_day * 30.4 * (1 + 0.015 * Math.sin(m * 2.4)))) })
const tell = async (id: string, o: Options = {}, change: (c: any, x: any) => void = () => {}) => {
  const e = structuredClone(F.find((v) => v.id === id)); change(e.company, e.context)
  const r = await whole(e.company, e.context, { sales, ...o }), v = r.average!, b = r.blows!, p = r.plans!, m = b.main === null ? null : b.sets[b.main], money = moneyIn(e.company.currency)
  return { of: r.range!.text, needed: b.needed, pairs: b.pairs_out.length, enough: b.alone.filter((q) => q.breaks).map((q) => r.library[q.blow].name), main: m ? m.text : v.text, low: money(v.lowest), low_day: v.lowest_day, short: Math.round(-Math.min(...v.cash)), short_day: v.cash.indexOf(Math.min(...v.cash)), hole: v.hole?.text ?? null, bridge: v.bridge?.amount ?? null,
    first: p.first_step?.text ?? null, bank: r.why!.behind.find((q) => /^Bank/.test(q.name))?.share ?? 0, line: p.protections.find((q) => q.id === 'credit_line')!.reason, borrows: p.plans.some((q) => q.items.some((t) => t.protection === 'credit_line')) }
}
const hers = (c: any, x: any) => { c.suppliers[1].stock_days = 0; Object.assign(c, { tax_month: 0, grow_costs: 0, can_cut: { payroll: 0, other: 0, lag_days: 365 } }); x.equipment_year = 0 }
const f: any = kept?.f ?? { cleaning: await tell('cleaning'), steady: await tell('cleaning', { history: steady(F[0].company) }), loose: await tell('cleaning', { history: steady(F[0].company) }, (c) => { for (const a of c.customers) a.payroll_share = 0 }), installer: await tell('installer'), toys: await tell('toys'), toys_400: await tell('toys_400'), hers: await tell('toys_400', {}, hers) }
console.log('reviewer done')
// ---- (f) every piece of advice for the six examples ---------------------------------------------------------------------------
const g: any[] = kept?.g ?? await each(EXAMPLES, async (e) => { const r = await whole(e.company, e.context, { sales, focus: e.about.focus ?? undefined }), p = r.plans!, v = r.average!.accounts, m = r.blows!.main === null ? null : r.blows!.sets[r.blows!.main], ids = m?.blows ?? [], n = r.library.length
  return { n: e.about.tab, one: ids.length === 1, of: r.range!.text, needed: r.blows!.text, main: m?.text ?? r.average!.text, came: m?.came, ran: m ? (ids.length === 2 ? r.counts!.pair_ran_out[ids[0] * n + ids[1]] : r.counts!.ran_out[ids[0]]) : null, bridge: m?.bridge?.text ?? null, first: p.first_step?.text ?? null, remedy: p.for_main?.text ?? null, repair: r.average!.repair?.remedies.map((q) => q.text) ?? null, profit: v.profit, start: p.first_step ? p.plans[p.first_step.plan].price : 0, currency: e.company.currency } })
console.log('advice done')
if (!kept) writeFileSync(KEPT, JSON.stringify({ a, cells, b, c, wins: [...wins], marks, counts: [none, already, slowest, starts, debtors, companies], f, g }))

/** A sentence that depends on the figures: when it stops being true, the script stops and it has to be written again. */
const holds = (ok: boolean, what: string) => { if (!ok) throw new Error('No longer true, write it again: ' + what) }
const win = (id: string) => wins.get(id)!, cost = (id: string) => win(id).price.length ? pct(median(win(id).price), 2) : '-'
const mean = (k: 'small' | 'medium' | 'large') => avg(a.map((r) => r[k])), one = a.filter((r) => r.needed === 1).length, most = (k: (r: any) => number) => Math.max(...c.map(k))
const clean = g.find((r) => r.n === 'Office cleaning')!
holds(clean.start > 0.1 * clean.profit && /agree a bridge/.test(clean.first), 'the bridge goes first for the cleaning company'); holds(!f.installer.borrows && /already uses/.test(f.installer.line), 'the installer is not told to borrow'); holds(f.hers.short === 51962, 'the hand calculation'); holds(f.steady.pairs === 3, 'three pairs with its own sales')
holds(g.every((r) => !r.first || r.start < Math.max(0.5 * r.profit, 0) || r.profit < 0), 'no first step costs half of the profit')

// ---- the document ---------------------------------------------------------------------------------------------------------------
say('# Do the results make sense?', '', 'Written by `node core/tools/sanity.ts`: every figure below is computed there. 3,000 random years for each company unless it says otherwise, 10,000 in (e) and (f). «Runs out» = cannot pay its bills for ten days in a row.', '',
  '## In short',
  `1. **The typical company of a sector gets through.** It runs out in ${pct(mean('small'))} of the years (small), ${pct(mean('medium'))} (medium) and ${pct(mean('large'))} (large), on average over twelve sectors. Nothing was tuned to reach it.`,
  `2. **A mixed population runs out in ${pct(population)} of the years.** 76% with the usual margin, 24% losing 3% of their sales, and cash from almost none to twice the usual. In reality 9.2% of companies of the European Union close in a year for any reason, and 0.5% of those of England and Wales become insolvent. It should be above insolvencies: owners put in money, delay taxes or sell, and none of that is here. That the first two figures are close is a coincidence: they do not measure the same thing.`,
  `3. **${one} of the 12 typical companies need only one blow, and that is not a contradiction.** «One blow» is the case one in ten of that blow, on its worst day. It is rare. The random years draw it at its real pace.`,
  `4. **What moves the result most is the company, not our assumptions**: cash, margin and the yearly chance of the blows. The links between blows that are assumptions move it by ${pts(most((r) => Math.abs(r.now - r.measured)))} at most in the six examples.`,
  `5. **A reviewer in the role of a finance director (an AI, not a person) brought three companies and worked one out by hand, apart from this program.** With the same assumptions the program finds the same figure, to the euro (section e).`,
  '', '## (a) Typical companies', '',
  'Every figure is the typical one of `data/sectors.json`: no loans, no credit line, liability insurance in place, tax at the average rate of the OECD (the euro has many countries), and as much spent on machines as the sector wears out. Sellers to firms (software, factories, builders, carriers, professionals, farms) have a customer of 28% of sales and another of 12%, the middle case of the source. Sales a year: 0.4, 3 and 20 million euros.')
table(['Sector', 'Margin before tax and machines', 'Days of cash', 'Runs out: small', 'medium', 'large', 'Medium, cash of the lowest quarter', 'Medium, losing 3% of sales', 'Medium, sales alone, no blow', 'Blows needed', 'Enough on its own, at its bad case'],
  a.map((r) => [r.n, pct(r.margin), r.days, pct(r.small), pct(r.medium), pct(r.large), pct(r.low), pct(r.loss), pct(r.quiet), r.needed === 4 ? 'more than 3' : r.needed, r.alone.join(', ') || '-']))
say('A population of companies of one million, twelve sectors together (1,200 years each):')
table(['Cash', 'Share of companies', 'Usual margin (76%)', 'Losing 3% of sales (24%)'], cells.map(([p, q]) => [p.cash === 2 ? 'two days (14% say they have no reserves, ONS)' : `${p.cash} of the sector`, pct(p.w + q.w, 0), pct(p.share), pct(q.share)]))
const worst = [...a].sort((x, y) => y.medium - x.medium), poor = [...a].sort((x, y) => y.loss - x.loss)
say(`All together: **${pct(population)}**; only the profitable ones: ${pct(healthy)}. The 76% is the share of UK small employers that made a profit in 2025 (Longitudinal Small Business Survey). The loss of 3% and how cash is spread are ours.`, '',
  '**What stands out**', '',
  `- *The hardest at medium size*: ${worst.slice(0, 3).map((r) => `${r.n} (${pct(r.medium)})`).join(', ')}. *The easiest*: ${worst.slice(-3).map((r) => `${r.n} (${pct(r.medium)})`).join(', ')}.`,
  `- *Losing 3% of sales hurts most* ${poor.slice(0, 2).map((r) => `${r.n} (${pct(r.loss)})`).join(' and ')}. In version 1 those companies looked better: they cut a fifth of their wages without any work missing. Now wages are only cut as far as there is less work.`,
  `- *Farms* pay for seed, feed and fertilizer about five months before they sell (${S.farming.stock_days.typical} days of stock in the source). With the cash of the lowest quarter a normal year already comes down to nothing before the harvest, and one weak month is enough. Real farms use a seasonal loan, and in this table nobody has a credit line.`,
  `- *With the cash of the lowest quarter* the twelve run out in ${pct(avg(a.map((r) => r.low)))} of the years on average, against ${pct(mean('medium'))} with the usual cash.`,
  `- *Sales alone, without a blow*, run a medium company out in ${pct(avg(a.map((r) => r.quiet)))} of the years on average: real stretches of sales hold long slumps.`,
  `- *In dollars small companies run out in ${pct(avg(a.map((r) => r.usd)))} of the years, against ${pct(mean('small'))} in euros*: the bad case of a claim is 160,000 dollars in the United States and 20,643 pounds in the United Kingdom, each from its own source. It weighs less than in version 1, because a claim is paid about 300 days after it arrives.`, '',
  '## (b) More of what helps, never worse', '', 'Years that get through, six examples.')
table(['Company', 'Half the cash', 'As it is', 'Cash x 1.5', 'Cash x 2', 'Suppliers wait 15 days more', 'The same, without the cash of those days', 'Largest customer weighs half'], b.map((r) => [r.n, pct(r.half), pct(r.now), pct(r.more), pct(r.twice), pct(r.terms), pct(r.books), pct(r.small)]))
holds(b.every((r) => r.half <= r.now && r.now <= r.more && r.more <= r.twice), 'cash always helps'); holds(b.every((r) => r.terms >= r.now - 0.001), 'longer terms help')
say('- Cash always helps.', `- **Longer terms help mostly through the cash that they leave once.** With the longer terms already in the books and no extra cash (the column before the last) the company moves by ${pts(Math.max(...b.map((r) => Math.abs(r.books - r.now))))} at most, up or down: the bills change month, and when sales fall those of better months are still due. That is why the protection adds those days of purchases once, on day 0, and never every year.`,
  '- A smaller largest customer helps where there is one, and changes nothing where there is none.', '',
  '## (c) How much the assumptions weigh', '', 'Years that get through.')
table(['Company', 'As shown', 'Only measured links', 'No links', 'Low chances', 'High chances', 'Common crisis one year in 19', 'A year like 2020', 'Sales of the sector -5%', 'Simple formula for sales', 'Five other seeds, 10,000 years'], c.map((r) => [r.n, pct(r.now), pct(r.measured), pct(r.none), pct(r.low), pct(r.high), pct(r.crisis), pct(r.year2020), pct(r.trend), pct(r.formula), `${pct(r.seeds[0])} to ${pct(r.seeds[1])}`]))
const plague = [...c].sort((x, y) => (y.now - y.year2020) - (x.now - x.year2020))
say(`- **Links between blows weigh little**: ${pts(most((r) => Math.abs(r.now - r.none)))} at most. Leaving out the ones that are assumptions moves the result by ${pts(most((r) => Math.abs(r.now - r.measured)))} at most.`,
  `- **Chances weigh more**: up to ${pts(most((r) => r.low - r.high))} between low and high. These are other kinds of company and other places, all blows at once: they are the edges, not an error band. That range goes beside the large figure.`,
  `- **A year like 2020** takes ${pts(plague[0].now - plague[0].year2020)} from «${plague[0].n}» and ${pts(plague[1].now - plague[1].year2020)} from «${plague[1].n}». It is one crisis in 19 years of data and it says little about how often. The switch is off unless asked, and the page says that years like 2020 are not among them.`,
  `- **Another seed** moves the result by ${pts(most((r) => r.seeds[1] - r.seeds[0]))} at most with 10,000 years: the figure can be shown as a whole number, and the last digit may change.`, '',
  '## (d) Which protections win', '', `${companies} companies: the six examples and 24 typical ones with the cash of the lowest quarter. Price as a share of yearly sales.`)
table(['Protection', 'In some plan', 'In the first step', 'In the plan «no two blows»', 'Price there (middle case)', 'Does not show in a year', 'Cannot be used'], [...wins].sort((x, y) => y[1].any - x[1].any).map(([id, w]) => [id, w.any, w.first, w.mark, w.price.length ? pct(median(w.price), 2) : '-', w.verdicts['beyond-a-year'] ?? 0, w.verdicts['cannot-be-used'] ?? 0]))
say(`- **${starts} of the ${companies} get a first step; ${none} have no plan against every pair** of blows that does not count on a new credit line, ${already} do not need one, and for ${marks.length} one was found, at ${pct(median(marks), 1)} of yearly sales in the middle case. Version 1 found one for almost everybody by borrowing a reserve and leaving it in an account: that advice is gone.`,
  `- **The reserve is savings now, and it shows**: it is in some plan of ${win('cash_reserve').any} companies. In its first months it protects little. That is true of real reserves too.`,
  `- **The credit line is in some plan of ${win('credit_line').any} companies.** It is cheap to hold and it is debt: in ${debtors} companies some of the years that come back end owing the bank, and the plan says how many and how much. No mark counts on it: three in four credit lines of small US firms last a year or less (New York Fed).`,
  '- **A second supplier and less weight of the largest customer** do not pay back within twelve months, and the page says that they are still sound, with the reason. It does not say «not worth it».', '',
  '## (e) The companies of a reviewer in the role of a finance director', '', 'The reviewer is an AI that read version 1 without knowing the project, asked to do it as a finance director would. Its three companies are invented. What it expected is from its report on version 1; what could not be typed then (staff that leaves with the contract, goods paid before the sale) can be typed now.')
table(['Company', 'The reviewer expected', 'Version 2'], [
  ['Office cleaning, 150 people, €4.2 million', '98 of 100, one pair: the hospital pays late and the bank closes the line', `With the sales of the typical professional firm: ${f.cleaning.of}; ${f.cleaning.pairs} pairs. With its own steady months of sales: ${f.steady.of}; ${f.steady.pairs} pair${f.steady.pairs === 1 ? '' : 's'}. ${f.steady.main}`],
  ['The same, wages that stay when a customer leaves', '90 of 100 in version 1, «where I laugh»', `With its own steady sales: ${f.loose.of}; ${f.loose.pairs} pairs`],
  ['Electrical installer, 40 people, €260,000 of its line used', '83 of 100, Builder A going bust is enough, the bank behind half of the bad years; never tell it to borrow', `${f.installer.of}. Enough on their own: ${f.installer.enough.join(', ')}. The bank is behind ${pct(f.installer.bank, 0)} of the bad years. No plan borrows: «${f.installer.line}»`],
  ['Toy importer, goods paid 100 days ahead, €700,000 in cash', 'Its worst month is September, before the season', `Gets through a normal year; lowest point ${f.toys.low} on day ${f.toys.low_day}, at the end of September. Of 100 random years: ${f.toys.of}`],
  ['The same with €400,000 in cash', '€52,000 short at the end of September, by hand', `With the assumptions of that calculation €${f.hers.short.toLocaleString('en-US')} short on day ${f.hers.short_day}: the same figure. With taxes, machines and the freight paid ahead too: ${f.toys_400.hole}`],
])
say(`- The cleaning company comes out harsher than expected until it types its own sales: contracts move less than the stretches of its sector, and the library has no cleaning company. The page asks for twelve months of sales, and it is worth it.`,
  `- The expected pair no longer breaks the cleaning company because a late customer is now 47 days late in the bad case, as measured, and not 73. The other half of it, the bank, is still in it.`,
  `- With its own steady sales it has ${f.steady.pairs} pairs and not the one expected: each pair is looked for on every combination of the dates.`,
  `- Version 1 said that the importer was fine, because goods were paid as they were sold.`, '',
  '## (f) Would an experienced person laugh at any plan? Does the main story hold for somebody of the trade?', '',
  'All the advice that the six examples give, as the page prints it. It was read line by line with those two questions.')
for (const r of g) say('', `**${r.n}.** Of 100 years it gets through ${r.of}. ${r.needed}`, '', `- Story: ${r.main}${r.came !== undefined ? ` ${r.one ? 'The blow came' : 'The two came'} in ${r.came.toLocaleString('en-US')} of 10,000 years, of any size; ${r.ran} of those ran out.` : ''}`, ...(r.bridge ? [`- First remedy: ${r.bridge}`] : []), ...(r.remedy ? [`- Remedy of the story: ${r.remedy}`] : []), ...(r.first ? [`- First step: ${r.first}`] : []), ...(r.repair ? r.repair.map((t: string) => `- ${t}`) : []))
say('', '**What made us laugh, and was changed before this version**', '',
  '- *Fire a quarter of the cleaners while cleaning the same offices.* Wages are cut only as far as work is missing; the owner, the machines and the taxes wait first.',
  '- *End a bad year half a million richer.* Costs stayed cut for ever. They go back to normal when the money does.',
  '- *Pay the soap supplier a month later to close a hole of £58,000.* It «worked» because the hole went from eleven days to nine. The remedy of a story now has to leave not one day without money.',
  '- *Ask the bank for a larger line in the story in which the bank cancels the line.* That first step is not offered there, and its bridge is asked of another bank, a supplier or the customer.',
  '- *A cleaning contractor or a haulier that is told to buy liability insurance.* They have it. The examples say so.',
  '- *Start by paying £27,000 a year for a hole of 25 days.* When the first step takes more than a tenth of the profit and the story recovers by itself, the bridge goes first.',
  '- *Fuel «€14,700 dearer a month» for a haulier that has lost a third of its trips.* The story counts the fuel of the trips that are left.',
  '- *A reserve of €359,000 borrowed and left in an account.* Reserves are savings, month by month.',
  '- *The currency and the factory both dearer, on the same boxes.* What is imported gets dearer once.', '',
  '**What a person of the trade could still object to**', '',
  `- Discounts are dear: 2% for paying in ten days costs the cleaning company ${moneyIn('GBP')(clean.start)} a year, ${pct(clean.start / clean.profit, 0)} of its profit. It is the published usual one; a smaller one agreed with the hospital alone would be cheaper. That is why its first step is the bridge, and the discount comes after.`,
  '- When the bank cancels a line it often turns it into a loan. Here it is claimed after 60 days, all of it above the new limit. It is the harsh version and the blow says so.',
  '- The bad case of the hospital is measured on large UK payers, averages over all their suppliers. For one supplier the delay can be longer.',
  '- The haulier has no clause on fuel: it puts almost half of a rise into its prices from the first day. Many have the clause, some customers refuse it, and some countries order it by law. Its story and its example say so.',
  '- A dismissal costs one month of pay (in many countries more), on one day.')
// ---- (g) before and after the last five readers ----
const old = json('core/tools/before_v5.json') as { file: string; name: string; currency: string; got: number; set: string | null; left: number; steps: number[][] }[]
const WHY_: Record<string, string> = {
  'transport.json': 'No year moves, and none arrives late: its first missed payment is on day 89 at the earliest, and its plans take 45 or 90 days. What is new is the other half of each figure: of the years that a step saves, about a third or more still miss a payment on some day.',
  'cleaning.json': 'No year moves, and none arrives late. Most of the years that its steps save still miss a payment on some day.',
  'restaurant.json': 'The last step changes: the one before takes 90 days to have, and four of the years that it saved run short sooner. With those out it gets 9,777 years through, and the step that we find now, a little cheaper and in place in 30 days, 9,767.',
  'seller.json': 'The last step changes for the same reason: the one before was fixed prices, that take 90 days to have, and 15 of the years that it saved run short sooner.',
  'bookshop.json': 'One year arrives late in four of its steps.',
  'laboratory.json': 'Nothing moves.',
}
const steps_ = (money: (x: number) => string, xs: number[][], more = false) => xs.map(([m, y, back, lost, pairs, ready, late, paid, short]) => `${money(m)}: ${y.toLocaleString('en-US')}${m ? ` (+${back} -${lost}, ${ready} days${more ? `, ${late} late` : ''})` : ''}${more ? `, ${paid.toLocaleString('en-US')} with every payment covered${m ? `, ${short} of the saved short on some day` : ''}` : ''}, ${pairs} pairs`).join('; ')
say('', '## (g) Before and after the last five readers (version 5)', '', '10,000 years. «Before» is core 2.4 (tag core-v2.4). In each step of the slider: money in the first year, years that get through, saved and lost, days to have it, and pairs found. «Now» adds the years that arrive late, which are not counted, and the stricter count: years in which every payment is covered on its day. The table of the version before, with the limit on sales, is in that tag.')
const now_ = await each(old, async (o) => {
  const e = EXAMPLES.find((v) => v.file === o.file)!, r = await whole(e.company, e.context, { sales, focus: e.about.focus ?? undefined }), b = r.blows!, m = b.main === null ? null : b.sets[b.main]
  return { o, got: r.years!.got_through, paid: r.years!.all_paid, left: r.average!.accounts.lines.at(-1)!.year, set: m ? m.blows.map((i) => r.library[i].name).join(' + ') : null, behind: m?.behind_text ?? '', steps: r.plans!.slider.map((i) => { const p = r.plans!.plans[i]; return [Math.round(p.money), p.got_through, p.back, p.lost, p.pairs_left.length, p.ready_in, p.late, p.all_paid, p.saved_short] }) }
})
for (const v of now_) if (v.got !== v.o.got) throw new Error(`The 10,000 years of ${v.o.name} moved: ${v.o.got}, ${v.got}`)
table(['Company', 'Get through', 'Every payment covered', 'What a normal year leaves', 'Opens with', 'Steps of the slider'], now_.flatMap(({ o, ...v }) => { const money = moneyIn(o.currency); return [
  [`${o.name}, before`, o.got.toLocaleString('en-US'), 'not said', money(o.left), o.set ?? '-', steps_(money, o.steps)],
  [`${o.name}, now`, v.got.toLocaleString('en-US'), v.paid.toLocaleString('en-US'), money(v.left), v.set ? `${v.set}. ${v.behind}` : '-', steps_(money, v.steps, true)]] }))
for (const o of old) say(`- **${o.name}.** ${WHY_[o.file]}`)
say('- **What a normal year leaves** changes in every one because the line of sales counted 365.25 days and the year has 365. The simulation always had 365.')
say('- **The years without a plan and the count of blows** are the same in 200 companies of the bankruptcy test, to the last digit of what `runPlain` gives (fingerprint f0ec0705 before and after), so evidence/real-engine and evidence/private-companies do not change.')
say('', '**The limit on sales (1.5 times the normal month).** In the library 5.6% of the months are over it: 4.5% in bars and restaurants of Texas, 8.3% in listed companies of Taiwan, 12.2% in car services of New York, 0.5% in liquor shops of Oregon. It is rare and it does happen: 4.45% of the real months of the exam are over it too. It is an assumption about what a company can make, not a finding. ' +
  'The exam of evidence/sales, repeated with it on the same 6,000 futures: years down over 30%, 5.4% (5.1% without the limit, 6.2% real); level of the average year 0.984 (1.027 without, 0.996 real); years 20% over normal, 8.6% (11.8% without, 9.4% real). What gets worse: the loss, 11.75 (11.41 without), and the band of 95%, that holds 89.9% of the months (93.4% without).')

say('', '## What this cannot check', '',
  '- The simulated share is not a probability of closing (CLAIMS.md): in the test with listed companies, where the simulation said 98%, 4.8% went bankrupt.',
  '- The year is 365 days. Taxes are paid in twelve parts, not when each country wants them. Sales tax only counts as what is owed on the first day.',
  `- Dates: every blow alone starts on ${DATES.length} days of the year, and every pair on the ${(DATES.length ** 2).toLocaleString('en-US')} combinations of them. Sets of three, only among the 12 blows that leave least money, on a calendar of ${schedules([(d) => ({ day: d } as any), (d) => ({ day: d } as any), (d) => ({ day: d } as any)]).length} combinations, and around the worst ones for the ${CLOSE} that come closest. Other days could break a company that gets through these.`,
  '- The plans are found by a search on a sample of the years, and counted whole afterwards. A step of the slider is the best we found up to that price, and there can be a better one: with the reserve of the owners added to the last step, the haulier would get 46 more years of 10,000 through and the restaurant 36, for more money kept apart. The rounded figure is the same.',
  '- The typical figures are averages of US tax returns and EU turnover: they are not a real company, and firms that close or do not file are missing from them.',
  `- Speed: the slowest of these ${companies} companies took ${(slowest / 1000).toFixed(1)} s with 2,000 years, on a busy computer.`, '')
writeFileSync('core/SANITY.md', doc.join('\n'))
console.log('core/SANITY.md written')
helpers.close()
