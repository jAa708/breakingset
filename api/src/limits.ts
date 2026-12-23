// How many answers may be given, and how much money they may cost: per visitor and minute, per visitor and day, per day, in all, and in
// dollars. A visitor is a hash of the address with a salt that changes every day and is thrown away with it.
// The counts are reserved before the model is called, in a store that adds one at a time. If the store cannot confirm, there is no call.

export interface Store {
  /** Adds n and gives the new count. It has to be atomic: two at once are two. */
  add(key: string, n: number, seconds: number): Promise<number>;
  /** Keeps the first value written under a key and gives it back. */
  once(key: string, value: string, seconds: number): Promise<string>;
}

/** The memory of one copy of the function. Exact inside it and unknown to the others: for tests, and for the owner who accepts it. */
export function memoryStore(now: () => number = Date.now, room = 5000): Store {
  const kept = new Map<string, { v: string; until: number }>();
  const get = (key: string) => {
    const x = kept.get(key);
    if (x && x.until <= now()) { kept.delete(key); return undefined; }
    return x?.v;
  };
  const put = (key: string, v: string, seconds: number) => {
    if (!kept.has(key) && kept.size >= room) {
      // Full: the visitors go first, oldest before newest; the counts of the day, of all, the money and the salt stay.
      for (const [k, x] of kept) if (x.until <= now()) kept.delete(k);
      for (const k of kept.keys()) { if (kept.size < room) break; if (k.startsWith('v:') || k.startsWith('m:')) kept.delete(k); }
    }
    kept.set(key, { v, until: now() + seconds * 1000 });
  };
  return {
    async add(key, n, seconds) { const v = Number(get(key) ?? 0) + n; put(key, String(v), seconds); return v; },
    async once(key, value, seconds) { const had = get(key); if (had !== undefined) return had; put(key, value, seconds); return value; },
  };
}

// ---- Cloudflare: one object counts for all the copies, one request at a time ---------------------------------------------

interface Storage { get(key: string): Promise<{ v: string; until: number } | undefined>; put(key: string, value: { v: string; until: number }): Promise<void>; delete(key: string): Promise<boolean>; list(): Promise<Map<string, { v: string; until: number }>>; getAlarm?(): Promise<number | null>; setAlarm?(at: number): Promise<void> }
/** The Durable Object. Its storage answers in order, so that two visitors at the same instant are two. */
export class Counter {
  storage: Storage;
  turn: Promise<unknown> = Promise.resolve();
  constructor(state: { storage: Storage }) { this.storage = state.storage; }
  fetch(request: Request): Promise<Response> {
    const work = this.turn.then(async () => {
      const { op, key, n, value, seconds } = (await request.json()) as { op: 'add' | 'once'; key: string; n: number; value: string; seconds: number };
      const now = Date.now(), kept = await this.storage.get(key), had = kept && kept.until > now ? kept.v : undefined;
      const v = op === 'add' ? String(Number(had ?? 0) + n) : had ?? value;
      if (op === 'add' || had === undefined) await this.storage.put(key, { v, until: now + seconds * 1000 });
      if (this.storage.setAlarm && !(await this.storage.getAlarm?.())) await this.storage.setAlarm(now + DAY * 1000);
      return new Response(JSON.stringify({ v }), { headers: { 'content-type': 'application/json' } });
    });
    this.turn = work.catch(() => undefined);
    return work;
  }
  /** Once a day: what is out of date is erased, the salt of yesterday first of all. */
  async alarm(): Promise<void> { for (const [k, x] of await this.storage.list()) if (x.until <= Date.now()) await this.storage.delete(k); }
}
export interface Namespace { idFromName(name: string): unknown; get(id: unknown): { fetch(url: string, init: RequestInit): Promise<Response> } }
export function counterStore(space: Namespace): Store {
  const ask = async (body: object): Promise<string> => {
    const res = await space.get(space.idFromName('all')).fetch('https://counter/', { method: 'POST', body: JSON.stringify(body) });
    const v = res.ok ? ((await res.json()) as { v?: unknown }).v : undefined;
    if (typeof v !== 'string') throw new Error('store');
    return v;
  };
  return {
    async add(key, n, seconds) { const v = Number(await ask({ op: 'add', key, n, seconds })); if (!Number.isFinite(v)) throw new Error('store'); return v; },
    once: (key, value, seconds) => ask({ op: 'once', key, value, seconds }),
  };
}

// ---- Vercel: Redis over HTTP, the store of its marketplace. INCRBY is atomic ------------------------------------------------

export function redisStore(url: string, token: string, go: (u: string, i: RequestInit) => Promise<Response>): Store {
  const run = async (commands: (string | number)[][]): Promise<unknown[]> => {
    const res = await go(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(commands), signal: AbortSignal.timeout(3000) });
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    if (!res.ok || !Array.isArray(out) || out.length !== commands.length || out.some((x) => x.error)) throw new Error('store');
    return out.map((x) => x.result);
  };
  return {
    async add(key, n, seconds) { const v = Number((await run([['INCRBY', key, n], ['EXPIRE', key, seconds]]))[0]); if (!Number.isFinite(v)) throw new Error('store'); return v; },
    async once(key, value, seconds) { const v = (await run([['SET', key, value, 'NX', 'EX', seconds], ['GET', key]]))[1]; if (typeof v !== 'string') throw new Error('store'); return v; },
  };
}

// ---- admitting a visitor -------------------------------------------------------------------------------------------------------

export interface Limits { visitorMinute: number; visitorDay: number; day: number; total: number; /** in millionths of a dollar; Infinity for a model that costs nothing */ money: number }
export type Verdict = 'ok' | 'limit-visitor' | 'limit-day' | 'limit-total' | 'limit-money' | 'unsure';

const DAY = 86400, LONG = 400 * DAY;

/** One address for a house: IPv6 hands out a whole block to each visitor. */
export function network(address: string): string {
  const a = address.trim().toLowerCase();
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(a);
  if (v4) return v4[1];
  if (!a.includes(':')) return a || 'unknown';
  const [head, tail] = a.split('%')[0].split('::');
  const left = head === '' ? [] : head.split(':'), right = tail === undefined || tail === '' ? [] : tail.split(':');
  const all = tail === undefined ? left : [...left, ...new Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
}

export async function visitorId(address: string, store: Store, day: string): Promise<string> {
  const fresh = hex(crypto.getRandomValues(new Uint8Array(16)));
  const salt = await store.once(`salt:${day}`, fresh, 2 * DAY);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${network(address)}`)))).slice(0, 32);
}
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Reserves the request and its highest possible cost. A refused attempt counts for its visitor, never for the others, and spends nothing. */
export async function admit(address: string, cost: number, limits: Limits, store: Store, near: Store, now: () => number): Promise<Verdict> {
  const day = new Date(now()).toISOString().slice(0, 10);
  try {
    const who = await visitorId(address, store, day);
    // the minute is counted in this copy: it stops a burst, it does not need to be exact
    if ((await near.add(`m:${who}:${Math.floor(now() / 60000)}`, 1, 60)) > limits.visitorMinute) return 'limit-visitor';
    if ((await store.add(`v:${day}:${who}`, 1, 2 * DAY)) > limits.visitorDay) return 'limit-visitor';
    if ((await store.add(`day:${day}`, 1, 2 * DAY)) > limits.day) return 'limit-day';
    if ((await store.add('total', 1, LONG)) > limits.total) return 'limit-total';
    if (cost > 0 && (await store.add('spent', cost, LONG)) > limits.money) { await store.add('spent', -cost, LONG); return 'limit-money'; }
    return 'ok';
  } catch { return 'unsure'; }
}
/** Gives back what was reserved and not used. If it fails, the reservation stays: it errs on the side of spending less. */
export async function settle(store: Store, reserved: number, used: number): Promise<void> {
  const back = Math.floor(reserved - used);
  if (back > 0) { try { await store.add('spent', -back, LONG); } catch { /* stays reserved */ } }
}
