// The doors to a model. One interface, four doors, and a chain that tries them in order.
// A door outside this computer only accepts messages whose contents the person agreed to send.

import { readAgain } from './again.ts';
import { PROMPTS } from './prompts.ts';
import type { AskOptions, Carries, Message, Provider } from './types.ts';

export type ProviderErrorCode = 'no-ai' | 'consent' | 'timeout' | 'network' | 'limit' | 'refused' | 'refused-text' | 'too-long' | 'bad-answer';

export class ProviderError extends Error {
  code: ProviderErrorCode;
  /** with 'refused-text': what the checks of the hosted function did not accept */
  refused?: { what: string; piece: string }[];
  constructor(code: ProviderErrorCode, message: string) { super(message); this.name = 'ProviderError'; this.code = code; }
}

export interface Limits { timeoutMs?: number; maxChars?: number; maxTokens?: number }
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const RETRY = new Set<ProviderErrorCode>(['timeout', 'network']);

/** One attempt with a time limit, and one more only when the failure may be passing. */
async function withRetry(limitMs: number, outer: AbortSignal | undefined, attempt: (signal: AbortSignal) => Promise<string>): Promise<string> {
  for (let turn = 0; ; turn++) {
    const stop = new AbortController();
    const cancel = () => stop.abort();
    outer?.addEventListener('abort', cancel, { once: true });
    if (outer?.aborted) stop.abort();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, no) => {
      timer = setTimeout(() => { no(new ProviderError('timeout', `No answer in ${Math.round(limitMs / 1000)} s`)); stop.abort(); }, limitMs);
    });
    try {
      return await Promise.race([attempt(stop.signal), late]);
    } catch (e) {
      const err = e instanceof ProviderError ? e : new ProviderError('network', 'The model could not be reached');
      if (outer?.aborted || turn > 0 || !RETRY.has(err.code)) throw err;
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener('abort', cancel);
    }
  }
}

function checkConsent(messages: Message[], allowed: ReadonlySet<Carries>): void {
  for (const m of messages) for (const c of m.carries ?? []) {
    if (!allowed.has(c)) throw new ProviderError('consent', `This would send ${c === 'typed' ? 'what you typed' : c === 'file' ? 'your file' : 'figures of your company'} out of this computer, and you have not agreed to that`);
  }
}
function checkSize(messages: Message[], maxChars: number): void {
  const n = messages.reduce((t, m) => t + m.content.length, 0);
  if (n > maxChars) throw new ProviderError('too-long', `The text is too long (${n} characters, the limit is ${maxChars})`);
}
/** Only role and content travel: no ids, no cookies, no notes of ours. */
const bare = (messages: Message[]) => messages.map(({ role, content }) => ({ role, content }));

async function readAnswer(res: Response): Promise<string> {
  if (res.status === 429) throw new ProviderError('limit', 'The limit of free answers was reached');
  if (res.status >= 500) throw new ProviderError('network', `The model answered with an error (${res.status})`);
  if (!res.ok) throw new ProviderError('refused', `The model refused the request (${res.status})`);
  let body: any;
  try { body = await res.json(); } catch { throw new ProviderError('bad-answer', 'The model sent something that is not an answer'); }
  const text = body?.choices?.[0]?.message?.content ?? (Array.isArray(body?.content) ? body.content.map((x: any) => x?.text ?? '').join('') : undefined);
  if (typeof text !== 'string' || text.trim() === '') throw new ProviderError('bad-answer', 'The model sent an empty answer');
  return text;
}

// ---- 1. a small model in this browser, behind a worker ---------------------------------------------

export interface PortLike {
  postMessage(data: unknown): void;
  addEventListener(type: 'message', f: (e: { data: any }) => void): void;
  removeEventListener(type: 'message', f: (e: { data: any }) => void): void;
  start?(): void;
}

/** Protocol with the worker: {id, messages, schema?, maxTokens?} -> {id, text} or {id, error}; {id, stop: true} cancels. */
export function browserModel(port: PortLike, limits: Limits = {}): Provider {
  let next = 1;
  port.start?.();
  return {
    id: 'browser', where: 'this-computer', says: 'The model runs in this browser. Nothing leaves this computer.',
    ask(messages: Message[], o: AskOptions = {}) {
      checkSize(messages, limits.maxChars ?? 60_000);
      return withRetry(limits.timeoutMs ?? 120_000, o.signal, (signal) => new Promise((yes, no) => {
        const id = next++;
        const done = () => { port.removeEventListener('message', hear); signal.removeEventListener('abort', halt); };
        const hear = (e: { data: any }) => {
          if (e.data?.id !== id) return;
          done();
          if (typeof e.data.text === 'string' && e.data.text.trim() !== '') yes(e.data.text);
          else no(new ProviderError('bad-answer', 'The model in this browser could not answer'));
        };
        const halt = () => { done(); port.postMessage({ id, stop: true }); no(new ProviderError('timeout', 'Stopped')); };
        port.addEventListener('message', hear);
        signal.addEventListener('abort', halt);
        port.postMessage({ id, messages: bare(messages), schema: o.schema, temperature: o.temperature ?? 0, maxTokens: o.maxTokens ?? limits.maxTokens ?? 1500 });
      }));
    },
  };
}

// ---- 2. the hosted model, through our own small function ---------------------------------------------

export interface RemoteOptions extends Limits { allowed?: Iterable<Carries>; fetch?: Fetch }

/** The reader is frozen and speaks in messages: its job is recognised by our own prompt. Anything else is not a job. */
function readJob(messages: Message[]): AskOptions['job'] | undefined {
  const system = messages[0]?.role === 'system' ? messages[0].content : '';
  if (!system.startsWith(PROMPTS.reader.slice(0, 80)) || messages[1]?.role !== 'user') return undefined;
  let n = 0;                                                        // the name of a file never travels, whoever wrote the message
  const input = messages[1].content.replace(/^<owner_table name="[^"\n]*">$/gm, () => `<owner_table name="table${++n > 1 ? n : ''}.csv">`);
  if (!system.includes(PROMPTS['reader-again'].slice(0, 80))) return { name: 'read', vars: { input } };
  const again = readAgain(messages[2]?.content ?? '');
  return again ? { name: 'read', vars: { input, again } } : undefined;
}

/** Answers of api/: { text } · { refused: [...] } · { error }. */
async function readHosted(res: Response): Promise<string> {
  let body: any = null;
  try { body = await res.json(); } catch { /* handled below */ }
  if (body?.error === 'off') throw new ProviderError('no-ai', 'The hosted model is switched off');
  if (res.status === 429 || body?.error === 'unsure') throw new ProviderError('limit', body?.error === 'limit-visitor' ? 'You reached the free answers of today' : 'The hosted model reached its limit');
  if (res.status === 413) throw new ProviderError('too-long', 'The text is too long for the hosted model');
  if (res.status >= 500) throw new ProviderError('network', `The hosted model answered with an error (${res.status})`);
  if (!res.ok) throw new ProviderError('refused', `The hosted model refused the request (${res.status})`);
  if (Array.isArray(body?.refused)) {
    const e = new ProviderError('refused-text', 'The text did not pass the checks');
    e.refused = body.refused.map((b: any) => ({ what: String(b?.what ?? ''), piece: String(b?.piece ?? '') }));
    throw e;
  }
  if (typeof body?.text !== 'string' || body.text.trim() === '') throw new ProviderError('bad-answer', 'The hosted model sent an empty answer');
  return body.text;
}

/** Sends the name of a job and its variables, never the messages: the function (api/) writes them with our prompts. */
export function hosted(url: string, options: RemoteOptions = {}): Provider {
  const allowed = new Set(options.allowed ?? []);
  const go = options.fetch ?? ((u, i) => fetch(u, i));
  return {
    id: 'hosted', where: 'hosted', says: sentence(allowed, 'to a hosted model'),
    async ask(messages, o = {}) {
      checkConsent(messages, allowed);
      checkSize(messages, options.maxChars ?? 40_000);
      const job = o.job ?? readJob(messages);
      if (!job) throw new ProviderError('refused', 'The hosted model only does the three jobs of this page');
      const body = JSON.stringify({ job: job.name, vars: job.vars });
      return withRetry(options.timeoutMs ?? 45_000, o.signal, async (signal) =>
        readHosted(await go(url, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', body, signal })));
    },
  };
}

// ---- 3. the person's own key: any server that speaks the common chat format -----------------------------

export interface OwnKeyOptions extends RemoteOptions { baseUrl: string; model?: string; key?: string; extra?: object; id?: string; local?: boolean }

/** The key lives in this closure: it is not in the object, in the errors, or in any storage. */
export function ownKey({ key, ...options }: OwnKeyOptions): Provider {
  const allowed = new Set(options.allowed ?? []);
  const go = options.fetch ?? ((u, i) => fetch(u, i));
  const local = options.local ?? /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::|\/|$)/.test(options.baseUrl);
  return {
    id: options.id ?? 'own-key', where: local ? 'this-computer' : 'own-key',
    says: local ? 'The model runs on a server in this computer.' : sentence(allowed, 'to the service of your own key') + ' The key stays in the memory of this page.',
    async ask(messages, o = {}) {
      if (!local) checkConsent(messages, allowed);
      checkSize(messages, options.maxChars ?? 60_000);
      const body = JSON.stringify({
        ...(options.model ? { model: options.model } : {}), messages: bare(messages), temperature: o.temperature ?? 0, max_tokens: o.maxTokens ?? options.maxTokens ?? 1500,
        ...(o.schema ? { response_format: { type: 'json_schema', json_schema: { name: 'answer', schema: o.schema } } } : {}), ...options.extra,
      });
      return withRetry(options.timeoutMs ?? 60_000, o.signal, async (signal) =>
        readAnswer(await go(options.baseUrl.replace(/\/$/, '') + '/chat/completions', {
          method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) }, credentials: 'omit', referrerPolicy: 'no-referrer', body, signal,
        })));
    },
  };
}

function sentence(allowed: ReadonlySet<Carries>, where: string): string {
  const what = [allowed.has('typed') ? 'what you type' : '', allowed.has('file') ? 'the tables you add' : '', allowed.has('company') ? 'the figures of your company' : ''].filter(Boolean);
  return what.length === 0 ? `Nothing is sent ${where} until you agree.` : `Only ${what.join(', ').replace(/, ([^,]*)$/, ' and $1')} ${what.length > 1 || what[0].startsWith('the') ? 'are' : 'is'} sent ${where}.`;
}

// ---- 4. no model -------------------------------------------------------------------------------------------

export function noAI(): Provider {
  return {
    id: 'none', where: 'none', says: 'No AI: the form and the texts written by hand.',
    ask: () => Promise.reject(new ProviderError('no-ai', 'There is no model')),
  };
}

export interface Chain extends Provider { last(): string; failures(): { id: string; code: ProviderErrorCode; message: string }[] }

/** Tries the doors in order and remembers which one answered, so that the screen can say it. */
export function chain(doors: Provider[]): Chain {
  let used = 'none';
  let failed: { id: string; code: ProviderErrorCode; message: string }[] = [];
  return {
    id: 'chain', where: doors[0]?.where ?? 'none', says: doors.map((d) => d.says).join(' '),
    last: () => used, failures: () => failed,
    async ask(messages, o) {
      failed = [];
      for (const d of doors) {
        if (d.where === 'none') break;
        try { const text = await d.ask(messages, o); used = d.id; return text; }
        catch (e) {
          const err = e instanceof ProviderError ? e : new ProviderError('network', 'The model could not be reached');
          if (err.code === 'refused-text') throw err;             // it answered: the job tries again with the reasons
          failed.push({ id: d.id, code: err.code, message: err.message });
          if (o?.signal?.aborted) break;
        }
      }
      used = 'none';
      throw new ProviderError('no-ai', failed.length > 0 ? `No model could answer: ${failed.map((f) => `${f.id} (${f.code})`).join(', ')}` : 'There is no model');
    },
  };
}
