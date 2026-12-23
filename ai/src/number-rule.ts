// The number rule: a text written by a model may hold a figure only as {{ID}} of a known fact.
// Any digit of any script and any quantity written in words makes it be refused. Only «one» and the articles are let through, when they do not measure anything.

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
// One and two are looked at apart, in hiddenCounts().
const ALLOWED = new Set(('one two a an un una uno unos unas dos um uma uns umas dois duas une deux ein eine einen einem einer eines eins zwei zwo ek do ' +
  '\u090f\u0915 \u0926\u094b').split(' ').map((w) => fold(w).s));
// Quantities that are figures in disguise and that the number tables hold only next to another number.
const DISGUISED = new RegExp('(?<![\\p{L}\\p{M}])(?:(?:a|one|two) (?:third|quarter of|fifth|sixth|eighth|tenth)|(?:un|le|deux) tiers|tiers d\\p{L}*|(?:un|el|o|um) (?:tercio|terco|cuarto de|quarto de|quinto de|decimo de)|(?:tercera|cuarta|quinta|decima|terca|quarta) parte|\\p{L}+zehntel|funftel|fuenftel|zehntel|achtel|tihai|chauthai|\u0924\u093f\u0939\u093e\u0908|\u091a\u094c\u0925\u093e\u0908|hundreds?|thousands?|millions?|billions?|trillions?|dozens?|scores of|half|halv(?:e|es|ed|ing)|doubling|tripling|quadrupl\\p{L}*|duplic\\p{L}*|triplic\\p{L}*|halbier\\p{L}*|verdreifach\\p{L}*|thirds|quarters|fifths?|tenths?|percent|per cent|percentage points?|double[sd]?|triple[sd]?|twice|thrice|twofold|threefold|tenfold|' +
  'cientos|miles|millones|decenas?|docenas?|mitad|tercios?|cuartos|por ciento|doble|triple|centenas?|milhares|milhoes|metade|tercos?|por cento|dobro|triplo|centaines?|milliers?|dizaines?|douzaines?|vingtaines?|trentaines?|moitie|quarts?|pour cent|fois|' +
  'hunderte?|tausende?|millionen|dutzende?|halfte|haelfte|drittel|viertel|prozent|doppelt|dreifach|verdoppel\\p{L}*|lakhs?|crores?|hazaar|hazar|sau|aadha|aadhi|dugna|duguna|teen guna|\u0932\u093e\u0916|\u0915\u0930\u094b\u0921|\u0939\u091c\u093e\u0930|\u0938\u094c|\u0906\u0927\u093e|\u0906\u0927\u0940|\u0926\u094b\u0917\u0941\u0928\u093e|\u0926\u0941\u0917\u0941\u0928\u093e|\u092a\u094d\u0930\u0924\u093f\u0936\u0924)(?![\\p{L}\\p{M}])', 'gu');

const SETS = Object.fromEntries((Object.keys(COMMON) as Lang[]).map((l) => [l, new Set(COMMON[l].split(' ').filter((w) => !w.endsWith('_')))])) as Record<Lang, Set<string>>;

// One and the articles are ordinary words («one good customer», «a bad month»), except when they measure: «one dollar», «for a month».
export const TIME = 'days?|weeks?|months?|years?|quarters?|dias?|semanas?|mes|meses|anos?|jours?|semaines?|mois|ans?|annees?|tage?n?|wochen?|monate?n?|jahre?n?|din|hafte|hafton|mahine|mahino|saal|\u0926\u093f\u0928|\u0939\u092b\u094d\u0924\u0947|\u092e\u0939\u0940\u0928\u0947|\u0938\u093e\u0932';
const COIN = 'dollars?|euros?|pounds?|pesos?|rupees?|rupaye|reais|real|francs?|cents?|centavos?|centimes?|percent|per cent|por ciento|por cento|pour cent|prozent|pratishat|points?|puntos?|pontos?|punkte?n?|invoices?|payments?|instal\\w*|facturas?|faturas?|pagos|cuotas?|factures?|rechnungen?|raten?|times|veces|vezes|fois|mal|\u0930\u0941\u092a\u092f\u0947|\u092a\u094d\u0930\u0924\u093f\u0936\u0924';
const SPAN = `${TIME}|hours?|nights?|fortnights?|weekends?|decades?|paydays?|horas?|noches|noites|quincenas?|quinzenas?|quinzaines?|trimestres?|semestres?|semesters?|decadas?|heures?|nuits|decennies?|stunden?|nachte|quartale?n?|jahrzehnte?|timahi|mahina|maheena|hafta|\u092e\u0939\u0940\u0928\u093e|\u092e\u0939\u0940\u0928\u094b\u0902|\u0939\u092b\u094d\u0924\u093e|\u0939\u092b\u094d\u0924\u094b\u0902|\u0926\u093f\u0928\u094b\u0902|\u0918\u0902\u091f\u0947|\u0924\u093f\u092e\u093e\u0939\u0940|\u0938\u092a\u094d\u0924\u093e\u0939`;
/** By language: one and two; the articles that also count («a month»); «another»; words between an article and a span that make it a duration («a whole month») and not a description
 *  («a bad month»); adjectives that describe it from behind («un mes flojo»); quantities without a number («a few weeks»); ordinals. */
interface Says { one: string; two: string; article: string; another: string; long: string; kind: string; vague: string; nth: string }
const NONE = '(?!)';
const COUNTS: Record<Lang, Says> = {
  en: { one: 'one', two: 'two', article: 'an?', another: 'another|one more', long: 'full|whole|entire|extra|more|further|additional|single|other|half|business|working|calendar|solid|straight', kind: NONE, vague: '(?:a )?(?:few|couple(?: of)?|handful of)|several|so many|too many', nth: 'second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|twelfth' },
  es: { one: 'uno|una', two: 'dos', article: 'una?', another: 'otr[oa]s?', long: 'solo|sola|unic[oa]|buen puñado de|medio|media|largo', kind: 'normal|mal[oa]|buen[oa]|floj[oa]|fuerte|dificil|tranquil[oa]|tipic[oa]|cualquiera|corriente|baj[oa]|alt[oa]|lent[oa]|en que|como', vague: 'un(?:os)? (?:par|pocos|cuantos)(?: de)?|un[oa]s|varios|varias|poc[oa]s|un puñado de', nth: 'segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa]|septim[oa]|octav[oa]|noven[oa]|decim[oa]' },
  pt: { one: 'uma?', two: 'dois|duas', article: '(?:n|d)?uma?', another: 'outr[oa]s?|mais um', long: 'so|unic[oa]|mei[oa]|longo', kind: 'normal|mau|ma|bom|boa|frac[oa]|forte|dificil|calm[oa]|tipic[oa]|qualquer|corrente|baix[oa]|alt[oa]|lent[oa]|em que|como', vague: 'uns|umas|vari[oa]s|pouc[oa]s|um par de|uns poucos|mais alguns', nth: 'segund[oa]|terceir[oa]|quart[oa]|quint[oa]|sext[oa]|setim[oa]|oitav[oa]|non[oa]|decim[oa]' },
  fr: { one: 'une?', two: 'deux', article: 'une?', another: 'une? autres?|encore une?|autres', long: 'seule?|demie?|long|longue|petite?|entiere?|bon|bonne', kind: 'normale?|mauvaise?|difficile|calme|faible|forte?|typique|ordinaire|quelconque|creux|creuse|lente?|ou|comme', vague: 'quelques|plusieurs|une? poignee de|une? couple de', nth: 'deuxieme|seconde?|troisieme|quatrieme|cinquieme|sixieme|septieme|huitieme|neuvieme|dixieme' },
  de: { one: 'ein(?:e[nmrs]?|s)?', two: 'zwei|zwo|zweier|zweien', article: 'eine?[nmrs]?', another: '(?:noch )?(?:eine?[nmrs]? )?(?:weitere[nmrs]?|andere[nmrs]?|zusatzliche[nmrs]?)|noch eine?[nmrs]?', long: 'ganze[nmrs]?|volle[nmrs]?|halbe[nmrs]?|einzige[nmrs]?|langen?|guten?', kind: NONE, vague: 'einige[nr]?|ein paar|mehrere[nr]?|wenige[nr]?|etliche[nr]?', nth: 'zweite[nmrs]?|dritte[nmrs]?|vierte[nmrs]?|funfte[nmrs]?|sechste[nmrs]?|siebte[nmrs]?|achte[nmrs]?|neunte[nmrs]?|zehnte[nmrs]?' },
  hi: { one: 'ek|\u090f\u0915', two: 'do|\u0926\u094b', article: 'ek|\u090f\u0915', another: 'ek aur|\u090f\u0915 \u0914\u0930', long: 'pura|poora|pure|poore|aadha|\u092a\u0942\u0930\u093e|\u092a\u0942\u0930\u0947|\u0906\u0927\u093e', kind: NONE, vague: 'kuch|kai|chand|\u0915\u0941\u091b|\u0915\u0908|\u091a\u0902\u0926', nth: 'doosr[aei]|dusr[aei]|teesr[aei]|tisr[aei]|chauth[aei]|\u0926\u0942\u0938\u0930[\u093e\u0947\u0940]|\u0924\u0940\u0938\u0930[\u093e\u0947\u0940]|\u091a\u094c\u0925[\u093e\u0947\u0940]' },
};
const L = '(?<![\\p{L}\\p{M}])', R = '(?![\\p{L}\\p{M}])', word = (w: string) => new RegExp(`^(?:${w})$`, 'u');
const RULES = Object.fromEntries(Object.entries(COUNTS).map(([l, c]) => [l, {
  // «dos» is always a figure; in Hindi «do» is also «give», so there it needs what it counts
  two: new RegExp(l === 'hi' ? `${L}(?:${c.two})[ -](?:[\\p{L}\\p{M}]+[ -]){0,3}(?:${SPAN}|${COIN})${R}` : `${L}(?:${c.two})${R}`, 'gu'),
  coin: new RegExp(`${L}(?:${c.one}) (?:${COIN})${R}`, 'gu'),
  // «two more months», «a couple of weeks», «the third year», «another month»: words may stand between the quantity and the span
  sure: new RegExp(`${L}(?:${[...(l === 'en' ? [c.one] : []), c.another, c.vague, c.nth].join('|')})[ -](?:[\\p{L}\\p{M}]+[ -]){0,2}(?:${SPAN})${R}`, 'gu'),
  article: new RegExp(`${L}(?:${c.article})[ -]((?:[\\p{L}\\p{M}]+[ -]){0,2}?)(${SPAN})${R}`, 'gu'),
  long: word(c.long), kind: new RegExp(`^ (?:${c.kind})${R}`, 'u'),
}])) as Record<Lang, { two: RegExp; coin: RegExp; sure: RegExp; article: RegExp; long: RegExp; kind: RegExp }>;
/** «month-long», «einmonatig»: the quantity is inside the word. «Langjährig» says nothing of how many. */
const LONG = new RegExp(`${L}(?:(?:day|week|month|year)s?-?long|(?!lang)\\p{L}+(?:tagig|wochig|monatig|jahrig|stundig)\\p{L}*|(?:zwei|drei|vier|mehr|vielf|zig)mal|anderthalb|eineinhalb|bimestr\\p{L}*|bimonthly|biweekly)${R}`, 'gu');
/** «Sales of a month» is a rate, «for a month» is a duration. */
const LASTS = /(?:^|[ (])(?:for|within|in|after|before|over|during|by|than|almost|nearly|about|around|under|up to|at least|only|just|through|until|another|extra|needs?|buys?|gives?|lasts?|takes?|waits?|has|have|saves?|covers?|gains?|loses?|holds?)$/u, STILL = /^(?:'s| of (?:cash|money|sales|wages|rent|stock|cover|costs|breath)| more| longer| later| earlier| ahead| sooner| late| left| without| or two| from now| ago)(?![\p{L}])/u;

/** The quantities in words that a small number or an article hides: «two more months», «another week», «un par de semanas», «einen ganzen Monat». `text` is folded, with a square in the place of each fact. */
export function hiddenCounts(text: string, lang: Lang): string[] {
  const r = RULES[lang], out: string[] = [];
  for (const re of [r.two, r.coin, r.sure, LONG]) for (const m of text.matchAll(re)) out.push(m[0].trim());
  for (const m of text.matchAll(r.article)) {
    const between = m[1].split(/[ -]/).filter(Boolean), before = text.slice(0, m.index).trimEnd(), after = text.slice(m.index + m[0].length);
    if (between.length > 0 && !between.some((w) => r.long.test(w))) continue;                             // «a normal year», «ein schlechter Monat»
    if (between.length === 0 && r.kind.test(after)) continue;                                              // «un mes flojo»
    // English says «a month» for «every month», and for a month like any other
    if (lang === 'en' && between.length === 0 && !LASTS.test(before) && !STILL.test(after)) continue;
    out.push(m[0].trim());
  }
  return [...new Set(out)];
}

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
  for (const piece of hiddenCounts(f, lang)) breaches.push({ what: 'number-word', piece });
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
