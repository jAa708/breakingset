import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adversary, checkProposal, LABEL, parseList, RANGE_NOTE, rangeOf, toExtraBlow, type Proposal } from '../src/adversary.ts';
import type { LibraryBlow } from '../src/engine-port.ts';
import { KIND_NAMES, kindOf } from '../src/kinds.ts';
import { draftToCompany } from '../src/draft-to-company.ts';
import { noAI } from '../src/providers.ts';
import { emptyDraft } from '../src/types.ts';
import { fakeEngine, LIBRARY, scripted, SECTORS_FILE } from './helpers.ts';

const num = (v: number, unit: any) => ({ v, unit, quote: String(v) });
const { company, context } = draftToCompany({
  ...emptyDraft(), sector: 'food', sales: num(100000, 'month'), cash: num(30000, 'money'), customers: [{ name: 'Harbour Hotel', amount: num(35, 'percent') }, { name: 'Pier Café', amount: num(10, 'percent') }],
  suppliers: [{ name: 'North Mill', amount: num(20000, 'month') }], channels: [{ name: 'Market stall', share: num(25, 'percent') }],
}, { sectors: SECTORS_FILE, today: new Date(2026, 0, 1) });
const base = { story: 'Harbour Hotel closes for {{DURATION}} for works', type: 'customer_lost', target: 'Harbour Hotel', size: 0.3, duration_days: 365, like: 'customer_lost', why_plausible: 'Hotels close for works in winter' };
const check = (x: object) => checkProposal({ ...base, ...x }, company, context, LIBRARY, 'P1');
const ok = (x: object) => { const p = check(x); assert.ok(!('reason' in p), JSON.stringify(p)); return p as Proposal; };
const reason = (x: object) => { const p = check(x); return 'reason' in p ? p.reason : 'accepted'; };

test('refuses what does not fit the engine or the library', () => {
  assert.equal(reason({ type: 'meteorite' }), 'unknown-type'); assert.equal(reason({ like: undefined }), 'no-like'); assert.equal(reason({ like: 'invented' }), 'no-like');
  assert.equal(reason({ like: 'cyberattack' }), 'like-of-another-type'); assert.equal(reason({ target: 'Grand Palace' }), 'no-target'); assert.equal(reason({ target: null }), 'no-target');
  assert.equal(reason({ target: 'Other customers' }), 'no-target', 'the crowd does not leave in one day');
  for (const x of [null, 3, 'text', []]) assert.equal('reason' in checkProposal(x, company, context, LIBRARY, 'P1'), true);
});
test('size and duration are cut to the range of the library blow', () => {
  const big = ok({ type: 'demand_fall', like: 'demand_fall', target: 'whatever', size: 0.99, duration_days: 5000 });
  assert.deepEqual([big.size, big.duration, big.cut, big.target], [0.25, 270, true, null], 'the case one in ten, not the worst one ever seen');
  const tiny = ok({ type: 'demand_fall', like: 'demand_fall', target: null, size: 0.0001, duration_days: 0 });
  assert.ok(tiny.size >= rangeOf(LIBRARY[5]).size[0] && tiny.duration >= 1);
  const odd = ok({ type: 'demand_fall', like: 'demand_fall', target: null, size: 'huge', duration_days: null });
  assert.ok(Number.isFinite(odd.size) && odd.size <= 0.25 && Number.isFinite(odd.duration));
});
test('the chance is the one of the library, never the one of the model', () => {
  const p = ok({ chance: 0.99, rate: 5 } as object);
  assert.equal(p.chance, 0.1); assert.equal(toExtraBlow(p, LIBRARY).per_year, p.chance, 'H08: the same chance in both forms');
});
test('the story cannot carry a figure of the model: it is replaced by one written by code', () => {
  assert.deepEqual([ok({}).story_by, ok({}).story.text], ['model', 'Harbour Hotel closes for 12 months for works']);
  for (const story of ['Harbour Hotel closes for four months', 'Harbour Hotel leaves, a loss of 35 %', 'It loses half of its guests', '{{MONEY}} are lost', '', 7]) {
    const p = ok({ story });
    assert.equal(p.story_by, 'code', String(story)); assert.ok(!/four|35|half|MONEY/.test(p.story.text));
  }
  assert.equal(ok({ why_plausible: 'It happens to 3 of every 10 hotels' }).why, null);
});
test('no invented accusation about a named customer reaches the screen', () => {
  for (const story of ['Harbour Hotel delays payments after an audit finds discrepancies', 'Harbour Hotel is under investigation for fraud', 'Harbour Hotel has cash flow problems and stops buying', 'Harbour Hotel goes bankrupt', 'Harbour Hotel no compra por una investigación de corrupción'])
    assert.equal(ok({ story }).story.text, 'Harbour Hotel stops buying.', story);
  assert.equal(ok({ type: 'demand_fall', like: 'demand_fall', target: null, story: 'The whole trade is under investigation' }).story_by, 'model', 'without a name it accuses nobody');
});
test('a customer that cuts its orders weighs what it buys, and units are not written twice', () => {
  const p = ok({ type: 'demand_fall', like: 'demand_fall', size: 0.2, duration_days: 90, story: 'Harbour Hotel cuts its orders by {{SIZE}} percent for {{DURATION}} days' });
  assert.ok(Math.abs(p.size - 0.2 * 0.35) < 1e-12); assert.equal(p.target, null); assert.equal(p.story.text, 'Harbour Hotel cuts its orders by 20 % for 3 months');
  assert.equal(ok({ type: 'customer_late', like: 'customer_late', size: 45, duration_days: 90, story: 'Harbour Hotel pays {{SIZE}} later' }).story.text, 'Harbour Hotel pays 45 days later');
  assert.equal(ok({ type: 'cyberattack', like: 'cyberattack', target: null, size: 1, duration_days: 5, story: 'The till is attacked, at a cost of {{SIZE}} of sales' }).story.text, 'The till is attacked, at a cost of 1 day of sales');
});
test('the engine judges alone and in pairs, and the result goes back to the model', async () => {
  const model = scripted(JSON.stringify([{ ...base, target: 'Pier Café', story: 'Pier Café changes owner and stops buying' }, { ...base, type: 'comet' }]), JSON.stringify([base, { ...base, target: 'Pier Café' }]), '[]');
  const r = await adversary(company, context, fakeEngine, model, { rounds: 3 });
  assert.equal(r.label, LABEL); assert.equal(r.in_survival, false); assert.equal(r.rounds, 3);
  assert.match(model.asked[1].at(-1)!.content, /Results of round 1/); assert.match(model.asked[1].at(-1)!.content, /refused \(unknown-type\)/);
  assert.ok(r.refused.some((x) => x.reason === 'repeated'), 'the same blow twice is not news');
  for (const f of r.found) {
    if (!f.lethal) continue;
    assert.ok(f.lethal.with.length <= 1); if (f.lethal.with.length === 1) assert.equal(f.alone.broke, null, 'a pair counts only if the proposal alone does not do it');
    assert.ok(f.lethal.chance <= f.proposal.chance);
  }
  assert.ok(r.found.some((f) => f.lethal), 'with this little cash something must bring it down');
});
test('the page is told as the engine judges: each round, and each proposal in it', async () => {
  const told: string[] = [];
  const calm = { ...company, cash: 1e9 };
  const model = scripted(JSON.stringify([{ ...base, target: 'Pier Café', story: 'Pier Café changes owner and stops buying' }, { ...base, type: 'comet' }, base]), JSON.stringify([{ ...base, type: 'demand_fall', like: 'demand_fall', target: null, story: 'A quiet season' }]), '[]');
  const r = await adversary(calm, context, fakeEngine, model, { rounds: 3, onRound: (n) => told.push(`round ${n}`), onFound: (f, n) => told.push(`${n}:${f.proposal.id}:${f.proposal.type}`) });
  assert.deepEqual(told, ['round 1', '1:P1:customer_lost', '1:P2:customer_lost', 'round 2', '2:P3:demand_fall', 'round 3']);
  assert.deepEqual(r.found.map((f) => f.proposal.id).sort(), ['P1', 'P2', 'P3'], 'every one told is in the result');
});
test('what the model is told is made of figures and names, never of the words of an earlier answer', async () => {
  const model = scripted(JSON.stringify([{ ...base, story: 'Harbour Hotel SECRET STORY stops buying', why_plausible: 'SECRET REASON of the model' }, { ...base, type: 'SECRET TYPE' }]), '[]');
  await adversary({ ...company, cash: 1e9 }, context, fakeEngine, model, { rounds: 2 });
  assert.ok(!model.asked[1].at(-1)!.content.includes('SECRET'));
});
test('at most four rounds, and a silent model ends it', async () => {
  let n = 0;
  const many = { ...scripted(''), ask: async () => JSON.stringify([{ ...base, type: 'demand_fall', like: 'demand_fall', target: null, size: 0.05 + 0.001 * n++, story: 'A quiet season' }]) };
  const rich = { ...company, cash: 1e9 };
  assert.equal((await adversary(rich, context, fakeEngine, many, { rounds: 99 })).rounds, 4);
  assert.deepEqual((await adversary(company, context, fakeEngine, scripted(new Error('down')))).found, []);
  assert.equal((await adversary(company, context, fakeEngine, noAI())).rounds, 0);
});
test('an accepted proposal becomes a blow like the one it resembles', () => {
  const b = toExtraBlow(ok({ size: 0.5 }), LIBRARY);
  assert.equal(b.per_year, 0.1); assert.equal(b.name, 'Harbour Hotel stops buying'); assert.equal(b.size.bad, 0.5); assert.ok(b.size.median <= b.size.bad); assert.match(b.id, /^ai_/);
});
test('lists in odd wrappings', () => {
  assert.equal(parseList('```json\n[{"a":1},]\n```').length, 1); assert.equal(parseList('{"proposals":[{"a":1},{"b":2}]}').length, 2); assert.deepEqual(parseList('sorry'), []);
});

// ---- after the reviews --------------------------------------------------------------------------------------------------

test('A15: a claim never costs more than a month of sales, and a blow whose bad case has no size has none', () => {
  const claim: LibraryBlow = { id: 'lawsuit', type: 'lawsuit', name: 'a claim', rate: 0.1, size: { median: 5, bad: 160, max: 400 }, duration: { median: 1, bad: 1 } }, gone: LibraryBlow = { id: 'gone', type: 'customer_lost', name: 'leaves', rate: 0.1, size: { median: 0, bad: 0, max: 1 }, duration: { median: 365, bad: 365 } };
  assert.equal(rangeOf(claim).size[1], 30); assert.deepEqual(rangeOf(gone).size, [0, 0]);
  const p = checkProposal({ type: 'lawsuit', like: 'lawsuit', size: 40, duration_days: 1, story: 'A buyer claims for one warm load' }, company, context, [claim], 'P1') as Proposal;
  assert.deepEqual([p.size, p.cut], [30, true]); assert.match(p.fact.text, /30 days of sales/); assert.match(RANGE_NOTE, /inside the range of the library/);
});
test('M14: a story that tells the opposite of its event is replaced, and what the engine runs is always said by code', () => {
  for (const story of ['Sales increase and every bill is paid on time.', 'Business is booming this season', 'Las ventas aumentan este año', 'As vendas crescem muito', 'Les ventes augmentent', 'Der Umsatz steigt weiter']) {
    const p = ok({ type: 'demand_fall', like: 'demand_fall', target: null, size: 0.2, duration_days: 90, story }); assert.equal(p.story_by, 'code', story); assert.equal(p.story.text, 'Sales fall by 20 % for 3 months.');
  }
  const p = ok({ type: 'demand_fall', like: 'demand_fall', target: null, size: 0.2, duration_days: 90, story: 'A new road takes the visitors to the next town' });
  assert.equal(p.story_by, 'model'); assert.equal(p.fact.text, 'Sales fall by 20 % for 3 months.'); assert.equal(toExtraBlow(p, LIBRARY).sentence, p.fact.text, 'what is accepted is what was run');
  assert.equal(ok({ type: 'input_price', like: 'input_price', target: 'North Mill', size: 0.2, story: 'Flour gets cheaper after a good harvest' }).story_by, 'code');
  assert.equal(ok({ type: 'input_price', like: 'input_price', target: 'North Mill', size: 0.2, story: 'Grain prices rise after a poor harvest' }).story_by, 'model');
});
test('M04: no name leaves the computer: labels go out, and code puts the names back', async () => {
  const model = scripted(JSON.stringify([{ story: '{{TARGET}} closes for {{DURATION}} for works', type: 'customer_lost', target: 'C1', size: 0.1, duration_days: 365, like: 'customer_lost', why_plausible: 'Hotels close for works in winter' }, { story: 'C2 changes its opening hours and buys less', type: 'demand_fall', target: 'C2', size: 0.2, duration_days: 60, like: 'demand_fall' }]), '[]');
  const r = await adversary(company, context, fakeEngine, model, { rounds: 2 });
  const sent = JSON.stringify(model.asked);
  for (const n of ['Harbour', 'Pier', 'North Mill', 'Market stall']) assert.ok(!sent.includes(n), n);
  assert.match(sent, /customer C1, hotel/); assert.match(sent, /customer_lost on C1/, 'the results also speak in labels');
  const texts = r.found.map((f) => f.proposal.story.text); assert.ok(texts.includes('Harbour Hotel closes for 12 months for works')); assert.ok(texts.includes('Pier Café changes its opening hours and buys less'));
  assert.equal(ok({ story: 'C9 closes and nobody knows why' }).story_by, 'code', 'a label that is not the one of the proposal is not shown');
});
test('the kind of a business comes from a closed list of words, never from its name', () => {
  assert.equal(kindOf('Hôtel du Lac'), 'hotel'); assert.equal(kindOf('Supermercado Sol'), 'supermarket'); assert.equal(kindOf('Hospital San Judas'), 'hospital or clinic'); assert.equal(kindOf('Keilbus GmbH'), undefined); assert.equal(kindOf('Barnaby Ltd'), undefined);
  assert.ok(KIND_NAMES.every((k) => /^[a-zé ]+$/.test(k)));
});
