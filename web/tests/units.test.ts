// Numbers, files, links and the company that is edited: everything that can be checked without a browser.
//   node --test web/tests/units.test.ts            WEB=<another copy of web/> tries the same tests on it
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const web = process.env.WEB ? pathToFileURL(process.env.WEB.replace(/\/?$/, '/')) : new URL('../', import.meta.url)
const root = new URL('../../', import.meta.url)
const g = globalThis as any
g.matchMedia = () => ({ matches: true }); g.location = { href: 'https://example.invalid/page', hash: '' }; g.innerWidth = 1440
g.document = { getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, append() {}, addEventListener() {} }), createElementNS: () => ({ setAttribute() {}, append() {} }), querySelector: () => null }
const load = (file: string) => import(new URL('src/' + file, web).href)
const json = (file: string) => JSON.parse(readFileSync(new URL('data/' + file, root), 'utf8'))
const files = await load('files.js'), link = await load('link.js'), company = await load('company.js'), format = await load('format.js')
const { readNumber } = await load('numbers.js').catch(() => company)
const examples = json('examples/index.json').examples.map((e: any) => ({ id: e.file, ...json('examples/' + e.file) }))
const found = (csv: string) => { const all = files.readLabels(files.readCsv(csv), readNumber) ?? []; return Array.isArray(all) ? all : Object.entries(all).map(([field, f]: any) => ({ field, ...f })) }
const one = (csv: string, field: string) => found(csv).filter((f: any) => f.field === field)

// ---- numbers -----------------------------------------------------------------------------------------------------

test('M17 a number is read whole or not at all', () => {
  const good: [string, number][] = [['1,234.56', 1234.56], ['1.234,56', 1234.56], ['12,500', 12500], ['12.500', 12500], ['12 500', 12500], ["12'500", 12500], ['12.5k', 12500], ['1,2 m', 1.2e6], ['0.5', .5], ['0,5', .5], ['1 234,50', 1234.5], ['$40,000', 40000],
    ['40 000 €', 40000], ['EUR 1.250', 1250], ['12,34,567', 1234567], ['1e6', 1e6], ['1.2E+06', 1.2e6], ['45%', 45], ['1,234,567.89', 1234567.89], ['0', 0], ['3.14159', 3.14159], ['1.2 million', 1.2e6], ['R$ 1.500', 1500], ['£2.6m', 2.6e6]]
  for (const [text, value] of good) assert.equal(readNumber(text), value, text)
  assert.equal(readNumber('(4000)'), -4000); assert.equal(readNumber('−100'), -100); assert.equal(readNumber('-100'), -100); assert.equal(readNumber('800-'), -800); assert.equal(readNumber('–5.000,50'), -5000.5)
  assert.equal(readNumber('١٢٣٤'), 1234); assert.equal(readNumber('١٬٢٣٤٫٥'), 1234.5); assert.equal(readNumber('१२,३४,५६७'), 1234567); assert.equal(readNumber('４５００'), 4500)
  for (const text of ['', 'abc', '12 apples and 3', '10 20', '1.2.3', '1,23,4', '2025-01-03', '12/03/2025', 'about', '1..2', '--5', '1e999', 'Infinity', '12abc']) assert.ok(Number.isNaN(readNumber(text)), `«${text}» gave ${readNumber(text)}`)
})

// ---- tables --------------------------------------------------------------------------------------------------------

test('M16 a label is read whole: cost of sales is not sales', () => {
  assert.equal(one('Item,Amount\nCost of sales,75000\nSales,100000', 'sales')[0].v, 100000)
  assert.equal(one('Item,Amount\nCost of sales,75000\nSales,100000', 'inputs')[0].v, 75000)
  assert.equal(one('Item,Amount\nSales tax payable,9000\nSales,100000', 'sales')[0].v, 100000)
  assert.equal(one('Concepto,Mes\nCosto de ventas,75000\nVentas,100000', 'sales')[0].v, 100000)
  assert.equal(one('Item,Amount\nLoan interest income,20\nSales commissions,4000\nSales,100000', 'sales')[0].v, 100000)
  assert.equal(one('Item,Amount\nOther income,500\nSales,1', 'other_fixed').length, 0)
})
test('M16 period, percentage and sign are kept', () => {
  assert.equal(one('Weekly sales,7000\nWeekly wages,1000', 'sales')[0].unit, 'week'); assert.equal(one('Weekly sales,7000\nWeekly wages,1000', 'payroll')[0].unit, 'week')
  assert.equal(one('Item,Per year\nSales,120000', 'sales')[0].unit, 'year'); assert.equal(one('Item,Quarterly\nSales,30000', 'sales')[0].unit, 'quarter'); assert.equal(one('Daily sales,1000', 'sales')[0].unit, 'day')
  const buys = one('Sales,10000\nPurchases,40%', 'inputs')[0]; assert.deepEqual([buys.v, buys.unit], [40, 'percent'])
  const rent = one('Sales,120000\nRent,-800', 'rent')[0]; assert.equal(rent.v, 800); assert.equal(rent.negative, true, 'and says that the file has it with a minus')
  const loss = one('Sales,-5000', 'sales')[0]; assert.ok(!loss || loss.doubt, 'negative sales are never taken in silence')
  assert.ok(one('Item,Amount\nSales,10000', 'sales')[0].doubt, 'no period anywhere: it has to be confirmed')
})
test('M16 two rows for the same thing are both shown', () => {
  const two = one('Item,Month\nRent,2000\nRent warehouse,900', 'rent'); assert.equal(two.length, 2)
})
test('R01 the cell is the one of the file, blank rows included', () => {
  assert.equal(one('Item,Amount\n\nSales,10000\nPurchases,40%\nRent,2000', 'sales')[0].cell, 'B3')
  assert.equal(one('\n\nItem,Month\n\n\nRent,2000', 'rent')[0].cell, 'B6')
})
test('a history of sales keeps its order, its zeros and its blanks', () => {
  const rows = (list: string[][]) => files.readHistory(files.readCsv(list.map(r => r.join(',')).join('\n')), readNumber)
  const up = rows([['Month', 'Sales'], ...Array.from({ length: 14 }, (_, i) => [`${2025 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`, String(1000 + i)])]); assert.equal(up.values.length, 14)
  const down = rows([['Month', 'Sales'], ...Array.from({ length: 12 }, (_, i) => [`2025-${String(12 - i).padStart(2, '0')}`, String(100 * (12 - i))])]); assert.deepEqual([down.month, down.values[0], down.values[11]], [12, 100, 1200], 'newest first is turned round')
  const holes = rows([['Month', 'Sales'], ...Array.from({ length: 13 }, (_, i) => [`${2025 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`, i === 4 ? '' : i === 6 ? '0' : '500'])]); assert.deepEqual([holes.values.length, holes.values[4], holes.values[6], holes.month], [13, null, 0, 1])
  assert.equal(rows([['Day', 'Sales'], ...Array.from({ length: 20 }, (_, i) => [`2025-01-${String(i + 1).padStart(2, '0')}`, '500'])]), null, 'days are not months')
})
test('twelve pasted figures are a history', async () => {
  const { readPasted } = files; assert.ok(readPasted, 'there is a place to paste them')
  assert.deepEqual(readPasted('10,000\n11,000\n9,500\n9,000\n10,200\n12,000\n12,500\n9,900\n8,000\n10,000\n11,500\n14,000').values.length, 12)
  assert.deepEqual(readPasted('Jan 10000; Feb 11000; Mar 9500; Apr 9000; May 10200; Jun 12000; Jul 12500; Aug 9900; Sep 8000; Oct 10000; Nov 11500; Dec 14000'), { month: 12, values: [10000, 11000, 9500, 9000, 10200, 12000, 12500, 9900, 8000, 10000, 11500, 14000] })
  assert.equal(readPasted('10000 11000'), null); assert.equal(readPasted('a,b,c'), null)
})

// ---- the company that is edited -----------------------------------------------------------------------------------------

test('M19 the shares of the customers always add up to all the sales', () => {
  const total = (c: any) => c.customers.reduce((a: number, k: any) => a + k.share, 0)
  const c = structuredClone(examples[0].company); c.customers = [{ ...c.customers[0], share: 1 }]
  company.change(c, {}, 'customers.0.share', .2); assert.ok(Math.abs(total(c) - 1) < 1e-9, 'one customer at 20%'); assert.equal(c.customers[0].share, .2); assert.equal(c.customers.at(-1).crowd, true, 'the rest is somebody: many small ones')
  company.change(c, {}, 'customers.0.share', 0); assert.ok(Math.abs(total(c) - 1) < 1e-9, 'and at 0%')
  const two = structuredClone(examples[0].company); two.customers = two.customers.slice(0, 2).map((k: any) => ({ ...k, crowd: false, share: .5 })); company.change(two, {}, 'customers.0.share', .9); assert.ok(Math.abs(total(two) - 1) < 1e-9)
})
test('M11 no currency is no sign, never dollars', () => {
  format.setUnits({ currency: '', start_day: 0 }); assert.ok(!/\$|USD/.test(format.money(100)), format.money(100)); format.setUnits({ currency: 'EUR', start_day: 0 }); assert.equal(format.money(1234), '€1,234')
})

// ---- the link ------------------------------------------------------------------------------------------------------------

const back = async (app: any) => link.companyFromLink('#' + (await link.linkOf({ options: {}, ...app })).split('#')[1])
test('M12 what goes into a link comes out equal, for every example', async () => {
  for (const e of examples) { const r = await back({ company: e.company, context: e.context }); assert.deepEqual(r.company, e.company, e.id); assert.deepEqual(r.context, e.context, e.id) }
})
test('M12 every field, sixty customers and what the person decided', async () => {
  const c = structuredClone(examples[0].company), x = { ...examples[0].context, country: 'GB', tax_rate: .25, taxes_owed: 1234.5, equipment_year: 9000, key_person_days: 40, equipment_price: 8000, imports_share: .3, region: 'advanced', channels: [{ id: 'web', name: 'Web', share: .4, paid_by: 'c1' }], buys: { s1: 'paper' }, in_place: ['cyber_cover'] }
  c.customers = Array.from({ length: 60 }, (_, i) => ({ id: 'c' + i, name: 'عميل ' + i, share: i ? .01 : .41, crowd: false, pays_in_days: -30 + i, payroll_share: .001 })); c.revenue_per_day = 1234.56789012345
  Object.assign(c, { grow_costs: .4, tax_month: 321, scheduled: [{ day: 20, amount: 500 }] }); c.can_cut = { ...c.can_cut, notice_days: 45 }; c.insurance = { ...c.insurance, credit_wait_days: 120, cyber_interruption_cover: .5 }
  const options = { edits: { 'customer_loss:c1': { per_year: .2, off: true } }, extra_blows: [{ id: 'ai_abc', name: 'A strike', sentence: 'A strike.', type: 'premises_stop', target: null, per_year: .1, size: { median: 1, bad: 2, max: 3 }, duration: { median: 10, bad: 20 }, share: .5, also: { type: 'demand_fall', target: 'c1', size: { median: .1, bad: .2, max: .2 }, duration: { median: 30, bad: 60 }, later: 30 } }], accepted: ['ai_abc'], crisis: {}, regain: { part: .5, days: 90 } }
  const history = { month: 3, values: [1, 2, null, 0, 5, 6, 7, 8, 9, 10, 11, 12] }, r = await back({ company: c, context: x, options, history })
  assert.deepEqual(r.company, c); assert.deepEqual(r.context, x); assert.deepEqual(r.options, options); assert.deepEqual(r.history, history)
})
test('M12 a link that cannot hold the whole company is refused, not cut', async () => {
  const c = structuredClone(examples[0].company); c.customers = Array.from({ length: 5000 }, (_, i) => ({ id: 'c' + i, name: Math.random().toString(36).repeat(3), share: 1 / 5000, crowd: false, pays_in_days: i % 90 }))
  await assert.rejects(async () => link.linkOf({ company: c, context: {}, options: {} }))
})
test('H13 a fragment that swells is cut off while it is being opened', async () => {
  const huge = new Uint8Array(await new Response(new Blob([new Uint8Array(20e6)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
  const text = btoa(Array.from(huge, b => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), before = process.memoryUsage().arrayBuffers
  const real = g.Response; let whole = 0; g.Response = class extends real { async arrayBuffer() { const b = await super.arrayBuffer(); whole = Math.max(whole, b.byteLength); return b } }
  try { await link.companyFromLink('#c=' + text).then((r: any) => assert.ok(!r?.company), () => 0) } finally { g.Response = real }
  assert.ok(whole < 2e6, `it opened ${whole} bytes at once`); void before
})
test('a hostile link is refused with words, never repaired in silence', async () => {
  const pack = async (o: unknown) => '#c=' + btoa(Array.from(new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), b => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  const c = examples[0].company
  for (const bad of [{ v: 2 }, { v: 2, company: { ...c, cash: -5 }, context: {} }, { v: 2, company: { ...c, cash: '5' }, context: {} }, { v: 2, company: { ...c, customers: [] }, context: {} }, { v: 2, company: { ...c, revenue_per_day: null }, context: {} }, { v: 2, company: c, context: { systems_share: 7 } }, { v: 99, company: c, context: {} }]) await assert.rejects(async () => link.companyFromLink(await pack(bad)), JSON.stringify(bad).slice(0, 80))
  assert.equal(await link.companyFromLink(''), null); assert.equal(await link.companyFromLink('#other'), null)
})

// ---- the modules fit together ------------------------------------------------------------------------------------------------

test('every name that a module asks for is given by the other one, and used', () => {
  const dir = new URL('src/', web), all = new Map(readdirSync(dir).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(f, dir), 'utf8')]))
  all.set('sizes.js', 'export const SALES = 1')   // the build writes it
  const gives = (text: string) => new Set([...text.matchAll(/^export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/gm)].map(m => m[1])), wrong: string[] = []
  for (const [file, text] of all) for (const [, names, from] of text.matchAll(/import \{([^}]+)\} from '\.\/([\w.-]+)'/g)) for (const name of names.split(',').map(n => n.trim())) {
    if (!gives(all.get(from)!).has(name)) wrong.push(`${file} asks ${from} for ${name}`)
    if (!(name === '$' ? /\$\(/ : new RegExp(`\\b${name}\\b`)).test(text.replace(/^import .+$/gm, ''))) wrong.push(`${file} does not use ${name}`)
  }
  assert.deepEqual(wrong, [])
})
