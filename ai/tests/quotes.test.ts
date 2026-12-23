import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barePeriod, clauseAround, decimalStyle, detectLang, findQuote, fold, monthsIn, numbersIn, periodNear, periodsIn, type Reading } from '../src/quotes.ts';
import { LEXICON } from '../src/number-words.ts';
import type { Lang } from '../src/types.ts';

type Want = number | { pc: number } | { days: number } | { months: number };
/** The one number that a person would read in the piece. */
const CASES: Record<Lang, [string, Want][]> = {
  en: [
    ['40k a month', 40000], ['about 1.2m a year', 1.2e6], ['12,400 a month', 12400], ['1,250,000', 1.25e6], ['fourteen thousand a month', 14000], ['a hundred and twenty', 120],
    ['twelve hundred', 1200], ['two hundred and fifty thousand', 250000], ['half a million', 5e5], ['one and a half million', 1.5e6], ['a quarter of a million', 250000], ['two dozen', 24],
    ['half of our sales', { pc: 50 }], ['a third of that', { pc: 100 / 3 }], ['two thirds of sales', { pc: 200 / 3 }], ['three quarters of it', { pc: 75 }], ['a fifth of everything', { pc: 20 }], ['three out of ten', { pc: 30 }], ['one in four', { pc: 25 }],
    ['16% of total sales', { pc: 16 }], ['forty percent', { pc: 40 }], ['12.5 per cent', { pc: 12.5 }], ['three weeks', { days: 21 }], ['a fortnight', { days: 14 }], ['45 days', { days: 45 }], ['six months', { months: 6 }], ['two and a half months', { months: 2.5 }],
    ['half a year', { months: 6 }], ['thirty working days', { days: 30 }], ['USD 3,400', 3400], ['$2.5m', 2.5e6], ['3 million', 3e6], ['nineteen thousand five hundred', 19500], ['2½ weeks', { days: 17.5 }],
  ],
  es: [
    ['nueve millones al año', 9e6], ['87.000 por mes', 87000], ['1,2 millones', 1.2e6], ['290 mil al mes', 290000], ['dos millones ochocientos mil', 2.8e6], ['dos millones y medio', 2.5e6], ['medio millón', 5e5], ['cuarenta y dos mil quinientos', 42500],
    ['9.200.000 por mes', 9.2e6], ['4,7 millones mensuales', 4.7e6], ['mil doscientos', 1200], ['un millón al mes', 1e6], ['dos docenas', 24], ['mil millones', 1e9], ['$ 1.234.567,89', 1234567.89],
    ['veinte por ciento de las ventas', { pc: 20 }], ['la mitad de las ventas', { pc: 50 }], ['un tercio', { pc: 100 / 3 }], ['la tercera parte', { pc: 100 / 3 }], ['tres cuartos', { pc: 75 }], ['3 de cada 10', { pc: 30 }], ['un quinto de las ventas', { pc: 20 }],
    ['a los treinta días', { days: 30 }], ['dos semanas', { days: 14 }], ['mes y medio', { months: 1.5 }], ['un mes y medio', { months: 1.5 }], ['tres meses', { months: 3 }], ['una quincena', { days: 15 }], ['35 %', { pc: 35 }],
  ],
  pt: [
    ['um milhão e oitocentos mil AOA', 1.8e6], ['quatrocentos e vinte mil', 420000], ['26 milhões por ano', 2.6e7], ['novecentos mil por mês', 900000], ['três milhões e duzentos mil', 3.2e6], ['um milhão e meio', 1.5e6], ['meia dúzia', 6], ['mil e quinhentos', 1500],
    ['12.500,75', 12500.75], ['R$ 3.400', 3400], ['4,5 mil', 4500], ['trinta e cinco por cento das vendas', { pc: 35 }], ['metade das vendas', { pc: 50 }], ['um terço', { pc: 100 / 3 }], ['a quarta parte', { pc: 25 }], ['três em cada dez', { pc: 30 }],
    ['vinte dias', { days: 20 }], ['três semanas', { days: 21 }], ['dois meses e meio', { months: 2.5 }], ['dezesseis mil', 16000], ['vinte e uma mil', 21000], ['meio milhão', 5e5],
  ],
  fr: [
    ['12 800 000 par mois', 1.28e7], ['huit cents par mois', 800], ['2 600 000 par mois', 2.6e6], ['quatre-vingt-dix-sept', 97], ['soixante-quinze mille', 75000], ['deux cent mille', 200000], ['un million et demi', 1.5e6], ['une douzaine', 12], ['mille deux cents', 1200],
    ['1,2 M€', 1.2e6], ['sept cent cinquante par mois', 750], ['quatre-vingt mille', 80000], ['35 % de nos ventes', { pc: 35 }], ['la moitié des ventes', { pc: 50 }], ['un tiers', { pc: 100 / 3 }], ['le quart', { pc: 25 }], ['3 sur 10', { pc: 30 }], ['trente pour cent', { pc: 30 }],
    ['sous quinze jours', { days: 15 }], ['deux mois et demi', { months: 2.5 }], ['trois semaines', { days: 21 }], ['12\u202f400', 12400], ['un dixième', { pc: 10 }], ['vingt et un mille', 21000],
  ],
  de: [
    ['910.000 im Jahr', 910000], ['2.800 pro Monat', 2800], ['zweihundertfünfzigtausend', 250000], ['zweiundsechzigtausend im Monat', 62000], ['anderthalb Millionen', 1.5e6], ['1,2 Mio.', 1.2e6], ['45 Tsd.', 45000], ['drei Millionen', 3e6], ['fünfundzwanzig', 25],
    ['eintausendzweihundert', 1200], ['eine halbe Million', 5e5], ["12'400", 12400], ['zwölf Tausend', 12000], ['40 Prozent unseres Umsatzes', { pc: 40 }], ['ein Zehntel', { pc: 10 }], ['die Hälfte', { pc: 50 }], ['ein Drittel', { pc: 100 / 3 }], ['drei Viertel', { pc: 75 }], ['drei von zehn', { pc: 30 }],
    ['nach fünfundzwanzig Tagen', { days: 25 }], ['zwei Monaten', { months: 2 }], ['vier Wochen', { days: 28 }], ['ein halbes Jahr', { months: 6 }], ['fuenfzig Tage', { days: 50 }],
  ],
  hi: [
    ['दस लाख महीना', 1e6], ['सवा लाख हर महीने', 125000], ['ढाई लाख', 250000], ['नब्बे हजार', 90000], ['साढ़े तीन लाख', 350000], ['पौने दो लाख', 175000], ['डेढ़ करोड़', 1.5e7], ['२,८०,०००', 280000], ['2,80,000', 280000], ['पच्चीस हज़ार', 25000],
    ['saat lakh', 700000], ['2.4 lakh har mahine', 240000], ['dhai lakh', 250000], ['paintis hazaar', 35000], ['sava do lakh', 225000], ['2 lakh 50 hazaar', 250000], ['1.25 crore', 1.25e7], ['pachas hajar', 50000],
    ['tees percent', { pc: 30 }], ['चालीस प्रतिशत', { pc: 40 }], ['आधी बिक्री', { pc: 50 }], ['दस में से तीन', { pc: 30 }], ['एक तिहाई', { pc: 100 / 3 }], ['chaalis din', { days: 40 }], ['chaar mahine', { months: 4 }], ['पैंतालीस दिन', { days: 45 }], ['do hafte', { days: 14 }], ['dedh mahine', { months: 1.5 }],
  ],
};

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
function says(r: Reading, w: Want): boolean {
  if (typeof w === 'number') return near(r.v, w) && !r.percent;
  if ('pc' in w) return r.percent && near(r.v, w.pc);
  if ('days' in w) return r.span?.unit === 'days' && near(r.span.v, w.days);
  return r.span?.unit === 'months' && near(r.span.v, w.months);
}
let n = 0;
for (const [lang, list] of Object.entries(CASES) as [Lang, [string, Want][]][]) {
  for (const [text, want] of list) {
    n++;
    test(`reads «${text}» (${lang})`, () => {
      const got = numbersIn(text, lang === 'en' ? ['en'] : [lang, 'en']).filter((r) => !r.weak);
      const one = got.length === 0 ? numbersIn(text, [lang]) : got;
      assert.equal(one.length, 1, `one number expected, read ${JSON.stringify(got)}`);
      assert.ok(says(one[0], want), `expected ${JSON.stringify(want)}, read ${JSON.stringify(one[0])}`);
    });
  }
}
test('there are at least 120 readings in six languages', () => { assert.ok(n >= 120, `only ${n}`); assert.equal(Object.keys(CASES).length, 6); });

test('Hindi has a word for each number from 0 to 99, in both scripts', () => {
  const values = (re: RegExp) => new Set(Object.entries(LEXICON.hi).filter(([w, e]) => e.t === 'unit' && re.test(w)).map(([, e]) => (e as { v: number }).v));
  for (let i = 0; i < 100; i++) { assert.ok(values(/^[\u0900-\u097f]+$/).has(i), `Devanagari ${i}`); assert.ok(values(/^[a-z]+$/).has(i), `Roman ${i}`); }
});

test('what is not an amount is not read as one', () => {
  for (const t of ['on 12.10.2026', 'from 9:30', 'open 24/7', 'cell B2', 'in room A14']) assert.deepEqual(numbersIn(t, ['en']), [], t);
  assert.equal(numbersIn('eighty-six people', ['en'])[0].people, true, 'people are not money');
  assert.equal(numbersIn('achtzehn Angestellte', ['de'])[0].people, true);
  assert.equal(numbersIn('unke saath kaam', ['hi']).filter((r) => r.v === 60).length, 1);
  assert.equal(numbersIn('client ke saath kaam', ['hi']).length, 0, '«ke saath» is «with», not sixty');
});

test('«1.250» is a thousand or one and a quarter depending on how the writer separates decimals', () => {
  assert.equal(decimalStyle('Vendemos 9.200.000 y pagamos 4,7'), 'comma');
  assert.equal(decimalStyle('Sales 9,200,000 and rent 4.70'), 'dot');
  assert.equal(numbersIn('1.250 al mes', ['es'])[0].v, 1250);
  assert.equal(numbersIn('1.250 million', ['en'])[0].v, 1.25e6);
  assert.equal(numbersIn('1.250 millones', ['es'])[0].v, 1.25e9, 'in Spanish the dot separates thousands');
  assert.equal(numbersIn('1,250 a month', ['en'])[0].alt, 1.25, 'the other reading is kept at hand');
});

test('a range has two numbers: nobody chooses for the owner', () => {
  assert.deepEqual(numbersIn('30 to 45 days', ['en']).map((r) => r.v), [30, 45]);
  assert.deepEqual(numbersIn('entre 300 y 400', ['es']).map((r) => r.v), [300, 400]);
});

test('findQuote ignores case, accents, spaces and kinds of quotes', () => {
  const src = 'La renta  mensual es de «cuatrocientos\nmil» pesos.';
  assert.deepEqual(findQuote(src, 'RENTA mensual es').map((m) => src.slice(m.start, m.end)), ['renta  mensual es']);
  assert.equal(findQuote(src, '"cuatrocientos mil"').length, 1);
  assert.equal(findQuote(src, 'quinientos mil').length, 0);
  assert.equal(findQuote('L’année dernière', "l'annee").length, 1);
});
test('findQuote never cuts a number in two', () => {
  const src = 'We owe 400,000 and pay 40k a month.';
  assert.deepEqual(findQuote(src, '400').map((m) => src.slice(m.start, m.end)), ['400,000'], 'half a number would be another number');
  assert.deepEqual(findQuote(src, '40').map((m) => src.slice(m.start, m.end)), ['400,000', '40k']);
});
test('fold keeps the way back to the original', () => {
  const src = 'Año: ½ — ２０';
  const f = fold(src);
  assert.equal(f.s, 'ano: 1/2 - 20');
  assert.equal(src.slice(f.at[f.s.indexOf('20')]), '２０');
});

test('periods are found and are not confused with spans of time', () => {
  const p = (t: string) => periodsIn(t).map((x) => x.period);
  assert.deepEqual(p('We pay 960 a month'), ['month']);
  assert.deepEqual(p('They pay in 30 days'), []);
  assert.deepEqual(p('128.000 je Quartal'), ['quarter']);
  assert.deepEqual(p('9 millones al año'), ['year']);
  assert.deepEqual(p('800 par jour, 4 000 par semaine'), ['day', 'week']);
  assert.deepEqual(p('दस लाख महीना'), ['month']);
  assert.deepEqual(p('a quarter of sales'), []);
});
test('the period nearest to the amount is the one that counts', () => {
  const t = 'We sell 480,000 a year and pay 3,000 a month in rent.';
  const [a, b] = numbersIn(t, ['en']).filter((r) => !r.weak);
  const m = periodsIn(t);
  assert.equal(periodNear(t, a, m), 'year');
  assert.equal(periodNear(t, b, m), 'month');
});
test('a cell that holds only a period', () => {
  assert.equal(barePeriod('month'), 'month'); assert.equal(barePeriod('माह'), 'month'); assert.equal(barePeriod('Woche'), 'week'); assert.equal(barePeriod('par an'), 'year'); assert.equal(barePeriod('count'), null);
});
test('months, with the ones in between', () => {
  assert.deepEqual(monthsIn('Los mejores meses son junio y julio'), [6, 7]);
  assert.deepEqual(monthsIn('from November to February'), [1, 2, 11, 12]);
  assert.deepEqual(monthsIn('août et septembre, le moins bon c’est janvier'), [1, 8, 9]);
  assert.deepEqual(monthsIn('जुलाई में'), [7]);
});
test('languages', () => {
  assert.equal(detectLang('We are five people and the rent is 900 a month'), 'en');
  assert.equal(detectLang('Vendemos al mes nueve millones y el arriendo es de uno'), 'es');
  assert.equal(detectLang('Hum aath log hain aur sales saat lakh hai'), 'hi');
});
test('the clause around a number stays inside its sentence', () => {
  const t = 'We are six. We sell fourteen thousand a month, and rent is 960 a month. Bye.';
  const i = t.indexOf('960');
  const c = clauseAround(t, i, i + 3);
  assert.equal(t.slice(c.start, c.end), 'and rent is 960 a month');
});
