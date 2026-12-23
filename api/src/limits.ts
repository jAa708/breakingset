// How many answers may be given: per visitor and minute, per visitor and day, per day, and in all.
// A visitor is a hash of the address with a salt that changes every day and is thrown away with it.

export interface Store {
  /** Adds one and gives the new count. */
  add(key: string, seconds: number): Promise<number>;
  /** Keeps the first value written under a key and gives it back. */
  once(key: string, value: string, seconds: number): Promise<string>;
}

export function memoryStore(now: () => number = Date.now, room = 5000): Store {
  const kept = new Map<string, { v: string; until: number }>();
  const get = (key: string) => {
    const x = kept.get(key);
    if (x && x.until <= now()) { kept.delete(key); return undefined; }
    return x?.v;
  };
  const put = (key: string, v: string, seconds: number) => {
    if (!kept.has(key) && kept.size >= room) {
      // Full: the visitors go first, oldest before newest; the counts of the day, of all and the salt stay.
      for (const [k, x] of kept) if (x.until <= now()) kept.delete(k);
      for (const k of kept.keys()) { if (kept.size < room) break; if (k.startsWith('v:') || k.startsWith('m:')) kept.delete(k); }
    }
    kept.set(key, { v, until: now() + seconds * 1000 });
  };
  return {
    async add(key, seconds) { const n = Number(get(key) ?? 0) + 1; put(key, String(n), seconds); return n; },
    async once(key, value, seconds) { const had = get(key); if (had !== undefined) return had; put(key, value, seconds); return value; },
  };
}

/** Workers KV. It is not atomic: two requests at the same instant may count as one. The cap of the key is the last wall. */
export interface KV { get(key: string): Promise<string | null>; put(key: string, value: string, o: { expirationTtl: number }): Promise<void> }
export function kvStore(kv: KV): Store {
  return {
    async add(key, seconds) { const n = Number((await kv.get(key)) ?? 0) + 1; await kv.put(key, String(n), { expirationTtl: Math.max(60, seconds) }); return n; },
    async once(key, value, seconds) { const had = await kv.get(key); if (had) return had; await kv.put(key, value, { expirationTtl: Math.max(60, seconds) }); return value; },
  };
}

/** Redis over HTTP (the store that Vercel offers in its marketplace). Counts are exact. */
export function redisStore(url: string, token: string, go: (u: string, i: RequestInit) => Promise<Response>): Store {
  const run = async (commands: (string | number)[][]): Promise<unknown[]> => {
    const res = await go(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(commands), signal: AbortSignal.timeout(3000) });
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    if (!res.ok || !Array.isArray(out) || out.some((x) => x.error)) throw new Error('store');
    return out.map((x) => x.result);
  };
  return {
    async add(key, seconds) { const n = Number((await run([['INCRBY', key, 1], ['EXPIRE', key, seconds]]))[0]); if (!Number.isFinite(n)) throw new Error('store'); return n; },
    async once(key, value, seconds) { return String((await run([['SET', key, value, 'NX', 'EX', seconds], ['GET', key]]))[1] ?? value); },
  };
}

export interface Limits { visitorMinute: number; visitorDay: number; day: number; total: number }
export type Verdict = 'ok' | 'limit-visitor' | 'limit-day' | 'limit-total';

const DAY = 86400;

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

/** Counts first and asks later: an attempt that is refused still counts for its visitor, never for the others. */
export async function admit(address: string, limits: Limits, store: Store, near: Store, now: () => number): Promise<Verdict> {
  const day = new Date(now()).toISOString().slice(0, 10);
  const ask = async (s: Store): Promise<Verdict> => {
    const who = await visitorId(address, s, day);
    // the minute is counted here, without the store: it stops a burst, it does not need to be exact
    if ((await near.add(`m:${who}:${Math.floor(now() / 60000)}`, 60)) > limits.visitorMinute) return 'limit-visitor';
    if ((await s.add(`v:${day}:${who}`, 2 * DAY)) > limits.visitorDay) return 'limit-visitor';
    if ((await s.add(`day:${day}`, 2 * DAY)) > limits.day) return 'limit-day';
    if ((await s.add('total', 400 * DAY)) > limits.total) return 'limit-total';
    return 'ok';
  };
  // If the store does not answer, the counts of this instance are used rather than none.
  try { return await ask(store); } catch { return ask(near); }
}
