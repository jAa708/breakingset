// The hosted model behind two jobs, that never see a word of the owner. The same code runs on Cloudflare and on Vercel; it writes nothing to any log.

import { IDEA_TEMPERATURE } from '../../ai/src/adversary.ts';
import { ANSWER_TOKENS, messagesOf, SECOND_STEP, secondMessages, secondSize } from '../../ai/src/jobs.ts';
import { Bad, cleanAnswer, cleanJob } from './check.ts';
import { admit, settle, type Limits, type Store } from './limits.ts';

export type Env = Record<string, unknown>;
export interface Around {
  address: string;                       // of the visitor, as the platform gives it: never read from a header anybody can write
  store: Store | null;                   // of the platform; null = there is none, and the function stays off unless the owner accepts counting in memory
  near: Store;                           // always the memory of this instance
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  now?: () => number;
}

const str = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
/** A limit that is missing or badly written takes the default, which is low. */
const count = (x: unknown, normal: number) => (/^\d{1,9}$/.test(str(x)) ? Number(str(x)) : normal);

/** Dollars, as people write them. NaN when it is missing or badly written. */
const dollars = (x: unknown) => (/^\d{1,6}(?:\.\d{1,6})?$/.test(str(x)) ? Number(str(x)) : NaN);

interface Settings { url: string; model: string; key: string; origins: string[]; extra: object; thinking: number; limits: Limits; price: { in: number; out: number }; memory: boolean; timeout: number }
/** null = switched off, or not whole: a function that is half set up does not answer. */
function settings(env: Env): Settings | null {
  const url = str(env.MODEL_URL).replace(/\/+$/, ''), model = str(env.MODEL_NAME), key = str(env.MODEL_KEY);
  const origins = str(env.ALLOWED_ORIGINS).split(',').map((o) => o.trim().replace(/\/$/, '')).filter((o) => /^https?:\/\/[^/*]+$/.test(o));
  const local = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/.test(url);
  if (/^(?:1|on|true|yes)$/i.test(str(env.OFF)) || !(url.startsWith('https://') || local) || (!key && !local) || (!model && !local) || origins.length === 0) return null;
  // The price is written by the owner: without it nobody can say what a request may cost.
  const price = local ? { in: 0, out: 0 } : { in: dollars(env.PRICE_IN), out: dollars(env.PRICE_OUT) }, budget = local ? Infinity : dollars(env.BUDGET_USD);
  if (![price.in, price.out].every(Number.isFinite) || Number.isNaN(budget)) return null;
  let extra: object = {};
  if (str(env.MODEL_EXTRA)) { try { extra = JSON.parse(str(env.MODEL_EXTRA)); } catch { return null; } if (typeof extra !== 'object' || extra === null || Array.isArray(extra)) return null; }
  return {
    url, model, key, origins, extra, thinking: Math.min(8000, count(env.THINKING_TOKENS, 0)),
    // both questions of the adversary together: the page waits 25 seconds, and has to hear the reason before it gives up
    price, memory: local || /^1$/.test(str(env.COUNT_IN_MEMORY)), timeout: Math.min(60_000, count(env.MODEL_MS, 22_000)),
    limits: { money: budget * 1e6, visitorMinute: count(env.VISITOR_PER_MINUTE, 12), visitorDay: count(env.VISITOR_PER_DAY, 60), day: count(env.PER_DAY, 600), total: count(env.TOTAL, 5000), ...(/^[\w-]{1,30}$/.test(str(env.COUNT_ROUND)) ? { round: str(env.COUNT_ROUND) } : {}) },
  };
}

/** The free day of the service is used up (402): nothing was charged. */
class Spent extends Error {}
/** A business in labels and figures is far below this. */
const MOST_BYTES = 60_000;

const SAY: Record<string, [number, string]> = {
  off: [503, 'The hosted model is switched off. The page works without it.'], origin: [403, 'This function only answers its own page.'], method: [405, 'Only POST.'], 'bad-request': [400, 'This is not one of the two jobs.'],
  'too-long': [413, 'The text is too long.'], 'limit-visitor': [429, 'You reached the free answers of today. The page goes on without AI.'], 'limit-day': [429, 'The free answers of today are used up. The page goes on without AI.'],
  'limit-total': [429, 'The free answers are used up. The page goes on without AI.'], 'limit-money': [429, 'The money for free answers is used up. The page goes on without AI.'], unsure: [503, 'The free answers cannot be counted now, so there is none. The page goes on without AI.'],
  model: [502, 'The model did not answer.'], 'unsafe-answer': [502, 'The model did not give a usable answer.'],
};

export async function handle(request: Request, env: Env, around: Around): Promise<Response> {
  const now = around.now ?? Date.now;
  const s = settings(env);
  const origin = request.headers.get('origin') ?? '';
  const ours = !!s && s.origins.includes(origin);
  const headers: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin',
    ...(ours ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' } : {}),
  };
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers });
  const no = (code: string) => reply({ error: code, message: SAY[code][1] }, SAY[code][0]);
  try {
    if (request.method === 'OPTIONS') return new Response(null, { status: ours ? 204 : 403, headers });
    const store = around.store ?? (s?.memory ? around.near : null);
    if (request.method === 'GET') return reply({ on: s !== null && store !== null });              // for the page and for the owner: is it on?
    if (request.method !== 'POST') return no('method');
    if (!s || !store) return no('off');
    if (!ours) return no('origin');
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return no('bad-request');

    let job;
    try { job = cleanJob(JSON.parse(await bodyOf(request, MOST_BYTES))); } catch (e) { return no(e instanceof Bad ? e.code : 'bad-request'); }
    const messages = messagesOf(job), most = ANSWER_TOKENS[job.name] + s.thinking, second = SECOND_STEP[job.name];
    // A token is never less than one byte, so the bytes of the question are the most it can cost to read. Millionths of a dollar. The second question is counted at its longest.
    const cost = Math.ceil(sizeOf(messages) * s.price.in + most * s.price.out + (second ? secondSize(job) * s.price.in + (second.tokens + s.thinking) * s.price.out : 0));
    const verdict = await admit(around.address, cost, s.limits, store, around.near, now);
    if (verdict !== 'ok') return no(verdict);

    type Answer = { text: string; tokens: { in: number; out: number } | null };
    const go = around.fetch ?? ((u: string, i: RequestInit) => fetch(u, i)), until = AbortSignal.timeout(s.timeout);
    const paid = (t: { in: number; out: number }) => Math.ceil(t.in * s.price.in + t.out * s.price.out);
    let answer: Answer, tokens: Answer['tokens'] = null, first = true;
    try {
      answer = await askModel(s, most, messages, go, until, second ? IDEA_TEMPERATURE : 0); tokens = answer.tokens; first = false;
      const next = second ? secondMessages(job, answer.text) : null;
      if (next) {
        answer = await askModel(s, second!.tokens + s.thinking, next, go, until);
        tokens = tokens && answer.tokens ? { in: tokens.in + answer.tokens.in, out: tokens.out + answer.tokens.out } : null;
      } else if (second) answer = { ...answer, text: '[]' };                          // nothing to turn into events: an empty round
    } catch (e) {
      if (!(e instanceof Spent)) return no('model');                                   // it may have been charged: the reservation stays
      await settle(store, cost, tokens ? paid(tokens) : first ? 0 : cost, s.limits.round); return no('limit-day');      // the service has nothing left for today and charges nothing for saying so
    }
    if (tokens) await settle(store, cost, paid(tokens), s.limits.round);
    const out = cleanAnswer(job, answer.text);
    return out === null ? no('unsafe-answer') : reply(out);
  } catch { return no('model'); }                                                   // no detail: it could hold a piece of the text or of the key
}

const sizeOf = (messages: { content: string }[]) => messages.reduce((t, m) => t + new TextEncoder().encode(m.content).length + 50, 0);

/** Reads a body up to a size, whatever its header says about it. */
async function upTo(body: ReadableStream<Uint8Array> | null, max: number): Promise<string> {
  const reader = body?.getReader();
  if (!reader) throw new Bad();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { void reader.cancel(); throw new Bad('too-long'); }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return new TextDecoder().decode(all);
}
async function bodyOf(request: Request, max: number): Promise<string> {
  if (Number(request.headers.get('content-length') ?? 0) > max) throw new Bad('too-long');
  return upTo(request.body, max);
}

async function askModel(s: Settings, most: number, messages: { role: string; content: string }[], go: NonNullable<Around['fetch']>, until: AbortSignal, temperature = 0): Promise<{ text: string; tokens: { in: number; out: number } | null }> {
  const res = await go(s.url + '/chat/completions', {
    method: 'POST', redirect: 'error', signal: until,
    headers: { 'content-type': 'application/json', ...(s.key ? { authorization: `Bearer ${s.key}` } : {}) },
    body: JSON.stringify({ temperature, ...s.extra, ...(s.model ? { model: s.model } : {}), messages: messages.map(({ role, content }) => ({ role, content })), max_tokens: most, stream: false }),
  });
  if (!res.ok) { void res.body?.cancel(); throw res.status === 402 ? new Spent() : new Error('model'); }
  const body = JSON.parse(await upTo(res.body, 200_000)) as any;                       // stopped while it is read, not after
  const text = body?.choices?.[0]?.message?.content, u = body?.usage;
  if (typeof text !== 'string' || text.trim() === '' || text.length > 40_000) throw new Error('model');
  // What the service says it counted, thinking included. Whole numbers that agree with each other, or the whole booking stays: what is asked and what
  // is answered are inside the total, and an answer that has a text has at least one token.
  const whole = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;
  const { prompt_tokens: asked, completion_tokens: said, total_tokens: total } = (u ?? {}) as Record<string, unknown>;
  const agree = whole(asked) && whole(total) && asked > 0 && total > asked && (said === undefined || (whole(said) && asked + said <= total));
  return { text, tokens: agree ? { in: asked, out: total - asked } : null };
}
