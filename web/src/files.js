// Files are read here, in the browser: CSV, XLSX and plain text. Nothing is sent anywhere. The result is a table of text cells.

import { readNumber } from './numbers.js'

const MOST = { bytes: 8e6, unpacked: 40e6, rows: 3000, columns: 60 }
export class FileProblem extends Error {}

export async function readFile(file) {
  if (file.size > MOST.bytes) throw new FileProblem('That file is larger than 8 MB. Leave only the sheet with the figures.')
  const bytes = new Uint8Array(await file.arrayBuffer()), name = file.name.slice(0, 80)
  if (bytes.length === 0) throw new FileProblem('That file is empty.')
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const sheets = await readXlsx(bytes)
    if (!sheets.length) throw new FileProblem('No sheet with figures was found in that file.')
    return { name, kind: 'table', sheets }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new FileProblem('That is the old Excel format. Save it as .xlsx or .csv and try again.')
  if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new FileProblem('PDF files cannot be read here. Copy its text and paste it in «Your words».')
  const text = decode(bytes)
  if (/[\x00-\x08\x0e-\x1f]/.test(text.slice(0, 4000))) throw new FileProblem('That file is not a table or a text.')
  if (/\.(csv|tsv)$/i.test(name) || looksLikeTable(text)) return { name, kind: 'table', sheets: [{ name, rows: readCsv(text) }] }
  return { name, kind: 'words', text: text.slice(0, 20000) }
}

function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}
const separators = [';', '\t', '|', ',']
function looksLikeTable(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 6)
  return lines.length > 2 && separators.some(s => { const n = lines[0].split(s).length; return n > 1 && lines.every(l => l.split(s).length === n) })
}

export function readCsv(text) {
  const clean = text.replace(/^\ufeff/, ''), head = clean.split(/\r?\n/).find(l => l.trim()) ?? ''
  const by = separators.map(s => [head.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1]
  const rows = []
  let row = [], cell = '', quoted = false
  const endRow = () => { row.push(cell.trim()); cell = ''; if (rows.length < MOST.rows) rows.push(row.some(c => c) ? row.slice(0, MOST.columns) : []); row = [] }   // an empty row keeps its place: cells are quoted by it
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (quoted) { if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false; else cell += ch }
    else if (ch === '"' && !cell.trim()) { quoted = true; cell = '' }
    else if (ch === by) { row.push(cell.trim()); cell = '' }
    else if (ch === '\n') endRow()
    else if (ch !== '\r') cell += ch
  }
  if (cell || row.length) endRow()
  return rows
}
export const toCsv = rows => rows.map(r => r.map(c => (/[",\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(',')).join('\n')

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

async function readXlsx(bytes) {
  const zip = await unzip(bytes), book = await zip.text('xl/workbook.xml')
  if (!book) throw new FileProblem('That is not an Excel file.')
  const links = new Map(all(xml(await zip.text('xl/_rels/workbook.xml.rels') ?? '<r/>'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/')]))
  const words = all(xml(await zip.text('xl/sharedStrings.xml') ?? '<r/>'), 'si').map(si => all(si, 't').map(t => t.textContent).join(''))
  const styles = xml(await zip.text('xl/styles.xml') ?? '<r/>'), own = new Map(all(styles, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')]))
  const kinds = all(all(styles, 'cellXfs')[0] ?? styles, 'xf').map(x => { const id = x.getAttribute('numFmtId'), code = own.get(id) ?? ''; return { date: (+id >= 14 && +id <= 22) || /[ymd]{2}/i.test(code.replace(/"[^"]*"|\[[^\]]*\]/g, '')), percent: +id === 9 || +id === 10 || /%/.test(code) } })
  const sheets = []
  for (const s of all(xml(book), 'sheet').slice(0, 8)) {
    const id = [...s.attributes].find(a => a.localName === 'id')?.value, text = await zip.text(links.get(id) ?? '')
    if (!text) continue
    const rows = []
    for (const r of all(xml(text), 'row').slice(0, MOST.rows)) {
      const row = []
      for (const c of all(r, 'c')) {
        const letters = /^[A-Z]+/.exec(c.getAttribute('r') ?? '')?.[0], column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : row.length
        if (column >= MOST.columns) continue
        const type = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? '', style = kinds[+c.getAttribute('s')] ?? {}
        while (row.length < column) row.push('')
        row[column] = type === 's' ? words[+v] ?? '' : type === 'inlineStr' ? all(c, 't').map(t => t.textContent).join('') : type === 'str' || type === 'b' || v === '' ? v
          : style.date ? new Date(Math.round((+v - 25569) * 864e5)).toISOString().slice(0, 10) : style.percent ? +(v * 100).toFixed(4) + '%' : String(+(+v).toPrecision(12))
      }
      const at = +r.getAttribute('r') - 1 || rows.length
      while (rows.length < at && rows.length < MOST.rows) rows.push([])
      rows.push(row.map(x => String(x).trim()))
    }
    if (rows.some(r => r.some(x => /\d/.test(x)))) sheets.push({ name: s.getAttribute('name') ?? 'Sheet', rows })
  }
  return sheets
}

/** The rows that are not empty, for a reader that skips the others, and how to find again the cell of the file. */
export function squeeze(rows) {
  const places = rows.map((r, i) => (r.some(Boolean) ? i : -1)).filter(i => i >= 0)
  return { rows: places.map(i => rows[i]), cellOf: cell => cell.replace(/\d+$/, n => String((places[+n - 1] ?? +n - 1) + 1)) }
}

// ---- a table read without any AI: rows that say what they are, and a column of monthly sales ---------------------------
// Every row that is recognised is shown to the person with its meaning, its period and its cell before it is used.

const word = (...w) => new RegExp(`(?<![\\p{L}])(?:${w.join('|')})(?![\\p{L}])`, 'iu')
/** In this order: the whole label decides, so «cost of sales» is a purchase and «sales tax» is not a sale. `null` = known, and of no use here. */
const LABELS = [
  ['inputs', word('costs? of (?:goods|sales)(?: sold)?', 'cogs', 'cost[oe]s? de (?:las )?ventas', 'custos? das? (?:vendas|mercadorias)', 'co[uû]ts? des ventes', 'wareneinsatz', 'purchases', 'supplies', 'raw materials?', 'materials?', 'stock bought', 'inputs', 'compras', 'insumos', 'materias? primas?', 'materiales', 'achats', 'einkauf')],
  ['taxes_owed', word('(?:sales tax|vat|iva|gst|tva|mwst)[^,;]*(?:payable|owed|due|por pagar|a pagar)', 'tax(?:es)? (?:payable|owed|due)', 'impuestos? por pagar')],
  [null, word('(?:sales|payroll|wage|value added|income|corporation|corporate) tax(?:es)?', 'vat', 'iva', 'gst', 'tva', 'commissions?', 'comisi[oó]n(?:es)?', 'returns?', 'refunds?', 'discounts?', 'receivables?', 'payables?', 'profit', 'margin', 'depreciation', 'utilidad', 'ganancia', 'other income', 'interest income', 'otros ingresos', 'subtotal', 'budget(?:ed)?', 'forecast', 'last year')],
  ['drawn', word('(?:credit line|overdraft|l[ií]nea de cr[eé]dito)[^,;]*(?:used|drawn|in use|usad[ao]|utilizad[ao])')],
  ['line', word('credit line', 'line of credit', 'overdraft(?: limit)?', 'l[ií]nea de cr[eé]dito', 'cupo(?: de cr[eé]dito)?', 'cheque especial', 'd[eé]couvert(?: autoris[eé])?', 'dispokredit')],
  ['loan', word('loans?', 'debt service', 'pr[eé]stamos?', 'cuotas?', 'empr[eé]stimos?', 'pr[eê]ts?', 'kredit(?:rate)?', 'mortgage')],
  ['payroll', word('payroll', 'wages', 'salar(?:y|ies)', 'staff costs?', 'n[oó]minas?', 'sueldos', 'salarios', 'folha(?: de pagamento)?', 'sal[aá]rios', 'salaires', 'l[oö]hne', 'geh[aä]lter')],
  ['owner', word("owner'?s?(?: (?:draw(?:ings)?|pay|salary))?", 'drawings', 'due[ñn]os?', 'retiros?', 'pr[oó]-?labore', "exploitant", 'privatentnahmen?')],
  ['rent', word('rent', 'lease', 'arriendo', 'alquiler', 'renta', 'aluguel', 'loyer', 'miete')],
  ['sales', word('(?:net |total |gross |weekly |daily |monthly |yearly |annual )?(?:sales|revenue|turnover)', 'ventas(?: netas)?', 'ingresos', 'facturaci[oó]n', 'vendas', 'receita', 'faturamento', "chiffre d['’]affaires", 'ventes', 'umsatz')],
  ['cash', word('cash', 'bank balance', 'money in the bank', 'caja', 'efectivo', 'saldo (?:en|del?) banco', 'caixa', 'tr[eé]sorerie', 'kasse', 'bankguthaben')],
  ['other_fixed', word('other (?:fixed )?(?:costs?|bills|expenses)', 'utilities', 'power', 'electricity', 'insurance', 'otros gastos', 'servicios p[uú]blicos', 'outras despesas', 'autres charges', 'sonstige kosten', 'nebenkosten')]
]
const PERIODS = [
  ['week', word('weekly', '(?:per|a|each) week', 'semanal(?:es)?', '(?:por|a la|cada) semana', 'hebdomadaire', 'w[oö]chentlich')], ['day', word('daily', '(?:per|a|each) day', 'diari[oa]s?', 'por d[ií]a', 'al d[ií]a', 'journalier', 't[aä]glich')],
  ['quarter', word('quarter(?:ly)?', 'trimestral(?:es)?', 'trimestre', 'trimestriel', 'quartal')], ['year', word('year(?:ly)?', 'annual(?:ly)?', 'anual(?:es)?', 'a[ñn]o', 'annuel(?:le)?', 'jahr', 'j[aä]hrlich', 'per annum', 'p\\.?a\\.?')],
  ['month', word('month(?:ly)?', 'mensual(?:es)?', 'mes', 'mensal', 'm[eê]s', 'mois', 'mensuel(?:le)?', 'monat(?:lich)?')]
]
const periodIn = text => PERIODS.find(([, re]) => re.test(text ?? ''))?.[0] ?? null
const cellName = (r, c) => { let s = ''; for (let k = c + 1; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + (k - 1) % 26) + s; return s + (r + 1) }
const IN_TOTAL = ['cash', 'line', 'drawn', 'taxes_owed']

/** One line per row whose label is known: { field, v, unit, cell, label, written, negative, doubt }. `doubt` = something the person has to confirm. */
export function readLabels(rows, number) {
  const out = [], head = rows.findIndex(r => r.some(Boolean))
  rows.forEach((row, r) => {
    const label = row.findIndex(c => /\p{L}{3}/u.test(c)), at = row.findIndex((c, k) => k > label && c !== '' && !Number.isNaN(number(c)))
    if (label < 0 || at < 0) return
    const field = LABELS.find(([, re]) => re.test(row[label]))?.[0]
    if (!field) return
    const written = row[at], raw = number(written), percent = /%\s*$/.test(written)
    if (percent && field !== 'inputs') return
    const said = periodIn(row[label]) ?? periodIn(row.slice(at + 1).join(' ')) ?? (r > head ? periodIn(rows[head]?.[at]) : null)
    const unit = percent ? 'percent' : IN_TOTAL.includes(field) ? 'money' : said ?? 'month', negative = raw < 0
    out.push({
      field, v: Math.abs(raw), unit, cell: cellName(r, at), label: row[label], written, negative,
      doubt: negative ? (field === 'sales' || field === 'cash' ? 'sign' : null) : !said && !percent && unit === 'month' ? 'period' : null
    })
  })
  return out
}

/** A column of twelve months or more under a heading that says sales, oldest first. A blank is unknown; a zero is a month without sales. */
export function readHistory(rows, number) {
  const sales = LABELS.find(([field]) => field === 'sales')[1], other = LABELS.filter(([field]) => field !== 'sales').map(([, re]) => re)
  for (let r = 0; r < Math.min(rows.length, 12); r++) for (let c = 0; c < rows[r].length; c++) {
    if (!sales.test(rows[r][c]) || other.some(re => re.test(rows[r][c]))) continue
    const list = []
    for (let k = r + 1; k < rows.length; k++) {
      const when = rows[k].find((x, j) => j !== c && x) ?? '', v = number(rows[k][c] ?? '')
      if (!rows[k].some(Boolean) || (Number.isNaN(v) && !monthOf(when))) { if (list.length) break; continue }
      list.push({ when, value: Number.isNaN(v) || v < 0 ? null : v })
    }
    const history = months(list)
    if (history) return history
  }
  return null
}
/** Twelve figures or more, pasted: one per line, or with the name of the month before each one. */
export function readPasted(text, number = readNumber) {
  const pieces = text.split(/[\n;\t]+|,(?=\s|\D)/).map(s => s.trim()).filter(Boolean), list = []
  for (const piece of pieces.length > 1 ? pieces : text.trim().split(/\s+/)) {
    const m = /^(.*?)[\s:=]*([-(]?[\p{Sc}\p{Nd}][^\s]*(?: \p{Nd}{3}(?!\p{Nd}))*\)?)$/u.exec(piece), v = m ? number(m[2]) : NaN
    if (Number.isNaN(v) || v < 0) return null
    list.push({ when: m[1].trim(), value: v })
  }
  return months(list)
}
function months(list) {
  while (list.length && list.at(-1).value === null) list.pop()
  while (list.length && list[0].value === null) list.shift()
  if (list.length < 12) return null
  const names = list.map(x => monthOf(x.when)), known = names.filter(Boolean).length
  if (known >= 2 && known === names.length) {
    const step = (a, b) => (b - a + 12) % 12, forward = names.every((m, i) => !i || step(names[i - 1], m) === 1), backward = names.every((m, i) => !i || step(m, names[i - 1]) === 1)
    if (backward) { list = list.toReversed(); names.reverse() } else if (!forward) return null      // days, weeks or months out of order
  }
  return { month: names.at(-1) ?? null, values: list.slice(-36).map(x => x.value) }
}
const NAMES = ['jan|ene|janv', 'feb|fev|fév', 'mar|mär|mrz', 'apr|abr|avr', 'may|mai', 'jun|juin', 'jul|juil', 'aug|ago|ao[uû]', 'sep|set', 'oct|out|okt', 'nov', 'dec|dic|dez|déc']
export function monthOf(text) {
  const t = String(text ?? '').trim(), iso = /^\d{4}[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/.exec(t) ?? /^(\d{1,2})[-/.]\d{4}$/.exec(t)
  if (iso) return +iso[1] >= 1 && +iso[1] <= 12 ? +iso[1] : null
  const k = NAMES.findIndex(n => new RegExp(`^(?:${n})`, 'i').test(t))
  return k < 0 ? null : k + 1
}
