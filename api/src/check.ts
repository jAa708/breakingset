// What may go in and what may come out. The page sends the name of a job and its variables; both are rebuilt here
// field by field, so nothing that is not in this file can reach the model or go back to the visitor.
// There is no free text among them: sectors, kinds and countries of our own lists, labels and figures. What an owner writes has no way in.

import { MAX_ROUNDS, parseList, readProposal, REASONS, type BusinessView, type News, type Weak } from '../../ai/src/adversary.ts';
import { cleanCauses, MOST_PAIRS, type PairSeen } from '../../ai/src/cause.ts';
import { countryName, KIND_NAMES, PLACE_NAMES, THING_NAMES } from '../../ai/src/kinds.ts';
import { EVENT_TYPES, type EventType } from '../../ai/src/engine-port.ts';
import type { Job } from '../../ai/src/jobs.ts';
import type { Lang } from '../../ai/src/types.ts';
import { SECTORS } from '../../ai/src/verify.ts';

export class Bad extends Error {
  code: 'bad-request' | 'too-long';
  constructor(code: 'bad-request' | 'too-long' = 'bad-request') { super(code); this.code = code; }
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

// ---- in -------------------------------------------------------------------------------------------------------

/** An object with these names and no other. */
function only(x: unknown, names: string[]): Obj {
  if (!isObj(x) || Object.keys(x).some((k) => !names.includes(k))) throw new Bad();
  return x;
}
function text(x: unknown, max: number): string {
  if (typeof x !== 'string') throw new Bad();
  if (x.length > max) throw new Bad('too-long');
  return x;
}
function one<T extends string>(x: unknown, of: readonly T[]): T {
  if (typeof x !== 'string' || !of.includes(x as T)) throw new Bad();
  return x as T;
}
function number(x: unknown, min: number, max: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max) throw new Bad();
  return x;
}
function list(x: unknown, max: number): unknown[] {
  if (!Array.isArray(x) || x.length > max) throw new Bad();
  return x;
}
const label = (x: unknown): string => { const s = text(x, 4); if (!/^(?:C|S|CH)\d{1,2}$/.test(s)) throw new Bad(); return s; };
const labelOrNull = (x: unknown) => (x === null ? null : label(x));
const kind = (x: unknown) => (x === undefined ? {} : { kind: one(x, KIND_NAMES) });
/** A field that may be missing. */
const maybe = <K extends string, V>(k: K, x: unknown, read: (x: unknown) => V) => (x === undefined ? {} : { [k]: read(x) }) as { [P in K]?: V };
const part = (x: unknown) => number(x, 0, 100);
const things = (x: unknown) => list(x, 4).map((t) => one(t, THING_NAMES));
const LANGS: readonly Lang[] = ['en', 'es', 'pt', 'fr', 'de', 'hi'];
const BIG = 1e15;

export function cleanJob(body: unknown): Job {
  const b = only(body, ['job', 'vars']);
  switch (one(b.job, ['adversary', 'cause'] as const)) {
    case 'adversary': {
      const v = only(b.vars, ['lang', 'view', 'round', 'weak', 'news']);
      return { name: 'adversary', vars: { lang: one(v.lang, LANGS), view: viewIn(v.view), round: number(v.round, 1, MAX_ROUNDS), weak: weakIn(v.weak), ...(v.news !== undefined ? { news: newsIn(v.news) } : {}) } };
    }
    // one question: the turns did not win in the proof (evidence/cause), so what an earlier turn said has no way in either
    case 'cause': {
      const v = only(b.vars, ['view', 'pairs', 'turn']);
      return { name: 'cause', vars: { view: viewIn(v.view), pairs: pairsIn(v.pairs), turn: number(v.turn, 1, 1) } };
    }
  }
}
function pairsIn(x: unknown): PairSeen[] {
  const pairs = list(x, MOST_PAIRS).map((p): PairSeen => {
    const o = only(p, ['id', 'blows']), id = text(o.id, 3), [a, b, ...more] = list(o.blows, 2).map((w) => on(only(w, ['type', 'target'])));
    if (!/^P\d{1,2}$/.test(id) || !a || !b || more.length > 0) throw new Bad();
    return { id, blows: [a, b] };
  });
  if (pairs.length === 0) throw new Bad();
  return pairs;
}

function viewIn(x: unknown): BusinessView {
  const v = only(x, ['sector', 'trade', 'country', 'people', 'premises_share', 'machines_share', 'sales_month', 'cash', 'best', 'worst', 'customers', 'suppliers', 'channels', 'library']);
  const pair = (p: unknown): [number, number] => { const [a, b, ...more] = list(p, 2); if (more.length > 0) throw new Bad(); return [number(a, 0, BIG), number(b, 0, BIG)]; };
  const country = (c: unknown) => { const s = text(c, 2); if (!countryName(s)) throw new Bad(); return s; };
  return {
    sector: one(v.sector, SECTORS), ...maybe('trade', v.trade, (t) => list(t, 4).map((w) => one(w, [...THING_NAMES, ...KIND_NAMES]))), ...maybe('country', v.country, country), ...maybe('people', v.people, (n) => number(n, 0, 1e7)),
    ...maybe('premises_share', v.premises_share, part), ...maybe('machines_share', v.machines_share, part), sales_month: number(v.sales_month, 0, BIG), cash: number(v.cash, 0, BIG), best: month(v.best), worst: month(v.worst),
    customers: list(v.customers, 20).map((c) => { const o = only(c, ['label', 'kind', 'sells', 'share', 'crowd', 'pays_in_days', 'wages']); if (typeof o.crowd !== 'boolean') throw new Bad(); return { label: label(o.label), ...kind(o.kind), ...maybe('sells', o.sells, things), share: part(o.share), crowd: o.crowd, pays_in_days: number(o.pays_in_days, -366, 5000), ...maybe('wages', o.wages, part) }; }),
    suppliers: list(v.suppliers, 20).map((s) => { const o = only(s, ['label', 'kind', 'sells', 'from', 'cost_rate', 'stops_share', 'stock_days']); return { label: label(o.label), ...kind(o.kind), ...maybe('sells', o.sells, things), ...maybe('from', o.from, (p) => one(p, PLACE_NAMES)), cost_rate: part(o.cost_rate), stops_share: part(o.stops_share), ...maybe('stock_days', o.stock_days, (d) => number(d, 0, 5000)) }; }),
    channels: list(v.channels, 20).map((c) => { const o = only(c, ['label', 'kind', 'share']); return { label: label(o.label), ...kind(o.kind), share: number(o.share, 0, 100) }; }),
    library: list(v.library, 40).map((b) => { const o = only(b, ['id', 'type', 'size', 'duration']); const id = text(o.id, 40); if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Bad(); return { id, type: one(o.type, EVENT_TYPES), size: pair(o.size), duration: pair(o.duration) }; }),
  };
}
const month = (x: unknown) => { const m = number(x, 1, 12); if (!Number.isInteger(m)) throw new Bad(); return m; };
const on = (o: Obj) => ({ type: one(o.type, EVENT_TYPES) as EventType, target: labelOrNull(o.target) });
function weakIn(x: unknown): Weak {
  const v = only(x, ['month', 'first', 'room', 'blows']);
  return { month: month(v.month), first: month(v.first), room: number(v.room, -BIG, BIG), blows: list(v.blows, 3).map((b) => on(only(b, ['type', 'target']))) };
}
function newsIn(x: unknown): News {
  const v = only(x, ['results', 'refused']);
  return {
    results: list(v.results, 6).map((r) => {
      const o = only(r, ['events', 'room', 'lethal']);
      let lethal: News['results'][number]['lethal'] = null;
      if (o.lethal !== null) { const l = only(o.lethal, ['day', 'with']); lethal = { day: number(l.day, 0, 366), with: list(l.with, 3).map((w) => on(only(w, ['type', 'target']))) }; }
      return { events: list(o.events, 2).map((e) => { const q = only(e, ['type', 'target', 'size', 'days']); return { ...on(q), size: number(q.size, 0, BIG), days: number(q.days, 0, 5000) }; }), room: number(o.room, -BIG, BIG), lethal };
    }),
    refused: list(v.refused, REASONS.length).map((r) => one(r, REASONS)),
  };
}

// ---- out --------------------------------------------------------------------------------------------------------

export type Out = { text: string } | null;

/** The answer of the model, reduced to what the job may give. null = nothing usable. */
export function cleanAnswer(job: Job, raw: string): Out {
  switch (job.name) {
    // The same rules as on the page: a proposal that breaks one does not come back, only the reason does.
    case 'cause': return { text: JSON.stringify(cleanCauses(raw, job.vars)) };
    case 'adversary': return { text: JSON.stringify(parseList(raw).slice(0, 6).map((p) => { const t = readProposal(p, job.vars.view, job.vars.lang); return 'reason' in t ? { refused: t.reason } : t; })) };
  }
}
