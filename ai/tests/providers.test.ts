import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';
import { browserModel, chain, hosted, noAI, ownKey, ProviderError } from '../src/providers.ts';
import { read } from '../src/reader.ts';
import { wordsSource } from '../src/tables.ts';
import { promptsModule } from '../build-prompts.ts';
import type { Message, Provider } from '../src/types.ts';

const typed: Message[] = [{ role: 'system', content: 'rules' }, { role: 'user', content: 'what I typed', carries: ['typed'] }];
const file: Message[] = [...typed, { role: 'user', content: 'my table', carries: ['file'] }];
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const code = (c: string) => (e: unknown) => e instanceof ProviderError && e.code === c;

const job = { name: 'adversary' as const, vars: { lang: 'en' } }, figures: Message[] = [{ role: 'user', content: 'C1 is 30 % of sales', carries: ['company'] }];

test('hosted: sends the name of the job and its variables, never a message, and only after consent', async () => {
  const sent: RequestInit[] = [];
  const fetch = async (_u: string, i: RequestInit) => { sent.push(i); return answer({ text: 'hello' }); };
  await assert.rejects(hosted('/api/ask', { fetch }).ask(figures, { job }), code('consent'));
  await assert.rejects(hosted('/api/ask', { fetch, allowed: ['company'] }).ask(file, { job }), code('consent'));
  await assert.rejects(hosted('/api/ask', { fetch, allowed: ['company'] }).ask(figures), code('refused'), 'a message that is not one of the two jobs has no door');
  assert.equal(sent.length, 0, 'nothing left the computer');
  assert.equal(await hosted('/api/ask', { fetch, allowed: ['company'] }).ask(figures, { job }), 'hello');
  assert.deepEqual(JSON.parse(String(sent[0].body)), { job: 'adversary', vars: { lang: 'en' } });
  assert.equal(sent[0].credentials, 'omit'); assert.equal(sent[0].referrerPolicy, 'no-referrer');
});
test('hosted: what the owner typed or a file never goes, even with permission; a reading has no job', async () => {
  let calls = 0; const door = hosted('/x', { fetch: async () => { calls++; return answer({ text: '{}' }); }, allowed: ['typed', 'file', 'company'] });
  await assert.rejects(door.ask(typed, { job }), code('refused')); await assert.rejects(door.ask([{ role: 'user', content: 'x', carries: ['company'] }]), code('refused')); assert.equal((await read([wordsSource('Rent is 900 a month.')], door)).by, 'none'); assert.equal(calls, 0);
});
test('hosted: each answer of the function has its meaning', async () => {
  const ask = (body: unknown, status: number) => hosted('/x', { fetch: async () => answer(body, status), allowed: ['company'] }).ask(figures, { job });
  await assert.rejects(ask({ error: 'off' }, 503), code('no-ai')); await assert.rejects(ask({ error: 'limit-visitor' }, 429), code('limit')); await assert.rejects(ask({ error: 'too-long' }, 413), code('too-long')); await assert.rejects(ask({ error: 'origin' }, 403), code('refused'));
});
test('a key of their own: one retry for what may pass, none for what will not. The hosted model is asked once', async () => {
  const url = { baseUrl: 'https://model.example/v1', key: 'k' }, count = async (make: () => Response | Promise<Response>, c: string, door = (o: object) => ownKey({ ...url, ...o })) => { let n = 0; await assert.rejects(door({ fetch: async () => { n++; return make(); }, allowed: ['company'], timeoutMs: 30 }).ask(figures, { job }), code(c)); return n; };
  assert.equal(await count(() => answer({}, 502), 'network'), 2); assert.equal(await count(() => { throw new TypeError('offline'); }, 'network'), 2); assert.equal(await count(() => new Promise<Response>(() => {}), 'timeout'), 2);
  assert.equal(await count(() => answer({}, 429), 'limit'), 1); assert.equal(await count(() => answer({}, 400), 'refused'), 1); assert.equal(await count(() => answer({ nothing: 1 }), 'bad-answer'), 1);
  for (const [make, c] of [[() => answer({}, 502), 'network'], [() => new Promise<Response>(() => {}), 'timeout'], [() => answer({ error: 'off' }, 503), 'no-ai']] as const) assert.equal(await count(make, c, (o) => hosted('/x', o)), 1, c);
  let n = 0;
  assert.equal(await ownKey({ ...url, fetch: async () => (++n === 1 ? answer({}, 500) : answer({ choices: [{ message: { content: 'ok' } }] })), allowed: ['company'] }).ask(figures, { job }), 'ok');
});
test('too long a text is stopped here', async () => { await assert.rejects(hosted('/x', { allowed: ['company'], maxChars: 5, fetch: async () => answer({ text: 'x' }) }).ask(figures), code('too-long')); });
test('own key: the key goes in the header and appears nowhere else', async () => {
  let headers: Record<string, string> = {};
  const p = ownKey({ baseUrl: 'https://example.test/v1/', model: 'm', key: 'sk-secret', allowed: ['typed'], fetch: async (u, i) => { assert.equal(u, 'https://example.test/v1/chat/completions'); headers = i.headers as Record<string, string>; return answer({ choices: [{ message: { content: 'yes' } }] }); } });
  assert.equal(await p.ask(typed), 'yes'); assert.equal(headers.authorization, 'Bearer sk-secret');
  assert.ok(!inspect(p, { depth: 9 }).includes('sk-secret') && !JSON.stringify(p).includes('sk-secret'));
  const bad = ownKey({ baseUrl: 'https://example.test/v1', key: 'sk-secret', allowed: ['typed'], fetch: async () => { throw new Error('failed with sk-secret'); } });
  await assert.rejects(bad.ask(typed), (e: Error) => !e.message.includes('sk-secret'));
});
test('a server in this computer needs no consent; one outside does', async () => {
  const fetch = async () => answer({ choices: [{ message: { content: 'yes' } }] });
  assert.equal(await ownKey({ baseUrl: 'http://127.0.0.1:18080/v1', fetch }).ask(file), 'yes');
  await assert.rejects(ownKey({ baseUrl: 'https://127.0.0.1.evil.test/v1', fetch }).ask(typed), code('consent'));
});
test('model in the browser: answers by id, errors, and a stop when it takes too long', async () => {
  const { port1, port2 } = new MessageChannel();
  const seen: any[] = [];
  port2.onmessage = (e) => { seen.push(e.data); if (e.data.stop) return; const t = e.data.messages[1].content; if (t === 'slow') return; port2.postMessage({ id: e.data.id + 50, text: 'of another' }); port2.postMessage(t === 'bad' ? { id: e.data.id, error: 'no memory' } : { id: e.data.id, text: 'ok ' + t }); };
  const p = browserModel(port1 as any, { timeoutMs: 40 });
  const ask = (t: string) => p.ask([{ role: 'system', content: 's' }, { role: 'user', content: t, carries: ['typed', 'file', 'company'] }]);
  assert.deepEqual(await Promise.all([ask('one'), ask('two')]), ['ok one', 'ok two']);
  await assert.rejects(ask('bad'), code('bad-answer')); await assert.rejects(ask('slow'), code('timeout'));
  assert.ok(seen.some((x) => x.stop), 'the worker is told to stop');
  port1.close(); port2.close();
});
test('the chain goes on to the next door, says which one answered, and ends in «no AI»', async () => {
  const door = (id: string, f: () => Promise<string>): Provider => ({ id, where: 'hosted', says: id, ask: f });
  const c = chain([door('a', async () => { throw new ProviderError('timeout', 'late'); }), door('b', async () => 'from b'), noAI()]);
  assert.equal(await c.ask(typed), 'from b'); assert.equal(c.last(), 'b'); assert.deepEqual(c.failures().map((f) => f.code), ['timeout']);
  const none = chain([door('a', async () => { throw new ProviderError('limit', 'cap'); }), noAI()]);
  await assert.rejects(none.ask(typed), code('no-ai')); assert.equal(none.last(), 'none');
  await assert.rejects(chain([noAI()]).ask(typed), code('no-ai'));
});
test('stopping from outside ends it at once, without a retry', async () => {
  let n = 0; const stop = new AbortController();
  const p = hosted('/x', { allowed: ['company'], fetch: () => { n++; return new Promise(() => {}); } }).ask(figures, { signal: stop.signal, job });
  setTimeout(() => stop.abort(), 5);
  await assert.rejects(p); assert.equal(n, 1);
});
test('src/prompts.ts is the current copy of prompts/*.md, and no prompt plays a role', () => {
  const now = promptsModule();
  assert.equal(readFileSync(new URL('../src/prompts.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), now, 'run: node ai/build-prompts.ts');
  assert.ok(!/act as|you are an? (?:expert|assistant|world)|expert in/i.test(now));
});
