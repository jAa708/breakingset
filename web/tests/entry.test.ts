// What comes in: files, the form, pasted months, links and typed figures. The findings of the second blind review (their numbers go first) and their brothers.
//   node --test web/tests/entry.test.ts            WEB=<another copy of web/> tries the same tests on it
// The page is a double (no browser): the handlers of src/own.js, the readers and the whole AI library are the real ones. No network and no model.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { read, readAnswer, tableSource, wordsSource } from '../../ai/src/index.ts'
import { buildCompany } from '../../ai/src/build-company.ts'
import { validateCompany } from '../../engine/src/types.ts'
import { runNow } from '../../core/src/run.ts'
import sectors from '../../data/sectors.json' with { type: 'json' }

const web = process.env.WEB ? pathToFileURL(process.env.WEB.replace(/\/?$/, '/')) : new URL('../', import.meta.url), root = new URL('../../', import.meta.url), g = globalThis as any
const json = (file: string) => JSON.parse(readFileSync(new URL(file, root), 'utf8')), load = (file: string) => import(new URL('src/' + file, web).href)

// ---- a page that is only what these modules touch ------------------------------------------------------------------------

// the page loads these two by the name that they have in dist/
registerHooks({ resolve: (spec, ctx, next) => (spec === '../core/guesses.js' ? { shortCircuit: true, url: new URL('core/src/guesses.ts', root).href } : spec.startsWith('../ai/') && !(ctx.parentURL ?? '').includes('/tests/') ? { shortCircuit: true, url: new URL('ai/src/' + spec.slice(6).replace(/js$/, 'ts'), root).href } : spec.startsWith('../reader/') ? { shortCircuit: true, url: new URL('model/src/' + spec.slice(10), root).href } : next(spec, ctx)) })
const nodes: Record<string, any> = {}
class Node_ {
  children: any[] = []; on: Record<string, any> = {}; style = {}; dataset: any = {}; classList = { add() {}, remove() {}, toggle() {} }; value = ''; checked = false; disabled = false; open = false; _text = ''; tag: string; [k: string]: any
  constructor(tag = 'div') { this.tag = tag }
  setAttribute(k: string, v: any) { this[k] = v; if (k === 'id') nodes[v] = this }
  addEventListener(k: string, f: any) { this.on[k] = f }
  get cls(): string { return String(this.className ?? this.class ?? '') }
  is(one: string) { return one.startsWith('.') ? this.cls.split(' ').includes(one.slice(1)) : this.tag === one }
  mine(v: any[]) { for (const c of v) if (c instanceof Node_) c.parentElement = this; return v }
  append(...v: any[]) { this.children.push(...this.mine(v.flat())) } appendChild(c: any) { this.append(c); return c }
  replaceChildren(...v: any[]) { this.children = this.mine(v.flat()) } remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((c: any) => c !== this) }
  querySelectorAll() { return [] } querySelector(q: string) { return all(this, n => n !== this && n.is(q))[0] ?? null } scrollIntoView() {} focus() {} click() { return this.on.click?.() } removeAttribute(k: string) { delete this[k] }
  closest(q: string): any { return q.split(', ').some(one => this.is(one)) ? this : this.parentElement?.closest(q) ?? null }
  get textContent(): string { return this._text + this.children.map(c => (typeof c === 'string' ? c : c?.textContent ?? '')).join(' ') }
  set textContent(t: string) { this._text = t; this.children = [] }
}
const all = (n: any, is: (x: any) => boolean): any[] => (n instanceof Node_ ? [...(is(n) ? [n] : []), ...n.children.flatMap(c => all(c, is))] : [])
for (const id of ['p1', 'sheet', 'report', 'marked', 'panel']) nodes[id] = new Node_()
g.document = { getElementById: (id: string) => nodes[id] ?? null, createElement: (t: string) => new Node_(t), createElementNS: (_: string, t: string) => new Node_(t), querySelector: () => ({ sheet: { cssRules: [1] } }) }
g.matchMedia = () => ({ matches: true }); g.location = { href: 'https://example.invalid/page', hash: '' }; g.innerWidth = 1440; g.requestAnimationFrame = (f: any) => f()

/** The worker of the page: `sent` keeps every message that would have gone to a model. */
const sent: any[] = [], jobs: any[] = []
let late: Promise<void> | null = null, reading: any = null            // `reading`: what the reader says in the place of a model
const source = (s: any) => (s.kind === 'table' ? tableSource(s.id, s.text) : wordsSource(s.text, s.id))
g.Worker = class {
  onmessage: any
  async postMessage(m: any) {
    jobs.push(structuredClone(m)); let result: any = null
    if (m.op === 'sectors') result = { sectors: [], countries: [] }
    if (m.op === 'build') result = buildCompany(m.draft, { ...m.options, sectors: sectors as any })
    if (m.op === 'answer') result = readAnswer(m.text, m.unit, m.salesPerDay, m.lang, m.currency)
    if (m.op === 'read' && reading) result = structuredClone(reading)
    else if (m.op === 'whatRead' || m.op === 'read') {
      const seen: any[] = [], out = await read(m.sources.map(source), { id: 'nobody', where: 'this-computer', says: '', async ask(x: any) { seen.push(x); return '{}' } } as any)
      if (m.op === 'read') { sent.push(...seen); await late; result = { failed: true } }
      else result = { yours: seen[0].filter((x: any) => x.role === 'user').map((x: any) => x.content).join('\n') }
      void out
    }
    queueMicrotask(() => this.onmessage({ data: { id: m.id, result } }))
  }
}
const app: any = g.window = { core: { guesses: async () => [] }, question: () => ({}), renew: async () => {}, options: {}, step: 1, own: null, typing: false, choose: async () => { app.typing = false }, go() {}, words() {}, keep() {}, redrawCompany() {}, blank() { app.typing = true }, leave() { app.typing = false }, blocked: () => [], start() {} }; g.window.app = app
const own = await load('own.js'), files = await load('files.js'), link = await load('link.js'), numbers = await load('numbers.js'), { door } = await load('ai-port.js')
const limits = await load('limits.js').catch(() => ({}))
const settle = () => new Promise(r => setTimeout(r, 5))

/** What the page says is wrong, beside the box or under everything. */
const problem = () => all(nodes.p1, n => n.is('.problem')).map(n => n.textContent).filter(Boolean).join(' ')
async function upload(...list: File[]) { await own.open(app, 'file'); let last; for (const f of list) last = nodes.file.on.change({ target: { files: [f] } }); await last; await settle() }
/** Opens a file and uses its figures: the company, or the reason why not. */
async function use(text: string | File, { currency = 'USD', set = {} as Record<string, string> } = {}) {
  await upload(typeof text === 'string' ? new File([text], 'figures.csv') : text)
  if (!nodes.fileAfter.children.length) return { company: null, why: problem(), page: '' }
  if (currency) nodes.fileCurrency.value = currency
  for (const [id, v] of Object.entries(set)) nodes[id].value = v
  const before = app.own, page = nodes.fileAfter.textContent
  await app.submit(false); await settle()
  return app.own === before ? { company: null, why: problem(), page } : { ...app.own, page, why: '' }
}
async function form(data: Record<string, any>) {
  await own.open(app, 'form')
  for (const [k, n] of Object.entries(nodes)) if (k.startsWith('f_')) (n.on.input ?? n.on.change)?.({ target: { value: '' } })
  for (const [k, v] of Object.entries(data)) (nodes['f_' + k].on.input ?? nodes['f_' + k].on.change)({ target: { value: String(v) } })
  const before = app.own
  await app.submit(false); await settle()
  return app.own === before ? { company: null, why: problem() } : { ...app.own, why: '' }
}
const tick = (label: string) => all(nodes.fileAfter, n => n.tag === 'input' && n['aria-label'] === `Use ${label}`)[0]
const example = json('data/examples/transport.json')
const tiny = (over = {}) => ({ ...structuredClone(example.company), name: 'Test', currency: 'USD', customers: [{ id: 'a', name: 'A', share: 1, pays_in_days: 0, crowd: false }], ...over })

// ---- a workbook made here ----------------------------------------------------------------------------------------------

/** A real XLSX (a zip without compression). `sheets`: [{ name, state, cols, xml }]; `styles`: number formats, from style 1 on. */
function workbook(sheets: { name: string; state?: string; cols?: string; rows: string }[], { formats = [] as string[], book = '' } = {}) {
  const text = (v: string) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'), parts: [string, string][] = [
    ['xl/workbook.xml', `<workbook xmlns:r="r">${book}<sheets>${sheets.map((s, i) => `<sheet name="${text(s.name)}" sheetId="${i + 1}" ${s.state ? `state="${s.state}" ` : ''}r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<Relationships>${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`],
    ['xl/styles.xml', `<styleSheet><numFmts>${formats.map((f, i) => `<numFmt numFmtId="${200 + i}" formatCode="${text(f)}"/>`).join('')}</numFmts><cellXfs><xf numFmtId="0"/>${formats.map((_, i) => `<xf numFmtId="${200 + i}"/>`).join('')}</cellXfs></styleSheet>`],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, `<worksheet>${s.cols ? `<cols>${s.cols}</cols>` : ''}<sheetData>${s.rows}</sheetData></worksheet>`])]
  const E = new TextEncoder(), out: Uint8Array[] = [], central: Uint8Array[] = []
  let at = 0
  const block = (n: number, set: (v: DataView) => void) => { const b = new Uint8Array(n); set(new DataView(b.buffer)); return b }
  for (const [name, body] of parts) {
    const n = E.encode(name), d = E.encode(body)
    out.push(block(30, v => { v.setUint32(0, 0x04034b50, true); v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, n.length, true) }), n, d)
    central.push(block(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint32(20, d.length, true); v.setUint32(24, d.length, true); v.setUint16(28, n.length, true); v.setUint32(42, at, true) }), n)
    at += 30 + n.length + d.length
  }
  const size = central.reduce((a, b) => a + b.length, 0)
  return new File([...out, ...central, block(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, parts.length, true); v.setUint16(10, parts.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true) })] as any, 'book.xlsx')
}
/** `row(3, ['Rent', 2000], 'hidden="1"')`; a cell can be [value, style] or { f } for a formula without its result. */
const row = (r: number, cells: any[], more = '') => `<row r="${r}" ${more}>${cells.map((c, i) => { const ref = String.fromCharCode(65 + i) + r; if (c === null) return ''; if (c?.f) return `<c r="${ref}"><f>${c.f}</f></c>`; const [v, s] = Array.isArray(c) ? c : [c, 0]; return typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${v}</t></is></c>` }).join('')}</row>`
/** Enough of an XML reader for these files, with the parents that the page looks at. */
g.DOMParser = class {
  parseFromString(xml: string) {
    const make = (name: string, attrs = '', parentNode: any = null) => ({ localName: name.split(':').at(-1), parentNode, kids: [] as any[], own: '', attributes: [...attrs.matchAll(/([\w:]+)="([^"]*)"/g)].map(([, n, v]) => ({ name: n, localName: n.split(':').at(-1), value: v.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&amp;', '&') })),
      getAttribute(n: string) { return this.attributes.find((a: any) => a.name === n)?.value ?? null }, get textContent(): string { return this.own + this.kids.map((k: any) => k.textContent).join('') },
      getElementsByTagNameNS(_: string, n: string): any[] { return this.kids.flatMap((k: any) => [...(k.localName === n ? [k] : []), ...k.getElementsByTagNameNS(_, n)]) } })
    const top = make('top'); let at: any = top
    for (const [, close, name, attrs, single, text] of xml.matchAll(/<(\/?)([\w:]+)((?:\s+[\w:]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) { if (text) at.own += text; else if (close) at = at.parentNode; else { const n = make(name, attrs, at); at.kids.push(n); if (!single) at = n } }
    return top
  }
}

// ---- 26: what is hidden stays where it is -----------------------------------------------------------------------------------

const secret = () => workbook([
  { name: 'Ledger77', cols: '<col min="3" max="3" hidden="1"/><col min="4" max="4" width="0"/>', rows: row(1, ['Item', 'Monthly', 'Margin', 'Boss']) + row(2, ['Sales', 100000, 7654321, 7654322]) + row(3, ['PrivateRow', 7654323], 'hidden="1"') + row(4, ['PrivateThin', 7654324], 'ht="0" customHeight="1"') + row(5, ['Rent', 2000]) + row(6, ['Bonus', [7654325, 1]]) },
  { name: 'PrivateArchive', state: 'veryHidden', rows: row(1, ['PrivateSheet', 7654326]) }, { name: 'PrivateToo', state: 'hidden', rows: row(1, ['PrivateSheet', 7654327]) }], { formats: [';;;'] })

test('26 hidden sheets, rows, columns and cells are not read, and the page says how many', async () => {
  const f = await files.readFile(secret()), text = JSON.stringify(f)
  assert.doesNotMatch(text, /765432|PrivateRow|PrivateThin|PrivateSheet|PrivateArchive|PrivateToo/)
  assert.deepEqual(f.hidden, { sheets: 2, rows: 2, columns: 2, cells: 1 }); assert.equal(f.sheets[0].rows[4][0], 'Rent', 'the rows keep their place, so a cell is the one of the file')
  await upload(secret()); assert.match(nodes.fileAfter.textContent, /2 sheets, 2 rows, 2 columns and 1 cell/); assert.match(nodes.fileAfter.textContent, /never sent/)
})
test('26 nothing goes to a model before it is shown exactly, and what is shown is what goes', async () => {
  door.kind = 'hosted'
  try {
    sent.length = 0; await upload(secret()); const go = all(nodes.fileAfter, n => n.tag === 'button' && /Read it with the model/.test(n.textContent))[0]
    await go.on.click(); await settle(); assert.equal(sent.length, 0, 'the first button only shows'); const shown = nodes.exactFile.textContent; assert.match(shown, /100000/)
    await nodes.sendFile.on.click(); await settle(); assert.ok(sent.length); assert.equal(sent[0].filter((m: any) => m.role === 'user').map((m: any) => m.content).join('\n'), shown)
    assert.doesNotMatch(JSON.stringify(sent.flat().filter((m: any) => m.role === 'user')), /765432|Private|book\.xlsx|Ledger77/)
  } finally { door.kind = 'none' }
})
test('26 a workbook with everything hidden says so, and does not say that it is empty', async () => {
  await assert.rejects(files.readFile(workbook([{ name: 'A', state: 'hidden', rows: row(1, ['Sales', 5]) }])), /Hidden in the file.*1 sheet/)
})

// ---- 19 to 21 and 42: the rows of a file -------------------------------------------------------------------------------------

const inputs = (c: any) => +c.suppliers.reduce((a: number, s: any) => a + s.cost_rate, 0).toFixed(6)
test('19 a total of purchases takes the place of the typical ones, in the same period as the sales', async () => {
  assert.equal(inputs((await use('Name,Monthly\nSales,100000\nPurchases,1000')).company), .01); assert.equal(inputs((await use('Name,Monthly\nSales,100000\nPurchases,0')).company), 0)
  assert.equal(inputs((await use('Name,Amount\nMonthly sales,100000\nYearly purchases,480000')).company), .4); assert.equal(inputs((await use('Name,Monthly\nSales,100000\nPurchases,40%')).company), .4)
  assert.match((await use('Name,Monthly\nCash,5000\nPurchases,1000')).why, /what is sold/, 'without sales there is nothing to compare them with')
})
test('20 what is owed of a loan is not what is paid', async () => {
  const alone = await use('Name,Monthly\nSales,100000\nLoan balance,120000'); assert.equal(alone.company, null); assert.match(alone.why, /still owed/)
  const both = await use('Name,Monthly\nSales,100000\nLoan balance,120000\nLoan payment,2500'); assert.deepEqual(both.company.loans.map((l: any) => [l.balance, l.payment_month, l.months_left]), [[120000, 2500, 48]])
  const told = await use('Name,Monthly\nSales,100000\nLoan balance,120000', { set: { loanPays: '3,000' } }); assert.deepEqual(told.company.loans.map((l: any) => [l.balance, l.payment_month]), [[120000, 3000]])
  assert.equal((await use('Name,Monthly\nSales,100000\nLoan,120000')).company.loans.length, 0, '«Loan» alone can be either: it is asked, not chosen')
})
test('20 the whole phrase decides, and a label with something else is asked', () => {
  const field = (label: string) => { const [r] = files.readLabels([['Item', 'Monthly'], [label, '5000']], numbers.readNumber); return r ? `${r.field}${r.doubt ? ' ?' : ''}` : null }
  for (const [label, is] of Object.entries({ 'Cash flow': null, 'Net cash flow': null, 'Cash at bank': 'cash', 'Owner salary': 'owner', 'Sueldo del dueño': 'owner', Salaries: 'payroll', 'Sales manager salary': 'payroll ?', 'Rent received': 'rent ?', Rent: 'rent', 'Bank debt': 'loan_left', 'Saldo del préstamo': 'loan_left', 'Cuota del préstamo': 'loan', Loan: 'loan ?', Overdraft: 'line ?', 'Overdraft limit': 'line', 'Cost of sales': 'inputs', 'Cost of revenue': 'inputs', 'Ventas netas': 'sales', 'Cash sales': 'sales ?', 'Sales target': null })) assert.equal(field(label), is, label)
})
test('21 a minus stays until somebody decides, and is a cost only in what is paid', async () => {
  const r = await use('Name,Monthly\nSales,100000\nCredit line,-30000\nCash,-500\nRent,-2000'); assert.equal(r.company.line.limit, 0); assert.notEqual(r.company.cash, 500); assert.equal(Math.round(r.company.rent_month), 2000)
  assert.equal(tick('Credit line').disabled, true); assert.match(r.page, /It has a minus/)
  const [sales] = files.readLabels([['Item', 'Monthly'], ['Sales', '(5,000)']], numbers.readNumber); assert.deepEqual([sales.v, sales.doubt], [-5000, 'sign'])
})
test('42 a percentage in brackets is a percentage, and its minus is asked', () => {
  const one = (written: string) => { const [r] = files.readLabels([['Item', 'Monthly'], ['Purchases', written]], numbers.readNumber); return [r.unit, r.v, r.doubt] }
  assert.deepEqual(one('(25%)'), ['percent', 25, 'ratio']); assert.deepEqual(one('-25 %'), ['percent', 25, 'ratio']); assert.deepEqual(one('２５％'), ['percent', 25, null]); assert.deepEqual(one('25%'), ['percent', 25, null])
})
test('brothers of 20: several figures in a row, two rows of the same, other bills that add up', async () => {
  const years = files.readLabels([['Item', '2024', '2025'], ['Rent', '900', '1000']], numbers.readNumber)[0]; assert.equal(years.doubt, 'several'); assert.equal(years.others.length, 2)
  assert.equal(files.readLabels([['Item', 'Monthly', 'Yearly'], ['Rent', '900', '10800']], numbers.readNumber)[0].doubt, null, 'the headings say it')
  assert.equal(files.readLabels([['My shop 2025'], [], ['Item', 'Yearly'], ['Sales', '600000'], ['Rent', '12000']], numbers.readNumber)[1].unit, 'year', 'a title over the table is not its heading')
  const r = await use('Name,Monthly\nSales,100000\nRent,2000\nRent,2000\nInsurance,500\nUtilities,300'); assert.equal(Math.round(r.company.rent_month), 2000, 'the second one is asked'); assert.equal(Math.round(r.company.other_fixed_month), 800)
})
test('brothers of 43 in files: a cell, a heading or a format of Excel in another currency', async () => {
  assert.match((await use('Name,Monthly\nSales,USD 100000\nRent,EUR 2000')).why, /EUR 2000.*not in USD/); assert.match((await use('Name,Monthly (EUR)\nSales,100000')).why, /not in USD/)
  const euros = workbook([{ name: 'A', rows: row(1, ['Item', 'Monthly']) + row(2, ['Sales', [100000, 1]]) }], { formats: ['#,##0.00 [$€-407]'] })
  assert.match((await use(euros)).why, /not in USD/); assert.equal((await use(euros, { currency: 'EUR' })).company.currency, 'EUR')
  await upload(new File(['Name,Monthly\nSales,EUR 5000'], 'a.csv')); assert.equal(nodes.fileCurrency.value, 'EUR', 'the file says it'); await upload(new File(['Name,Monthly\nSales,5000'], 'b.csv')); assert.equal(nodes.fileCurrency.value, '', 'and the next one does not inherit it')
})
test('brothers in Excel: errors, yes and no, formulas without result, the calendar of 1904', async () => {
  const f = await files.readFile(workbook([{ name: 'A', rows: row(1, ['Item', 'Monthly']) + row(2, ['Sales', 5000]) + row(3, ['Rent', { f: 'B2*2' }]) + '<row r="4"><c r="A4" t="inlineStr"><is><t>Cash</t></is></c><c r="B4" t="b"><v>1</v></c><c r="C4" t="e"><v>#REF!</v></c></row>' + row(5, [[366, 1], 7]) }], { formats: ['yyyy-mm-dd'], book: '<workbookPr date1904="1"/>' }))
  assert.equal(f.unsolved, 1); assert.deepEqual(f.sheets[0].rows[3], ['Cash', 'TRUE', '#REF!']); assert.equal(f.sheets[0].rows[4][0], '1905-01-01')
  assert.equal(files.readLabels(f.sheets[0].rows, numbers.readNumber).some((r: any) => r.field === 'cash'), false, 'a «yes» is not one euro')
})

// ---- 22 and 23: months ----------------------------------------------------------------------------------------------------

const twelve = (f: (i: number) => string) => Array.from({ length: 12 }, (_, i) => f(i)).join('\n'), M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
test('22 a pasted month is read whole: its minus, its thousands and its name', () => {
  const paste = (t: string) => files.readPasted(t)?.values[0] ?? null
  assert.equal(paste(twelve(() => '−500')), null); assert.equal(paste(twelve(() => '123 456.78')), 123456.78); assert.equal(paste(twelve(i => `${M[i]} 10 000`)), 10000); assert.equal(paste(twelve(i => `${M[i]} 2025: 10,000`)), 10000)
  assert.equal(paste(twelve(i => `${M[i]} ${10 + i} 500`)), 10500, 'the years would not follow'); assert.equal(paste(twelve(i => `${M[i]} 25 100`)), null, 'it can be read in two ways'); assert.equal(paste(twelve(() => 'about 500')), null, 'never the end of something'); assert.equal(paste(twelve(() => 'x500')), null); assert.equal(paste(twelve(() => '45%')), null); assert.equal(paste(twelve(i => (i ? 'USD 500' : 'EUR 500'))), null, 'two currencies')
  assert.equal(paste('Month\tSales\n' + twelve(i => `${M[i]}\t1,000`)), 1000, 'two columns copied from a sheet'); assert.equal(paste(twelve(() => '500').replaceAll('\n', '\r')), 500); assert.equal(paste(twelve(() => '10 000').replaceAll('\n', ' ')), null, 'with spaces it is not clear where each one ends')
})
test('23 months follow one another, with their years', () => {
  const read_ = (when: (i: number) => string, n = 12) => files.readHistory([['Date', 'Sales'], ...Array.from({ length: n }, (_, i) => [when(i), '1000'])], numbers.readNumber)
  const iso = (k: number) => `${2024 + Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, '0')}`
  assert.equal(read_(i => iso(i < 11 ? i : 35)), null, 'two years are missing'); assert.equal(read_(i => iso(i < 6 ? i : i + 12)), null); assert.equal(read_(i => iso(i % 6), 12), null, 'the same months twice')
  assert.equal(read_(i => iso(i + 5), 14).values.length, 14); assert.equal(read_(i => iso(11 - i)).month, 12, 'newest first is turned round'); assert.equal(read_(i => `28/${String(i + 1).padStart(2, '0')}/2025`).month, 12); assert.equal(read_(i => `${String(i + 1).padStart(2, '0')}/28/2025`).month, 12)
  assert.equal(read_(i => `Week ${i + 1}`, 20), null, 'weeks are not months'); assert.equal(read_(i => `${i + 1}/03/2025`, 28), null, 'nor days')
})

// ---- 24, 43, 66 and 71: what is typed ----------------------------------------------------------------------------------------

test('24 the form accepts what the engine accepts, and says the limits', async () => {
  const far = await form({ currency: 'USD', sales: 60000, pays: -240, share: 30 }); assert.equal(far.company, null); assert.match(far.why, /From -180/)
  for (const f of [{ pays: -180, share: 30 }, { pays: '30.5', share: 30 }, { stock_days: 10.4 }, { pays: 365, share: 100 }, { share: 0 }]) { const r = await form({ currency: 'USD', sales: 60000, ...f }); assert.ok(r.company, JSON.stringify(f) + r.why); assert.doesNotThrow(() => validateCompany(r.company), JSON.stringify(f)) }
  assert.equal((await form({ currency: 'USD', sales: '1e13' })).company, null, 'enormous'); assert.equal((await form({ currency: 'USD', sales: -5 })).company, null, 'negative')
})
test('24 the limits of the page are the ones of the engine', { skip: !limits.companyProblem || !existsSync(new URL('engine/tests/bad_inputs.json', root)) }, () => {
  const passes = (c: any) => { try { validateCompany(c); return true } catch { return false } }, late_: string[] = []
  for (const x of json('engine/tests/bad_inputs.json')) if (x.company && !passes(x.company) && !limits.companyProblem(x.company, {})) late_.push(x.name)
  assert.deepEqual(late_, [], 'the engine refuses these and the page does not')
  for (const id of ['transport', 'cleaning', 'restaurant', 'seller', 'bookshop', 'laboratory']) { const e = json(`data/examples/${id}.json`); assert.equal(limits.companyProblem(e.company, e.context), null, id) }
})
test('43 a figure that says another currency is not taken as if it were in the chosen one', async () => {
  for (const cash of ['EUR 5000', '€5000', '5000 EUR', '£ 5,000', 'ＥＵＲ ５０００']) { const r = await form({ currency: 'USD', sales: 100000, cash }); assert.equal(r.company, null, cash); assert.match(r.why, /not in USD/) }
  assert.equal((await form({ currency: 'USD', sales: '$100,000', cash: 'USD 5000' })).company.cash, 5000); assert.equal((await form({ currency: 'COP', sales: '$100.000', cash: 5000 })).company.currency, 'COP', 'the sign of many currencies')
  assert.ok(Number.isNaN(numbers.readNumber('USD 5 EUR'))); assert.ok(Number.isNaN(numbers.readNumber('€5%')))
})
test('66 what depends on the largest customer asks for its part of the sales', async () => {
  const r = await form({ currency: 'USD', sales: 100000, pays: 90 }); assert.equal(r.company, null); assert.match(r.why, /How much does it buy/); assert.equal((await form({ currency: 'USD', sales: 100000, payroll_with_customer: 20 })).company, null)
})
test('71 full-width signs go with full-width digits', () => {
  assert.equal(numbers.readNumber('１２３４．５６'), 1234.56); assert.equal(numbers.readNumber('１，２３４．５６'), 1234.56); assert.equal(numbers.readNumber('（４，０００）'), -4000); assert.equal(numbers.readNumber('－５００'), -500); assert.ok(Number.isNaN(numbers.readNumber('１２．３４．５'))); assert.equal(numbers.readNumber('١٬٢٣٤٫٥'), 1234.5)
})

// ---- 25 and 45: links -------------------------------------------------------------------------------------------------------

const packed = async (o: any) => '#c=' + btoa(Array.from(new Uint8Array(await new Response(new Blob([JSON.stringify({ v: 2, context: {}, ...o })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), b => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const blow = { id: 'ai_x', name: 'X', sentence: 'X.', type: 'demand_fall', target: 'a', per_year: .1, size: { median: .1, bad: .2, max: .2 }, duration: { median: 30, bad: 60 } }, two = [{ id: 'a', name: 'A', share: .5, pays_in_days: 0, crowd: false }, { id: 'a', name: 'B', share: .5, pays_in_days: 0, crowd: false }]
test('25 a company that cannot be run is refused at both ends of a link, with words', async () => {
  const bad: [string, any][] = [['no currency', { company: tiny({ currency: '' }) }], ['a payment under zero', { company: tiny({ scheduled: [{ day: 0, amount: -1 }] }) }], ['a year without months', { company: tiny({ season: Array(12).fill(0) }) }], ['two customers in one', { company: tiny({ customers: two }) }],
    ['paid 240 days before', { company: tiny({ customers: [{ id: 'a', name: 'A', share: 1, pays_in_days: -240, crowd: false }] }) }], ['a supplier paid before', { company: tiny({ suppliers: [{ id: 's', name: 'S', cost_rate: .2, paid_in_days: -5, stops_share: 0, buffer_days: 0, replace_days: 1 }] }) }],
    ['a blow of no kind', { company: tiny(), options: { extra_blows: [{ ...blow, type: 'meteor' }] } }], ['a blow on nobody', { company: tiny(), options: { extra_blows: [{ ...blow, target: 'nobody' }] } }], ['a fall of twice everything', { company: tiny(), options: { extra_blows: [{ ...blow, size: { median: 1, bad: 2, max: 2 } }] } }],
    ['a blow that is counted and does not come', { company: tiny(), options: { accepted: ['ai_y'] } }], ['36 a fall edited to 200%', { company: tiny(), options: { edits: { sales_fall: { size_bad: 2 } } } }], ['months without sales', { company: tiny(), history: { month: 1, values: Array(12).fill(0) } }]]
  for (const [name, o] of bad) { await assert.rejects(async () => link.linkOf({ context: {}, ...o }), link.LinkProblem, name + ', going out'); await assert.rejects(async () => link.companyFromLink(await packed(o)), link.LinkProblem, name + ', coming in') }
  assert.ok(await link.companyFromLink(await packed({ company: tiny(), options: { extra_blows: [blow], accepted: ['ai_x'] } })))
})
test('45 and 44 the report has the shares that the engine uses, and says in words that there are no bills', async () => {
  const hook = registerHooks({ resolve: (spec, ctx, next) => (spec === './proof.js' ? { shortCircuit: true, url: 'data:text/javascript,export const TRIED="",NO_BALANCE="",LEFT_OUT=()=>""' } : next(spec, ctx)) }), { print } = await load('report.js'); hook.deregister()
  g.window.print = () => {}
  const text = async (c: any) => { const result: any = runNow(c, { equipment_year: 0, taxes_owed: 0 }, { years: 100, parts: ['average', 'years', 'blows'] }); result.plans = { plans: [{ items: [] }], slider: [0], text: 'No plan' }; await print({ result, company: c, context: {}, run: { company: c }, scope: { top: 5e5 } }); return nodes.report.textContent.replace(/\s+/g, ' ') }
  const free = { suppliers: [], loans: [], line: { limit: 0, drawn: 0, rate_year: 0 }, rent_month: 0, payroll_month: 0, other_variable_rate: 0, other_fixed_month: 0, owner_month: 0, tax_month: 0 }
  const half = await text(tiny({ ...free, customers: [{ id: 'a', name: 'Alpha', share: .2, pays_in_days: 0, crowd: false }, { id: 'b', name: 'Beta', share: .2, pays_in_days: 0, crowd: false }] })); assert.match(half, /Alpha 50% of sales/)
  const none = await text(tiny({ ...free, cash: 0 })); assert.doesNotMatch(none, /NaN|∞|Infinity|null days/); assert.match(none, /no bills to pay/)
})

// ---- 27 and 50: one company after another ----------------------------------------------------------------------------------------

test('27 another company starts clean: no blow changed by hand, none of the AI, no switch', async () => {
  const a = await use('Name,Monthly\nSales,100000'); assert.ok(a.company); app.own.options = { edits: { lawsuit: { per_year: 0 } }, extra_blows: [blow], accepted: ['ai_x'], crisis: {}, regain: { part: .5, days: 90 } }
  assert.deepEqual((await use('Name,Monthly\nSales,200000')).options, {}); app.own.options = { edits: { lawsuit: { per_year: 0 } } }; assert.deepEqual((await form({ currency: 'USD', sales: 5000 })).options, {})
})
test('27 a company that cannot be leaves the one before as it was', async () => {
  const a = await use('Name,Monthly\nSales,100000'), before = app.own; const b = await use('Name,Monthly\nSales,-5'); assert.ok(a.company); assert.equal(b.company, null); assert.equal(app.own, before)
})
test('50 the last file that was chosen is the one that counts', async () => {
  let go = () => {}; const wait = new Promise<void>(r => { go = r }), slow = new File(['Name,Monthly\nSales,35000'], 'first.csv'), quick = new File(['Name,Monthly\nSales,65000'], 'second.csv')
  slow.arrayBuffer = async () => { await wait; return Blob.prototype.arrayBuffer.call(slow) }
  await own.open(app, 'file'); const first = nodes.file.on.change({ target: { files: [slow] } }); await nodes.file.on.change({ target: { files: [quick] } }); go(); await first; await settle()
  assert.match(nodes.fileAfter.textContent, /second\.csv/); nodes.fileCurrency.value = 'USD'; await app.submit(false); assert.equal(Math.round(app.own.company.revenue_per_day * 30.4375), 65000)
  const broken = new File(['x'], 'broken.xlsx'); broken.arrayBuffer = async () => { await wait; return new Uint8Array([0x50, 0x4b, 3, 4]).buffer }
  await own.open(app, 'file'); const old = nodes.file.on.change({ target: { files: [broken] } }); await nodes.file.on.change({ target: { files: [quick] } }); await old; await settle(); assert.equal(problem(), '', 'the failure of an older one is not told either')
})
test('50 what a model answers about an older file does not come back', async () => {
  door.kind = 'hosted'; let go = () => {}; late = new Promise<void>(r => { go = r })
  try {
    await upload(new File(['Name,Monthly\nSales,35000'], 'first.csv')); const ask = all(nodes.fileAfter, n => n.tag === 'button' && /Read it with the model/.test(n.textContent))[0].on.click(); await settle(); const reading = nodes.sendFile?.on.click() ?? ask; await settle()
    await nodes.file.on.change({ target: { files: [new File(['Name,Monthly\nSales,65000'], 'second.csv')] } }); go(); await reading; await settle()
    assert.match(nodes.fileAfter.textContent, /second\.csv/); assert.equal(problem(), '')
  } finally { door.kind = 'none'; late = null }
})

// ---- 67 and 68: whole files ----------------------------------------------------------------------------------------------------

test('67 the separator is the one that splits the rows, not the one inside quotes', () => {
  assert.deepEqual(files.readCsv('"Name; period; source",Monthly\nSales,100000'), [['Name; period; source', 'Monthly'], ['Sales', '100000']]); assert.deepEqual(files.readCsv('Name,Amount\rSales,1000\rRent,500'), [['Name', 'Amount'], ['Sales', '1000'], ['Rent', '500']])
  assert.deepEqual(files.readCsv('Ventas;1.000,50\nRenta;200,10'), [['Ventas', '1.000,50'], ['Renta', '200,10']]); assert.deepEqual(files.readCsv('a\t"x\r\ny"\r\nb\t2'), [['a', 'x\r\ny'], ['b', '2']], 'a line end inside quotes'); assert.deepEqual(files.readCsv('sep=;\nSales;5')[0], ['Sales', '5'])
  assert.deepEqual(files.readCsv('Item,Size\nPipe,"5\nSales,1000').at(-1), ['Sales', '1000'], 'a quote that never closes does not swallow the file')
  assert.deepEqual(tableSource('t', files.toCsv([['Name; period; source', 'Monthly'], ['Sales', '5']])).rows![0], ['Name; period; source', 'Monthly'], 'and the AI side reads the same table')
})
test('68 what does not fit is counted and said, and has to be accepted', async () => {
  const long = 'Name,Monthly\n' + 'Rent,2\n'.repeat(3000) + 'Sales,20000', f = await files.readFile(new File([long], 'long.csv')); assert.equal(f.cut.rows, 2)
  const r = await use('Name,Monthly\nSales,20000\n' + 'x,1\n'.repeat(3000)); assert.equal(r.company, null); assert.match(r.page, /2 rows at the end were left out|2 rows/); assert.match(r.why, /left out/); nodes.cutKnown.checked = true; await app.submit(false); assert.equal(Math.round(app.own.company.revenue_per_day * 30.4375), 20000)
  const words = await files.readFile(new File(['We sell flowers. '.repeat(1300)], 'words.txt')); assert.equal(words.text.length, 17 * 1300, 'a text is not cut')
  const wide = await files.readFile(new File([Array.from({ length: 70 }, (_, i) => i).join(',') + '\n' + '1,'.repeat(69) + '1'], 'wide.csv')); assert.equal(wide.cut.columns, 10)
  const nine = await files.readFile(workbook(Array.from({ length: 10 }, (_, i) => ({ name: 'S' + i, rows: row(1, ['Sales', 5]) })))); assert.equal(nine.cut.sheets, 2)
  const far = await files.readFile(workbook([{ name: 'A', rows: row(1, ['Sales', 5]) + row(9000, ['Rent', 7]) }])); assert.deepEqual([far.sheets[0].rows.length, far.cut.rows], [1, 1])
})
test('68 more words than a model reads at once are not cut nor sent', async () => {
  door.kind = 'hosted'
  try { sent.length = 0; await own.open(app, 'words'); nodes.words.on.input({ target: { value: 'We sell flowers. '.repeat(1300) } }); await nodes.readWords.onclick(); await settle(); assert.equal(sent.length, 0); assert.match(problem(), /Nothing was cut and nothing was sent/) } finally { door.kind = 'none' }
})

// ---- what the reading leaves in doubt is asked, and never taken from us ---------------------------------------------------------------

/** Words that were read like this, with the currency said: the box of the questions, and the company as it is now. */
async function told(result: any) {
  reading = { draft: { customers: [], suppliers: [], loans: [], channels: [], existing_protections: [], currency: 'USD', ...result.draft }, evidence: {}, conflicts: [], mentioned: [], doubts: [], lang: 'en', ...Object.fromEntries(Object.entries(result).filter(([k]) => k !== 'draft')) }
  const choose = app.choose; app.choose = async (o: any) => { Object.assign(app, { company: o.company, context: o.context, checks: o.checks, example: null }) }; nodes.question = new Node_(); door.kind = 'hosted'
  try { await own.open(app, 'words'); nodes.words.on.input({ target: { value: 'We are a shop and these are our words.' } }); await nodes.readWords.onclick(); await settle() } finally { door.kind = 'none'; reading = null }
  const press = async (n: any) => { await n.on.click(); await settle(); await settle() }, button = (t: RegExp) => all(nodes.question, n => n.tag === 'button' && t.test(n.textContent))[0]
  return { text: () => nodes.question.textContent.replace(/\s+/g, ' '), button, press, write: async (key: string, v: string) => { nodes['ask_' + key].value = v; await press(button(/Use it/)) }, end() { app.choose = choose; delete nodes.question; delete nodes.ask_sales; delete nodes.ask_rent; delete nodes.ask_cash } }
}
test('sales of zero are asked with a box, and the box says why it cannot take something', async () => {
  const q = await told({ draft: { sales: { v: 0, unit: 'month', quote: 'we sell nothing' } } })
  try {
    assert.match(q.text(), /without sales there is nothing to test/); assert.equal(q.button(/It is right/), undefined, '«It is right» would leave them at zero')
    for (const [v, why] of [['none', /Without sales/], ['-5', /under zero/], ['EUR 5000', /another currency/], ['a lot', /number is needed/]] as [string, RegExp][]) { await q.write('sales', v); assert.match(q.text(), why, v); assert.equal(app.company.revenue_per_day, 0) }
    await q.write('sales', '60,000'); assert.equal(Math.round(app.company.revenue_per_day * 30.4375), 60000); assert.doesNotMatch(q.text(), /nothing to test/)
  } finally { q.end() }
})
test('a figure that could not be taken is asked, in the place of accepting our estimate', async () => {
  const words = 'We sell 60,000 dollars a month. We have -500 dollars in the bank.', says = { currency: 'USD', sales: { v: 60000, unit: 'month', quote: '60,000 dollars a month' }, cash: { v: 500, unit: 'money', quote: '-500 dollars in the bank' } }
  const q = await told(await read([wordsSource(words)], { id: 'stub', where: 'this-computer', says: '', ask: async () => JSON.stringify(says) } as any))
  try { assert.equal(app.checks.some((c: any) => c.blocking && c.ask?.key === 'cash'), true, JSON.stringify(app.checks)); assert.equal(q.button(/It is right/), undefined); await q.write('cash', '1,200'); assert.equal(app.company.cash, 1200); assert.deepEqual(app.checks.filter((c: any) => c.blocking), []) } finally { q.end() }
})
test('of two figures, the chosen one is read again, and asked when it cannot be read by itself', async () => {
  const conflicts = [{ field: 'rent', quotes: ['2-3 thousand', '4,000'], values: [2000, 4000] }], draft = { sales: { v: 60000, unit: 'month', quote: '60,000 a month' }, rent: { v: 2000, unit: 'month', quote: '2-3 thousand' } }
  const q = await told({ draft, conflicts })
  try { await q.press(q.button(/2-3 thousand/)); assert.match(q.text(), /cannot be read by itself/); assert.equal(app.checks.some((c: any) => c.blocking), true, 'still open: the first reading is not taken'); await q.write('rent', '2500'); assert.equal(Math.round(app.company.rent_month), 2500); assert.equal(app.checks.some((c: any) => c.blocking), false) } finally { q.end() }
  const r = await told({ draft, conflicts }); try { await r.press(r.button(/4,000/)); assert.equal(Math.round(app.company.rent_month), 4000) } finally { r.end() }
})

// ---- the small reader of the browser: nothing of it is used before the person has seen it -------------------------------------------------

const money = (v: number, quote: string, unit = 'month') => ({ v, unit, quote }), words = 'We sell 62,000 a month in CAD. The hotel is a third of our sales and pays after 60 days. Flour costs 14,000 a month. Rent is 4,200 a month and the van is 900 a month. We owe a loan of 1,150 a month.'
const seen = () => ({ by: 'browser', lang: 'en', orders: [], unused: [], refused: [], mentioned: [], people: undefined,
  draft: { sector: 'retail', currency: 'CAD', sales: money(20666, 'a third of our sales'), rent: money(4200, 'Rent is 4,200 a month'), payroll: money(14000, 'Flour costs 14,000 a month'), channels: [], existing_protections: [], customers: [{ name: 'The hotel', amount: money(33.33, 'a third of our sales', 'percent'), pays_in: money(60, 'pays after 60 days', 'days') }, { name: 'Flour', amount: money(14000, 'Flour costs 14,000 a month') }],
    suppliers: [], loans: [{ payment: money(4200, 'Rent is 4,200 a month') }, { name: 'van', payment: money(900, 'the van is 900 a month') }, { payment: money(1150, 'a loan of 1,150 a month') }] },
  evidence: Object.fromEntries([['sales', 20666], ['rent', 4200], ['payroll', 14000], ['customers.0.amount', 33.33], ['customers.0.pays_in', 60], ['customers.1.amount', 14000], ['loans.0.payment', 4200], ['loans.1.payment', 900], ['loans.2.payment', 1150]].map(([k, v]) => [k, { source: 'words', start: 0, end: 1, number: String(v), quote: String(v), how: 'digits', period: 'said' }])),
  conflicts: [{ field: 'sales', quotes: ['62,000', 'a third'], values: [62000, 20666] }, { field: 'payroll', quotes: ['14,000', '900'], values: [14000, 900] }], doubts: [{ path: 'customers.1.amount', field: 'customers.1.amount', quote: '14,000', why: 'not-whole', out: false }] })
test('the review: every line with its words, and the trade, the sales and the loans never taken by themselves', { skip: !existsSync(new URL('src/review.js', web)) }, async () => {
  const { linesOf, applyReview, reviewPanel } = await load('review.js'), read_ = seen(), lines = linesOf(read_)
  assert.deepEqual(lines.map((l: any) => l.id), ['customers.0', 'customers.1', 'loans.0', 'loans.1', 'loans.2', 'payroll', 'rent']); assert.deepEqual(lines[0].quotes, ['a third of our sales', 'pays after 60 days']); assert.equal(lines[0].value, '33.33% of what it sells, pays in 60 days')
  const { read: left, answers } = applyReview(read_, { sector: 'food', currency: 'CAD', sales: { v: 62000, quote: '62,000 a month' }, lines: { payroll: { out: true }, 'customers.1': { side: 'sells', name: 'The mill' }, 'loans.0': { side: 'rent' }, 'loans.1': { side: 'other' }, 'loans.2': { side: 'loan' } } })
  assert.equal(left.draft.sales, undefined); assert.deepEqual(answers.sales, { v: 62000, quote: '62,000 a month' }); assert.equal(left.draft.sector, 'food'); assert.equal(left.draft.payroll, undefined); assert.deepEqual(left.conflicts, [], 'what was settled or taken out is not asked again')
  assert.deepEqual(left.draft.customers.map((k: any) => k.name), ['The hotel']); assert.deepEqual(left.draft.suppliers, [{ name: 'The mill', amount: money(14000, 'Flour costs 14,000 a month') }]); assert.equal(left.draft.rent.v, 4200, 'the same rent twice is one rent'); assert.equal(left.draft.other_fixed.v, 900); assert.deepEqual(left.draft.loans, [{ payment: money(1150, 'a loan of 1,150 a month') }])
  assert.deepEqual(Object.keys(left.evidence).sort(), ['customers.0.amount', 'customers.0.pays_in', 'loans.0.payment', 'other_fixed', 'rent', 'suppliers.0.amount']); assert.equal(left.evidence['loans.0.payment'].number, '1150', 'each figure keeps its own words'); assert.equal(left.doubts[0].path, 'suppliers.0.amount'); assert.deepEqual(read_, seen(), 'the reading itself is not touched')
  assert.deepEqual(applyReview(read_, { sector: 'food', currency: 'CAD', sales: { v: 62000, quote: '' }, lines: {} }).read.draft.loans, [], 'a loan that nobody confirmed is not a loan')
  const { company } = buildCompany(left.draft, { sectors: sectors as any, answers, read: left } as any); assert.equal(Math.round(company.revenue_per_day * 30.4375), 62000); assert.equal(company.loans.length, 1)

  let given: any = null
  const panel = new Node_(), list = reviewPanel({ read: read_, sectors: [{ id: 'food', label: 'Food' }], currencies: ['CAD', 'USD'], exam: ['80 right and 2 wrong'], say: { sales: '?', loan: '?', who: '?', sector: '?' }, ask: async (t: string, _: string, unit: any = 'money_month') => readAnswer(t, unit, NaN, 'en', 'CAD'), accept: async (x: any) => { given = x; return null }, back() {} })
  panel.append(...list.nodes)
  const said = () => all(panel, n => n.is('.problem')).map(n => n.textContent).join(' ')
  assert.equal(nodes.r_sector.value, ''); assert.equal(nodes.r_sales.value, ''); assert.match(list.missing(), /^Eight answers missing: the trade, the sales, the money in the bank, what the 4,200 is, .* who «The hotel» is and who «Flour» is\.$/)
  assert.equal(await list.use(), false); assert.match(said(), /what the business does.*everything you sell.*what this payment is.*Does it buy from you/, 'every box that is missing says so at once'); assert.equal(given, null)
  const pick = (id: string, v: string) => { nodes[id].value = v; nodes[id].on.change({ target: { value: v } }) }
  pick('r_sector', 'food'); nodes.r_sales.value = '62,000 a month'; nodes.r_sales.on.input({ target: nodes.r_sales }); nodes.r_cash.value = '21,000'; nodes.r_cash.on.input({ target: nodes.r_cash }); for (const [id, v] of [['loans.0', 'out'], ['loans.1', 'out'], ['loans.2', 'loan'], ['customers.0', 'buys'], ['customers.1', 'sells']]) pick('r_' + id, v)
  assert.equal(list.missing(), ''); assert.equal(said(), ''); assert.equal(await list.use(), true); assert.equal(given.answers.sales.v, 62000); assert.equal(given.answers.cash.v, 21000); assert.equal(given.read.draft.loans.length, 1); assert.deepEqual(given.read.draft.suppliers.map((k: any) => k.name), ['Flour']); assert.ok(words)
})
test('what the small reader could not place has a list with its places, and goes where the person says', { skip: !existsSync(new URL('model/src/after.js', root)) }, async () => {
  const { reviewPanel } = await load('review.js'), after = await import(new URL('model/src/after.js', root).href), { afterReading, place } = after, { SAY, WAS } = await import(new URL('model/src/texts.js', root).href), { words, answers } = json('model/recorded/print-shop.json')
  const got = await read([wordsSource(words, 'words')], (n => ({ id: 'kept', where: 'this-computer', says: '', ask: async () => answers[n++] ?? '{}' }))(0) as any), a = afterReading(got, words), said: any = {}
  let given: any = null
  const list = reviewPanel({ read: a.read, sides: a.sides, left: a.left, place, after, was: WAS, said, sectors: [{ id: 'manufacturing', label: 'Workshops' }], currencies: ['GBP'], exam: [], say: SAY, ask: async (t: string, _: string, unit: any = 'money_month') => readAnswer(t, unit, NaN, 'en', 'GBP'), accept: async (x: any) => { given = x; return null }, back() {} }), panel = new Node_(); panel.append(...list.nodes)
  assert.match(panel.textContent, /You wrote «[^»]*Harbour Press[^»]*»: that sounds like somebody who buys from you/); assert.match(panel.textContent, /The paper mill takes 14,000 a month/)
  const pick = (id: string, v: string) => { nodes[id].value = v; nodes[id].on.change({ target: { value: v } }) }
  pick('r_sector', 'manufacturing'); pick('r_currency', 'GBP'); nodes.r_sales.value = '62,000'; pick('r_loans.0', 'loan'); pick('r_customers.0', 'buys'); assert.equal(list.missing(), ''); assert.match(list.note(), /1 figure of your text is not used/)
  pick('r_left.0', 'supplier'); assert.equal(list.note(), ''); assert.equal(await list.use(), true); assert.equal(given.read.draft.suppliers.length, 1); assert.equal(given.read.draft.suppliers[0].amount.v, 14000)
})

// ---- what the last two visitors found (visitantes3) --------------------------------------------------------------------------------------------

/** The review of words that the model did not place at all: `picks` = { figure: [place, period?, name?] }, in order. */
async function placed(words: string, picks: [string, string, string?, string?][]) {
  const { reviewPanel } = await load('review.js'), after = await import(new URL('model/src/after.js', root).href), { SAY, WAS } = await import(new URL('model/src/texts.js', root).href)
  const got = await read([wordsSource(words, 'words')], { id: 'kept', where: 'this-computer', says: '', ask: async () => '{}' } as any), a = after.afterReading(got, words), said: any = {}
  let given: any = null
  const list = reviewPanel({ read: a.read, sides: a.sides, left: a.left, place: after.place, after, was: WAS, said, sectors: [{ id: 'personal', label: 'Repairs' }], currencies: ['EUR'], exam: [], say: SAY, ask: async (t: string, _: string, unit: any = 'money_month') => readAnswer(t, unit, NaN, 'en', 'EUR'), accept: async (x: any) => { given = x; return null }, back() {} }), panel = new Node_(); panel.append(...list.nodes)
  const pick = (id: string, v: string) => { assert.ok(all(nodes[id], n => n.tag === 'option').some(o => o.value === v), `${v} is not in the list of ${id}: ${nodes[id].textContent}`); nodes[id].value = v; nodes[id].on.change({ target: { value: v } }) }
  if (!a.read.draft.cash && !picks.some(([, as]) => as === 'cash')) { nodes.r_cash.value = 'none'; nodes.r_cash.on.input({ target: nodes.r_cash }) }
  const item = (figure: string) => a.left.find((x: any) => x.figure.startsWith(figure))
  nodes.r_sector.value = 'personal'; nodes.r_sector.on.change({ target: { value: 'personal' } }); nodes.r_currency.value = 'EUR'; nodes.r_currency.on.change({ target: { value: 'EUR' } })
  for (const [f, as, period, name] of picks) { const x = item(f); assert.ok(x, `${f} is not among the ones without a place`); pick('r_' + x.id, as); if (name) { const box = all(panel, n => n['aria-label'] === `Name for ${x.figure}`)[0]; box.value = name; box.on.input({ target: { value: name } }) } if (period) pick(`r_${x.id}_every`, period) }
  return { list, item, panel, run: async () => { await list.use(); return given }, sales: () => nodes.r_sales.value as string, value: (figure: string) => nodes['r_' + item(figure).id].value }
}
const here = { skip: !existsSync(new URL('model/src/after.js', root)) }
test('N1 a yearly figure that is placed from the list goes in as yearly, and one without a period is asked', here, async () => {
  const words = 'I groom dogs, three of us. Last year we billed 186,000 euros. Wages come to 5,400 with everything. The rent was 12,000 last year.'
  const p = await placed(words, [['186,000', 'sales'], ['5,400', 'payroll', 'month'], ['12,000', 'rent']]), g = await p.run()
  assert.match(p.sales(), /^186,000.* a year$/); assert.equal(Math.round(g.answers.sales.v), 15500)
  const { company } = buildCompany(g.read.draft, { sectors: sectors as any, answers: g.answers, read: g.read } as any); assert.equal(Math.round(company.rent_month), 1000); assert.equal(Math.round(company.payroll_month), 5400)
  // nothing goes in as monthly because nobody said it
  const open = await placed(words, [['186,000', 'sales'], ['5,400', 'payroll']]); assert.match(open.list.missing(), /whether the 5,400 is of a month or of a year/); assert.equal(await open.run(), null)
})
test('K4 the days of a customer that is placed from the list can go to that customer', here, async () => {
  const words = 'Fazemos próteses. Vendemos 38.000 euros por mês. A Sorriso compra 40% e paga a 75 dias.', p = await placed(words, [['40%', 'customer', undefined, 'Sorriso']]), days = p.item('75'); assert.ok(days, 'the 75 days have no place yet')
  const choice = all(nodes['r_' + days.id], n => n.tag === 'option').find(o => /Sorriso/.test(o.textContent)); assert.ok(choice, 'when Sorriso pays me: ' + nodes['r_' + days.id].textContent)
  nodes['r_' + days.id].value = choice.value; nodes['r_' + days.id].on.change({ target: { value: choice.value } }); nodes.r_sales.value = '38,000 a month'; nodes.r_sales.on.input({ target: nodes.r_sales }); const g = await p.run()
  assert.ok(g, p.list.missing()); assert.equal(g.read.draft.customers.find((k: any) => /Sorriso/.test(k.name)).pays_in.v, 75)
})
test('two figures that go to the same line add up, each with its words', here, async () => {
  const built = (g: any) => buildCompany(g.read.draft, { sectors: sectors as any, answers: g.answers, read: g.read } as any)
  // the accountant's courier: 4,100 a month and 12,000 a year, both «my other bills»
  const bills = await placed('We are couriers. We bill 62,000 a month. Insurance, phones and software add 4,100. Every year we replace one van, about 12,000.', [['62,000', 'sales'], ['4,100', 'other_fixed', 'month'], ['12,000', 'other_fixed', 'year']]), g = await bills.run(), b = built(g)
  assert.equal(Math.round(b.company.other_fixed_month), 5100, '4,100 + 12,000 / 12'); assert.match(b.origins.other_fixed_month.quote, /4,100.*» \+ «.*12,000/, 'with the words of both')
  // the van has its own line: a year of machines and vehicles, and not a bill on top of our guess
  const van = await (await placed('We are couriers. We bill 62,000 a month. Insurance, phones and software add 4,100. Every year we replace one van, about 12,000.', [['62,000', 'sales'], ['4,100', 'other_fixed', 'month'], ['12,000', 'equipment', 'year']])).run(), v = built(van)
  assert.equal(v.context.equipment_year, 12000); assert.equal(Math.round(v.company.other_fixed_month), 4100); assert.match(JSON.stringify(v.origins['context.equipment_year']), /we replace one van/)
  // one customer who buys two things, and two customers without a name
  const words = 'We bake. We sell 40,000 a month. The hotel takes 9,000 of bread. Then 3,000 more of cakes. Someone buys 2,000.', same = await (await placed(words, [['40,000', 'sales'], ['9,000', 'customer', 'month', 'The hotel'], ['3,000', 'customer', 'month', 'the Hotel'], ['2,000', 'cash']])).run()
  assert.deepEqual(same.read.draft.customers.map((k: any) => [k.name, k.amount.v]), [['The hotel', 12000]]); assert.match(same.read.draft.customers[0].amount.quote, /bread.*» \+ «.*cakes/)
  const flour = await (await placed(words, [['40,000', 'sales'], ['9,000', 'supplier', 'month', 'Mill'], ['3,000', 'supplier', 'year', 'mill']])).run(); assert.equal(flour.read.draft.suppliers[0].amount.v, 9250); assert.equal(flour.read.draft.suppliers.length, 1)
  const loans = await (await placed(words, [['40,000', 'sales'], ['9,000', 'loan', 'month', 'Bank'], ['3,000', 'loan', 'month', 'Bank']])).run(); assert.deepEqual(loans.read.draft.loans.map((l: any) => l.payment.v), [9000, 3000], 'two loans are two loans')
  const bank = await (await placed(words, [['40,000', 'sales'], ['9,000', 'line.limit'], ['3,000', 'line.limit'], ['2,000', 'cash']])).run(); assert.equal(bank.read.draft.line.limit.v, 12000); assert.equal(bank.read.draft.cash.v, 2000)
  const sold = await placed(words, [['40,000', 'sales'], ['9,000', 'sales', 'month'], ['3,000', 'sales', 'year']]); assert.match(sold.sales(), /^49250 a month$/); assert.equal(Math.round((await sold.run()).answers.sales.v), 49250)
  // of the days of one customer only one figure can be true: it is asked which
  const days = await placed('We sell 40,000 a month. The hotel buys 40% and pays in 30 days. Lately in 75 days.', [['40,000', 'sales'], ['40%', 'customer', undefined, 'The hotel']]), to = all(nodes['r_' + days.item('30').id], n => n.tag === 'option').find(o => /hotel/i.test(o.textContent)).value
  for (const f of ['30', '75']) { const id = 'r_' + days.item(f).id; nodes[id].value = to; nodes[id].on.change({ target: { value: to } }) }
  assert.match(days.list.missing(), /which of two figures is the right one/); assert.equal(await days.run(), null)
})
test('a line that was read already can take another figure on top, and one that was taken out does not come back', here, async () => {
  const { placeAll } = await load('review.js'), { place } = await import(new URL('model/src/after.js', root).href)
  const read_ = { draft: { customers: [], suppliers: [], channels: [], loans: [], other_fixed: money(1000, 'phones, 1,000 a month') }, evidence: { other_fixed: { source: 'words', start: 0, end: 1 } } }, left = [{ id: 'left.0', figure: '12,000', sentence: 'a van, 12,000 a year', kind: 'money', v: 12000, period: 'year' }], to = { 'left.0': { as: 'other_fixed', period: 'year' } }
  const on = placeAll(read_, left, to, place, 40000, {}).read.draft.other_fixed; assert.equal(on.v, 2000); assert.equal(on.quote, 'phones, 1,000 a month» + «a van, 12,000 a year')
  const out = placeAll(read_, left, to, place, 40000, { other_fixed: { out: true } }); assert.deepEqual(out.read.draft.other_fixed, { v: 12000, unit: 'year', quote: 'a van, 12,000 a year' }); assert.equal(out.lines.other_fixed.out, false); assert.equal(read_.draft.other_fixed.v, 1000, 'the reading itself is not touched')
})
test('a second customer that buys a lot goes in the short form, and it can leave', async () => {
  const base = { currency: 'GBP', sales: 95000, share: 55, pays: 60, inputs: 38, payroll: 29000 }
  const one = (await form({ ...base, customers_pay_days: 45 })).company, two = (await form({ ...base, share2: 45, pays2: 45, wages2: 20, customers_pay_days: 10 })).company
  assert.deepEqual(one.customers.map((k: any) => Boolean(k.crowd)), [false, true]); assert.deepEqual(two.customers.map((k: any) => [k.name, Boolean(k.crowd), Math.round(k.share * 100), k.pays_in_days]), [['The largest customer', false, 55, 60], ['The second customer', false, 45, 45]]); assert.equal(two.customers[1].payroll_share, .2)
  const three = (await form({ ...base, share2: 20, pays2: -30, customers_pay_days: -7 })).company; assert.deepEqual(three.customers.map((k: any) => k.pays_in_days), [60, -30, -7])
  for (const [more, why] of [[{ share2: 60 }, /buys more: write it above/], [{ share: '', pays: '', share2: 20 }, /largest one, above/], [{ share: 60, share2: 45 }, /more than everything you sell/], [{ pays2: 30 }, /How much does it buy/]] as [any, RegExp][]) { const r = await form({ ...base, ...more }); assert.equal(r.company, null, JSON.stringify(more)); assert.match(r.why, why) }
  await form({ currency: 'GBP', sales: 1000 })                                // the boxes are left empty for the next test
})
test('«pay by card on the day» is read by code, and what is not sure of whom it is stays in the list', here, async () => {
  const after = await import(new URL('model/src/after.js', root).href), got = async (words: string) => own.atOnce(words, after.afterReading(await read([wordsSource(words, 'words')], { id: 'kept', where: 'this-computer', says: '', ask: async () => '{}' } as any), words), after)
  const a = await got('We bill 62,000 a month. The rest are small local shops that pay by card on the day. We pay the garage after two weeks.')
  assert.deepEqual(a.read.draft.small_customers.pays_in, { v: 0, unit: 'days', quote: 'The rest are small local shops that pay by card on the day.' }); assert.ok(a.read.evidence['small_customers.pays_in'], 'and it is marked in the words'); assert.ok(!a.left.some((x: any) => /card|day$/.test(x.figure)))
  const es = await got('Vendemos 20.000 al mes. El resto son familias que pagan con tarjeta.'); assert.equal(es.read.draft.small_customers.pays_in.v, 0)
  // whose it is cannot be told: it is not lost, and nothing is written for anybody
  const b = await got('We bill 62,000 a month. The hotel pays by card.'); assert.equal(b.read.draft.small_customers?.pays_in, undefined); const x = b.left.find((x: any) => x.figure === 'by card'); assert.ok(x, 'it is in the list'); assert.ok(x.places.some(([v]: any) => v === 'small_customers.pays_in'))
  const c = await got('We bill 62,000 a month. We pay the rest of our suppliers by card.'); assert.equal(c.read.draft.small_customers?.pays_in, undefined); assert.ok(c.left.some((x: any) => x.figure === 'by card'))
  const d = await got('We bill 62,000 a month. We sell shoes over the counter. We have a card machine.'); assert.ok(!d.left.some((x: any) => /counter|card/.test(x.figure)), 'nobody pays there')
})
test('how often a blow comes agrees with how often it came', async () => {
  const { oftenSays, helpSays, remedySays } = await load('says.js'), core = await import(new URL('core/src/index.ts', root).href), sales = core.loadSales(readFileSync(new URL('data/sales/library.json', root), 'utf8')), e = json('data/examples/transport.json'), result = core.runNow(e.company, e.context, { years: 2000, sales }), app = { result }
  for (const [i, b] of result.library.entries()) {
    const { short, text } = oftenSays(app, b), came = result.counts.came[i], alone = 2000 * (1 - Math.exp(-b.per_year)), hard = result.blows.sets.find((x: any) => x.blows.length === 1 && x.blows[0] === i)
    if (came > 1.15 * alone) assert.match(text, new RegExp(`By itself it comes .* it came in ${came.toLocaleString('en-US')}, because`), b.name); else assert.doesNotMatch(text, /By itself/, b.name)
    if (hard && hard.came_as_hard === 0) assert.doesNotMatch(`${short} ${text}`, /One this strong: about once/, `${b.name}: none of the years is as strong as this one`)
  }
  assert.match(helpSays({ protection: 'supplier_terms', what: 'to pay 15 days later: £11,800 stays with you once', price: 96, text: 'What there is for this: longer payment terms with suppliers. Once in place, in about 30 days, that year gets through on every date we tried, short of up to £7,040 on some days and never ten in a row. £96 in the first year.' }), /^longer payment terms with suppliers, 15 days more\. .* On the worst of those dates it is still short on some days, up to £7,040, and never ten in a row\. About £96 in the first year, for the days beyond the usual term\.$/)
  assert.match(helpSays({ protection: 'supplier_terms', what: 'to pay 7 days later: £5,000 stays with you once', price: 0, text: 'What there is for this: longer payment terms with suppliers. Once in place, in about 30 days, that year gets through on every date we tried. It has no price of its own.' }), /7 days more\. .* It costs nothing: still inside the usual term\.$/)
  const tight = { currency: 'USD', loans: [{ payment_month: 3900, months_left: 60, balance: 200000 }] }; assert.equal(remedySays(tight, { gap_month: 7600 }, { id: 'longer_loan', text: 'x', enough: true, amount: 0 }).enough, false)
})
test('B22 what the owner denies is not asked, and a debt beside a line is not a denial', () => {
  for (const yes of ['Vendemos pan. No tengo línea de crédito.', 'We have no overdraft.', 'We do not have a credit line and no loans.', 'Sin sobregiro ni préstamos.', 'Não temos linha de crédito.', "Nous n'avons pas de ligne de crédit.", 'Wir haben keinen Kreditrahmen.']) assert.ok(own.noLine(yes), yes)
  for (const no of ['We have no debt and a credit line of 5,000.', 'Tenemos una línea de crédito de 9.000 y no la usamos.', 'Our overdraft is 10,000.', 'No vendemos los domingos.']) assert.equal(own.noLine(no), '', no)
})
test('K4 a reading that placed few of the figures says so on top', async () => {
  const { reviewPanel } = await load('review.js'), left = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `left.${i}`, figure: String(1000 + i), sentence: 'x', kind: 'money', period: null, places: [['', 'It is…'], ['cash', 'cash']] }))
  const text = (n: number) => { const p = new Node_(); p.append(...reviewPanel({ read: { ...seen(), draft: { ...seen().draft, customers: [], loans: [], payroll: undefined } }, left: left(n), sectors: [], currencies: ['CAD'], exam: [], say: { sales: '?', loan: '?', who: '?', sector: '?' }, ask: async () => null, accept: async () => null, back() {}, toForm() {} }).nodes); return p.textContent }
  assert.match(text(6), /It placed few of your figures: 6 are without a place\. This reading went badly, and the short form is safer/); assert.doesNotMatch(text(2), /went badly/)
})

// ---- what the judge of version 6 found: the net after the reader -----------------------------------------------------------------------------------

/** What the small reader did with «We have 9,000 in the bank and an overdraft of 5,000»: the money of the bank went to the credit line, as used. */
const misread = (words: string, cash: string, limit: string | null) => { const v = (q: string) => +q.replace(/[^\d]/g, ''), of = (q: string) => ({ v: v(q), unit: 'money', quote: q }); return { by: 'browser', lang: 'en', orders: [], unused: [], refused: [], mentioned: [], conflicts: [], doubts: [], draft: { customers: [], suppliers: [], loans: [], channels: [], existing_protections: [], payroll: { v: 14000, unit: 'month', quote: '14,000' }, line: { ...(limit && { limit: of(limit) }), drawn: of(cash) } },
  evidence: { 'line.drawn': { source: 'words', start: words.indexOf(cash), end: words.indexOf(cash) + cash.length, number: cash, quote: cash, how: 'digits' } } } }
test('J1 money in the bank that was read as credit already used is put before its owner, and nothing runs until it is answered', async () => {
  const { reviewPanel } = await load('review.js')
  for (const [words, cash, limit] of [['We are a small bakery in Leeds. We sell about 42,000 pounds a month. Wages are 14,000. We have 9,000 in the bank and an overdraft of 5,000.', '9,000', '5,000'], ['We are a small bakery. Sales are £42,000 a month, wages 14,000. There is 9,000 in our account and the overdraft is 5,000.', '9,000', '5,000'],
    ['I run a bakery. We sell 42,000 pounds a month and pay 14,000 in wages. Cash in the bank: 9,000. Overdraft limit: 5,000.', '9,000', '5,000'], ['We run a bakery that sells 42,000 pounds a month. 14,000 go in wages. The bank has 9,000 of ours and lets us go 5,000 under.', '9,000', null]] as [string, string, string | null][]) {
    const open = (said: any = {}) => { let given: any = null; const read = misread(words, cash, limit), list = reviewPanel({ read, words, said, sectors: Object.entries(sectors.sectors ?? sectors).map(([id, s]: any) => ({ id, label: s.label })), currencies: ['EUR', 'GBP', 'USD'], exam: [], say: { sales: '?', loan: '?', who: '?', sector: '?' }, ask: async (t: string, _: string, unit: any = 'money_month') => readAnswer(t, unit, NaN, 'en', 'GBP'), accept: async (x: any) => { given = x; return null }, back() {} }), panel = new Node_(); panel.append(...list.nodes); return { list, panel, run: async () => { await list.use(); return given } } }
    let p = open()
    // the trade and the currency are in the words: they are proposed, and nothing is chosen until one click
    assert.equal(nodes.r_sector.value, ''); assert.equal(nodes.r_currency.value, ''); assert.match(nodes.r_sectorYes.textContent, /bakeries.*you wrote «bakery»/); assert.match(nodes.r_currencyYes.textContent, /Use GBP: you wrote «(?:pounds|£)»/)
    nodes.r_sectorYes.on.click({ preventDefault() {} }); nodes.r_currencyYes.on.click({ preventDefault() {} }); assert.equal(nodes.r_sector.value, 'food'); assert.equal(nodes.r_currency.value, 'GBP')
    nodes.r_sales.value = '42,000'; nodes.r_sales.on.input({ target: nodes.r_sales })
    assert.match(p.panel.textContent, /9,000: is it money in the bank, or credit already used\?/); assert.match(p.list.missing(), /what the 9,000 is/); assert.equal(await p.run(), null, 'it does not run')
    nodes.r_bank.on.click(); assert.equal(nodes.r_cashRow.hidden, true); assert.equal(p.list.missing(), ''); let g = await p.run(); assert.equal(g.read.draft.cash.v, 9000); assert.equal(g.read.draft.line.drawn, undefined); assert.equal(g.read.evidence.cash.number, '9,000', 'with its own words')
    let { company } = buildCompany(g.read.draft, { sectors: sectors as any, answers: g.answers, read: g.read } as any); assert.equal(company.cash, 9000); assert.equal(company.line.drawn, 0)
    // or it was credit: then its limit is larger, and the money in the bank is asked, never guessed
    p = open(); for (const [id, v] of [['r_sector', 'food'], ['r_currency', 'GBP']]) { nodes[id].value = v; nodes[id].on.change({ target: { value: v } }) } nodes.r_sales.value = '42,000'; nodes.r_sales.on.input({ target: nodes.r_sales }); nodes.r_used.on.click()
    assert.match(p.list.missing(), /the limit of the credit line and the money in the bank/); nodes.r_limit.value = '6,000'; nodes.r_limit.on.input({ target: nodes.r_limit }); nodes.r_cash.value = '0'; nodes.r_cash.on.input({ target: nodes.r_cash }); assert.equal(await p.run(), null); assert.match(p.panel.textContent, /It has to be 9,000 or more/)
    nodes.r_limit.value = '12,000'; nodes.r_limit.on.input({ target: nodes.r_limit }); g = await p.run(); assert.equal(g.read.draft.line.limit.v, 12000); assert.equal(g.read.draft.line.drawn.v, 9000); assert.equal(g.answers.cash.v, 0)
  }
})
test('J1 what a business says of itself is proposed, and not what it says of its customers', async () => {
  const { selfSaid } = await load('review.js'), all_ = Object.keys(sectors.sectors ?? sectors).map(id => ({ id })), of = (t: string) => selfSaid(t, all_, ['EUR', 'GBP', 'USD', 'CAD'])
  assert.equal(of('We are a small bakery in Leeds. A hotel group buys 40%.').trade.id, 'food'); assert.equal(of('We are a print shop. We sell to two hotels.').trade.id, 'manufacturing'); assert.equal(of('I run a coffee shop in Porto, all in euros.').trade.id, 'food'); assert.equal(of('I run a coffee shop in Porto, all in euros.').coin.id, 'EUR')
  for (const none of ['A hotel buys half of what we sell.', 'We sell 42,000 a month.', 'We are nine people.', 'We are a hotel with a restaurant.']) assert.equal(of(none).trade, null, none)
  for (const none of ['We sell $42,000 a month.', 'We sell 42,000.', 'We sell in pounds and in euros.']) assert.equal(of(none).coin, null, none)
})
test('O12 «none» means none in the form, as its help says', async () => {
  await own.open(app, 'form'); const f = (k: string, v: string) => nodes['f_' + k].on.input({ target: { value: v } }); nodes.f_currency.on.change({ target: { value: 'EUR' } }); f('sales', '38,000'); f('line_limit', 'none'); f('loan_payment', 'None.'); f('cash', '12,000')
  assert.ok(await app.submit(false) !== false); assert.equal(problem(), ''); f('sales', 'none'); await app.submit(false); assert.match(problem(), /cannot be read as a number|needed/); f('sales', '')
})
