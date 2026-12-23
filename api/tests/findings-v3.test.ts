// The second blind review of the code: the findings of the hosted function, 51 to 57. Each test failed before its correction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, type Env } from '../src/handler.ts';
import { admit, Counter, counterStore, memoryStore, redisStore, settle, type Limits, type Store } from '../src/limits.ts';

const PAGE = 'https://page.example', LIMITS: Limits = { visitorMinute: 99, visitorDay: 5, day: 1, total: 1, money: 5 };
const paid = (more: Env = {}): Env => ({ MODEL_URL: 'https://model.example/v1', MODEL_NAME: 'small', MODEL_KEY: 'sk-secret', ALLOWED_ORIGINS: PAGE, PRICE_IN: '1', PRICE_OUT: '2', BUDGET_USD: '5', ...more });
const ask = (body: object, store: Store, reply: object = {}, env = paid(), content = '{}') => handle(new Request('https://x/', { method: 'POST', body: JSON.stringify(body), headers: { origin: PAGE, 'content-type': 'application/json' } }), env, { address: '192.0.2.1', store, near: memoryStore(), fetch: async () => Response.json({ choices: [{ message: { content } }], ...reply }) });
const READ = { job: 'read', vars: { input: '<owner_text>\nCash 500\n</owner_text>' } };
const spent = (s: Store, key = 'spent') => s.add(key, 0, 1e9);
/** The object of Cloudflare with a storage that takes its time. */
function cloud(): { store: Store; kept: Map<string, any>; one: Counter } {
  const kept = new Map<string, any>(), slow = <T>(v: T) => new Promise<T>((ok) => setTimeout(() => ok(v), 1));
  const one = new Counter({ storage: { get: (k) => slow(kept.get(k)), put: async (k, v) => { await slow(0); kept.set(k, structuredClone(v)); }, delete: async (k) => kept.delete(k), list: async () => new Map(kept) } });
  return { kept, one, store: counterStore({ idFromName: (n) => n, get: () => ({ fetch: (u, i) => one.fetch(new Request(u, i)) }) }) };
}
/** Redis over HTTP, with what each command gives back. */
function redis(odd: (command: any[], normal: unknown) => unknown = (_c, r) => r) {
  const db = new Map<string, number | string>(), sent: any[][] = [];
  const store = redisStore('https://db.example', 'tok', async (_u, i) => Response.json((JSON.parse(String(i.body)) as any[][]).map((c) => {
    sent.push(c); const [op, k, v] = c;
    const r = op === 'INCRBY' ? (db.set(k, Number(db.get(k) ?? 0) + v), db.get(k)) : op === 'SET' ? (db.has(k) ? null : (db.set(k, v), 'OK')) : op === 'GET' ? db.get(k) ?? null : 1;
    return { result: odd(c, r) };
  })));
  return { store, db, sent };
}

test('51: a request that is refused books nothing of anybody, in the three stores', async () => {
  for (const [name, store] of [['memory', memoryStore()], ['Cloudflare', cloud().store], ['Redis', redis().store]] as [string, Store][]) {
    const go = (who: string, cost: number, l = LIMITS) => admit(who, cost, l, store, memoryStore(), Date.now);
    assert.equal(await go('192.0.2.1', 6), 'limit-money', name); assert.equal(await spent(store, 'total'), 0, name); assert.equal(await spent(store), 0, name);
    assert.equal(await go('192.0.2.2', 1), 'ok', `${name}: another visitor still has its place`); assert.equal(await go('192.0.2.3', 1), 'limit-day', name); assert.deepEqual([await spent(store, 'total'), await spent(store)], [1, 1], name);
    assert.equal(await go('192.0.2.4', 1, { ...LIMITS, day: 9 }), 'limit-total', name); assert.equal(await go('192.0.2.4', 1, { ...LIMITS, day: 2, total: 9 }), 'ok', `${name}: the refused ones did not use up the day`);
  }
});
test('51: twenty at the same instant with five places: five get in and what is booked is theirs', async () => {
  for (const store of [memoryStore(), cloud().store]) {
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => admit(`198.51.100.${i}`, 1, { ...LIMITS, day: 99, total: 99 }, store, memoryStore(), Date.now)));
    assert.equal(all.filter((v) => v === 'ok').length, 5); assert.deepEqual([await spent(store), await spent(store, 'total')], [5, 5]);
  }
  let left = 2; const base = memoryStore(), breaks: Store = { once: base.once, add: async (k, n, s) => { if (n > 0 && left-- === 0) throw new Error('down'); return base.add(k, n, s); } };
  assert.equal(await admit('192.0.2.1', 1, LIMITS, breaks, memoryStore(), Date.now), 'unsure'); assert.equal(await spent(base, `day:${new Date().toISOString().slice(0, 10)}`), 0, 'a store that stops half way gives back what it had booked');
});
test('52: a count of the service that contradicts itself gives nothing back', async () => {
  const booked = async (usage?: object) => { const s = memoryStore(); const r = await ask(READ, s, usage ? { usage } : {}); assert.equal(r.status, 200); return spent(s); }, whole = await booked();
  assert.ok(whole > 5000); assert.equal(await booked({ prompt_tokens: 100, total_tokens: 150 }), 200); assert.equal(await booked({ prompt_tokens: 100, completion_tokens: 20, total_tokens: 150 }), 200, 'thinking is inside the total');
  for (const odd of [{ prompt_tokens: 100, total_tokens: 80 }, { prompt_tokens: 100, total_tokens: 100 }, { prompt_tokens: 100, completion_tokens: 90, total_tokens: 150 }, { prompt_tokens: 100.5, total_tokens: 150 }, { prompt_tokens: 100, completion_tokens: 20 }, { prompt_tokens: 100, completion_tokens: -5, total_tokens: 150 }, { prompt_tokens: '100', total_tokens: 150 }, { prompt_tokens: 0, total_tokens: 9 }, { prompt_tokens: 100, completion_tokens: null, total_tokens: 150 }]) assert.equal(await booked(odd), whole, JSON.stringify(odd));
});
test('53: an answer of the store that is not a count is «not sure», never zero', async () => {
  const go = (s: Store) => admit('192.0.2.1', 1, { ...LIMITS, day: 99, total: 99 }, s, memoryStore(), Date.now);
  for (const v of [null, '', undefined, 'x', true, [], 1.5, {}]) { const r = redis((c, n) => (c[0] === 'INCRBY' ? v : n)); await assert.rejects(r.store.add('n', 1, 60), undefined, JSON.stringify(v)); assert.equal(await go(r.store), 'unsure', JSON.stringify(v)); }
  assert.equal(await redis((c, n) => (c[0] === 'INCRBY' ? String(n) : n)).store.add('n', 3, 60), 3, 'some send the number as text');
  for (const v of [0, null, 'x']) assert.equal(await go(redis((c, n) => (c[0] === 'EXPIRE' ? v : n)).store), 'unsure', `a term that was not set: ${v}`);
  for (const v of ['', 'null', 'NaN', '1e3']) await assert.rejects(counterStore({ idFromName: (n) => n, get: () => ({ fetch: async () => Response.json({ v }) }) }).add('n', 1, 60), undefined, v);
});
test('54: the counts of the whole life do not go out of date, until the owner starts another one', async () => {
  let time = Date.UTC(2026, 11, 24); const now = () => time, store = memoryStore(now), l: Limits = { visitorMinute: 9, visitorDay: 9, day: 9, total: 1, money: 99 };
  assert.equal(await admit('192.0.2.1', 5, l, store, memoryStore(now), now), 'ok'); time += 5000 * 86400e3;
  assert.equal(await admit('192.0.2.1', 5, l, store, memoryStore(now), now), 'limit-total'); assert.equal(await spent(store), 5); assert.equal(await admit('192.0.2.1', 5, { ...l, total: 9, money: 9 }, store, memoryStore(now), now), 'limit-money');
  assert.equal(await admit('192.0.2.1', 5, { ...l, round: 'spring' }, store, memoryStore(now), now), 'ok', 'a new word, a new count');
  const c = cloud(); assert.equal(await admit('192.0.2.1', 5, l, c.store, memoryStore(), Date.now), 'ok'); assert.equal(c.kept.get('total').until, Infinity); const real = Date.now; try { Date.now = () => real() + 5000 * 86400e3; await c.one.alarm(); } finally { Date.now = real; } assert.deepEqual([...c.kept.keys()].sort(), ['spent', 'total'], 'the daily cleaning takes the visitors and the days, and leaves these');
  const r = redis(); await admit('192.0.2.1', 5, l, r.store, memoryStore(), Date.now); assert.deepEqual(r.sent.filter((x) => x[0] === 'EXPIRE').map((x) => String(x[1]).split(':')[0]).sort(), ['day', 'v']);
  const kept = memoryStore(); for (const round of ['', 'b']) { await ask(READ, kept, { usage: { prompt_tokens: 100, total_tokens: 150 } }, paid(round ? { COUNT_ROUND: round } : {})); } assert.deepEqual([await spent(kept), await spent(kept, 'spent:b'), await spent(kept, 'total:b')], [200, 200, 1], 'COUNT_ROUND is that word');
});
test('55: what the service charged beyond the estimate is written down, and the next decision knows it', async () => {
  const s = memoryStore(); await s.add('spent', 5, 1e9); await settle(s, 5, 9); assert.equal(await spent(s), 9); assert.equal(await spent(s, 'over'), 1, 'and it is told apart, for the owner to look at the prices'); await settle(s, 5, 2); assert.equal(await spent(s), 6); assert.equal(await spent(s, 'over'), 1);
  const t = memoryStore(), e = paid({ BUDGET_USD: '0.02' }); assert.equal((await ask(READ, t, { usage: { prompt_tokens: 100, total_tokens: 30000 } }, e)).status, 200); assert.equal(await spent(t), 100 + 2 * 29900); assert.equal(((await (await ask(READ, t, {}, e)).json()) as any).error, 'limit-money');
});
test('56: the minute is of each copy, and the caps that are shared hold between copies', async () => {
  const store = memoryStore(), l: Limits = { visitorMinute: 1, visitorDay: 2, day: 99, total: 99, money: 99 }, at = () => Date.UTC(2026, 11, 24), go = (near: Store) => admit('192.0.2.1', 1, l, store, near, at), a = memoryStore(at), b = memoryStore(at);
  assert.deepEqual([await go(a), await go(a), await go(b)], ['ok', 'limit-visitor', 'ok'], 'as the README says: it stops a burst, it is not a cap'); assert.equal(await go(memoryStore(at)), 'limit-visitor', 'the limit of the day is one for all the copies');
  const { readFileSync } = await import('node:fs'), readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8'); assert.match(readme, /VISITOR_PER_MINUTE[\s\S]{0,400}each copy/i);
});
test('57: a fact of the summary has the shape of its name, and no place for the name of anybody', async () => {
  const seen: string[] = [], go = (facts: object[], refused?: object[], task = 'summary') => handle(new Request('https://x/', { method: 'POST', body: JSON.stringify({ job: 'advise', vars: { task, lang: 'en', facts, ...(refused ? { refused } : {}) } }), headers: { origin: PAGE, 'content-type': 'application/json' } }), paid({ BUDGET_USD: '50' }), { address: '192.0.2.1', store: memoryStore(), near: memoryStore(), fetch: async (_u, i) => { seen.push(String(i.body)); return Response.json({ choices: [{ message: { content: 'It gets through {{S1}} simulated years.' } }] }); } });
  for (const [id, value] of [['S1', 'Acme Ltd 62'], ['S1', '62 of Acme'], ['S1', '162 of 100'], ['S2', '239 Acme'], ['S2', '€239'], ['S5', '2,100 Acme'], ['S5', '2,100 ABC'], ['S5', 'Acme 2,100'], ['S4', '71'], ['HOLE', '71 of 100'], ['HOLE_DAYS', '12 days of Acme'], ['GAP', '$1,2,3 a'], ['READY', '4x']]) assert.equal((await go([{ id, value }])).status, 400, `${id} = ${value}`);
  assert.equal(seen.length, 0, 'the model was never asked');
  for (const [id, value] of [['S1', '62 of 100'], ['S1', '62 de 100'], ['S1', '62 von 100'], ['S1', '100 में से 62'], ['S2', '239'], ['S5', '€6,500'], ['S5', 'PLN 182,000'], ['S5', '2,100 NZD'], ['APART', '$513'], ['HOLE', '£72,700'], ['HOLE_DAYS', '122'], ['READY', '45'], ['GAP', '$7,600'], ['PRICE_NEXT', '€0'], ['S4', '100 of 100'], ['APART_MONTHS', '20']]) assert.equal((await go([{ id, value }])).status, 200, `${id} = ${value}`);
  seen.length = 0; await go([{ id: 'S1', value: '62 of 100' }], [{ what: 'digit', piece: '15' }, { what: 'commitment', piece: 'Acme Ltd 62' }, { what: 'number-word', piece: 'two' }]); assert.match(seen[0], /digit «15»; commitment; number-word «two»/, 'the same with the reasons of the second attempt'); assert.ok(!seen[0].includes('Acme'));
});
test('57: every fact that core makes for the summary has its shape here', async () => {
  const { cleanJob, SHAPED } = await import('../src/check.ts'), { FACTS_OF, NEVER_SENT } = await import('../../ai/src/adviser.ts');
  assert.deepEqual([...SHAPED].sort(), FACTS_OF.summary.filter((id) => !NEVER_SENT.has(id)).sort());
  const core = await import('../../core/src/index.ts'), { EXAMPLES, sales } = await import('../../core/tests/helpers.ts');
  for (const e of EXAMPLES.slice(0, 2)) { const r = core.runNow(e.company, e.context, { sales, years: 200 }), facts = core.facts(r).filter((f: any, i: number, all: any[]) => FACTS_OF.summary.includes(f.id) && all.findIndex((x) => x.id === f.id) === i).map((f: any) => (NEVER_SENT.has(f.id) ? { id: f.id } : { id: f.id, value: f.value })); assert.ok(facts.length > 2); assert.deepEqual((cleanJob({ job: 'advise', vars: { task: 'summary', lang: 'en', facts } }, { input: 100 }).vars as any).facts, facts); }
});
