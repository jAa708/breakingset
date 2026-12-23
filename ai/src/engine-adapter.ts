// Plugs the real engine (engine/src/index.ts) into the port. The engine is handed over, not imported, so that
// the page can pass the copy that runs in its worker and the tests can pass the source.

import type { AimedBlow, Company, CompanyContext, EnginePort, Event, EventType, LibraryBlow } from './engine-port.ts';

interface Spec {
  type: EventType; r: number; size: { median: number; bad: number; max: number }; duration: { median: number; bad: number };
  share?: number; travels_with?: Partial<Record<EventType, number>>; id?: string; name?: string;
}
type EngineContext = { channels?: { id: string; name?: string; share: number }[]; systems_share?: number; key_person_share?: number; premises_share?: number };
/** The three functions of the engine that are used here. */
export interface EngineModule {
  simulate(c: Company, events: readonly Event[], salesPath: ArrayLike<number>, H: number, opts?: object): { broke: number | null; min_room: number; min_room_day: number };
  stress(c: Company, context: EngineContext, opts: { paths: number; seed: number; library: readonly Spec[] }): { brokeByDay: ArrayLike<number> };
  buildBlows(c: Company, context: EngineContext, library: readonly Spec[]): (Spec & { target: string | null; share: number })[];
}

export const NAMES: Record<EventType, string> = {
  customer_lost: 'a customer stops buying', customer_late: 'a customer pays late', demand_fall: 'sales fall', supplier_fails: 'a supplier stops delivering', input_price: 'an input gets dearer', cyberattack: 'the computers are attacked',
  key_person: 'a key person leaves', credit_cut: 'the bank cuts the credit line', rates_up: 'interest rates go up', premises_stop: 'the premises cannot be used', lawsuit: 'a claim has to be paid', channel_closed: 'a sales channel closes',
  staff_cost: 'wages go up', currency: 'a weaker currency makes purchases dearer',
};
const YEAR = 365;
const NORMAL = new Array(12).fill(1);

/** Only the names the engine knows: it stops at an unknown one. */
export function engineContext(x: CompanyContext): EngineContext {
  return {
    channels: x.channels.map(({ id, name, share }) => ({ id, name, share })),
    ...(x.systems_share !== undefined ? { systems_share: x.systems_share } : {}), ...(x.key_person_share !== undefined ? { key_person_share: x.key_person_share } : {}),
    ...(x.premises_share !== undefined ? { premises_share: x.premises_share } : {}),
  };
}
/** The time the owner says it takes to replace the key person takes the place of the typical one. */
export function libraryFor<T extends Spec>(x: CompanyContext, library: readonly T[]): T[] {
  const days = x.key_person_days;
  if (!days) return [...library];
  return library.map((b) => (b.type === 'key_person' ? { ...b, duration: { median: days, bad: Math.max(days, Math.round((days * b.duration.bad) / Math.max(1, b.duration.median))) } } : b));
}

/** The bare engine with a list of blows already in its own units. */
export function engineFrom(engine: EngineModule, blows: readonly Spec[]): EnginePort {
  const seen = new Map<string, number>();
  const library: LibraryBlow[] = blows.map((b) => {
    const base = b.id ?? b.type, n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { id: n === 1 ? base : `${base}_${n}`, type: b.type, name: b.name ?? NAMES[b.type], rate: b.r, size: b.size, duration: b.duration, ...(b.share !== undefined ? { share: b.share } : {}) };
  });
  return {
    library,
    simulate: (c, events) => { const r = engine.simulate(c, events, NORMAL, YEAR); return { broke: r.broke, min_room: r.min_room, min_room_day: r.min_room_day }; },
    survival: (c, x, o) => { const r = engine.stress(c, engineContext(x), { paths: o.paths, seed: o.seed, library: libraryFor(x, blows) }); return 1 - r.brokeByDay[r.brokeByDay.length - 1]; },
    blows: (c, x) => libraryFor(x, blows).flatMap((spec, i) => engine.buildBlows(c, engineContext(x), [spec]).map((b): AimedBlow => {
      const who = b.target === null ? undefined : [...c.customers, ...c.suppliers, ...x.channels].find((t) => t.id === b.target)?.name;
      return {
        id: b.target === null ? library[i].id : `${library[i].id}:${b.target}`, like: library[i].id, name: library[i].name + (who ? ` (${who})` : ''),
        event: { type: b.type, target: b.target, day: 0, size: b.size.bad, duration: Math.max(1, Math.round(b.duration.bad)), share: b.share }, yearly: b.r,
      };
    })),
  };
}

// ---- the engine with the real data -------------------------------------------------------------------------------
// data/blows.json speaks in the units of its sources (pounds, years of pay): core/ turns them into those of the engine
// for each company, so the product goes through it.

interface CoreBlow {
  key: string; id: string; type: EventType; target: string | null; name: string; per_year: number;
  size: { median: number; bad: number; max: number }; days: { median: number; bad: number }; share: { typical: number; bad: number } | null;
}
export interface CoreModule {
  survival(company: Company, context: object, options: object): number;
  open(company: Company, context: object, options: object): { infos: CoreBlow[] };
}

/** `options` goes to core as it is (the library of sales, the edits of the person…). */
export function engineFromCore(core: CoreModule, engine: Pick<EngineModule, 'simulate'>, company: Company, context: CompanyContext, options: object = {}): EnginePort {
  const list = (c: Company, x: CompanyContext) => core.open(c, x, { ...options, years: 1 }).infos;
  const library = new Map<string, LibraryBlow>();
  for (const b of list(company, context)) {
    if (!library.has(b.id)) library.set(b.id, { id: b.id, type: b.type, name: NAMES[b.type], rate: b.per_year, size: b.size, duration: b.days, ...(b.share ? { share: b.share.typical } : {}) });
  }
  return {
    library: [...library.values()],
    simulate: (c, events) => { const r = engine.simulate(c, events, NORMAL, YEAR); return { broke: r.broke, min_room: r.min_room, min_room_day: r.min_room_day }; },
    survival: (c, x, o) => core.survival(c, x, { ...options, years: o.paths, seed: o.seed }),
    blows: (c, x) => list(c, x).map((b): AimedBlow => ({
      id: b.key, like: b.id, name: b.name, yearly: b.per_year,
      event: { type: b.type, target: b.target, day: 0, size: b.size.bad, duration: Math.max(1, Math.round(b.days.bad)), share: b.share?.bad ?? 0 },
    })),
  };
}
