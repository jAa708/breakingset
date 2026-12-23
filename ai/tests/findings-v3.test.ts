// The second blind review of the code: one test for each finding of the AI library, with its brothers in the other languages and in the other
// places where a figure is read. Each one failed before its correction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adversary, advise, buildCompany, emptyDraft, read, readAnswer, tableSource, toEvents, toExtraBlows, wordsSource, type BuildOptions, type Draft, type Fact, type Lang, type ReadResult, type Source } from '../src/index.ts';
import { checkProposal, viewOf, type Proposal } from '../src/adversary.ts';
import { numberRule } from '../src/number-rule.ts';
import { engineOf, LIBRARY, scripted, SECTORS_FILE } from './helpers.ts';

const num = (v: number, unit: any, quote: string, cell?: string) => ({ v, unit, quote, ...(cell ? { cell } : {}) });
const model = (raw: unknown) => ({ id: 'stub', where: 'this-computer' as const, says: '', ask: async () => (typeof raw === 'string' ? raw : JSON.stringify(raw)) });
const readAs = (from: string | Source[], raw: unknown): Promise<ReadResult> => read(typeof from === 'string' ? [wordsSource(from)] : from, model(raw));
const TODAY = new Date(2026, 11, 23);
const build = (r: ReadResult, more: Partial<BuildOptions> = {}) => buildCompany(r.draft, { sectors: SECTORS_FILE, today: TODAY, read: { evidence: r.evidence, conflicts: r.conflicts, mentioned: r.mentioned, doubts: r.doubts }, ...more });
const make = (d: Partial<Draft>, more: Partial<BuildOptions> = {}) => buildCompany({ ...emptyDraft(), currency: 'USD', ...d }, { sectors: SECTORS_FILE, today: TODAY, ...more });
const says = (t: string, unit: any = 'money', lang?: Lang, currency?: string) => { const r = readAnswer(t, unit, 1000, lang, currency); return r.ok ? Math.round(r.answer.v * 1e4) / 1e4 : r.reason; };
const inputs = (b: { company: { suppliers: { cost_rate: number }[] } }) => b.company.suppliers.reduce((t, s) => t + s.cost_rate, 0);

// ---- 13 and 14: the answers ----------------------------------------------------------------------------------------------

test('13: an answer under zero is never turned into one above it', () => {
  for (const t of ['-500', '\u2212500', '(500)', '- 500', '500-', '$ -500', '-$500', '$-500', 'USD -500', '($500)', '(500 \u20ac)', '\uff08\uff15\uff10\uff10\uff09', '\uff0d500', 'minus 500', 'menos 500', 'moins 500', 'negativo 500', 'overdrawn by 500', 'estamos en rojo 500', 'im Minus mit 500', '\u00e0 d\u00e9couvert de 500', 'no vermelho 500', '500 DR']) assert.equal(says(t), 'negative', t);
  assert.equal(says('-5 %', 'share'), 'negative'); assert.equal(says('-30 days', 'days'), 'negative'); assert.equal(says('(3,000) a month', 'money_month'), 'negative');
  for (const [t, v] of [['m\u00e1s o menos 500', 500], ['por lo menos 500', 500], ['au moins 500', 500], ['mais ou menos 500', 500], ['500,-', 500], ['+500', 500], ['up to 500', 500], ['about 1,200', 1200]] as const) assert.equal(says(t), v, t);
});
test('14: an answer is read whole, with its scale and its exponent, or asked again', () => {
  const WHOLE: [string, number, string?, Lang?][] = [
    ['1,5 millones', 1.5e6], ['1e6', 1e6], ['1E+06', 1e6], ['1.5e6', 1.5e6], ['1,5 x 10^6', 1.5e6], ['1.5\u00d710\u2076', 1.5e6], ['10\u2076', 1e6], ['\uff11\uff45\uff16', 1e6], ['\uff11\uff12\uff13\uff14\uff0e\uff15\uff16', 1234.56], ['\u0967\u0968 \u0932\u093e\u0916', 1.2e6], ['12 lakh', 1.2e6], ['2,5 crore', 2.5e7],
    ['5 mil', 5000], ['5 mil', 5000, 'money', 'es'], ['3 Mio. \u20ac', 3e6], ['1,2 Mrd', 1.2e9, 'money', 'de'], ['zweihundertf\u00fcnfzigtausend', 250000], ['deux millions', 2e6], ['dois milh\u00f5es', 2e6], ['dos millones y medio', 2.5e6], ['50 k\u20ac', 50000], ['1,250k', 1250000, 'money', 'en'], ['1.250 mil', 1250000, 'money', 'es'],
    ['12\u2019500', 12500], ['1.234.567,89', 1234567.89], ['2 mil millones', 2e9, 'money', 'es'], ['un mes y medio', 46, 'days'], ['30d', 30, 'days'], ['40 %', 0.4, 'share'], ['500 a week', 2174.1071, 'money_month'],
  ];
  for (const [t, v, unit, lang] of WHOLE) assert.equal(says(t, unit ?? 'money', lang), v, t);
  for (const [t, unit, lang] of [['5 mil', 'money', 'en'], ['50 T\u20ac'], ['50 TEUR'], ['1.250k'], ['1.250k', 'money', 'en'], ['1,250 mil', 'money', 'es'], ['5 m'], ['5 mill'], ['500 mdp'], ['3 arab'], ['5L'], ['1_000'], ['5th'], ['50kg'], ['0.4', 'share'], ['5 \u2030', 'share'], ['50,000\u00b9'], ['a 5-figure sum']] as [string, string?, Lang?][]) assert.equal(says(t, unit ?? 'money', lang), 'unclear', t);
  for (const [t, unit] of [['30-45 days', 'days'], ['30 to 45 days', 'days'], ['2-3 semanas', 'days'], ['entre 20 y 30 %', 'share'], ['zwischen 20 und 30 %', 'share'], ['12 5000', 'money'], ['500 / 600', 'money']]) assert.equal(says(t, unit), 'two-numbers', t);
  for (const t of ['no idea', 'no s\u00e9', 'keine Ahnung', 'n\u00e3o sei']) assert.equal(says(t), 'no-number', `${t}: it is not «none»`); for (const t of ['none', 'nada', 'no tenemos', 'keine', 'rien']) assert.equal(says(t), 0, t);
  assert.equal(says('3m', 'days'), 'out-of-range'); assert.equal(says('9'.repeat(18)), 'out-of-range');
  const bad = readAnswer('1_000', 'money'); assert.ok(!bad.ok && /plain digits/.test(bad.say), 'the page gets the words to ask again');
});

// ---- 15 and 46: what the reader read ----------------------------------------------------------------------------------------

const left = async (text: string, field: string, v: number, unit: string, quote = text) => { const r = await readAs(text, { [field]: num(v, unit, quote) }); return { v: (r.draft as any)[field]?.v, why: r.doubts!.filter((d) => d.path === field).map((d) => d.why) }; };
test('15: a sign on the other side of the currency, a spaced minus and the parentheses of accountants become a question', async () => {
  for (const t of ['Cash $-500', 'Cash (USD 500)', 'Cash (500 USD)', 'Cash \u2212 500', 'Cash -$ 500', 'Cash 500-', 'Cash minus 500', 'Cash: we are overdrawn by 500', 'En caja: -500 euros', 'La cuenta est\u00e1 en rojo, 500', 'Trésorerie : à découvert de 500', 'Das Konto ist 500 im Minus', 'A conta está no vermelho 500', 'Cash \uff08\uff15\uff10\uff10\uff09', 'Cash - 500']) {
    const r = await left(t, 'cash', 500, 'money'); assert.equal(r.v, undefined, t); assert.equal(r.why.length, 1, t); assert.ok(['negative', 'not-whole'].includes(r.why[0]), t);
  }
  assert.deepEqual(await left('Cash $-500', 'cash', -500, 'money'), { v: undefined, why: ['negative'] }, 'refused by the reader for its sign: it is asked for, not lost');
  for (const [t, f, v, u] of [['Rent - 900 a month, wages - 8,000 a month', 'rent', 900, 'month'], ['Cash - 500, rent - 900, wages - 8,000', 'cash', 500, 'money'], ['En caja hay m\u00e1s o menos 500', 'cash', 500, 'money'], ['- 500 in the bank\n- rent is 900', 'cash', 500, 'money']] as const) assert.deepEqual(await left(t, f, v, u), { v, why: [] }, t);
  const r = await readAs('Hotel Sol (35 %) and Bar Luna (12,000 a month) buy most. Bistro Mar (4,000) too.', { customers: [{ name: 'Hotel Sol', amount: num(35, 'percent', 'Hotel Sol (35 %)') }, { name: 'Bistro Mar', amount: num(4000, 'month', 'Bistro Mar (4,000)') }] });
  assert.deepEqual(r.draft.customers.map((c) => c.amount.v), [35, 4000], 'beside a name the parentheses only explain'); assert.deepEqual(r.doubts, []);
});
test('46: a piece of a figure is not the figure: exponents, powers, scales that nobody read, years and headings in thousands', async () => {
  const PIECES: [string, string, number, string][] = [['Cash 1e6', 'cash', 1, 'money'], ['Cash 1.5E+06', 'cash', 1.5, 'money'], ['Cash 10\u2076', 'cash', 106, 'money'], ['Cash 1.5 x 10^6', 'cash', 1.5, 'money'], ['Cash 50,000\u00b9', 'cash', 50.0001, 'money'], ['Cash 5 mill', 'cash', 5, 'money'], ['Cash 50 T\u20ac', 'cash', 50, 'money'], ['Rent 12 x 900 a year', 'rent', 12, 'year'], ['In 2026 the cash was good', 'cash', 2026, 'money'], ['Sales 1.250k a month', 'sales', 1250000, 'month'], ['Cash 1_000', 'cash', 1, 'money'], ['All the figures in thousands of euros. Cash 120', 'cash', 120, 'money'], ['En caja hay 500 mdp', 'cash', 500, 'money'], ['Die Kasse hat 5\u20acm', 'cash', 5, 'money']];
  for (const [t, f, v, u] of PIECES) { const r = await left(t, f, v, u); assert.equal(r.v, undefined, t); assert.ok(r.why.length === 1 && ['not-whole', 'in-thousands'].includes(r.why[0]), `${t}: ${r.why}`); }
  for (const [t, f, v, u] of [['Cash 12 lakh', 'cash', 1200000, 'money'], ['Rent of 2000 a month', 'rent', 2000, 'month'], ['Cash 5 k\u20ac', 'cash', 5000, 'money'], ['Rent is 900pcm', 'rent', 900, 'month'], ['Ventas de 1.250 mil al mes', 'sales', 1250000, 'month'], ['Cash 500,- euros', 'cash', 500, 'money'], ['Six drivers x 3,000 each a month in wages', 'payroll', 18000, 'month']] as const) assert.equal((await left(t, f, v, u)).v, v, t);
  const table = tableSource('t.csv', 'Item,Monthly (\u00a3000)\nSales,120\nCash,40'), r = await readAs([table], { sales: num(120, 'month', '120', 'B2'), cash: num(40, 'money', '40', 'B3') });
  assert.equal(r.draft.sales, undefined); assert.deepEqual(r.doubts!.map((d) => d.why), ['in-thousands', 'in-thousands']);
  const titled = await readAs([tableSource('t.csv', 'Betr\u00e4ge in Tsd. EUR,\nUmsatz,120\nKasse,40')], { sales: num(120, 'month', '120', 'B2') }); assert.deepEqual(titled.doubts!.map((d) => d.why), ['in-thousands'], 'a title above the table says it for every row');
});
test('15 and 46: what was left out goes in front of the person with a box, and the answer settles it', async () => {
  const r = await readAs('We sell 50,000 a month. Cash 1e6', { sales: num(50000, 'month', 'We sell 50,000 a month'), cash: num(1, 'money', 'Cash 1e6') }), b = build(r, { currency: 'USD' }), c = b.checks.find((x) => x.id === 'doubt')!;
  assert.equal(c.blocking, true); assert.deepEqual(c.ask, { key: 'cash', unit: 'money' }); assert.deepEqual(c.quotes, ['Cash 1e6']); assert.match(c.text, /plain digits/); assert.equal(b.origins.cash.from, 'typical');
  const done = build(r, { currency: 'USD', answers: { cash: { v: 1e6, quote: '1000000' } } }); assert.equal(done.company.cash, 1e6); assert.ok(!done.checks.some((x) => x.id === 'doubt'));
});

test('14 and 46: one end of a range stays, and it is said', async () => {
  for (const [t, v] of [['They pay in 30 to 45 days.', 45], ['They pay in 30-45 days.', 45], ['Pagan entre 30 y 45 días.', 45], ['Sie zahlen in 30 bis 45 Tagen.', 45], ['Ils paient sous 30 à 45 jours.', 45], ['Pagam em 30 a 45 dias.', 45]] as const) { const r = await readAs(t, { small_customers: { pays_in: num(v, 'days', t) } }); assert.equal(r.draft.small_customers?.pays_in?.v, v, t); assert.deepEqual(r.doubts!.map((d) => [d.why, d.out]), [['range', false]], t); assert.match(build(r).checks.find((c) => c.id === 'doubt')!.text, /two figures/); }
  for (const t of ['They pay in 45 days, and we pay in 30.', 'We are 30 and they pay in 45 days.', 'Son 3 clientes y pagan a 45 días.']) assert.deepEqual((await readAs(t, { small_customers: { pays_in: num(45, 'days', t) } })).doubts, [], t);
});
test('15: between two figures, one under zero is not offered as if it were above it', async () => {
  const t = 'Cash is -500. No wait, cash is 800.', two = { conflicts: [{ field: 'cash', quotes: ['Cash is -500', 'cash is 800'] }] }, r = await readAs(t, two), b = build(r, { currency: 'USD' });
  assert.deepEqual(r.conflicts, []); assert.deepEqual(r.doubts!.map((d) => [d.field, d.why]), [['cash', 'negative']]); assert.ok(!b.checks.some((c) => c.id === 'two-figures')); assert.ok(b.checks.some((c) => c.blocking && c.ask?.key === 'cash'));
  const plain = await readAs('Cash is 500. No wait, cash is 800.', { conflicts: [{ field: 'cash', quotes: ['Cash is 500', 'cash is 800'] }] }); assert.equal(plain.conflicts.length, 1); assert.deepEqual(plain.doubts, []);
});

// ---- 16: two currencies --------------------------------------------------------------------------------------------------------

test('16: figures in two currencies are never added up: it asks which one, and then for the others in it', async () => {
  const q = 'Sales USD 50000 per month', raw = { cash: num(5000, 'money', '5000'), sales: num(50000, 'month', q), currency: 'USD' }, r = await readAs(`${q}. Cash 5000 EUR.`, raw);
  assert.equal(r.draft.currency, undefined); assert.deepEqual(r.doubts!.map((d) => [d.why, d.about]), [['two-currencies', 'EUR and USD']]);
  const b = build(r); assert.equal(b.company.currency, ''); const c = b.checks.find((x) => x.id === 'no-currency')!; assert.equal(c.blocking, true); assert.match(c.text, /EUR and in USD/); assert.equal(b.origins.cash.from, 'typical', 'not one figure of the other currency is used');
  const usd = build(r, { currency: 'USD' }), ask = usd.checks.find((x) => x.id === 'doubt')!; assert.equal(usd.company.cash !== 5000, true); assert.equal(ask.blocking, true); assert.deepEqual(ask.ask, { key: 'cash', unit: 'money' }); assert.match(ask.text, /in EUR, and the company is in USD/);
  const eur = build(r, { currency: 'EUR' }); assert.equal(eur.company.cash, 5000); assert.deepEqual(eur.checks.find((x) => x.id === 'doubt')!.ask, { key: 'sales', unit: 'money_month' });
  const done = build(r, { currency: 'USD', answers: { cash: { v: 5400, quote: '5400' } } }); assert.equal(done.company.cash, 5400); assert.ok(!done.checks.some((x) => x.blocking));
});
test('16: signs, words and columns say the currency too, in every language', async () => {
  const MIX: [string, number, number][] = [['We sell $50,000 a month. The bank has \u20ac5,000.', 50000, 5000], ['Vendemos 50.000 pesos al mes. En caja hay 5.000 euros.', 50000, 5000], ['Vendemos 50.000 reais por m\u00eas. Em caixa h\u00e1 5.000 d\u00f3lares.', 50000, 5000], ['Nous vendons 50 000 francs par mois. En caisse 5 000 euros.', 50000, 5000], ['Wir verkaufen 50.000 Euro im Monat. In der Kasse sind 5.000 Franken.', 50000, 5000], ['Hum har mahine \u20b950,000 bechte hain. Bank mein $5,000 hain.', 50000, 5000]];
  for (const [t, sales, cash] of MIX) { const r = await readAs(t, { sales: num(sales, 'month', t.split('. ')[0]), cash: num(cash, 'money', t.split('. ')[1]) }); assert.ok(r.draft.sales && r.draft.cash, t); assert.deepEqual(r.doubts!.map((d) => d.why), ['two-currencies'], t); }
  for (const t of ['We sell $50,000 a month. The bank has 5,000 USD.', 'Vendemos $50.000 al mes. En caja hay 5.000 pesos.']) { const r = await readAs(t, { sales: num(50000, 'month', t.split('. ')[0]), cash: num(5000, 'money', t.split('. ')[1]) }); assert.deepEqual(r.doubts, [], `${t}: a sign of several countries does not contradict its code`); }
  const table = tableSource('t.csv', 'Item,Monthly,Currency\nSales,50000,USD\nCash,5000,EUR'), r = await readAs([table], { sales: num(50000, 'month', '50000', 'B2'), cash: num(5000, 'money', '5000', 'B3') }); assert.deepEqual(r.doubts!.map((d) => d.why), ['two-currencies']);
});
test('16: an answer in another currency is not taken either, in the box or in what is built', () => {
  assert.equal(says('5000 EUR', 'money', 'en', 'USD'), 'other-currency'); assert.equal(says('\u20ac5000', 'money', 'en', 'USD'), 'other-currency'); assert.equal(says('5000 USD', 'money', 'en', 'USD'), 5000); assert.equal(says('$5000', 'money', 'es', 'COP'), 5000); assert.equal(says('5000', 'money', 'en', 'USD'), 5000);
  const b = make({ sales: num(50000, 'month', '50,000 a month') }, { answers: { cash: { v: 5000, quote: '5000 EUR' } } }); assert.notEqual(b.company.cash, 5000); assert.ok(b.checks.some((c) => c.blocking && c.fields[0] === 'cash' && c.ask?.key === 'cash'));
});

// ---- 17 and 19: the company ------------------------------------------------------------------------------------------------------

test('17: sales of zero are not guessed: there is nothing to test until somebody says how much', async () => {
  const q = 'Sales USD 0 per month', r = await readAs(`${q}. Cash 5000.`, { cash: num(5000, 'money', '5000'), sales: num(0, 'month', q), currency: 'USD' }), b = build(r), c = b.checks.find((x) => x.id === 'no-sales')!;
  assert.equal(b.company.revenue_per_day, 0); assert.deepEqual(b.origins.revenue_per_day, { from: 'said', quote: q }); assert.equal(c.blocking, true); assert.deepEqual(c.ask, { key: 'sales', unit: 'money_month' });
  const zero = make({ cash: num(5000, 'money', '5000') }, { answers: { sales: { v: 0, quote: 'none' } } }); assert.equal(zero.company.revenue_per_day, 0, 'the same when it is an answer'); assert.ok(zero.checks.some((x) => x.id === 'no-sales'));
  const done = build(r, { answers: { sales: { v: 30437.5, quote: '30437.5' } } }); assert.ok(Math.abs(done.company.revenue_per_day - 1000) < 1e-6); assert.ok(!done.checks.some((x) => x.id === 'no-sales'));
  assert.ok(make({ cash: num(5000, 'money', '5000') }).company.revenue_per_day > 0, 'when nobody speaks of sales they are worked out, and it says so');
});
test('19: a total of purchases is all that is bought: nothing typical is added to it', () => {
  const sales = num(100000, 'month', '100000');
  for (const [name, amount, rate] of [['Purchases', num(1000, 'month', '1000'), 0.01], ['Suppliers', num(12000, 'year', '12000'), 0.01], ['Purchases', num(0, 'month', '0'), 0], ['Cost of goods sold', num(30, 'percent', 'Cost of goods sold: 30 %'), 0.3], ['Compras', num(1000, 'month', '1000'), 0.01], ['Costo de ventas', num(1000, 'month', '1000'), 0.01], ['Fornecedores', num(1000, 'month', '1000'), 0.01], ['Achats', num(1000, 'month', '1000'), 0.01], ['Wareneinsatz', num(1000, 'month', '1000'), 0.01], ['our suppliers', num(1000, 'month', '1000'), 0.01], ['materials', num(1000, 'month', '1000'), 0.01], ['\u0916\u0930\u0940\u0926', num(1000, 'month', '1000'), 0.01]] as const) {
    const b = make({ sector: 'retail', sales, suppliers: [{ name, amount }] }); assert.ok(Math.abs(inputs(b) - rate) < 1e-9, `${name}: ${inputs(b)}`); assert.equal(b.origins['suppliers.0.cost_rate'].from, 'said');
  }
  assert.ok(Math.abs(inputs(make({ sector: 'retail', sales, purchases: num(1000, 'month', '1000') })) - 0.01) < 1e-9, 'or in its own field');
  const inside = make({ sector: 'retail', sales, suppliers: [{ name: 'Purchases', amount: num(20000, 'month', '20000') }, { name: 'North Mill', amount: num(5000, 'month', '5000') }] }); assert.ok(Math.abs(inputs(inside) - 0.2) < 1e-9); assert.deepEqual(inside.company.suppliers.map((s) => [s.name, Math.round(s.cost_rate * 1e4) / 1e4]), [['North Mill', 0.05], ['Other suppliers', 0.15]], 'the named ones are inside the total');
  const rest = make({ sector: 'retail', sales, suppliers: [{ name: 'North Mill', amount: num(5000, 'month', '5000') }, { name: 'the others', amount: num(1000, 'month', '1000') }] }); assert.ok(Math.abs(inputs(rest) - 0.06) < 1e-9, 'with «the others» everything has been said');
  assert.ok(inputs(make({ sector: 'retail', sales, suppliers: [{ name: 'North Mill', amount: num(5000, 'month', '5000') }] })) > 0.3, 'one supplier of several: the rest is still estimated');
});

// ---- 18, 33 and 34: the texts -------------------------------------------------------------------------------------------------------

const S1: Fact[] = [{ id: 'S1', text: '', value: '62 of 100' }];
test('18: a quantity in words is a figure, in the six languages', async () => {
  const BAD: Record<Lang, string[]> = {
    en: ['The company needs two more months of cash.', 'Can we pay in two business days instead?', 'Another month of cash would help.', 'It holds for a whole month.', 'Keep a couple of weeks of wages apart.', 'A few days are enough.', 'Several weeks of cash are missing.', 'The third month is the worst.', 'It takes a fortnight.', 'It loses two customers.', 'A month-long gap opens.'],
    es: ['Necesita dos meses más de caja.', '¿Podemos pagar en dos días hábiles?', 'Otro mes de caja ayudaría.', 'Aguanta un mes.', 'Un par de semanas bastan.', 'El tercer mes es el peor.', 'En una quincena se acaba.'],
    pt: ['Precisa de mais dois meses de caixa.', 'Podemos pagar em dois dias úteis?', 'Outro mês ajudaria.', 'Aguenta um mês.', 'Várias semanas sem receber.', 'Numa quinzena acaba.'], fr: ['Il faut deux mois de plus.', 'Peut-on payer sous deux jours ouvrés ?', 'Encore un mois aiderait.', 'Il manque quelques semaines.', 'Un mois entier sans ventes.'],
    de: ['Er braucht noch zwei Monate Geld.', 'Können wir in zwei Werktagen zahlen?', 'Ein weiterer Monat würde helfen.', 'Es fehlen ein paar Wochen.', 'Einen ganzen Monat ohne Umsatz.', 'Eine einmonatige Lücke.', 'Anderthalb Monate reichen.'], hi: ['कंपनी को दो और महीने का पैसा चाहिए।', 'क्या हम दो दिन में भुगतान करें?', 'एक महीने का पैसा कम है।', 'कुछ हफ्ते लगेंगे।', 'Company ko do mahine ka paisa chahiye.'],
  };
  const GOOD: Record<Lang, string[]> = {
    en: ['One good customer helps, and a bad month is noticed.', 'In a normal year it earns a little.', 'Talk to one supplier, then to another supplier.', 'Next month is the time to ask.', 'The first year costs more.'], es: ['Una reserva y otro proveedor ayudan en un año normal.', 'Un mes flojo se nota.', 'El primer año cuesta más.', 'Cada mes entra lo mismo.'], pt: ['Num ano normal ganha um pouco.', 'Um mês fraco nota-se.'],
    fr: ['Dans une année normale, elle gagne un peu.', 'Un mauvais mois se remarque.'], de: ['In einem normalen Jahr bleibt etwas übrig.', 'Ein schlechter Monat fällt auf.', 'Langjährige Kunden zahlen gut.'], hi: ['सामान्य साल में थोड़ा बचता है।', 'Bank se baat kar do.', 'हर महीने किराया जाता है।'],
  };
  for (const l of Object.keys(BAD) as Lang[]) { for (const t of BAD[l]) assert.equal(numberRule(t, [], l).ok, false, `${l}: ${t}`); for (const t of GOOD[l]) assert.deepEqual(numberRule(t, [], l).breaches, [], `${l}: ${t}`); }
  const a = await advise('summary', S1, model('The company gets through {{S1}} simulated years. The company needs two more months of cash.')); assert.equal(a.by, 'hand'); assert.equal(a.breaches[0][0].what, 'number-word'); assert.ok(!/two more months/.test(a.text));
});
const LETTER: Fact[] = [['COMPANY', 'Pinfold'], ['CUSTOMER', 'Harbour Hotel'], ['DAYS_NOW', '0'], ['DAYS_WANTED', '10'], ['DISCOUNT', '2%'], ['DISCOUNT_DAYS', '10']].map(([id, value]) => ({ id, value, text: '' }));
test('33: nobody offers a discount to a customer that already pays within its days', async () => {
  for (const lang of ['en', 'es', 'pt', 'fr', 'de'] as Lang[]) for (const now of ['0', '7', '10', '-30', '\u221230']) {
    const l = await advise('customer_shorter_terms', LETTER.map((f) => (f.id === 'DAYS_NOW' ? { ...f, value: now } : f)), model(''), lang); assert.ok(!/Harbour Hotel|2%|\b10\b/.test(l.text), `${lang}, ${now} days: ${l.text}`); assert.ok(l.text.includes('Pinfold'));
  }
  const early = await advise('supplier_longer_terms', [['SUPPLIER', 'North Mill'], ['SUPPLIER_DAYS_NOW', '-15'], ['SUPPLIER_DAYS_WANTED', '0']].map(([id, value]) => ({ id, value, text: '' })), model('')); assert.ok(!/15|\b0\b/.test(early.text), 'nor is a supplier paid before told that it is paid after');
  const l = await advise('customer_shorter_terms', LETTER.map((f) => (f.id === 'DAYS_NOW' ? { ...f, value: '60' } : f)), model('')); assert.match(l.text, /Dear Harbour Hotel,[\s\S]*60 days[\s\S]*2% on invoices paid within 10 days/);
});
test('34: the first step of the summary is the one of the plan that was chosen', async () => {
  const quote = { id: 'S6', text: '', value: 'Ask one invoice finance company for a quote' };
  const first = { id: 'S6', text: '', value: 'Print on every new invoice: «2% off if you pay within 10 days»; that is the discount' };
  assert.match((await advise('summary', [...S1, first, quote, { id: 'ADVANCE', text: '', value: '80%' }], model(''))).text, /Something to ask about first: Ask one invoice finance company for a quote/);
  assert.ok(!/discount/.test((await advise('summary', [...S1, first, { id: 'ADVANCE', text: '', value: '80%' }], model(''))).text), 'a finance company advances the invoices: there is no discount'); assert.match((await advise('summary', [...S1, first, { id: 'DISCOUNT', text: '', value: '2%' }], model(''))).text, /2% off/);
});

// ---- 47: what is accepted is what was judged --------------------------------------------------------------------------------------------

test('47: the sales that an event stops are worked out once, for its own target, and travel to the accepted blow', async () => {
  const b = make({ sector: 'retail', sales: num(100000, 'month', '100000'), customers: [{ name: 'Harbour Hotel', amount: num(35, 'percent', '35 %') }], channels: [{ name: 'Market stall', share: num(10, 'percent', '10 %') }, { name: 'Web page', share: num(60, 'percent', '60 %') }] });
  const context = { ...b.context, systems_share: 0.9, premises_share: 0.7, key_person_share: 0.35 }, platform = { id: 'platform_closed', type: 'channel_closed' as const, name: 'a platform closes', rate: 0.1, size: { median: 0, bad: 0, max: 0 }, duration: { median: 30, bad: 120 }, share: 0.1 };
  const library = [...LIBRARY, platform, { ...platform, id: 'key_person', type: 'key_person' as const, share: 0.15 }], view = viewOf(b.company, context, library);
  const judged = (type: string, target: string | null, story: string) => checkProposal({ story, events: [{ type, target, size: 2, days: 40 }, { type: 'demand_fall', target: 'C1', size: 0.2, days: 40 }], later: 0, month: null }, b.company, context, library, 'P1', 'en', 0, view) as Proposal;
  for (const [type, target, story, share] of [['channel_closed', 'CH2', 'A new rule on lamps bans the listings, so CH2 blocks the account and C1 buys less', 0.6], ['channel_closed', 'CH1', 'A new rule on food bans the stand, so CH1 closes and C1 buys less', 0.1], ['premises_stop', null, 'A burst pipe floods the shop, so the premises close and C1 buys less', 0.7], ['key_person', null, 'The only baker is missing after a fall from the oven ladder, so C1 buys less bread', 0.35]] as const) {
    const p = judged(type, target, story); assert.ok(!('reason' in p), `${type}: ${JSON.stringify(p)}`);
    const run = toEvents(p, 0, b.company, context, library)[0], kept = toExtraBlows(p, library)[0]; assert.equal(run.type, type); assert.equal(run.share, share, type); assert.equal(kept.share, share, `${type}: the accepted one stops the same sales`); assert.equal(kept.target, run.target);
  }
  assert.ok((await adversary(b.company, context, engineOf(b.company, context), scripted('[]'), { rounds: 1 })).rounds === 1);
});
