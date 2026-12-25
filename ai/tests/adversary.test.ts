import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REASONS, adversary, checkProposal, choose, describe, eventMessages, goodIdeas, ideaMessages, LABEL, parseList, RANGE_NOTE, rangeOf, readProposal, toExtraBlow, toExtraBlows, viewOf, whatAdversarySends, type Found, type Proposal } from '../src/adversary.ts';
import type { LibraryBlow } from '../src/engine-port.ts';
import { countryName, KIND_NAMES, kindOf, PLACE_NAMES, placeIn, THING_NAMES, thingsIn } from '../src/kinds.ts';
import { inside, isPlural, manyDo, namesSomebody, overlap, saysHowLong, stems, stockCause, withoutSpans } from '../src/specific.ts';
import { draftToCompany } from '../src/draft-to-company.ts';
import { noAI } from '../src/providers.ts';
import { emptyDraft } from '../src/types.ts';
import { engineOf, LIBRARY, scripted, SECTORS_FILE } from './helpers.ts';

const num = (v: number, unit: any) => ({ v, unit, quote: String(v) });
const built = draftToCompany({
  ...emptyDraft(), sector: 'food', sales: num(100000, 'month'), cash: num(30000, 'money'), customers: [{ name: 'Harbour Hotel', amount: num(35, 'percent') }, { name: 'Pier Café', amount: num(10, 'percent') }],
  suppliers: [{ name: 'North Mill', amount: num(20000, 'month') }], channels: [{ name: 'Market stall', share: num(25, 'percent') }],
}, { sectors: SECTORS_FILE, today: new Date(2026, 0, 1) });
const company = { ...built.company, name: 'Pinfold Bakery', customers: built.company.customers.map((c) => (c.crowd ? { ...c, name: 'Sixty small shops' } : c)) }, context = { ...built.context, buys: { [built.company.suppliers[0].id]: 'flour' } };
const crowd = `C${company.customers.findIndex((c) => c.crowd) + 1}`;
type E = { type: string; target?: string | null; size?: unknown; days?: unknown };
const less = (target: string | null, size: unknown = 0.4, days: unknown = 90): E => ({ type: 'demand_fall', target, size, days }), dearer: E = { type: 'input_price', target: 'S1', size: 0.2, days: 120 };
const WET = { story: 'A wet summer spoils the wheat, so S1 asks more for its flour and C1 buys fewer loaves for its breakfasts', events: [dearer, less('C1')], later: 30, month: null, why: 'Bakers remember every wet harvest' };
const WORKS = { story: 'The hotel closes its breakfast room for works, so C1 cancels its daily bread', events: [less('C1')], later: 0, month: null, why: 'Hotels renew their rooms in winter' };
const check = (x: object, c = company) => checkProposal({ ...WORKS, ...x }, c, context, LIBRARY, 'P1');
const ok = (x: object = {}, c = company) => { const p = check(x, c); assert.ok(!('reason' in p), JSON.stringify(p)); return p as Proposal; };
const reason = (x: object) => { const p = check(x); return 'reason' in p ? p.reason : `accepted: ${p.story.text}`; };
const round = (...proposals: object[]) => JSON.stringify(proposals), IDEAS = JSON.stringify(['A wet summer spoils the wheat, so S1 rations its flour and C1 gets fewer loaves']);

// ---- what is refused --------------------------------------------------------------------------------------------------

test('refuses what does not fit the engine', () => {
  assert.equal(reason({ events: [{ type: 'meteorite' }] }), 'unknown-type'); assert.equal(reason({ events: [{ type: 'rates_up', size: 0.1, days: 90 }] }), 'no-like'); assert.equal(reason({ events: [] }), 'bad-shape'); assert.equal(reason({ events: 'all' }), 'bad-shape');
  assert.equal(reason({ story: 'The breakfast room closes for works and the bread is cancelled', events: [{ type: 'customer_late', target: 'C9', size: 20, days: 60 }] }), 'no-target');
  for (const x of [null, 3, 'text', []]) assert.equal('reason' in checkProposal(x, company, context, LIBRARY, 'P1'), true);
});
test('a blow of the library with other words is not a proposal, whatever its cause', () => {
  assert.equal(reason({ story: 'A wet summer spoils the wheat, so S1 asks more for its flour', events: [dearer] }), 'in-library');
  assert.equal(reason({ story: 'The river floods the bakery and its ovens cannot be used', events: [{ type: 'premises_stop', target: null, size: 3, days: 30 }] }), 'in-library');
  assert.equal(reason({ story: 'A road closed for works keeps the bread vans away, so all the sales fall', events: [less(null, 0.2)] }), 'in-library');
  assert.equal(reason({ story: 'C1 stops ordering bread because its kitchen closes for works', events: [{ type: 'customer_lost', target: 'C1', size: 0.2, days: 365 }] }), 'in-library');
  const share = company.customers[0].share; company.customers[0].share = 0.2;                       // a smaller one may lose almost all its orders and stay inside the range
  assert.equal(reason({ events: [less('C1', 0.9, 183)] }), 'in-library', 'that customer has left'); assert.equal(reason({ events: [less('C1', 0.9, 60)] }).slice(0, 8), 'accepted'); company.customers[0].share = share;
  assert.equal(reason({ story: 'The guide of the region drops the hotel, so C1 stops buying bread and all the sales fall', events: [{ type: 'customer_lost', target: 'C1', size: 0.2, days: 365 }, less(null, 0.2)] }), 'in-library', 'the same loss is not run twice');
  assert.equal(reason({ story: 'A wet summer spoils the wheat, so flour gets dearer and nobody knows how much', events: [{ ...dearer, target: null }] }), 'no-target', 'a purchase that gets dearer is of a supplier: core cannot run it without one');
  assert.equal(ok(WET).events.length, 2, 'two listed blows that one cause brings together are not in the library');
});
test('the causes that any company has are refused, and so is a story that is not about this one', () => {
  for (const story of ['A ransomware attack stops the ovens, so C1 cancels its daily bread', 'A new owner of the hotel cuts costs, so C1 cancels its daily bread', 'The finance department of C1 reviews its bread orders and cancels them', 'A competitor opens beside the bakery, so C1 cancels its daily bread', 'Inflation keeps the guests at home, so C1 cancels its daily bread'])
    assert.equal(reason({ story }), 'common-cause', story);
  assert.equal(reason({ story: 'The river floods the street, so the premises close and all the sales fall', events: [{ type: 'premises_stop', target: null, size: 2, days: 20 }, less(null, 0.2)] }), 'not-about-it');
  assert.equal(stockCause('Un ciberataque detiene los hornos'), 'ciberataque'); assert.equal(stockCause('A wet summer spoils the wheat'), null);
});
test('the story carries no duration and no size, in digits or in words', () => {
  for (const story of ['The hotel closes its breakfast room for works that last six weeks, so C1 cancels its bread', 'The breakfast room of the hotel closes, so C1 cancels half of its bread', 'The breakfast room closes 45 days, so C1 cancels its bread', 'After months of works in its breakfast room C1 cancels its bread', 'C1 closes its breakfast room and doubles its order of nothing, so it buys less bread', 'C1 closes its breakfast room and buys 40 % less bread', 'C1 closes its breakfast room and buys {{SIZE}} less bread'])
    assert.equal(reason({ story }), 'says-figures', story);
  assert.equal(ok({ story: 'The hotel closes its breakfast room for several weeks, so C1 cancels its daily bread' }).story.text, 'The hotel closes its breakfast room, so Harbour Hotel cancels its daily bread.', 'cut when the sentence stands without it');
  for (const fine of ['every day', 'the weekly order', 'in its best month', 'that same week', 'opening hours', 'in October']) assert.equal(saysHowLong(fine), null, fine);
  for (const long of ['three-day', 'a few weeks', 'for hours of work', 'años de sequía', 'drei Wochen', 'mitad', 'a third of it', 'the whole month']) assert.ok(saysHowLong(long), long);
  assert.equal(withoutSpans('It rains for a week, and the road closes'), 'It rains, and the road closes');
  assert.equal(ok({ why: 'It happens to 3 of every 10 hotels' }).why, null); assert.equal(ok({ why: 'Works take months in old hotels' }).why, null);
});
test('the story tells what is run, no more and no less', () => {
  assert.equal(reason({ story: 'The hotel closes its breakfast room, so C1 cancels its bread and S1 stops its flour' }), 'says-more');
  assert.equal(reason({ story: 'The hotel closes its breakfast room, so C1 cancels its bread with a claim for the broken tables' }), 'says-more');
  assert.equal(reason({ story: 'The hotel paints its breakfast room and C1 likes the bread' }), 'not-told');
  const two = ok({ story: 'A wet summer spoils the wheat, so S1 asks more for its flour and C1 buys fewer loaves', events: [dearer, less('C1'), { type: 'cyberattack', target: null, size: 2, days: 9 }] });
  assert.deepEqual(two.events.map((e) => e.type), ['input_price', 'demand_fall'], 'an event that the story does not tell is not run');
  assert.equal(reason({ story: 'The hotel closes its breakfast room, so C1 cancels its bread and the bakery pays extra shifts to sell it at the door', events: [less('C1'), { type: 'staff_cost', target: null, size: 0.05, days: 30 }] }), 'says-more', 'less work does not bring extra shifts');
});
test('sales that rise, flour that gets cheaper and a customer that pays on time are not blows', () => {
  for (const story of ['Sales increase and C1 cancels nothing: every bill is paid on time', 'A fair fills the town, business is booming and C1 cancels its usual bread', 'The hotel is full, sales grow and C1 cuts nothing of its bread']) assert.equal(reason({ story }), 'opposite', story);
  assert.equal(reason({ ...WET, story: 'A good harvest makes the wheat cheaper, so S1 costs less and C1 buys fewer loaves' }), 'opposite');
});
test('no invented accusation, and no name that the model puts by itself', () => {
  for (const story of ['C1 cancels its bread after an audit finds discrepancies in its kitchen', 'C1 is under investigation for fraud and cancels its bread', 'C1 has cash flow problems and buys less bread']) assert.equal(reason({ story }), 'accuses', story);
  assert.equal((checkProposal({ ...WORKS, story: 'C1 no compra pan por una investigación de corrupción' }, company, context, LIBRARY, 'P1', 'es') as any).reason, 'accuses');
  assert.equal(reason({ story: 'C1 goes bankrupt and stops buying bread' }), 'words');
  for (const story of ['The Food Safety Authority closes the breakfast room, so C1 cancels its bread', 'The FSA closes the breakfast room, so C1 cancels its bread', 'A visit of the Bord na Gaeilge closes the breakfast room, so C1 cancels its bread']) assert.equal(reason({ story }), 'names-somebody', story);
  for (const fine of ['El Niño dries the fields', 'An Atlantic storm reaches New Zealand', 'The EU bans it in October', 'A Mycoplasma bovis zone', 'It rains in November and December']) assert.equal(namesSomebody(fine), false, fine);
});
test('a supplier only brings what it sells', () => {
  assert.equal(reason({ ...WET, story: 'A ban at the port hits the mill, so S1 cannot deliver fresh fish, asks more for it and C1 buys fewer loaves' }), 'not-about-it');
});

// ---- what is run and what is said ---------------------------------------------------------------------------------------

test('the first sentence is written by code from what is run, with both events and their distance', () => {
  const p = ok({ ...WET, story: 'Hail in October spoils the wheat, so S1 asks more for its flour and C1 buys fewer loaves for its breakfasts' });
  assert.equal(p.fact.text, 'In October, what you buy from North Mill gets 20 % dearer for 4 months, and 30 days later Harbour Hotel buys 40 % less for 3 months.');
  assert.equal(p.story.text, 'Hail in October spoils the wheat, so North Mill asks more for its flour and Harbour Hotel buys fewer loaves for its breakfasts.');
  assert.equal(p.why, 'Bakers remember every wet harvest'); assert.equal(p.story_by, 'model');
  assert.equal(ok({ ...WET, later: 0 }).fact.text, 'What you buy from North Mill gets 20 % dearer for 4 months and, at the same time, Harbour Hotel buys 40 % less for 3 months.');
  assert.equal(ok({ ...WET, month: 2, story: WET.story.replace('A wet summer', 'A wet August') }).month, 8, 'the month of the story is the one that counts'); assert.equal(ok({ ...WET, month: 10 }).month, null, 'a month that nobody reads does not tie the engine');
});
test('sizes and days are cut to the range of the library, and what is read is what is run', () => {
  const big = ok({ events: [less('C1', 0.99, 5000)] });
  assert.ok(Math.abs(big.said - 0.25 / 0.35) < 0.01 && big.size === big.said && big.size * 0.35 <= 0.25 + 1e-9, 'one customer never weighs more than the worst fall of all the sales'); assert.equal(big.duration, 183); assert.equal(big.cut, true);
  const odd = ok({ events: [less('C1', 'huge', null)] }); assert.ok(Number.isFinite(odd.size) && Number.isFinite(odd.duration));
  const p = ok({ events: [less('C1', 0.4321, 100)] }); assert.equal(p.said, 0.43); assert.equal(p.duration, 91); assert.match(p.fact.text, /43 % less for 3 months/); assert.equal(p.size, 0.43, 'its own percentage'); assert.equal(p.target, company.customers[0].id, 'the engine plays that customer, with its own days of payment');
  assert.equal(ok({ events: [less('C1', 0.4, 20)] }).duration, 20, 'a cause of a few days is not stretched');
});
test('one ward or one building takes away only a part of what a customer buys, and no cause with a story lasts more than half a year', () => {
  assert.equal(ok({ story: 'A burst pipe closes a wing of the hotel, so C1 cancels its bread', events: [less('C1', 0.6)] }).said, 0.25); assert.equal(ok({ events: [less('C1', 0.6)] }).said, 0.6);
  assert.equal(ok({ story: 'A storm damages several buildings of the town, so C1 cancels its bread', events: [less('C1', 0.6)] }).said, 0.6); assert.equal(ok({ events: [less('C1', 0.4, 300)] }).duration, 183);
});
test('A15: a claim never costs more than a month of sales, and a blow whose bad case has no size has none', () => {
  const claim: LibraryBlow = { id: 'lawsuit', type: 'lawsuit', name: 'a claim', rate: 0.1, size: { median: 5, bad: 160, max: 400 }, duration: { median: 1, bad: 1 } }, gone: LibraryBlow = { id: 'gone', type: 'customer_lost', name: 'leaves', rate: 0.1, size: { median: 0, bad: 0, max: 1 }, duration: { median: 365, bad: 365 } };
  assert.equal(rangeOf(claim).size[1], 30); assert.deepEqual(rangeOf(gone), { size: [0, 0], duration: [365, 365] });
  const p = checkProposal({ story: 'A recall of flour with stones sends the bread back, so C1 cancels its order and brings a claim', events: [{ type: 'lawsuit', target: null, size: 40, days: 1 }, less('C1')] }, company, context, [claim, ...LIBRARY], 'P1') as Proposal;
  assert.deepEqual([p.size, p.cut], [30, true]); assert.match(p.fact.text, /^A claim costs 30 days of sales/); assert.match(RANGE_NOTE, /inside the range of the library/);
});
test('the chance is the one of the library, never the one of the model', () => {
  const p = ok({ ...WET, chance: 0.99, rate: 5 }); assert.equal(p.chance, 0.15);
  assert.deepEqual(toExtraBlows(p, LIBRARY).map((b) => b.per_year), [0.3, 0.15]);
});
test('names fit in the sentence: one, many, in a building of theirs, and their own things', () => {
  const many = (story: string) => ok({ story, events: [less(crowd, 0.3)] });
  assert.equal(many(`A burst pipe closes a small ${crowd} building, so ${crowd} buys less bread`).story.text, 'A burst pipe closes a small building among the sixty small shops, so the sixty small shops buy less bread.');
  assert.match(many(`The street closes for works, so ${crowd} cancels its bread`).fact.text, /^The sixty small shops buy 30 % less/);
  assert.equal(ok({ story: 'A leak closes the kitchen of the hotel C1, so C1 cancels its bread' }).story.text, 'A leak closes the kitchen of Harbour Hotel, so Harbour Hotel cancels its bread.');
  assert.equal(reason({ story: `A leak closes the street, so the remaining ${crowd} cancel their bread`, events: [less(crowd)] }), 'words', 'a name where only a common word fits');
  assert.equal(inside('The supermarket'), 'the supermarket'); assert.equal(inside('Harbour Hotel'), 'Harbour Hotel'); assert.equal(isPlural('Seventy offices'), true); assert.equal(isPlural('The hospital group'), false);
  assert.deepEqual(['buys', 'closes', 'carries', 'has', 'is'].map(manyDo), ['buy', 'close', 'carry', 'have', 'are']);
});
test('an accepted proposal becomes one blow of the library for each event', () => {
  const p = ok(WET), [a, b] = toExtraBlows(p, LIBRARY);
  assert.deepEqual([a.type, a.target, b.type, b.target], ['input_price', company.suppliers[0].id, 'demand_fall', company.customers[0].id]); assert.equal(b.size.bad, 0.4); assert.notEqual(a.id, b.id); assert.match(a.id, /^ai_/);
  assert.equal(a.sentence, 'What you buy from North Mill gets 20 % dearer for 4 months.'); assert.equal(b.sentence, 'Harbour Hotel buys 40 % less for 3 months.'); assert.equal(b.name, 'Harbour Hotel buys less');
  assert.ok(a.size.median <= a.size.bad && a.size.bad === 0.2); assert.deepEqual(toExtraBlow(p, LIBRARY), a);
  const one = ok(); assert.equal(toExtraBlows(one, LIBRARY).length, 1); assert.equal(toExtraBlow(one, LIBRARY).sentence, one.fact.text, 'what is accepted is what was run');
});

// ---- the engine judges ---------------------------------------------------------------------------------------------------

test('both events are judged as one, and what is shown is the smallest version that is enough', async () => {
  const model = scripted(IDEAS, round(WET)), r = await adversary(company, context, engineOf(company, context), model, { rounds: 1 });
  assert.equal(r.label, LABEL); assert.equal(r.in_survival, false); assert.equal(r.rounds, 1); assert.equal(r.judged.length, 1); assert.equal(model.asked.length, 2, 'ideas first, events after');
  const f = r.found[0]; assert.ok(f.lethal && f.needed !== null, 'with this little cash it must be enough');
  assert.equal(f.alone.broke !== null, f.lethal.with.length === 0);
  if (f.needed < 1) { assert.ok(f.proposal.events[0].said < 0.2); assert.match(f.proposal.fact.text, new RegExp(`${Math.round(f.proposal.events[0].said * 100)} %`), 'the sentence says the smaller one'); }
});
test('when none leaves it without cash, only the one that came closest is given, with what was left', async () => {
  const r = await adversary({ ...company, cash: 1e9 }, context, engineOf({ ...company, cash: 1e9 }, context), scripted(IDEAS, round(WET, { ...WORKS, story: 'The harbour closes for a regatta, so C2 cancels its bread', events: [less('C2', 0.2, 20)] })), { rounds: 1 });
  assert.equal(r.reached, false); assert.equal(r.judged.length, 2); assert.equal(r.found.length, 1); assert.equal(r.found[0].proposal.events.length, 2); assert.ok(r.found[0].alone.min_room > 0); assert.equal(r.found[0].lethal, null);
});
test('a customer that buys less can lose up to all of its orders when it weighs little, and that is never told as a fall of all the sales', async () => {
  const small = { ...company, customers: company.customers.map((c, i) => (i === 0 ? { ...c, share: 0.1 } : c)) }, p = checkProposal({ ...WORKS, events: [less('C1', 1, 60)] }, small, context, LIBRARY, 'P1'); assert.ok(!('reason' in p), JSON.stringify(p)); assert.equal(p.size, 1);
  const real = engineOf(company, context), r = await adversary(company, context, { ...real, judge: (b, l, o) => { const j = real.judge(b, l, o); return { ...j, alone: { ...j.alone, ran_out: null }, with_each: [{ id: 'sales_fall', name: 'Sales fall', type: 'demand_fall', target: null, yearly: 0.5, day: 0, ran_out: 40, min_room: -1, min_room_day: 40 }] }; } }, scripted(IDEAS, round(WORKS)), { rounds: 1 });
  assert.equal(r.judged[0].lethal, null, 'a fall of all the sales beside it would be twice the same');
});
test('an idea that ends without cash brings what the engine played and what can be done about it', async () => {
  const tight = { ...company, cash: 60000 }, real = engineOf(tight, context), asked: any[] = [], measure = { protection: 'credit_line', level: 1, name: 'x', what: 'x', price: 300, got_through: true, ran_out: null, missing: 0, text: 'What there is for this: credit line agreed in advance.' };
  const go = (answer: any) => adversary(tight, context, { ...real, judge: (b, l, o) => ({ ...real.judge(b, l, o), plays: ['Harbour Hotel buys 40% less'] }), answer }, scripted(IDEAS, round(WET)), { rounds: 1 });
  const r = await go((b: any, later: number, only: string | null) => { asked.push([b, later, only]); return measure; }), f = r.found[0]; assert.ok(f.lethal); assert.equal(f.answer, measure); assert.equal(f.todo, measure.text); assert.deepEqual(f.plays, ['Harbour Hotel buys 40% less']);
  assert.deepEqual(asked[0], [toExtraBlows(f.proposal, LIBRARY), f.proposal.later, f.lethal!.with[0]?.id ?? null], 'the same idea, as it is shown, with the same partner');
  const none = await go(() => null); assert.equal(none.found[0].answer, null); assert.match(none.found[0].todo!, /Nothing in our list of protections answers this one by itself\. Take it to your accountant/);
  const rich = { ...company, cash: 1e9 }, calm = await adversary(rich, context, { ...engineOf(rich, context), answer: () => { throw new Error('nobody asks for what does not run out'); } }, scripted(IDEAS, round(WET)), { rounds: 1 }); assert.equal(calm.found[0].todo, undefined);
});
test('F25: an idea in which one effect contains the other is refused, and one that goes on afterwards is not', () => {
  const closed = (days: number, target: string | null, less_: number, later = 0, share = 1) => checkProposal({ story: `Mice in the flour store, so the premises close for cleaning and ${target ? 'C1 buys fewer loaves of bread' : 'all the sales fall'}`, events: [{ type: 'premises_stop', target: null, size: null, days }, less(target, 0.2, less_)], later, month: null, why: 'Ovens crack.' }, company, { ...context, premises_share: share }, LIBRARY, 'P1');
  const why = (p: any) => p.reason ?? 'accepted';
  assert.equal(why(closed(23, null, 23)), 'contained'); assert.equal(why(closed(23, 'C1', 20)), 'contained', 'if it is closed, nobody buys less'); assert.equal(why(closed(20, 'C1', 10, 5)), 'contained', 'later, but inside'); assert.equal(why(closed(15, 'C1', 60)), 'accepted', 'they come back slowly'); assert.equal(why(closed(20, 'C1', 20, 20)), 'accepted', 'after it opens'); assert.equal(why(closed(23, 'C1', 23, 0, 0.3)), 'accepted', 'most of the sales do not need the premises');
  assert.ok((REASONS as readonly string[]).includes('contained'));
});
test('at most three on the screen: alone before with another blow, the one that needs least on top, and three different ones', () => {
  const p = ok(), f = (id: string, needed: number, partner = false, events = p.events, order = 0): Found => ({ proposal: { ...p, id, events, order }, alone: { broke: partner ? null : 100, min_room: -1, min_room_day: 100, start: 0 }, needed, sooner: null, plays: [], lethal: { with: partner ? [{ id: 'x', name: 'x', type: 'lawsuit', target_name: null }] : [], start: 0, broke: 100, chance: 0.1 } });
  const other = (t: string) => [{ ...p.events[0], target: t, target_name: t }];
  assert.deepEqual(choose([f('a', 0.2, true, other('a')), f('b', 0.9, false, other('b')), f('c', 0.5, false, other('c')), f('d', 0.6, false, other('c')), f('e', 1, true, other('e'))]).found.map((x) => x.proposal.id), ['c', 'b', 'a'], 'd has the same events as c');
  assert.deepEqual(choose([f('a', 0.5, false, other('a'), 3), f('b', 0.5, false, other('b'), 1)]).found.map((x) => x.proposal.id), ['b', 'a'], 'with the same need, the more believable'); assert.deepEqual(choose([]), { found: [], reached: false });
});
test('a company that runs out of cash with no blow: only what brings the day closer counts', async () => {
  const poor = { ...company, payroll_month: company.payroll_month + 40000 }, r = await adversary(poor, context, engineOf(poor, context), scripted(IDEAS, round(WET)), { rounds: 1 });
  assert.ok(r.broke_without !== null); const f = r.judged[0]; assert.equal(f.needed, null); assert.equal(f.sooner, r.broke_without! - f.alone.broke!); assert.equal(!!f.lethal, f.sooner! >= 14);
});
test('a story that names a month, a season or a holiday is kept only if the worst start is in it', async () => {
  const at = (story: string, day: number, country = 'IE', c = company) => adversary({ ...c, cash: 1e9 }, { ...context, country }, engineOf({ ...c, cash: 1e9 }, context, [day]), scripted(IDEAS, round({ ...WORKS, story }), '[]'), { rounds: 2 });
  const start = (day: number) => (day - company.start_day + 365) % 365, SUMMER = 'Every summer the hotel closes its breakfast room, so C1 cancels its daily bread', OCTOBER = 'In October the hotel closes its breakfast room for works, so C1 cancels its daily bread';
  const inside = await at(SUMMER, start(190)); assert.equal(inside.judged.length, 1); const outside = await at(SUMMER, start(60)); assert.equal(outside.judged.length, 0); assert.deepEqual(outside.refused.map((r) => r.reason), ['wrong-date']);
  assert.equal((await at(SUMMER, start(60), 'NZ')).judged.length, 1, 'in New Zealand it is summer then'); assert.equal((await at(SUMMER, start(190), 'NZ')).judged.length, 0);
  const october = await at(OCTOBER, start(280)); assert.match(october.judged[0].proposal.fact.text, /^In October, /); assert.equal((await at(OCTOBER, start(250))).judged.length, 0); assert.equal((await at(WORKS.story, start(250))).judged.length, 1, 'with no time in it, any date');
  const named = { ...company, customers: company.customers.map((c) => (c.name === 'Harbour Hotel' ? { ...c, name: 'Summer Inn' } : c)) }; assert.equal((await at(WORKS.story, start(60), 'IE', named)).judged.length, 1, 'the name of a customer is not a season');
});
test('the second attempt is told that the time was the reason', async () => {
  const calm = { ...company, cash: 1e9 }, model = scripted(IDEAS, round({ ...WORKS, story: 'Every summer the hotel closes its breakfast room, so C1 cancels its daily bread' }), IDEAS, round(WORKS), '[]');
  const r = await adversary(calm, { ...context, country: 'IE' }, engineOf(calm, context, [(60 - company.start_day + 365) % 365]), model, { rounds: 2 });
  assert.match(model.asked[2].at(-1)!.content, /refused: a story of a month, a season or a holiday, when the worst moment for this business is another one/); assert.equal(r.judged.length, 1);
});
test('the dates are only those of the engine: alone, with another blow, and for how little is enough', async () => {
  const asked: (string | null | undefined)[] = [], tight = { ...company, cash: 60000 }, real = engineOf(tight, context), spy = { ...real, judge: (b: any, l: number, o?: string | null) => { asked.push(o); return real.judge(b, l, o); } };
  const r = await adversary(tight, context, spy, scripted(IDEAS, round(WET)), { rounds: 1 }), f = r.judged[0], again = real.judge(toExtraBlows(f.proposal, LIBRARY), f.proposal.later, f.lethal!.with[0]?.id ?? null), y = f.lethal!.with.length ? again.with_each[0] : again.alone;
  assert.equal(asked[0], undefined, 'first all of it'); assert.ok(asked.length > 1 && asked.slice(1).every((o) => o === (f.lethal!.with[0]?.id ?? null)), 'then only what is needed'); assert.deepEqual([f.lethal!.start, f.lethal!.broke], [y.day, y.ran_out], 'what is shown, judged once more, says the same dates');
});

test('a supplier stays away at least the days that this company needs to replace it, also when a part is enough', () => {
  const slow = { ...company, suppliers: company.suppliers.map((x) => ({ ...x, replace_days: 45 })) }, LIB = [...LIBRARY, { id: 'supplier_fails', type: 'supplier_fails' as const, name: 'a supplier fails', rate: 0.05, size: { median: 0, bad: 0, max: 0 }, duration: { median: 20, bad: 90 } }], p = checkProposal({ story: 'A fire stops the mill, so S1 cannot deliver and C1 buys fewer loaves', month: null, later: 0, events: [{ type: 'supplier_fails', target: 'S1', size: null, days: 7 }, { type: 'demand_fall', target: 'C1', size: 0.2, days: 20 }], why: 'The flour comes from one mill.' }, slow, context, LIB, 'P1');
  assert.ok(!('reason' in p), JSON.stringify(p)); assert.equal(p.events[0].duration, 45); assert.match(p.fact.text, /cannot deliver for 45 days/); assert.equal(toExtraBlows(p, LIB)[0].duration.bad, 45);
});
// ---- the rounds ------------------------------------------------------------------------------------------------------------

test('the page is told as the engine judges, and the results go back to the model without one word of its stories', async () => {
  const told: string[] = [], calm = { ...company, cash: 1e9 };
  const model = scripted(IDEAS, round({ ...WET, story: WET.story.replace('A wet summer', 'A secretive summer') }, { ...WORKS, events: [{ type: 'comet' }] }, WET), IDEAS, round({ ...WORKS, story: 'The harbour closes for a regatta, so C2 cancels its bread', events: [less('C2')] }), '[]');
  const r = await adversary(calm, context, engineOf(calm, context), model, { rounds: 3, onRound: (n) => told.push(`round ${n}`), onFound: (f, n) => told.push(`${n}:${f.proposal.id}:${f.proposal.events.length}`) });
  assert.deepEqual(told, ['round 1', '1:P1:2', 'round 2', '2:P2:1', 'round 3']); assert.deepEqual(r.refused.map((x) => x.reason), ['unknown-type', 'repeated']);
  const second = model.asked[2].at(-1)!.content; assert.match(second, /input_price on S1, size 0\.20, 122 days \+ demand_fall on C1/); assert.match(second, /it got through, with \d+ left/); assert.match(second, /refused: an event of an unknown kind; the same again/); assert.ok(!/secretive|loaves/.test(second));
  assert.match(model.asked[3].at(-1)!.content, /too mild/);
});
test('at most four rounds, each looks somewhere else, and a silent model ends it', async () => {
  let n = 0; const looks: string[] = [], rich = { ...company, cash: 1e9 };
  const many = { ...scripted(''), ask: async (m: any[]) => { const s = m.at(-1).content; if (/look first at/.test(s)) { looks.push(/look first at (.{20})/.exec(s)![1]); return IDEAS; } return round({ ...WORKS, story: `The ${['harbour', 'garden', 'kitchen', 'cellar'][n++ % 4]} closes for works, so C1 cancels its bread` }); } };
  assert.equal((await adversary(rich, context, engineOf(rich, context), many, { rounds: 99 })).rounds, 4); assert.equal(new Set(looks).size, 4);
  assert.deepEqual((await adversary(company, context, engineOf(company, context), scripted(new Error('down')))).found, []); assert.equal((await adversary(company, context, engineOf(company, context), noAI())).rounds, 0);
});
test('of the ideas, only different ones about this company reach the second step', () => {
  const vars = { lang: 'en' as const, view: viewOf(company, context, LIBRARY), round: 1, weak: { month: 2, first: 1, room: 9, blows: [] } };
  const ideas = goodIdeas(['A wet summer spoils the wheat, so S1 rations its flour', 'Wet summers spoil the wheat and S1 rations flour', 'A ransomware attack stops C1', 'The town is quiet', 7, 'C1 closes its breakfast room for works and cancels its bread'], vars);
  assert.equal(ideas.length, 2); const text = eventMessages(vars, ideas).at(-1)!.content; assert.match(text, /^- A wet summer/m); assert.match(text, /demand_fall \| customer, channel or null/); assert.ok(!/cyberattack \|/.test(text), 'the common causes are not offered');
});

// ---- what leaves the computer -----------------------------------------------------------------------------------------------

test('M04: no name and no word of the owner leaves: labels, figures, and words of our closed lists', async () => {
  const model = scripted(IDEAS, round(WET), '[]'), r = await adversary(company, context, engineOf(company, context), model, { rounds: 2 }), sent = JSON.stringify(model.asked);
  for (const n of ['Harbour', 'Pier', 'North', 'Market stall', 'Sixty', 'Pinfold']) assert.ok(!sent.includes(n), n);
  assert.match(sent, /customer C1, hotel/); assert.match(sent, /supplier S1, factory \(flour and grain\)/); assert.match(sent, /what it does or sells: bread and cakes/); assert.match(r.judged[0].proposal.story.text, /North Mill/);
  assert.equal(whatAdversarySends(company, context, engineOf(company, context)), model.asked[0][1].content, 'what the page shows is what is sent');
  const view = viewOf(company, { ...context, country: 'IE', people: 9 }, LIBRARY), text = describe(view); assert.match(text, /country: Ireland; people: 9/); assert.match(text, /best month: [A-Z][a-z]+/); assert.match(ideaMessages({ lang: 'es', view, round: 2, weak: { month: 2, first: 1, room: 9, blows: [{ type: 'customer_late', target: 'C1' }] } }).at(-1)!.content, /lowest in February, and what hurts it most is a customer pays late \(C1\)[\s\S]*Language: Spanish/);
});
test('what a business is, sells and where from come from closed lists of words, never from its name', () => {
  assert.equal(kindOf('Hôtel du Lac'), 'hotel'); assert.equal(kindOf('Supermercado Sol'), 'supermarket'); assert.equal(kindOf('Hospital San Judas'), 'hospital'); assert.equal(kindOf('Keilbus GmbH'), undefined); assert.equal(kindOf('Barnaby Ltd'), undefined);
  assert.deepEqual(thingsIn('The fruit cooperative'), ['fruit']); assert.deepEqual(thingsIn('El carnicero', 'carne de res'), ['meat']); assert.deepEqual(thingsIn('Barnaby Ltd'), []); assert.equal(placeIn('The lamp factory in Asia'), 'Asia'); assert.equal(countryName('NZ'), 'New Zealand'); assert.equal(countryName('zz'), undefined);
  assert.ok([...KIND_NAMES, ...THING_NAMES, ...PLACE_NAMES].every((k) => /^[A-Za-zé, ]+$/.test(k)));
});
test('the rules read the labels only, so the hosted function applies the same ones', () => {
  const view = viewOf(company, context, LIBRARY), t = readProposal(WET, view); assert.ok(!('reason' in t));
  assert.deepEqual(readProposal(JSON.parse(JSON.stringify(t)), view), t, 'read twice, it says the same'); assert.match((t as { story: string }).story, /S1 asks more for its flour and C1/);
});
test('lists in odd wrappings, and an answer cut by its length', () => {
  assert.equal(parseList('```json\n[{"a":1},]\n```').length, 1); assert.equal(parseList('{"proposals":[{"a":1},{"b":2}]}').length, 2); assert.deepEqual(parseList('sorry'), []); assert.deepEqual(parseList('["one","two"]'), ['one', 'two']);
  assert.deepEqual(parseList('[{"a":{"b":1}},{"c":"}{"},{"d":'), [{ a: { b: 1 } }, { c: '}{' }]);
  assert.ok(overlap(stems('Floods close the yard'), stems('The yard is closed by flooding')) > 0.9);
});
