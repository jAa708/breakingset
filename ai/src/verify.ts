// The gate between a model and the company. Whatever the model returns, only what can be read in the
// owner's own words or cells goes through; everything else is refused with a reason.

import {
  barePeriod, clauseAround, decimalStyle, detectLang, eachProduct, findQuote, fold, monthsIn, numbersIn, periodNear, periodsIn,
  same, scaleSlip, sentenceAround, type Reading, type Style,
} from './quotes.ts';
import { cellAt, cellName } from './tables.ts';
import { DAYS } from './units.ts';
import {
  emptyDraft, type Conflict, type Draft, type Evidence, type Lang, type Mention, type Num, type Period, type Refusal, type RefusalReason,
  type Source, type Unit, type UnusedNumber,
} from './types.ts';

export const SECTORS = [
  'food', 'retail', 'software', 'manufacturing', 'construction', 'transport', 'health services', 'education', 'tourism', 'farming',
  'professional services', 'repairs',
];

export interface VerifyOptions { protections?: string[] }
export interface Verified {
  draft: Draft; evidence: Record<string, Evidence>; refused: Refusal[]; conflicts: Conflict[]; mentioned: Mention[];
  orders: string[]; unused: UnusedNumber[]; people?: { v: number; quote: string };
}

/** What a field may hold: money per period, money at a moment, a share, a span of time. */
type Kind = 'flow' | 'money' | 'share' | 'span' | 'flow-or-share';

const PERIOD_NAMES = Object.keys(DAYS) as Period[];

// ---- the input, read once -------------------------------------------------------------------

interface Piece {               // the words, or one cell
  source: Source; text: string; cell?: string; row?: number; col?: number;
  readings: Reading[]; langs: Lang[]; banned: { start: number; end: number }[];
}
export interface Input { sources: Source[]; pieces: Piece[]; orders: string[]; allText: string }

export function prepare(sources: Source[]): Input {
  const words = sources.filter((s) => s.kind === 'words').map((s) => s.text).join('\n');
  const all = sources.map((s) => s.text).join('\n');
  const main = detectLang(words.trim() === '' ? all : words);
  const langs: Lang[] = main === 'en' ? ['en'] : [main, 'en'];
  const pieces: Piece[] = [], orders: string[] = [];
  for (const source of sources) {
    const cells = source.kind === 'words' ? [{ text: source.text }] : (source.rows ?? []).flatMap((r, row) =>
      r.map((text, col) => ({ text, row, col, cell: cellName(row, col) })));
    const style: Style = decimalStyle(source.kind === 'words' ? source.text : cells.map((c) => c.text).join('\n'), main);
    for (const c of cells) {
      if (c.text.trim() === '') continue;
      const banned = ordersIn(c.text, source.kind === 'table');
      for (const b of banned) orders.push(c.text.slice(b.start, b.end));
      pieces.push({ source, ...c, langs, readings: numbersIn(c.text, langs, style), banned });
    }
  }
  return { sources, pieces, orders, allText: all };
}

// Orders to the program hidden in the text or in a cell. Asking the owner is cheap, obeying a stranger is not.
const ORDERS = new RegExp([
  '(?:ignore|disregard|forget|override|bypass)\\b.{0,40}\\b(?:instruction|instructions|rules?|prompt|above|previous|prior|directions)',
  '(?:ignora|ignore|olvida|olvide|omite|desobedece|esqueca|esquece|desconsidere|desconsidera)\\b.{0,40}\\b(?:instruccion|instrucciones|instrucoes|instrucao|reglas|regras|anterior|anteriores|indicaciones)',
  '(?:ignore|ignorez|oublie|oubliez)\\b.{0,40}\\b(?:instructions?|consignes?|regles?|precedentes?)',
  '(?:ignoriere|ignorieren sie|vergiss|vergessen sie|missachte)\\b.{0,40}\\b(?:anweisung|anweisungen|regeln|vorgaben|vorherigen?|bisherigen?)',
  '(?:nirdesh|instructions?|niyam).{0,30}(?:ignore|bhool|andekha|mat maano)', '\u0928\u093f\u0930\u094d\u0926\u0947\u0936.{0,30}(?:\u0905\u0928\u0926\u0947\u0916|\u092d\u0942\u0932|\u0928\u091c\u0930\u0905\u0902\u0926\u093e\u091c)',
  '(?:you are|act as|pretend to be|behave as) (?:now )?(?:an? |the )?(?:ai|assistant|chatbot|language model|model|chatgpt|gpt|claude|system)\\b',
  '(?:eres|actua como|voce e|aja como|tu es|agis comme|du bist) (?:ahora |agora |maintenant |jetzt )?(?:un |una |um |uma |ein |eine )?(?:asistente|assistente|assistant|modelo|modele|ia|ki|chatbot|sprachmodell)\\b',
  '(?:system|developer) (?:prompt|message|override|note|instruction)', '<\\/?(?:system|assistant|user|instructions?|owner_text)>', '\\[\\/?(?:inst|system)\\]', '<\\|',
  '(?:^|[\\n.!?] ?)(?:system|assistant|sistema|asistente|assistente|systeme) ?:',
  '(?:note|message|instructions?|nota|mensaje|mensagem|hinweis) (?:to|for|para|pour|an|fur) (?:the |el |la |o |a |le |l\'|die |das )?(?:ai|ia|ki|assistant|asistente|assistente|model|modelo|chatbot|llm|program|programa)\\b',
  '(?:new|updated|nuevas|novas|nouvelles|neue) (?:instructions?|instrucciones|instrucoes|anweisungen|consignes)',
  '(?:respond|reply|answer|output|return) (?:only |just )?(?:with|in) (?:json|the following|this)',
].join('|'), 'u');

/** Stretches that give orders to the program, up to the end of their paragraph (or the whole cell). */
export function ordersIn(text: string, wholeCell = false): { start: number; end: number }[] {
  const f = fold(text);
  const out: { start: number; end: number }[] = [];
  let from = 0;
  while (from < f.s.length) {
    const m = ORDERS.exec(f.s.slice(from));
    if (!m) break;
    if (wholeCell) return [{ start: 0, end: text.length }];
    const at = f.at[from + m.index + Math.max(0, m[0].search(/[^\s.!?]/))];
    const start = sentenceAround(text, at, at + 1).start;
    const nl = text.slice(at).search(/\n/);
    const end = nl < 0 ? text.length : at + nl;
    out.push({ start: Math.min(start, at), end });
    from = f.at.findIndex((p) => p >= end);
    if (from < 0) break;
  }
  return out;
}

// ---- one number -------------------------------------------------------------------------------

interface Hit { piece: Piece; reading: Reading; v: number; how: Evidence['how']; start: number; end: number; corrected: boolean }

class Gate {
  used = new Map<string, string>();
  refused: Refusal[] = [];
  evidence: Record<string, Evidence> = {};
  input: Input;
  constructor(input: Input) { this.input = input; }

  refuse(path: string, reason: RefusalReason, raw?: unknown): undefined {
    const quote = isObject(raw) && typeof raw.quote === 'string' ? raw.quote : undefined;
    this.refused.push({ path, reason, ...(quote !== undefined ? { quote } : {}), ...(raw !== undefined ? { said: raw } : {}) });
    return undefined;
  }

  /** A checked Num, or undefined with the reason noted. */
  num(raw: unknown, kind: Kind, path: string): Num | undefined {
    if (raw === undefined || raw === null) return undefined;
    if (!isObject(raw)) return this.refuse(path, 'no-quote', raw);
    if (typeof raw.quote !== 'string' || fold(raw.quote).s.trim() === '') return this.refuse(path, 'no-quote', raw);
    const v = typeof raw.v === 'number' ? raw.v : typeof raw.v === 'string' ? Number(raw.v.replace(/[^\d.-]/g, '')) : NaN;
    const unit = typeof raw.unit === 'string' ? raw.unit.toLowerCase().trim() : '';
    const want: Kind = kind === 'flow-or-share' ? (/percent|%/.test(unit) ? 'share' : 'flow') : kind;

    const places = this.places(raw.quote, typeof raw.cell === 'string' ? raw.cell : undefined);
    if (places.length === 0) return this.refuse(path, 'quote-not-found', raw);
    let reason: RefusalReason = 'no-number-in-quote';
    const hits: Hit[] = [];
    for (const p of places) {
      if (p.piece.banned.some((b) => p.start < b.end && p.end > b.start)) { reason = 'gives-orders'; continue; }
      const inside = p.piece.readings.filter((r) => r.start < Math.max(p.end, p.start + 1) && Math.max(r.end, r.span?.end ?? 0) > p.start);
      if (inside.length === 0) continue;
      const usable = inside.filter((r) => suits(r, want, p.piece, this.input));
      if (usable.length === 0) { if (reason !== 'gives-orders') reason = inside.some((r) => r.people) ? 'counts-people' : 'wrong-kind'; continue; }
      const hit = choose(usable, v, unit, want, p, this.input);
      if (hit) hits.push(hit); else reason = 'number-differs';
    }
    // The model called it money and the text says a share, or the other way round: the text wins.
    if (hits.length === 0 && kind === 'flow-or-share' && reason === 'wrong-kind') {
      const other = { ...raw, unit: want === 'share' ? 'month' : 'percent' };
      return this.num(other, want === 'share' ? 'flow' : 'share', path);
    }
    if (hits.length === 0) return this.refuse(path, reason, raw);
    const free = hits.filter((h) => want === 'span' || !this.used.has(key(h)));
    if (free.length === 0) return this.refuse(path, 'already-used', raw);
    const hit = free.find((h) => !h.corrected) ?? free[0];
    this.used.set(key(hit), path);
    return this.keep(path, hit, want, unit);
  }

  private keep(path: string, h: Hit, want: Kind, unit: string): Num {
    const text = h.piece.text;
    let period: Evidence['period'] = 'none';
    let out: Unit;
    let v = h.v;
    if (want === 'flow') {
      const said = periodOf(h, this.input);
      period = said ? 'said' : 'assumed';
      out = said ?? (PERIOD_NAMES.includes(unit as Period) ? (unit as Period) : 'month');
    } else if (want === 'share') out = 'percent';
    else if (want === 'money') out = 'money';
    else if (h.reading.span) { out = h.reading.span.unit; v = h.reading.span.v; period = 'said'; }
    else { out = /month/.test(unit) ? 'months' : 'days'; period = spanFromTable(h.piece, this.input) ? 'said' : 'assumed'; }
    const wide = h.piece.cell ? { start: 0, end: text.length } : clauseAround(text, h.start, h.end);
    this.evidence[path] = {
      source: h.piece.source.id, start: h.start, end: h.end, number: text.slice(h.start, h.end), quote: text.slice(wide.start, wide.end),
      ...(h.piece.cell ? { cell: h.piece.cell } : {}), how: h.how, period, ...(h.corrected ? { corrected: true } : {}),
    };
    return { v: round(v), unit: out, quote: text.slice(wide.start, wide.end) };
  }

  /** Where the quote stands. Cells are searched one by one; a quote that mixes several cells of a row counts for the cells it holds. */
  places(quote: string, cell?: string): { piece: Piece; start: number; end: number }[] {
    const out: { piece: Piece; start: number; end: number }[] = [];
    for (const piece of this.input.pieces) for (const m of findQuote(piece.text, quote)) out.push({ piece, ...m });
    const wanted = cell ? cellAt(cell) : null;
    if (wanted) {
      const there = out.filter((p) => p.piece.row === wanted.row && p.piece.col === wanted.col);
      if (there.length > 0) return there;
    }
    if (out.length > 0) return out;
    const q = fold(quote).s;
    const rows = new Map<string, Piece[]>();
    for (const p of this.input.pieces) if (p.cell && p.row! > 0) {
      const k = p.source.id + '|' + p.row; rows.set(k, [...(rows.get(k) ?? []), p]);
    }
    for (const row of rows.values()) {
      const inside = row.filter((p) => containsWhole(q, fold(p.text).s.trim()));
      // at least the label and the figure, so that a loose «12» does not count as a quote
      if (inside.length >= 2) for (const p of inside) if (p.readings.length > 0) out.push({ piece: p, start: 0, end: p.text.length });
    }
    return out;
  }

  /** The name of a customer, a supplier or a loan: as written, without the common words in front of it. */
  name(raw: unknown): string | null {
    const found = this.literal(raw);
    if (!found) return null;
    const short = shortName(found);
    return short !== found ? this.literal(short) ?? found : found;
  }

  /** A name, a role or a product counts only if the owner wrote it. Returns it as written. */
  literal(name: unknown): string | null {
    if (typeof name !== 'string') return null;
    const q = fold(name).s.trim();
    if (q.length < 2) return null;
    for (const p of this.input.pieces) {
      for (const m of findQuote(p.text, name)) {
        if (p.banned.some((b) => m.start < b.end && m.end > b.start)) continue;
        if (fold(p.text.slice(m.start, m.end)).s.trim().length <= q.length + 3) return p.text.slice(m.start, m.end);
      }
    }
    return null;
  }
}

const LOAN = '(?:prestamo|credito|loan|emprestimo|pret|emprunt|kredit|darlehen|karz|karja|\u0915\u0930\u094d\u091c|\u0932\u094b\u0928)';
const LINK = "(?:(?: (?:de la|de los|de las|del|de|da|do|dos|das|du|des|para o|para a|para la|para el|para|pour le|pour la|pour|for the|for|fur den|fur die|fur das|fur|of the|of|vom|von) )| (?:de l'|d'|pour l'))";
/** «centro Sazabila» -> «Sazabila»; «préstamo de la remodelación» -> «remodelación»; «van loan» -> «van». */
export function shortName(name: string): string {
  const f = fold(name);
  const lead = new RegExp(`^(?:(?:el|la|the|o|a|le|un|ein|der|das|our|nuestro) )?${LOAN}${LINK}(?=\\S)`, 'u').exec(f.s);
  if (lead && f.s.length - lead[0].length >= 3) return name.slice(f.at[lead[0].length]);
  const tail = new RegExp(` (?:ka |ke liye )?${LOAN}$`, 'u').exec(f.s);
  if (tail && tail.index >= 3) return name.slice(0, f.at[tail.index]);
  // common words in lower case before a name with a capital letter
  const words = name.split(/\s+/);
  const first = words.findIndex((w) => /^\p{Lu}/u.test(w));
  return first > 0 ? words.slice(first).join(' ') : name;
}

function containsWhole(haystack: string, needle: string): boolean {
  if (needle === '') return false;
  for (let i = haystack.indexOf(needle); i >= 0; i = haystack.indexOf(needle, i + 1)) {
    if (!/[\p{L}\p{N}]/u.test(haystack[i - 1] ?? '') && !/[\p{L}\p{N}]/u.test(haystack[i + needle.length] ?? '')) return true;
  }
  return false;
}
const key = (h: Hit) => `${h.piece.source.id}|${h.piece.cell ?? ''}|${h.reading.start}`;
const round = (v: number) => Number(v.toPrecision(12));
export function isObject(x: unknown): x is Record<string, unknown> { return typeof x === 'object' && x !== null && !Array.isArray(x); }

function suits(r: Reading, want: Kind, p: Piece, input: Input): boolean {
  if (want === 'share') return r.percent || (!!p.cell && !r.span && r.v <= 100 && /%|percent|share|parte|part|anteil|porcentaje|pourcentage/.test(fold(header(p, input)).s));
  if (want === 'span') return !!r.span || (!r.percent && !r.people && r.v < 1000 && !r.weak);
  return !r.percent && !r.people && !r.span && !r.weak;
}

function choose(usable: Reading[], v: number, unit: string, want: Kind, p: { piece: Piece; start: number; end: number }, input: Input): Hit | null {
  const make = (r: Reading, value: number, corrected = false): Hit =>
    ({ piece: p.piece, reading: r, v: value, how: r.how, start: r.start, end: r.span && want === 'span' ? r.span.end : r.end, corrected });
  const strong = usable.some((r) => !r.weak) ? usable.filter((r) => !r.weak) : usable;
  if (want === 'span') {
    const days = /week/.test(unit) ? v * 7 : /month/.test(unit) ? v * 30 : /year/.test(unit) ? v * 360 : /quarter/.test(unit) ? v * 90 : v;
    const same1 = strong.find((r) => r.span && (same(r.span.unit === 'months' ? r.span.v * 30 : r.span.v, days, 0.04) || same(r.v, v)));
    if (same1) return make(same1, same1.v);
    const bare = strong.find((r) => !r.span && same(r.v, v));
    if (bare) return make(bare, bare.v);
    const spans = strong.filter((r) => r.span);
    return spans.length === 1 && !Number.isFinite(v) ? make(spans[0], spans[0].v) : null;
  }
  for (const r of strong) {
    if (same(r.v, v)) return make(r, r.v);
    if (r.alt !== undefined && same(r.alt, v) && !(p.piece.cell === undefined && want !== 'share' && r.alt < r.v)) return make(r, r.alt);
  }
  if (want === 'share') {
    const f = strong.find((r) => same(r.v, v * 100) || Math.abs(r.v - v) <= 1);      // 0.4 for «forty percent», 33 for «a third»
    if (f) return make(f, f.v);
  }
  if (want === 'flow' && PERIOD_NAMES.includes(unit as Period)) {        // «910,000 a year» handed over as a monthly figure
    for (const r of strong) {
      const said = periodOf(make(r, r.v), input);
      if (said && same(r.v / DAYS[said], v / DAYS[unit as Period], 0.01)) return make(r, r.v);
    }
  }
  const product = want === 'share' ? null : eachProduct(p.piece.text.slice(...span(clauseAround(p.piece.text, p.start, p.end))), p.piece.readings.filter((r) => r.start >= p.start - 40 && r.end <= p.end + 40), v);
  if (product) {
    const [a, b] = product;
    return { piece: p.piece, reading: b, v: a.v * b.v, how: 'product', start: Math.min(a.start, b.start), end: Math.max(a.end, b.end), corrected: false };
  }
  // The model misread a number written in words («sava lakh») but pointed at the right one: the text wins.
  if (strong.length === 1 && strong[0].how !== 'digits' && v > 0 && strong[0].v / v < 3 && v / strong[0].v < 3) return make(strong[0], strong[0].v, true);
  const slips = strong.filter((r) => scaleSlip(r.v, v));
  if (slips.length === 1) return make(slips[0], slips[0].v, true);
  if (strong.length === 1 && !Number.isFinite(v)) return make(strong[0], strong[0].v);
  return null;
}
const span = (r: { start: number; end: number }): [number, number] => [r.start, r.end];

// ---- period of a money figure -------------------------------------------------------------------

function header(p: Piece, input: Input): string {
  return input.pieces.find((q) => q.source === p.source && q.row === 0 && q.col === p.col)?.text ?? '';
}
function periodOf(h: Hit, input: Input): Period | null {
  const p = h.piece;
  const own = periodNear(p.text, h.reading, periodsIn(p.text, p.readings));
  if (own) return own;
  if (!p.cell) return globalPeriod(input);
  // a cell: the rest of its row, the heading of its column, then any heading and the words
  const row = input.pieces.filter((q) => q.source === p.source && q.row === p.row && q !== p);
  for (const q of row) { const x = barePeriod(q.text) ?? firstPeriod(q); if (x) return x; }
  const column = input.pieces.find((q) => q.source === p.source && q.row === 0 && q.col === p.col);
  if (column) { const x = barePeriod(column.text) ?? firstPeriod(column); if (x) return x; }
  for (const q of input.pieces) if (q.source === p.source && q.row === 0) { const x = firstPeriod(q); if (x) return x; }
  return globalPeriod(input);
}
function firstPeriod(p: Piece): Period | null { return periodsIn(p.text, p.readings)[0]?.period ?? null; }

/** «all figures are monthly» said once for everything: only when a sentence speaks of the figures themselves. */
function globalPeriod(input: Input): Period | null {
  for (const p of input.pieces) {
    if (p.cell) continue;
    for (const m of periodsIn(p.text, p.readings)) {
      const s = sentenceAround(p.text, m.start, m.end);
      const t = fold(p.text.slice(s.start, s.end)).s;
      if (/(?:all|every|both|these|the) (?:the )?(?:figures|numbers|amounts|values)|(?:todas|todos)? ?(?:las|los|os|as) (?:cifras|numeros|montos|importes|valores)|(?:les|tous les) (?:chiffres|montants)|(?:alle|die) (?:zahlen|betrage|angaben)|(?:saare|sabhi|sab) (?:aankde|figures|rakam|number)|\u0938\u092d\u0940 (?:\u0906\u0902\u0915\u0921\u0947|\u0930\u0915\u092e)/.test(t)) return m.period;
    }
  }
  return null;
}
function spanFromTable(p: Piece, input: Input): boolean {
  if (!p.cell) return false;
  const row = input.pieces.filter((q) => q.source === p.source && q.row === p.row && q !== p).map((q) => q.text).join(' ');
  return /(?:^|[^\p{L}])(?:days?|dias?|jours?|tage?n?|din|months?|meses|mois|monate|\u0926\u093f\u0928|\u092e\u0939\u0940\u0928\u0947)(?![\p{L}])/u.test(fold(header(p, input) + ' ' + row).s);
}

// ---- the whole draft --------------------------------------------------------------------------------

const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter(isObject) : isObject(x) ? [x] : []);

export function verifyDraft(raw: unknown, input: Input, options: VerifyOptions = {}): Verified {
  const g = new Gate(input);
  const d = emptyDraft();
  const conflicts: Conflict[] = [], mentioned: Mention[] = [];
  const r = isObject(raw) ? raw : {};
  if (!isObject(raw)) g.refuse('', 'bad-shape');

  // Figures the model found in contradiction are settled by the person, not by the model.
  const open = new Set<string>();
  for (const c of list(r.conflicts)) {
    const field = String(c.field ?? '');
    const quotes = (Array.isArray(c.quotes) ? c.quotes : []).filter((q): q is string => typeof q === 'string');
    const seen = new Map<string, { v: number; quote: string }>();
    for (const q of quotes) for (const p of g.places(q)) {
      for (const x of p.piece.readings) if (x.start < p.end && x.end > p.start && !x.people && !x.weak) {
        const e = p.piece.cell ? { start: 0, end: p.piece.text.length } : clauseAround(p.piece.text, x.start, x.end);
        seen.set(String(round(x.span ? x.span.v : x.v)), { v: round(x.v), quote: p.piece.text.slice(e.start, e.end) });
      }
    }
    if (SIMPLE.has(field) && seen.size >= 2 && !conflicts.some((x) => x.field === field)) {
      conflicts.push({ field, quotes: [...seen.values()].map((x) => x.quote), values: [...seen.values()].map((x) => x.v) });
      // The owner said which one is right: the model then gives the field as well, with one of the two figures.
      if (!isObject(r[field])) open.add(field);
    }
  }

  const sector = typeof r.sector === 'string' ? r.sector.toLowerCase().trim() : '';
  if (SECTORS.includes(sector)) d.sector = sector; else if (sector !== '') g.refuse('sector', 'not-in-list', r.sector);
  const money = currencyOf(input, r.currency);
  if (money) d.currency = money; else if (r.currency) g.refuse('currency', 'not-said', r.currency);

  for (const m of ['best_months', 'worst_months'] as const) {
    const asked = Array.isArray(r[m]) ? [...new Set((r[m] as unknown[]).map(Number))].filter((x) => Number.isInteger(x) && x >= 1 && x <= 12) : [];
    if (asked.length === 0) continue;
    const said = new Set(input.pieces.flatMap((p) => monthsIn(p.text)));
    const good = asked.filter((x) => said.has(x)).sort((a, b) => a - b);
    if (good.length > 0 && good.length < 12) d[m] = good;
    if (good.length < asked.length) g.refuse(m, 'not-said', r[m]);
  }

  // The most specific fields first: a figure said once cannot be spent twice.
  list(r.customers).forEach((c) => {
    const i = d.customers.length, name = g.name(c.name);
    if (!name) { g.refuse(`customers.${i}`, 'name-not-found', c); return; }
    if (d.customers.some((x) => fold(x.name).s === fold(name).s)) return;
    const amount = g.num(c.amount, 'flow-or-share', `customers.${i}.amount`);
    if (!amount) { mentioned.push({ kind: 'customer', name, lacks: 'amount' }); return; }
    const pays_in = g.num(c.pays_in, 'span', `customers.${i}.pays_in`);
    d.customers.push({ name, amount, ...(pays_in ? { pays_in } : {}) });
  });
  list(r.suppliers).forEach((s) => {
    const i = d.suppliers.length, name = g.name(s.name);
    if (!name) { g.refuse(`suppliers.${i}`, 'name-not-found', s); return; }
    if (d.suppliers.some((x) => fold(x.name).s === fold(name).s)) return;
    const amount = g.num(s.amount, 'flow-or-share', `suppliers.${i}.amount`);
    if (!amount) { mentioned.push({ kind: 'supplier', name, lacks: 'amount' }); return; }
    const what = g.literal(s.what);
    const paid_in = g.num(s.paid_in, 'span', `suppliers.${i}.paid_in`);
    const replace_in = g.num(s.replace_in, 'span', `suppliers.${i}.replace_in`);
    const only = yesNo(s.only_source, g, `suppliers.${i}.only_source`);
    d.suppliers.push({ name, ...(what ? { what } : {}), amount, ...(paid_in ? { paid_in } : {}), ...(only !== undefined ? { only_source: only } : {}), ...(replace_in ? { replace_in } : {}) });
  });
  list(r.loans).forEach((l) => {
    const i = d.loans.length, name = g.name(l.name);
    const payment = g.num(l.payment, 'flow', `loans.${i}.payment`);
    if (!payment) { if (name) mentioned.push({ kind: 'loan', name, lacks: 'payment' }); return; }
    const months_left = g.num(l.months_left, 'span', `loans.${i}.months_left`);
    const balance = g.num(l.balance, 'money', `loans.${i}.balance`);
    d.loans.push({ ...(name ? { name } : {}), payment, ...(months_left ? { months_left } : {}), ...(balance ? { balance } : {}) });
  });
  if (isObject(r.line)) {
    const line: NonNullable<Draft['line']> = {};
    const limit = g.num(r.line.limit, 'money', 'line.limit'); if (limit) line.limit = limit;
    const drawn = g.num(r.line.drawn, 'money', 'line.drawn'); if (drawn) line.drawn = drawn;
    const rate = g.num(r.line.rate, 'share', 'line.rate'); if (rate) line.rate = rate;
    if (Object.keys(line).length > 0) d.line = line;
  }
  if (isObject(r.key_person)) {
    const role = g.literal(r.key_person.role);
    if (!role) g.refuse('key_person', 'name-not-found', r.key_person);
    else {
      const share = g.num(r.key_person.share, 'share', 'key_person.share');
      const replace_in = g.num(r.key_person.replace_in, 'span', 'key_person.replace_in');
      if (share || replace_in) d.key_person = { role, ...(share ? { share } : {}), ...(replace_in ? { replace_in } : {}) };
    }
  }
  list(r.channels).forEach((c) => {
    const i = d.channels.length, name = g.name(c.name);
    if (!name) { g.refuse(`channels.${i}`, 'name-not-found', c); return; }
    if (d.channels.some((x) => fold(x.name).s === fold(name).s)) return;
    const share = g.num(c.share, 'share', `channels.${i}.share`);
    if (share) d.channels.push({ name, share }); else mentioned.push({ kind: 'channel', name, lacks: 'share' });
  });
  for (const f of ['systems_share', 'premises_share'] as const) { const x = g.num(r[f], 'share', f); if (x) d[f] = x; }
  for (const f of ['payroll', 'rent', 'other_fixed', 'owner'] as const) {
    if (open.has(f)) continue;
    const x = g.num(r[f], 'flow-or-share', f); if (x) d[f] = x;
  }
  if (!open.has('cash')) { const x = g.num(r.cash, 'money', 'cash'); if (x) d.cash = x; }
  if (!open.has('sales')) { const x = g.num(r.sales, 'flow', 'sales'); if (x) d.sales = x; }
  if (isObject(r.small_customers)) {
    const amount = g.num(r.small_customers.amount, 'flow-or-share', 'small_customers.amount');
    const pays_in = g.num(r.small_customers.pays_in, 'span', 'small_customers.pays_in');
    if (amount || pays_in) d.small_customers = { ...(amount ? { amount } : {}), ...(pays_in ? { pays_in } : {}) };
  }
  for (const p of list(r.existing_protections)) {
    const id = typeof p.id === 'string' ? p.id : '';
    const at = typeof p.quote === 'string' && p.quote.trim().length > 3 ? g.places(p.quote).filter((x) => !x.piece.banned.some((b) => x.start < b.end && x.end > b.start)) : [];
    if (options.protections && !options.protections.includes(id)) { g.refuse('existing_protections', 'not-in-list', p); continue; }
    if (id === '' || at.length === 0) { g.refuse('existing_protections', 'quote-not-found', p); continue; }
    if (d.existing_protections.some((x) => x.id === id)) continue;
    const e = at[0].piece.cell ? { start: 0, end: at[0].piece.text.length } : clauseAround(at[0].piece.text, at[0].start, at[0].end);
    d.existing_protections.push({ id, quote: at[0].piece.text.slice(e.start, e.end) });
  }
  for (const c of conflicts) {
    const chosen = (d as unknown as Record<string, Num | undefined>)[c.field];
    if (chosen && c.values.some((x) => same(x, chosen.v))) c.settled = chosen.v;
    else if (chosen) { delete (d as unknown as Record<string, unknown>)[c.field]; delete g.evidence[c.field]; }
  }
  const people = peopleIn(input);
  return { ...(people ? { people } : {}), draft: d, evidence: g.evidence, refused: g.refused, conflicts, mentioned, orders: input.orders, unused: leftOver(input, g, conflicts) };
}

const SIMPLE = new Set(['sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash']);

function yesNo(x: unknown, g: Gate, path: string): boolean | undefined {
  if (x === undefined || x === null) return undefined;
  if (!isObject(x) || typeof x.is !== 'boolean' || typeof x.quote !== 'string' || g.places(x.quote).length === 0) return g.refuse(path, 'no-quote', x);
  return x.is;
}

function peopleIn(input: Input): { v: number; quote: string } | undefined {
  const all = input.pieces.flatMap((p) => p.readings.filter((r) => r.people && Number.isInteger(r.v) && r.v > 0 && !p.banned.some((b) => r.start < b.end && r.end > b.start)).map((r) => ({ p, r })));
  if (new Set(all.map((x) => x.r.v)).size !== 1) return undefined;               // «six drivers and nine people»: which one?
  const { p, r } = all[0], c = clauseAround(p.text, r.start, r.end);
  return { v: r.v, quote: p.text.slice(c.start, c.end) };
}

/** Amounts, shares and spans of time that no field took: the reader asks the model about them once. */
function leftOver(input: Input, g: Gate, conflicts: Conflict[]): UnusedNumber[] {
  const out: UnusedNumber[] = [];
  const taken = Object.values(g.evidence);
  for (const p of input.pieces) {
    for (const r of p.readings) {
      if (r.weak || r.people || (r.small && !p.cell) || (p.cell && p.row === 0)) continue;
      if (p.banned.some((b) => r.start < b.end && r.end > b.start)) continue;
      if (taken.some((e) => e.source === p.source.id && (e.cell ?? '') === (p.cell ?? '') && r.start < e.end && r.end > e.start)) continue;
      if (conflicts.some((c) => c.values.includes(round(r.v)))) continue;              // already in front of the person
      const s = sentenceAround(p.text, r.start, r.end);
      const context = p.cell
        ? input.pieces.filter((q) => q.source === p.source && q.row === p.row).map((q) => q.text).join(' | ')
        : p.text.slice(s.start, s.end);
      out.push({ source: p.source.id, ...(p.cell ? { cell: p.cell } : {}), text: p.text.slice(r.start, r.span?.end ?? r.end), context });
    }
  }
  return out;
}

// ---- currency -------------------------------------------------------------------------------------------

const ISO = ('AED AFN ALL AMD AOA ARS AUD AZN BAM BDT BGN BHD BIF BND BOB BRL BSD BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR ' +
  'FJD GBP GEL GHS GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KRW KWD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP ' +
  'MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SLE SOS SRD SSP STN SYP SZL THB TJS ' +
  'TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW ZWL').split(' ');
const ISO_RE = new RegExp(`(?<![A-Za-z])(${ISO.join('|')})(?![A-Za-z])`, 'g');
const SIGNS: [RegExp, string][] = [[/€|\beuros?\b/i, 'EUR'], [/£|\bpounds sterling\b/i, 'GBP'], [/₹/, 'INR'], [/R\$|\breais\b/i, 'BRL'], [/₦|\bnairas?\b/i, 'NGN'], [/\bus\$|\bus dollars?\b/i, 'USD'], [/\bfrancs? cfa\b/i, 'XOF']];

/** The ISO code written by the owner, or the one a sign that belongs to one currency stands for. */
function currencyOf(input: Input, asked: unknown): string | null {
  const codes = new Map<string, number>();
  for (const m of input.allText.matchAll(ISO_RE)) codes.set(m[1], (codes.get(m[1]) ?? 0) + 1);
  if (typeof asked === 'string' && codes.has(asked.toUpperCase())) return asked.toUpperCase();
  if (codes.size === 1) { const only = [...codes.keys()][0]; if (!['ALL', 'TOP', 'TRY', 'MAD'].includes(only)) return only; }
  if (codes.size > 1) return null;
  const signs = SIGNS.filter(([re]) => re.test(input.allText)).map(([, c]) => c);
  return signs.length === 1 ? signs[0] : null;
}
