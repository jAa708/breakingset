// How many answers may be given, and how much money they may cost: per visitor and minute, per visitor and day, per day, in all, and in
// dollars. A visitor is a hash of the address with a salt that changes every day and is thrown away with it.
// The counts are reserved before the model is called, in a store that adds one at a time. If the store cannot confirm, there is no call.

export interface Store {
  /** Adds n and gives the new count. It has to be atomic: two at once are two. */
  add(key: string, n: number, seconds: number): Promise<number>;
  /** Keeps the first value written under a key and gives it back. */
  once(key: string, value: string, seconds: number): Promise<string>;
  /** All of these or none, in one step: the place of the first one that would pass its limit, or -1 when all are booked. */
  reserve?(all: Booking[]): Promise<number>;
}
export interface Booking { key: string; n: number; max: number; seconds: number }
/** For the counts of the whole life: they do not go out of date by themselves. */
export const FOREVER = Infinity;
/** A count that a store really gave: «null» and «» are not zero. */
function counted(x: unknown): number {
  const v = typeof x === 'number' ? x : typeof x === 'string' && /^-?\d{1,15}$/.test(x) ? Number(x) : NaN;
  if (!Number.isSafeInteger(v)) throw new Error('store');
  return v;
}
/** The first booking that does not fit in what is left. */
const over = (all: Booking[], now: (key: string) => number) => all.findIndex((b) => now(b.key) + b.n > b.max);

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
    async reserve(all) { const at = over(all, (k) => Number(get(k) ?? 0)); if (at < 0) for (const b of all) put(b.key, String(Number(get(b.key) ?? 0) + b.n), b.seconds); return at; },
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
      const { op, key, n, value, seconds, all } = (await request.json()) as { op: 'add' | 'once' | 'reserve'; key: string; n: number; value: string; seconds: number | null; all: (Omit<Booking, 'max' | 'seconds'> & { max: number | null; seconds: number | null })[] };
      // in JSON the infinite is written null: a limit that nobody passes, and a count for the whole life
      const now = Date.now(), until = (s: number | null) => (s === null ? Infinity : now + s * 1000), held = async (k: string) => { const x = await this.storage.get(k); return x && x.until > now ? x.v : undefined; };
      let v: string;
      if (op === 'reserve') {
        const had = new Map<string, number>();
        for (const b of all) had.set(b.key, Number((await held(b.key)) ?? 0));
        const at = over(all.map((b) => ({ ...b, max: b.max ?? Infinity, seconds: b.seconds ?? Infinity })), (k) => had.get(k)!);
        if (at < 0) for (const b of all) await this.storage.put(b.key, { v: String(had.get(b.key)! + b.n), until: until(b.seconds) });
        v = String(at);
      } else {
        const had = await held(key);
        v = op === 'add' ? String(Number(had ?? 0) + n) : had ?? value;
        if (op === 'add' || had === undefined) await this.storage.put(key, { v, until: until(seconds) });
      }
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
    async add(key, n, seconds) { return counted(await ask({ op: 'add', key, n, seconds })); },
    async reserve(all) { return counted(await ask({ op: 'reserve', all })); },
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
    async add(key, n, seconds) {
      const [v, set] = await run([['INCRBY', key, n], ...(seconds === FOREVER ? [] : [['EXPIRE', key, seconds]])]);
      if (seconds !== FOREVER && counted(set) !== 1) throw new Error('store');                  // a count that would never go out of date is not the one that was asked for
      return counted(v);
    },
    async once(key, value, seconds) { const v = (await run([['SET', key, value, 'NX', 'EX', seconds], ['GET', key]]))[1]; if (typeof v !== 'string') throw new Error('store'); return v; },
  };
}

// ---- admitting a visitor -------------------------------------------------------------------------------------------------------

export interface Limits {
  /** Counted by each copy of the function, in its memory: it stops a burst of one visitor. It is not a cap; the other four are, and they are shared. */
  visitorMinute: number;
  visitorDay: number; day: number;
  /** of the whole life, until the owner starts a new count with `round` */
  total: number; /** in millionths of a dollar; Infinity for a model that costs nothing */ money: number;
  round?: string;
}
export type Verdict = 'ok' | 'limit-visitor' | 'limit-day' | 'limit-total' | 'limit-money' | 'unsure';

const DAY = 86400;
/** «total», «spent»: with another word from the owner they start again from zero. */
const life = (name: 'total' | 'spent' | 'over', round = '') => (round ? `${name}:${round}` : name);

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

/** Books the request and its highest possible cost: every shared count or none. What is refused spends nothing, of anybody. */
export async function admit(address: string, cost: number, limits: Limits, store: Store, near: Store, now: () => number): Promise<Verdict> {
  const day = new Date(now()).toISOString().slice(0, 10);
  try {
    const who = await visitorId(address, store, day);
    if ((await near.add(`m:${who}:${Math.floor(now() / 60000)}`, 1, 60)) > limits.visitorMinute) return 'limit-visitor';
    const all: Booking[] = [
      { key: `v:${day}:${who}`, n: 1, max: limits.visitorDay, seconds: 2 * DAY }, { key: `day:${day}`, n: 1, max: limits.day, seconds: 2 * DAY }, { key: life('total', limits.round), n: 1, max: limits.total, seconds: FOREVER },
      ...(cost > 0 ? [{ key: life('spent', limits.round), n: cost, max: limits.money, seconds: FOREVER }] : []),
    ];
    const at = store.reserve ? await store.reserve(all) : await oneByOne(store, all);
    return at < 0 ? 'ok' : (['limit-visitor', 'limit-day', 'limit-total', 'limit-money'] as const)[at];
  } catch { return 'unsure'; }
}
/** For a store that only knows how to add: what was booked is given back when one of them does not fit, or when the store stops answering. For an instant
 *  the others see a count that is too high: it errs on the side of answering less. */
async function oneByOne(store: Store, all: Booking[]): Promise<number> {
  const done: Booking[] = [], undo = async () => { for (const b of done) { try { await store.add(b.key, -b.n, b.seconds); } catch { /* it stays booked */ } } };
  for (let i = 0; i < all.length; i++) {
    let v: number;
    try { v = await store.add(all[i].key, all[i].n, all[i].seconds); } catch (e) { await undo(); throw e; }
    done.push(all[i]);
    if (v > all[i].max) { await undo(); return i; }
  }
  return -1;
}
/** What was booked and not used comes back, and what was spent beyond it is added, so that the next decision knows of it. If the store fails, the booking stays. */
export async function settle(store: Store, reserved: number, used: number, round?: string): Promise<void> {
  const more = Math.ceil(used - reserved);
  if (more === 0 || !Number.isFinite(more)) return;
  try {
    await store.add(life('spent', round), more, FOREVER);
    if (more > 0) await store.add(life('over', round), 1, FOREVER);                             // how many times the service charged more than the most we had worked out: the prices or the model have to be looked at
  } catch { /* stays booked */ }
}
