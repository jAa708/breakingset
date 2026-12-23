// When does a story happen? The dates of an idea are chosen by the search of the engine. A story that names a month, a season or a holiday is
// kept only if the start that the engine chose falls in it: nobody reads «in October» beside a date of March. In the six languages.

import { fold, monthsIn } from './quotes.ts';

/** Days of the year, 0 to 364, both included. `from` after `to` goes over the new year. */
export interface Window { from: number; to: number }
/** What is needed to place a season: the country (or, without it, the currency), the sales of each month, and the day on which the year of the engine starts. */
export interface Year { country?: string; currency?: string; season: number[]; start_day: number; low?: number }      // low = month in which the cash is lowest, 1 to 12

const FIRST = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
const month = (m: number): Window => ({ from: FIRST[m - 1], to: FIRST[m] - 1 }), day = (m: number, d: number) => FIRST[m - 1] + d - 1;
const span = (w: Window) => ((w.to - w.from + 365) % 365) + 1, at = (d: number) => ((Math.round(d) % 365) + 365) % 365;
const W = (words: string) => `(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}\\p{M}])`;

const SOUTH = new Set('AR AU BO BR BW CL FJ LS MG MW MZ NA NZ PE PY SZ UY ZA ZM ZW AO'.split(' ')), SOUTH_MONEY = new Set('ARS AUD BOB BRL BWP CLP NZD PEN PYG UYU ZAR ZMW AOA MZN NAD'.split(' '));
/** Which half of the world: one, or both when nobody said. */
const halves = (y: Year): ('north' | 'south')[] => (y.country ? [SOUTH.has(y.country) ? 'south' : 'north'] : y.currency ? [SOUTH_MONEY.has(y.currency) ? 'south' : 'north'] : ['north', 'south']);

// The seasons by the calendar and by the weather: what either of them calls summer is summer.
const SEASONS: [words: string, north: Window][] = [
  [W('spring|springtime|primavera|printemps|fruhling\\p{L}*|fruhjahr\\p{L}*|vasant|\u0935\u0938\u0902\u0924|\u092c\u0938\u0902\u0924'), { from: day(3, 1), to: day(6, 21) }],
  [W('summer\\p{L}*|midsummer|heat ?waves?|veranos?|veraniegos?|canicula|verao|veroes|(?<=(?:en|cet|plein|chaque|bel|un|l\'|d\') ?)ete|etes|(?:swimming|bathing|beach)[- ]season|temporada de (?:playa|piscinas)|epoca balnear|saison balneaire|badesaison|estival\\p{L}*|canicule|sommer\\p{L}*|\\p{L}+sommer|garmi|garmiyon|\u0917\u0930\u094d\u092e\u0940|\u0917\u0930\u094d\u092e\u093f\u092f\u094b\u0902'), { from: day(6, 1), to: day(9, 22) }],
  [W('autumn\\p{L}*|otono|otonal\\p{L}*|outono\\p{L}*|automnes?|automnal\\p{L}*|herbst\\p{L}*|\\p{L}+herbst|patjhad|\u092a\u0924\u091d\u0921|\u0936\u0930\u0926'), { from: day(9, 1), to: day(12, 20) }],
  [W('winter\\p{L}*|midwinter|ski(?:ing)?[- ]season|skisaison|inviernos?|invernal\\p{L}*|invernos?|hivers?|hivernal\\p{L}*|\\p{L}+winter|sardi|sardiyon|\u0938\u0930\u094d\u0926\u0940|\u0938\u0930\u094d\u0926\u093f\u092f\u094b\u0902|\u091c\u093e\u0921\u0947'), { from: day(12, 1), to: day(3, 20) }],
  [W('rainy season|wet season|monsoons?|(?:temporada|epoca) de (?:lluvias|chuvas)|estacao (?:das chuvas|chuvosa)|saison des pluies|mousson|regenzeit|monsun\\p{L}*|barsaat|barish ka mausam|\u092e\u093e\u0928\u0938\u0942\u0928|\u092c\u0930\u0938\u093e\u0924'), { from: day(5, 15), to: day(10, 31) }],
  [W('dry season|(?:temporada|epoca) (?:seca|de sequia)|estacao seca|estiagem|saison seche|trockenzeit'), { from: day(11, 1), to: day(5, 31) }],
  [W('(?:hurricane|typhoon|cyclone|storm) season|temporada de (?:huracanes|ciclones|furacoes)|saison des (?:ouragans|cyclones|typhons)|(?:hurrikan|taifun|zyklon)saison'), { from: day(6, 1), to: day(11, 30) }],
];
/** «The fall» is a season in some places, and what sales do in others. */
const FALL = /(?<![\p{L}])(?:in|this|last|next|late|early|mid|every|each|during|before|after|wet|dry|cold|warm|mild) (?:the )?fall(?![\p{L}])(?! (?:in|of|to|by)(?![\p{L}]))/u;
// Holidays. The ones that move have every date that they can take; the ones that go by the moon, the dates of this year and the next two.
const HOLIDAYS: [words: string, when: Window][] = [
  [W('christmas\\p{L}*|xmas|holiday (?:season|peak|rush|sales|shopping|period|orders|stock|titles|gifts?|presents?|weeks)|(?:the|festive|winter) holidays|festive season|navidad\\p{L}*|navidenos?|navidenas?|fiestas de fin de ano|fin de ano|natal|natalin\\p{L}*|festas de fim de ano|fim de ano|noel|fetes de fin d\'annee|weihnacht\\p{L}*|advent\\p{L}*|vorweihnacht\\p{L}*|\u0915\u094d\u0930\u093f\u0938\u092e\u0938'), { from: day(11, 15), to: day(1, 6) }],
  [W('new year\\p{L}*(?:\'s)?(?: eve| day)?|ano nuevo|nochevieja|ano novo|reveillon|nouvel an|jour de l\'an|neujahr\\p{L}*|silvester\\p{L}*|naya saal|\u0928\u092f\u093e \u0938\u093e\u0932|\u0928\u090f \u0938\u093e\u0932'), { from: day(12, 26), to: day(1, 10) }],
  [W('easter\\p{L}*|holy week|good friday|semana santa|pascuas?|pascoa|paques|vendredi saint|oster\\p{L}*|karfreitag|karwoche'), { from: day(3, 15), to: day(4, 28) }],
  [W('carnival|mardi gras|carnaval\\p{L}*|karneval\\p{L}*|fasching\\p{L}*|fastnacht'), { from: day(1, 25), to: day(3, 12) }], [W('valentine\\p{L}*(?:\'s)?(?: day)?|san valentin|dia dos namorados|saint-valentin|saint valentin|valentinstag'), { from: day(2, 1), to: day(2, 15) }],
  [W('mothers?\'?s?\'? day|dia de (?:la madre|las madres)|dia das maes|fete des meres|muttertag'), { from: day(4, 28), to: day(6, 1) }], [W('halloween|day of the dead|dia de (?:los )?(?:muertos|difuntos)|dia de finados|toussaint|allerheiligen'), { from: day(10, 15), to: day(11, 3) }],
  [W('thanksgiving|black friday|cyber monday|accion de gracias|viernes negro'), { from: day(11, 15), to: day(12, 2) }], [W('(?:chinese|lunar) new year|spring festival|ano nuevo chino|ano novo chines|nouvel an chinois|chinesisches neujahr\\p{L}*'), { from: day(1, 20), to: day(2, 28) }],
  [W('diwali|deepavali|deewali|\u0926\u093f\u0935\u093e\u0932\u0940|\u0926\u0940\u092a\u093e\u0935\u0932\u0940'), { from: day(10, 15), to: day(11, 15) }], [W('holi|\u0939\u094b\u0932\u0940'), { from: day(2, 28), to: day(3, 25) }], [W('navratri|durga puja|dussehra|\u0928\u0935\u0930\u093e\u0924\u094d\u0930\u093f|\u0926\u0936\u0939\u0930\u093e'), { from: day(9, 25), to: day(10, 25) }],
  [W('ramadan|ramadhan|ramzan|\u0930\u092e\u091c\u093e\u0928'), { from: day(1, 26), to: day(3, 20) }], [W('eid al-fitr|eid|\u0908\u0926'), { from: day(2, 25), to: day(6, 17) }], [W('oktoberfest'), { from: day(9, 16), to: day(10, 6) }], [W('golden week'), { from: day(4, 28), to: day(5, 7) }],
  [W('back[- ]to[- ]school|vuelta (?:al cole\\p{L}*|a clases)|regreso a clases|volta as aulas|rentree(?: scolaire)?|schulanfang|schulbeginn'), { from: day(8, 1), to: day(9, 20) }],
];
const MONTH_WORDS = 'january|february|march|april|may|june|july|august|september|october|november|december|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|janeiro|fevereiro|marco|maio|junho|julho|setembro|outubro|novembro|dezembro|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|januar|februar|marz|juni|juli|oktober|dezember|\u091c\u0928\u0935\u0930\u0940|\u092b\u0930\u0935\u0930\u0940|\u092e\u093e\u0930\u094d\u091a|\u0905\u092a\u094d\u0930\u0948\u0932|\u092e\u0908|\u091c\u0942\u0928|\u091c\u0941\u0932\u093e\u0908|\u0905\u0917\u0938\u094d\u0924|\u0938\u093f\u0924\u0902\u092c\u0930|\u0905\u0915\u094d\u091f\u0942\u092c\u0930|\u0928\u0935\u0902\u092c\u0930|\u0926\u093f\u0938\u0902\u092c\u0930';
const BEST = W("(?:best|busiest|strongest|biggest) (?:month|months|weeks|season|time of (?:the )?year)|(?:peak|busy|high) (?:month|months|season|weeks)|temporada alta|(?:mejor|mejores) (?:mes|meses)|epoca alta|alta temporada|(?:melhor|melhores) (?:mes|meses)|haute saison|pleine saison|meilleurs? mois|hochsaison|(?:beste[nrs]?|starkste[nrs]?) monate?n?|sabse achcha mahina|\u0938\u092c\u0938\u0947 \u0905\u091a\u094d\u091b[\u093e\u0947] \u092e\u0939\u0940\u0928[\u093e\u0947]");
const WORST = W("(?:worst|slowest|quietest|weakest|leanest) (?:month|months|weeks|season)|(?:low|slow|quiet|lean) season|temporada baja|(?:peor|peores) (?:mes|meses)|baixa temporada|epoca baixa|(?:pior|piores) (?:mes|meses)|basse saison|saison creuse|pires? mois|nebensaison|(?:schlechteste[nrs]?|schwachste[nrs]?) monate?n?|\u0938\u092c\u0938\u0947 \u0916\u0930\u093e\u092c \u092e\u0939\u0940\u0928[\u093e\u0947]");
const LOWEST = /(?:cash|caja|caixa|tresorerie|kasse|paisa|\u092a\u0948\u0938\u093e)[^.,;]{0,25}(?:lowest|low point|mas baja|mais baixo|au plus bas|am niedrigsten|sabse kam|\u0938\u092c\u0938\u0947 \u0915\u092e)/u;

const BEFORE = /(?:^|[^\p{L}])(?:(?:just|right|shortly|well) )?(?:before|ahead of|antes d(?:e|el|a|o)|avant|vor|bevor|se pehle)(?: (?:the|its|la|el|los|las|a|o|as|os|le|l'|les|dem|der|den))?(?: \p{L}+)?(?: d[ae]| de la)? ?$/u, AFTER = /(?:^|[^\p{L}])(?:(?:just|right|shortly) )?(?:after|following|despues d(?:e|el)|tras|depois d(?:e|a|o)|apos|apres|nach|ke baad)(?: (?:the|its|la|el|los|las|a|o|as|os|le|l'|les|dem|der|den))?(?: \p{L}+)?(?: d[ae]| de la)? ?$/u;
const EARLY = /(?:^|[^\p{L}])(?:early|beginning of|start of|principios de|comienzos de|inicio d[eao]|comeco d[eao]|debut|anfang)(?: (?:the|la|el|l'|de|du|des|in))* ?$/u, LATE = /(?:^|[^\p{L}])(?:late|end of|finales de|fines de|fim d[eao]|final d[eao]|fin|ende)(?: (?:the|la|el|l'|de|du|des|in))* ?$/u;

/** Every time that a story names, as stretches of the year; null when it names none. «Before December» are the weeks before it, not December. */
export function timesIn(story: string, y: Year): Window[] | null {
  const s = fold(story).s, out: Window[] = [];
  const put = (all: Window[], where: number, whole = false) => {
    const lead = s.slice(Math.max(0, where - 40), where);
    for (const w of all) {
      const n = span(w), part = whole ? n : Math.ceil(n / 2);
      if (BEFORE.test(lead)) out.push({ from: at(w.from - 75), to: at(w.from - 1) }); else if (AFTER.test(lead)) out.push({ from: at(w.to + 1), to: at(w.to + 75) });
      else if (EARLY.test(lead)) out.push({ from: w.from, to: at(w.from + part - 1) }); else if (LATE.test(lead)) out.push({ from: at(w.to - part + 1), to: w.to }); else out.push(w);
    }
  };
  const turned = (w: Window): Window => ({ from: at(w.from + 184), to: at(w.to + 184) }), sides = halves(y);
  for (const [words, w] of SEASONS) for (const m of s.matchAll(new RegExp(words, 'gu'))) put(sides.map((h) => (h === 'north' ? w : turned(w))), m.index);
  const fall = FALL.exec(s); if (fall) put(sides.map((h) => (h === 'north' ? SEASONS[2][1] : turned(SEASONS[2][1]))), fall.index + fall[0].lastIndexOf('fall'));
  for (const [words, w] of HOLIDAYS) for (const m of s.matchAll(new RegExp(words, 'gu'))) put([w], m.index);
  // «May» and «March» are also verbs: only with a capital letter, or after a word that puts them in time
  const named = [...s.matchAll(new RegExp(W(MONTH_WORDS), 'gu'))].filter((m) => !/^(?:may|march|mars|marco)$/.test(m[0]) || /(?:^|[^\p{L}])(?:in|by|of|early|late|mid|until|before|after|since|during|en|em|de|from|to|and|im|ab|bis) $/u.test(s.slice(0, m.index)) || new RegExp(`(?<![\\p{L}])${m[0].charAt(0).toUpperCase()}${m[0].slice(1)}(?![\\p{L}])`, 'u').test(story.slice(1)));
  if (named.length === 1) { const [n] = monthsIn(named[0][0]); if (n) put([month(n)], named[0].index); }
  else if (named.length > 1) for (const n of monthsIn(story)) put([month(n)], 0);
  const top = Math.max(...y.season), low = Math.min(...y.season), those = (keep: (x: number) => boolean) => y.season.flatMap((x, i) => (keep(x) ? [month(i + 1)] : []));
  for (const m of s.matchAll(new RegExp(BEST, 'gu'))) put(those((x) => x >= 0.93 * top), m.index);
  for (const m of s.matchAll(new RegExp(WORST, 'gu'))) put(those((x) => x <= 1.07 * low), m.index);
  if (y.low && LOWEST.test(s)) out.push(month(y.low));
  return out.length > 0 ? out : null;
}
/** Does a blow that starts on this day of the year of the engine fall in what the story says? A story that names no time falls in every one. */
export function fallsIn(story: string, start: number, y: Year): boolean {
  const all = timesIn(story, y), d = at(y.start_day + start);
  return all === null || all.some((w) => (w.from <= w.to ? d >= w.from && d <= w.to : d >= w.from || d <= w.to));
}
/** The month that the sentence of the engine can say: the only time that the story names, and in it. */
export function monthOfStory(story: string, y: Year): number | null {
  const all = timesIn(story, y), named = monthsIn(story);
  if (named.length !== 1 || !all || all.length !== 1) return null;
  const w = month(named[0]);
  return all[0].from >= w.from && all[0].to <= w.to ? named[0] : null;
}
