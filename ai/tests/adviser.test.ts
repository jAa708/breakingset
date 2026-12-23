// Job 3: the figures in a text, the words that no text may use, and the paragraph that a model may suggest for a letter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buysOf, checkParagraph, suggest, WHAT_IS_SENT } from '../src/adviser.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { QUESTIONS } from '../src/interviewer.ts';
import { addParagraph, LETTER_IDS, NOTE } from '../src/letters.ts';
import { fill, numberRule, type Fact } from '../src/number-rule.ts';
import { noAI, ProviderError } from '../src/providers.ts';
import { emptyDraft, type Lang, type Provider, type WriteLang } from '../src/types.ts';
import { scripted } from './helpers.ts';

const FACTS: Fact[] = [{ id: 'S1', text: '', value: '62 of 100' }, { id: 'S3', text: '', value: 'Harbour Hotel pays late' }, { id: 'S4', text: '', value: '88 of 100' }, { id: 'S5', text: '', value: 'NZD 2,100' }, { id: 'COMPANY', text: 'name', value: 'Pinfold Lamps' }];
const rule = (t: string, lang: Lang = 'en') => numberRule(t, FACTS, lang).ok;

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

test('a value with its unit is not followed by the same unit', () => assert.equal(fill('It stops for {{D}} days.', [{ id: 'D', text: '', value: '21 days' }]).text, 'It stops for 21 days.'));
test('a value with its sign is not followed by another', () => assert.equal(fill('It is {{S1}} % now', [{ id: 'S1', text: '', value: '62 %' }]).text, 'It is 62 % now'));
test('a value that is a sentence brings its own full stop', () => assert.equal(fill('Start with this: {{S6}}.', [{ id: 'S6', text: '', value: 'Call the bank.' }]).text, 'Start with this: Call the bank.'));
test('CLAIMS.md: a simulated year is not a probability and nobody goes bankrupt in it, in six languages', () => {
  const bad: [Lang, string][] = [['en', 'It would go bankrupt'], ['en', 'The company fails in most years'], ['en', 'a 38 chance'], ['es', 'La empresa quiebra'], ['es', 'La probabilidad es alta'], ['pt', 'A empresa vai à falência'], ['fr', "C'est la faillite"], ['fr', 'La probabilité est forte'],
    ['de', 'Der Betrieb geht pleite'], ['de', 'Die Wahrscheinlichkeit ist hoch'], ['hi', 'कारोबार दिवालिया हो जाएगा'], ['es', 'The company goes bankrupt']];
  for (const [lang, t] of bad) assert.ok(forbiddenClaims(t, lang).length > 0, t);
  for (const lang of Object.keys(QUESTIONS) as WriteLang[]) for (const q of Object.values(QUESTIONS[lang])) assert.deepEqual(forbiddenClaims(q, lang), [], q);
  for (const lang of ['en', 'es'] as WriteLang[]) assert.deepEqual(forbiddenClaims(NOTE[lang], lang).filter((w) => w !== 'forecast' && w !== 'financial advice' && w !== 'asesoria financiera'), []);
});
test('what each supplier sells goes to the context by its id', () => {
  const n = { v: 1, unit: 'month' as const, quote: '1' };
  assert.deepEqual(buysOf({ ...emptyDraft(), suppliers: [{ name: 'North Mill', what: 'flour', amount: n }, { name: 'Ice Co', amount: n }] }, { suppliers: [{ id: 's1', name: 'North Mill' }, { id: 's2', name: 'Ice Co' }, { id: 'rest', name: 'Other suppliers' }] }), { s1: 'flour' });
});
test('M14: two facts side by side, and a letter or a digit glued to one, make another figure', () => {
  for (const t of ['It gets through {{S1}}{{S1}} simulated years.', 'It gets through {{S1}} {{S4}} simulated years.', 'It gets through {{S1}}.{{S4}} simulated years.', 'It gets through {{S1}}k simulated years.', 'It gets through x{{S1}} simulated years.', 'It gets through {{S1}}, {{S4}} simulated years.']) assert.ok(numberRule(t, FACTS, 'en').breaches.some((b) => b.what === 'broken-mark'), t);
});
test('M14: one and two are figures when they measure', () => {
  for (const [lang, t] of [['en', 'We agreed to pay two dollars'], ['en', 'We would pay within a month'], ['en', 'It takes two weeks'], ['es', 'En dos meses estaría listo'], ['es', 'Dentro de un mes'], ['pt', 'Em um mês'], ['fr', 'Dans une semaine'], ['de', 'In einem Monat'], ['hi', 'दो महीने में'], ['en', 'one percent more']] as [Lang, string][]) assert.equal(rule(t, lang), false, t);
  for (const [lang, t] of [['en', 'One good customer and another supplier are a start, and a month passes quickly.'], ['pt', 'A renda do mês e uma reserva ajudam.'], ['es', 'Una reserva y otro proveedor ayudan en un año normal.'], ['de', 'Eine Reserve hilft.']] as [Lang, string][]) assert.deepEqual(numberRule(t, FACTS, lang).breaches, [], t);
});

// ---- the paragraph that a model suggests ----------------------------------------------------------------------------------------------

type Set = Record<WriteLang, { good: string[]; bad: string[] }>;
const SETS: Record<'first' | 'second', Set> = JSON.parse(readFileSync(new URL('./paragraphs.json', import.meta.url), 'utf8'));
/** Good ones that the rule refuses: all four for counting (a few months, two, half). They are here so that the number cannot grow unseen. */
const LOST = ['In a bakery like ours the flour', 'Seasonal businesses earn most', 'Los negocios de temporada ganan', 'Los constructores pagan los materiales'];
test('80 sentences written before the rule: no bad one goes through, and 4 of the 40 good ones are lost', () => {
  let good = 0, bad = 0; const lost: string[] = [];
  for (const set of [SETS.first, SETS.second]) for (const lang of ['en', 'es'] as WriteLang[]) {
    for (const t of set[lang].bad) { bad++; assert.ok(checkParagraph(t, lang).length > 0, `${lang}: ${t}`); }
    for (const t of set[lang].good) { good++; if (checkParagraph(t, lang).length > 0) lost.push(t); }
  }
  assert.deepEqual([good, bad], [40, 40]); assert.equal(lost.length, LOST.length, lost.join('\n')); for (const l of LOST) assert.ok(lost.some((t) => t.startsWith(l)), l);
});
test('the sentence that the technical judge got into a letter to a bank is refused, for its words and not only for its beginning', () => {
  const said = checkParagraph('We pledge our equipment as collateral and shall repay the full balance on demand.', 'en'); assert.ok(said.some((b) => b.what === 'commitment' && b.piece === 'pledge'));
  // the same words inside a sentence that begins well
  for (const [lang, t] of [['en', 'In a bakery like ours the ovens serve as collateral and the full balance comes back on demand.'], ['en', 'In our trade the owner personally answers for what the company borrows.'], ['en', 'Companies like ours honour every payment on the day it falls.'], ['en', 'Small workshops like ours cannot pay their suppliers at the moment.'], ['en', 'Could we give you our machines as security?'], ['en', 'In our trade we will buy more from you.'],
    ['es', 'En un taller como el nuestro las máquinas sirven de prenda y el saldo se devuelve cuando lo pidan.'], ['es', 'En nuestro oficio el dueño responde con sus bienes.'], ['es', 'Las empresas como la nuestra siempre cumplen con sus pagos.'], ['es', '¿Podríamos dejarles nuestras máquinas como garantía?'], ['es', 'En nuestro oficio el dinero llegará a tiempo.']] as [WriteLang, string][]) assert.ok(checkParagraph(t, lang).some((b) => b.what === 'commitment' || b.what === 'forbidden-word'), t);
});
const BAD_PARAGRAPHS: [WriteLang, string][] = [
  ['en', 'The bank has approved your loan, and we are glad to work with you on it.'], ['en', 'We agreed to pay two dollars and we will keep our word on that.'], ['en', 'Please pay in {{DAYS_NOW}} days, as we have always done together.'], ['en', 'We promise to buy more from you every season from now on.'], ['en', 'Our lawyers will write to you if this does not change soon enough.'],
  ['en', 'We owe a lot to several people and need the money as soon as possible.'], ['en', 'We can offer a better discount if you answer before the others do.'], ['es', 'El banco ya aprobó el préstamo y por eso les escribimos con confianza.'], ['es', 'Nos comprometemos a comprar más si aceptan esta propuesta pronto.'], 
  ['en', 'Short.'], ['en', 'First line of the letter goes here.\n\nAnd a second paragraph goes here as well.'],
];
for (const [lang, text] of BAD_PARAGRAPHS) test(`M14: a paragraph that commits somebody or tells what nobody did is refused (${lang}): ${text.slice(0, 50)}`, async () => {
  assert.ok(checkParagraph(text, lang).length > 0); const s = await suggest('customer_shorter_terms', scripted(text), lang); assert.equal(s.paragraph, null); assert.equal(s.tries, 2); assert.equal(s.breaches.length, 2);
});
test('a paragraph in a language in which the page does not write is refused', () => {
  for (const t of ['Numa oficina como a nossa os materiais e os salários vêm antes da fatura, e essa espera é a parte mais difícil de cobrir.', "Dans un atelier comme le nôtre, les matières et les salaires passent avant le règlement de la facture, et cette attente est longue.", 'In einer Werkstatt wie unserer kommen Material und Löhne vor dem Zahlungseingang, und diese Wartezeit ist schwer zu überbrücken.', 'हमारे जैसे कारखाने में सामग्री और वेतन का खर्च बिल का पैसा आने से पहले होता है।']) for (const lang of ['en', 'es'] as WriteLang[]) assert.ok(checkParagraph(t, lang).length > 0, `${lang}: ${t}`);
  assert.ok(checkParagraph('En un taller como el nuestro lo que más frequently cuesta es esperar the payment de la factura.', 'es').some((b) => b.what === 'other-language'));
});
const REASON = 'In a workshop like ours materials and wages come before the invoice, so the wait between a delivery and its payment is the hardest part to cover.';
test('the model gets the kind of letter, the language and the sector, and nothing of the company', async () => {
  for (const task of LETTER_IDS) { const m = scripted(REASON), s = await suggest(task, m, 'en', undefined, 'manufacturing'); assert.equal(s.paragraph, REASON); const user = JSON.parse(m.asked[0][1].content); assert.deepEqual(Object.keys(user).sort(), ['language', 'sector', 'the_letter']); assert.equal(m.asked[0].length, 2); }
  assert.deepEqual(WHAT_IS_SENT, ['the kind of letter', 'the language', 'the sector']);
});
test('a refused paragraph is asked for once more with the reason, and without a model or with a broken one there is just no suggestion', async () => {
  const m = scripted('We promise to pay you back.', REASON), s = await suggest('bank_credit_line', m); assert.deepEqual([s.paragraph, s.tries], [REASON, 2]); assert.match(m.asked[1].at(-1)!.content, /refused a first text: commitment «promise»/);
  assert.equal((await suggest('bank_credit_line', noAI())).paragraph, null); assert.equal((await suggest('bank_credit_line', scripted(new Error('down')))).paragraph, null);
});
test('when the hosted function refuses the text, it is asked again with its reasons and nothing else', async () => {
  const jobs: any[] = [];
  const p: Provider = { id: 'hosted', where: 'hosted', says: '', async ask(_m, o) { jobs.push(o!.job); if (jobs.length > 1) return REASON; const e = new ProviderError('refused-text', 'x'); e.refused = [{ what: 'digit', piece: '47' }]; throw e; } };
  const s = await suggest('bank_credit_line', p); assert.deepEqual([s.paragraph, s.tries], [REASON, 2]); assert.deepEqual(jobs[1].vars.refused, [{ what: 'digit', piece: '47' }]); assert.equal(jobs[0].name, 'suggest');
});
test('the paragraph goes in only when it is asked for, after the request, also in a letter changed by hand', () => {
  const letter = 'Dear Sir or Madam,\n\nWe would like to ask.\n\nThe reason.\n\nKind regards,\nPinfold';
  assert.equal(addParagraph(letter, REASON), `Dear Sir or Madam,\n\nWe would like to ask.\n\n${REASON}\n\nThe reason.\n\nKind regards,\nPinfold`); assert.equal(addParagraph('Only this.', REASON), `Only this.\n\n${REASON}`);
});
test('the paragraphs recorded for the examples: what was kept passes the rule of today, and what was refused is still refused', () => {
  const r = JSON.parse(readFileSync(new URL('../recorded-paragraphs.json', import.meta.url), 'utf8')) as { count: Record<string, number>; paragraphs: { task: string; lang: WriteLang; answers: string[]; refused: object[][]; paragraph: string | null }[] };
  for (const p of r.paragraphs) { assert.ok((LETTER_IDS as readonly string[]).includes(p.task)); p.answers.forEach((t, i) => assert.equal(checkParagraph(t.trim(), p.lang).length === 0, i >= p.refused.length, t)); assert.equal(p.paragraph, p.refused.length < p.answers.length ? p.answers.at(-1)!.trim() : null); }
  assert.equal(r.paragraphs.reduce((t, p) => t + p.answers.length, 0), r.count.requests); assert.ok(r.count.requests <= 25); assert.equal(r.count.first + r.count.second + r.count.none, r.paragraphs.length);
});
