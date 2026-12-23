// Job 3: look for the blow that the library does not list. The model proposes, code cuts every proposal to
// the range of the library blow it resembles, and the engine is the only referee.

import { EVENT_TYPES, type AimedBlow, type Company, type CompanyContext, type EnginePort, type Event, type EventType, type LibraryBlow, type SimResult } from './engine-port.ts';
import { fill, numberRule, type Fact, type Filled } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { forbiddenClaims } from './claims.ts';
import { fold } from './quotes.ts';
import { isObject } from './verify.ts';
import type { Lang, Provider } from './types.ts';

export const LABEL = 'proposed by the AI, judged by the engine';
export const MAX_ROUNDS = 4;
const PER_ROUND = 5;
const Z = 1.2815515655446004;

export interface Proposal {
  id: string;                         // 'P1', 'P2'…
  story: Filled;                      // the text for the screen; its figures come from here, not from the model
  story_by: 'model' | 'code';
  type: EventType;
  target: string | null; target_name: string | null;
  size: number; duration: number;     // after the cut
  cut: boolean;                       // the model asked for more or less than the library allows
  like: string;                       // library blow whose yearly chance it takes
  chance: number;                     // of one year
  why: string | null;
}
export type Refused = { reason: 'bad-shape' | 'unknown-type' | 'no-like' | 'like-of-another-type' | 'no-target' | 'repeated'; said: unknown };

export interface Found {
  proposal: Proposal;
  alone: SimResult & { start: number };                                   // at its worst start
  /** Smallest set that brings the company down: the proposal alone, or with one more blow that does not do it alone. */
  lethal: { with: { id: string; name: string }[]; start: number; broke: number; chance: number } | null;
}
export interface AdversaryResult {
  label: typeof LABEL;
  in_survival: false;                 // it never enters the percentage by itself: the person accepts it with toExtraBlow()
  found: Found[];                     // the lethal ones first, the most likely on top
  refused: Refused[];
  rounds: number;
  by: string;
}

// ---- one proposal ---------------------------------------------------------------------------------------------

const NEEDS: Partial<Record<EventType, 'customer' | 'supplier' | 'channel'>> = {
  customer_lost: 'customer', customer_late: 'customer', supplier_fails: 'supplier', input_price: 'supplier', channel_closed: 'channel',
};
const chanceOf = (rate: number) => 1 - Math.exp(-rate);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Range of the library: from the case one in ten on the mild side to the worst one it admits. */
export function rangeOf(b: LibraryBlow): { size: [number, number]; duration: [number, number] } {
  const mild = (median: number, bad: number) => (median > 0 && bad > 0 ? (median * median) / bad : 0);
  return {
    size: [Math.min(mild(b.size.median, b.size.bad), b.size.median), Math.max(b.size.max, b.size.bad)],
    duration: [Math.max(1, Math.round(mild(b.duration.median, b.duration.bad))), Math.max(1, Math.round(Math.max(b.duration.bad, b.duration.median)))],
  };
}

export function checkProposal(raw: unknown, company: Company, context: CompanyContext, library: LibraryBlow[], id: string, lang: Lang = 'en'): Proposal | Refused {
  if (!isObject(raw)) return { reason: 'bad-shape', said: raw };
  const type = String(raw.type ?? '') as EventType;
  if (!EVENT_TYPES.includes(type)) return { reason: 'unknown-type', said: raw };
  const like = library.find((b) => b.id === raw.like);
  if (!like) return { reason: 'no-like', said: raw };
  if (like.type !== type) return { reason: 'like-of-another-type', said: raw };
  const target = targetOf(type, raw.target, company, context);
  if (target === undefined) return { reason: 'no-target', said: raw };
  const range = rangeOf(like);
  const size0 = Number(raw.size), days0 = Number(raw.duration_days);
  const size = clamp(Number.isFinite(size0) ? size0 : like.size.median, ...range.size);
  const duration = Math.round(clamp(Number.isFinite(days0) ? days0 : like.duration.median, ...range.duration));
  // «Hotel X cuts its orders by a third»: the fall is of that customer only, the engine takes the fall of all the sales
  const part = type === 'demand_fall' && typeof raw.target === 'string' ? targetOf('customer_lost', raw.target, company, context) : undefined;
  const weight = part ? company.customers.find((c) => c.id === part.id)!.share : 1;
  const facts = storyFacts(type, size, duration, lang);
  const p = {
    id, type, target: target?.id ?? null, target_name: target?.name ?? part?.name ?? null, size: size * weight, duration, cut: size !== size0 || duration !== days0, like: like.id, chance: chanceOf(like.rate),
  };
  // the values bring their own unit: «{{DURATION}} days» is «{{DURATION}}»
  const said = typeof raw.story === 'string' ? raw.story.replace(/\s+/g, ' ').replace(/(\{\{(?:DURATION|SIZE)\}\})(?:[- ]?(?:%|(?:percent(?:age points)?|per cent|days?|months?|points?)(?![\p{L}])))?(?: of (?:sales|delay)(?![\p{L}]))?/gu, '$1').trim() : '';
  const good = !((target || part) && ACCUSES.test(fold(said).s)) && said.length >= 10 && said.length <= 300 && numberRule(said, facts, lang).ok && forbiddenClaims(said, lang).length === 0;
  const why = typeof raw.why_plausible === 'string' ? raw.why_plausible.replace(/\s+/g, ' ').trim() : '';
  return {
    ...p, story: good ? fill(said, facts) : fill(handStory(type, target && target.id !== 'rest' ? target.name : part?.name ?? null), facts), story_by: good ? 'model' : 'code',
    why: why.length >= 10 && why.length <= 300 && numberRule(why, [], lang).ok && forbiddenClaims(why, lang).length === 0 ? why : null,
  };
}

// A named customer may be a real company: no invented accusation about it may reach the screen.
const ACCUSES = new RegExp('(?<![\\p{L}])(?:audit\\w*|investigat\\w*|discrepan\\w*|fraud\\w*|scandal\\w*|corrupt\\w*|brib\\w*|illegal\\w*|crimin\\w*|launder\\w*|sanction\\w*|debts?|indebted|lawsuit|sued|police|raid\\w*|arrest\\w*|money trouble|cash[- ]?(?:flow )?(?:problems?|crisis|crunch|trouble)|financial (?:difficult\\w*|trouble|distress|restructuring)|' +
  'auditoria\\w*|investigac\\w*|fraude\\w*|escandalo\\w*|corrupcion|corrupcao|soborno\\w*|ilegal\\w*|delito\\w*|deudas?|dividas?|policia|enquete\\w*|scandale\\w*|dettes?|pots-de-vin|betrug\\w*|ermittlung\\w*|skandal\\w*|korrupt\\w*|schulden|strafbar\\w*|dhokha\\w*|ghotala\\w*|karz|\u0927\u094b\u0916\u093e\u0927\u0921\u093c\u0940|\u0918\u094b\u091f\u093e\u0932\u093e|\u0915\u0930\u094d\u091c)(?![\\p{L}])', 'u');
const SPANS: Record<Lang, [string, string, string, string]> = {
  en: ['days', 'months', 'days of sales', 'points'], es: ['días', 'meses', 'días de ventas', 'puntos'], pt: ['dias', 'meses', 'dias de vendas', 'pontos'], fr: ['jours', 'mois', 'jours de ventes', 'points'],
  de: ['Tage', 'Monate', 'Tagesumsätze', 'Punkte'], hi: ['दिन', 'महीने', 'दिन की बिक्री', 'अंक'],
};
const DAYS_OF_SALES: EventType[] = ['cyberattack', 'key_person', 'premises_stop', 'lawsuit'];
function storyFacts(type: EventType, size: number, duration: number, lang: Lang): Fact[] {
  const [days, months, ofSales, points] = SPANS[lang];
  const n = Math.max(1, Math.round(size));
  const big = type === 'customer_late' ? count(n, days, lang) : DAYS_OF_SALES.includes(type) ? count(n, ofSales, lang) : type === 'rates_up' ? `${Number((size * 100).toFixed(1))} ${points}` : `${Math.round(size * 100)} %`;
  return [
    { id: 'DURATION', text: 'how long it lasts', value: duration >= 60 ? count(Math.round(duration / 30.4375), months, lang) : count(duration, days, lang) },
    { id: 'SIZE', text: 'how big it is', value: big },
  ];
}
/** «1 day», not «1 days». Spans of two months or more never need it. */
function count(n: number, unit: string, lang: Lang): string {
  if (n !== 1 || lang === 'hi') return `${n} ${unit}`;
  return `1 ${lang === 'de' ? unit.replace(/^Tage$/, 'Tag').replace(/^Tagesumsätze$/, 'Tagesumsatz') : unit.replace(/^(days|días|dias|jours)/, (w) => w.slice(0, -1))}`;
}
function handStory(type: EventType, name: string | null): string {
  const who = name ?? 'the company';
  const t: Record<EventType, string> = {
    customer_lost: `${who} stops buying.`, customer_late: `${who} pays much later than usual.`, demand_fall: name ? `${name} cuts its orders for {{DURATION}}.` : 'Sales fall for {{DURATION}}.', supplier_fails: `${who} cannot deliver for {{DURATION}}.`,
    input_price: `What you buy${name ? ` from ${name}` : ''} gets dearer for {{DURATION}}.`, cyberattack: 'The computers stop for {{DURATION}}.', key_person: 'A key person leaves and is missed for {{DURATION}}.',
    credit_cut: 'The bank closes the credit line.', rates_up: 'Interest rates go up for {{DURATION}}.', premises_stop: 'The premises cannot be used for {{DURATION}}.', lawsuit: 'A claim has to be paid.',
    channel_closed: `${who} stops selling for {{DURATION}}.`, staff_cost: 'Wages go up for {{DURATION}}.', currency: 'A weaker currency makes purchases dearer for {{DURATION}}.',
  };
  return t[type];
}

/** The target by id or by name; undefined when the type needs one and it does not exist. */
function targetOf(type: EventType, raw: unknown, company: Company, context: CompanyContext): { id: string; name: string } | null | undefined {
  const kind = NEEDS[type];
  if (!kind) return null;
  const list: { id: string; name: string; crowd?: boolean }[] = kind === 'customer' ? company.customers : kind === 'supplier' ? company.suppliers : context.channels;
  const s = typeof raw === 'string' ? fold(raw).s.trim() : '';
  const hit = s === '' ? undefined : list.find((x) => fold(x.id).s === s) ?? list.find((x) => fold(x.name).s.trim() === s);
  if (!hit) return type === 'input_price' && (raw === null || raw === undefined) ? null : undefined;
  if (kind === 'customer' && hit.crowd) return undefined;                 // a crowd does not leave on one day
  return { id: hit.id, name: hit.name };
}

export function toEvent(p: Proposal, day: number, company: Company, context: CompanyContext, library: LibraryBlow[]): Event {
  const like = library.find((b) => b.id === p.like);
  const stop: Partial<Record<EventType, number | undefined>> = { cyberattack: context.systems_share, key_person: context.key_person_share, premises_stop: context.premises_share };
  const channel = p.type === 'channel_closed' ? context.channels.find((c) => c.id === p.target)?.share : undefined;
  return { type: p.type, target: p.target, day, size: p.size, duration: p.duration, share: channel ?? stop[p.type] ?? like?.share ?? 0 };
}

/** A blow of the AI once the person accepts it: the form that core/src/types.ts takes in `extra_blows`. */
export interface ExtraBlow {
  id: string; name: string; sentence: string; type: EventType; target: string | null; per_year: number;
  size: { median: number; bad: number; max: number }; duration: { median: number; bad: number }; share?: number;
}
const SHORT: Record<EventType, string> = {
  customer_lost: '{} stops buying', customer_late: '{} pays late', demand_fall: 'Sales fall', supplier_fails: '{} cannot deliver', input_price: '{} gets dearer', cyberattack: 'Computers stop', key_person: 'Key person missing',
  credit_cut: 'Credit line cut', rates_up: 'Rates go up', premises_stop: 'Premises closed', lawsuit: 'A claim', channel_closed: '{} closes', staff_cost: 'Wages go up', currency: 'Weaker currency',
};
/** How often it happens is that of the library blow it resembles; its size and days are the ones the engine judged. */
export function toExtraBlow(p: Proposal, library: LibraryBlow[]): ExtraBlow {
  const like = library.find((b) => b.id === p.like)!;
  const spread = like.size.median > 0 ? like.size.bad / like.size.median : 1, longer = like.duration.median > 0 ? like.duration.bad / like.duration.median : 1;
  return {
    id: `ai_${p.id.toLowerCase()}`, name: SHORT[p.type].replace('{}', p.target_name ?? 'An input'), sentence: p.story.text, type: p.type, target: p.target, per_year: like.rate,
    size: { median: p.size / spread, bad: p.size, max: Math.max(like.size.max, p.size) }, duration: { median: Math.max(1, Math.round(p.duration / longer)), bad: p.duration }, ...(like.share !== undefined ? { share: like.share } : {}),
  };
}

// ---- the referee -----------------------------------------------------------------------------------------------

const STARTS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const GAPS = [0, 30, 60, 90];
const worse = (a: SimResult, b: SimResult) => (a.broke !== null && b.broke !== null ? a.broke < b.broke : a.broke !== null ? true : b.broke !== null ? false : a.min_room < b.min_room);

export interface Judge { alone(e: Event): SimResult & { start: number }; library: (AimedBlow & { lethal: boolean; result: SimResult })[] }

export function judge(company: Company, context: CompanyContext, engine: EnginePort): Judge {
  const alone = (e: Event) => {
    let best: (SimResult & { start: number }) | null = null;
    for (const day of STARTS) {
      const r = { ...engine.simulate(company, [{ ...e, day }], context), start: day };
      if (!best || worse(r, best)) best = r;
    }
    return best!;
  };
  return { alone, library: engine.blows(company, context).map((b) => { const result = alone(b.event); return { ...b, result, lethal: result.broke !== null }; }) };
}

/** Alone, then with every blow of the library that the company survives, then with the other proposals. */
export function weigh(p: Proposal, others: Proposal[], company: Company, context: CompanyContext, engine: EnginePort, j: Judge): Found {
  const e = toEvent(p, 0, company, context, engine.library);
  const alone = j.alone(e);
  if (alone.broke !== null) return { proposal: p, alone, lethal: { with: [], start: alone.start, broke: alone.broke, chance: p.chance } };
  let best: Found['lethal'] = null;
  const partners = [
    ...j.library.filter((b) => !b.lethal && !(b.event.type === p.type && b.event.target === p.target)).map((b) => ({ id: b.id, name: b.name, event: b.event, chance: chanceOf(b.yearly) })),
    ...others.filter((o) => !(o.type === p.type && o.target === p.target) && j.alone(toEvent(o, 0, company, context, engine.library)).broke === null)
      .map((o) => ({ id: o.id, name: o.story.text, event: toEvent(o, 0, company, context, engine.library), chance: o.chance })),
  ];
  for (const b of partners) {
    let hit: { start: number; broke: number } | null = null;
    for (const start of STARTS.filter((d) => d % 60 === 0)) {
      for (const gap of GAPS) for (const [first, next] of [[e, b.event], [b.event, e]]) {
        const r = engine.simulate(company, [{ ...first, day: start }, { ...next, day: start + gap }], context);
        if (r.broke !== null && (!hit || r.broke < hit.broke)) hit = { start, broke: r.broke };
      }
    }
    if (hit && (!best || p.chance * b.chance > best.chance)) best = { with: [{ id: b.id, name: b.name }], ...hit, chance: p.chance * b.chance };
  }
  return { proposal: p, alone, lethal: best };
}

// ---- the rounds ---------------------------------------------------------------------------------------------------

export interface AdversaryOptions { rounds?: number; lang?: Lang; signal?: AbortSignal }

export async function adversary(company: Company, context: CompanyContext, engine: EnginePort, provider: Provider, options: AdversaryOptions = {}): Promise<AdversaryResult> {
  const out: AdversaryResult = { label: LABEL, in_survival: false, found: [], refused: [], rounds: 0, by: provider.id };
  if (provider.where === 'none') return out;
  const j = judge(company, context, engine);
  const rounds = clamp(options.rounds ?? MAX_ROUNDS, 1, MAX_ROUNDS);
  const lang = options.lang ?? 'en';
  const seen = new Set<string>();
  let news = 'This is the first round.';
  for (let round = 1; round <= rounds; round++) {
    let raw: unknown[];
    try {
      const answer = await provider.ask([
        { role: 'system', content: PROMPTS.adversary },
        { role: 'user', content: `${describe(company, context, engine.library)}\n\n${news}`, carries: ['company'] },
      ], { maxTokens: 1200, signal: options.signal });
      raw = parseList(answer);
    } catch { break; }
    out.rounds = round;
    const fresh: Proposal[] = [], complaints: string[] = [];
    for (const r of raw.slice(0, PER_ROUND)) {
      const p = checkProposal(r, company, context, engine.library, `P${out.found.length + fresh.length + 1}`, lang);
      if ('reason' in p) { out.refused.push(p); complaints.push(`- refused (${p.reason}): ${JSON.stringify(r).slice(0, 160)}`); continue; }
      const key = [p.type, p.target, p.like, p.size.toPrecision(3), p.duration].join('|');
      if (seen.has(key)) { out.refused.push({ reason: 'repeated', said: r }); complaints.push(`- refused (repeated): ${p.type} ${p.target_name ?? ''}`); continue; }
      seen.add(key); fresh.push(p);
    }
    const before = out.found.map((f) => f.proposal);
    fresh.forEach((p, i) => out.found.push(weigh(p, [...before, ...fresh.slice(0, i)], company, context, engine, j)));
    const lethal = out.found.filter((f) => f.lethal);
    if (round === rounds || lethal.length >= 3) break;
    news = [`Results of round ${round}, given by the engine:`, ...out.found.slice(-PER_ROUND).map(outcome), ...complaints,
      'Propose others: more likely, or able to break the company together with a blow it survives alone.'].join('\n');
  }
  out.found.sort((a, b) => Number(!!b.lethal) - Number(!!a.lethal) || (b.lethal && a.lethal ? b.lethal.chance - a.lethal.chance : a.alone.min_room - b.alone.min_room));
  return out;
}

function outcome(f: Found): string {
  const p = f.proposal;
  const what = `${p.type}${p.target_name ? ` on ${p.target_name}` : ''}, size ${p.size.toPrecision(3)}, ${p.duration} days`;
  if (!f.lethal) return `- ${what}: survived, lowest cash and credit left ${Math.round(f.alone.min_room)}, also with every blow of the library`;
  if (f.lethal.with.length === 0) return `- ${what}: the company ran out of cash on day ${f.lethal.broke}`;
  return `- ${what}: survived alone, ran out of cash on day ${f.lethal.broke} together with ${f.lethal.with.map((w) => w.name).join(' and ')}`;
}

const MEASURE: Record<EventType, string> = {
  customer_lost: 'part of what it owes that is never paid', customer_late: 'days of delay', demand_fall: 'part of the sales that goes', supplier_fails: 'not used', input_price: 'price rise as a fraction', cyberattack: 'cost in days of sales',
  key_person: 'cost in days of sales', credit_cut: 'not used', rates_up: 'rise as a fraction', premises_stop: 'cost in days of sales', lawsuit: 'cost in days of sales', channel_closed: 'not used', staff_cost: 'rise as a fraction', currency: 'rise as a fraction',
};

/** The business in a few lines. No word of the owner goes in except names, and those as data. */
export function describe(company: Company, context: CompanyContext, library: LibraryBlow[]): string {
  const pc = (x: number) => `${Math.round(x * 100)} %`;
  const name = (s: string) => JSON.stringify(s.slice(0, 60));
  const best = company.season.indexOf(Math.max(...company.season)) + 1, worst = company.season.indexOf(Math.min(...company.season)) + 1;
  return [
    'Business:', `- sector: ${company.sector}`, `- sales per month: ${Math.round(company.revenue_per_day * 30.4375)}; cash: ${Math.round(company.cash)}; best month ${best}, worst month ${worst}`,
    ...company.customers.map((c) => `- customer ${name(c.name)}${c.crowd ? ' (many small ones, not a target)' : ''}: ${pc(c.share)} of sales, pays in ${c.pays_in_days} days`),
    ...company.suppliers.map((s) => `- supplier ${name(s.name)}: costs ${pc(s.cost_rate)} of sales, without it ${pc(s.stops_share)} of sales stop`),
    ...context.channels.map((c) => `- channel ${name(c.name)}: ${pc(c.share)} of sales`),
    '', 'Library of blows: id | type | what `size` measures and its range | range of `duration_days` | what it is',
    ...library.map((b) => { const r = rangeOf(b); return `- ${b.id} | ${b.type} | ${MEASURE[b.type]}, ${r.size.map((x) => Number(x.toPrecision(2))).join(' to ')} | ${r.duration.join(' to ')} | ${b.name}`; }),
  ].join('\n');
}

export function parseList(text: string): unknown[] {
  const clean = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const a = clean.indexOf('['), b = clean.lastIndexOf(']');
  for (const s of [clean.slice(a, b + 1), clean.slice(clean.indexOf('{'), clean.lastIndexOf('}') + 1)]) {
    try {
      const v = JSON.parse(s.replace(/,\s*([}\]])/g, '$1'));
      if (Array.isArray(v)) return v;
      if (isObject(v)) return Array.isArray(v.proposals) ? v.proposals : [v];
    } catch { /* next */ }
  }
  return [];
}
