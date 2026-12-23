// Runs every check of core/SANITY.md and writes that file. Every figure in it is computed here.   node core/tools/sanity.ts   (about one minute)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { runNow, survival } from '../src/index.ts'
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
    }, x: { people: Math.max(2, Math.round(year * s.payroll.typical / 45000)) },
  }
}
const out = (c: Company, x: Context, o: Options = {}) => 1 - survival(c, x, { sales, years: 3000, ...o })
const doc: string[] = [], say = (...s: string[]) => doc.push(...s), table = (head: string[], rows: (string | number)[][]) => say('', `| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), '')

// The slow part is kept in core/tools/sanity.json: `--text` writes the document again from it.
const KEPT = 'core/tools/sanity.json', kept = process.argv.includes('--text') && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : null
const pts = (x: number) => `${(x * 100).toFixed(1)} points`, row = (n: string) => a.find((r) => r.n === n)!

// ---- (a) typical companies ------------------------------------------------------------------------------------------
const a: any[] = kept?.a ?? names.map((n) => {
  const sizes = Object.fromEntries(Object.entries(SIZES).map(([k, v]) => { const t = typical(n, v); return [k, out(t.c, t.x)] })) as Record<keyof typeof SIZES, number>
  const m = typical(n, SIZES.medium), r = runNow(m.c, m.x, { sales, years: 1000, parts: ['blows'] }), low = typical(n, SIZES.medium, { cash: 'low' }), loss = typical(n, SIZES.medium, { margin: -0.03 }), usd = typical(n, SIZES.small, { currency: 'USD' })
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
const wins = new Map<string, { any: number; mark: number; first: number; price: number[] }>(), shares: number[] = [], marks: number[] = [], cases = [...EXAMPLES.map((e) => ({ c: e.company, x: e.context })), ...names.flatMap((n) => [SIZES.small, SIZES.medium].map((v) => typical(n, v, { cash: 'low' })))]
let none = 0, already = 0, slowest = 0
if (kept) { for (const [k, v] of kept.wins) wins.set(k, v); marks.push(...kept.marks); [none, already, slowest] = kept.counts } else for (const t of cases) {
  const r = runNow(t.c, t.x, { sales, years: 2000, parts: ['average', 'years', 'blows', 'plans'] }), p = r.plans!, year = t.c.revenue_per_day * 365, used = new Set(p.plans.flatMap((q) => q.items.map((i) => i.protection)))
  slowest = Math.max(slowest, r.ms.total!)
  for (const id of p.protections.map((q) => q.id)) { const w = wins.get(id) ?? { any: 0, mark: 0, first: 0, price: [] }; wins.set(id, w); if (used.has(id)) w.any++; if (p.plans[1]?.items.some((i) => i.protection === id)) w.first++ }
  if (p.no_pair === null) none++; else if (p.no_pair === 0) already++; else { const q = p.plans[p.no_pair]; marks.push(q.price / year); for (const i of q.items) { const w = wins.get(i.protection)!; w.mark++; w.price.push(i.price / year) } }
  const top = p.plans.filter((q) => q.on_frontier).at(-1)!; shares.push((top.got_through - p.plans[0].got_through) / 2000)
}
console.log('protections done')

if (!kept) writeFileSync(KEPT, JSON.stringify({ a, cells, b, c, wins: [...wins], marks, counts: [none, already, slowest] }))

for (const id of ['customer_cap', 'second_supplier', 'second_channel', 'spare_equipment']) if (wins.get(id)!.any) throw new Error(`The text says that ${id} is never in a plan, and it is: write it again`)

// ---- the document ---------------------------------------------------------------------------------------------------------------
const mean = (k: 'small' | 'medium' | 'large') => avg(a.map((r) => r[k])), one = a.filter((r) => r.needed === 1).length
say('# Do the results make sense?', '', 'Written by `node core/tools/sanity.ts`: every figure below is computed there. 3,000 random years for each company unless it says otherwise. «Runs out» = cannot pay its bills for ten days in a row.', '',
  '## In short',
  `1. **The typical company of a sector gets through.** It runs out in ${pct(mean('small'))} of the years (small), ${pct(mean('medium'))} (medium) and ${pct(mean('large'))} (large), on average over twelve sectors. Nothing was tuned to reach it.`,
  `2. **A mixed population runs out in ${pct(population)} of the years.** 76% with the usual margin, 24% losing 3% of their sales, and cash from almost none to twice the usual. In reality 9.2% of companies of the European Union close in a year for any reason, and 0.5% of those of England and Wales become insolvent. It is the right order, and it should be above insolvencies: owners put in money, stop paying themselves for longer, delay taxes or sell, and none of that is here.`,
  `3. **Most typical companies need one blow (${one} of 12), and that is not a contradiction.** «One blow» is the case one in ten of that blow, on its worst day. It is rare. The random years draw it at its real pace.`,
  `4. **What moves the result most is the company, not our assumptions**: cash, margin and the yearly chance of the blows. The links between blows that are assumptions move it by ${pts(Math.max(...c.map((r) => Math.abs(r.now - r.measured))))} at most in the six examples.`,
  '', '## (a) Typical companies', '',
  'Every figure is the typical one of `data/sectors.json`: no loans, no credit line. Sellers to firms (software, factories, builders, carriers, professionals, farms) have a customer of 28% of sales and another of 12%, the middle case of the source. Sales a year: 0.4, 3 and 20 million euros.')
table(['Sector', 'Margin', 'Days of cash', 'Runs out: small', 'medium', 'large', 'Medium, cash of the lowest quarter', 'Medium, losing 3% of sales', 'Medium, sales alone, no blow', 'Blows needed', 'Enough on its own, at its bad case'],
  a.map((r) => [r.n, pct(r.margin), r.days, pct(r.small), pct(r.medium), pct(r.large), pct(r.low), pct(r.loss), pct(r.quiet), r.needed === 4 ? 'more than 3' : r.needed, r.alone.join(', ') || '-']))
say('A population of companies of one million, twelve sectors together (1,200 years each):')
table(['Cash', 'Share of companies', 'Usual margin (76%)', 'Losing 3% of sales (24%)'], cells.map(([p, q]) => [p.cash === 2 ? 'two days (14% say they have no reserves, ONS)' : `${p.cash} of the sector`, pct(p.w + q.w, 0), pct(p.share), pct(q.share)]))
say(`All together: **${pct(population)}**; only the profitable ones: ${pct(healthy)}. The 76% is the share of UK small employers that made a profit in 2025 (Longitudinal Small Business Survey). The loss of 3% and how cash is spread are ours.`, '',
  '**Strange numbers, explained**', '',
  `- *Shops have the thinnest margin (${pct(row('retail').margin)}) and still get through.* 77 of every 100 they sell are purchases, which stop when sales stop: their fixed costs are small. It shows when something else is wrong: with little cash they run out in ${pct(row('retail').low)} of the years, and losing money in ${pct(row('retail').loss)}.`,
  `- *Builders suffer most from losing money* (${pct(row('construction').loss)}). Their sales move the most, and late payment is more frequent there. Their margin of ${pct(row('construction').margin)} is what holds them.`,
  `- *Whoever needs its premises needs one blow* (${a.filter((r) => r.alone.includes('Premises closed')).map((r) => r.n).join(', ')}). Ninety days closed are more than their cash. The chance is 4.4% a year and only one closure in ten lasts that long.`,
  `- *A cyberattack is enough on its own for ${a.filter((r) => r.alone.includes('Cyberattack')).length} of them.* Its bad case stops every sale for 45 days, and that share is an assumption: no source gives it. A person who says «a fifth of my sales stop without computers» gets another answer.`,
  `- *Small ones run out more, probably less than in reality.* A claim costs the same to everybody, and a small company depends more on one person. In kitchens the sales of small ones also move more, and that is measured: ${pct(row('food').small)} against ${pct(row('food').large)}. For the other sectors the library does not know it, so size should weigh more than it does here.`,
  `- *In dollars small companies run out more* (${pct(avg(a.map((r) => r.usd)))} against ${pct(mean('small'))} in euros): the bad case of a claim is 160,000 dollars in the United States and 20,643 pounds in the United Kingdom, each from its own source.`,
  `- *A company that loses 3% of its sales gets through most years.* Costs are cut (a fifth of the payroll, three tenths of the other costs) and the owner stops being paid: that is more than 3% of sales. With little to cut, the examples show the opposite (the bookshop).`, '',
  '**What was looked for and corrected before this table** (with a reason each, never to make it look better)', '',
  '- *Counting twice.* The real sales already hold the falls, so `sales_fall` is not drawn in the random years. The links that lead to it are off there too. A customer that leaves is drawn on top: the libraries are mostly bars and restaurants, which have no large customers.',
  '- *Claims.* A first version drew every «legal problem» of the UK survey (38% a year) and claims came out as the first cause of trouble. The most common of those problems are unpaid or bad goods, which are other blows here, and fewer than half had a cost. The yearly chance went back to 10.5%, the source\'s typical, with the sizes of the UK survey.',
  '- *Closed premises.* The source\'s «share of yearly sales lost» is the value of all the losses, damage included. Reading it as lost sales meant 252 days closed in the bad case. The length of closures of the same surveys is used: 90 days. Repairs are taken as insured, and the page must say so.',
  '- *Borrowed money.* A reserve on credit and a credit line of any size won every search, because a year ends before the debt is paid. Now a loan has to fit in the surplus of a normal year and a line in a tenth of yearly sales, a company that loses money gets neither, and every plan says how much it borrows and what it still owes at the end.',
  '- *Winning by costing money.* A second trained person «cured» a customer that pays late: its price left less room, the owner of the simulation noticed earlier and cut costs sooner. Now a year, or a set of blows, only counts for the protections that answer one of its blows or bring cash.',
  '- *Price rises.* World prices reach an invoice by half (assumption) and 47% is passed on to customers (Federal Reserve Bank of Atlanta).', '',
  '## (b) More of what helps, never worse', '', 'Years that get through, six examples.')
table(['Company', 'Half the cash', 'As it is', 'Cash x 1.5', 'Cash x 2', 'Suppliers wait 15 days more', 'The same, without the cash of those days', 'Largest customer weighs half'], b.map((r) => [r.n, pct(r.half), pct(r.now), pct(r.more), pct(r.twice), pct(r.terms), pct(r.books), pct(r.small)]))
say('- Cash always helps. One known exception, too small to be seen here: a company with more room cuts costs later, and in a few years that costs it more (decision S14 of the engine).',
  '- **Longer terms help only through the cash that they leave once.** With the longer terms already in the books and no extra cash (the column before the last) the company is the same within a tenth of a point, or worse: when sales fall, the bills of better months are still due. That is why the protection adds those days of purchases once, on day 0, and never every year.',
  '- A smaller largest customer helps where there is one, and changes nothing where there is none.', '',
  '## (c) How much the assumptions weigh', '', 'Years that get through.')
table(['Company', 'As shown', 'Only measured links', 'No links', 'Low chances', 'High chances', 'Common crisis one year in 19', 'A year like 2020', 'Sales of the sector -5%', 'Simple formula for sales', 'Five other seeds, 10,000 years'], c.map((r) => [r.n, pct(r.now), pct(r.measured), pct(r.none), pct(r.low), pct(r.high), pct(r.crisis), pct(r.year2020), pct(r.trend), pct(r.formula), `${pct(r.seeds[0])} to ${pct(r.seeds[1])}`]))
say(`- **Links between blows weigh little**: ${pts(Math.max(...c.map((r) => Math.abs(r.now - r.none))))} at most. 17 of the 27 of the source are assumptions; leaving those out moves the result by ${pts(Math.max(...c.map((r) => Math.abs(r.now - r.measured))))} at most.`,
  `- **Chances weigh more**: from ${pts(Math.min(...c.map((r) => r.low - r.high)))} to ${pts(Math.max(...c.map((r) => r.low - r.high)))} between low and high. These are other kinds of company and other places, all blows at once: they are the edges, not an error band. The page lets the person change each one.`,
  `- **A year like 2020** leaves the restaurant with ${pct(c.find((r) => r.n === 'Restaurant')!.year2020, 0)} of its years: its crisis library is the bars and restaurants of Texas. The factory and the carrier lose ${pts(Math.max(...c.filter((r) => /Knitwear|transport/.test(r.n)).map((r) => r.now - r.year2020)))} at most. The bookshop changes little, because outside places that receive people the library is listed firms of Taiwan, and as many sold more as less: for a bookshop that is probably too kind. The switch is off unless asked, because one crisis in 19 years of data says little about how often they come.`,
  `- **The simple formula is kinder** in ${c.filter((r) => r.formula > r.now).length} of the six: it has no long slumps. Real stretches do, and companies that live near the edge notice.`,
  `- **Another seed** moves the result by ${pts(Math.max(...c.map((r) => r.seeds[1] - r.seeds[0])))} at most with 10,000 years: the figure can be shown as a whole number, and the last digit may change.`, '',
  '## (d) Which protections win', '', `${cases.length} companies: the six examples and 24 typical ones with the cash of the lowest quarter. Price as a share of yearly sales.`)
table(['Protection', 'In some plan of the slider', 'In the first plan', 'In the plan «no two blows»', 'Price there (middle case)'], [...wins].sort((x, y) => y[1].any - x[1].any).map(([id, w]) => [id, w.any, w.first, w.mark, w.price.length ? pct(median(w.price), 2) : '-']))
say(`- **The credit line comes first almost always, and a finance person would say the same**: it is the cheapest money there is, if the bank says yes before it is needed. It is modelled as debt at 9% that has to be paid back, up to a tenth of yearly sales, only for companies that do not lose money, and the bank can close it (the blow is switched on, and it is pulled by a lost customer, a late one, and three weak months). Each plan says how much is still owed at the end (\`owes_after\`).`,
  `- **The mark «no two blows» does not count on the bank**: three in four credit lines of small US firms last a year or less (New York Fed). ${marks.length} companies have such a plan, at ${pct(median(marks), 2)} of yearly sales in the middle case; ${already} did not need it, and for ${none} none was found.`,
  '- **The reserve wins next because a year is short.** Borrowed over three years, two thirds are still owed when the year ends. Without a limit it won everything: 90 days of bills for a truck company that earns 5,000 a month. Now its payments must fit 1.25 times in the surplus of a normal year. If the owner has the money, it is cheaper than shown.',
  '- **Insurance wins only where its blow is the one that breaks the company** (closed premises in kitchens, a large customer on credit), nearly always beside a small reserve, because its money arrives weeks or months later.',
  `- **A trained second person is in ${wins.get('cross_training')!.mark} of the ${marks.length} plans «no two blows»**, because it is cheap (${pct(median(wins.get('cross_training')!.price), 2)} of sales) and the person's bad case, a third of the sales of a small company for a year, joins any other blow. How much it saves (30, 50 or 80%) has no source: the page must say it wherever this protection appears. A finance person would find it sensible, and would ask the same.`,
  `- **Cyber cover and general liability come in as small change**: they cost little (cyber, ${pct(median(wins.get('cyber_cover')!.price), 2)} of sales) and give little. The first level of cyber is only backups and two-step login.`,
  `- **Longer terms and variable costs are dear money**: 2% of purchases for 15 days, or a quarter more for flexible staff. The first is in the slider of ${wins.get('supplier_terms')!.any} companies; the second in ${wins.get('variable_costs')!.any}, nearly always in the last and dearest plan.`,
  '- **Never in a plan: the cap on the largest customer, the second supplier, the second channel and the spare machine.** The cap costs 6.9% of the sales to be replaced, twice in the first year; a second supplier costs 10,000 dollars and 6.5% more on what is moved, against a stop that stock and cash usually cover; only one of these companies sells through a platform, and a reserve is cheaper there than paying a second commission; none gave the price of its machine. They answer one blow each, and cash answers all. They are still good advice for reasons outside this year: with a customer of 36% of sales, a thinner margin and little cash, the cap does come in (seen while choosing the figures of the first example).', '',
  '## What this cannot check', '',
  '- The simulated share is not a probability of closing (CLAIMS.md): in the test with listed companies, where the simulation said 98%, 4.8% went bankrupt.',
  '- The year is 365 days. A plan that lives on borrowed money looks better in one year than in three.',
  '- The typical figures are averages of US tax returns and EU turnover: they are not a real company, and firms that close or do not file are missing from them.',
  `- Speed: the slowest of these ${cases.length} companies took ${(slowest / 1000).toFixed(1)} s with 2,000 years, on a busy computer.`, '')
writeFileSync('core/SANITY.md', doc.join('\n'))
console.log('core/SANITY.md written')
