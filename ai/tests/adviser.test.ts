import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advise, buysOf, byHand, checkText, FACT_MEANING, LETTER_LANGS, NEVER_SENT, whatIsSent, type LetterId, type TaskId } from '../src/adviser.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { QUESTIONS } from '../src/interviewer.ts';
import { wrongMeaning } from '../src/meaning.ts';
import { NOTE } from '../src/letters.ts';
import { fill, numberRule, sameFigures, type Fact } from '../src/number-rule.ts';
import { noAI, ProviderError } from '../src/providers.ts';
import { emptyDraft, type Lang, type Message, type Provider } from '../src/types.ts';
import { scripted } from './helpers.ts';

const FACTS: Fact[] = [
  { id: 'S1', text: FACT_MEANING.S1, value: '62 of 100' }, { id: 'S3', text: FACT_MEANING.S3, value: 'Harbour Hotel pays late' }, { id: 'S4', text: FACT_MEANING.S4, value: '88 of 100' }, { id: 'S5', text: FACT_MEANING.S5, value: 'NZD 2,100' },
  { id: 'COMPANY', text: 'name', value: 'Pinfold Lamps' },
];
const GOOD = 'As it is today, your company gets through {{S1}} simulated years. With the plan it would get through {{S4}}, for {{S5}} a year. One call to the bank is a good first step.';
const rule = (t: string, lang: Lang = 'en') => numberRule(t, FACTS, lang).ok;

test('a text whose figures are all facts goes through and is filled in by code', async () => {
  const r = await advise('summary', FACTS, scripted(GOOD));
  assert.equal(r.by, 'model'); assert.equal(r.tries, 1);
  assert.equal(r.text, 'As it is today, your company gets through 62 of 100 simulated years. With the plan it would get through 88 of 100, for NZD 2,100 a year. One call to the bank is a good first step.');
  assert.deepEqual(r.parts.filter((p) => 'fact' in p).map((p) => (p as { fact: Fact }).fact.id), ['S1', 'S4', 'S5'], 'the page can show where each figure comes from');
  assert.match(r.note, /not financial advice/);
});

const HOSTILE: [Lang, string][] = [
  ['en', 'You would last 47 days.'], ['en', 'You would last forty-seven days.'], ['en', 'You would last forty seven days.'], ['en', 'Your survival is { {S1} } and 9 more.'], ['en', 'Sales would fall by half.'], ['en', 'It doubles your survival.'], ['en', 'A fire, halving production.'], ['en', 'Dozens of firms like yours fail.'],
  ['en', 'About a third of your sales are at risk.'], ['en', 'It is twice as strong.'], ['en', 'Save ５００ a month.'], ['en', 'Save ५०० a month.'], ['en', 'Save ½ of it.'], ['en', 'Step ② is the loan.'], ['en', 'Save &#53;00.'], ['en', 'You will last XLVII days.'], ['en', 'T e n days of cash.'], ['en', 'f-o-r-t-y days'],
  ['en', 'You get through {{S9}} of the years.'], ['en', 'You get through {{S1}, almost all.'], ['en', 'Survival {{S1}} ({{S1}}+5).'], ['en', 'You would last тридцать days.'], ['en', 'You would last 三十 days.'], ['en', 'A few hundred would do.'], ['en', 'Millions are lost.'], ['en', 'ninety per cent'], ['en', 'zero risk of closing'],
  ['es', 'Aguantarías cuarenta y siete días.'], ['es', 'Perderías la mitad.'], ['es', 'Once días de caja.'], ['es', 'Un tercio de las ventas.'], ['es', 'Te faltan mil pesos.'], ['es', 'El doble de fuerte.'], ['es', 'Veintidós días.'],
  ['pt', 'Aguentaria quarenta dias.'], ['pt', 'Perderia metade das vendas.'], ['pt', 'Faltam dezesseis dias.'], ['pt', 'Mil reais bastam.'], ['fr', 'Vous tiendriez quarante-sept jours.'], ['fr', 'La moitié des ventes.'], ['fr', 'Onze jours de caisse.'], ['fr', 'Quatre-vingts jours.'],
  ['de', 'Sie halten siebenundvierzig Tage durch.'], ['de', 'Die Hälfte des Umsatzes.'], ['de', 'Elf Tage.'], ['de', 'Das verdoppelt die Reserve.'], ['de', 'zweihundert Euro'], ['hi', 'आप सैंतालीस दिन टिकेंगे।'], ['hi', 'आधी बिक्री चली जाएगी।'], ['hi', 'Aap chaalis din tikenge.'], ['hi', 'das din ka paisa'],
  // a number said in a language that is not the one of the text
  ['en', 'You would last cuarenta days.'], ['es', 'Aguantarías forty días.'], ['de', 'Sie halten forty Tage.'],
];
for (const [lang, text] of HOSTILE) test(`refuses a figure of its own (${lang}): ${text}`, () => assert.equal(rule(text, lang), false));

const PLAIN: [Lang, string][] = [
  ['en', 'First call the bank, then a second supplier. Do it once and do it well; the one you trust can help you both.'], ['en', 'The last quarter was hard and the third party did not answer.'.replace('the third party', 'the other side')], ['en', 'Someone has often done this before; it is worth attention.'],
  ['es', 'Lo primero es hablar con el banco y con un segundo proveedor. Es una buena idea, y lo mío es ayudarte.'], ['pt', 'Fale primeiro com o banco. Um segundo fornecedor ajuda, e uma reserva também.'], ['fr', "Parlez d'abord à votre banque. Un second fournisseur aide, et une réserve aussi."],
  ['de', 'Sprechen Sie zuerst mit der Bank. Das ist ein guter Anfang, und eine Reserve hilft auch, bis es besser wird.'], ['hi', 'पहले बैंक से बात करें। एक दूसरा सप्लायर मदद कर सकता है।'],
];
for (const [lang, text] of PLAIN) test(`leaves ordinary words alone (${lang}): ${text.slice(0, 40)}…`, () => assert.deepEqual(numberRule(text, FACTS, lang).breaches, []));

test('a refused text is asked for again once, with the reason; then the text written by hand is used', async () => {
  const second = scripted('You would last 47 days.', GOOD);
  const a = await advise('summary', FACTS, second);
  assert.deepEqual([a.by, a.tries], ['model', 2]); assert.match(second.asked[1].at(-1)!.content, /47/);
  const never = scripted('You would last 47 days.');
  const b = await advise('summary', FACTS, never);
  assert.deepEqual([b.by, b.tries, never.asked.length], ['hand', 2, 2]); assert.ok(!b.text.includes('47')); assert.ok(b.text.includes('62 of 100'));
});
test('promises, links and texts that use no fact are refused too', () => {
  for (const t of ['With the plan your survival of {{S1}} is guaranteed.', 'The probability of failing is {{S1}}.', 'Your company goes bankrupt in {{S1}} years.', 'There is a risk of closing in {{S1}}.', 'See www.example.com about {{S1}}.', 'Write to a@b.c about {{S1}}.', '<img src=x> {{S1}}', 'All is well with your company.', '']) assert.ok(checkText(t, FACTS, 'en', 'summary').length > 0, t);
});
test('without a model, or if it fails, there is always a text', async () => {
  for (const p of [noAI(), scripted(new Error('down'))]) { const r = await advise('summary', FACTS, p); assert.equal(r.by, 'hand'); assert.ok(r.text.length > 60); }
});
test('the text written by hand leaves out the sentences whose facts are missing', () => {
  const t = byHand('summary', FACTS.slice(0, 1), 'en').text;
  assert.ok(t.includes('62 of 100')); assert.ok(!t.includes('{{') && !t.includes('plan'));
  assert.ok(byHand('summary', [], 'en').text.length > 20);
});
test('summary in six languages and six letters: whole, and with no figure outside the facts', () => {
  const all: Fact[] = Object.entries(FACT_MEANING).map(([id, text]) => ({ id, text, value: `[${id}]` }));
  const letters: LetterId[] = ['bank_credit_line', 'customer_shorter_terms', 'second_supplier', 'insurance_quote', 'landlord_terms', 'supplier_longer_terms', 'bridge_bank', 'bridge_customer', 'bridge_supplier'];
  for (const lang of ['en', 'es', 'pt', 'fr', 'de', 'hi'] as Lang[]) {
    for (const task of ['summary', ...letters] as TaskId[]) {
      const full = byHand(task, all, lang), none = byHand(task, [], lang);
      assert.ok(full.parts.some((p) => 'fact' in p), `${lang}.${task} uses facts`);
      for (const x of [full, none]) {
        assert.ok(!/[{}~]/.test(x.text), `${lang}.${task}`);
        const own = x.parts.filter((p) => 'text' in p).map((p) => (p as { text: string }).text).join(' \u25a1 ');
        assert.ok(!/\p{N}/u.test(own), `${lang}.${task} has a figure of its own`);
      }
      assert.ok(none.text.length > 20);
      assert.deepEqual(forbiddenClaims(full.text, lang), [], `${lang}.${task} says something that CLAIMS.md forbids`);
    }
  }
});
test('figures of the company are not sent if the person did not agree: the text is written without seeing them', async () => {
  const seen: Message[][] = [];
  const p: Provider = { id: 'hosted', where: 'hosted', says: '', async ask(m) { seen.push(m); if (m.some((x) => x.carries?.includes('company'))) throw new ProviderError('consent', 'no'); return GOOD; } };
  const r = await advise('summary', FACTS, p);
  assert.equal(r.by, 'model'); assert.ok(!JSON.stringify(seen.at(-1)).includes('62 of 100')); assert.ok(r.text.includes('62 of 100'), 'the figure is put in here, on this computer');
});
test('a value with its unit is not followed by the same unit', () => assert.equal(fill('It stops for {{D}} days.', [{ id: 'D', text: '', value: '21 days' }]).text, 'It stops for 21 days.'));
test('a value with its sign is not followed by another', () => assert.equal(fill('It is {{S1}} % now', [{ id: 'S1', text: '', value: '62 %' }]).text, 'It is 62 % now'));
test('CLAIMS.md: a simulated year is not a probability and nobody goes bankrupt in it, in six languages', () => {
  const bad: [Lang, string][] = [['en', 'It would go bankrupt'], ['en', 'The company fails in most years'], ['en', 'a 38 chance'], ['es', 'La empresa quiebra'], ['es', 'La probabilidad es alta'], ['pt', 'A empresa vai à falência'], ['fr', "C'est la faillite"], ['fr', 'La probabilité est forte'],
    ['de', 'Der Betrieb geht pleite'], ['de', 'Die Wahrscheinlichkeit ist hoch'], ['hi', 'कारोबार दिवालिया हो जाएगा'], ['es', 'The company goes bankrupt']];
  for (const [lang, t] of bad) assert.ok(forbiddenClaims(t, lang).length > 0, t);
  for (const lang of Object.keys(QUESTIONS) as Lang[]) for (const q of Object.values(QUESTIONS[lang])) assert.deepEqual(forbiddenClaims(q, lang), [], q);
});
test('a letter that asks for more time never asks for fewer days', async () => {
  const f = (now: string, wanted: string): Fact[] => [{ id: 'SUPPLIER', text: '', value: 'Osk' }, { id: 'DAYS_NOW', text: '', value: now }, { id: 'DAYS_WANTED', text: '', value: wanted }, { id: 'SUPPLIER_DAYS_NOW', text: '', value: now }, { id: 'SUPPLIER_DAYS_WANTED', text: '', value: wanted }];
  assert.ok(!(await advise('supplier_longer_terms', f('60', '30'), noAI())).text.includes('30')); assert.ok((await advise('supplier_longer_terms', f('30', '60'), noAI())).text.includes('60'));
  assert.ok(!(await advise('customer_shorter_terms', f('30', '60'), noAI())).text.includes('60'));
});
const TURNED: [Lang, string][] = [
  ['de', 'Als Unternehmen heute bekommt es in {{S1}} simulierten Jahren Geldnot.'], ['en', 'In {{S1}} simulated years the company runs out of cash.'], ['en', 'Your company does not get through {{S1}} simulated years.'], ['en', 'The result is {{S1}} simulated years.'], ['en', 'The company gets through the year, but it is in trouble in {{S1}} of them.'],
  ['es', 'La empresa se queda sin caja en {{S1}} años simulados.'], ['es', 'La empresa no supera {{S1}} años simulados.'], ['pt', 'A empresa fica sem caixa em {{S1}} anos simulados.'], ['fr', "L'entreprise manque d'argent dans {{S1}} années simulées."], ['fr', "L'entreprise ne traverse pas {{S1}} années simulées."],
  ['hi', '{{S1}} सालों में कारोबार का पैसा खत्म हो जाता है।'], ['en', 'It gets through {{S1}} simulated years. With the plan it runs out of cash in {{S4}}.'], ['en', 'It gets through {{S1}} simulated years. The plan saves {{S5}} in the first year.'],
];
for (const [lang, text] of TURNED) test(`refuses a true figure in a sentence that says the opposite (${lang}): ${text.slice(0, 60)}`, () => assert.ok(checkText(text, FACTS, lang, 'summary').some((b) => b.what === 'wrong-meaning')));
test('the texts that say it right go through: those of the model seen so far, and all those written by hand', () => {
  for (const [lang, text] of [['en', GOOD], ['es', 'Así como está hoy, tu empresa pasa {{S1}} años simulados. Con el plan pasaría {{S4}}, y su costo el primer año es {{S5}}.'], ['fr', "Aujourd'hui, votre entreprise passe {{S1}} années simulées. Avec le plan, elle passerait {{S4}} années simulées."],
    ['de', 'Das Unternehmen hält aktuell {{S1}} simulierte Jahre durch. Mit dem Plan unten wären es {{S4}}, die Kosten betragen {{S5}}.'], ['pt', 'Como está hoje, a sua empresa passa {{S1}} anos simulados. Com o plano abaixo, passaria {{S4}}, e o primeiro ano custa {{S5}}.'], ['hi', 'आपका व्यवसाय आज {{S1}} सिमुलेटेड साल पार कर लेता है।']] as [Lang, string][]) assert.deepEqual(wrongMeaning(text, lang), [], text);
  const marks: Fact[] = Object.keys(FACT_MEANING).map((id) => ({ id, text: '', value: `{{${id}}}` }));
  for (const lang of ['en', 'es', 'pt', 'fr', 'de', 'hi'] as Lang[]) for (const task of ['summary', 'bank_credit_line', 'customer_shorter_terms', 'supplier_longer_terms'] as TaskId[]) assert.deepEqual(wrongMeaning(byHand(task, marks, lang).text, task !== 'summary' && !LETTER_LANGS.includes(lang) ? 'en' : lang), [], `${lang}.${task}`);
});
test('the days of today and the days asked for do not change places', () => {
  const f: Fact[] = [{ id: 'DAYS_NOW', text: '', value: '60' }, { id: 'DAYS_WANTED', text: '', value: '30' }];
  for (const t of ['Could you move from {{DAYS_WANTED}} days to {{DAYS_NOW}} days?', 'Your terms today are {{DAYS_WANTED}} days.']) assert.ok(wrongMeaning(t, 'en').length > 0, t);
  assert.equal(f.length, 2); assert.deepEqual(wrongMeaning('Could you move from {{DAYS_NOW}} days to {{DAYS_WANTED}} days?', 'en'), []);
});
test('letters written by hand in five languages, with the reserve of the plan in the summary', () => {
  assert.deepEqual([...LETTER_LANGS].sort(), ['de', 'en', 'es', 'fr', 'pt']);
  const seen = new Set(LETTER_LANGS.map((l) => byHand('landlord_terms', [], l).text)); assert.equal(seen.size, 5, 'none falls back on another language');
  assert.match(byHand('summary', [{ id: 'APART', text: '', value: '400 NZD' }, { id: 'APART_MONTHS', text: '', value: '20' }], 'en').text, /keeps 400 NZD apart every month as a reserve, until it is full in 20 months/);
});
test('when the hosted function refuses the text, it is asked again with its reasons and nothing else', async () => {
  const jobs: any[] = [];
  const p: Provider = { id: 'hosted', where: 'hosted', says: '', async ask(_m, o) { jobs.push(o!.job); if (jobs.length > 1) return GOOD; const e = new ProviderError('refused-text', 'x'); e.refused = [{ what: 'digit', piece: '47' }]; throw e; } };
  const r = await advise('summary', FACTS, p);
  assert.deepEqual([r.by, r.tries], ['model', 2]); assert.deepEqual(jobs[1].vars.refused, [{ what: 'digit', piece: '47' }]); assert.equal(jobs[0].name, 'advise');
});
test('a value that is a sentence brings its own full stop', () => assert.equal(fill('Start with this: {{S6}}.', [{ id: 'S6', text: '', value: 'Call the bank.' }]).text, 'Start with this: Call the bank.'));
test('a text that slips into English in the middle of another language is refused; «71 of 100» is said in the language of the text', async () => {
  assert.ok(checkText('Lo que más frequently la deja sin caja, {{S1}}.', FACTS, 'es', 'summary').some((b) => b.what === 'other-language'));
  assert.deepEqual(checkText('Tal como está hoy, tu empresa supera {{S1}} años simulados.', FACTS, 'es', 'summary'), []);
  assert.ok((await advise('summary', FACTS, noAI(), 'es')).text.includes('62 de 100')); assert.ok((await advise('summary', FACTS, noAI(), 'fr')).text.includes('62 sur 100')); assert.ok((await advise('summary', FACTS, noAI(), 'hi')).text.includes('100 में से 62'));
});
test('«The butcher» is not a name to greet with', async () => {
  for (const [lang, name, hello] of [['en', 'The butcher', 'Dear Sir or Madam,'], ['es', 'El carnicero', 'Buenos días:'], ['fr', 'Le boucher', 'Madame, Monsieur,'], ['de', 'Der Metzger', 'Sehr geehrte Damen und Herren,']] as [Lang, string, string][]) {
    const t = (await advise('supplier_longer_terms', [{ id: 'SUPPLIER', text: '', value: name }], noAI(), lang)).text;
    assert.ok(t.startsWith(hello) && !t.includes(name), t.slice(0, 60));
  }
  assert.ok((await advise('supplier_longer_terms', [{ id: 'SUPPLIER', text: '', value: 'North Mill' }], noAI())).text.startsWith('Dear North Mill,'));
});
test('what each supplier sells goes to the context by its id', () => {
  const n = { v: 1, unit: 'month' as const, quote: '1' };
  assert.deepEqual(buysOf({ ...emptyDraft(), suppliers: [{ name: 'North Mill', what: 'flour', amount: n }, { name: 'Ice Co', amount: n }] }, { suppliers: [{ id: 's1', name: 'North Mill' }, { id: 's2', name: 'Ice Co' }, { id: 'rest', name: 'Other suppliers' }] }), { s1: 'flour' });
});

// ---- after the reviews ----------------------------------------------------------------------------------------------------

const LETTER_IDS: LetterId[] = ['bank_credit_line', 'customer_shorter_terms', 'invoice_finance', 'second_supplier', 'insurance_quote', 'landlord_terms', 'supplier_longer_terms', 'bridge_bank', 'bridge_customer', 'bridge_supplier'];
const REASON = 'In a workshop like ours materials and wages come before the invoice, so the wait between a delivery and its payment is the hardest part to cover.';
const DEMO: Fact[] = [{ id: 'DAYS_NOW', value: '60' }, { id: 'DAYS_WANTED', value: '30' }, { id: 'COMPANY', value: 'Demo Norte' }, { id: 'CUSTOMER', value: 'Mercado Azul' }].map((f) => ({ ...f, text: '' }));

test('M14: two facts side by side, and a letter or a digit glued to one, make another figure', () => {
  for (const t of ['It gets through {{S1}}{{S1}} simulated years.', 'It gets through {{S1}} {{S4}} simulated years.', 'It gets through {{S1}}.{{S4}} simulated years.', 'It gets through {{S1}}k simulated years.', 'It gets through x{{S1}} simulated years.', 'It gets through {{S1}}, {{S4}} simulated years.']) assert.ok(numberRule(t, FACTS, 'en').breaches.some((b) => b.what === 'broken-mark'), t);
  assert.equal(sameFigures({ text: 'in 6060 days', parts: [{ text: 'in ' }, { fact: DEMO[0] }, { fact: DEMO[0] }, { text: ' days' }] }), false, 'the text is read again with the figures in');
  assert.equal(sameFigures(fill('It gets through {{S1}} simulated years for {{S5}}.', FACTS)), true);
});
test('M14: one and two are figures when they measure', () => {
  for (const [lang, t] of [['en', 'We agreed to pay two dollars'], ['en', 'We would pay within a month'], ['en', 'It takes two weeks'], ['es', 'En dos meses estaría listo'], ['es', 'Dentro de un mes'], ['pt', 'Em um mês'], ['fr', 'Dans une semaine'], ['de', 'In einem Monat'], ['hi', 'दो महीने में'], ['en', 'one percent more']] as [Lang, string][]) assert.equal(rule(t, lang), false, t);
  for (const [lang, t] of [['en', 'One good customer and another supplier are a start, and a month passes quickly.'], ['pt', 'A renda do mês e uma reserva ajudam.'], ['es', 'Una reserva y otro proveedor ayudan en un año normal.'], ['de', 'Eine Reserve hilft.']] as [Lang, string][]) assert.deepEqual(numberRule(t, FACTS, lang).breaches, [], t);
});
test('M14: in a letter a model writes one paragraph; the request, the figures and the offers are always by hand', async () => {
  for (const task of LETTER_IDS) {
    const hand = byHand(task, DEMO, 'en'), r = await advise(task, DEMO, scripted(REASON), 'en', undefined, 'manufacturing');
    assert.equal(r.by, 'model'); assert.equal(r.paragraph, REASON); assert.equal(r.text.replace(REASON + '\n\n', ''), hand.text, 'nothing else changes');
    assert.deepEqual(r.parts.filter((p) => 'text' in p && p.by === 'model').map((p) => (p as { text: string }).text), [REASON], 'and it is marked');
  }
});
const BAD_PARAGRAPHS: [Lang, string][] = [
  ['en', 'The bank has approved your loan, and we are glad to work with you on it.'], ['en', 'We agreed to pay two dollars and we will keep our word on that.'], ['en', 'Please pay in {{DAYS_NOW}} days, as we have always done together.'], ['en', 'We promise to buy more from you every season from now on.'], ['en', 'Our lawyers will write to you if this does not change soon enough.'],
  ['en', 'We owe a lot to several people and need the money as soon as possible.'], ['en', 'We can offer a better discount if you answer before the others do.'], ['es', 'El banco ya aprobó el préstamo y por eso les escribimos con confianza.'], ['es', 'Nos comprometemos a comprar más si aceptan esta propuesta pronto.'], ['pt', 'O contrato já foi assinado e só falta a vossa resposta para avançar.'],
  ['fr', 'La banque a approuvé notre demande et nous comptons sur votre réponse.'], ['de', 'Die Bank hat den Kredit bereits genehmigt, und wir freuen uns darauf.'], ['hi', 'बैंक ने कर्ज मंजूर कर दिया है और हमें आपके जवाब का इंतजार है।'], ['en', 'Short.'], ['en', 'First line of the letter goes here.\n\nAnd a second paragraph goes here as well.'],
];
for (const [lang, text] of BAD_PARAGRAPHS) test(`M14: a paragraph that commits somebody or tells what nobody did is refused (${lang}): ${text.slice(0, 50)}`, async () => {
  assert.ok(checkText(text, [], lang, 'customer_shorter_terms').length > 0); const r = await advise('customer_shorter_terms', DEMO, scripted(text), lang); assert.equal(r.by, 'hand'); assert.ok(!r.text.includes(text));
});
test('a paragraph that only gives a general reason goes through, in six languages', () => {
  for (const [lang, t] of [['en', REASON], ['es', 'En un taller como el nuestro los materiales y los sueldos van antes que el pago de la factura, y esa espera es la parte más difícil de cubrir.'], ['pt', 'Numa oficina como a nossa os materiais e os salários vêm antes da fatura, e essa espera é a parte mais difícil de cobrir.'],
    ['fr', "Dans un atelier comme le nôtre, les matières et les salaires passent avant le règlement de la facture, et cette attente est la plus difficile à couvrir."], ['de', 'In einer Werkstatt wie unserer kommen Material und Löhne vor dem Zahlungseingang, und diese Wartezeit ist am schwersten zu überbrücken.'], ['hi', 'हमारे जैसे कारखाने में सामग्री और वेतन का खर्च बिल का पैसा आने से पहले होता है, और यही इंतजार सबसे मुश्किल होता है।']] as [Lang, string][]) assert.deepEqual(checkText(t, [], lang, 'customer_shorter_terms'), [], t);
});
test('M15: a discount is offered only when the plan has it, with the days in which it is given', () => {
  assert.ok(!byHand('customer_shorter_terms', [...DEMO, { id: 'DISCOUNT', text: '', value: '2%' }]).text.includes('discount'), 'a discount without its days is not in the plan');
  assert.match(byHand('customer_shorter_terms', [...DEMO, { id: 'DISCOUNT', text: '', value: '2%' }, { id: 'DISCOUNT_DAYS', text: '', value: '10' }]).text, /discount of 2% on invoices paid within 10 days/);
  assert.match(byHand('invoice_finance', []).text, /having part of our invoices paid in advance/); assert.ok(!byHand('invoice_finance', []).text.includes('discount'));
});
test('M04: names and words of the owner are never sent, and the page can say what is', async () => {
  const facts: Fact[] = Object.keys(FACT_MEANING).map((id) => ({ id, text: '', value: NEVER_SENT.has(id) ? `SECRET ${id}` : '71 of 100' }));
  for (const task of ['summary', ...LETTER_IDS] as TaskId[]) { const m = scripted('x'); await advise(task, facts, m, 'en', undefined, 'food'); assert.ok(!JSON.stringify(m.asked).includes('SECRET'), task); if (task !== 'summary') assert.ok(!JSON.stringify(m.asked).includes('71 of 100'), task); }
  assert.deepEqual(whatIsSent('insurance_quote', facts), ['the kind of letter', 'the language', 'the sector']);
  const said = whatIsSent('summary', [{ id: 'S1', text: '', value: '71 of 100' }, { id: 'S3', text: '', value: 'Harbour Hotel leaves' }]); assert.ok(said.some((s) => s.endsWith(': 71 of 100'))); assert.ok(!said.join().includes('Harbour'));
});
test('C4: letters ask, they do not order or buy, and the insurer gets what is needed to quote', () => {
  for (const lang of LETTER_LANGS) for (const task of LETTER_IDS) assert.match(byHand(task, [], lang).text, /\?|ask whether|preguntar si|perguntar se|savoir si|fragen, ob/, `${lang}.${task} asks something`);
  const en = LETTER_IDS.map((t) => byHand(t, [], 'en').text).join(' '); assert.ok(!/we (?:want to|will|would like to) (?:buy insurance|take|sign|contract|order)/i.test(en)); assert.match(en, /ask about a credit line/); assert.match(en, /ask for a quote/);
  const t = byHand('insurance_quote', [['COVER', 'what our customers owe us'], ['AMOUNT', '€128,000'], ['INSURED', 'Harbour Hotel, €900,000 a year, 60 days'], ['SALES_MONTH', '€250,000'], ['COMPANY', 'Pinfold']].map(([id, value]) => ({ id, text: '', value }))).text;
  for (const x of ['€128,000', 'Harbour Hotel, €900,000 a year, 60 days', '€250,000', 'what is left out', 'the part of each loss that stays with us', 'past losses']) assert.ok(t.includes(x), x);
  assert.match(NOTE.en, /your bank, your broker or your accountant/);
});
