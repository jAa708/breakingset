// In which currency a figure is written: the sign, the code or the word that touches it. A «$» or a «peso» is of several countries, so the
// answer is the list of codes that it can be. Two figures are in different currencies when their lists have nothing in common.
// (verify.ts has its own list of codes, but it asks something else, the currency of the whole text, and it is frozen with the reader.)

import { fold, numbersIn } from './quotes.ts';
import type { Lang } from './types.ts';

/** Codes of ISO 4217 in use. */
export const ISO: ReadonlySet<string> = new Set(('AED AFN ALL AMD AOA ARS AUD AZN BAM BDT BGN BHD BIF BND BOB BRL BSD BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD GBP GEL GHS GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK ' +
  'JMD JOD JPY KES KGS KHR KMF KRW KWD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SLE SOS SRD SSP STN SYP ' +
  'SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW ZWL').split(' '));
/** People write these in small letters too. The others in small letters are words: «all», «top», «cup», «try». */
const SMALL = new Set('eur usd gbp inr cop mxn brl cad aud nzd chf ars clp pkr ngn kes zar pln sek nok dkk sgd hkd aed jpy cny uyu'.split(' '));
const DOLLARS = 'USD CAD AUD NZD SGD HKD TWD BBD BSD BZD FJD GYD JMD LRD NAD SRD TTD XCD', PESOS = 'MXN COP CLP ARS UYU DOP CUP PHP';
/** Written folded: small letters, no accents. Longer ones first. */
const SIGNS: [string, string][] = [
  ['r\\$|reais|reales brasilenos', 'BRL'], ['us ?\\$|u\\$s|u\\$d|us dollars?|dolares americanos|dolares estadounidenses', 'USD'], ['ca?\\$|dolares canadienses|canadian dollars?', 'CAD'], ['au?\\$|australian dollars?', 'AUD'], ['nz\\$', 'NZD'], ['hk\\$', 'HKD'], ['s\\$', 'SGD'], ['mx\\$|pesos mexicanos', 'MXN'], ['col\\$|pesos colombianos', 'COP'], ['ar\\$|pesos argentinos', 'ARS'], ['nt\\$', 'TWD'],
  ['\\$', `${DOLLARS} ${PESOS}`], ['\u20ac|euros?', 'EUR'], ['\u00a3|pounds sterling|pounds?(?! of)|quid|libras esterlinas|livres sterling|pfund', 'GBP'], ['\u20b9|rs\\.?|rupees?|rupaye|rupay|rupaiya|\u0930\u0941\u092a\u092f\u0947|\u0930\u0941\u092a\u090f|\u0930\u0941\\.?', 'INR PKR LKR NPR MUR'], ['\u00a5', 'JPY CNY'], ['yen', 'JPY'], ['yuan|rmb|renminbi', 'CNY'],
  ['\u20a6|nairas?', 'NGN'], ['\u20bd|rub(?:el|les?|los)', 'RUB'], ['\u20a9', 'KRW'], ['\u20ba', 'TRY'], ['\u20b4', 'UAH'], ['\u20ab', 'VND'], ['\u20b1', 'PHP'], ['\u20aa', 'ILS'], ['\u0e3f|baht', 'THB'], ['\u20b5|cedis?', 'GHS'], ['\u20a1|colones', 'CRC'], ['\u20b2|guaranies', 'PYG'], ['\u20b8', 'KZT'],
  ['dollars?|dolares|dolar|dolars', DOLLARS], ['pesos?', PESOS], ['francos suizos|francs suisses|sfr\\.?|schweizer franken|franken', 'CHF'], ['fcfa|cfa', 'XOF XAF'], ['francs?|francos?', 'CHF XOF XAF XPF CDF GNF RWF BIF DJF KMF'],
  ['z[l\u0142](?:ot\\p{L}*)?', 'PLN'], ['kronor|kroner|kronen|coronas|coroas|couronnes|kr\\.?', 'SEK NOK DKK ISK CZK'], ['nuevos soles|soles', 'PEN'], ['lei', 'RON MDL'], ['forint|ft', 'HUF'], ['shillings?', 'KES TZS UGX SOS'], ['dirhams?|dhs?', 'AED MAD'], ['rands?', 'ZAR'], ['quetzales', 'GTQ'], ['bolivianos', 'BOB'], ['lempiras', 'HNL'], ['kwanzas?', 'AOA'], ['meticais', 'MZN'],
];
const pieces = SIGNS.flatMap(([w]) => w.split(/\|(?![^(]*\))/)), drawn = pieces.filter((w) => /[^\p{L}\p{M} .?()|:!a-z]$/u.test(w));      // «$», «€»: a letter may follow
/** A currency beside a figure, as a piece of a regular expression over folded text. */
export const MONEY = `(?:(?<![\\p{L}\\p{M}])(?:${drawn.filter((w) => /^[a-z]/.test(w)).join('|')})|(?:${drawn.filter((w) => !/^[a-z]/.test(w)).join('|')})|(?<![\\p{L}\\p{M}])(?:${[...ISO].join('|').toLowerCase()}|${pieces.filter((w) => !drawn.includes(w)).join('|')})(?![\\p{L}\\p{M}]))`;
const EACH = SIGNS.map(([w, codes]) => [new RegExp(`^(?:${w})$`, 'u'), codes.split(' ')] as const);

function codesOf(folded: string, raw: string): string[] | null {
  const s = folded.trim(), code = s.toUpperCase();
  if (ISO.has(code)) return (raw.trim() === code && code !== 'ALL' && code !== 'TOP') || SMALL.has(s) ? [code] : null;
  return EACH.find(([re]) => re.test(s))?.[1] ?? null;
}

const BEFORE = new RegExp(`(${MONEY})[ :.]?[-+]?[ (]?$`, 'u'), AFTER = new RegExp(`^ ?-?(${MONEY})`, 'u');
/** The currency written at a figure, or null. `start` and `end` are the place of the figure in the text. */
export function currencyAt(text: string, start: number, end: number): string[] | null {
  const f = fold(text), a = f.at.findIndex((p) => p >= start), b = f.at.findIndex((p) => p >= end), from = a < 0 ? f.s.length : a, to = b < 0 ? f.s.length : b;
  // «50k€» and «2 Mio. €»: the figure may end before a dot
  const after = AFTER.exec(f.s.slice(to).replace(/^\. ?/, ' ')), before = BEFORE.exec(f.s.slice(0, from));
  const back = (m: string, at: number) => codesOf(m, text.slice(f.at[at], f.at[at + m.length] ?? text.length));
  /** «MXN$500» and «500 $ CAD»: beside a sign of several countries, the code decides. */
  const exact = (codes: string[] | null, code?: string) => (codes && codes.length > 1 && code && ISO.has(code.toUpperCase()) && codes.includes(code.toUpperCase()) ? [code.toUpperCase()] : codes);
  const next = after ? exact(back(after[1], f.s.indexOf(after[1], to)), /^ ?([a-z]{3})(?![\p{L}])/u.exec(f.s.slice(f.s.indexOf(after[1], to) + after[1].length))?.[1]) : null;
  if (next || !before) return next;
  const place = from - before[0].length + before[0].indexOf(before[1]);
  return exact(back(before[1], place), /(?<![\p{L}])([a-z]{3}) ?$/u.exec(f.s.slice(0, place))?.[1]);
}
/** A cell or a heading that is, or names, one currency: «EUR», «Amount (USD)». */
export function currencyNamed(text: string): string[] | null {
  const f = fold(text), found = [...f.s.matchAll(new RegExp(MONEY, 'gu'))].map((m) => codesOf(m[0], text.slice(f.at[m.index], f.at[m.index + m[0].length] ?? text.length))).filter((x) => x !== null);
  return found.length > 0 && found.every((x) => meets(x, found[0])) ? found[0] : null;
}
/** The currency of the figures of a short text: null when there is none, or when they do not agree. */
export function currencyOfAnswer(text: string, langs?: Lang[]): string[] | null {
  const found = numbersIn(text, langs).map((r) => currencyAt(text, r.start, r.end)).filter((x) => x !== null);
  return found[0] ?? null;
}
export const meets = (a: readonly string[], b: readonly string[]): boolean => a.some((x) => b.includes(x));
/** «EUR», or «dollars or pesos» when the sign does not say which. */
export const sayCurrency = (codes: readonly string[]): string => (codes.length === 1 ? codes[0] : codes.includes('USD') ? '$' : codes.includes('INR') ? 'rupees' : codes.includes('COP') ? 'pesos' : codes.slice(0, 3).join(' or '));
