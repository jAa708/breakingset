// Files are read here, in the browser: CSV, XLSX and plain text. Nothing is sent anywhere. The result is a table of text cells.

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
  const endRow = () => { row.push(cell.trim()); cell = ''; if (row.some(c => c) && rows.length < MOST.rows) rows.push(row.slice(0, MOST.columns)); row = [] }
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

// ---- a table read without any AI: rows that say what they are, and a column of monthly sales ---------------------------

const LABELS = [
  ['sales', /\b(sales|revenue|turnover|ventas|ingresos|facturaci[oó]n|vendas|receita|faturamento|chiffre d.affaires|ventes|umsatz)\b/i], ['cash', /\b(cash|bank balance|caja|efectivo|saldo|caixa|tr[eé]sorerie|kasse|bankguthaben)\b/i],
  ['payroll', /\b(payroll|wages|salar(y|ies)|n[oó]mina|sueldos|salarios|folha|sal[aá]rios|salaires|l[oö]hne|geh[aä]lter)\b/i], ['rent', /\b(rent|lease|arriendo|alquiler|renta|aluguel|loyer|miete)\b/i],
  ['owner', /\b(owner|draw(ings)?|due[ñn]o|retiro|pr[oó]-labore|exploitant|privatentnahme)\b/i], ['loan', /\b(loan|debt service|pr[eé]stamo|cr[eé]dito cuota|cuota|empr[eé]stimo|pr[eê]t|kredit)\b/i],
  ['line', /\b(credit line|overdraft|l[ií]nea de cr[eé]dito|cupo|cheque especial|d[eé]couvert|dispo)\b/i], ['inputs', /\b(purchases|supplies|materials|cost of goods|cogs|inputs|compras|insumos|materia prima|materiales|achats|wareneinsatz|material)\b/i],
  ['other_fixed', /\b(other|utilities|power|insurance|bills|otros|servicios|outros|autres|sonstige|nebenkosten)\b/i]
]
const YEARLY = /\b(year|annual|yearly|a[ñn]o|anual|ano|annuel|jahr|j[aä]hrlich)\b/i
const cellName = (r, c) => { let s = ''; for (let k = c + 1; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + (k - 1) % 26) + s; return s + (r + 1) }

export function readLabels(rows, number) {
  const found = {}, evidence = {}
  rows.forEach((row, r) => {
    const label = row.findIndex(c => /[a-z\u00c0-\u024f]{3}/i.test(c)), at = row.findIndex((c, k) => k > label && /^[^a-z]*\d[\d.,\s'’]*[^a-z\d]*$/i.test(c))
    if (label < 0 || at < 0) return
    const hit = LABELS.find(([key, re]) => re.test(row[label]) && !(key in found))
    const v = number(row[at])
    if (!hit || !Number.isFinite(v)) return
    const yearly = YEARLY.test(row[label] + ' ' + (rows[0]?.[at] ?? ''))
    found[hit[0]] = { v, unit: hit[0] === 'cash' || hit[0] === 'line' ? 'money' : yearly ? 'year' : 'month', quote: `${row[label]} ${row[at]}`, cell: cellName(r, at) }
  })
  for (const [key, f] of Object.entries(found)) evidence[key] = f
  return Object.keys(found).length ? evidence : null
}

/** A column of 12 months or more under a heading that says sales. */
export function readHistory(rows, number) {
  for (let r = 0; r < Math.min(rows.length, 12); r++) for (let c = 0; c < rows[r].length; c++) {
    if (!LABELS[0][1].test(rows[r][c])) continue
    const values = [], dates = []
    for (let k = r + 1; k < rows.length; k++) {
      const v = number(rows[k][c] ?? '')
      if (!Number.isFinite(v)) { if (values.length) break; continue }
      values.push(v); dates.push(rows[k].find((x, j) => j !== c && x) ?? '')
    }
    if (values.length < 12) continue
    return { month: monthOf(dates.at(-1)) ?? 12, values: values.slice(-36) }
  }
  return null
}
const NAMES = ['jan|ene|janv', 'feb|fev|fév', 'mar|mär', 'apr|abr|avr', 'may|mai', 'jun|juin', 'jul|juil', 'aug|ago|ao[uû]', 'sep', 'oct|out|okt', 'nov', 'dec|dic|dez|déc']
function monthOf(text) {
  const iso = /^\d{4}[-/](\d{1,2})/.exec(text) ?? /^(\d{1,2})[-/]\d{4}$/.exec(text)
  if (iso) return +iso[1]
  const k = NAMES.findIndex(n => new RegExp(`^(${n})`, 'i').test(text.trim()))
  return k < 0 ? null : k + 1
}
