// The figures in a text, and the words that no text may use: the rules that the stories of the adversary and the questions go through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forbiddenClaims } from '../src/claims.ts';
import { QUESTIONS } from '../src/interviewer.ts';
import { NOTE } from '../src/letters.ts';
import { fill, numberRule, type Fact } from '../src/number-rule.ts';
import type { Lang, WriteLang } from '../src/types.ts';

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
test('M14: two facts side by side, and a letter or a digit glued to one, make another figure', () => {
  for (const t of ['It gets through {{S1}}{{S1}} simulated years.', 'It gets through {{S1}} {{S4}} simulated years.', 'It gets through {{S1}}.{{S4}} simulated years.', 'It gets through {{S1}}k simulated years.', 'It gets through x{{S1}} simulated years.', 'It gets through {{S1}}, {{S4}} simulated years.']) assert.ok(numberRule(t, FACTS, 'en').breaches.some((b) => b.what === 'broken-mark'), t);
});
test('M14: one and two are figures when they measure', () => {
  for (const [lang, t] of [['en', 'We agreed to pay two dollars'], ['en', 'We would pay within a month'], ['en', 'It takes two weeks'], ['es', 'En dos meses estaría listo'], ['es', 'Dentro de un mes'], ['pt', 'Em um mês'], ['fr', 'Dans une semaine'], ['de', 'In einem Monat'], ['hi', 'दो महीने में'], ['en', 'one percent more']] as [Lang, string][]) assert.equal(rule(t, lang), false, t);
  for (const [lang, t] of [['en', 'One good customer and another supplier are a start, and a month passes quickly.'], ['pt', 'A renda do mês e uma reserva ajudam.'], ['es', 'Una reserva y otro proveedor ayudan en un año normal.'], ['de', 'Eine Reserve hilft.']] as [Lang, string][]) assert.deepEqual(numberRule(t, FACTS, lang).breaches, [], t);
});
