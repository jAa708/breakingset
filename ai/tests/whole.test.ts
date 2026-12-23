// Whether a figure is written whole, and in which currency it stands. The pieces of findings 13 to 16 and 46, one by one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currencyAt, currencyNamed, meets, sayCurrency } from '../src/currency.ts';
import { decimalStyle, numbersIn } from '../src/quotes.ts';
import type { Lang } from '../src/types.ts';
import { allInThousands, flawOf, saysThousands, type Look } from '../src/whole.ts';

const flaws = (t: string, o: Partial<Look> = {}) => { const lang = o.lang ?? 'en'; return numbersIn(t, lang === 'en' ? ['en'] : [lang, 'en'], decimalStyle(t, lang)).filter((r) => !r.weak).map((r) => flawOf(t, r.start, r.end, { kind: r.percent ? 'share' : r.span ? 'span' : 'money', lang, ...o }) ?? 'ok').join(' '); };
const CASES: [string, string, Partial<Look>?][] = [
  // signs, on every side of the currency and with every dash
  ['Cash -500', 'negative'], ['Cash \u2212500', 'negative'], ['Cash \u2013500', 'negative'], ['Cash \u2212 $500', 'negative'], ['Cash $ -500', 'negative'], ['Cash -EUR 500', 'negative'], ['Cash 500-', 'negative'], ['Cash 500 \u20ac-', 'negative'], ['500 -', 'negative', { alone: true }], ['(1,200)', 'negative', { alone: true }], ['[1,200]', 'ok', { alone: true }],
  ['30-45', 'ok ok'], ['30 - 45', 'ok ok'], ['1,000 \u2212 500', 'ok not-whole'], ['covid-19', 'ok'], ['cash-500', 'not-whole', { below: true }], ['rent-500', 'ok'], ['rent \u2014 500', 'ok'], ['Cash - 500', 'not-whole', { below: true }], ['Rent - 500', 'ok'], ['Cash - 500, rent - 900', 'ok ok', { below: true }], ['1. rent 500\n- cash 900', 'ok ok ok', { below: true }],
  ['not minus 500', 'ok'], ['m\u00e1s o menos 500', 'ok', { lang: 'es' }], ['menos 500', 'negative', { lang: 'es' }], ['au moins 500', 'ok', { lang: 'fr' }], ['moins 500', 'negative', { lang: 'fr' }], ['pelo menos 500', 'ok', { lang: 'pt' }], ['\u092e\u093e\u0907\u0928\u0938 500', 'negative', { lang: 'hi' }], ['500 im Soll', 'negative', { lang: 'de', below: true }], ['500 negativos', 'negative', { lang: 'es', below: true }],
  ['Hotel Sol (12,000)', 'ok', { named: true }], ['Sales (12,000)', 'negative'], ['about a third (35 %)', 'ok ok'], ['they pay late (45 days)', 'ok'],
  // exponents, powers, multiplications, notes and figures that go on
  ['2e3', 'not-whole'], ['2E-3', 'not-whole ok'], ['2 e3', 'not-whole'], ['500 e 600', 'ok ok', { lang: 'pt' }], ['10^6', 'not-whole ok'], ['12 x 900', 'not-whole not-whole'], ['6 x 3,000', 'ok ok', { product: true }], ['9\u00b2', 'not-whole'], ['1_000', 'not-whole'], ['12 5000', 'not-whole ok'], ['12 500', 'ok'],
  // letters and scales beside the figure
  ['the 5th', 'not-whole'], ['50kg', 'not-whole'], ['500usd', 'ok'], ['900pcm', 'ok'], ['900 a month', 'ok'], ['5\u20acm', 'not-whole'], ['\u20ac5m', 'ok'], ['50 TEUR', 'not-whole', { lang: 'de' }], ['50 Tsd.', 'ok', { lang: 'de' }], ['50 Tsd.', 'not-whole'], ['5 mil', 'ok', { lang: 'pt' }], ['5 mil', 'not-whole'], ['500 cents', 'ok'], ['5 cents', 'ok', { lang: 'fr' }], ['5 lk', 'not-whole', { lang: 'hi' }], ['2 kharab', 'not-whole', { lang: 'hi' }], ['5 billones', 'not-whole', { lang: 'es' }], ['3 Bio.', 'ok', { lang: 'de' }],
  ['1.250k', 'not-whole'], ['1,250k', 'ok'], ['1.250k', 'ok', { lang: 'de' }], ['1.250 Mio.', 'ok', { lang: 'de' }],
  // years and shares that are not of a hundred
  ['in 2026', 'not-whole'], ['March 2026', 'not-whole'], ['desde 2019', 'not-whole', { lang: 'es' }], ['in 2000 a month', 'ok'], ['rent 2026', 'ok'], ['5 \u2030', 'not-whole', { kind: 'share' }], ['30 bps', 'not-whole', { kind: 'share' }], ['3 puntos b\u00e1sicos', 'not-whole', { kind: 'share', lang: 'es' }], ['a 6-figure sum', 'not-whole'], ['cinco cifras', 'not-whole', { lang: 'es' }],
];
for (const [text, want, o] of CASES) test(`«${text.replace(/\n/g, ' / ')}» ${o?.lang ?? 'en'}${o?.below ? ', cash' : ''}: ${want}`, () => assert.equal(flaws(text, o), want));

test('headings and titles that change every figure below them', () => {
  for (const h of ['Sales (\u00a3000)', "$'000", '(000s)', 'in Tsd. EUR', 'T\u20ac', 'k\u20ac', '\u20acm', 'en miles de pesos', 'em milhares', "en milliers d'euros", 'in lakhs', 'lakh mein', 'x1.000', 'USD k']) assert.equal(saysThousands(h), h !== 'USD k', h);
  for (const h of ['Monthly', 'Amount (USD)', 'Room 1000', 'Jan 2000', 'Kommentar', '2,000']) assert.equal(saysThousands(h), false, h);
  for (const t of ['All figures in thousands of euros.', 'Cifras en miles de pesos', 'Alle Betr\u00e4ge in Tsd. EUR', 'Montants en milliers d\u2019euros', 'Valores em milhares de reais', 'Figures in thousands.']) assert.equal(allInThousands(t), true, t); for (const t of ['We sell in thousands of towns', 'Vendemos en miles de pueblos']) assert.equal(allInThousands(t), false, t);
});
test('the currency beside a figure: codes, signs and words, and what each sign can stand for', () => {
  const at = (t: string) => { const r = numbersIn(t, ['en', 'es', 'de'])[0]; return currencyAt(t, r.start, r.end); };
  for (const [t, code] of [['USD 500', 'USD'], ['500 EUR', 'EUR'], ['500eur', 'EUR'], ['\u20ac500', 'EUR'], ['500 \u20ac', 'EUR'], ['R$500', 'BRL'], ['US$ 500', 'USD'], ['MXN$500', 'MXN'], ['$500 CAD', 'CAD'], ['\u20b9500', 'INR'], ['Rs. 500', 'INR'], ['500 reais', 'BRL'], ['500 Franken', 'CHF'], ['500 z\u0142', 'PLN'], ['50 k\u20ac', 'EUR'], ['-$500', 'USD']]) assert.ok(at(t)?.includes(code), `${t}: ${at(t)}`);
  for (const t of ['500', 'ALL 500', 'try 500', 'cup 500', '500 pounds of flour', 'the top 500', 'Room 500']) assert.equal(at(t), null, t);
  assert.equal(meets(at('$500')!, at('500 pesos')!), true); assert.equal(meets(at('$500')!, at('500 \u20ac')!), false); assert.deepEqual(currencyNamed('Amount (USD)'), ['USD']); assert.equal(currencyNamed('USD or EUR'), null); assert.equal(sayCurrency(at('500 pesos')!), 'pesos');
});
