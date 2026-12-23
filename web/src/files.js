// Files are read here, in the browser: CSV, XLSX and plain text. Nothing is sent anywhere. The result is a table of text cells.
// What a person hid in a workbook (sheets, rows, columns, cells) is not read: it is counted, and the page says so. What does not fit is counted too: nothing
// is left out in silence.

import { currenciesIn, isPercent, plain, readNumber } from './numbers.js'

const MOST = { bytes: 8e6, unpacked: 40e6, rows: 3000, columns: 60, sheets: 8, letters: 200_000 }
export class FileProblem extends Error {}
const nothing = () => ({ sheets: 0, rows: 0, columns: 0, cells: 0 })

/** { name, kind: 'table', sheets: [{ name, rows }], hidden, cut, unsolved } or { name, kind: 'words', text }. `hidden` and `cut` count what was not read. */
export async function readFile(file) {
  if (file.size > MOST.bytes) throw new FileProblem('That file is larger than 8 MB. Leave only the sheet with the figures.')
  const bytes = new Uint8Array(await file.arrayBuffer()), name = file.name.slice(0, 80)
  if (bytes.length === 0) throw new FileProblem('That file is empty.')
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const book = await readXlsx(bytes)
    if (!book.sheets.length) throw new FileProblem(anything(book.hidden) ? `No figures were found in what can be seen of that file. ${hiddenWords(book.hidden)}` : 'No sheet with figures was found in that file.')
    return { name, kind: 'table', ...book }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new FileProblem('That is the old Excel format. Save it as .xlsx or .csv and try again.')
  if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new FileProblem('PDF files cannot be read here. Copy its text and paste it in «Your words».')
  const text = decode(bytes)
  if (/[\x00-\x08\x0e-\x1f]/.test(text.slice(0, 4000))) throw new FileProblem('That file is not a table or a text.')
  if (/\.(csv|tsv)$/i.test(name) || looksLikeTable(text)) { const { rows, cut } = readTable(text); return { name, kind: 'table', sheets: [{ name, rows }], hidden: nothing(), cut, unsolved: 0 } }
  if (text.length > MOST.letters) throw new FileProblem('That text is too long. Leave only the part about the company.')
  return { name, kind: 'words', text }
}
const anything = o => Object.values(o).some(n => n > 0)
const several = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
const together = o => { const parts = [[o.sheets, 'sheet'], [o.rows, 'row'], [o.columns, 'column'], [o.cells, 'cell']].filter(([n]) => n > 0).map(([n, one]) => several(n, one)); return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] }
/** What the page says of what was hidden, or '' when nothing was. */
export const hiddenWords = hidden => (hidden && anything(hidden) ? `Hidden in the file, so not read and never sent: ${together(hidden)}. If they matter, show them in Excel and save it again.` : '')
/** And of what did not fit. */
export const cutWords = cut => (cut && anything(cut) ? `This file is larger than what is read here: ${together(cut)} at the end were left out.` : '')

function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}

// ---- CSV ---------------------------------------------------------------------------------------------------------------

const separators = [';', '\t', '|', ',']
/** Text in records and cells. Quotes protect separators and line ends; a line ends with CR, LF or both. `null` = a quote that never closes. */
function records(text, by, { most = Infinity, quotes = true } = {}) {
  const rows = []
  let row = [], cell = '', quoted = false
  const end = () => { row.push(cell.trim()); rows.push(row); row = []; cell = '' }
  for (let i = 0; i < text.length && rows.length < most; i++) {
    const ch = text[i]
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false; else cell += ch }
    else if (quotes && ch === '"' && !cell.trim()) { quoted = true; cell = '' }
    else if (ch === by) { row.push(cell.trim()); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; end() }
    else cell += ch
  }
  if (quoted) return null
  if (rows.length < most && (cell || row.length)) end()
  return rows
}
/** The separator with which most records have the same number of cells, and more than one. */
function separatorOf(text) {
  const head = text.slice(0, 60_000), score = by => {
    const rows = (records(head, by, { most: 60 }) ?? records(head, by, { most: 60, quotes: false })).filter(r => r.some(Boolean)), times = new Map()
    for (const r of rows) times.set(r.length, (times.get(r.length) ?? 0) + 1)
    const [cells, n] = [...times].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? [1, 0]
    return { by, cells, even: cells > 1 ? n / rows.length : 0 }
  }
  const best = separators.map(score).sort((a, b) => b.even - a.even || b.cells - a.cells)[0]
  return best.even ? best : { ...best, by: ',' }
}
function looksLikeTable(text) { const { even } = separatorOf(text.replace(/^\ufeff/, '')); return even > .8 && text.split(/\r\n|\r|\n/).filter(l => l.trim()).length > 2 }

/** The rows of a CSV and how much of it did not fit. */
export function readTable(text) {
  let clean = text.replace(/^\ufeff/, ''), by = null
  const said = /^sep=(.)(?:\r\n|\r|\n)/i.exec(clean)                 // a line that Excel writes for itself: it is not a row
  if (said) { by = said[1]; clean = clean.slice(said[0].length) }
  by ??= separatorOf(clean).by
  const all = records(clean, by) ?? records(clean, by, { quotes: false }), cut = nothing()
  cut.rows = all.slice(MOST.rows).filter(r => r.some(Boolean)).length
  cut.columns = Math.max(0, all.reduce((n, r) => Math.max(n, r.findLastIndex(Boolean) + 1), 0) - MOST.columns)
  return { rows: all.slice(0, MOST.rows).map(r => (r.some(Boolean) ? r.slice(0, MOST.columns) : [])), cut }      // an empty row keeps its place: cells are quoted by it
}
export const readCsv = text => readTable(text).rows
export const toCsv = rows => rows.map(r => r.map(c => (/[",;|\t\r\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(',')).join('\n')

// ---- XLSX: a zip with sheets in XML ------------------------------------------------------------------------------

async function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new FileProblem('That file is damaged: it cannot be opened.')
  const files = new Map()
  let at = view.getUint32(end + 16, true)
  for (let k = view.getUint16(end + 10, true); k > 0 && at + 46 <= bytes.length; k--) {
    const long = view.getUint16(at + 28, true), name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + long))
    files.set(name, { method: view.getUint16(at + 10, true), packed: view.getUint32(at + 20, true), size: view.getUint32(at + 24, true), start: view.getUint32(at + 42, true) })
    at += 46 + long + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  let spent = 0
  return {
    names: [...files.keys()],
    async text(name) {
      const f = files.get(name)
      if (!f) return null
      const from = f.start + 30 + view.getUint16(f.start + 26, true) + view.getUint16(f.start + 28, true), data = bytes.subarray(from, from + f.packed)
      if (f.method === 0) return new TextDecoder().decode(data)
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        spent += value.length
        if (spent > MOST.unpacked) { reader.cancel(); throw new FileProblem('That file is too large once opened. Leave only the sheet with the figures.') }
        parts.push(value)
      }
      return new Blob(parts).text()
    }
  }
}
const xml = text => new DOMParser().parseFromString(text, 'application/xml')
const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)]

/** The sign of money of a number format: «#,##0 [$€-407]» shows euros, and a figure without its sign could be taken for another currency. */
const coinOf = code => { const m = /\[\$([^\]-]+)(?:-[^\]]*)?\]/.exec(code) ?? /"([^"]*)"/.exec(code), text = m?.[1].trim() ?? /[€£¥₹₦₱₩₫₺]/.exec(code)?.[0] ?? ''; return currenciesIn(text)?.length ? text : '' }
const off = v => v === '1' || v === 'true'

async function readXlsx(bytes) {
  const zip = await unzip(bytes), book = await zip.text('xl/workbook.xml')
  if (!book) throw new FileProblem('That is not an Excel file.')
  const links = new Map(all(xml(await zip.text('xl/_rels/workbook.xml.rels') ?? '<r/>'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/')]))
  const words = all(xml(await zip.text('xl/sharedStrings.xml') ?? '<r/>'), 'si').map(si => all(si, 't').filter(t => t.parentNode?.localName !== 'rPh').map(t => t.textContent).join(''))
  const styles = xml(await zip.text('xl/styles.xml') ?? '<r/>'), own = new Map(all(styles, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode') ?? '']))
  const kinds = all(all(styles, 'cellXfs')[0] ?? styles, 'xf').map(x => {
    const id = x.getAttribute('numFmtId'), code = own.get(id) ?? '', bare = code.replace(/"[^"]*"|\[[^\]]*\]/g, '')
    return { date: (+id >= 14 && +id <= 22) || /[ymd]{2}/i.test(bare), percent: +id === 9 || +id === 10 || /%/.test(bare), coin: coinOf(code), silent: /^;;;/.test(code.trim()) }
  })
  const old = off(all(xml(book), 'workbookPr')[0]?.getAttribute('date1904') ?? '') ? 1462 : 0       // the calendar of the first Macs
  const sheets = [], hidden = nothing(), cut = nothing()
  let unsolved = 0
  const seen = all(xml(book), 'sheet').filter(s => { const shown = !/hidden/i.test(s.getAttribute('state') ?? ''); if (!shown) hidden.sheets++; return shown })       // «hidden» and «veryHidden»: not even opened
  cut.sheets = Math.max(0, seen.length - MOST.sheets)
  for (const s of seen.slice(0, MOST.sheets)) {
    const id = [...s.attributes].find(a => a.localName === 'id')?.value, text = await zip.text(links.get(id) ?? '')
    if (!text) continue
    const page = xml(text), rows = [], dark = all(page, 'col').filter(c => off(c.getAttribute('hidden')) || c.getAttribute('width') === '0').map(c => [+c.getAttribute('min') - 1, +c.getAttribute('max') - 1]), dropped = new Set(), far = new Set()
    for (const r of all(page, 'row')) {
      const row = [], place = +r.getAttribute('r') - 1, at = place >= 0 ? place : rows.length
      if (off(r.getAttribute('hidden')) || r.getAttribute('ht') === '0') { if (all(r, 'v').length || all(r, 'is').length) hidden.rows++; continue }
      if (at >= MOST.rows) { if (all(r, 'v').length || all(r, 'is').length) cut.rows++; continue }
      for (const c of all(r, 'c')) {
        const letters = /^[A-Z]+/.exec(c.getAttribute('r') ?? '')?.[0], column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : row.length
        const type = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? '', style = kinds[+c.getAttribute('s')] ?? {}, full = v !== '' || type === 'inlineStr'
        if (dark.some(([a, b]) => column >= a && column <= b)) { if (full) dropped.add(column); continue }
        if (column >= MOST.columns) { if (full) far.add(column); continue }
        if (style.silent && full) { hidden.cells++; continue }                                   // «;;;»: a cell written so that nobody sees it
        if (!full && all(c, 'f').length) unsolved++
        while (row.length < column) row.push('')
        row[column] = type === 's' ? words[+v] ?? '' : type === 'inlineStr' ? all(c, 't').filter(t => t.parentNode?.localName !== 'rPh').map(t => t.textContent).join('') : type === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : type === 'str' || type === 'e' || type === 'd' || !full ? v
          : style.date ? new Date(Math.round((+v + old - 25569) * 864e5)).toISOString().slice(0, 10) : style.percent ? +(v * 100).toFixed(4) + '%' : (style.coin ? style.coin + ' ' : '') + String(+(+v).toPrecision(12))
      }
      while (rows.length < at) rows.push([])
      rows.push(row.map(x => String(x).trim()))
    }
    hidden.columns += dropped.size; cut.columns += far.size
    if (rows.some(r => r.some(x => /\d/.test(x)))) sheets.push({ name: s.getAttribute('name') ?? 'Sheet', rows })
  }
  return { sheets, hidden, cut, unsolved }
}

/** The rows that are not empty, for a reader that skips the others, and how to find again the cell of the file. */
export function squeeze(rows) {
  const places = rows.map((r, i) => (r.some(Boolean) ? i : -1)).filter(i => i >= 0)
  return { rows: places.map(i => rows[i]), cellOf: cell => cell.replace(/\d+$/, n => String((places[+n - 1] ?? +n - 1) + 1)) }
}

// ---- a table read without any AI: rows that say what they are, and a column of monthly sales ---------------------------
// Every row that is recognised is shown to the person with its meaning, its period and its cell before it is used. What can mean two things is asked: it is
// shown without a tick.

const word = (list, flags = 'iu') => new RegExp(`(?<![\\p{L}])(?:${list.join('|')})(?![\\p{L}])`, flags)
/** In this order, the whole phrases first: «cost of sales» is a purchase, «sales tax» is not a sale, «loan balance» is not a payment and «cash flow» is not
 *  cash. `null` = known, and of no use here. The second list has the words that alone can mean two things. */
const LABELS = [
  ['inputs', ['costs? of (?:the )?(?:goods|sales|revenue)(?: sold)?', 'cogs', 'cost[oe]s? de (?:las )?ventas', 'custos? das? (?:vendas|mercadorias)', 'co[uû]ts? des ventes', 'wareneinsatz', 'purchases', 'supplies', 'raw materials?', 'materials?', 'stock bought', 'inputs', 'compras', 'insumos', 'materias? primas?', 'materiales', 'achats', 'einkauf']],
  ['taxes_owed', ['(?:sales tax|vat|iva|gst|tva|mwst)[^,;]*(?:payable|owed|due|por pagar|a pagar)', 'tax(?:es)? (?:payable|owed|due)', 'impuestos? por pagar']],
  ['drawn', ['(?:credit line|line of credit|overdraft|l[ií]nea de cr[eé]dito)[^,;]*(?:used|drawn|in use|usad[ao]|utilizad[ao])', '(?:used|drawn)[^,;]*(?:credit line|line of credit|overdraft)']],
  ['loan_left', ['(?:loans?|mortgage)[^,;]*(?:balance|principal|outstanding|remaining|owed|left|debt)', '(?:balance|principal|outstanding|remaining|amount)[^,;]*(?:loans?|mortgage)', '(?:bank |total |financial )?debts?', '(?:saldo|capital)[^,;]*(?:pr[eé]stamos?|cr[eé]ditos?|deudas?|empr[eé]stimos?)', '(?:pr[eé]stamos?|cr[eé]ditos?|empr[eé]stimos?)[^,;]*(?:saldo|pendiente|capital|devedor)', 'capital pendiente', 'saldo devedor', 'deudas?', 'd[ií]vidas?', 'capital restant d[uû]', 'encours', 'dettes?', 'restschuld', 'darlehen(?:ssumme|sstand)?', 'schulden']],
  [null, ['(?:sales|payroll|wage|value added|income|corporation|corporate) tax(?:es)?', 'vat', 'iva', 'gst', 'tva', 'commissions?', 'comisi[oó]n(?:es)?', 'returns?', 'refunds?', 'discounts?', 'receivables?', 'payables?', 'profit', 'margin', 'depreciation', 'utilidad', 'ganancia', 'other income', 'interest income', 'otros ingresos', 'subtotal', 'budget(?:ed)?', 'forecast', 'targets?', 'last year',
    'cash ?-?flows?', 'flujos? de (?:caja|efectivo)', 'fluxo de caixa', 'flux de tr[eé]sorerie', 'cashflow', 'cash (?:received|paid|in|out)(?! (?:the |hand|bank))', 'equity', 'patrimonio', 'assets?', 'activos?']],
  ['line', ['credit (?:line|limit)', 'line of credit', 'overdraft limit', 'l[ií]nea de cr[eé]dito', 'cupo(?: de cr[eé]dito)?', 'cheque especial', 'd[eé]couvert autoris[eé]', 'dispokredit'], ['overdraft', 'd[eé]couvert', 'sobregiro']],
  ['loan', ['(?:loans?|mortgage)(?: re)?(?: ?payments?| instal?ments?)', 'loan repayments?', 'debt service', 'cuotas?(?: del? (?:pr[eé]stamo|cr[eé]dito|banco))?', '(?:pago|pagos) del? (?:pr[eé]stamo|cr[eé]dito)', 'parcelas?(?: do empr[eé]stimo)?', 'kreditrate', 'mensualit[eé](?: du pr[eê]t)?'], ['loans?', 'mortgage', 'pr[eé]stamos?', 'empr[eé]stimos?', 'pr[eê]ts?', 'kredit']],
  ['owner', ["(?:owner|director|partner)(?:'?s'?)?(?: (?:draw(?:ings?)?|pay|salar(?:y|ies)|wages?|fees?|remuneration))", 'drawings', '(?:sueldos?|salarios?|retiros?) (?:del?|de los?) (?:due[ñn]os?|propietarios?|socios?)', 'retiros?', 'pr[oó]-?labore', 'privatentnahmen?'], ["owner(?:'?s'?)?", 'due[ñn]os?', 'socios?', 'exploitant']],
  ['payroll', ['payroll', 'wages', 'salar(?:y|ies)', '(?:staff|personnel) (?:costs?|expenses?)', '(?:gastos?|costos?) de(?:l)? personal', 'n[oó]minas?', 'sueldos', 'salarios', 'folha(?: de pagamento)?', 'sal[aá]rios', 'salaires', 'l[oö]hne', 'geh[aä]lter']],
  ['rent', ['rent', 'arriendo', 'alquiler', 'renta', 'aluguel', 'loyer', 'miete'], ['lease']],
  ['sales', ['(?:net |total |gross |weekly |daily |monthly |yearly |annual )?(?:sales|revenue|turnover)', 'ventas(?: netas)?', 'ingresos', 'facturaci[oó]n', 'vendas', 'receita', 'faturamento', "chiffre d['’]affaires", 'ventes', 'umsatz']],
  ['cash', ['cash(?: balance)?', 'bank balance', 'money in the bank', 'caja', 'efectivo', 'saldo (?:en|del?) bancos?', 'caixa', 'tr[eé]sorerie', 'kasse', 'bankguthaben']],
  ['other_fixed', ['other (?:fixed )?(?:costs?|bills|expenses)', 'utilities', 'power', 'electricity', 'insurance', 'otros gastos', 'servicios p[uú]blicos', 'outras despesas', 'autres charges', 'sonstige kosten', 'nebenkosten']]
].map(([field, sure, either = []]) => ({ field, any: word([...sure, ...either]), sure: word(sure), all: word([...sure, ...either], 'giu') }))

const PERIODS = [
  ['week', ['weekly', '(?:per|a|each) week', 'semanal(?:es)?', '(?:por|a la|cada) semana', 'hebdomadaire', 'w[oö]chentlich']], ['day', ['daily', '(?:per|a|each) day', 'diari[oa]s?', 'por d[ií]a', 'al d[ií]a', 'journalier', 't[aä]glich']],
  ['quarter', ['quarter(?:ly)?', 'trimestral(?:es)?', 'trimestre', 'trimestriel', 'quartal']], ['year', ['year(?:ly)?', 'annual(?:ly)?', 'anual(?:es)?', 'a[ñn]o', 'annuel(?:le)?', 'jahr', 'j[aä]hrlich', 'per annum', 'p\\.?a\\.?']],
  ['month', ['month(?:ly)?', 'mensual(?:es)?', 'mes', 'mensal', 'm[eê]s', 'mois', 'mensuel(?:le)?', 'monat(?:lich)?']]
].map(([period, list]) => ({ period, any: word(list), all: word(list, 'giu') }))
const periodIn = text => PERIODS.find(p => p.any.test(text ?? ''))?.period ?? null
/** Words that do not change what a row is. With any other word beside the phrase («rent received», «sales manager») the row can be something else. */
const FILL = word(['total', 'net[oa]?s?', 'nett?', 'gross', 'brut[oa]?s?', 'average', 'avg', 'mean', 'promedio', 'media', 'normal(?:es)?', 'typical', 'usual', 'current', 'actual', 'today', 'hoy', 'now', 'our', 'my', 'the', 'of', 'for', 'in', 'on', 'at', 'a', 'an', 'per', 'each', 'to', 'all', 'and', 'approx', 'about', 'company', 'business', 'empresa', 'negocio', 'del?', 'la', 'las', 'el', 'los', 'en', 'por', 'para', 'al', 'mis?', 'nuestr[oa]s?', 'd[aeou]s?', 'des', 'les?', 'du', 'im', 'der', 'die', 'das', 'f[uü]r', 'pro', 'gesamt'], 'giu')
const SPENT = word(['expenses?', 'costs?', 'payments?', 'paid', 'bills?', 'gastos?', 'costos?', 'costes?', 'pagos?', 'pagad[oa]s?', 'despesas?', 'custos?', 'charges?', 'kosten', 'staff', 'personal', 'empleados', 'premises', 'office', 'shop', 'local', 'oficina', 'bodega'], 'giu'), HELD = word(['bank', 'banco', 'account', 'cuenta', 'hand', 'balance', 'saldo', 'limit', 'l[ií]mite', 'available'], 'giu')
const FLOWS = ['payroll', 'rent', 'owner', 'loan', 'inputs', 'other_fixed'], IN_TOTAL = ['cash', 'line', 'drawn', 'taxes_owed', 'loan_left']

/** What a label says: { field, sure }, or null when it says nothing that is known. */
export function meaningOf(label) {
  const said = LABELS.find(l => l.any.test(label))
  if (!said?.field) return null
  let left = label.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(said.all, ' ')
  for (const p of PERIODS) left = left.replace(p.all, ' ')
  left = left.replace(FILL, ' ').replace(FLOWS.includes(said.field) ? SPENT : IN_TOTAL.includes(said.field) ? HELD : /(?!)/, ' ').replace(/(?<!\p{L})[A-Z]{3}(?!\p{L})/gu, w => (currenciesIn(w) ? ' ' : w))
  return { field: said.field, sure: said.sure.test(label) && !/\p{L}/u.test(left) }
}
const cellName = (r, c) => { let s = ''; for (let k = c + 1; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + (k - 1) % 26) + s; return s + (r + 1) }

/** One line per row whose label is known: { field, v, unit, cell, label, written, negative, doubt, coin, others }. `v` keeps its sign, except in what is paid, where a minus is
 *  the way of writing that money goes out. `doubt` = what the person has to settle, and until then the row is not used:
 *  sign (it has a minus and cannot have one) · flow (paid each month, or owed in all?) · meaning (another word in the label) · ratio (a percentage with a minus) · several (more
 *  than one figure in the row) · period (nothing says for how long: a month is supposed, and said). `others` = the figures of the row, to choose. */
export function readLabels(rows, number = readNumber) {
  const out = [], above = (r, k) => { for (let i = r - 1; i >= 0; i--) { const x = rows[i][k] ?? ''; if (/\p{L}{2}/u.test(x) && Number.isNaN(number(x))) return x; if (/^(?:19|20)\d\d$/.test(x)) return x } return '' }   // the nearest heading of that column: a title over the table is not one
  rows.forEach((row, r) => {
    const label = row.findIndex(c => /\p{L}{3}/u.test(c)), places = label < 0 ? [] : row.map((c, k) => k).filter(k => k > label && row[k] !== '' && !Number.isNaN(number(row[k])))
    if (!places.length) return
    const said = meaningOf(row[label])
    if (!said) return
    const { field, sure } = said, heading = k => above(r, k), flow = !IN_TOTAL.includes(field)
    const figure = k => {
      const written = row[k], raw = number(written), percent = isPercent(written), spoken = periodIn(row[label]) ?? periodIn(heading(k)) ?? (k === places[0] ? periodIn(row.slice(places.at(-1) + 1).join(' ')) : null)
      const unit = percent ? 'percent' : !flow ? 'money' : spoken ?? 'month'
      return { v: FLOWS.includes(field) ? Math.abs(raw) : raw, unit, cell: cellName(r, k), written, negative: raw < 0, heading: heading(k), coin: currenciesIn(written) ?? currenciesIn(/\(([^)]*)\)/.exec(row[label])?.[1] ?? '') ?? currenciesIn(heading(k)) ?? null, spoken: Boolean(spoken) }
    }
    const figures = places.map(figure), told = figures.filter(f => f.spoken), one = told.length === 1 || (told.length > 1 && periodIn(row[label]) === null) ? told[0] : figures[0], { spoken, ...chosen } = one
    if (chosen.unit === 'percent' && !FLOWS.includes(field)) return                              // «sales growth 5%» is not a sale
    const doubt = chosen.negative && !FLOWS.includes(field) ? 'sign' : field === 'loan' && !LOAN_PAID.test(row[label]) ? 'flow' : !sure ? 'meaning' : chosen.negative && chosen.unit === 'percent' ? 'ratio' : figures.length > 1 && !spoken ? 'several' : flow && !spoken && chosen.unit === 'month' ? 'period' : null
    out.push({ field, label: row[label], ...chosen, doubt, ...(figures.length > 1 && doubt !== 'sign' ? { others: figures.map(({ spoken: _, ...f }) => f) } : {}) })
  })
  return out
}
const LOAN_PAID = LABELS.find(l => l.field === 'loan').sure

// ---- months ------------------------------------------------------------------------------------------------------------

const TROUBLE = {
  few: 'Twelve months or more are needed, one figure for each.', gap: 'The months do not follow one another', dates: 'The dates beside the sales cannot be read as months, one after another.', minus: 'A month has a minus: correct it, or leave it empty if it is not known.',
  coins: 'The months are in two currencies.', figure: 'This line is not a month and its sales', year: 'It is not clear where the year ends and the sales begin: write the year with four figures.', loose: 'Write one month per line: with spaces between them it is not clear where each figure ends.'
}
/** A column of twelve months or more under a heading that says sales, oldest first: { history, trouble }. A blank is unknown; a zero is a month without sales. */
export function monthsIn(rows, number = readNumber) {
  let trouble = null
  for (let r = 0; r < Math.min(rows.length, 12); r++) for (let c = 0; c < rows[r].length; c++) {
    const said = meaningOf(rows[r][c])
    if (said?.field !== 'sales' || !said.sure) continue
    const list = [], used = []
    for (let k = r + 1; k < rows.length; k++) {
      const written = rows[k][c] ?? '', v = isPercent(written) ? NaN : number(written)
      if (!rows[k].some(Boolean) || (Number.isNaN(v) && !rows[k].some((x, j) => j !== c && whenOf(x)?.m))) { if (list.length) break; continue }
      used.push(rows[k]); list.push({ when: '', value: Number.isNaN(v) ? null : v, coin: currenciesIn(written) ?? currenciesIn(rows[r][c]) })
    }
    const dates = datesBeside(used, c)
    if (dates !== null) list.forEach((x, i) => { x.when = used[i][dates] || '?' })
    const read = months(list)
    if (read.history) return read
    if (list.length >= 6) trouble ??= read.trouble
  }
  return { history: null, trouble }
}
/** The column with the month of each row: the one that reads as months, else one with an order, else one with words, which will be said that it cannot be read. */
function datesBeside(rows, but) {
  const columns = [...new Set(rows.flatMap(r => r.map((_, j) => j)))].filter(j => j !== but && rows.some(r => r[j])), share = (j, is) => rows.filter(r => is(r[j] ?? '')).length / rows.length
  const named = columns.map(j => [j, share(j, x => whenOf(x)?.m || whenOf(x, 'month')?.m)]).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
  if (named?.[1] >= .5) return named[0]
  const order = columns.find(j => rows.every((r, i) => { const n = whenOf(r[j] ?? '')?.n; return n !== undefined && (!i || n - whenOf(rows[i - 1][j])?.n === 1) }))
  return order ?? columns.find(j => j < but && share(j, x => /\p{L}/u.test(x)) >= .5) ?? null
}
export const readHistory = (rows, number = readNumber) => monthsIn(rows, number).history

/** Twelve figures or more, pasted: one per line, with the name of the month before each one or without it: { history, trouble }. */
export function pastedMonths(text, number = readNumber) {
  const lines = String(text).split(/\r\n|\r|\n/).map(l => l.trim()).filter(Boolean)
  let pieces = lines
  if (lines.length === 1) {
    pieces = lines[0].split(/[;\t]+|,(?=\s|\D)/).map(p => p.trim()).filter(Boolean)
    if (pieces.length === 1) {
      pieces = lines[0].split(/\s+/)
      if (pieces.some((p, i) => i && /^\d{3}$/.test(p) && /^\d{1,3}$/.test(pieces[i - 1]))) return { history: null, trouble: TROUBLE.loose }      // «10 000 11 000»
    }
  } else if (lines.every(l => (l.match(/;/g) ?? []).length === 1 && l.endsWith(';'))) pieces = lines.map(l => l.slice(0, -1))
  else if (!/\p{Nd}/u.test(lines[0])) pieces = lines.slice(1)                                   // a heading
  const read = pieces.map(piece => monthAndFigure(piece.replaceAll('\t', ' '), number)), odd = read.findIndex(ways => !ways.length)
  if (odd >= 0) return { history: null, trouble: `${TROUBLE.figure}: «${pieces[odd].slice(0, 40)}».` }
  // «Jan 25 100» can be 25,100 or the 100 of January 2025: the reading in which all the months follow one another, and none when both do
  const short = months(read.map(ways => ways[0])), long = read.some(ways => ways.length > 1) ? months(read.map(ways => ways.at(-1))) : short
  return short.history && long.history && short !== long ? { history: null, trouble: TROUBLE.year } : short.history ? short : long.history ? long : short
}
export const readPasted = (text, number = readNumber) => pastedMonths(text, number).history
/** «Jan 10000», «2025-01: 9,500», «10 000». The whole piece is a figure, or a month and a figure: never the end of something. Every way of reading it, the shortest month first. */
function monthAndFigure(piece, number) {
  const good = v => !Number.isNaN(v) && !isPercent(piece), parts = piece.split(/\s*[:=]\s*|\s+/), ways = []
  if (good(number(piece))) ways.push({ when: '', value: number(piece) })
  for (let k = 1; k < parts.length && k <= 4; k++) { const when = parts.slice(0, k).join(' '), rest = parts.slice(k).join(' '); if (whenOf(when) && good(number(rest)) && !/^0\d/.test(rest)) ways.push({ when, value: number(rest) }) }
  return ways.map(w => ({ ...w, coin: currenciesIn(piece) }))
}

function months(list) {
  const no = (trouble, more = '') => ({ history: null, trouble: TROUBLE[trouble] + more })
  while (list.length && list.at(-1).value === null) list.pop()
  while (list.length && list[0].value === null) list.shift()
  if (list.length < 12) return no('few')
  if (list.some(x => x.value < 0)) return no('minus')
  const coins = list.map(x => x.coin).filter(Boolean)
  if (coins.length && !coins.reduce((a, b) => a.filter(c => b.includes(c))).length) return no('coins')
  // the same reading for every date: day first or month first, the one in which they follow one another
  let dates = null, trouble = null
  if (list.some(x => x.when)) {
    for (const order of ['day', 'month']) {
      const read = list.map(x => whenOf(x.when, order)), at = follow(read)
      if (at === true) { dates = read; trouble = null; break }
      trouble ??= typeof at === 'number' ? no('gap', `: after «${list[at - 1].when}» comes «${list[at].when}». They were not used as the sales of each month.`) : no('dates')
    }
    if (!dates) return trouble
  }
  if (dates && dates.length > 1 && dates.back) { list = list.toReversed(); dates = dates.toReversed() }
  const coin = coins.length ? coins.reduce((a, b) => a.filter(c => b.includes(c))) : null
  return { trouble: null, history: { month: dates?.at(-1).m ?? null, values: list.slice(-36).map(x => x.value), ...(coin ? { coin } : {}), ...(list.length > 36 ? { of: list.length } : {}) } }
}
/** true when each month is the one after the other (or before, all along: `back`); the place of the first that is not; null when they are not months. A year that is written has to agree. */
function follow(dates) {
  if (dates.some(d => !d)) return null
  const step = (a, b) => (((b.m ?? b.n) - (a.m ?? a.n)) % 12 + 12) % 12, numbered = dates.every(d => d.n !== undefined)
  const way = d => {
    for (let i = 1; i < dates.length; i++) if (numbered ? dates[i].n - dates[i - 1].n !== d : step(dates[i - 1], dates[i]) !== (d + 12) % 12) return i
    let last = null
    for (let i = 0; i < dates.length; i++) if (dates[i].y !== undefined) { if (last !== null && dates[i].y * 12 + dates[i].m - dates[last].y * 12 - dates[last].m !== d * (i - last)) return i; last = i }
    return true
  }
  const on = way(1), back = way(-1)
  if (on === true) return true
  if (back === true) { dates.back = true; return true }
  return Math.max(on, back)
}
const NAMES = ['jan(?:uary)?|ene(?:ro)?|janv(?:ier)?|janeiro|januar', 'feb(?:ruary|rero|ruar)?|fev(?:ereiro)?|f[eé]v(?:rier)?', 'mar(?:ch|zo|ço|s)?|mär(?:z)?|mrz', 'apr(?:il)?|abr(?:il)?|avr(?:il)?', 'may(?:o)?|mai(?:o)?', 'jun(?:e|io|ho|i)?|juin', 'jul(?:y|io|ho|i)?|juil(?:let)?', 'aug(?:ust)?|ago(?:sto)?|ao[uû]t', 'sep(?:t|tember|tiembre|tembre)?|set(?:embro)?|septiembre', 'oct(?:ober|ubre|obre)?|out(?:ubro)?|okt(?:ober)?', 'nov(?:ember|iembre|embro|embre)?', 'dec(?:ember)?|dic(?:iembre)?|dez(?:ember|embro)?|d[eé]c(?:embre)?']
const NAMED = NAMES.map(n => new RegExp(`^(?:(\\d{4}) ?)?(?:\\d{1,2}(?:st|nd|rd|th)?[ .-/]{0,2}(?:de )?)?(?:${n})\\.?(?:[ ,.'/-]*(?:de |del )?(\\d{4}|\\d{2}))?$`, 'iu'))
const year = y => (y === undefined ? {} : { y: y.length === 2 ? 2000 + +y : +y })
/** The month that a date or a name says, with its year if it has one: { m, y }. «Month 3» and «3» are only an order: { n }. null = it is not a month. */
export function whenOf(text, order = 'day') {
  const t = plain(text)
  let k = /^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?(?:[T ].*)?$/.exec(t)
  if (k) return +k[2] >= 1 && +k[2] <= 12 ? { m: +k[2], ...year(k[1]) } : null
  k = /^(\d{1,2})[-/.](\d{4})$/.exec(t)
  if (k) return +k[1] >= 1 && +k[1] <= 12 ? { m: +k[1], ...year(k[2]) } : null
  k = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(t)
  if (k) { const m = +(order === 'day' ? k[2] : k[1]), d = +(order === 'day' ? k[1] : k[2]); return m >= 1 && m <= 12 && d >= 1 && d <= 31 ? { m, ...year(k[3]) } : null }
  for (let i = 0; i < 12; i++) { const n = NAMED[i].exec(t); if (n) return { m: i + 1, ...year(n[1] ?? n[2]) } }
  k = /^(?:month|mes|m[eê]s|mois|monat|m)? ?(\d{1,2})$/i.exec(t)
  return k ? { n: +k[1] } : null
}
export const monthOf = text => whenOf(text)?.m ?? null
