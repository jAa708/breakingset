// The hosted model behind four jobs. The same code runs on Cloudflare and on Vercel; it writes nothing to any log.

import { ANSWER_TOKENS, messagesOf } from '../../ai/src/jobs.ts';
import { Bad, cleanAnswer, cleanJob } from './check.ts';
import { admit, type Limits, type Store } from './limits.ts';

export type Env = Record<string, unknown>;
export interface Around {
  address: string;                       // of the visitor, as the platform gives it: never read from a header anybody can write
  store: Store;                          // of the platform, or the memory of this instance
  near: Store;                           // always the memory of this instance
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  now?: () => number;
}

const str = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
/** A limit that is missing or badly written takes the default, which is low. */
const count = (x: unknown, normal: number) => (/^\d{1,9}$/.test(str(x)) ? Number(str(x)) : normal);

interface Settings { url: string; model: string; key: string; origins: string[]; extra: object; thinking: number; input: number; limits: Limits }
/** null = switched off, or not whole: a function that is half set up does not answer. */
function settings(env: Env): Settings | null {
  const url = str(env.MODEL_URL).replace(/\/+$/, ''), model = str(env.MODEL_NAME), key = str(env.MODEL_KEY);
  const origins = str(env.ALLOWED_ORIGINS).split(',').map((o) => o.trim().replace(/\/$/, '')).filter((o) => /^https?:\/\/[^/*]+$/.test(o));
  const local = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/.test(url);
  if (/^(?:1|on|true|yes)$/i.test(str(env.OFF)) || !(url.startsWith('https://') || local) || (!key && !local) || (!model && !local) || origins.length === 0) return null;
  let extra: object = {};
  if (str(env.MODEL_EXTRA)) { try { extra = JSON.parse(str(env.MODEL_EXTRA)); } catch { return null; } if (typeof extra !== 'object' || extra === null || Array.isArray(extra)) return null; }
  return {
    url, model, key, origins, extra, thinking: Math.min(8000, count(env.THINKING_TOKENS, 0)), input: Math.min(60_000, count(env.MAX_INPUT_CHARS, 16_000)),
    limits: { visitorMinute: count(env.VISITOR_PER_MINUTE, 12), visitorDay: count(env.VISITOR_PER_DAY, 60), day: count(env.PER_DAY, 600), total: count(env.TOTAL, 5000) },
  };
}

const SAY: Record<string, [number, string]> = {
  off: [503, 'The hosted model is switched off. The page works without it.'], origin: [403, 'This function only answers its own page.'], method: [405, 'Only POST.'], 'bad-request': [400, 'This is not one of the four jobs.'],
  'too-long': [413, 'The text is too long.'], 'limit-visitor': [429, 'You reached the free answers of today. The page goes on without AI.'], 'limit-day': [429, 'The free answers of today are used up. The page goes on without AI.'],
  'limit-total': [429, 'The free answers are used up. The page goes on without AI.'], model: [502, 'The model did not answer.'], 'unsafe-answer': [502, 'The model did not give a usable answer.'],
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
    if (request.method === 'GET') return reply({ on: s !== null });              // for the page and for the owner: is it on?
    if (request.method !== 'POST') return no('method');
    if (!s) return no('off');
    if (!ours) return no('origin');
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return no('bad-request');

    let job;
    try { job = cleanJob(JSON.parse(await bodyOf(request, s.input * 4 + 60_000)), { input: s.input }); } catch (e) { return no(e instanceof Bad ? e.code : 'bad-request'); }
    const verdict = await admit(around.address, s.limits, around.store, around.near, now);
    if (verdict !== 'ok') return no(verdict);

    let raw: string;
    try { raw = await askModel(s, job.name, messagesOf(job), around.fetch ?? ((u, i) => fetch(u, i))); } catch { return no('model'); }
    const out = cleanAnswer(job, raw);
    return out === null ? no('unsafe-answer') : reply(out);
  } catch { return no('model'); }                                                   // no detail: it could hold a piece of the text or of the key
}

/** Reads the body up to a size, whatever the header says about it. */
async function bodyOf(request: Request, max: number): Promise<string> {
  if (Number(request.headers.get('content-length') ?? 0) > max) throw new Bad('too-long');
  const reader = request.body?.getReader();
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

async function askModel(s: Settings, job: keyof typeof ANSWER_TOKENS, messages: { role: string; content: string }[], go: NonNullable<Around['fetch']>): Promise<string> {
  const res = await go(s.url + '/chat/completions', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(40_000),
    headers: { 'content-type': 'application/json', ...(s.key ? { authorization: `Bearer ${s.key}` } : {}) },
    body: JSON.stringify({ temperature: 0, ...s.extra, ...(s.model ? { model: s.model } : {}), messages: messages.map(({ role, content }) => ({ role, content })), max_tokens: ANSWER_TOKENS[job] + s.thinking, stream: false }),
  });
  if (!res.ok) throw new Error('model');
  const body: any = await res.json();
  const text = body?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || text.trim() === '' || text.length > 40_000) throw new Error('model');
  return text;
}
