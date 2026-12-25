import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atDays, causeMessages, causes, NOT_CHECKED, pairsOf, whatCauseSends, type Provider } from '../src/index.ts';
import { goodQuestion } from '../src/cause.ts';
import { forbiddenClaims } from '../src/claims.ts';
import { readProposal, toExtraBlows, viewOf } from '../src/adversary.ts';

const R = '../../core/', core: any = await import(R + 'src/index.ts'), { EXAMPLES, sales }: any = await import(R + 'tests/helpers.ts');
const world = (id: string) => {
  const e = EXAMPLES.find((x: any) => x.file === id + '.json'), context = { channels: [], in_place: [], ...e.context }, focus = e.about?.focus ? { focus: e.about.focus } : {};
  return { company: e.company, context, port: core.portFromCore(e.company, context, sales, focus), from: core.runNow(e.company, context, { sales, years: 200, parts: ['average', 'years', 'blows'], ...focus }) };
};
const haulier = world('transport'), cleaner = world('cleaning');
const asked: string[] = [];
const says = (...answers: unknown[]): Provider => { let n = 0; asked.length = 0; return { id: 'script', where: 'this-computer', says: '', ask: async (m) => { asked.push(m[1].content); return JSON.stringify(answers[Math.min(n++, answers.length - 1)]); } }; };
const run = (w: typeof haulier, options: object, ...answers: unknown[]) => causes(w.company, w.context, w.port, w.from, says(...answers), options);
const pairOf = (w: typeof haulier, ...on: string[]) => pairsOf(w.from, w.company, w.context).find((p) => on.every((x) => p.blows.some((b) => `${b.type}${b.target ? ':' + b.target : ''}` === x)))!.id;
const both = pairOf(haulier, 'customer_lost:C1', 'customer_lost:C2'), late = pairOf(cleaner, 'customer_late:C1', 'credit_cut'), stop = (days = 180, size = 1) => ['C1', 'C2'].map((target) => ({ type: 'demand_fall', target, size, days }));
const CERT = { pair: both, cause: 'The cold-chain certificate of the trucks is suspended after an audit, so C1 and C2 stop ordering chilled loads until it is renewed', events: stop(), later: 0, why: 'Buyers of chilled food load only with carriers that hold it', question: 'Do C1 and C2 both ask for that certificate?' };
const OLD = { pair: late, cause: 'C1 pays late after a change in how it approves work orders, so the bank lends nothing on invoices that old', events: [{ type: 'customer_late', target: 'C1', size: 40, days: 180 }, { type: 'credit_cut', target: null, size: 0, days: 365 }], later: 14, why: 'The line is lent against invoices that are not too old', question: 'Does your bank lend against the invoices of C1?' };

test('one certificate stops both customers: the engine says from how many days it is fatal, on which day and how much is missing', async () => {
  const out = await run(haulier, {}, [CERT]), c = out.causes[0];
  assert.deepEqual([out.causes.length, out.refused.length, out.in_survival, c.fatal, c.source], [1, 0, false, true, null]);
  assert.deepEqual(c.least, { days: 114, late: false }); assert.equal(core.dateOf(haulier.company.start_day, c.year.broke), '27 October'); assert.equal(Math.round(c.year.missing!), 34435); assert.equal(c.proposal.later, 0);
  // one day less and it gets through; with any more it does not. Played by hand and not by the search
  const lasts = (n: number) => haulier.port.judge(toExtraBlows(c.proposal, haulier.port.library).map((b: any) => ({ ...b, duration: { median: n, bad: n } })), 0, null).alone.ran_out;
  assert.equal(lasts(113), null); for (let n = 114; n <= c.longest; n++) assert.notEqual(lasts(n), null, String(n));
  assert.equal(c.proposal.fact.text, 'The supermarket buys nothing for 114 days and, at the same time, the fruit cooperative buys nothing for 114 days.'); assert.match(c.proposal.story.text, /the supermarket and the fruit cooperative stop ordering/);
  assert.equal(c.question, 'Do the supermarket and the fruit cooperative both ask for that certificate?'); assert.match(c.help!.text, /credit line/); assert.equal(NOT_CHECKED, 'not checked');
});
test('an invoice paid too late for the bank: the days counted are the days of delay', async () => {
  const c = (await run(cleaner, {}, [OLD])).causes[0]; assert.deepEqual([c.fatal, c.least], [true, { days: 46, late: true }]); assert.equal(core.dateOf(cleaner.company.start_day, c.year.broke), '1 March');
});
test('the days can be moved, and the engine is asked again', async () => {
  const c = (await run(haulier, {}, [CERT])).causes[0], play = (n: number) => { const p = atDays(c, n); return haulier.port.judge(toExtraBlows(p, haulier.port.library), p.later, null).alone.ran_out; };
  assert.equal(c.longest, 183); assert.equal(play(113), null); assert.notEqual(play(114), null); assert.deepEqual([atDays(c, 9999).events[0].duration, atDays(c, -5).events[0].duration], [183, 1]);
  const k = (await run(cleaner, {}, [OLD])).causes[0]; assert.equal(atDays(k, 20).events[0].size, 20); assert.equal(atDays(k, 20).events[1].duration, k.proposal.events[1].duration);
});
test('what the engine gets through is told, and it is not among the causes', async () => {
  const pair = pairOf(haulier, 'supplier_fails:S2', 'customer_late:C1');
  const out = await run(haulier, {}, [{ ...CERT, pair, cause: 'The depot road floods, so S2 cannot repair the trucks and C1 holds back its invoices for the loads that spoiled', events: [{ type: 'supplier_fails', target: 'S2', size: 0, days: 60 }, { type: 'customer_late', target: 'C1', size: 12, days: 60 }] }]);
  assert.deepEqual([out.causes.length, out.judged.length, out.judged[0].fatal, out.judged[0].least], [0, 1, false, null]);
});
const why = async (w: typeof haulier, x: object) => { const out = await run(w, {}, [x]); return out.refused[0]?.reason ?? 'accepted'; };
test('the four exceptions, and only there', async () => {
  const audit = 'after an audit', view = viewOf(haulier.company, haulier.context, haulier.port.library);
  assert.equal(await why(haulier, CERT), 'accepted');
  assert.equal(await why(haulier, { ...CERT, cause: 'An audit of the chilled trucks goes badly, so C1 and C2 stop ordering loads until they are repaired' }), 'accuses');                        // no paper: an audit of somebody
  assert.equal(await why(haulier, { ...CERT, cause: `The cold-chain certificate is suspended ${audit} finds fraud, so C1 and C2 stop ordering chilled loads` }), 'accuses');
  assert.equal(await why(cleaner, OLD), 'accepted');
  assert.equal(await why(cleaner, { ...OLD, cause: 'The finance department of C1 approves work orders on paper again, so C1 pays late and the bank lends nothing on invoices that old' }), 'accepted');
  assert.equal(await why(cleaner, { ...OLD, cause: 'C1 pays late after a change in how it approves work orders, so the bank gets nervous and cuts the credit line' }), 'common-cause');                  // no old invoice: a bank as in any business
  assert.equal(await why(cleaner, { ...OLD, pair: pairOf(cleaner, 'demand_fall', 'credit_cut'), cause: 'Office tenants give up floors, so C3 cut their cleaning visits and the bank cuts the credit line as smaller invoices replace larger ones', events: [{ type: 'demand_fall', target: 'C3', size: 0.3, days: 180 }, OLD.events[1]] }), 'common-cause');      // invoices, and none of them old
  // the third: a minimum wage that the law raises, when the pair has the wages in it
  const pair = pairOf(cleaner, 'demand_fall', 'staff_cost'), LAW = { pair, cause: 'The legal minimum wage jumps, so the wages of the cleaners rise and C3 cut their cleaning visits to keep their budgets', events: [{ type: 'staff_cost', target: null, size: 0.1, days: 365 }, { type: 'demand_fall', target: 'C3', size: 0.25, days: 365 }], later: 0, why: 'Cleaning is almost all wages', question: null };
  assert.equal(await why(cleaner, LAW), 'accepted'); assert.equal((await run(cleaner, {}, [LAW])).judged[0].legal_wage, true); assert.equal((await run(cleaner, {}, [OLD])).judged[0].legal_wage, false);
  assert.equal(await why(cleaner, { ...LAW, cause: 'A wage agreement lifts the minimum wage of the trade, so the wages of the cleaners rise and C3 cut their cleaning visits' }), 'common-cause');
  assert.equal(await why(cleaner, { ...LAW, pair: late, cause: 'The minimum wage jumps, so C1 pays late and the bank lends nothing on invoices that old', events: OLD.events }), 'common-cause');
  // the fourth: a bank that lends on the invoices, when there are fewer of them, and only said so
  const FEW = { pair: pairOf(cleaner, 'demand_fall', 'credit_cut'), cause: 'A burst water main empties the office district, so C3 cut their cleaning visits and the bank, which lends on the invoices, lends less because there are fewer of them', events: [{ type: 'demand_fall', target: 'C3', size: 0.3, days: 180 }, OLD.events[1]], later: 0, why: 'What it lends follows what is invoiced', question: 'Does your credit line depend on your invoices?' };
  assert.equal(await why(cleaner, FEW), 'accepted'); assert.equal((await run(cleaner, {}, [FEW])).judged[0].question, 'Does your credit line depend on your invoices?'); assert.equal(await why(cleaner, { ...FEW, cause: 'A burst water main empties the office district, so C3 cut their cleaning visits and the bank cuts the credit line' }), 'common-cause');
  // for the adversary nothing changes
  for (const [w, x, reason] of [[haulier, CERT, 'accuses'], [cleaner, OLD, 'common-cause']] as const) { const p: any = readProposal({ ...x, story: x.cause }, w === haulier ? view : viewOf(w.company, w.context, w.port.library), 'en'); assert.equal(p.reason, reason); }
});
test('it is refused: another pair, other places, one event alone, figures, names, a common cause, a copy', async () => {
  assert.equal(await why(haulier, { ...CERT, pair: 'P99' }), 'no-pair'); assert.equal(await why(haulier, { ...CERT, pair: pairOf(haulier, 'input_price:S1', 'supplier_fails:S2') }), 'not-the-pair');
  assert.equal(await why(haulier, { ...CERT, cause: 'The cold-chain certificate of the trucks is suspended, so C1 stops ordering chilled loads until it is renewed' }), 'not-told');
  assert.equal(await why(haulier, { ...CERT, cause: 'The cold-chain certificate of the trucks lapses, so C1 and C2 stop ordering chilled loads for 3 months' }), 'says-figures');
  assert.equal(await why(haulier, { ...CERT, cause: 'The BRCGS certificate of the trucks lapses, so C1 and C2 stop ordering chilled loads until it is renewed' }), 'names-somebody');
  assert.equal(await why(haulier, { ...CERT, cause: 'A recession empties the shelves of chilled food, so C1 and C2 stop ordering refrigerated loads' }), 'common-cause');
  const twice = await run(haulier, {}, [CERT, { ...CERT, cause: 'The cold-chain certificate of the trucks lapses, so C1 and C2 stop ordering chilled loads until it is renewed' }]); assert.deepEqual([twice.judged.length, twice.refused.map((r) => r.reason)], [1, ['repeated']]);
  for (const bad of [null, 3, 'x', { pair: both }, { pair: both, cause: 5, events: 'no' }]) assert.equal((await run(haulier, {}, [bad])).judged.length, 0);
});
test('orders that go to somebody else are orders that stop, and the blows of a pair may lie near each other', async () => {
  assert.equal(await why(haulier, { ...CERT, cause: 'A new rule asks for a temperature logger on every pallet, so C1 and C2 both move their volume to carriers that already have them' }), 'accepted');
  const x = { pair: pairOf(haulier, 'demand_fall', 'customer_lost:C1'), cause: 'A frost burns the orchards and the salad fields, so C1 stops ordering chilled loads and all the sales of the season fall', events: [{ type: 'demand_fall', target: 'C1', size: 1, days: 180 }, { type: 'demand_fall', target: null, size: 0.3, days: 180 }], later: 0, why: 'All of them move the same harvest', question: null };
  assert.equal(await why(haulier, x), 'accepted');
});
test('turns: the next question carries what the engine said, or only what was said', async () => {
  const other = { ...CERT, pair: pairOf(haulier, 'customer_lost:C1', 'premises_stop'), cause: 'Ammonia leaks from the cold store of the depot, so the depot closes and C1 stops ordering chilled loads', events: [{ type: 'premises_stop', target: null, size: 0, days: 60 }, { type: 'demand_fall', target: 'C1', size: 1, days: 90 }] };
  const out = await run(haulier, { turns: 2 }, [CERT, { ...CERT, pair: 'P99' }], [other]); assert.deepEqual([out.turns, out.judged.map((c) => c.turn)], [2, [1, 2]]);
  assert.match(asked[1], /it leaves the business without cash, from 114 days/); assert.match(asked[1], /a cause of a pair that is not in the list/); assert.doesNotMatch(asked[1], /supermarket and the fruit/i);
  await run(haulier, { turns: 2, feedback: false }, [CERT], [other]); assert.doesNotMatch(asked[1], /114|played by the engine/); assert.match(asked[1], /cold-chain certificate/);
  assert.equal((await run(haulier, { turns: 9 }, [CERT])).turns, 3);
});
test('no figure of the model is played or shown: only whether a customer stops or buys less', async () => {
  const said = async (size: number, days: number, later: number) => { const c = (await run(haulier, {}, [{ ...CERT, events: stop(days, size), later }])).judged[0]; return JSON.stringify([c.proposal.events, c.proposal.later, c.proposal.fact.text, c.least, c.year]); };
  assert.equal(await said(1, 20, 0), await said(0.8, 365, 77)); assert.notEqual(await said(1, 20, 0), await said(0.4, 20, 0)); assert.equal(await said(0.4, 20, 0), await said(0.2, 99, 5));
  // the same with an invoice that waits, alone or beside another blow that has its days
  const other = async (w: typeof haulier, x: any, size: number, days: number) => { const c = (await run(w, {}, [{ ...x, events: x.events.map((e: any) => (e.type === 'customer_late' ? { ...e, size, days } : { ...e, days })) }])).judged[0]; return JSON.stringify([c.proposal.events, c.proposal.fact.text, c.least, c.year]); };
  assert.equal(await other(cleaner, OLD, 12, 30), await other(cleaner, OLD, 47, 365));
  const road = { ...CERT, pair: pairOf(haulier, 'supplier_fails:S2', 'customer_late:C1'), cause: 'The depot road floods, so S2 cannot repair the trucks and C1 holds back its invoices for the loads that spoiled', events: [{ type: 'supplier_fails', target: 'S2', size: 0, days: 60 }, { type: 'customer_late', target: 'C1', size: 12, days: 60 }] };
  assert.equal(await other(haulier, road, 12, 20), await other(haulier, road, 40, 200));
});
test('a customer that goes bust is not said to leave: that pair is not asked about', () => {
  const only = (key: string) => ({ ...cleaner.from, blows: { sets: cleaner.from.blows.sets.filter((s: any) => s.blows.some((i: number) => cleaner.from.library[i].key.startsWith(key))) } });
  assert.ok(only('customer_fails').blows.sets.length > 0); assert.deepEqual(pairsOf(only('customer_fails') as any, cleaner.company, cleaner.context), []); assert.ok(pairsOf(only('late_payment') as any, cleaner.company, cleaner.context).length > 0);
});
test('a longer blow is not always worse: from the days that are said, none gets through', async () => {
  const w = world('restaurant'), pair = pairOf(w, 'demand_fall', 'lawsuit'), x = { pair, cause: 'Shellfish of the market makes many guests ill, so a claim arrives and the guests stay away', events: [{ type: 'lawsuit', target: null, size: 20, days: 1 }, { type: 'demand_fall', target: null, size: 0.25, days: 180 }], later: 0, why: 'One bad batch brings both', question: null };
  const c = (await run(w, {}, [x])).judged[0], play = (n: number) => { const p = atDays(c, n); return w.port.judge(toExtraBlows(p, w.port.library), p.later, null).alone.ran_out; };
  if (c.least) { assert.equal(play(c.least.days - 1), null); for (let n = c.least.days; n <= c.longest; n++) assert.notEqual(play(n), null, String(n)); } else assert.equal(play(c.longest), null);
});
test('a company without a pair is not asked about', async () => { for (const id of ['bookshop', 'laboratory']) { const out = await run(world(id), {}, [CERT]); assert.deepEqual([out.pairs, out.turns, asked.length], [[], 0, 0], id); } });
test('what leaves the page has no name of the company, of a customer or of a supplier', () => {
  for (const id of ['transport', 'cleaning', 'restaurant', 'seller']) {
    const w = world(id), text = whatCauseSends(w.company, w.context, w.port, w.from), pairs = pairsOf(w.from, w.company, w.context); assert.ok(pairs.length > 0 && pairs.length <= 12, id);
    for (const name of [w.company.name, ...[...w.company.customers, ...w.company.suppliers, ...w.context.channels].map((x: any) => x.name)]) if (name.length > 6 && !/^(?:The |A )?(?:supermarket|guests|butcher|market)/i.test(name)) assert.ok(!text.includes(name), `${id}: ${name}`);
    assert.equal(causeMessages({ view: viewOf(w.company, w.context, w.port.library), pairs, turn: 1 })[1].carries?.join(), 'company');
  }
});
test('the question to the owner is a question, about its own pair', () => {
  assert.equal(goodQuestion('Do C1 and C2 both ask for that certificate?', ['C1', 'C2']), 'Do C1 and C2 both ask for that certificate?');
  assert.equal(goodQuestion('When the minimum wage goes up, do C1, C2 and C3 accept a higher price?', [null, null]), null);
  const most = 'Do the loads of C1 and most of your other trips cross the same bridge?'; assert.equal(goodQuestion(most, ['C1']), most);
  for (const bad of ['Do C1 and C3 both ask for it, and why?', 'You will go bankrupt', 'Would you fail within 90 days without C1?', 'Is C1 in debt with the bank these days?', 5, '']) assert.equal(goodQuestion(bad, ['C1', 'C2']), null, String(bad));
});
test('a recorded answer finds its pairs again, whatever their order', async () => {
  const first = await run(haulier, {}, [CERT]), turned = { ...haulier.from, blows: { ...haulier.from.blows, sets: [...haulier.from.blows.sets].reverse() } }, there = { ...haulier, from: turned };
  const lost = await run(there, {}, [CERT]), found = await run(there, { pairs: first.pairs }, [CERT]);
  assert.notEqual(lost.refused[0]?.reason, undefined); assert.deepEqual([found.causes[0].least, found.causes[0].pair.names.toSorted()], [first.causes[0].least, first.causes[0].pair.names.toSorted()]);
  // the same pair, no longer fatal: it falls out, and its answer with it
  const gone = { ...haulier.from, blows: { ...haulier.from.blows, sets: haulier.from.blows.sets.filter((s: any) => !s.blows.every((i: number) => haulier.from.library[i].type === 'customer_lost')) } };
  assert.deepEqual((await run({ ...haulier, from: gone }, { pairs: first.pairs }, [CERT])).refused.map((r) => r.reason), ['no-pair']);
});
test('what is bought is not who sells it, and a name that only says what it is takes its article', async () => {
  const w = structuredClone(haulier.company); w.suppliers.find((s: any) => /workshop/i.test(s.name)).name = 'Truck spare parts'; w.customers[0].name = 'Supermarket';
  const x = { ...CERT, pair: pairOf(haulier, 'customer_lost:C1', 'supplier_fails:S2'), cause: 'The road to the depot is washed away, so S2 cannot deliver and C1 stops ordering chilled loads until it opens', events: [{ type: 'supplier_fails', target: 'S2', size: 0, days: 100 }, { type: 'demand_fall', target: 'C1', size: 1, days: 100 }], question: 'Do S2 and C1 use the same road?' };
  const c = (await causes(w, haulier.context, haulier.port, haulier.from, says([x]))).judged[0]; assert.equal(c.proposal.story.text, 'The road to the depot is washed away, so the supplier of truck spare parts cannot deliver and the supermarket stops ordering chilled loads until it opens.'); assert.equal(c.question, 'Do the supplier of truck spare parts and the supermarket use the same road?');
});
test('a source is of its own cause and of no other', async () => {
  const source = { standing: 'rule' as const, title: 'T', url: 'https://example.org/a', says: 'S' }, k = { cause: 'The cold-chain certificate of the trucks', model: 'M', source };
  const c = (await run(haulier, { known: [k] }, [CERT])).causes[0]; assert.deepEqual([c.source, c.model], [source, 'M']); const d = (await run(haulier, { known: [{ ...k, cause: 'The ammonia' }] }, [CERT])).causes[0]; assert.deepEqual([d.source, d.model], [null, null]);
});
test('no text of this file breaks the claims', async () => { for (const [w, x] of [[haulier, CERT], [cleaner, OLD]] as const) for (const c of (await run(w, {}, [x])).causes) for (const t of [c.proposal.fact.text, c.proposal.story.text, c.question, c.why ?? '']) assert.deepEqual(forbiddenClaims(t, 'en'), [], t); });
test('what the page shows is still fatal on the engine of today, with its model and its public page, in whatever order the pairs come', async () => {
  const recorded = JSON.parse(readFileSync(new URL('../../evidence/cause/recorded.json', import.meta.url), 'utf8')), shown: string[] = [];
  for (const [id, x] of Object.entries<any>(recorded)) {
    const w = world(id), from = { ...w.from, blows: w.from.blows && { ...w.from.blows, sets: [...w.from.blows.sets].reverse() } }, replay: Provider = { id: 'recorded', where: 'this-computer', says: '', ask: async () => x.answers[0] };
    if (x.answers.length === 0) { assert.ok(x.none || (x.nothing_to_ask && x.pairs.length === 0), id); continue; }
    const out = await causes(w.company, w.context, w.port, from, replay, { pairs: x.pairs, known: x.known }); assert.deepEqual([out.refused.length, out.judged.length, out.causes.length], [0, x.counts.shown, x.counts.shown], id);
    for (const c of out.causes) {
      assert.ok(c.fatal && c.year.broke !== null && c.source && /^https:/.test(c.source.url) && /^(?:Claude Opus 5\.6|GPT-6\.3 Astra)$/.test(c.model!), c.proposal.told); shown.push(`${id} ${c.least?.days}${c.least?.late ? ' late' : ''} ${core.dateOf(w.company.start_day, c.year.broke!)}`);
      for (const t of [c.proposal.story.text, c.proposal.fact.text, c.question, c.why ?? '', c.source.says, c.source.lasted ?? '', c.source.but ?? '']) assert.deepEqual(forbiddenClaims(t, 'en'), [], t);
    }
  }
  assert.deepEqual(shown, ['transport 113 27 October', 'transport 114 27 October', 'cleaning 46 late 1 March', 'cleaning 122 29 June', 'seller 68 4 October']);
});
