// Is a figure written whole? The reader finds numbers (quotes.ts, frozen with it) and says where each one starts and ends. This file looks at
// what touches it: a minus sign on the other side of the «$», the parentheses of accountants, «1e6», «10⁶», a «Mio.» that nobody read,
// the «(£000)» of a heading. It never works out another figure: it says that this one cannot be taken as it is, and somebody asks.

import { MONEY } from './currency.ts';
import { LEXICON } from './number-words.ts';
import { decimalStyle, fold } from './quotes.ts';
import type { Lang } from './types.ts';

export type Flaw = 'negative' | 'not-whole';
export interface Look {
  kind: 'money' | 'share' | 'span';
  lang: Lang;
  alone?: boolean;               // the text is a cell or an answer: nothing in it is a list or a sentence
  below?: boolean;               // it can be under zero, as the money in the bank: a sign that is not clear is asked about
  named?: boolean;               // it stands beside a name: «Hotel Sol (12,000)» is not under zero
  product?: boolean;             // «6 x 3,000», worked out whole by the reader
}

const L = '(?<![\\p{L}\\p{M}\\p{N}])', R = '(?![\\p{L}\\p{M}\\p{N}])';
const SIGN = new RegExp(`-( ?)(?:${MONEY}[ .:]?)?( ?)$`, 'u');
/** «más o menos 500» and «au moins 500» are not under zero. */
const MINUS_WORD = new RegExp(`(?<!${L}(?:mas o|al|por lo|cuando|pelo|ao|mais ou|plus ou|au|du|pas|a|not|nicht|no|nao|non) )${L}(?:minus|menos|moins|negativ[aoe]?|negatif|negative|maainas|\u092e\u093e\u0907\u0928\u0938)[ :]*(?:${MONEY} ?)?$`, 'u');
const UNDER = "overdrawn|over ?drawn|in the red|below zero|under zero|en rojo|(?:numeros|cifras) rojos?|sobregirad\\p{L}*|en descubierto|no vermelho|a descoberto|a decouvert|dans le rouge|im minus|im soll|uberzogen|ueberzogen|roten? zahlen|ghate mein|minus mein|overdraft mein|\u0918\u093e\u091f\u0947 \u092e\u0947\u0902";
const UNDER_BEFORE = new RegExp(`${L}(?:${UNDER})(?: \\p{L}+){0,3}[ :,]*(?:${MONEY} ?)?$`, 'u'), UNDER_AFTER = new RegExp(`^ ?(?:${MONEY})?(?: \\p{L}+){0,2} ?${L}(?:${UNDER}|negativ[aoe]?s?|negatif|negative|minus|dr|od)${R}`, 'u');
const OPEN = new RegExp(`\\( ?(?:${MONEY} ?)?$`, 'u'), CLOSE = new RegExp(`^ ?(?:${MONEY})?\\.? ?\\)`, 'u');
/** «Rent - 900, wages - 8,000»: when the dash comes before several figures it separates, it does not subtract. */
const DASHES = new RegExp(`[\\p{L})] [-] (?:${MONEY} ?)?\\d`, 'gu');

function signOf(text: string, s: string, at: number[], a: number, b: number, o: Look): Flaw | null {
  const before = s.slice(0, a), after = s.slice(b);
  const m = SIGN.exec(before);
  if (m) {
    const i = m.index, raw = text.slice(at[i], at[i] + 1), prev = before.slice(0, i), glued = m[1] === '' && (m[2] === '' || m[0].length > 2), real = raw === '\u2212' || raw === '\uff0d' || raw === '\ufe63', dash = raw === '\u2014' || raw === '\u2015';
    if (/\d ?(?:\p{Sc}|%)? ?$/u.test(prev)) { if (real) return 'not-whole'; }                          // «30-40» is a range; «1,000 − 500» is a sum to do
    else if (/[\p{L}\p{M}]$/u.test(prev) && !new RegExp(`${MONEY}$`, 'u').test(prev)) { if (o.below) return 'not-whole'; }      // «cash-500»
    else if (real || (glued && !dash)) return 'negative';
    else if (prev.trim() === '' && o.alone) return 'negative';                                           // «- 500», and nothing else
    else if (o.below && prev.trim() !== '' && !/\n\s*$/.test(text.slice(0, at[i])) && (s.match(DASHES) ?? []).length < 2) return 'not-whole';      // «Cash - 500»
  }
  if (MINUS_WORD.test(before)) return 'negative';
  if (new RegExp(`^(?: ?${MONEY})?-(?=$|[ ;)|]|[,.](?!\\d))`, 'u').test(after) || (o.alone && after === ' -')) return 'negative';       // «500-», as many programs print it; «500,-» is a price
  if (o.below && (UNDER_BEFORE.test(before) || UNDER_AFTER.test(after))) return 'negative';
  if (o.kind === 'money' && !(o.named && !o.alone) && OPEN.test(before) && CLOSE.test(after)) return 'negative';
  return null;
}

/** Scales that the reader does not know, or knows only in another language. */
const MORE_SCALES = new Set(('mill mills mm mdd mdp miles millardo millardos billon billones trillion trillions trillon trillones trilhao trilhoes billiarde billiarden arab kharab lk teur mds mia md mlrd thousands hundreds billions milliers millier milhares centenas cientos tausende ' +
  'k m mn mln mio bn tsd mrd').split(' '));
const isScale = (w: string, lang: Lang): boolean => {
  if (MORE_SCALES.has(w)) return true;
  if ((w === 'cent' || w === 'cents') && lang !== 'fr') return false;                                    // cents
  if (w === 'grand' && lang === 'fr') return false;
  return Object.values(LEXICON).some((t) => { const e = Object.hasOwn(t, w) ? t[w] : undefined; return e?.t === 'scale' || e?.t === 'hundred'; });
};
/** Letters that may be glued to a figure without changing it: «500eur», «900pcm», «30d». */
const GLUED = new RegExp(`^(?:${MONEY}|pcm|pm|pw|pa|pd|mo|mtl|mens|percent|pct|euros?|usd|d|days?|dias?|j|jrs?|jours?|t|tg|tage?|w|wks?|weeks?|mths?|months?|mes|meses|mois|monate?|h)$`, 'u');
/** «Sales (£000)», «in Tsd. EUR», «en miles de pesos»: every figure below is another one. */
const IN_THOUSANDS = new RegExp([
  "'0{3}s?(?!\\d)", '(?:\\p{Sc}|\\()0{3}s?(?=\\)|$| )', 'x ?1[.,]?000(?!\\d)', `${L}(?:k|t|tsd\\.?|mio\\.?|m) ?(?:\u20ac|\u00a3|\\$|\u20b9|eur|usd|gbp|chf|cop|mxn|brl|inr)(?![\\p{L}])`, `(?:\u20ac|\u00a3|\\$|\u20b9)(?:k|m|mn|bn)${R}`,
  `${L}(?:in|en|em) (?:thousands?|hundreds|millions?|billions?|lakhs?|crores?|tsd|tausend|mio|mrd|millionen|miles|millones|milhares|milhoes|milliers|k)${R}`, `${L}(?:lakhs?|crores?|hazaar|hazar) (?:mein|me)${R}`,
].join('|'), 'u');
export const saysThousands = (heading: string): boolean => IN_THOUSANDS.test(fold(heading).s);
/** The same said once for a whole text. */
const ALL_IN = new RegExp(`${L}(?:in|en|em) (?:thousands|tausend|tsd|miles|milhares|milliers|millions|millionen|mio|millones|milhoes|lakhs|crores)(?: (?:of |de |d')?${MONEY}|\\)|[.,;]|$)`, 'u');
export const allInThousands = (text: string): boolean => ALL_IN.test(fold(text).s);

const MONTHS = 'january|february|march|april|may|june|july|august|september|october|november|december|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|janeiro|fevereiro|marco|maio|junho|julho|setembro|outubro|novembro|dezembro|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|januar|februar|marz|juni|juli|oktober|dezember';
const YEAR = new RegExp(`${L}(?:in|since|from|year|until|by|during|end of|en|desde|ano|hasta|em|ate|depuis|annee|fin|debut|seit|bis|jahr|ende|anfang|(?:${MONTHS})(?: de| do| of)?),? ?$`, 'u');
const PAID = new RegExp(`^ ?(?:${MONEY}|/|(?:per|a|an|al|por|pro|im|par|each|every|cada|ao|monthly|weekly|mensual\\p{L}*|mensa\\p{L}*|mois|har|mahin\\p{L}*)${R})`, 'u');

function cutOf(text: string, s: string, at: number[], a: number, b: number, o: Look): Flaw | null {
  const before = s.slice(0, a), after = s.slice(b), own = s.slice(a, b);
  // «10⁶» is read as 106, and «50,000¹» as 500,001
  if (/[\u00b2\u00b3\u00b9\u2070-\u209f]/u.test(text.slice(at[a], (at[b] ?? text.length) + 1))) return 'not-whole';
  if (/^ ?e[+-]?\d/.test(after) || /^ ?(?:\^|\*\*)/.test(after) || /^(?:[.,'\u00b7\u066b\u066c]\d|_)/u.test(after)) return 'not-whole';                                      // 1e6, 10^6, 1_000
  if (!o.product && (new RegExp(`^ ?[x*\u00d7\u2715\u22c5\u00b7] ?(?:${MONEY} ?)?\\d`, 'u').test(after) || new RegExp(`\\d ?[x*\u00d7\u2715\u22c5\u00b7] ?(?:${MONEY} ?)?$`, 'u').test(before))) return 'not-whole';      // «1.5 x 10^6», «12 x 900»
  if (/\d$/.test(own) && /^ \d/.test(after) && !/^ \d+(?:[/.,]\d|:)/.test(after)) return 'not-whole';                       // «12 5000»
  if (/^[ -]?(?:figures?|digits?|cifras|digitos|chiffres|algarismos|stellig\p{L}*)(?![\p{L}])/u.test(after)) return 'not-whole';      // «a 5-figure sum»
  if (/^ ?(?:\u2030|(?:permil|promille|bps|bp|basis points?|puntos basicos|pontos base|points? de base|basispunkte?)(?![\p{L}])|(?:per|pro|por|pour) mill?e?(?![\p{L}]))/u.test(after)) return 'not-whole';
  const glued = /^[\p{L}\p{M}]+/u.exec(after)?.[0];
  if (glued && !(GLUED.test(glued) && !(o.kind === 'money' && /^(?:d|j|t|w|h)$/.test(glued)))) return 'not-whole';                              // «5th», «50kg», «1x»
  if (o.kind === 'money') {
    const next = new RegExp(`^(\\.? ?)(?:(${MONEY})( ?))?([\\p{L}\\p{M}]+)`, 'u').exec(after);
    if (next && isScale(next[4], o.lang) && !(next[4] === 'm' && next[1] === ' ' && !next[2] && !o.below && !o.alone)) return 'not-whole';      // «5 m wide» only beside money that cannot be measured
    if (/^ ?t ?(?:\u20ac|eur)/.test(after)) return 'not-whole';                                                                                // «50 T€»
    if (/^(?:19|20)\d\d$/.test(own) && YEAR.test(before) && !PAID.test(after)) return 'not-whole';                                            // «in 2026 we had…»
  }
  // «1.250k»: the reader takes groups of three for thousands, and beside a «k» the point is a decimal one
  const both = /^\d{1,3}([.,])\d{3} ?([\p{L}\p{M}]+)$/u.exec(own);
  if (both && isScale(both[2], o.lang) && !/^(?:mill|milh|mio|mn|lakh|lac|crore|\u0932\u093e\u0916|\u0915\u0930\u094b\u0922)/.test(both[2]) && both[1] === (decimalStyle(text, o.lang) === 'dot' ? '.' : ',')) return 'not-whole';
  return null;
}

const FROM = new RegExp(`\\d(?: ?%| ?\\p{Sc})? ?(?:-|to|a|ate|hasta|bis|jusqu'a|se|\u0938\u0947) ?(?:${MONEY} ?)?$`, 'u'), UNTIL = new RegExp(`^(?: ?${MONEY})? ?(?:-|to|a|ate|hasta|bis|jusqu'a|se|\u0938\u0947) ?(?:${MONEY} ?)?\\d`, 'u');
const BOTH = new RegExp(`${L}(?:between|entre|zwischen) (?:${MONEY} ?)?(?:\\d[\\d.,]*(?: ?%| ?\\p{Sc})? (?:and|y|e|et|und) (?:${MONEY} ?)?)?$`, 'u');
/** «30 to 45 days», «entre 20 y 30 %»: the figure is one end of two. */
export function endOfRange(text: string, start: number, end: number): boolean {
  const f = fold(text), a = f.at.findIndex((p) => p >= start), j = f.at.findIndex((p) => p >= end), before = f.s.slice(0, a < 0 ? f.s.length : a), after = f.s.slice(j < 0 ? f.s.length : j);
  return FROM.test(before) || UNTIL.test(after.replace(/^ (?=-)/, '')) || BOTH.test(before);
}

/** What is wrong with taking the figure between `start` and `end` as it was read; null when it stands whole. */
export function flawOf(text: string, start: number, end: number, o: Look): Flaw | null {
  const f = fold(text), i = f.at.findIndex((p) => p >= start), j = f.at.findIndex((p) => p >= end);
  const a = i < 0 ? f.s.length : i, b = j < 0 ? f.s.length : j;
  // the place of the reader may hold a space at its end
  const to = f.s.slice(a, b).trimEnd().length + a;
  return signOf(text, f.s, f.at, a, to, o) ?? cutOf(text, f.s, f.at, a, to, o);
}
