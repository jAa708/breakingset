// Number words in six languages. Every word is stored folded (lower case, no accents, no nukta):
// see fold() in quotes.ts. Only data and small look-ups live here.

import type { Lang } from './types.ts';

export type Entry =
  | { t: 'unit'; v: number; weak?: boolean }          // adds up: five, veinte, quinientos. weak = also an article
  | { t: 'article' }                                  // 'a', 'an': only counts before a scale, a dozen, a fraction or a span of time
  | { t: 'hundred' }                                  // multiplies what came before
  | { t: 'scale'; v: number; after?: 'number' | 'digits' }   // after: what must come before for it to count
  | { t: 'group'; v: number }                         // dozen, vingtaine
  | { t: 'fraction'; v: number; needs?: 'of' | 'part' | 'count' }
  | { t: 'half' }                                     // medio, meia, demi, halb: a half that joins a scale or a unit
  | { t: 'hindi'; add: number; alone: number }        // sava, sadhe, paune: change the number that follows
  | { t: 'and' };

type Table = Record<string, Entry>;

const u = (v: number, weak = false): Entry => (weak ? { t: 'unit', v, weak } : { t: 'unit', v });

function list(words: string, from = 0): Table {
  const out: Table = {};
  words.split(/\s+/).filter(Boolean).forEach((w, i) => { for (const x of w.split('/')) out[x] = u(from + i); });
  return out;
}
function tens(words: string): Table {
  const out: Table = {};
  words.split(/\s+/).filter(Boolean).forEach((w, i) => { for (const x of w.split('/')) out[x] = u(20 + 10 * i); });
  return out;
}
function many(words: string, e: Entry): Table {
  const out: Table = {};
  for (const w of words.split(/\s+/).filter(Boolean)) out[w] = e;
  return out;
}

const SHORT: Table = {
  ...many('k', { t: 'scale', v: 1e3, after: 'digits' }),
  ...many('m mn mln mio', { t: 'scale', v: 1e6, after: 'digits' }),
  ...many('bn', { t: 'scale', v: 1e9, after: 'digits' }),
};
const INDIAN: Table = {
  ...many('lakh lakhs lac lacs laakh', { t: 'scale', v: 1e5, after: 'number' }),
  ...many('crore crores karod karor', { t: 'scale', v: 1e7, after: 'number' }),
  cr: { t: 'scale', v: 1e7, after: 'digits' },
};

const en: Table = {
  ...SHORT, ...INDIAN,
  ...list('zero x two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'),
  ...tens('twenty thirty forty/fourty fifty sixty seventy eighty ninety'),
  one: u(1, true), a: { t: 'article' }, an: { t: 'article' },
  hundred: { t: 'hundred' },
  thousand: { t: 'scale', v: 1e3 }, grand: { t: 'scale', v: 1e3, after: 'number' },
  million: { t: 'scale', v: 1e6 }, millions: { t: 'scale', v: 1e6, after: 'digits' },
  billion: { t: 'scale', v: 1e9 },
  dozen: { t: 'group', v: 12 }, couple: u(2),
  half: { t: 'fraction', v: 1 / 2 },
  ...many('third thirds', { t: 'fraction', v: 1 / 3, needs: 'count' }),
  quarter: { t: 'fraction', v: 1 / 4, needs: 'of' }, quarters: { t: 'fraction', v: 1 / 4, needs: 'count' },
  ...many('fifth fifths', { t: 'fraction', v: 1 / 5, needs: 'count' }),
  ...many('sixth sixths', { t: 'fraction', v: 1 / 6, needs: 'count' }),
  ...many('eighth eighths', { t: 'fraction', v: 1 / 8, needs: 'count' }),
  ...many('tenth tenths', { t: 'fraction', v: 1 / 10, needs: 'count' }),
  and: { t: 'and' },
};
delete en.x;

const es: Table = {
  ...SHORT,
  ...list('cero x dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno/veintiun/veintiuna veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'),
  ...tens('veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa'),
  ...many('un una uno', u(1, true)),
  ...many('cien ciento', u(100)),
  doscientos: u(200), doscientas: u(200), trescientos: u(300), trescientas: u(300), cuatrocientos: u(400), cuatrocientas: u(400),
  quinientos: u(500), quinientas: u(500), seiscientos: u(600), seiscientas: u(600), setecientos: u(700), setecientas: u(700),
  ochocientos: u(800), ochocientas: u(800), novecientos: u(900), novecientas: u(900),
  mil: { t: 'scale', v: 1e3 }, millon: { t: 'scale', v: 1e6 }, millones: { t: 'scale', v: 1e6, after: 'number' },
  docena: { t: 'group', v: 12 }, docenas: { t: 'group', v: 12 },
  mitad: { t: 'fraction', v: 1 / 2 },
  ...many('medio media', { t: 'half' }),
  ...many('tercio tercios', { t: 'fraction', v: 1 / 3 }), tercera: { t: 'fraction', v: 1 / 3, needs: 'part' },
  cuarto: { t: 'fraction', v: 1 / 4, needs: 'of' }, cuartos: { t: 'fraction', v: 1 / 4, needs: 'count' }, cuarta: { t: 'fraction', v: 1 / 4, needs: 'part' },
  quinto: { t: 'fraction', v: 1 / 5, needs: 'of' }, quintos: { t: 'fraction', v: 1 / 5, needs: 'count' }, quinta: { t: 'fraction', v: 1 / 5, needs: 'part' },
  sexta: { t: 'fraction', v: 1 / 6, needs: 'part' }, octava: { t: 'fraction', v: 1 / 8, needs: 'part' },
  decimo: { t: 'fraction', v: 1 / 10, needs: 'of' }, decima: { t: 'fraction', v: 1 / 10, needs: 'part' },
  y: { t: 'and' },
};
delete es.x;

const pt: Table = {
  ...SHORT,
  ...list('zero x dois/duas tres quatro cinco seis sete oito nove dez onze doze treze catorze/quatorze quinze dezasseis/dezesseis dezassete/dezessete dezoito dezanove/dezenove'),
  ...tens('vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'),
  ...many('um uma', u(1, true)),
  ...many('cem cento', u(100)),
  duzentos: u(200), duzentas: u(200), trezentos: u(300), trezentas: u(300), quatrocentos: u(400), quatrocentas: u(400),
  quinhentos: u(500), quinhentas: u(500), seiscentos: u(600), seiscentas: u(600), setecentos: u(700), setecentas: u(700),
  oitocentos: u(800), oitocentas: u(800), novecentos: u(900), novecentas: u(900),
  mil: { t: 'scale', v: 1e3 }, milhao: { t: 'scale', v: 1e6 }, milhoes: { t: 'scale', v: 1e6, after: 'number' },
  bilhao: { t: 'scale', v: 1e9 }, bilhoes: { t: 'scale', v: 1e9, after: 'number' },
  duzia: { t: 'group', v: 12 }, duzias: { t: 'group', v: 12 },
  metade: { t: 'fraction', v: 1 / 2 },
  ...many('meio meia', { t: 'half' }),
  ...many('terco tercos', { t: 'fraction', v: 1 / 3 }), terca: { t: 'fraction', v: 1 / 3, needs: 'part' },
  quarto: { t: 'fraction', v: 1 / 4, needs: 'of' }, quartos: { t: 'fraction', v: 1 / 4, needs: 'count' }, quarta: { t: 'fraction', v: 1 / 4, needs: 'part' },
  quinto: { t: 'fraction', v: 1 / 5, needs: 'of' }, quintos: { t: 'fraction', v: 1 / 5, needs: 'count' }, quinta: { t: 'fraction', v: 1 / 5, needs: 'part' },
  decimo: { t: 'fraction', v: 1 / 10, needs: 'of' }, decima: { t: 'fraction', v: 1 / 10, needs: 'part' },
  e: { t: 'and' },
};
delete pt.x;

const fr: Table = {
  ...SHORT,
  ...list('zero x deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'),
  ...tens('vingt/vingts trente quarante cinquante soixante septante huitante/octante nonante'),
  ...many('un une', u(1, true)),
  ...many('cent cents', { t: 'hundred' }),
  ...many('mille', { t: 'scale', v: 1e3 }), million: { t: 'scale', v: 1e6 }, millions: { t: 'scale', v: 1e6, after: 'number' },
  milliard: { t: 'scale', v: 1e9 }, milliards: { t: 'scale', v: 1e9, after: 'number' },
  douzaine: { t: 'group', v: 12 }, douzaines: { t: 'group', v: 12 }, dizaine: { t: 'group', v: 10 },
  vingtaine: { t: 'group', v: 20 }, trentaine: { t: 'group', v: 30 }, quarantaine: { t: 'group', v: 40 }, cinquantaine: { t: 'group', v: 50 }, centaine: { t: 'group', v: 100 },
  moitie: { t: 'fraction', v: 1 / 2 },
  ...many('demi demie', { t: 'half' }),
  tiers: { t: 'fraction', v: 1 / 3 }, ...many('quart quarts', { t: 'fraction', v: 1 / 4 }),
  ...many('cinquieme cinquiemes', { t: 'fraction', v: 1 / 5, needs: 'count' }), ...many('sixieme sixiemes', { t: 'fraction', v: 1 / 6, needs: 'count' }),
  ...many('huitieme huitiemes', { t: 'fraction', v: 1 / 8, needs: 'count' }), ...many('dixieme dixiemes', { t: 'fraction', v: 1 / 10, needs: 'count' }),
  et: { t: 'and' },
};
delete fr.x;

const de: Table = {
  ...SHORT,
  ...many('ein eine einen einem einer eines eins', u(1, true)),
  tsd: { t: 'scale', v: 1e3, after: 'digits' }, tausend: { t: 'scale', v: 1e3 }, hundert: { t: 'hundred' },
  million: { t: 'scale', v: 1e6 }, millionen: { t: 'scale', v: 1e6, after: 'number' }, mrd: { t: 'scale', v: 1e9, after: 'digits' },
  milliarde: { t: 'scale', v: 1e9 }, milliarden: { t: 'scale', v: 1e9, after: 'number' },
  dutzend: { t: 'group', v: 12 },
  halfte: { t: 'fraction', v: 1 / 2 }, haelfte: { t: 'fraction', v: 1 / 2 },
  ...many('halb halbe halben halber halbes', { t: 'half' }),
  drittel: { t: 'fraction', v: 1 / 3 }, viertel: { t: 'fraction', v: 1 / 4 }, funftel: { t: 'fraction', v: 1 / 5 }, fuenftel: { t: 'fraction', v: 1 / 5 },
  sechstel: { t: 'fraction', v: 1 / 6 }, achtel: { t: 'fraction', v: 1 / 8 }, zehntel: { t: 'fraction', v: 1 / 10 },
};

// One word for each number from 0 to 99: Hindi does not build them from tens and units.
const HI_0_99 =
  'शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस ' +
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस ' +
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ ' +
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी ' +
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे';
const ROMAN_0_99 =
  'shunya ek do teen/tin char/chaar paanch/panch/paach chah/chhah/chhe/chhai saat/sat aath/aat nau das/dus gyarah/gyaarah barah/baarah terah chaudah pandrah/pandhrah solah satrah/sattrah atharah/athaarah unnis/unnees ' +
  'bees/bis ikkis/ikkees bais/baees teis/teees chaubis/chaubees pachchis/pachis/pachees/pacchis chhabbis/chabbis sattais/sattaees atthais/atthaees untis/unatees tees/tis ikatis/ikattis/ikatees battis/battees taintis/taintees chauntis/chauntees paintis/paintees chhattis/chhattees saintis/saintees adtis/adtees untalis/untaalis ' +
  'chalis/chaalis/chalees/chaalees iktalis/iktaalis bayalis/byalis taintalis/taintaalis chavalis/chauvalis paintalis/paintaalis/paintalees chhiyalis saintalis adtalis/adtaalis unchas/unanchas pachas/pachaas ikyavan/ikyaavan bavan/baavan tirpan chauvan pachpan/pachapan chhappan sattavan/sattaavan atthavan/atthaavan unsath ' +
  'saath/sath iksath baasath/basath tirsath/tiresath chaunsath/chausath painsath/paisath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar/pichhattar chhihattar sathattar athhattar unyasi/unasi ' +
  'assi ikyasi bayasi/byasi tirasi chaurasi pachasi chhiyasi sattasi atthasi nawasi/navasi nabbe/nabbey ikyanve banve/baanve tiranve chauranve pachanve/pichanve chhiyanve sattanve atthanve ninyanve/ninyaanve';

function hindi(words: string): Table {
  const out: Table = {};
  words.split(/\s+/).forEach((w, i) => { for (const x of w.split('/')) out[foldDevanagari(x)] = u(i, i === 1); });
  return out;
}
/** Same folding as quotes.ts applies to Devanagari: no nukta, one sign for the two nasal marks. */
function foldDevanagari(w: string): string {
  return w.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902');
}
function dev(t: Table): Table {
  const out: Table = {};
  for (const [k, v] of Object.entries(t)) out[foldDevanagari(k)] = v;
  return out;
}

const hi: Table = {
  ...SHORT, ...INDIAN,
  ...hindi(HI_0_99), ...hindi(ROMAN_0_99),
  ...dev({
    'छः': u(6), 'छ': u(6), 'पन्द्रह': u(15), 'अठ्ठाईस': u(28), 'अठ्ठावन': u(58),
    'सौ': { t: 'hundred' }, 'हजार': { t: 'scale', v: 1e3 }, 'लाख': { t: 'scale', v: 1e5 }, 'करोड़': { t: 'scale', v: 1e7 }, 'मिलियन': { t: 'scale', v: 1e6 },
    'दर्जन': { t: 'group', v: 12 },
    'आधा': { t: 'fraction', v: 1 / 2 }, 'आधी': { t: 'fraction', v: 1 / 2 }, 'आधे': { t: 'fraction', v: 1 / 2 },
    'तिहाई': { t: 'fraction', v: 1 / 3 }, 'चौथाई': { t: 'fraction', v: 1 / 4 },
    'पांचवां': { t: 'fraction', v: 1 / 5, needs: 'part' }, 'दसवां': { t: 'fraction', v: 1 / 10, needs: 'part' },
    'सवा': { t: 'hindi', add: 0.25, alone: 1.25 }, 'साढ़े': { t: 'hindi', add: 0.5, alone: NaN }, 'पौने': { t: 'hindi', add: -0.25, alone: 0.75 },
    'डेढ़': u(1.5), 'ढाई': u(2.5), 'अढ़ाई': u(2.5),
  }),
  sau: { t: 'hundred' }, ...many('hazaar hazar hajar hajaar', { t: 'scale', v: 1e3 }),
  darjan: { t: 'group', v: 12 }, dozen: { t: 'group', v: 12 },
  ...many('aadha aadhi aadhe adha adhi half', { t: 'fraction', v: 1 / 2 }), ...many('tihai tihaai', { t: 'fraction', v: 1 / 3 }), ...many('chauthai chauthaai', { t: 'fraction', v: 1 / 4 }),
  ...many('sava sawa savaa', { t: 'hindi', add: 0.25, alone: 1.25 }), ...many('saadhe sadhe sade saade', { t: 'hindi', add: 0.5, alone: NaN }), ...many('paune pone', { t: 'hindi', add: -0.25, alone: 0.75 }),
  ...many('dedh ded derh', u(1.5)), ...many('dhai dhaai adhai', u(2.5)),
};

export const LEXICON: Record<Lang, Table> = { en, es, pt, fr, de, hi };

// German writes a number as one word, so it is taken apart instead of looked up.
const DE_UNITS: Record<string, number> = {
  null: 0, ein: 1, eins: 1, eine: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, funf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11,
  zwolf: 12, zwoelf: 12, dreizehn: 13, vierzehn: 14, funfzehn: 15, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19,
};
const DE_TENS: Record<string, number> = {
  zwanzig: 20, dreissig: 30, vierzig: 40, funfzig: 50, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90,
};

/** «zweihundertfunfzigtausend» -> 250000; NaN when the word is not a number. */
export function germanNumber(w: string): number {
  if (w === '') return NaN;
  const t = w.indexOf('tausend');
  if (t >= 0) {
    const a = t === 0 ? 1 : germanNumber(w.slice(0, t));
    const rest = w.slice(t + 7).replace(/^und/, '');
    const b = rest === '' ? 0 : germanNumber(rest);
    return a < 1000 && b < 1000 ? a * 1000 + b : NaN;
  }
  const h = w.indexOf('hundert');
  if (h >= 0) {
    const a = h === 0 ? 1 : (DE_UNITS[w.slice(0, h)] ?? NaN);
    const rest = w.slice(h + 7).replace(/^und/, '');
    const b = rest === '' ? 0 : germanNumber(rest);
    return a < 20 && b < 100 ? a * 100 + b : NaN;
  }
  if (w === 'anderthalb' || w === 'eineinhalb') return 1.5;
  if (w.endsWith('einhalb')) return (DE_UNITS[w.slice(0, -7)] ?? NaN) + 0.5;
  if (w in DE_TENS) return DE_TENS[w];
  if (w in DE_UNITS) return DE_UNITS[w];
  const m = /^(.+)und(.+)$/.exec(w);
  if (m && m[1] in DE_UNITS && DE_UNITS[m[1]] < 10 && m[2] in DE_TENS) return DE_UNITS[m[1]] + DE_TENS[m[2]];
  return NaN;
}

// Frequent short words, used to tell in which language a text is written.
export const STOPWORDS: Record<Lang, string[]> = {
  en: 'the of and to we our is are that for with they it have from you my this but not what pays month'.split(' '),
  es: 'el la los las de que y en un una por con para del se nos es son al lo mes ventas esta pero muy nuestro'.split(' '),
  pt: 'o a os as de que e em um uma por com para do da nos nao ao no na sao mes vendas esta mas muito nosso dos das'.split(' '),
  fr: 'le la les de des et en un une que qui nous est sont par pour dans du au aux je il on ce mois ventes pas sur notre avec'.split(' '),
  de: 'der die das und wir ist sind mit von zu den dem ein eine nicht im auf fur es ich haben monat pro bei uns auch'.split(' '),
  hi: ('hai hain ka ki ke ko mein se aur hum main har mahine karte nahi nahin hota yeh woh wo ' +
    'है हैं का की के को में से और हम मैं हर नहीं यह वह पर').split(' '),
};
