// What may go in and what may come out. The page sends the name of a job and its variables; both are rebuilt here
// field by field, so nothing that is not in this file can reach the model or go back to the visitor.

import { goodStory, goodWhy, parseList, tidyStory, type BusinessView, type News } from '../../ai/src/adversary.ts';
import { checkText, FACTS_OF, tidyText, type AdviceVars, type TaskId } from '../../ai/src/adviser.ts';
import { FIELD_KEYS, type FieldKey } from '../../ai/src/draft-to-company.ts';
import { EVENT_TYPES, type EventType } from '../../ai/src/engine-port.ts';
import { goodQuestion, tidyQuestion } from '../../ai/src/interviewer.ts';
import type { Job } from '../../ai/src/jobs.ts';
import type { Breach } from '../../ai/src/number-rule.ts';
import { findQuote, fold } from '../../ai/src/quotes.ts';
import { parseJson, PROTECTION_IDS } from '../../ai/src/reader.ts';
import type { Lang } from '../../ai/src/types.ts';
import { ordersIn, SECTORS } from '../../ai/src/verify.ts';

export interface Caps { input: number }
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
/** A name is short, in one line, and gives no orders. */
function name(x: unknown, max = 60): string {
  const s = text(x, max);
  if (/[\p{Cc}<>{}]/u.test(s) || ordersIn(s).length > 0) throw new Bad();
  return s;
}
const nameOrNull = (x: unknown) => (x === null ? null : name(x));
const LANGS: readonly Lang[] = ['en', 'es', 'pt', 'fr', 'de', 'hi'];
const BIG = 1e15;

export function cleanJob(body: unknown, caps: Caps): Job {
  const b = only(body, ['job', 'vars']);
  switch (one(b.job, ['read', 'ask', 'adversary', 'advise'] as const)) {
    case 'read': {
      const v = only(b.vars, ['input', 'again']);
      const input = text(v.input, caps.input);
      if (!boxed(input)) throw new Bad();
      return { name: 'read', vars: { input, ...(v.again !== undefined ? { again: text(v.again, 14_000) } : {}) } };
    }
    case 'ask': {
      const v = only(b.vars, ['lang', 'key', 'sector']);
      return { name: 'ask', vars: { lang: one(v.lang, LANGS), key: one(v.key, FIELD_KEYS) as FieldKey, ...(v.sector !== undefined ? { sector: one(v.sector, SECTORS) } : {}) } };
    }
    case 'adversary': {
      const v = only(b.vars, ['lang', 'view', 'news']);
      return { name: 'adversary', vars: { lang: one(v.lang, LANGS), view: viewIn(v.view), ...(v.news !== undefined ? { news: newsIn(v.news) } : {}) } };
    }
    case 'advise': {
      const v = only(b.vars, ['task', 'lang', 'facts', 'refused']);
      const task = one(v.task, Object.keys(FACTS_OF) as TaskId[]);
      const vars: AdviceVars = { task, lang: one(v.lang, LANGS), facts: list(v.facts, 20).map((x) => {
        const f = only(x, ['id', 'value']);
        return { id: one(f.id, FACTS_OF[task]), ...(f.value !== undefined ? { value: name(f.value, 300) } : {}) };
      }) };
      if (new Set(vars.facts.map((f) => f.id)).size !== vars.facts.length) throw new Bad();
      if (v.refused !== undefined) vars.refused = list(v.refused, 6).map((x) => {
        const r = only(x, ['what', 'piece']);
        return { what: one(r.what, WHATS), piece: text(r.piece, 40).replace(/[\p{Cc}<>{}]/gu, ' ') };
      });
      return { name: 'advise', vars };
    }
  }
}
const WHATS: Breach['what'][] = ['digit', 'number-word', 'unknown-fact', 'broken-mark', 'foreign-script', 'forbidden-word', 'other-language', 'wrong-meaning', 'no-text'];

/** The input of the reader is one or more boxes made by ownerInput(), with nothing outside them. */
function boxed(s: string): boolean {
  let open = '', boxes = 0;
  for (const line of s.split('\n')) {
    if (open === '') {
      if (line === '<owner_text>') open = '</owner_text>';
      else if (/^<owner_table name="[^"<>]{0,120}">$/.test(line)) open = '</owner_table>';
      else return false;
      if (++boxes > 9) return false;
    } else if (line === open) open = '';
  }
  return boxes > 0 && open === '';
}

function viewIn(x: unknown): BusinessView {
  const v = only(x, ['sector', 'sales_month', 'cash', 'best', 'worst', 'customers', 'suppliers', 'channels', 'library']);
  const pair = (p: unknown): [number, number] => { const [a, b, ...more] = list(p, 2); if (more.length > 0) throw new Bad(); return [number(a, 0, BIG), number(b, 0, BIG)]; };
  return {
    sector: one(v.sector, SECTORS), sales_month: number(v.sales_month, 0, BIG), cash: number(v.cash, 0, BIG), best: number(v.best, 1, 12), worst: number(v.worst, 1, 12),
    customers: list(v.customers, 20).map((c) => { const o = only(c, ['name', 'share', 'crowd', 'pays_in_days']); if (typeof o.crowd !== 'boolean') throw new Bad(); return { name: name(o.name), share: number(o.share, 0, 100), crowd: o.crowd, pays_in_days: number(o.pays_in_days, 0, 5000) }; }),
    suppliers: list(v.suppliers, 20).map((s) => { const o = only(s, ['name', 'cost_rate', 'stops_share']); return { name: name(o.name), cost_rate: number(o.cost_rate, 0, 100), stops_share: number(o.stops_share, 0, 100) }; }),
    channels: list(v.channels, 20).map((c) => { const o = only(c, ['name', 'share']); return { name: name(o.name), share: number(o.share, 0, 100) }; }),
    library: list(v.library, 40).map((b) => { const o = only(b, ['id', 'type', 'size', 'duration']); const id = text(o.id, 40); if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Bad(); return { id, type: one(o.type, EVENT_TYPES), size: pair(o.size), duration: pair(o.duration) }; }),
  };
}
const REASONS = ['bad-shape', 'unknown-type', 'no-like', 'like-of-another-type', 'no-target', 'repeated'] as const;
function newsIn(x: unknown): News {
  const v = only(x, ['round', 'results', 'refused']);
  const who = (o: Obj) => ({ type: one(o.type, EVENT_TYPES) as EventType, target_name: nameOrNull(o.target_name) });
  return {
    round: number(v.round, 1, 4),
    results: list(v.results, 5).map((r) => {
      const o = only(r, ['type', 'target_name', 'size', 'duration', 'room', 'lethal']);
      let lethal: News['results'][number]['lethal'] = null;
      if (o.lethal !== null) { const l = only(o.lethal, ['day', 'with']); lethal = { day: number(l.day, 0, 366), with: list(l.with, 3).map((w) => who(only(w, ['type', 'target_name']))) }; }
      return { ...who(o), size: number(o.size, 0, BIG), duration: number(o.duration, 0, 5000), room: number(o.room, -BIG, BIG), lethal };
    }),
    refused: list(v.refused, 5).map((r) => { const o = only(r, ['reason', 'type']); return { reason: one(o.reason, REASONS), ...(o.type !== undefined ? { type: one(o.type, EVENT_TYPES) as EventType } : {}) }; }),
  };
}

// ---- out --------------------------------------------------------------------------------------------------------

export type Out = { text: string } | { refused: Breach[] } | null;

/** The answer of the model, reduced to what the job may give. null = nothing usable. */
export function cleanAnswer(job: Job, raw: string): Out {
  switch (job.name) {
    case 'read': return { text: JSON.stringify(reading(parseJson(raw), job.vars.input)) };
    case 'ask': { const q = tidyQuestion(raw); return goodQuestion(q, job.vars.lang) ? { text: q } : null; }
    case 'advise': {
      const t = tidyText(raw), { task, lang, facts } = job.vars;
      const known = facts.map((f) => ({ id: f.id, text: '', value: f.value ?? '' }));
      const breaches = checkText(t, known, lang, task);
      // a letter that uses none of the facts it was given is not a letter of this company
      if (breaches.length === 0 && facts.length > 0 && !/\{\{/.test(t)) breaches.push({ what: 'no-text', piece: 'no fact was used' });
      return breaches.length === 0 ? { text: t } : { refused: breaches.slice(0, 6).map((b) => ({ what: b.what, piece: b.piece.slice(0, 40) })) };
    }
    case 'adversary': return { text: JSON.stringify(proposals(parseList(raw), job.vars.view, job.vars.lang)) };
  }
}

/** Only our words, the figures, and pieces that stand literally in the owner's input: the reader cannot be made to talk. */
function reading(raw: Obj | null, input: string): Obj {
  if (!raw) return {};
  const folded = fold(input);
  const literal = (x: string) => findQuote(folded, x).length > 0;
  const table = input.includes('<owner_table ');
  const said = (x: unknown, max = 300): string => {
    if (typeof x !== 'string' || x.length > max) return '';
    if (literal(x)) return x;
    // two or three cells of a row written together («Salaries,11900»): each one has to be there
    const cells = table ? x.split(/\s*[,|;]\s*/).filter((c) => c !== '') : [];
    return cells.length >= 2 && cells.length <= 4 && cells.every(literal) ? x : '';
  };
  const num = (x: unknown) => {
    if (!isObj(x)) return undefined;
    const cell = typeof x.cell === 'string' && /^[A-Z]{1,3}\d{1,4}$/.test(x.cell) ? x.cell : undefined;
    return { v: typeof x.v === 'number' && Number.isFinite(x.v) ? x.v : null, unit: UNITS.includes(String(x.unit)) ? x.unit : '', quote: said(x.quote), ...(cell ? { cell } : {}) };
  };
  const rows = (x: unknown, texts: string[], nums: string[]) => (Array.isArray(x) ? x.slice(0, 30) : []).filter(isObj).map((r) => ({
    ...Object.fromEntries(texts.filter((k) => r[k] !== undefined).map((k) => [k, said(r[k], 120)])), ...group(r, nums),
    ...(isObj(r.only_source) && typeof r.only_source.is === 'boolean' && nums.includes('replace_in') ? { only_source: { is: r.only_source.is, quote: said(r.only_source.quote) } } : {}),
  }));
  const group = (r: Obj, nums: string[]) => Object.fromEntries(nums.map((k) => [k, num(r[k])]).filter(([, v]) => v !== undefined));
  const months = (x: unknown) => (Array.isArray(x) ? x.slice(0, 12).map(Number).filter((m) => Number.isInteger(m) && m >= 1 && m <= 12) : undefined);
  const out: Obj = { ...group(raw, FLOWS) };
  if (SECTORS.includes(String(raw.sector))) out.sector = raw.sector;
  if (typeof raw.currency === 'string' && /^[A-Z]{3}$/.test(raw.currency)) out.currency = raw.currency;
  for (const k of ['best_months', 'worst_months']) { const m = months(raw[k]); if (m) out[k] = m; }
  if (raw.customers !== undefined) out.customers = rows(raw.customers, ['name'], ['amount', 'pays_in']);
  if (raw.suppliers !== undefined) out.suppliers = rows(raw.suppliers, ['name', 'what'], ['amount', 'paid_in', 'replace_in']);
  if (raw.loans !== undefined) out.loans = rows(raw.loans, ['name'], ['payment', 'months_left', 'balance']);
  if (raw.channels !== undefined) out.channels = rows(raw.channels, ['name'], ['share']);
  if (isObj(raw.small_customers)) out.small_customers = group(raw.small_customers, ['amount', 'pays_in']);
  if (isObj(raw.line)) out.line = group(raw.line, ['limit', 'drawn', 'rate']);
  if (isObj(raw.key_person)) out.key_person = { role: said(raw.key_person.role, 120), ...group(raw.key_person, ['share', 'replace_in']) };
  if (Array.isArray(raw.existing_protections)) {
    out.existing_protections = raw.existing_protections.slice(0, 20).filter(isObj).filter((p) => Object.hasOwn(PROTECTION_IDS, String(p.id))).map((p) => ({ id: p.id, quote: said(p.quote) }));
  }
  if (Array.isArray(raw.conflicts)) {
    out.conflicts = raw.conflicts.slice(0, 10).filter(isObj).filter((c) => FLOWS.includes(String(c.field)))
      .map((c) => ({ field: c.field, quotes: (Array.isArray(c.quotes) ? c.quotes : []).slice(0, 4).map((q) => said(q)).filter((q) => q !== '') }));
  }
  return out;
}
const UNITS = ['day', 'week', 'month', 'quarter', 'year', 'percent', 'days', 'months', 'times', 'money'];
const FLOWS = ['sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash', 'systems_share', 'premises_share'];

/** Five proposals at most; a story that breaks a rule is left out and the page writes its own. */
function proposals(raw: unknown[], view: BusinessView, lang: Lang): Obj[] {
  const names = new Map([...view.customers, ...view.suppliers, ...view.channels].map((x) => [fold(x.name).s.trim(), x.name]));
  const ids = new Set(view.library.map((b) => b.id));
  return raw.slice(0, 5).filter(isObj).map((r) => {
    const type = EVENT_TYPES.find((t) => t === r.type);
    const target = typeof r.target === 'string' ? names.get(fold(r.target).s.trim()) : undefined;
    const story = tidyStory(r.story), why = goodWhy(r.why_plausible, lang);
    return {
      ...(type ? { type } : {}), target: target ?? null, ...(typeof r.target === 'string' && !target ? { target: 'unknown' } : {}),
      ...(Number.isFinite(r.size) ? { size: r.size } : {}), ...(Number.isFinite(r.duration_days) ? { duration_days: r.duration_days } : {}), ...(ids.has(String(r.like)) ? { like: r.like } : {}),
      ...(type && goodStory(story, target !== undefined, type, lang) ? { story } : {}), ...(why ? { why_plausible: why } : {}),
    };
  });
}
