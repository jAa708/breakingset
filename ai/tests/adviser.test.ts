import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advise, buysOf, byHand, checkText, FACT_MEANING, LETTER_LANGS, type LetterId, type TaskId } from '../src/adviser.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { QUESTIONS } from '../src/interviewer.ts';
import { wrongMeaning } from '../src/meaning.ts';
import { fill, numberRule, type Fact } from '../src/number-rule.ts';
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
  ['en', 'First call the bank, then a second supplier. Do it once and do it well; the one you trust can help you two.'], ['en', 'The last quarter was hard and the third party did not answer.'.replace('the third party', 'the other side')], ['en', 'Someone has often done this before; it is worth attention.'],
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
  const letters: LetterId[] = ['bank_credit_line', 'customer_shorter_terms', 'second_supplier', 'insurance_quote', 'landlord_terms', 'supplier_longer_terms'];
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
  for (const t of ['Could you move from {{DAYS_WANTED}} days to {{DAYS_NOW}} days?', 'Your terms today are {{DAYS_WANTED}} days.']) assert.ok(checkText(t, f, 'en', 'customer_shorter_terms').some((b) => b.what === 'wrong-meaning'), t);
  assert.deepEqual(checkText('Could you move from {{DAYS_NOW}} days to {{DAYS_WANTED}} days?', f, 'en', 'customer_shorter_terms'), []);
});
test('letters written by hand in five languages, with the reserve of the plan in the summary', () => {
  assert.deepEqual([...LETTER_LANGS].sort(), ['de', 'en', 'es', 'fr', 'pt']);
  const seen = new Set(LETTER_LANGS.map((l) => byHand('landlord_terms', [], l).text)); assert.equal(seen.size, 5, 'none falls back on another language');
  assert.match(byHand('summary', [{ id: 'APART', text: '', value: '4,000 NZD' }], 'en').text, /keeps 4,000 NZD apart/);
});
test('when the hosted function refuses the text, it is asked again with its reasons and nothing else', async () => {
  const jobs: any[] = [];
  const p: Provider = { id: 'hosted', where: 'hosted', says: '', async ask(_m, o) { jobs.push(o!.job); if (jobs.length > 1) return GOOD; const e = new ProviderError('refused-text', 'x'); e.refused = [{ what: 'digit', piece: '47' }]; throw e; } };
  const r = await advise('summary', FACTS, p);
  assert.deepEqual([r.by, r.tries], ['model', 2]); assert.deepEqual(jobs[1].vars.refused, [{ what: 'digit', piece: '47' }]); assert.equal(jobs[0].name, 'advise');
});
test('each letter sees only its own facts', async () => {
  const model = scripted('Dear {{SUPPLIER}}, could we pay in {{SUPPLIER_DAYS_WANTED}} days?');
  await advise('supplier_longer_terms', [{ id: 'SUPPLIER', text: '', value: 'Osk' }, { id: 'DAYS_NOW', text: '', value: '61' }, { id: 'S1', text: '', value: '71 of 100' }], model);
  assert.ok(!/DAYS_NOW|71 of/.test(model.asked[0][1].content), 'the days of the customer and the result are not for the supplier');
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
