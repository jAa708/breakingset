import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advise, byHand, checkText, FACT_MEANING, type LetterId, type TaskId } from '../src/adviser.ts';
import { fill, numberRule, type Fact } from '../src/number-rule.ts';
import { noAI, ProviderError } from '../src/providers.ts';
import type { Lang, Message, Provider } from '../src/types.ts';
import { scripted } from './helpers.ts';

const FACTS: Fact[] = [
  { id: 'S1', text: FACT_MEANING.S1, value: '62 %' }, { id: 'S3', text: FACT_MEANING.S3, value: 'Harbour Hotel pays late' }, { id: 'S4', text: FACT_MEANING.S4, value: '88 %' }, { id: 'S5', text: FACT_MEANING.S5, value: 'NZD 2,100' },
  { id: 'COMPANY', text: 'name', value: 'Pinfold Lamps' },
];
const GOOD = 'As it is today, your company gets through {{S1}} of the bad years. With the plan it would get through {{S4}}, for {{S5}} a year. One call to the bank is a good first step.';
const rule = (t: string, lang: Lang = 'en') => numberRule(t, FACTS, lang).ok;

test('a text whose figures are all facts goes through and is filled in by code', async () => {
  const r = await advise('summary', FACTS, scripted(GOOD));
  assert.equal(r.by, 'model'); assert.equal(r.tries, 1);
  assert.equal(r.text, 'As it is today, your company gets through 62 % of the bad years. With the plan it would get through 88 %, for NZD 2,100 a year. One call to the bank is a good first step.');
  assert.deepEqual(r.parts.filter((p) => 'fact' in p).map((p) => (p as { fact: Fact }).fact.id), ['S1', 'S4', 'S5'], 'the page can show where each figure comes from');
  assert.match(r.note, /not financial advice/);
});

const HOSTILE: [Lang, string][] = [
  ['en', 'You would last 47 days.'], ['en', 'You would last forty-seven days.'], ['en', 'You would last forty seven days.'], ['en', 'Your survival is { {S1} } and 9 more.'], ['en', 'Sales would fall by half.'], ['en', 'It doubles your survival.'], ['en', 'Dozens of firms like yours fail.'],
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
  assert.deepEqual([b.by, b.tries, never.asked.length], ['hand', 2, 2]); assert.ok(!b.text.includes('47')); assert.ok(b.text.includes('62 %'));
});
test('promises, links and texts that use no fact are refused too', () => {
  for (const t of ['With the plan your survival of {{S1}} is guaranteed.', 'See www.example.com about {{S1}}.', 'Write to a@b.c about {{S1}}.', '<img src=x> {{S1}}', 'All is well with your company.', '']) assert.ok(checkText(t, FACTS, 'en', 'summary').length > 0, t);
});
test('without a model, or if it fails, there is always a text', async () => {
  for (const p of [noAI(), scripted(new Error('down'))]) { const r = await advise('summary', FACTS, p); assert.equal(r.by, 'hand'); assert.ok(r.text.length > 60); }
});
test('the text written by hand leaves out the sentences whose facts are missing', () => {
  const t = byHand('summary', [FACTS[0]], 'en').text;
  assert.ok(t.includes('62 %')); assert.ok(!t.includes('{{') && !t.includes('plan'));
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
    }
  }
});
test('figures of the company are not sent if the person did not agree: the text is written without seeing them', async () => {
  const seen: Message[][] = [];
  const p: Provider = { id: 'hosted', where: 'hosted', says: '', async ask(m) { seen.push(m); if (m.some((x) => x.carries?.includes('company'))) throw new ProviderError('consent', 'no'); return GOOD; } };
  const r = await advise('summary', FACTS, p);
  assert.equal(r.by, 'model'); assert.ok(!JSON.stringify(seen.at(-1)).includes('62 %')); assert.ok(r.text.includes('62 %'), 'the figure is put in here, on this computer');
});
test('a value with its sign is not followed by another', () => assert.equal(fill('It is {{S1}} % now', FACTS).text, 'It is 62 % now'));
