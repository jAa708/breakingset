import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effects, goodQuestion, MAX_QUESTIONS, nextField, nextQuestion, QUESTIONS, readAnswer, withAnswer } from '../src/interviewer.ts';
import { ALL_KEYS as FIELD_KEYS, buildCompany as draftToCompany, type AnyKey as FieldKey, type BuildOptions } from '../src/build-company.ts';
import type { EnginePort } from '../src/engine-port.ts';
import { emptyDraft, type Lang } from '../src/types.ts';
import { fakeEngine, scripted, SECTORS_FILE } from './helpers.ts';

const O: BuildOptions = { sectors: SECTORS_FILE, today: new Date(2026, 0, 10) };
const DRAFT = { ...emptyDraft(), sector: 'food', sales: { v: 30437.5, unit: 'month' as const, quote: '30,437.5 a month' } };

/** An engine whose survival depends on known weights: the order of the questions can be worked out by hand. */
function weights(cash: number, rent: number, big = 0): EnginePort {
  const base = draftToCompany(DRAFT, O).company;
  return {
    ...fakeEngine,
    // other fields change the typical cash as well, so cash counts only when it is the only thing that moved
    survival: (c) => 0.5 + rent * Math.sign(base.rent_month - c.rent_month) - big * (c.customers.some((x) => x.id === 'c1') ? 1 : 0) +
      (c.rent_month === base.rent_month && c.payroll_month === base.payroll_month && c.other_fixed_month === base.other_fixed_month && c.owner_month === base.owner_month && c.loans.length === 0 && c.suppliers[0].cost_rate === base.suppliers[0].cost_rate ? cash * Math.sign(c.cash - base.cash) : 0),
  };
}

test('asks first the field that moves the survival most', async () => {
  const list = await effects(DRAFT, O, weights(0.10, 0.04, 0.05));
  assert.deepEqual(list.slice(0, 3).map((e) => e.key), ['cash', 'rent', 'biggest_customer']);
  assert.ok(Math.abs(list[0].points - 0.2) < 1e-9 && Math.abs(list[1].points - 0.08) < 1e-9 && Math.abs(list[2].points - 0.05) < 1e-9);
});
test('never asks what the owner already said, nor the same thing twice', async () => {
  assert.ok(!(await effects(DRAFT, O, fakeEngine)).some((e) => e.key === 'sales'));
  assert.equal((await nextField(DRAFT, O, weights(0.1, 0.04), { asked: ['cash'] }))!.key, 'rent');
  const answered = withAnswer(O, 'cash', { v: 5000, quote: '5,000' });
  assert.ok(!(await effects(DRAFT, answered, fakeEngine)).some((e) => e.key === 'cash'));
});
test('stops under two points and after six questions', async () => {
  assert.equal((await nextField(DRAFT, O, weights(0.0099, 0), { asked: [] })), null, '1.98 points are not worth a question');
  assert.equal((await nextField(DRAFT, O, weights(0.01, 0), { asked: [] }))!.key, 'cash', 'two points are');
  assert.equal((await nextField(DRAFT, O, weights(0.1, 0.1), { asked: FIELD_KEYS.slice(0, MAX_QUESTIONS) as FieldKey[] })), null);
});
test('with the fake engine a whole interview ends, and every answer reaches the Company', async () => {
  let options = O; const asked: FieldKey[] = [];
  for (let i = 0; i < 20; i++) {
    const f = (await nextField(DRAFT, options, fakeEngine, { asked }));
    if (!f) break;
    asked.push(f.key);
    options = withAnswer(options, f.key, { v: f.at[2].value, quote: 'as typed' });
  }
  assert.ok(asked.length >= 1 && asked.length <= MAX_QUESTIONS); assert.equal(new Set(asked).size, asked.length);
  assert.ok(Object.values(draftToCompany(DRAFT, options).origins).filter((o) => o.from === 'said').length >= asked.length);
});
test('the same company always gets the same questions', async () => {
  assert.deepEqual(await effects(DRAFT, O, fakeEngine), await effects(DRAFT, O, fakeEngine));
});

test('the model words the question; a bad wording gives way to the one written by hand', async () => {
  const e = weights(0.1, 0);
  const ask = async (answer: string | Error, lang: Lang = 'en') => (await nextQuestion(DRAFT, O, e, { asked: [] }, scripted(answer), lang))!;
  const good = await ask('"How much money could the bakery use today if it had to?"');
  assert.deepEqual([good.by, good.text], ['model', 'How much money could the bakery use today if it had to?']);
  assert.equal(good.why, 'This answer can move your result by 20 points.');
  for (const bad of ['Do you have around 5,000 in the bank?', 'Do you have five thousand?', 'Tell me your cash.', 'How much cash? And how much rent?', '', 'x'.repeat(400) + '?', 'Is it {{S1}}?', new Error('down')]) {
    const q = await ask(bad);
    assert.deepEqual([q.by, q.text], ['hand', QUESTIONS.en.cash], String(bad));
  }
});
test('hand-written questions exist for every field in six languages and follow the same rule', () => {
  for (const [lang, list] of Object.entries(QUESTIONS) as [Lang, Record<FieldKey, string>][]) for (const k of FIELD_KEYS) assert.ok(goodQuestion(list[k], lang), `${lang}.${k}: ${list[k]}`);
  assert.equal(Object.keys(QUESTIONS).length, 6);
});

test('answers are read by code, in the unit of the field', () => {
  const v = (t: string, unit: Parameters<typeof readAnswer>[1], lang?: Lang) => { const r = readAnswer(t, unit, 1000, lang); return r.ok ? r.answer.v : r.reason; };
  const near = (a: unknown, b: number) => assert.ok(typeof a === 'number' && Math.abs(a - b) < 1e-6 * Math.max(1, b), `${a} is not ${b}`);
  near(v('about 40k', 'money'), 40000); near(v('480,000 a year', 'money_month'), 40000); near(v('700 a week', 'money_month'), 100 * 30.4375); near(v('3 mil al mes', 'money_month'), 3000);
  near(v('a third', 'share'), 1 / 3); near(v('30', 'share'), 0.3); near(v('la mitad', 'share'), 0.5); near(v('six weeks', 'days'), 42); near(v('45', 'days'), 45); near(v('do mahine', 'days', 'hi'), 61); near(v('a tenth of what we sell', 'money_month'), 0.1 * 1000 * 30.4375);
  near(v('none', 'share'), 0); near(v('No, ninguno', 'money'), 0); near(v('nahin', 'money', 'hi'), 0); near(v('keine', 'money_month', 'de'), 0);
  assert.equal(v('no idea, a lot', 'money') === 0 || v('no idea, a lot', 'money') === 'no-number', true);
  assert.equal(v('it depends', 'money'), 'no-number'); assert.equal(v('between 300 and 500', 'money'), 'two-numbers'); assert.equal(v('130', 'share'), 'out-of-range');
  const r = readAnswer('3,000', 'money_month'); assert.ok(r.ok && r.assumedPeriod, 'per month was assumed: the screen says it');
});
