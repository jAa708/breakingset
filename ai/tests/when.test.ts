// When a story happens: months, seasons and holidays in the six languages, in both halves of the world, and the dates of the engine beside them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { adversary, toExtraBlows } from '../src/adversary.ts';
import { fallsIn, monthOfStory, timesIn, type Year } from '../src/when.ts';

const NORTH: Year = { country: 'IE', season: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], start_day: 0, low: 2 }, SOUTH: Year = { ...NORTH, country: 'NZ' };
const day = (m: number, d: number) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + d - 1;
/** [story, a day on which it can start, a day on which it cannot] */
const CASES: [string, Year, number, number][] = [
  ['A hurricane floods the market in October', NORTH, day(10, 5), day(3, 1)], ['A hurricane floods the market in late September', NORTH, day(9, 20), day(9, 2)], ['An ice storm in early January', NORTH, day(1, 5), day(1, 25)], ['Orders stay low from August to October', NORTH, day(9, 10), day(11, 10)], ['Orders fall just before the December peak', NORTH, day(11, 1), day(12, 20)],
  ['The street closes for summer works', NORTH, day(7, 1), day(2, 20)], ['The street closes for summer works', SOUTH, day(1, 15), day(7, 1)], ['A late frost in spring kills the blossom', NORTH, day(4, 1), day(9, 1)], ['A spring frost kills the blossom', SOUTH, day(10, 1), day(4, 1)], ['This fall the readers stay at home', NORTH, day(10, 1), day(3, 1)], ['Swimming-season tests stop', SOUTH, day(1, 10), day(5, 1)], ['The monsoon floods the road', { ...NORTH, country: 'IN' }, day(7, 1), day(1, 10)],
  ['The Christmas orders are cancelled', NORTH, day(12, 1), day(6, 1)], ['The hotel empties after Christmas', NORTH, day(1, 20), day(12, 1)], ['A strike hits the Easter weekend', NORTH, day(4, 1), day(8, 1)], ['Black Friday brings the wrong lamps', NORTH, day(11, 25), day(5, 1)], ['The holiday rush never starts', NORTH, day(12, 10), day(3, 1)],
  ['It loses its best month', NORTH, day(12, 10), day(6, 1)], ['It falls when its cash is lowest', NORTH, day(2, 10), day(6, 1)],
  ['En verano la calle se cierra por obras', NORTH, day(7, 1), day(2, 1)], ['En verano la calle se cierra por obras', { ...NORTH, country: 'CL' }, day(1, 10), day(7, 1)], ['Una helada en octubre mata la flor', NORTH, day(10, 5), day(3, 1)], ['Los pedidos de Navidad se cancelan', NORTH, day(12, 1), day(6, 1)], ['El hotel cierra en Semana Santa', NORTH, day(4, 1), day(8, 1)], ['Cae justo antes de diciembre', NORTH, day(11, 10), day(12, 10)],
  ['No verão a rua fecha para obras', { ...NORTH, country: 'BR' }, day(1, 10), day(7, 1)], ['Uma geada em outubro mata a flor', NORTH, day(10, 5), day(3, 1)], ['As encomendas de Natal param', NORTH, day(12, 1), day(6, 1)], ['A feira fecha no inverno', NORTH, day(1, 20), day(7, 1)],
  ['En été la rue ferme pour travaux', NORTH, day(7, 1), day(2, 1)], ['Un gel en octobre tue les fleurs', NORTH, day(10, 5), day(3, 1)], ["Les commandes de Noël s'arrêtent", NORTH, day(12, 1), day(6, 1)], ['Une tempête en hiver coupe la route', NORTH, day(1, 20), day(7, 1)],
  ['Im Sommer wird die Straße gesperrt', NORTH, day(7, 1), day(2, 1)], ['Ein Frost im Oktober tötet die Blüten', NORTH, day(10, 5), day(3, 1)], ['Das Weihnachtsgeschäft fällt aus', NORTH, day(12, 1), day(6, 1)], ['Ein Spätherbst ohne Gäste', NORTH, day(11, 1), day(4, 1)], ['Die Ware fehlt vor Weihnachten', NORTH, day(10, 20), day(12, 20)],
  ['गर्मियों में सड़क बंद हो जाती है', NORTH, day(7, 1), day(1, 10)], ['अक्टूबर में पाला फूल मार देता है', NORTH, day(10, 5), day(3, 1)], ['दिवाली के ऑर्डर रुक जाते हैं', { ...NORTH, country: 'IN' }, day(11, 1), day(5, 1)], ['मानसून में सड़क डूब जाती है', { ...NORTH, country: 'IN' }, day(7, 1), day(1, 10)],
];
for (const [story, year, yes, no] of CASES) test(`«${story}» (${year.country})`, () => { assert.equal(fallsIn(story, yes, year), true, 'in it'); assert.equal(fallsIn(story, no, year), false, 'out of it'); });

test('words that are not a time let any date through', () => {
  for (const t of ['All the sales fall and the ovens stop', 'It may close, and the march of the workers blocks the street', 'La rue a été fermée', 'A cold snap freezes the pipes', 'A strike halts the port', 'El mercado no puede entregar', 'Die Miete steigt', 'Several readers leave', 'The second supplier closes']) assert.equal(timesIn(t, NORTH), null, t);
});
test('the day is counted from the start of the year of the engine, and without a country a season can be of either half', () => {
  assert.equal(fallsIn('It rains in October', 100, { ...NORTH, start_day: day(7, 1) }), true); assert.equal(fallsIn('It rains in October', 100, NORTH), false); assert.equal(fallsIn('It snows in January', 200, { ...NORTH, start_day: day(7, 1) }), true, 'over the new year');
  const unknown = { ...NORTH, country: undefined }; assert.equal(fallsIn('A wet summer', day(7, 1), unknown), true); assert.equal(fallsIn('A wet summer', day(1, 10), unknown), true); assert.equal(fallsIn('A wet summer', day(4, 25), unknown), false); assert.equal(fallsIn('A wet summer', day(7, 1), { ...unknown, currency: 'NZD' }), false, 'the currency says which half');
});
test('the sentence of the engine says a month only when the story names that one and no other time', () => { assert.equal(monthOfStory('Hail in October', NORTH), 10); assert.equal(monthOfStory('Hail in late October', NORTH), 10); for (const t of ['Hail in October and November', 'Hail before October', 'A summer that ends in October', 'Hail']) assert.equal(monthOfStory(t, NORTH), null, t); });

// ---- with the real core -----------------------------------------------------------------------------------------------------

const here = new URL('../../core/src/index.ts', import.meta.url), kept = new URL('../../web/recorded.json', import.meta.url), skip = existsSync(here) && existsSync(kept) ? false : 'core or the recordings are not in this copy';
test('the recorded ideas of the six examples: the date on the screen is the one of the year that the page plays after accepting', { skip }, async () => {
  const core: any = await import(here.href), { EXAMPLES, sales }: any = await import(new URL('../../core/tests/helpers.ts', import.meta.url).href), recorded = JSON.parse(readFileSync(kept, 'utf8')).examples; let compared = 0;
  for (const e of EXAMPLES) {
    const texts: string[] = recorded[e.file.replace('.json', '')]?.adversary ?? [], context = { channels: [], in_place: [], ...e.context }, port = core.portFromCore(e.company, context, sales); let k = 0;
    const r = await adversary(e.company, context, port, { id: 'recorded', where: 'this-computer', says: '', ask: async () => { if (k >= texts.length) throw new Error('no more'); return texts[k++]; } });
    const year: Year = { country: context.country, currency: e.company.currency, season: e.company.season, start_day: e.company.start_day };
    for (const f of r.judged) assert.ok(fallsIn(f.proposal.told, f.lethal?.start ?? f.alone.start, { ...year, low: undefined }) || /cash/.test(f.proposal.told), `${e.file} ${f.proposal.told}`);
    for (const f of r.found) if (f.lethal && f.sooner === null) {
      const blow = core.oneBlow(toExtraBlows(f.proposal, port.library), f.proposal.later, f.proposal.fact.text), played = core.runNow(e.company, e.context, { sales, parts: ['blows'], extra_blows: [blow] });
      const me = played.library.findIndex((b: any) => b.id === blow.id), mate = f.lethal.with[0] ? played.library.findIndex((b: any) => b.key === f.lethal!.with[0].id) : null, set = played.blows.sets.find((s: any) => s.blows.includes(me) && (mate === null ? s.blows.length === 1 : s.blows.length === 2 && s.blows.includes(mate)));
      assert.ok(set, `${e.file}: the triangle has that set`); assert.equal(set.ran_out, f.lethal.broke, `${e.file}: ${f.proposal.fact.text}`); assert.equal(set.ran_out_date, core.dateOf(e.company.start_day, f.lethal.broke));
      for (const x of f.proposal.events) if (x.type === 'supplier_fails') { const s = e.company.suppliers.find((q: any) => q.id === x.target); assert.ok(x.duration >= s.replace_days && f.proposal.fact.text.includes(x.duration >= 60 ? `${Math.round(x.duration / 30.4375)} months` : `${x.duration} days`), `${e.file}: the days without deliveries are the ones that are played: ${f.proposal.fact.text}`); } assert.equal(set.events.find((x: any) => x.blow === me).day, f.lethal.start); compared++;
      assert.ok(f.todo && f.todo.length > 30 && f.plays.length === f.proposal.events.length, `${e.file}: what was played, and something to do about it`); if (f.answer) assert.equal(f.answer.got_through, f.answer.ran_out === null);
    }
  }
  assert.ok(compared >= 4, String(compared));
});
