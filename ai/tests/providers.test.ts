import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';
import { browserModel, chain, hosted, noAI, ownKey, ProviderError } from '../src/providers.ts';
import { messagesOf } from '../src/jobs.ts';
import { read } from '../src/reader.ts';
import { wordsSource } from '../src/tables.ts';
import { promptsModule } from '../build-prompts.ts';
import type { Message, Provider } from '../src/types.ts';

const typed: Message[] = [{ role: 'system', content: 'rules' }, { role: 'user', content: 'what I typed', carries: ['typed'] }];
const file: Message[] = [...typed, { role: 'user', content: 'my table', carries: ['file'] }];
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const code = (c: string) => (e: unknown) => e instanceof ProviderError && e.code === c;

const job = { name: 'suggest' as const, vars: { task: 'bank_credit_line', lang: 'en' } };

test('hosted: sends the name of the job and its variables, never a message, and only after consent', async () => {
  const sent: RequestInit[] = [];
  const fetch = async (_u: string, i: RequestInit) => { sent.push(i); return answer({ text: 'hello' }); };
  await assert.rejects(hosted('/api/ask', { fetch }).ask(typed, { job }), code('consent'));
  await assert.rejects(hosted('/api/ask', { fetch, allowed: ['typed'] }).ask(file, { job }), code('consent'));
  await assert.rejects(hosted('/api/ask', { fetch, allowed: ['typed'] }).ask(typed), code('refused'), 'a message that is not one of the three jobs has no door');
  assert.equal(sent.length, 0, 'nothing left the computer');
  assert.equal(await hosted('/api/ask', { fetch, allowed: ['typed'] }).ask(typed, { job }), 'hello');
  assert.deepEqual(JSON.parse(String(sent[0].body)), { job: 'suggest', vars: { task: 'bank_credit_line', lang: 'en' } });
  assert.equal(sent[0].credentials, 'omit'); assert.equal(sent[0].referrerPolicy, 'no-referrer');
});
test('hosted: the reader is recognised by its prompt, in the first and in the second look', async () => {
  const sent: any[] = [];
  const fetch = async (_u: string, i: RequestInit) => { sent.push(JSON.parse(String(i.body))); return answer({ text: sent.length === 1 ? '{"rent":{"v":5,"unit":"month","quote":"nobody said this"}}' : '{}' }); };
  await read([wordsSource('Rent is 900 a month.')], hosted('/x', { fetch, allowed: ['typed'] }));
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[0], { job: 'read', vars: { input: '<owner_text>\nRent is 900 a month.\n</owner_text>' } });
  assert.equal(sent[1].job, 'read'); assert.equal(typeof sent[1].vars.again, 'object', 'H12: pieces, not a message'); assert.equal(sent[1].vars.again.refused[0].reason, 'quote-not-found'); assert.equal(sent[1].vars.again.unused[0].text, '900');
  // the function writes the same messages that the other doors send
  const seen: Message[][] = [];
  await read([wordsSource('Rent is 900 a month.')], { id: 'x', where: 'this-computer', says: '', async ask(m) { seen.push(m); return seen.length === 1 ? '{"rent":{"v":5,"unit":"month","quote":"nobody said this"}}' : '{}'; } });
  for (const i of [0, 1]) assert.deepEqual(messagesOf({ name: 'read', vars: sent[i].vars }).map((m) => [m.role, m.content]), seen[i].map((m) => [m.role, m.content]));
});
test('hosted: each answer of the function has its meaning', async () => {
  const ask = (body: unknown, status: number) => hosted('/x', { fetch: async () => answer(body, status), allowed: ['typed'] }).ask(typed, { job });
  await assert.rejects(ask({ error: 'off' }, 503), code('no-ai')); await assert.rejects(ask({ error: 'limit-visitor' }, 429), code('limit')); await assert.rejects(ask({ error: 'too-long' }, 413), code('too-long')); await assert.rejects(ask({ error: 'origin' }, 403), code('refused'));
  await assert.rejects(ask({ refused: [{ what: 'digit', piece: '47' }] }, 200), (e: ProviderError) => e.code === 'refused-text' && e.refused![0].piece === '47');
});
test('one retry for what may pass, none for what will not', async () => {
  const count = async (make: () => Response | Promise<Response>, c: string) => { let n = 0; await assert.rejects(hosted('/x', { fetch: async () => { n++; return make(); }, allowed: ['typed'], timeoutMs: 30 }).ask(typed, { job }), code(c)); return n; };
  assert.equal(await count(() => answer({}, 502), 'network'), 2); assert.equal(await count(() => { throw new TypeError('offline'); }, 'network'), 2); assert.equal(await count(() => new Promise<Response>(() => {}), 'timeout'), 2);
  assert.equal(await count(() => answer({}, 429), 'limit'), 1); assert.equal(await count(() => answer({}, 400), 'refused'), 1); assert.equal(await count(() => answer({ nothing: 1 }), 'bad-answer'), 1); assert.equal(await count(() => answer({ error: 'off' }, 503), 'no-ai'), 1);
  let n = 0;
  assert.equal(await hosted('/x', { fetch: async () => (++n === 1 ? answer({}, 500) : answer({ text: 'ok' })), allowed: ['typed'] }).ask(typed, { job }), 'ok');
});
test('too long a text is stopped here', async () => { await assert.rejects(hosted('/x', { allowed: ['typed'], maxChars: 5, fetch: async () => answer({ text: 'x' }) }).ask(typed), code('too-long')); });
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
  const p = hosted('/x', { allowed: ['typed'], fetch: () => { n++; return new Promise(() => {}); } }).ask(typed, { signal: stop.signal, job });
  setTimeout(() => stop.abort(), 5);
  await assert.rejects(p); assert.equal(n, 1);
});
test('src/prompts.ts is the current copy of prompts/*.md, and no prompt plays a role', () => {
  const now = promptsModule();
  assert.equal(readFileSync(new URL('../src/prompts.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), now, 'run: node ai/build-prompts.ts');
  assert.ok(!/act as|you are an? (?:expert|assistant|world)|expert in/i.test(now));
});
