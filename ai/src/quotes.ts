// The quote rule. A model may point at a piece of the owner's text; the number that reaches the
// company is always the one this file reads in that piece, never the one the model wrote.

import { LEXICON, STOPWORDS, germanNumber, type Entry } from './number-words.ts';
import type { Lang, Period } from './types.ts';

// ---- folding: one plain form for comparing, with the way back to the original ---------------

export interface Folded {
  s: string;           // lower case, no accents, ASCII digits, single spaces
  at: number[];        // at[i] = position in the original of character i; one more entry for the end
}

const ZEROS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040];

function foldChar(ch: string): string {
  const cp = ch.codePointAt(0)!;
  if (cp < 128) return ch === '\t' || ch === '\n' || ch === '\r' ? ' ' : ch.toLowerCase();
  if (/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad\ufe0f\u20e3]/.test(ch)) return '';
  if (/\s/u.test(ch)) return ' ';
  if (/\p{Nd}/u.test(ch)) {
    for (const z of ZEROS) if (cp >= z && cp < z + 10) return String(cp - z);
  }
  if (/[\u2018\u2019\u201a\u201b\u2032\u02bc\u00b4]/.test(ch)) return "'";
  if (/[\u201c\u201d\u201e\u201f\u2033\u00ab\u00bb]/.test(ch)) return '"';
  if (/[\u2010-\u2015\u2212]/.test(ch)) return '-';
  const n = ch.normalize('NFKC').toLowerCase().normalize('NFD');
  if (/^[\d\u2044]+$/.test(n)) return n.includes('\u2044') ? ' ' + n.replace('\u2044', '/') : n;   // ½ -> « 1/2»
  return n.replace(/[\u0300-\u036f\u093c]/g, '').replace(/\u0901/g, '\u0902')
    .replace(/\u00df/g, 'ss').replace(/\u0153/g, 'oe').replace(/\u00e6/g, 'ae').replace(/\u2044/g, '/');
}

export function fold(text: string): Folded {
  let s = '';
  const at: number[] = [];
  for (let i = 0; i < text.length;) {
    const ch = String.fromCodePoint(text.codePointAt(i)!);
    for (const c of foldChar(ch)) {
      if (c === ' ' && s.endsWith(' ')) continue;
      s += c;
      at.push(i);
      for (let k = 1; k < c.length; k++) at.push(i);
    }
    i += ch.length;
  }
  at.push(text.length);
  return { s, at };
}

const WORD = /[\p{L}\p{M}\p{N}]/u;

/** Every place where the quote stands in the text (case, accents and spaces apart), widened to whole words and numbers. */
export function findQuote(text: string | Folded, quote: string): { start: number; end: number }[] {
  const f = typeof text === 'string' ? fold(text) : text;
  const q = fold(quote).s.trim().replace(/^["'.,;:()\s\u2026]+|["'.,;:()\s\u2026]+$/g, '');
  const found: { start: number; end: number }[] = [];
  if (q === '') return found;
  for (let i = f.s.indexOf(q); i >= 0; i = f.s.indexOf(q, i + 1)) {
    let a = i, b = i + q.length;
    // A piece that starts or ends inside a word or a number («40» in «40,000») is widened to all of it.
    while (a > 0 && (joined(f.s, a) || (WORD.test(f.s[a]) && WORD.test(f.s[a - 1])))) a--;
    while (b < f.s.length && (joined(f.s, b) || (WORD.test(f.s[b - 1]) && WORD.test(f.s[b])))) b++;
    found.push({ start: f.at[a], end: endOf(f, b) });
  }
  return found;
}
/** Is position i in the middle of a number such as 12,400 or 4.7? */
function joined(s: string, i: number): boolean {
  if (/\d/.test(s[i - 1] ?? '') && /[.,']/.test(s[i] ?? '') && /\d/.test(s[i + 1] ?? '')) return true;
  return /[.,']/.test(s[i - 1] ?? '') && /\d/.test(s[i] ?? '') && /\d/.test(s[i - 2] ?? '');
}
/** End in the original of the folded range that stops before character b. */
function endOf(f: Folded, b: number): number {
  if (b === 0) return 0;
  let j = b;
  while (j < f.at.length - 1 && f.at[j] === f.at[b - 1]) j++;
  let end = f.at[j];
  // a collapsed run of spaces belongs to nobody
  if (f.s[b - 1] !== ' ' && f.s[b] === ' ') end = f.at[b];
  return end;
}

// ---- languages ------------------------------------------------------------------------------

const STOP = Object.fromEntries(Object.entries(STOPWORDS).map(([k, v]) => [k, new Set(v.map((w) => fold(w).s))])) as Record<Lang, Set<string>>;

export function detectLang(text: string): Lang {
  const words = fold(text).s.match(/[\p{L}\p{M}]+/gu) ?? [];
  let best: Lang = 'en', top = 0;
  for (const lang of Object.keys(STOP) as Lang[]) {
    let n = 0;
    for (const w of words) if (STOP[lang].has(w)) n++;
    if (n > top) { top = n; best = lang; }
  }
  return best;
}

// ---- reading numbers ------------------------------------------------------------------------

export type SpanUnit = 'days' | 'months';

export interface Reading {
  v: number;                       // the number, with its thousand or lakh; percents and fractions on a scale of 100
  alt?: number;                    // the other way of reading «1.250»
  start: number; end: number;      // in the original text, number only
  text: string;
  how: 'digits' | 'words' | 'fraction';
  percent: boolean;
  span?: { v: number; unit: SpanUnit; end: number };   // «three weeks» -> 21 days
  people?: boolean;                // «eighty-six people»
  weak?: boolean;                  // «a month», «un mes»: a number only if nothing better is there
  small?: boolean;                 // plain small number with nothing around: a count, most of the time
}

interface Tok { k: 'num' | 'word' | 'sym'; s: string; a: number; b: number; v?: number; alt?: number; frac?: boolean }

export type Style = 'dot' | 'comma' | 'unknown';        // which sign separates the decimals

/** Which sign the writer uses for decimals, told by the numbers that leave no doubt. */
export function decimalStyle(text: string, lang?: Lang): Style {
  const s = fold(text).s;
  const count = (re: RegExp) => (s.match(re) ?? []).length;
  const comma = count(/(?<![\d.,])\d+,\d{1,2}(?![\d.,]*\d)/g) + count(/(?<![\d.,])\d{1,3}(?:\.\d{3}){2,}/g) + count(/\d\.\d{3},\d/g);
  const dot = count(/(?<![\d.,])\d+\.\d{1,2}(?![\d.,]*\d)/g) + count(/(?<![\d.,])\d{1,3}(?:,\d{2,3}){2,}/g) + count(/\d,\d{3}\.\d/g);
  if (comma !== dot) return comma > dot ? 'comma' : 'dot';
  if (lang) return lang === 'en' || lang === 'hi' ? 'dot' : 'comma';
  return 'unknown';
}

const MONEY_BEFORE = /(?:^|[^\p{L}])(?:eur|usd|gbp|inr|rs|cop|mxn|brl|aoa|crc|uyu|xpf|ghs|chf|cad|aud|nzd|ngn|kes|ksh|zar|pkr|clp|ars|pen|jpy|cny|us|r|sek|nok|dkk|pln|czk|huf|try|aed|sar|egp|mad|tnd|xof|xaf|php|idr|vnd|thb|myr|sgd|hkd|bdt|lkr|npr|tzs|ugx|rwf|etb|zmw|bwp|mzn|gtq|hnl|nio|pyg|bob|dop|ht)$/u;

function readDigits(f: Folded, text: string, i: number, style: Style): Tok | null {
  const s = f.s;
  const newline = (from: number, to: number) => /[\n\r]/.test(text.slice(f.at[from], f.at[to]));
  const make = (b: number, v: number, alt?: number): Tok => ({ k: 'num', s: s.slice(i, b), a: i, b, v, alt });
  // 12 800 000 and 12'800'000
  const grouped = /\d{1,3}(?:( |')\d{3})(?:\1\d{3})*(?!\d)(?:[.,]\d{1,2}(?!\d))?/y;
  grouped.lastIndex = i;
  const g = grouped.exec(s);
  if (g && !(g[1] === ' ' && newline(i, i + g[0].length))) {
    return make(i + g[0].length, Number(g[0].replace(/[ ']/g, '').replace(',', '.')));
  }
  const plain = /\d+(?:[.,]\d+)*/y;
  plain.lastIndex = i;
  const m = plain.exec(s)![0];
  const end = i + m.length;
  // one third written 1/3; dates and hours are not amounts
  const slash = /^\/(\d{1,2})(?![\d/])/.exec(s.slice(end));
  if (slash) {
    const n = Number(m), d = Number(slash[1]);
    if (n > 0 && n < d && [2, 3, 4, 5, 6, 8, 10].includes(d)) return { ...make(end + slash[0].length, n / d), frac: true };
    return { k: 'sym', s: m + slash[0], a: i, b: end + slash[0].length };
  }
  const longDate = /^(?:[-/]\d{1,4}){2}|^:\d{2}/.exec(s.slice(end));
  if (longDate) return { k: 'sym', s: m, a: i, b: end + longDate[0].length };
  const seps = m.replace(/\d/g, '');
  if (seps === '') return make(end, Number(m));
  const parts = m.split(/[.,]/);
  const last = parts[parts.length - 1];
  const head = parts.slice(0, -1);
  if (/^([.,])(?!\1)[.,]$|^([.,])\2+(?!\2)[.,]$/.test(seps)) return make(end, Number(head.join('') + '.' + last));   // 1.234,56
  if (new Set(seps).size > 1) return { k: 'sym', s: m, a: i, b: end };
  if (seps.length > 1) {
    // 1.200.000 and 2,80,000 are amounts; 12.10.2026 is a date
    const ok = last.length === 3 && head.slice(1).every((p) => p.length === 3 || p.length === 2) && head[0].length <= 3;
    return ok ? make(end, Number(parts.join(''))) : { k: 'sym', s: m, a: i, b: end };
  }
  if (last.length !== 3 || head[0].length > 3 || head[0] === '0') return make(end, Number(head[0] + '.' + last));
  // «1.250»: a thousand or one and a quarter. Thousands first; the other reading is kept at hand.
  const asDecimal = Number(head[0] + '.' + last), asThousand = Number(head[0] + last);
  const decimalSign = style === 'unknown' ? null : style === 'dot' ? '.' : ',';
  const scaled = /^ ?(?:millon|millones|million|millions|millionen|milhao|milhoes|mio|mn|lakh|lac|crore|\u0932\u093e\u0916|\u0915\u0930\u094b\u0922)/.test(s.slice(end));
  return scaled && seps === decimalSign ? make(end, asDecimal, asThousand) : make(end, asThousand, asDecimal);
}

function tokens(f: Folded, text: string, style: Style): Tok[] {
  const out: Tok[] = [];
  const s = f.s;
  const word = /[\p{L}\p{M}]+/uy;
  for (let i = 0; i < s.length;) {
    if (/\d/.test(s[i])) {
      const glued = i > 0 && /[\p{L}\p{M}_]/u.test(s[i - 1]);
      if (glued && !MONEY_BEFORE.test(s.slice(Math.max(0, i - 6), i))) {      // «B2», «covid19»: a name, not a number
        const run = /[\p{L}\p{M}\d.,_]+/uy; run.lastIndex = i;
        const b = i + run.exec(s)![0].length;
        out.push({ k: 'sym', s: s.slice(i, b), a: i, b }); i = b; continue;
      }
      const t = readDigits(f, text, i, style)!;
      out.push(t); i = t.b; continue;
    }
    word.lastIndex = i;
    const m = word.exec(s);
    if (m) { out.push({ k: 'word', s: m[0], a: i, b: i + m[0].length }); i += m[0].length; continue; }
    const hyphen = s[i] === '-' && i > 0 && /\p{L}|\p{M}/u.test(s[i - 1]) && /\p{L}|\d/u.test(s[i + 1] ?? '');      // eighty-six
    if (s[i] !== ' ' && !hyphen) out.push({ k: 'sym', s: s[i], a: i, b: i + 1 });
    i++;
  }
  return out;
}

const B = '(?<![\\p{L}\\p{M}\\p{N}])', E = '(?![\\p{L}\\p{M}\\p{N}])';
const PERCENT = new RegExp(`^ ?(?:%|(?:percents?|per cent|pct|por ?ciento|por ?cento|pour ?cent|prozent|pratishat|pratishath|feesadi?|fisadi?|feesad|\u092a\u094d\u0930\u0924\u093f\u0936\u0924|\u092b\u0940\u0938\u0926\u0940|\u092b\u0940\u0938\u0926)${E})`, 'u');

const SPAN: [RegExp, SpanUnit, number][] = ([
  ['days?|dias?|jours?|tage?n?|din|dinon?|\u0926\u093f\u0928|\u0926\u093f\u0928\u094b\u0902', 'days', 1],
  ['weeks?|semanas?|semaines?|wochen?|haft[ea]|hafton|\u0939\u092b\u094d\u0924[\u0947\u093e]|\u0939\u092b\u094d\u0924\u094b\u0902|\u0938\u092a\u094d\u0924\u093e\u0939', 'days', 7],
  ['fortnights?', 'days', 14], ['quincenas?|quinzenas?', 'days', 15],
  ['months?|mes|meses|mois|monat|monate|monaten|monats|mahin[ae]|mahinon?|maheen[ae]|maheenon?|\u092e\u0939\u0940\u0928[\u093e\u0947]|\u092e\u0939\u0940\u0928\u094b\u0902|\u092e\u093e\u0939', 'months', 1],
  ['quarters?|trimestres?|quartale?n?|timahi|timaahi|\u0924\u093f\u092e\u093e\u0939\u0940', 'months', 3],
  ['semest(?:re|er)s?', 'months', 6],
  ['years?|anos?|ans?|annees?|jahre?n?|saal|sal|\u0938\u093e\u0932|\u0935\u0930\u094d\u0937', 'months', 12],
] as [string, SpanUnit, number][]).map(([w, unit, k]) => [
  new RegExp(`^(?:-| )?(?:of |de |d')?(?:(?:calendar|working|business|bank|net|full|dias?|dia|habiles|naturales|corridos|uteis|ouvres|ouvrables|volle|ganze|more|further|autres|outros|otros) )?(?:${w})${E}`, 'u'), unit, k]);
const HALF_AFTER = /^ (?:y medio|y media|e meio|e meia|et demie?|and a half)(?![\p{L}\p{M}])/u;
const PEOPLE = new RegExp(`^ (?:\\p{L}+ )?(?:people|persons?|employees|workers|staff members|colleagues|of us|personas|empleados|empleadas|trabajadores|trabajadoras|pessoas|funcionarios|empregados|trabalhadores|colaboradores|personnes|salaries|employes|ouvriers|leute|mitarbeiter\\p{L}*|angestellten?|personen|beschaftigten?|log|logon|karmchari|\u0932\u094b\u0917|\u0932\u094b\u0917\u094b\u0902|\u0915\u0930\u094d\u092e\u091a\u093e\u0930\u0940)${E}`, 'u');
const OUT_OF = /^ (?:out of(?: every)?|in(?: every)?|of every|de cada|em cada|sur|von|mein se|me se|\u092e\u0947\u0902 \u0938\u0947) /;

/**
 * Every number written in the text, in digits or in words. `langs` says whose words to look for;
 * without it the language is detected and English is read as well.
 */
export function numbersIn(text: string, langs?: Lang[], style?: Style): Reading[] {
  const f = fold(text);
  const main = langs?.[0] ?? detectLang(text);
  const use: Lang[] = langs ?? (main === 'en' ? ['en'] : [main, 'en']);
  const toks = tokens(f, text, style ?? decimalStyle(text, main));
  const out: Reading[] = [];
  for (let i = 0; i < toks.length;) {
    const r = phrase(f, toks, i, use);
    if (!r) {
      const h = spanAndHalf(f, text, toks[i]);
      if (h) out.push(h);
      i++; continue;
    }
    const reading = finish(f, text, toks, r);
    out.push(reading);
    i = r.next;
    const seen = Math.max(reading.end, reading.weak ? 0 : reading.span?.end ?? 0);      // «por ciento» holds no second number
    while (i < toks.length && f.at[toks[i].a] < seen) i++;
  }
  return mergeRatios(f, text, out);
}

/** «mes y medio», with no number before. */
function spanAndHalf(f: Folded, text: string, t: Tok): Reading | null {
  if (t.k !== 'word') return null;
  for (const [re, unit, k] of SPAN) {
    const m = re.exec(f.s.slice(t.a));
    if (!m) continue;
    const h = HALF_AFTER.exec(f.s.slice(t.a + m[0].length));
    if (!h) return null;
    const start = f.at[t.a], end = endOf(f, t.a + m[0].length + h[0].length);
    return { v: 1.5, start, end, text: text.slice(start, end), how: 'words', percent: false, span: { v: 1.5 * k, unit, end } };
  }
  return null;
}

interface Phrase { a: number; b: number; next: number; v: number; alt?: number; how: Reading['how']; fraction: boolean; weak: boolean; article: boolean }

function lookup(w: string, use: Lang[]): Entry | undefined {
  for (const lang of use) {
    const e = Object.hasOwn(LEXICON[lang], w) ? LEXICON[lang][w] : undefined;
    // English articles next to another language are noise («a» is a preposition in Spanish)
    if (e && !(e.t === 'article' && lang !== use[0])) return e;
    if (lang === 'de') { const n = germanNumber(w); if (!Number.isNaN(n)) return { t: 'unit', v: n, weak: n === 1 }; }
  }
  return undefined;
}

/** Longest number that starts at token i. */
function phrase(f: Folded, toks: Tok[], i: number, use: Lang[]): Phrase | null {
  const first = toks[i];
  if (first.k === 'sym') return null;
  const french = use[0] === 'fr';
  let total = 0, cur = 0, lastScale = Infinity, any = false, weak = false, digits = false, article = false, words = false;
  let alt: number | undefined, fraction = false, hindi: { add: number; alone: number } | null = null, half = false;
  let j = i, good = -1;                                 // good = last token that belongs to a complete number
  const gap = (x: Tok, y: Tok) => /^[ -]?$/.test(f.s.slice(x.b, y.a));
  const fits = (v: number) => {
    if (digits || !Number.isInteger(cur)) return false;
    if (cur === 0) return true;
    if (v >= 100) return false;
    if (v >= 10) return cur % 100 === 0 || (french && v < 20 && (cur % 100 === 60 || cur % 100 === 80));
    return cur % 100 === 0 || (cur % 10 === 0 && cur % 100 !== 10 && use[0] !== 'hi') || (french && [10, 70, 90].includes(cur % 100) && v >= 7);
  };
  for (; j < toks.length; j++) {
    const t = toks[j];
    if (j > i && !gap(toks[j - 1], t)) break;
    if (t.k === 'sym') break;
    if (t.k === 'num') {
      if (half || (any && !(cur === 0 && total > 0 && nextScale(toks, j, use) < lastScale))) break;
      if (article) break;
      cur = t.v!; alt = any ? undefined : t.alt; digits = true; any = true; good = j; weak = false;
      if (hindi) { cur += hindi.add; hindi = null; }
      if (t.frac) { fraction = true; j++; break; }
      // 2 1/2
      const n = toks[j + 1];
      if (n?.k === 'num' && n.frac && gap(t, n)) { cur += n.v!; good = ++j; }
      continue;
    }
    let e = lookup(t.s, use);
    if (!e) break;
    if ((t.s === 'saath' || t.s === 'sath') && toks[j - 1]?.s === 'ke') break;       // «ke saath» = with
    if (e.t === 'and') {
      const n = toks[j + 1];
      if (!any || !n || n.k !== 'word' || !gap(t, n)) break;
      const ne = lookup(n.s, use);
      if (ne?.t === 'half' || (ne?.t === 'article' && toks[j + 2]?.s === 'half') || (n.s === 'half')) {
        const step = cur === 0 && total > 0 && lastScale < Infinity ? lastScale : 1;
        if (step > 1) total += step / 2; else cur += 0.5;
        j += ne?.t === 'article' ? 2 : 1; good = j; words = true; continue;
      }
      if (ne?.t === 'unit' && fits(ne.v) && !(ne.weak && cur < 20 && total === 0) && !(digits)) continue;
      break;
    }
    if (e.t === 'article') { if (any || article) break; article = true; continue; }
    if (e.t === 'hindi') { if (any || hindi) break; hindi = e; words = true; if (!Number.isNaN(e.alone)) good = -1; continue; }
    if (e.t === 'half') { if (any && !(weak && cur === 1)) break; half = true; cur = 0; any = false; weak = false; good = -1; words = true; continue; }
    if (e.t === 'unit') {
      if (half) break;
      if (french && e.v === 20 && cur % 100 === 4 && !digits) { cur = cur - 4 + 80; good = j; continue; }
      if (!fits(e.v)) break;
      weak = !any && !!e.weak; cur += e.v; any = true; words = true; good = j;
      if (hindi) { cur += hindi.add; hindi = null; weak = false; }
      continue;
    }
    if (e.t === 'hundred') {
      if (half || cur >= 100 || (cur === 0 && any && total === 0)) break;
      if (hindi) { cur = Number.isNaN(hindi.alone) ? NaN : hindi.alone; hindi = null; }
      cur = (cur || 1) * 100; any = true; weak = false; words = true; good = j; digits = false; continue;
    }
    if (e.t === 'group') {
      if (half) { cur = e.v / 2; half = false; } else cur = (cur || 1) * e.v;
      any = true; weak = false; words = true; good = j; j++; break;
    }
    if (e.t === 'scale') {
      if (e.after === 'digits' && !(digits && toks[j - 1]?.k === 'num')) break;
      if (e.after === 'number' && !any && !hindi && !half) break;
      if (e.after === 'digits' && /^(m|k)$/.test(t.s) && f.s[t.a - 1] === ' ' && !/^ ?[€$£₹]/.test(f.s.slice(t.b)) && t.s === 'm') break;   // «5 m» are metres
      if (hindi) { cur = hindi.alone; hindi = null; if (Number.isNaN(cur)) break; }
      if (half) { cur = 0.5; half = false; }
      if (total > 0 && e.v > lastScale) { total = (total + cur) * e.v; } else total += (cur || (any && total > 0 ? 0 : 1)) * e.v;
      if (alt !== undefined) alt *= e.v;
      lastScale = e.v; cur = 0; any = true; weak = false; digits = false; words ||= e.after !== 'digits'; good = j; continue;
    }
    if (e.t === 'fraction') {
      const count = any && total === 0 && cur >= 1 && cur < 10 && Number.isInteger(cur) ? cur : 0;
      if (any && !count) break;
      const tail = f.s.slice(t.b);
      const of = /^ (?:of|de|del|da|do|das|dos|du|des|d'|von|vom|der|ka|ki|ke|\u0915\u093e|\u0915\u0940|\u0915\u0947)(?![\p{L}\p{M}])/u.test(tail) || /^ d'/.test(tail);
      const part = /^ (?:parte|partes|part|hissa|\u0939\u093f\u0938\u094d\u0938\u093e)(?![\p{L}\p{M}])/u.exec(tail);
      if (e.needs === 'of' && !(of && (article || count)) && count < 2) break;
      if (e.needs === 'part' && !part) break;
      if (e.needs === 'count' && !count && !article) break;
      let v = e.v * (count || 1);
      good = j; words = true; any = true; weak = false; fraction = true;
      if (part) { good = ++j; }
      // half a million, a quarter of a crore
      let k = j + 1;
      while (toks[k]?.k === 'word' && /^(?:of|a|an|de|un|d|eine|einer|ein)$/.test(toks[k].s) && k < j + 4) k++;
      const s = toks[k]?.k === 'word' ? lookup(toks[k].s, use) : undefined;
      if (s?.t === 'scale' && s.after !== 'digits') { v *= s.v; fraction = false; good = k; j = k; }
      if (s?.t === 'group') { v *= s.v; fraction = false; good = k; j = k; }
      cur = v; j++; break;
    }
  }
  if (hindi && !Number.isNaN(hindi.alone) && good < 0) {        // «sava mahina» = a month and a quarter
    cur = hindi.alone; good = j - 1; any = true;
  }
  if (half && good < 0) {                                       // «medio mes», «ein halbes Jahr»
    const end = toks[j - 1];
    if (!SPAN.some(([re]) => re.test(f.s.slice(end.b)))) return null;
    cur = 0.5; good = j - 1; any = true; words = true;
  }
  if (article && good < 0) {                                    // «a month»: one month, if nothing better is around
    if (!SPAN.some(([re]) => re.test(f.s.slice(first.b)))) return null;
    return { a: first.a, b: first.b, next: i + 1, v: 1, how: 'words', fraction: false, weak: true, article: true };
  }
  if (good < 0) return null;
  const v = total + cur;
  if (!Number.isFinite(v)) return null;
  return {
    a: first.a, b: toks[good].b, next: good + 1, v, alt: digits || alt !== undefined ? alt : undefined,
    how: fraction ? 'fraction' : words && !toks.slice(i, good + 1).some((t) => t.k === 'num') ? 'words' : 'digits', fraction, weak, article: false,
  };
}

function nextScale(toks: Tok[], j: number, use: Lang[]): number {
  const n = toks[j + 1];
  const e = n?.k === 'word' ? lookup(n.s, use) : undefined;
  return e?.t === 'scale' ? e.v : Infinity;
}

function finish(f: Folded, text: string, toks: Tok[], p: Phrase): Reading {
  const after = f.s.slice(p.b);
  const start = f.at[p.a], end = endOf(f, p.b);
  const r: Reading = { v: p.v, start, end, text: text.slice(start, end), how: p.how, percent: false };
  if (p.alt !== undefined && p.alt !== p.v) r.alt = p.alt;
  if (p.weak) r.weak = true;
  const halfOf = p.fraction && p.v === 0.5 ? /^ (?:of )?(?:an?|une?|de|d'une?)(?= )/.exec(after) : null;      // «half a year»
  for (const [re, unit, k] of SPAN) {
    if (p.fraction && p.v !== 0.5) break;
    const lead = halfOf ? halfOf[0].length : 0;
    const m = re.exec(after.slice(lead));
    // a big number next to «month» is money per month, not a span of time
    if (!m || p.v >= 1000 || (p.how === 'digits' && /^-?\s?(?:mes|mois)/.test(m[0]) && p.v >= 1000)) continue;
    let n = p.v;
    const h = HALF_AFTER.exec(after.slice(lead + m[0].length));
    if (h) { n += 0.5; delete r.weak; }
    r.span = { v: n * k, unit, end: endOf(f, p.b + lead + m[0].length + (h ? h[0].length : 0)) };
    break;
  }
  const pc = r.span ? null : PERCENT.exec(after);
  if (pc && !p.article) { r.percent = true; r.end = endOf(f, p.b + pc[0].length); r.text = text.slice(start, r.end); if (r.weak) delete r.weak; }
  else if (p.fraction && !r.span) { r.percent = true; r.v = p.v * 100; }
  if (PEOPLE.test(after)) r.people = true;
  if (!r.percent && !r.span && !r.people && Number.isInteger(r.v) && r.v < 100) r.small = true;
  return r;
}

/** «three out of ten», «3 de cada 10», «drei von zehn», «das mein se teen» are shares. */
function mergeRatios(f: Folded, text: string, list: Reading[]): Reading[] {
  const out: Reading[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i], b = list[i + 1];
    if (b && !a.percent && !b.percent && !a.span && !b.span && a.v > 0 && b.v > 0) {
      const between = fold(text.slice(a.end, b.start)).s;
      if (OUT_OF.test(between) && between.replace(OUT_OF, '') === '') {
        const swapped = /mein se|me se|\u092e\u0947\u0902 \u0938\u0947/.test(between);
        const n = swapped ? b.v : a.v, d = swapped ? a.v : b.v;
        if (n < d && d <= 100 && Number.isInteger(n) && Number.isInteger(d)) {
          out.push({ v: (100 * n) / d, start: a.start, end: b.end, text: text.slice(a.start, b.end), how: 'fraction', percent: true });
          i++; continue;
        }
      }
    }
    out.push(a);
  }
  return out;
}

// ---- periods of money -------------------------------------------------------------------------

const EACH = '(?:per|a|an|each|every|the|this|last|al|por|cada|ao|a la|la|el|par|chaque|le|l\'|cet|cette|pro|je|jeden|jede|jedes|im|am|die|der|das|har|prati|ek|\u0939\u0930|\u092a\u094d\u0930\u0924\u093f|/)';
const PERIODS: [Period, RegExp][] = ([
  ['month', `${B}(?:months?|monthly|mo|mes|meses|mensual|mensuales|mensualmente|mensal|mensais|mensalmente|mois|mensuel|mensuels|mensuelle|mensuelles|mensuellement|monat|monate|monats|monatlich|monatliche[nrs]?|mahin[ae]|maheen[ae]|mahinewar|\u092e\u0939\u0940\u0928[\u093e\u0947]|\u092e\u093e\u0939|\u092e\u093e\u0938\u093f\u0915|\u092e\u093e\u0939\u0935\u093e\u0930)${E}`],
  ['year', `${B}(?:years?|yearly|annual|annually|annum|p\\.a\\.|ano|anos|anual|anuales|anualmente|anuais|an|ans|annee|annees|annuel|annuels|annuelle|annuelles|annuellement|jahr|jahre|jahres|jahrlich|jaehrlich|jahrliche[nrs]?|jahresumsatz|saal|salana|saalana|varshik|\u0938\u093e\u0932|\u0938\u093e\u0932\u093e\u0928\u093e|\u0935\u093e\u0930\u094d\u0937\u093f\u0915|\u0935\u0930\u094d\u0937)${E}`],
  ['quarter', `${B}(?:${EACH} ?(?:quarter|trimestre|quartal)|quarterly|trimestral|trimestrales|trimestrais|trimestriel|trimestriels|trimestrielle|trimestrielles|quartalsweise|vierteljahrlich|vierteljahrliche[nrs]?|timahi|timaahi|\u0924\u093f\u092e\u093e\u0939\u0940)${E}(?! of)`],
  ['week', `${B}(?:${EACH} ?(?:week|semana|semaine|woche|hafte|hafta|\u0939\u092b\u094d\u0924\u0947|\u0939\u092b\u094d\u0924\u093e|\u0938\u092a\u094d\u0924\u093e\u0939)|weekly|semanal|semanales|semanais|semanalmente|hebdomadaire|hebdomadaires|wochentlich|woechentlich|wochentliche[nrs]?|saptahik|\u0938\u093e\u092a\u094d\u0924\u093e\u0939\u093f\u0915)${E}`],
  ['day', `${B}(?:${EACH} ?(?:day|dia|jour|tag|din|\u0926\u093f\u0928)|daily|diario|diarios|diaria|diarias|diariamente|journalier|journaliers|journaliere|quotidien|quotidienne|quotidiennement|taglich|taeglich|tagliche[nrs]?|roz|rozana|roj|\u0930\u094b\u091c|\u0930\u094b\u091c\u093e\u0928\u093e|\u0926\u0948\u0928\u093f\u0915)${E}`],
] as [Period, string][]).map(([p, re]) => [p, new RegExp(re, 'gu')]);

export interface PeriodMention { period: Period; start: number; end: number }

/** «a month», «mensual», «pro Quartal»… leaving out spans of time such as «30 days». */
export function periodsIn(text: string, readings: Reading[] = numbersIn(text)): PeriodMention[] {
  const f = fold(text);
  const out: PeriodMention[] = [];
  for (const [period, re] of PERIODS) {
    for (const m of f.s.matchAll(re)) {
      const start = f.at[m.index], end = endOf(f, m.index + m[0].length);
      if (period === 'year' && /^ans?$/.test(m[0]) && !/(?:par|l'|l' ?|les?|cet) ?$/.test(f.s.slice(0, m.index))) continue;      // English «an»
      if (readings.some((r) => r.span && !r.weak && start < r.span.end && end > r.start)) continue;
      out.push({ period, start, end });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

// ---- the piece of text around a number ----------------------------------------------------------

const STOP_AT = /[.!?\u0964\u2026](?=\s|$)|[\n;]|[,:](?=\s)/g;
const STOP_SENTENCE = /[.!?\u0964\u2026](?=\s|$)|\n\s*\n/g;

function around(text: string, start: number, end: number, stops: RegExp): { start: number; end: number } {
  let a = 0, b = text.length;
  for (const m of text.matchAll(stops)) {
    if (m.index + m[0].length <= start) a = m.index + m[0].length;
    else if (m.index >= end) { b = m.index; break; }
  }
  while (a < start && /[\s,;:"'()]/.test(text[a])) a++;
  while (b > end && /\s/.test(text[b - 1])) b--;
  return { start: a, end: b };
}
/** The clause that holds the number: what the person sees as their own words. */
export const clauseAround = (text: string, start: number, end: number) => around(text, start, end, STOP_AT);
export const sentenceAround = (text: string, start: number, end: number) => around(text, start, end, STOP_SENTENCE);

/** Period of a money figure: the nearest one said in its clause, else in its sentence. */
export function periodNear(text: string, r: { start: number; end: number }, mentions: PeriodMention[]): Period | null {
  for (const area of [clauseAround(text, r.start, r.end), sentenceAround(text, r.start, r.end)]) {
    let best: PeriodMention | null = null, dist = Infinity;
    for (const m of mentions) {
      if (m.start < area.start || m.end > area.end) continue;
      const d = m.start >= r.end ? m.start - r.end : (r.start - m.end) * 1.5 + 4;      // the period usually comes after
      if (d < dist) { dist = d; best = m; }
    }
    if (best) return best.period;
  }
  return null;
}

// ---- comparing ------------------------------------------------------------------------------------

export function same(a: number, b: number, tolerance = 0.006): boolean {
  return a === b || Math.abs(a - b) <= tolerance * Math.max(Math.abs(a), Math.abs(b));
}

/** 40 for «40k», 2.4 for «2.4 lakh»: the right digits on the wrong scale. */
export function scaleSlip(a: number, b: number): boolean {
  if (!(a > 0 && b > 0)) return false;
  const p = Math.log10(a / b);
  return Math.abs(p) > 0.5 && Math.abs(p - Math.round(p)) < 0.003;
}

const EACH_ONE = new RegExp(`${B}(?:each|apiece|per (?:person|head|employee|worker|piece)|cada un[oa]|c/u|por (?:persona|cabeza|empleado|pessoa|cabeca)|cada|chacune?|par (?:personne|tete|salarie)|jeweils|je|pro (?:kopf|person)|har ek|prati vyakti|\u0939\u0930 \u090f\u0915|\u092a\u094d\u0930\u0924\u094d\u092f\u0947\u0915)${E}`, 'u');
/** «six drivers at 3,000 each»: the only sum that code works out by itself. */
export function eachProduct(text: string, readings: Reading[], v: number): [Reading, Reading] | null {
  if (!EACH_ONE.test(fold(text).s)) return null;
  for (const a of readings) for (const b of readings) {
    if (a !== b && a.v < b.v && Number.isInteger(a.v) && a.v >= 2 && a.v < 1000 && !a.percent && !a.span && !b.percent && !b.span && same(a.v * b.v, v)) return [a, b];
  }
  return null;
}

// ---- cells that are only a period, and months ----------------------------------------------------------

/** A cell such as «month», «Woche» or «माह» names the period of its row. */
export function barePeriod(cell: string): Period | null {
  const s = fold(cell).s.trim().replace(/^(?:per|por|par|pro|je|a|al|\/) ?/, '');
  const [first] = SPAN.filter(([re]) => { const m = re.exec(s); return !!m && m[0].length === s.length; });
  if (!first) return null;
  const [, unit, k] = first;
  return unit === 'months' ? (k === 1 ? 'month' : k === 3 ? 'quarter' : k === 12 ? 'year' : null) : k === 1 ? 'day' : k === 7 ? 'week' : null;
}

const MONTHS: string[] = [
  'january jan enero janeiro janvier januar janvari janwari janavari \u091c\u0928\u0935\u0930\u0940',
  'february feb febrero fevereiro fevrier februar farvari farwari \u092b\u0930\u0935\u0930\u0940',
  'march marzo marco mars marz maerz march \u092e\u093e\u0930\u094d\u091a',
  'april abril avril aprail \u0905\u092a\u094d\u0930\u0948\u0932',
  'may mayo maio mai \u092e\u0908',
  'june junio junho juin juni joon \u091c\u0942\u0928',
  'july julio julho juillet juli julai julaai \u091c\u0941\u0932\u093e\u0908',
  'august agosto aout agast \u0905\u0917\u0938\u094d\u0924',
  'september septiembre setiembre setembro septembre sitambar \u0938\u093f\u0924\u0902\u092c\u0930 \u0938\u093f\u0924\u092e\u094d\u092c\u0930',
  'october octubre outubro octobre oktober aktubar aktoobar \u0905\u0915\u094d\u091f\u0942\u092c\u0930 \u0905\u0915\u094d\u0924\u0942\u092c\u0930',
  'november noviembre novembro novembre navambar \u0928\u0935\u0902\u092c\u0930 \u0928\u0935\u092e\u094d\u092c\u0930',
  'december diciembre dezembro decembre dezember disambar \u0926\u093f\u0938\u0902\u092c\u0930 \u0926\u093f\u0938\u092e\u094d\u092c\u0930 christmas navidad natal noel weihnachten',
];
const MONTH_OF = new Map<string, number>();
MONTHS.forEach((names, i) => { for (const n of names.split(' ')) MONTH_OF.set(fold(n).s, i + 1); });

/** Months named in the text; «June to August» counts the months in between. */
export function monthsIn(text: string): number[] {
  const f = fold(text);
  const found: { m: number; a: number; b: number }[] = [];
  for (const w of f.s.matchAll(/[\p{L}\p{M}]+/gu)) {
    const m = MONTH_OF.get(w[0]);
    if (m) found.push({ m, a: w.index, b: w.index + w[0].length });
  }
  const out = new Set(found.map((x) => x.m));
  for (let i = 1; i < found.length; i++) {
    const between = f.s.slice(found[i - 1].b, found[i].a);
    if (!/^ ?(?:-|to|through|thru|till|until|a|al|hasta|ate|a o|ao|au|jusqu'?(?:a|en|au)|bis|se|\u0938\u0947) ?$/.test(between)) continue;
    for (let m = found[i - 1].m; m !== found[i].m; m = (m % 12) + 1) out.add(m);
  }
  return [...out].sort((a, b) => a - b);
}
