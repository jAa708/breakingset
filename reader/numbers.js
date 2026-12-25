// Reads the numbers a person wrote, in digits or in words, in English, Spanish, Portuguese, French, German, Hindi and Hinglish.
// The model never writes a figure: it points at the words, and this file turns the words into a number.

const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').replace(/\u0901/g, '\u0902').toLowerCase();

// ---------- words of each language: plain values (added), hundreds (multiply 1..99) and magnitudes ----------
const list = (s, from = 0, step = 1) => { const o = {}; s.trim().split(/\s+/).forEach((w, i) => w.split('/').forEach(x => { o[strip(x)] = from + i * step; })); return o; };

const EN = { add: { ...list('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'),
  ...list('twenty thirty forty/fourty fifty sixty seventy eighty ninety', 20, 10), couple: 2 }, hundred: ['hundred'],
  mag: { thousand: 1e3, grand: 1e3, k: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, million: 1e6, millions: 1e6, mil: 1e6, mn: 1e6, m: 1e6, billion: 1e9, bn: 1e9, dozen: 12 },
  join: ['and', 'a', 'of'], half: ['half'], one: ['a', 'an'] };
const ES = { add: { ...list('cero uno/un/una/primero dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno/veintiun/veintiuna veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'),
  ...list('treinta cuarenta cincuenta sesenta setenta ochenta noventa', 30, 10), cien: 100, ciento: 100,
  ...list('doscientos/doscientas trescientos/trescientas cuatrocientos/cuatrocientas quinientos/quinientas seiscientos/seiscientas setecientos/setecientas ochocientos/ochocientas novecientos/novecientas', 200, 100) }, hundred: [],
  mag: { mil: 1e3, miles: 1e3, k: 1e3, millon: 1e6, millones: 1e6, mm: 1e6, m: 1e6, docena: 12, docenas: 12 }, join: ['y', 'de'], half: ['medio', 'media'], one: ['un', 'una'] };
const PT = { add: { ...list('zero um/uma dois/duas tres quatro cinco seis sete oito nove dez onze doze treze catorze/quatorze quinze dezesseis/dezasseis dezessete/dezassete dezoito dezenove/dezanove'),
  ...list('vinte trinta quarenta cinquenta/cinquenta sessenta setenta oitenta noventa', 20, 10), cem: 100, cento: 100,
  ...list('duzentos/duzentas trezentos/trezentas quatrocentos/quatrocentas quinhentos/quinhentas seiscentos/seiscentas setecentos/setecentas oitocentos/oitocentas novecentos/novecentas', 200, 100) }, hundred: [],
  mag: { mil: 1e3, k: 1e3, milhao: 1e6, milhoes: 1e6, mi: 1e6, bilhao: 1e9, bilhoes: 1e9, m: 1e6, duzia: 12, duzias: 12 }, join: ['e', 'de'], half: ['meio', 'meia'], one: ['um', 'uma'] };
const FR = { add: { ...list('zero un/une deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'),
  ...list('vingt/vingts trente quarante cinquante soixante septante huitante nonante', 20, 10), octante: 80 }, hundred: ['cent', 'cents'],
  mag: { mille: 1e3, k: 1e3, million: 1e6, millions: 1e6, m: 1e6, milliard: 1e9, milliards: 1e9, douzaine: 12, douzaines: 12, dizaine: 10 }, join: ['et', 'de', 'd'], half: ['demi', 'demie'], one: ['un', 'une'] };
const DE = { add: { ...list('null ein/eins/eine/einen/einem/einer zwei/zwo drei vier funf/fuenf sechs sieben acht neun zehn elf zwolf/zwoelf dreizehn vierzehn funfzehn/fuenfzehn sechzehn siebzehn achtzehn neunzehn'),
  ...list('zwanzig dreissig/dreißig vierzig funfzig/fuenfzig sechzig siebzig achtzig neunzig', 20, 10), anderthalb: 1.5, eineinhalb: 1.5, zweieinhalb: 2.5, dreieinhalb: 3.5, viereinhalb: 4.5, funfeinhalb: 5.5 },
  hundred: ['hundert'], mag: { tausend: 1e3, tsd: 1e3, k: 1e3, million: 1e6, millionen: 1e6, mio: 1e6, milliarde: 1e9, milliarden: 1e9, mrd: 1e9, dutzend: 12 }, join: ['und'], half: ['halb', 'halbe', 'halbes', 'halben'], one: ['ein', 'eine'] };
const HI = { add: list(`शून्य एक दो तीन चार पाँच/पांच छह/छः/छे/छ सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह/पन्द्रह/पंद्रा सोलह सत्रह अठारह/अट्ठारह उन्नीस बीस इक्कीस बाईस/बाइस तेईस/तेइस चौबीस पच्चीस छब्बीस सत्ताईस/सत्ताइस अट्ठाईस/अठ्ठाईस/अठाईस/अट्ठाइस उनतीस/उन्तीस तीस
  इकतीस/इकत्तीस बत्तीस तैंतीस/तेंतीस/तैतीस चौंतीस/चौतीस पैंतीस/पैतीस छत्तीस सैंतीस/सैतीस अड़तीस उनतालीस/उनचालीस/उन्तालीस चालीस इकतालीस बयालीस/ब्यालीस/बयालिस तैंतालीस/तिरतालीस/तैतालीस चौवालीस/चवालीस/चौंतालीस पैंतालीस/पैतालीस छियालीस/छयालिस सैंतालीस/सैतालीस अड़तालीस उनचास/उनंचास पचास
  इक्यावन/इक्यावान बावन तिरपन/तिरेपन चौवन/चौअन पचपन छप्पन सत्तावन अट्ठावन/अठावन/अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ/तिरेसठ चौंसठ/चौसठ पैंसठ/पैसठ छियासठ/छाछठ सड़सठ/सरसठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर/पिचहत्तर छिहत्तर/छियत्तर सतहत्तर अठहत्तर उन्यासी/उनासी अस्सी
  इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी/सतासी अट्ठासी/अठासी नवासी नब्बे इक्यानवे/इक्यानबे बानवे/बानबे तिरानवे/तिरानबे चौरानवे/चौरानबे पचानवे/पंचानवे/पंचानबे/पचानबे छियानवे/छियानबे सत्तानवे/सत्तानबे अट्ठानवे/अठानवे/अट्ठानबे निन्यानवे/निन्यानबे`),
  hundred: ['सौ'].map(strip), mag: { [strip('हज़ार')]: 1e3, 'लाख': 1e5, [strip('करोड़')]: 1e7, 'दर्जन': 12 }, join: [], half: [], one: [],
  plus: { [strip('सवा')]: 0.25, [strip('साढ़े')]: 0.5, [strip('पौने')]: -0.25, [strip('पौन')]: -0.25 }, fixed: { [strip('डेढ़')]: 1.5, [strip('ढाई')]: 2.5, [strip('अढ़ाई')]: 2.5, 'आधा': 0.5, 'आधे': 0.5 } };
// Hinglish has no fixed spelling: words are folded before they are compared.
const fold = w => strip(w).replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/ii+/g, 'i').replace(/oo+/g, 'u').replace(/w/g, 'v').replace(/z/g, 'j').replace(/([b-df-hj-np-tv-xz])\1+/g, '$1').replace(/chh/g, 'ch').replace(/ey/g, 'e').replace(/y(?=i)/g, '');
const foldList = s => Object.fromEntries(Object.entries(list(s)).map(([k, v]) => [fold(k), v]));
const HG = { add: { ...foldList(`shunya ek do teen chaar paanch chhe/chhah/chhai saat aath nau das/dus gyarah/gyara barah/bara terah/tera chaudah/chauda pandrah/pandhrah/pandra solah/sola satrah/satra atharah/athara unnis bees ikkis/ikis bais/baees teis/teyis chaubis pachis/pachchis/pacchis chabbis sattais/sattaees atthais/athais/atthaees untis/unatis tees
  iktis/ikattis/ikatis battis taintis/tentis/taitis chauntis/chautis paintis/paitis chattis/chhattis saintis/saitis adtis/artis/arhtis untalis/unchalis/untaalees chalis iktalis bayalis/byalis taintalis/tentalis chavalis/chauvalis/chauntalis paintalis/paitalis chiyalis/chhiyalis saintalis/saitalis adtalis/artalis unchas/unanchas pachas
  ikyavan/ikyawan bavan tirpan/tirepan chauvan/chauwan pachpan chappan/chhappan sattavan atthavan/athavan unsath saath/saatth/sath iksath basath tirsath/tiresath chaunsath/chausath painsath/paisath chiyasath sadsath/sarsath adsath/arsath unhattar sattar ikhattar bahattar tihattar chauhattar pachattar/pachhattar/pichattar chihattar satattar/sathattar athattar/athhattar unyasi/unasi assi
  ikyasi bayasi tirasi chaurasi pachasi chiyasi sattasi atthasi/athasi navasi nabbe/nabe ikyanve/ikyanbe banve/baanve tiranve chauranve pachanve/panchanve chiyanve sattanve atthanve ninyanve`) }, hundred: ['sau'].map(fold),
  mag: { [fold('hazaar')]: 1e3, [fold('hazar')]: 1e3, [fold('hajar')]: 1e3, hjar: 1e3, [fold('lakh')]: 1e5, lac: 1e5, laakh: 1e5, [fold('crore')]: 1e7, [fold('karod')]: 1e7, [fold('karor')]: 1e7, [fold('darjan')]: 12 }, join: [], half: [], one: [],
  plus: { [fold('sawa')]: 0.25, [fold('sava')]: 0.25, [fold('saadhe')]: 0.5, [fold('sadhe')]: 0.5, [fold('saade')]: 0.5, [fold('paune')]: -0.25, [fold('pone')]: -0.25 }, fixed: { [fold('dedh')]: 1.5, [fold('dhai')]: 2.5, [fold('dhaai')]: 2.5, [fold('adhai')]: 2.5, [fold('aadha')]: 0.5, [fold('aadhe')]: 0.5 } };
const POINT = new Set(['point', 'coma', 'virgula', 'virgule', 'komma', 'दशमलव', 'punto', 'ponto', 'dashamlav']);
const LANGS = { en: EN, es: ES, pt: PT, fr: FR, de: DE, hi: HI, hg: HG };

// ---------- shares said as fractions ----------
const DEN = {
  en: [[/half/, 2], [/thirds?/, 3], [/quarters?|fourths?/, 4], [/fifths?/, 5], [/sixths?/, 6], [/sevenths?/, 7], [/eighths?/, 8], [/ninths?/, 9], [/tenths?/, 10]],
  es: [[/tercios?|terceras? partes?/, 3], [/cuartos?|cuartas? partes?/, 4], [/quintos?|quintas? partes?/, 5], [/sextos?|sextas? partes?/, 6], [/septimos?|septimas? partes?/, 7], [/octavos?|octavas? partes?/, 8], [/novenos?|novenas? partes?/, 9], [/decimos?|decimas? partes?/, 10]],
  pt: [[/tercos?|tercas? partes?/, 3], [/quartos?|quartas? partes?/, 4], [/quintos?|quintas? partes?/, 5], [/sextos?|sextas? partes?/, 6], [/setimos?/, 7], [/oitavos?/, 8], [/nonos?/, 9], [/decimos?|decimas? partes?/, 10]],
  fr: [[/tiers/, 3], [/quarts?/, 4], [/cinquiemes?/, 5], [/sixiemes?/, 6], [/septiemes?/, 7], [/huitiemes?/, 8], [/neuviemes?/, 9], [/dixiemes?/, 10]],
  de: [[/drittel[ns]?/, 3], [/viertel[ns]?/, 4], [/funftel[ns]?/, 5], [/sechstel[ns]?/, 6], [/siebtel[ns]?/, 7], [/achtel[ns]?/, 8], [/neuntel[ns]?/, 9], [/zehntel[ns]?/, 10]],
};
const NUMERATOR = { en: 'a|an|one|two|three|four|five|six|seven|eight|nine', es: 'un|una|la|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|el', pt: 'um|uma|a|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|o',
  fr: 'un|le|les deux|les trois|les quatre|deux|trois|quatre|cinq|six|sept|huit|neuf', de: 'ein|einem|einen|das|zwei|drei|vier|funf|sechs|sieben|acht|neun' };
const HALF = { en: /\b(?:one )?half\b(?![- ]?(?:past|way|hour|an hour|a day|buried|\w*ed\b)|-\w)|\bhalves\b/g, es: /\b(?:la )?mitad\b/g, pt: /\b(?:a )?metade\b/g, fr: /\b(?:la )?moitie\b/g, de: /\b(?:die |zur )?halfte\b/g, hi: /(?:^|(?<=\s))आध[ाीे](?=\s|$|[,.।])/g, hg: /\baadh[aie]\b|\badh[aie]\b/g };
const HI_FR = [[/(?:दो)\s+तिहाई/g, 200 / 3], [/(?:एक\s+)?तिहाई/g, 100 / 3], [/(?:तीन)\s+चौथाई/g, 75], [/(?:एक\s+)?चौथाई/g, 25], [/पांचव[ाे][ं]?\s+हिस्स[ाे]/g, 20], [/दसव[ाे][ं]?\s+हिस्स[ाे]/g, 10]];
const HG_FR = [[/\bdo tihai\b/g, 200 / 3], [/\b(?:ek )?tihai\b/g, 100 / 3], [/\bteen chauthai\b/g, 75], [/\b(?:ek )?chauthai\b/g, 25], [/\bpa+nchva+n? hissa\b/g, 20], [/\bdasva+n? hissa\b/g, 10]];
const HALF_TIME = {
  en: [[/(?<!\p{L})(\p{L}+ |\d+ )?(year|month|week)s? and a half(?!\p{L})/gu], [/(?<!\p{L})(half an? )(year|month)(?!\p{L})/gu, true]], es: [[/(?<!\p{L})(\p{L}+ |\d+ )?(ano|mes|semana)(?:es|s)? y medi[oa](?!\p{L})/gu], [/(?<!\p{L})(medio )(ano|mes)(?!\p{L})/gu, true]],
  pt: [[/(?<!\p{L})(\p{L}+ |\d+ )?(ano|mes|semana)(?:es|s)? e mei[oa](?!\p{L})/gu], [/(?<!\p{L})(meio )(ano|mes)(?!\p{L})/gu, true]], fr: [[/(?<!\p{L})(\p{L}+ |\d+ )?(an|mois|semaine)s? et demie?(?!\p{L})/gu], [/(?<!\p{L})(demi-?e?-?)(annee|mois)(?!\p{L})/gu, true]],
  de: [[/(?<!\p{L})(halbe[ns]? )(jahr|monat)(?:e?s)?(?!\p{L})/gu, true]],
};
const IN_N = { en: /\b(one|two|three|four|1|2|3|4) (?:in|out of)(?: every)? (two|three|four|five|six|seven|eight|nine|ten|\d+)\b/g, es: /\b(una?|uno|dos|tres|cuatro|1|2|3|4) de cada (dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d+)\b/g,
  pt: /\b(uma?|dois|duas|tres|quatro|1|2|3|4) (?:em|de) cada (dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|\d+)\b/g, fr: /\b(une?|deux|trois|quatre|1|2|3|4) (?:sur|fois sur) (deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d+)\b/g, de: /\b(eine?[rs]?|zwei|drei|vier|1|2|3|4) von (zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|\d+)\b/g };

// ---------- what follows a number: percent, period of money, length of time ----------
const PERCENT = /^\s*(?:%|％|per ?cent(?:age)?\b|percent\b|pct\b|por ciento\b|por cien\b|por cento\b|pour ?-?cent\b|prozent\b|v\. ?h\.|प्रतिशत|फीसदी|परसेंट|pratishat\b|fi?ee?sadi\b|feesdi\b|takka\b|taka\b)/;
const T = {
  day: 'days?|daily|dias?|diari[oa]s?|jours?|journalier|jour|tage?[ns]?|taglich|दिन(?:ों)?|रोज|रोजाना|din|roz|rozana',
  week: 'weeks?|weekly|wk|semanas?|semanal(?:es)?|semanais|semaines?|hebdomadaires?|wochen?|wochentlich|हफ्त[ेाों]+|सप्ताह|hafte|hafta|hafton',
  month: 'months?|monthly|mo|mes|meses|mensual(?:es)?|mensualmente|mensal|mensais|mensalmente|mois|mensuel(?:s|le|les)?|mensuellement|monate?[ns]?|monatlich(?:e[rns]?)?|महीन[ेाों]+|माह|मासिक|mahin[ae]|mahino|maheen[ae]|mahiney|maah',
  quarter: 'quarters?|quarterly|trimestres?|trimestral(?:es)?|trimestrais|trimestriel(?:s|le|les)?|quartale?[ns]?|quartalsweise|तिमाही|timahi|teemahi',
  year: 'years?|yearly|yr|annual(?:ly)?|annum|anos?|anual(?:es|mente)?|anuais|ans?|annees?|annuel(?:s|le|les)?|annuellement|jahre?[ns]?|jahrlich(?:e[rns]?)?|साल(?:ाना)?|वर्ष|वार्षिक|saal|salana|saalana|varsh',
};
const TIME = Object.entries(T).map(([u, s]) => [u, new RegExp(`(?<![\\p{L}\\p{M}])(?:${s})(?![\\p{L}\\p{M}])`, 'u')]);
const FORTNIGHT = /(?<!\p{L})(fortnight|quincena|quinzena|quinzaine)(?!\p{L})/u;
const NOW = /(?<!\p{L})(?:cash|on the spot|on delivery|upfront|up front|in advance|straight away|immediately|al contado|de contado|contado|en el acto|en efectivo|al instante|contra entrega|por adelantado|a vista|na hora|na entrega|em dinheiro|adiantado|comptant|en especes|sur place|a la livraison|tout de suite|d'avance|bar|sofort|vorkasse|bei lieferung|im voraus|नकद|तुरंत|हाथों ?हाथ|उसी समय|nakad|cash mein|turant|usi waqt|haath ke haath)(?!\p{L})/u;

// ---------- language of the whole text, by its small words ----------
const STOP = { en: 'the and of we our is are to for with in it my they from that', es: 'el la los las de que y en con un una por nos es son para del al mi se', pt: 'o os as de que e em com um uma por nos é são para do da no na meu minha se não ao',
  fr: 'le la les de que et en avec un une pour nous est sont du des au mon ma notre il ils je pas sur', de: 'der die das und ist wir uns mit ein eine für von im in den dem ich sind auf nicht es', hg: 'hai hain ka ki ke mein ko hum mera humara hamara aur bhi nahi nahin wala wale wali hoon toh yeh woh raha rahi karte unka unke iska kiraya mahine' };
const STOPS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v.split(' '))]));
export function detectLanguage(text) {
  const dev = (text.match(/[\u0904-\u0939]/g) || []).length, lat = (text.match(/[a-zA-Z]/g) || []).length;
  if (dev > 12 && dev > lat * 0.25) return 'hi';
  const n = {}; for (const w of text.toLowerCase().match(/[\p{L}\p{M}]+/gu) || []) for (const k in STOPS) if (STOPS[k].has(w)) n[k] = (n[k] || 0) + 1;
  const most = Math.max(0, ...['en', 'es', 'pt', 'fr', 'de'].map(k => n[k] || 0));
  if ((n.hg || 0) >= 3 && n.hg > most * 0.25) return 'hg';
  if (/[ãõ]|\bnão\b|ções\b/i.test(text)) n.pt = (n.pt || 0) * 1.4; if (/[ñ¿¡]|ción\b/i.test(text)) n.es = (n.es || 0) * 1.4; if (/[ßäöü]/i.test(text)) n.de = (n.de || 0) * 1.4;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'en';
}

// ---------- digits ----------
const DEC = { es: ',', pt: ',', fr: ',', de: ',' };
function digits(s, dec = '.', big = false) {               // big: «2.507 million», where three digits after the point are decimals
  s = s.replace(/[\s\u00a0\u202f'’]/g, '');
  const dots = (s.match(/\./g) || []).length, commas = (s.match(/,/g) || []).length;
  if (dots && commas) { const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ','; const th = dec === '.' ? ',' : '.'; return +s.split(th).join('').replace(dec, '.'); }
  const sep = dots ? '.' : commas ? ',' : null; if (!sep) return +s;
  const parts = s.split(sep);
  if (parts.length > 2) return +parts.join('');
  if (big && sep === dec) return +(parts[0] + '.' + parts[1]);
  return parts[1].length === 3 && parts[0].length <= 3 && parts[0] !== '0' ? +parts.join('') : +(parts[0] + '.' + parts[1]);
}
const dev2lat = s => s.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966));

function deCompound(w) {
  if (w in DE.add) return DE.add[w];
  let m;
  if ((m = w.match(/^(.*?)tausend(.*)$/))) { const a = m[1] ? deCompound(m[1]) : 1, b = m[2] ? deCompound(m[2].replace(/^und/, '')) : 0; return a == null || b == null ? null : a * 1000 + b; }
  if ((m = w.match(/^(.*?)hundert(.*)$/))) { const a = m[1] ? deCompound(m[1]) : 1, b = m[2] ? deCompound(m[2].replace(/^und/, '')) : 0; return a == null || b == null ? null : a * 100 + b; }
  if ((m = w.match(/^(ein|zwei|drei|vier|funf|fuenf|sechs|sieben|acht|neun)und(.+)$/)) && DE.add[m[2]] >= 20) return DE.add[m[1]] + DE.add[m[2]];
  return null;
}

// Every number in the text, with its place. Offsets refer to the original string.
export function readNumbers(original, lang) {
  // same length on purpose: every change below replaces one character by one character
  const low = [...dev2lat(original)].map(c => { const s = strip(c); return s.length === c.length ? s : s.length ? s[0].padEnd(c.length) : (/[\u0300-\u036f\u093c]/.test(c) ? '\u0000' : c.toLowerCase().slice(0, c.length)); }).join('');
  lang = lang || detectLanguage(original);
  const out = [], used = [];
  const free = (a, b) => !used.some(([x, y]) => a < y && b > x);
  const take = (a, b, v, extra = {}) => { out.push({ v, start: a, end: b, text: original.slice(a, b), ...extra }); used.push([a, b]); };
  const langs = lang === 'hg' ? ['hg', 'en'] : lang === 'hi' ? ['hi', 'en'] : [lang];
  if (langs.includes('en')) for (const m of low.matchAll(/\bone half\b(?! (?:a )?(?:million|thousand|dozen))/g)) take(m.index, m.index + m[0].length, 50, { percent: true, fraction: true });
  // fractions first: «two thirds», «la mitad», «one in five»
  for (const l of langs) {
    if (DEN[l]) for (const [re, d] of DEN[l]) for (const m of low.matchAll(new RegExp(`(?<![\\p{L}\\d])(?:(${NUMERATOR[l]})[ -])?(${re.source})(?!\\p{L})`, 'gu'))) {
      if (l === 'en' && d === 2) continue;
      const nWord = (m[1] || '').replace(/^les /, ''); const n = !nWord || ['la', 'el', 'o', 'a', 'an', 'le', 'das', 'un', 'una', 'um', 'uma', 'ein', 'einem', 'einen', 'one'].includes(nWord) ? 1 : LANGS[l].add[nWord];
      if (!m[1] && (l === 'en' || d === 4 && l !== 'fr')) continue;            // «quarter» alone is a period, not a share
      if (l === 'en' && d === 4 && !/^(?:one|a|two|three)$/.test(nWord)) continue;
      const after = low.slice(m.index + m[0].length, m.index + m[0].length + 24);
      if (l === 'en' && d === 4 && nWord === 'a' && !/^\s*(?:of|share|comes|goes|,|\.|$)/.test(after)) continue;   // «42,000 a quarter»
      if (n && n < d && free(m.index, m.index + m[0].length)) take(m.index, m.index + m[0].length, n * 100 / d, { percent: true, fraction: true });
    }
    if (IN_N[l]) for (const m of low.matchAll(IN_N[l])) { const val = w => /^\d/.test(w) ? +w : LANGS[l].add[w] ?? 1; if (free(m.index, m.index + m[0].length) && val(m[1]) < val(m[2])) take(m.index, m.index + m[0].length, 100 * val(m[1]) / val(m[2]), { percent: true, fraction: true }); }
    for (const [re, v] of l === 'hi' ? HI_FR : l === 'hg' ? HG_FR : []) for (const m of low.matchAll(re)) if (free(m.index, m.index + m[0].length)) take(m.index, m.index + m[0].length, v, { percent: true, fraction: true });
  }
  for (const l of langs) if (HALF_TIME[l]) for (const [r, half] of HALF_TIME[l]) for (const m of low.matchAll(r)) {
    const u = TIME.find(([, x]) => x.test(m[2]))?.[0], w = m[1] && m[1].trim(); if (!u || !free(m.index, m.index + m[0].length)) continue;
    const n = half ? 0 : !w ? 1 : /^\d+$/.test(w) ? +w : LANGS[l].add[w] ?? 1; const a = m.index + (w && !half && n === 1 && !(w in LANGS[l].add) ? m[1].length : 0);
    take(a, m.index + m[0].length, n + 0.5, { time: u, timeAt: 0 });
  }
  // «por ciento», «pour cent»: after a number the second word is not a hundred
  for (const m of low.matchAll(/(\d|[\p{L}]+)[\s\u00a0\u202f]*((?:por|pour|per)[- ](?:ciento|cien|cento|cent)(?!\p{L}))/gu)) {
    const w = m[1]; if (/\d/.test(w) || langs.some(l => { const k = l === 'hg' ? fold(w) : w; return Object.hasOwn(LANGS[l].add, k) || Object.hasOwn(LANGS[l].mag, k) || LANGS[l].hundred.includes(k); })) { const a = m.index + m[0].length - m[2].length; used.push([a, a + m[2].length]); }
  }
  // tokens
  const tok = [], re = /\d{1,3}(?:[ \u00a0\u202f'’]\d{3})+(?:[.,]\d{1,2})?(?![\d.,]*\d)|\d+(?:[.,]\d+)*|[\p{L}\p{M}\u0000]+/gu;
  for (const m of low.matchAll(re)) { const w = m[0], a = m.index, b = a + w.length; tok.push(/^\d/.test(w) ? { d: digits(w, DEC[lang] || '.', /^\s?(?:m(?!\p{L})|mill|milh|mio|lakh|lac|crore|karod|bn|mn|लाख|करोड)/u.test(low.slice(b, b + 7).replace(/\u0000/g, ''))), a, b } : { w: w.replace(/\u0000/g, ''), a, b }); }
  const L = langs.map(l => LANGS[l]);
  const look = (t, table) => { for (const [i, l] of L.entries()) { const k = langs[i] === 'hg' ? fold(t.w) : t.w; const v = l[table]; if (!v) continue; if (Array.isArray(v) ? v.includes(k) : Object.hasOwn(v, k)) return Array.isArray(v) ? true : v[k]; } return undefined; };
  for (let i = 0; i < tok.length; i++) {
    let t = tok[i]; if (!free(t.a, t.b)) continue;
    let total = 0, cur = null, a = t.a, b = t.b, j = i, seen = false, floor = Infinity, strong = false, plus = 0, lastMag = Infinity, hasDigits = false, g = t.b;
    const gapOk = (x, y) => /^[\s\-\u00a0\u202f.'’]{0,2}$/.test(low.slice(x, y));
    for (; j < tok.length; j++) {
      t = tok[j]; if (!free(t.a, t.b)) break; if (j > i && !gapOk(g, t.a) && !(cur == null && lastMag !== Infinity && t.w && /^, ?$/.test(low.slice(g, t.a)) && look(t, 'add') !== undefined && !look(t, 'one'))) break; g = t.b;
      if (t.d !== undefined) { if (seen) break; cur = t.d; seen = strong = hasDigits = true; floor = 0; b = t.b; continue; }
      let mag = look(t, 'mag');
      if (mag !== undefined && t.w.length <= 2 && !(hasDigits && b === t.a || hasDigits && /^(mn|bn|mm|mi|k)$/.test(t.w))) mag = undefined;       // «k», «m» only right after digits
      if (mag !== undefined && (seen || plus || (t.w.length > 2 && mag >= 1000 && t.w !== 'million' && t.w !== 'mil' || (t.w === 'mil' && (lang === 'es' || lang === 'pt')))) && !(lang === 'en' && t.w === 'mil' && !hasDigits)) {
        if (mag === lastMag) break;
        if (mag > lastMag) { if (total >= 1e6 || cur == null && total !== 1000 && !(total < 1e6)) break; total = (total + (cur ?? 0)) * mag; cur = null; lastMag = mag; floor = mag; b = t.b; continue; }
        total += (cur == null ? 1 + plus : cur) * mag; plus = 0; cur = null; lastMag = mag; floor = mag; seen = strong = true; b = t.b; continue;
      }
      if (hasDigits && cur !== null) break;
      if (look(t, 'hundred')) { const c = cur == null ? 1 + plus : cur; if (c >= 100 && c % 100 === 0) break; cur = (c >= 100 ? Math.floor(c / 100) * 100 + (c % 100) * 100 : c * 100); plus = 0; floor = 100; seen = strong = true; b = t.b; continue; }
      const p = look(t, 'plus'); if (p !== undefined) { if (seen) break; plus = p; b = t.b; continue; }
      const f = look(t, 'fixed'); if (f !== undefined) { if (seen) break; if (f === 0.5) { const n = tok[j + 1]; if (!n || n.d !== undefined || look(n, 'mag') === undefined) break; } cur = f; floor = 0; seen = strong = true; b = t.b; continue; }
      if (look(t, 'half') && seen && cur === 1 && !strong && lastMag === Infinity && j === i + 1) { cur = null; total = 0; seen = false; floor = Infinity; }
      if (look(t, 'half')) {                                                     // «half a million», «millón y medio», «two and a half»
        const n = tok[j + 1], n2 = tok[j + 2];
        if (!seen) { const k = n && look(n, 'one') && n2 ? 2 : 1, x = tok[j + k]; const mg = x && x.d === undefined ? look(x, 'mag') : undefined; if (mg !== undefined && x.w.length > 2) { total = mg / 2; cur = null; b = x.b; seen = strong = true; j += k; lastMag = mg; floor = 0; } break; }
        if (lastMag !== Infinity && cur == null) total += lastMag / 2; else { cur = (cur ?? 0) + 0.5; b = t.b; const mg = n && n.d === undefined && gapOk(t.b, n.a) ? look(n, 'mag') : undefined; if (mg !== undefined && n.w.length > 2) { total += cur * mg; cur = null; b = n.b; j++; } break; }
        b = t.b; break;
      }
      let v = look(t, 'add'); if (v === undefined && langs.includes('de')) { v = deCompound(t.w) ?? undefined; }
      if (v !== undefined) {
        if (lang === 'fr' && v === 20 && cur !== null && cur % 100 === 4) { cur = cur - 4 + 80; floor = 20; b = t.b; continue; }
        if (seen && !(v < floor)) break;
        if (lang === 'fr' && seen && floor === 10 && tok[j - 1].w === 'dix' && v < 7) break;
        cur = (cur ?? 0) + v + (seen ? 0 : plus); if (!seen) plus = 0; seen = true; b = t.b;
        if (!(L.some(l => l.one?.includes(t.w)) || t.w === 'uno')) strong = true;
        floor = v >= 100 ? 100 : v >= 20 && v % 10 === 0 ? (lang === 'fr' && v === 60 ? 20 : 10) : lang === 'fr' && v === 10 ? 10 : 0.0001;
        continue;
      }
      if (seen && cur !== null && POINT.has(t.w) && tok[j + 1]?.w) {              // «three point five million»
        let q = 0.1, k = j + 1, any = false; for (; tok[k]?.w && gapOk(tok[k - 1].b, tok[k].a); k++) { const x = look(tok[k], 'add'); if (x === undefined || x > 9 && !(q === 0.1 && x < 100)) break; cur += x > 9 ? x / 100 : x * q; q /= 10; any = true; if (x > 9) { k++; break; } }
        if (any) { j = k - 1; g = b = tok[j].b; floor = 0; strong = true; continue; }
      }
      if (seen && look(t, 'join')) { const n = tok[j + 1]; if (n && n.d === undefined && gapOk(t.b, n.a)) {
        const n1 = look(n, 'one') && tok[j + 2] && look(tok[j + 2], 'half') ? 2 : 1, x = tok[j + n1];
        if (x && x.d === undefined && (look(x, 'half') || (look(x, 'mag') !== undefined && x.w.length > 2 && (look(x, 'mag') < lastMag)) || (t.w !== 'de' && t.w !== 'of' && ((look(x, 'add') ?? (langs.includes('de') ? deCompound(x.w) : undefined)) ?? Infinity) < Math.max(floor, cur == null ? lastMag : 0)))) { j += n1 - 1; g = tok[j].b; continue; } } break; }
      if (!seen && look(t, 'one')) { const n = tok[j + 1]; if (n && n.d === undefined && (look(n, 'mag') !== undefined && n.w.length > 2 || look(n, 'hundred') || (look(n, 'half') && tok[j + 2]))) { b = t.b; continue; } }
      break;
    }
    if (seen) { const v = total + (cur ?? 0); out.push({ v, start: a, end: b, text: original.slice(a, b), weak: !strong }); used.push([a, b]); while (i + 1 < tok.length && tok[i + 1].a < b) i++; }
  }
  for (const l of langs) for (const m of low.matchAll(HALF[l])) if (free(m.index, m.index + m[0].length)) take(m.index, m.index + m[0].length, 50, { percent: true, fraction: true });
  // what follows (or closely precedes) each number
  out.sort((x, y) => x.start - y.start);
  const flat = low.replace(/\u0000/g, ' ');
  out.forEach((n, i) => {
    if (n.time) return;
    const stop = Math.min(out[i + 1]?.start ?? flat.length, n.end + 42);
    const tail = flat.slice(n.end, stop).split(/[.;!?\n|।](?:\s|$)|,\s/)[0];
    if (PERCENT.test(tail)) { n.percent = true; n.end += tail.match(PERCENT)[0].length; n.text = original.slice(n.start, n.end); }
    let best = null; for (const [u, r] of TIME) { const m = tail.match(r); if (m && (!best || m.index < best.at)) best = { u, at: m.index, end: n.end + m.index + m[0].length }; }
    if (best) { n.time = best.u; n.timeAt = best.at; n.timeEnd = best.end; n.tail = tail; }
  });
  return out.filter(n => !(n.weak && !n.percent && !n.time) || out.length === 1).map(({ tail, ...n }) => n);
}

// «unit» is what the model said: a period of money, percent, a length of time or money. Returns { v, unit, start, end } or null.
export const PERIODS = ['day', 'week', 'month', 'quarter', 'year'];
export const LENGTHS = ['days', 'weeks', 'months', 'years'];
export function readNumber(quote, unit, lang) {
  const all = readNumbers(quote, lang), flat = strip(quote);
  if (LENGTHS.includes(unit)) {
    const f = flat.match(FORTNIGHT);
    if (f && !all.some(n => !n.weak && n.v !== 15)) return { v: f[1] === 'fortnight' ? 14 : 15, unit: 'days', start: 0, end: quote.length };
    let c = all.filter(n => !n.percent && n.time && n.timeAt < 14); if (!c.length) c = all.filter(n => !n.percent && !n.weak); if (!c.length) c = all.filter(n => !n.percent && all.length === 1);
    if (!c.length) return NOW.test(flat) ? { v: 0, unit: 'days', start: 0, end: quote.length } : null;
    const n = c[0], u = n.time && n.timeAt < 14 && n.time !== 'quarter' ? n.time + 's' : unit;
    return u === 'weeks' ? { v: n.v * 7, unit: 'days', start: n.start, end: n.end } : u === 'years' ? { v: n.v * 12, unit: 'months', start: n.start, end: n.end } : { v: n.v, unit: u, start: n.start, end: n.end };
  }
  if (unit === 'percent') {
    let c = all.filter(n => n.percent); if (!c.length) c = all.filter(n => n.v <= 100 && !n.weak); if (!c.length) return null;
    return c[0].v <= 100.0001 ? { v: Math.round(c[0].v * 1e6) / 1e6, unit, start: c[0].start, end: c[0].end } : null;
  }
  let c = all.filter(n => !n.percent && !n.weak); if (!c.length) c = all.filter(n => !n.percent && n.time); if (!c.length) return null;
  if (c.length > 1) { const p = c.filter(n => n.time); if (PERIODS.includes(unit) && p.length) c = p; c = [...c].sort((x, y) => y.v - x.v); }
  const n = c[0]; let u = unit;
  if (PERIODS.includes(unit) && n.time && n.time !== unit && n.timeAt < 12) u = n.time;       // the words next to the figure win over the model
  return { v: n.v, unit: u, start: n.start, end: n.end };
}

// ---------- months of the year ----------
const MONTHS = ['january|jan|enero|ene|janeiro|janvier|janv|januar|jaenner|janner|जनवरी|janvari|janwari', 'february|feb|febrero|fevereiro|fev|fevrier|fevr|februar|feber|फरवरी|farvari|farwari', 'march|mar|marzo|marco|mars|marz|maerz|मार्च', 'april|apr|abril|abr|avril|avr|अप्रैल|aprail',
  'may|mayo|maio|mai|मई|mei', 'june|jun|junio|junho|juin|juni|जून|joon', 'july|jul|julio|julho|juillet|juli|जुलाई|julai', 'august|aug|agosto|ago|aout|अगस्त|agast', 'september|sept|sep|septiembre|setiembre|set|setembro|septembre|सितंबर|सितम्बर|sitambar|sitamber', 'october|oct|octubre|outubro|out|octobre|oktober|okt|अक्टूबर|अक्तूबर|aktubar|aktoobar',
  'november|nov|noviembre|novembro|novembre|नवंबर|नवम्बर|navambar', 'december|dec|diciembre|dic|dezembro|dez|decembre|dezember|दिसंबर|दिसम्बर|disambar'].map(s => new RegExp(`(?<![\\p{L}\\p{M}])(?:${s.split('|').map(strip).join('|')})(?![\\p{L}\\p{M}])`, 'gu'));
const RANGE = /^\s*(?:to|through|till|until|a|hasta|ate|à|au|jusqu'?a|jusqu’?a|jusqu’?en|jusqu'?en|bis|से|se|–|-|—)\s*$/;
export function readMonths(quote) {
  const t = strip(quote), hits = []; MONTHS.forEach((r, i) => { for (const m of t.matchAll(r)) hits.push([m.index, m.index + m[0].length, i + 1]); });
  hits.sort((a, b) => a[0] - b[0]); const out = new Set(hits.map(h => h[2]));
  for (let i = 1; i < hits.length; i++) if (RANGE.test(t.slice(hits[i - 1][1], hits[i][0]))) { let m = hits[i - 1][2]; while (m !== hits[i][2]) { out.add(m); m = m % 12 + 1; } }
  return [...out].sort((a, b) => a - b);
}
