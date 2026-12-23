// Small tables: CSV in, cells with a name out. A number read from a file always carries its cell.

import type { Source } from './types.ts';

/** CSV with quotes; the separator is the one that splits the first lines most evenly. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\ufeff/, '');
  const firstLine = clean.split(/\r?\n/).find((l) => l.trim() !== '') ?? '';
  let sep = ',', most = -1;
  for (const c of [',', ';', '\t', '|']) {
    const n = splitLine(firstLine, c).length;
    if (n > most) { most = n; sep = c; }
  }
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"' && cell.trim() === '') { quoted = true; cell = ''; }
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows.map((r) => r.map((c) => c.trim()));
}
function splitLine(line: string, sep: string): string[] {
  const out = ['']; let q = false;
  for (const ch of line) { if (ch === '"') q = !q; else if (ch === sep && !q) out.push(''); else out[out.length - 1] += ch; }
  return out;
}

export function tableSource(id: string, csv: string): Source {
  return { id, kind: 'table', text: csv, rows: parseCsv(csv) };
}
export function wordsSource(text: string, id = 'words'): Source {
  return { id, kind: 'words', text };
}

export function cellName(row: number, col: number): string {
  let s = '';
  for (let c = col + 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return s + (row + 1);
}
export function cellAt(name: string): { row: number; col: number } | null {
  const m = /^([A-Z]{1,3})(\d{1,6})$/.exec(name.trim().toUpperCase());
  if (!m) return null;
  let col = 0;
  for (const ch of m[1]) col = col * 26 + ch.charCodeAt(0) - 64;
  return { row: Number(m[2]) - 1, col: col - 1 };
}

/** The table as the model sees it: one line per row, every cell next to its heading. */
export function renderTable(source: Source, maxRows = 60): string {
  const rows = source.rows ?? [];
  if (rows.length === 0) return '(empty table)';
  const head = rows[0];
  const lines = rows.slice(1, maxRows + 1).map((r, i) =>
    `row ${i + 2}: ` + r.map((c, k) => (c === '' ? '' : `${head[k] ?? cellName(0, k)} = "${c}"`)).filter(Boolean).join(' | '));
  if (rows.length === 1) lines.push('row 1: ' + head.map((c) => `"${c}"`).join(' | '));
  if (rows.length > maxRows + 1) lines.push(`(${rows.length - maxRows - 1} more rows not shown)`);
  return lines.join('\n');
}
