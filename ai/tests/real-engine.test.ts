// The same library with the engine of the product. Left out when the engine is not in the folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { adversary } from '../src/adversary.ts';
import { draftToCompany, type BuildOptions } from '../src/draft-to-company.ts';
import { engineFrom, engineFromCore, libraryFor, type CoreModule, type EngineModule } from '../src/engine-adapter.ts';
import { effects } from '../src/interviewer.ts';
import { emptyDraft, type Draft } from '../src/types.ts';
import { SECTORS } from '../src/verify.ts';
import { scripted, SECTORS_FILE } from './helpers.ts';

const at = new URL('../../engine/src/index.ts', import.meta.url);
const list = new URL('../../engine/tests/fixtures/blows.json', import.meta.url), coreAt = new URL('../../core/src/index.ts', import.meta.url);
const skip = !existsSync(at) || !existsSync(list);
const specs = skip ? [] : JSON.parse(readFileSync(list, 'utf8'));
const module = skip ? null! : ((await import(at.href)) as EngineModule);
const engine = skip ? null! : engineFrom(module, specs);
const core = skip || !existsSync(coreAt) ? null : ((await import(coreAt.href)) as CoreModule);
const O: BuildOptions = { sectors: SECTORS_FILE, today: new Date(2026, 11, 23) };
const num = (v: number, unit: any) => ({ v, unit, quote: String(v) });
const FULL: Draft = {
  ...emptyDraft(), sector: 'food', sales: num(100000, 'month'), cash: num(30000, 'money'), customers: [{ name: 'Harbour Hotel', amount: num(35, 'percent'), pays_in: num(2, 'months') }],
  suppliers: [{ name: 'North Mill', amount: num(20000, 'month'), only_source: true }], loans: [{ payment: num(1500, 'month') }], line: { limit: num(10000, 'money'), drawn: num(2000, 'money') },
  channels: [{ name: 'Market stall', share: num(25, 'percent') }], key_person: { role: 'chef', replace_in: num(4, 'months') }, existing_protections: [{ id: 'credit_insurance', quote: 'x' }],
};

test('the engine accepts every Company this library builds, from the empty one to the full one', { skip }, async () => {
  for (const d of [emptyDraft(), FULL, ...SECTORS.map((sector) => ({ ...emptyDraft(), sector }))]) {
    const { company, context } = draftToCompany(d, O);
    const s = await engine.survival(company, context, { paths: 60, seed: 1 });
    assert.ok(s >= 0 && s <= 1, `${d.sector}: ${s}`);
    assert.ok(engine.blows(company, context).length > 5);
    assert.ok(Number.isFinite(engine.simulate(company, engine.blows(company, context).slice(0, 1).map((b) => b.event)).min_room));
  }
});
test('the scale of the money does not matter: an unknown sales figure does not change the days', { skip }, async () => {
  const one = draftToCompany(emptyDraft(), O), big = draftToCompany(emptyDraft(), { ...O, assume: { sales: 5e6 } });
  assert.equal(await engine.survival(one.company, one.context, { paths: 100, seed: 1 }), await engine.survival(big.company, big.context, { paths: 100, seed: 1 }));
});
test('the time to replace the key person reaches the library', { skip }, () => {
  const { context } = draftToCompany(FULL, O);
  assert.equal(libraryFor(context, specs).find((b: any) => b.type === 'key_person')!.duration.median, 122);
});
test('the interviewer ranks the fields with the real engine', { skip }, async () => {
  const list = await effects({ ...emptyDraft(), sector: 'food', sales: num(100000, 'month') }, O, engine);
  assert.ok(list[0].points > 0.02, 'something must matter');
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].points >= list[i].points);
});
test('the adversary is judged by the real engine', { skip }, async () => {
  const { company, context } = draftToCompany(FULL, O);
  const like = engine.library.find((b) => b.type === 'customer_late')!.id;
  const r = await adversary(company, context, engine, scripted(JSON.stringify([{ story: 'Harbour Hotel changes owner and pays later for {{DURATION}}', type: 'customer_late', target: 'Harbour Hotel', size: 60, duration_days: 90, like, why_plausible: 'New owners review every contract' }]), '[]'), { rounds: 2 });
  assert.equal(r.found.length, 1); assert.ok(r.found[0].lethal === null || r.found[0].lethal.broke >= 0);
});

test('with core and the real blows: every Company is accepted, asked about and attacked', { skip: skip || !core }, async () => {
  for (const d of [emptyDraft(), FULL, ...SECTORS.map((sector) => ({ ...emptyDraft(), sector }))]) {
    const { company, context } = draftToCompany(d, O);
    const port = engineFromCore(core!, module, company, context);
    const s = await port.survival(company, context, { paths: 60, seed: 1 });
    assert.ok(s >= 0 && s <= 1); assert.ok(port.library.length > 3);
    for (const b of port.blows(company, context)) assert.ok(Number.isFinite(port.simulate(company, [b.event], context).min_room), b.id);
  }
  const { company, context } = draftToCompany(FULL, O);
  const port = engineFromCore(core!, module, company, context);
  assert.ok((await effects(FULL, O, port)).length > 3);
  const like = port.library.find((b) => b.type === 'customer_late')!.id;
  const r = await adversary(company, context, port, scripted(JSON.stringify([{ story: 'Harbour Hotel changes owner and pays later', type: 'customer_late', target: 'Harbour Hotel', size: 60, duration_days: 90, like, why_plausible: 'New owners review every contract' }]), '[]'), { rounds: 1 });
  assert.equal(r.found.length, 1);
});
