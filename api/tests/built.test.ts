// The file that is published, and not only its source. The bundler once lost the second name of «export const A = 1, B = 2», without a word: the second question
// of the adversary went out with no limit of length, its cost was not a number, and no money was booked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundle } from '../build.ts';
import { EVENT_TOKENS, IDEA_TOKENS, ideaMessages } from '../../ai/src/adversary.ts';
import { secondSize } from '../../ai/src/jobs.ts';

const view = { sector: 'food', trade: ['bread and cakes'], sales_month: 1000, cash: 10, best: 8, worst: 1, customers: [{ label: 'C1', kind: 'hotel', share: 0.3, crowd: false, pays_in_days: 30 }], suppliers: [{ label: 'S1', sells: ['flour and grain'], cost_rate: 0.2, stops_share: 0.5 }], channels: [], library: [{ id: 'sales_fall', type: 'demand_fall', size: [0.1, 0.3], duration: [14, 365] }, { id: 'input_price', type: 'input_price', size: [0.05, 0.3], duration: [14, 365] }] };
const vars: any = { lang: 'en', view, round: 1, weak: { month: 2, first: 1, room: 9, blows: [] } }, PAGE = 'https://page.example';
const IDEAS = JSON.stringify(['The breakfast room of the hotel closes for works, so C1 cancels its daily loaves']), EVENTS = JSON.stringify([{ story: 'The breakfast room of the hotel closes for works, so C1 cancels its daily loaves', events: [{ type: 'demand_fall', target: 'C1', size: 0.4, days: 90 }], later: 0, month: null, why: 'Hotels renew their rooms in winter' }]);

/** The built Worker, with a model and an object that counts that are both pretended. */
async function published(run: (go: (env?: object) => Promise<{ status: number; body: any }>, asked: any[], booked: () => number) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), 'stress-built-')), old = globalThis.fetch, asked: any[] = [], kept = new Map<string, any>();
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); writeFileSync(join(dir, 'worker.js'), bundle('api/src/cloudflare.ts'));
    const w = await import(pathToFileURL(join(dir, 'worker.js')).href), storage = { get: async (k: string) => structuredClone(kept.get(k)), put: async (k: string, v: unknown) => void kept.set(k, v), delete: async (k: string) => kept.delete(k), list: async () => new Map(kept), getAlarm: async () => 1, setAlarm: async () => {} };
    const counter = new w.Counter({ storage }), COUNTER = { idFromName: (n: string) => n, get: () => ({ fetch: (u: string, i: RequestInit) => counter.fetch(new Request(u, i)) }) };
    // no `usage` in the answer: what was booked stays booked
    globalThis.fetch = (async (_u: string, i: RequestInit) => { asked.push(JSON.parse(String(i.body))); return Response.json({ choices: [{ message: { content: asked.length % 2 ? IDEAS : EVENTS } }] }); }) as typeof fetch;
    const env = { COUNTER, MODEL_URL: 'https://model.example/v1', MODEL_NAME: 'm', MODEL_KEY: 'k', PRICE_IN: '0.10', PRICE_OUT: '0.40', BUDGET_USD: '5', ALLOWED_ORIGINS: PAGE };
    await run(async (more = {}) => { const r = await w.default.fetch(new Request('https://x/', { method: 'POST', headers: { origin: PAGE, 'content-type': 'application/json', 'cf-connecting-ip': '192.0.2.1' }, body: JSON.stringify({ job: 'adversary', vars }) }), { ...env, ...more }); return { status: r.status, body: await r.json() }; }, asked, () => [...kept].filter(([k]) => /spent|money/.test(k)).reduce((t, [, v]) => t + Number(v.v), 0));
  } finally { globalThis.fetch = old; rmSync(dir, { recursive: true, force: true }); }
}
test('the published file books the most that an adversary can cost, and both questions have their limit of length', async () => {
  await published(async (go, asked, booked) => {
    const r = await go(); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual(asked.map((a) => a.max_tokens), [IDEA_TOKENS, EVENT_TOKENS]);
    const bytes = ideaMessages(vars).reduce((t, m) => t + new TextEncoder().encode(m.content).length + 50, 0); assert.equal(booked(), Math.ceil(bytes * 0.1 + IDEA_TOKENS * 0.4 + secondSize({ name: 'adversary', vars }) * 0.1 + EVENT_TOKENS * 0.4));
  });
});
test('the published file with no money left asks nobody', async () => { await published(async (go, asked) => { const r = await go({ BUDGET_USD: '0' }); assert.deepEqual([r.status, r.body.error, asked.length], [429, 'limit-money', 0]); }); });
