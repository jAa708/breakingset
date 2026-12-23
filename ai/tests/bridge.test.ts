// The letter for the bridge: who can be asked, with which facts, in six languages, and what it never says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { advise, byHand, FACT_MEANING } from '../src/adviser.ts';
import { bridgeLetters, bridgeSaid, dateIn, type BridgeCase } from '../src/bridge.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { EVENT_TYPES } from '../src/engine-port.ts';
import { LETTERS_OF_BRIDGE } from '../src/letters.ts';
import { noAI } from '../src/providers.ts';
import type { Lang } from '../src/types.ts';
import { scripted } from './helpers.ts';

const LANGS: Lang[] = ['en', 'es', 'pt', 'fr', 'de', 'hi'];
const company = { name: 'Pinfold', currency: 'GBP', revenue_per_day: 10000, customers: [{ id: 'h', name: 'Harbour Hotel', share: 0.3, pays_in_days: 60, crowd: false }, { id: 'all', name: 'Other customers', share: 0.7, pays_in_days: 10, crowd: true }], suppliers: [{ id: 'm', name: 'North Mill', cost_rate: 0.2 }, { id: 'p', name: 'Pack', cost_rate: 0.05 }] };
const bridge = { amount: 62000, days: 93, from_date: '1 March', to_date: '2 June', text: 'A bridge of £62,000 from 1 March to 2 June: 93 days. Agree it before, with the bank, with a large supplier or with the customer that owes you.' };
const library: BridgeCase['library'] = [{ type: 'customer_late', target: 'h' }, { type: 'credit_cut', target: null }, { type: 'premises_stop', target: null }, { type: 'input_price', target: 'm' }, { type: 'demand_fall', target: null, made_of: [{ type: 'input_price', target: 'p' }, { type: 'demand_fall', target: null }] }];
const letters = (blows: number[], more: Partial<BridgeCase> = {}) => bridgeLetters({ bridge, blows, library, company, ...more }), value = (l: { facts: { id: string; value: string }[] }, id: string) => l.facts.find((f) => f.id === id)?.value;

test('the facts are those of the bridge of core, and nothing is offered without one', () => {
  const [bank] = letters([0, 1]); assert.deepEqual(bank.facts.map((f) => [f.id, f.value]), [['COMPANY', 'Pinfold'], ['BRIDGE', '£62,000'], ['BRIDGE_DAYS', '93'], ['BRIDGE_FROM', '1 March'], ['BRIDGE_TO', '2 June'], ['TESTED', 'customer_late+credit_cut'], ['BACK', 'late']]);
  assert.deepEqual(letters([0], { bridge: null }), []); assert.equal(value(letters([4])[0], 'TESTED'), 'input_price+demand_fall', 'a blow made of two says both'); assert.equal(value(letters([])[0], 'TESTED'), 'season', 'the hole of a normal year');
  assert.equal(value(letters([2], { bridge: { ...bridge, text: bridge.text + ' It counts on cutting costs on 30 May all the same.' } })[0], 'BRIDGE_CUTS'), '30 May'); assert.equal(value(letters([2])[0], 'BACK'), 'stop'); assert.equal(value(letters([0], { company: { ...company, currency: 'PLN' } })[0], 'BRIDGE'), 'PLN 62,000');
  for (const l of letters([0, 1])) for (const f of l.facts) assert.ok(FACT_MEANING[f.id], f.id);
});
test('the bank always; the customer that owes and the supplier only when they can cover it', () => {
  const who = (blows: number[], more: Partial<BridgeCase> = {}) => letters(blows, more).map((l) => `${l.task} ${l.to}`);
  assert.deepEqual(who([0, 1]), ['bridge_bank null', 'bridge_supplier North Mill', 'bridge_customer Harbour Hotel']); assert.deepEqual(who([1]), ['bridge_bank null', 'bridge_supplier North Mill'], 'nobody pays late in that year');
  assert.deepEqual(who([2]), ['bridge_bank null'], 'with the premises closed there is nothing to buy'); assert.deepEqual(who([3]), ['bridge_bank null'], 'a supplier that gets dearer is not the one to ask');
  assert.deepEqual(who([0], { bridge: { ...bridge, amount: 5e6 } }), ['bridge_bank null'], 'neither of them is large enough');
});
test('each letter asks, and says the amount, the days, what went wrong, what pays it back and what can be shown, in six languages', async () => {
  for (const lang of LANGS) for (const l of letters([0, 1])) {
    const a = await advise(l.task, l.facts, noAI(), lang), at = `${lang}.${l.task}`; assert.equal(a.by, 'hand', at);
    for (const x of ['£62,000', '93', dateIn('1 March', lang), dateIn('2 June', lang), bridgeSaid({ id: 'TESTED', text: '', value: 'customer_late+credit_cut' }, lang), 'Pinfold', ...(l.to ? [l.to] : [])]) assert.ok(a.text.includes(x), `${at}: ${x}`);
    if (l.task !== 'bridge_customer') assert.ok(a.text.includes(bridgeSaid({ id: 'BACK', text: '', value: 'late' }, lang)), `${at} says what pays it back`);
    assert.match(a.text, /simulation|simulación|simulação|Simulation|सिमुलेशन/, at); assert.match(a.text, /day by day|día por día|dia a dia|jour par jour|Tag für Tag|हर दिन/, at); assert.match(a.text, /\?/, at);
    assert.ok(!/customer_late|credit_cut|\+|[{}~]/.test(a.text), at); assert.deepEqual(forbiddenClaims(a.text, lang), [], at);
  }
});
test('it never says that the company is about to run out of cash', () => {
  const all = LANGS.flatMap((lang) => (['bridge_bank', 'bridge_customer', 'bridge_supplier'] as const).flatMap((t) => LETTERS_OF_BRIDGE[lang][t])).join('\n') + LANGS.flatMap((lang) => [...EVENT_TYPES, 'season'].map((t) => bridgeSaid({ id: 'TESTED', text: '', value: t }, lang))).join('\n');
  assert.ok(!/runs? out|running out|out of (?:cash|money)|short of|shortage|trouble|insolv|bankrupt|urgent|sin (?:caja|dinero)|quedar\w* sin|falta de (?:caja|dinheiro|liquidez)|sem (?:caixa|dinheiro)|à court|manque|trésorerie|geldnot|zahlungsunf|knapp|ausgeh|खत्म|तंगी/i.test(all)); assert.ok(!/\d/.test(all), 'every figure is a fact');
});
test('every kind of blow has its words, and dates are said as each language says them', () => {
  for (const lang of LANGS) for (const t of [...EVENT_TYPES, 'season']) { const s = bridgeSaid({ id: 'TESTED', text: '', value: t }, lang); assert.notEqual(s, t); assert.ok(s.length > 5); }
  assert.deepEqual(LANGS.map((l) => dateIn('1 March', l)), ['1 March', '1 de marzo', '1 de março', '1er mars', '1. März', '1 मार्च']); assert.equal(dateIn('soon', 'es'), 'soon');
  assert.equal(bridgeSaid({ id: 'TESTED', text: '', value: 'customer_late+credit_cut' }, 'de'), 'Ein großer Kunde zahlt spät und der heutige Kreditrahmen steht nicht zur Verfügung');
  assert.equal(bridgeSaid({ id: 'TESTED', text: '', value: 'something else' }, 'es'), 'something else');
});
test('a customer that is only described is not greeted by a name, and the greeting is in the language of the letter', async () => {
  const [, , l] = letters([0, 1]), facts = l.facts.map((f) => (f.id === 'CUSTOMER' ? { ...f, value: 'The hospital group' } : f));
  assert.match((await advise('bridge_customer', facts, noAI(), 'en')).text, /^Dear Sir or Madam,/); assert.match((await advise('bridge_customer', facts, noAI(), 'hi')).text, /^महोदय/); assert.match(byHand('bridge_supplier', [], 'fr').text, /^Madame, Monsieur,/);
});
test('a model may write one paragraph, without a figure, and it gets no fact of the company', async () => {
  const [bank] = letters([0, 1]), reason = 'In a trade like ours the wages leave before the invoices are collected, so money within reach lets the work go on without a pause.', m = scripted(reason), a = await advise('bridge_bank', bank.facts, m, 'en', undefined, 'professional services');
  assert.equal(a.by, 'model'); assert.equal(a.paragraph, reason); assert.ok(a.text.includes(reason) && a.text.includes('£62,000')); const sent = JSON.stringify(m.asked); for (const x of ['62,000', 'Pinfold', '1 March', 'customer_late']) assert.ok(!sent.includes(x), x);
  assert.equal((await advise('bridge_bank', bank.facts, scripted('We need two more months of cash.'), 'en')).by, 'hand');
});
const here = new URL('../../core/src/index.ts', import.meta.url), skip = existsSync(here) ? false : 'core is not in this copy';
test('with the real core: the office cleaning, its amount, its days, and the day on which costs are cut in the others', { skip }, async () => {
  const core: any = await import(here.href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href);
  const of = (file: string) => { const e = EXAMPLES.find((x: any) => x.file === file), r = core.runNow(e.company, e.context, { sales, parts: ['blows'], focus: e.about.focus }), set = r.blows.sets[r.blows.main]; return { set, r, all: bridgeLetters({ bridge: set.bridge, blows: set.blows, library: r.library, company: r.company }) }; };
  const { set, r, all } = of('cleaning.json'), bank = all[0]; assert.deepEqual(all.map((l) => [l.task, l.to]), [['bridge_bank', null], ['bridge_customer', 'The hospital group']]);
  assert.deepEqual(['BRIDGE_DAYS', 'BRIDGE_FROM', 'BRIDGE_TO'].map((id) => value(bank, id)), [String(set.bridge.days), set.bridge.from_date, set.bridge.to_date]); assert.equal(value(bank, 'BRIDGE'), core.facts(r).find((f: any) => f.id === 'BRIDGE').value, 'written as core writes it'); assert.ok(set.bridge.text.includes(value(bank, 'BRIDGE')));
  const cut = of('restaurant.json'); assert.ok(/cutting costs on/.test(cut.set.bridge.text)); assert.ok(cut.set.bridge.text.includes(`cutting costs on ${value(cut.all[0], 'BRIDGE_CUTS')} `)); assert.deepEqual(of('transport.json').all, [], 'a hole that does not close has no bridge');
});
