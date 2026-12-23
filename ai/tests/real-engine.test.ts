// The same library with core and the engine of the product. Left out when they are not in the folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { adversary } from '../src/adversary.ts';
import { ALL_KEYS, buildCompany, NEW_KEYS, type BuildOptions } from '../src/build-company.ts';
import { engineFromCore, type CoreModule } from '../src/engine-adapter.ts';
import { effects, withAnswer } from '../src/interviewer.ts';
import { emptyDraft, type Draft } from '../src/types.ts';
import { SECTORS } from '../src/verify.ts';
import { scripted, SECTORS_FILE } from './helpers.ts';

const at = new URL('../../core/src/index.ts', import.meta.url), skip = !existsSync(at);
const core: any = skip ? null : await import(at.href);
const O: BuildOptions = { currency: 'NZD', sectors: SECTORS_FILE, today: new Date(2026, 11, 23) };
const num = (v: number, unit: any) => ({ v, unit, quote: String(v) });
const FULL: Draft = {
  ...emptyDraft(), sector: 'food', sales: num(100000, 'month'), cash: num(30000, 'money'), customers: [{ name: 'Harbour Hotel', amount: num(35, 'percent'), pays_in: num(2, 'months') }],
  suppliers: [{ name: 'North Mill', amount: num(20000, 'month'), only_source: true }], loans: [{ payment: num(1500, 'month') }], line: { limit: num(10000, 'money') },
  channels: [{ name: 'Market stall', share: num(25, 'percent') }], key_person: { role: 'chef', replace_in: num(4, 'months') }, existing_protections: [{ id: 'credit_insurance', quote: 'x' }],
};
const portOf = (d: Draft, o: BuildOptions = O) => { const { company, context } = buildCompany(d, o); return { company, context, port: core.portFromCore(company, context) }; };

test('core accepts every company this library builds, from the empty one to the full one', { skip }, async () => {
  for (const d of [emptyDraft(), FULL, ...SECTORS.map((sector) => ({ ...emptyDraft(), sector }))]) {
    const { company, context, port } = portOf(d), s = await port.survival(company, context, { paths: 60, seed: 1 });
    assert.ok(s >= 0 && s <= 1, d.sector); assert.ok(port.library.length > 3);
    for (const b of port.blows(company, context)) assert.ok(Number.isFinite(port.simulate(company, [b.event], context).min_room), b.id);
  }
});
test('M29: there is one referee: the adapter gives the answers of the port of core, blow by blow, in the examples', { skip }, () => {
  const folder = new URL('../../data/examples/', import.meta.url);
  let n = 0;
  for (const f of readdirSync(folder).filter((x) => x.endsWith('.json') && x !== 'index.json')) {
    const { company, context } = JSON.parse(readFileSync(new URL(f, folder), 'utf8')), x = { channels: [], in_place: [], ...context };
    const a = engineFromCore(core as CoreModule, null, company, x), b = core.portFromCore(company, x);
    for (const e of b.blows(company, x)) { assert.deepEqual(a.simulate(company, [e.event], x), b.simulate(company, [e.event], x), `${f} ${e.id}`); n++; }
  }
  assert.ok(n > 40, String(n));
  assert.ok(!/simulate\(|buildBlows|stress\(/.test(readFileSync(new URL('../src/engine-adapter.ts', import.meta.url), 'utf8')), 'no way of its own to run a blow');
});
test('the scale of the money does not matter: an unknown sales figure does not change the days', { skip }, async () => {
  const one = portOf(emptyDraft()), big = portOf(emptyDraft(), { ...O, assume: { sales: 5e6 } });
  const [a, b] = [await one.port.survival(one.company, one.context, { paths: 100, seed: 1 }), await big.port.survival(big.company, big.context, { paths: 100, seed: 1 })];
  assert.ok(Math.abs(a - b) <= 0.02, `${a} and ${b}`);
});
test('C6: the interviewer weighs the new inputs with the real engine, and their answers reach it', { skip }, async () => {
  const { port } = portOf(FULL), list = await effects(FULL, O, port), keys = list.map((e) => e.key);
  for (const k of NEW_KEYS) assert.ok(keys.includes(k), k);
  assert.ok(list.some((e) => (NEW_KEYS as readonly string[]).includes(e.key) && e.points > 0), 'at least one of them moves the result');
  let o = O;
  for (const [k, v] of [['tax_year', 24000], ['taxes_owed', 15000], ['stock_days', 40], ['payroll_with_customer', 0.3], ['line_drawn', 4000], ['equipment_year', 12000]] as const) o = withAnswer(o, k, { v, quote: String(v) });
  const { company, context, port: p } = portOf(FULL, o), r = core.runNow(company, context, { parts: ['average'] });
  assert.equal(r.company.tax_month, 2000); assert.equal(r.context.taxes_owed, 15000); assert.equal(r.company.suppliers[0].stock_days, 40); assert.equal(r.company.customers[0].payroll_share, 0.3); assert.equal(r.company.line.drawn, 4000); assert.equal(r.context.equipment_year, 12000);
  assert.ok(!r.filled.some((f: any) => ['tax_month', 'context.taxes_owed', 'context.equipment_year'].includes(f.field)), 'core does not fill what was answered');
  assert.ok(Number.isFinite(await p.survival(company, context, { paths: 50, seed: 1 }))); assert.ok(ALL_KEYS.length === new Set(ALL_KEYS).size);
});
test('the adversary is judged by the port of core: its sizes are not cut a second time', { skip }, async () => {
  const { company, context, port } = portOf(FULL);
  for (const b of port.library) {
    const target = b.type.startsWith('customer') ? 'Harbour Hotel' : ['supplier_fails', 'input_price'].includes(b.type) ? 'North Mill' : b.type === 'channel_closed' ? 'Market stall' : null;
    const r = await adversary(company, context, port, scripted(JSON.stringify([{ type: b.type, target, size: 1e6, duration_days: 1e6, like: b.id, story: 'Something happens in the town' }])), { rounds: 1 });
    if (r.found.length === 0) continue;
    const p = r.found[0].proposal, tried = port.tryBlow({ type: p.type, target: p.target, size: p.size, duration: p.duration, share: 0.1 });
    assert.equal(tried.cut, false, `${b.id}: ${p.size} for ${p.duration} days`); assert.equal(tried.note, 'Size and days proposed by the AI, inside the range of the library.');
  }
});
