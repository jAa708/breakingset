// The number rule: a text written by a model may hold a figure only as {{ID}} of a known fact.
// Any digit of any script, and any number written in words except «one» and «two», makes it be refused.

import { LEXICON, germanNumber } from './number-words.ts';
import { fold } from './quotes.ts';
import type { Lang } from './types.ts';

export interface Fact { id: string; text: string; value: string }

export type Breach = { what: 'digit' | 'number-word' | 'unknown-fact' | 'broken-mark' | 'foreign-script' | 'forbidden-word' | 'other-language' | 'wrong-meaning' | 'commitment' | 'no-text'; piece: string };
export interface RuleResult { ok: boolean; breaches: Breach[]; used: string[] }

const MARK = /\{\{\s*([A-Za-z][A-Za-z0-9_]{0,23})\s*\}\}/g;

// Words that are numbers in one language and common words in another. Each text is read with all the languages,
// except for the words that mean something else in its own.
const COMMON: Record<Lang, string> = {
  en: 'do sat sal teen tin char bees tees bis pone sade ded des cent sent elf acht once mil sept mars tis das m k half_ cr mille',
  es: 'do das sat nau char bees de des des once_ mil_ sade pone cent elf sept half dos_ tin tis m k cr se bis',
  pt: 'do das des dos nau sat char tin pone sade cent elf sept m k cr bis once ano',
  fr: 'do das des dos nau sat char tin pone sade elf neuf_ m k cr bis once mil sent',
  de: 'do das des dos sat char bis tin pone sade cent once mil sept m k cr elf_ acht_ an',
  hi: 'dos des once mil cent sent elf acht sept m k an',
};
// One and two, as ordinary words, in every language; articles as well.
const ALLOWED = new Set(('one two a an un una uno unos unas dos um uma uns umas dois duas une deux ein eine einen einem einer eines eins zwei zwo ek do ' +
  '\u090f\u0915 \u0926\u094b').split(' ').map((w) => fold(w).s));
// Quantities that are figures in disguise and that the number tables hold only next to another number.
const DISGUISED = new RegExp('(?<![\\p{L}\\p{M}])(?:(?:a|one|two) (?:third|quarter of|fifth|sixth|eighth|tenth)|(?:un|le|deux) tiers|tiers d\\p{L}*|(?:un|el|o|um) (?:tercio|terco|cuarto de|quarto de|quinto de|decimo de)|(?:tercera|cuarta|quinta|decima|terca|quarta) parte|\\p{L}+zehntel|funftel|fuenftel|zehntel|achtel|tihai|chauthai|\u0924\u093f\u0939\u093e\u0908|\u091a\u094c\u0925\u093e\u0908|hundreds?|thousands?|millions?|billions?|trillions?|dozens?|scores of|half|halv(?:e|es|ed|ing)|doubling|tripling|quadrupl\\p{L}*|duplic\\p{L}*|triplic\\p{L}*|halbier\\p{L}*|verdreifach\\p{L}*|thirds|quarters|fifths?|tenths?|percent|per cent|percentage points?|double[sd]?|triple[sd]?|twice|thrice|twofold|threefold|tenfold|' +
  'cientos|miles|millones|decenas?|docenas?|mitad|tercios?|cuartos|por ciento|doble|triple|centenas?|milhares|milhoes|metade|tercos?|por cento|dobro|triplo|centaines?|milliers?|dizaines?|douzaines?|vingtaines?|trentaines?|moitie|quarts?|pour cent|fois|' +
  'hunderte?|tausende?|millionen|dutzende?|halfte|haelfte|drittel|viertel|prozent|doppelt|dreifach|verdoppel\\p{L}*|lakhs?|crores?|hazaar|hazar|sau|aadha|aadhi|dugna|duguna|teen guna|\u0932\u093e\u0916|\u0915\u0930\u094b\u0921|\u0939\u091c\u093e\u0930|\u0938\u094c|\u0906\u0927\u093e|\u0906\u0927\u0940|\u0926\u094b\u0917\u0941\u0928\u093e|\u0926\u0941\u0917\u0941\u0928\u093e|\u092a\u094d\u0930\u0924\u093f\u0936\u0924)(?![\\p{L}\\p{M}])', 'gu');

const SETS = Object.fromEntries((Object.keys(COMMON) as Lang[]).map((l) => [l, new Set(COMMON[l].split(' ').filter((w) => !w.endsWith('_')))])) as Record<Lang, Set<string>>;

// One and two are ordinary words («one good customer»), except when they measure: «two dollars», «within a month».
export const TIME = 'days?|weeks?|months?|years?|quarters?|dias?|semanas?|mes|meses|anos?|jours?|semaines?|mois|ans?|annees?|tage?n?|wochen?|monate?n?|jahre?n?|din|hafte|hafton|mahine|mahino|saal|\u0926\u093f\u0928|\u0939\u092b\u094d\u0924\u0947|\u092e\u0939\u0940\u0928\u0947|\u0938\u093e\u0932';
const COIN = 'dollars?|euros?|pounds?|pesos?|rupees?|rupaye|reais|real|francs?|cents?|centavos?|centimes?|percent|per cent|por ciento|por cento|pour cent|prozent|pratishat|points?|puntos?|pontos?|punkte?n?|invoices?|payments?|instal\\w*|facturas?|faturas?|pagos|cuotas?|factures?|rechnungen?|raten?|times|veces|vezes|fois|mal|\u0930\u0941\u092a\u092f\u0947|\u092a\u094d\u0930\u0924\u093f\u0936\u0924';
const ONE_TWO: Record<Lang, [one: string, two: string, within: string]> = {
  en: ['one', 'two', '(?:one|within an?|in an?|in one|after an?)'], es: ['uno?|una', 'dos', '(?:dentro de|en) un[ao]?'], pt: ['uma?', 'dois|duas', '(?:em uma?|numa?|dentro de uma?)'], fr: ['une?', 'deux', '(?:dans|sous|en) une?'],
  de: ['eine?[nmrs]?', 'zwei', '(?:(?:in|nach|binnen|innerhalb) eine[mrs])'], hi: ['ek|\u090f\u0915', 'do|\u0926\u094b', '(?:ek|\u090f\u0915)'],
};
/** «in a normal year» is not a span of time. */
const MEASURED = Object.fromEntries(Object.entries(ONE_TWO).map(([l, [one, two, within]]) => [l, new RegExp(`(?<![\\p{L}\\p{M}])(?:(?:${two}) (?:${TIME}|${COIN})|(?:${one}) (?:${COIN})|${within} (?:${TIME}))(?![\\p{L}\\p{M}])(?! normal)`, 'gu')])) as Record<Lang, RegExp>;

/** Does this word say a number in any of the six languages? */
function saysNumber(w: string, lang: Lang): boolean {
  if (ALLOWED.has(w)) return false;
  for (const l of Object.keys(LEXICON) as Lang[]) {
    if (l !== lang && SETS[lang].has(w)) continue;
    const e = Object.hasOwn(LEXICON[l], w) ? LEXICON[l][w] : undefined;
    // «third supplier», «quinto», «cuarto»: ordinals and rooms are left alone unless DISGUISED catches them
    if (e && (e.t === 'unit' || e.t === 'hundred' || (e.t === 'scale' && !e.after) || e.t === 'group' || e.t === 'hindi') && !(e.t === 'unit' && e.weak)) return true;
    if (e && l === lang && e.t === 'half') return true;
  }
  if (lang === 'de' || w.length > 6) { const n = germanNumber(w); if (!Number.isNaN(n) && n > 2) return true; }
  return false;
}

export function numberRule(text: string, facts: Fact[], lang: Lang): RuleResult {
  const breaches: Breach[] = [], used: string[] = [];
  const ids = new Set(facts.map((f) => f.id));
  // Two facts side by side make a third figure («60» and «60» are «6060»), and so does a letter or a digit glued to one.
  for (const m of text.matchAll(/\}\}([^\p{L}{}\n]*)\{\{/gu)) breaches.push({ what: 'broken-mark', piece: `two facts with nothing between them: «${m[1].slice(0, 5)}»` });
  for (const m of text.matchAll(/[\p{L}\p{M}\p{N}.,]\{\{|\}\}[\p{L}\p{M}\p{N}]/gu)) breaches.push({ what: 'broken-mark', piece: `glued to a fact: «${m[0]}»` });
  const rest = text.replace(MARK, (_, id: string) => {
    if (ids.has(id)) used.push(id); else breaches.push({ what: 'unknown-fact', piece: id });
    return ' \u25a1 ';                                   // a neutral sign, so that words around it stay apart
  });
  if (/[{}]/.test(rest)) breaches.push({ what: 'broken-mark', piece: rest.slice(Math.max(0, rest.search(/[{}]/) - 10)).slice(0, 30) });
  // digits of every script, Roman numerals and fractions of Unicode, figures in circles, entities such as &#53;
  for (const m of rest.normalize('NFKC').matchAll(/[\p{Nd}\p{Nl}\p{No}]+/gu)) breaches.push({ what: 'digit', piece: m[0] });
  for (const m of rest.matchAll(/[\p{Nl}\p{No}]|&#?\w+;/gu)) breaches.push({ what: 'digit', piece: m[0] });
  for (const m of rest.matchAll(/(?<![\p{L}\p{M}])(?=[IVXLCDM]{2,})M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})(?![\p{L}\p{M}])/gu)) breaches.push({ what: 'digit', piece: m[0] });
  // letters of a script that these six languages do not use could hide a figure (三十, тридцать)
  for (const m of rest.matchAll(/\p{L}+/gu)) if (!/^[\p{Script=Latin}\p{Script=Devanagari}]+$/u.test(m[0])) breaches.push({ what: 'foreign-script', piece: m[0] });
  const f = fold(rest).s;
  // t-h-i-r-t-y, t h i r t y
  const spelled = f.replace(/(?<![\p{L}\p{M}])(?:\p{L}[ .\-_*]){2,}\p{L}(?![\p{L}\p{M}])/gu, (m) => ' ' + m.replace(/[ .\-_*]/g, '') + ' ');
  for (const m of spelled.matchAll(/[\p{L}\p{M}]+/gu)) if (saysNumber(m[0], lang)) breaches.push({ what: 'number-word', piece: m[0] });
  for (const m of spelled.matchAll(DISGUISED)) breaches.push({ what: 'number-word', piece: m[0] });
  for (const m of f.matchAll(MEASURED[lang])) breaches.push({ what: 'number-word', piece: m[0] });
  if (fold(rest).s.replace(/[^\p{L}]/gu, '').length < 3) breaches.push({ what: 'no-text', piece: '' });
  return { ok: breaches.length === 0, breaches, used };
}

export interface Filled { text: string; parts: ({ text: string; by?: 'model' } | { fact: Fact })[] }

/** Read again once the facts are in: the figures of the text are those of the facts, in the same order and with nothing added. */
export function sameFigures(x: Filled): boolean {
  const runs = (s: string) => s.normalize('NFKC').match(/\d+(?:[.,'\u00a0 ]?\d+)*/g) ?? [];
  const own = x.parts.flatMap((p) => ('fact' in p ? runs(p.fact.value) : []));
  return JSON.stringify(runs(x.text)) === JSON.stringify(own);
}

/** Puts the value of each fact in its place. `parts` lets the page show where every figure comes from. */
export function fill(text: string, facts: Fact[]): Filled {
  const by = new Map(facts.map((x) => [x.id, x]));
  const parts: Filled['parts'] = [];
  let last = 0;
  for (const m of text.matchAll(MARK)) {
    const fact = by.get(m[1]);
    if (!fact) continue;
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ fact });
    last = m.index + m[0].length;
    // «62 % %» and «62 % percent»
    if (/%$/.test(fact.value)) last += /^\s*%/.exec(text.slice(last))?.[0].length ?? 0;
    if (/[.!?]$/.test(fact.value)) last += /^\./.exec(text.slice(last))?.[0].length ?? 0;          // a value that is a sentence
    // «21 days days»
    const unit = /\p{L}+$/u.exec(fact.value)?.[0];
    if (unit) { const w = /^\s+(\p{L}+)/u.exec(text.slice(last)); if (w && w[1].toLowerCase() === unit.toLowerCase()) last += w[0].length; }
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return { text: parts.map((p) => ('fact' in p ? p.fact.value : p.text)).join(''), parts };
}
