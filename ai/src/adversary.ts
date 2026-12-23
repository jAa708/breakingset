// Job 3: look for the blow that the library does not list. The model proposes, code cuts every proposal to
// the range of the library blow it resembles, and the engine is the only referee.

import { EVENT_TYPES, type AimedBlow, type Company, type CompanyContext, type EnginePort, type Event, type EventType, type LibraryBlow, type SimResult } from './engine-port.ts';
import { fill, numberRule, type Fact, type Filled } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { forbiddenClaims } from './claims.ts';
import { fold } from './quotes.ts';
import { NAMES } from './engine-adapter.ts';
import { kindOf } from './kinds.ts';
import { isObject } from './verify.ts';
import type { Lang, Message, Provider } from './types.ts';

export const LABEL = 'proposed by the AI, judged by the engine';
/** A15: said beside every proposal. */
export const RANGE_NOTE = 'Size and days proposed by the AI, inside the range of the library.';
export const MAX_ROUNDS = 4;
const PER_ROUND = 5;

export interface Proposal {
  id: string;                         // 'P1', 'P2'…
  fact: Filled;                       // what the engine runs, in words written by code: «Harbour Hotel pays 45 days late for 3 months.»
  story: Filled;                      // the reason, for the screen: the words of the model, or `fact` when they break a rule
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
  lethal: { with: Partner[]; start: number; broke: number; chance: number } | null;
}
export interface Partner { id: string; name: string; type: EventType; target_name: string | null }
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
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Range of the library: from the mild case one in ten to the bad case one in ten, never beyond. A claim never costs more than a month of sales. */
export function rangeOf(b: LibraryBlow): { size: [number, number]; duration: [number, number] } {
  const mild = (median: number, bad: number) => (median > 0 && bad > 0 ? (median * median) / bad : 0);
  const most = Math.min(b.size.bad, b.type === 'lawsuit' ? 30 : Infinity);
  return {
    size: [Math.min(mild(b.size.median, b.size.bad), b.size.median, most), most],
    duration: [Math.max(1, Math.round(mild(b.duration.median, b.duration.bad))), Math.max(1, Math.min(365, Math.round(Math.max(b.duration.bad, b.duration.median))))],
  };
}

export function checkProposal(raw: unknown, company: Company, context: CompanyContext, library: LibraryBlow[], id: string, lang: Lang = 'en'): Proposal | Refused {
  if (!isObject(raw)) return { reason: 'bad-shape', said: raw };
  const type = String(raw.type ?? '') as EventType;
  if (!EVENT_TYPES.includes(type)) return { reason: 'unknown-type', said: raw };
  const like = library.find((b) => b.id === raw.like);
  if (!like) return { reason: 'no-like', said: raw };
  if (like.type !== type) return { reason: 'like-of-another-type', said: raw };
  const target = targetOf(type, unlabel(raw.target, company, context), company, context);
  if (target === undefined) return { reason: 'no-target', said: raw };
  const range = rangeOf(like);
  const size0 = Number(raw.size), days0 = Number(raw.duration_days);
  const size = clamp(Number.isFinite(size0) ? size0 : like.size.median, ...range.size);
  const duration = Math.round(clamp(Number.isFinite(days0) ? days0 : like.duration.median, ...range.duration));
  // «Hotel X cuts its orders by a third»: the fall is of that customer only, the engine takes the fall of all the sales
  const part = type === 'demand_fall' && typeof raw.target === 'string' ? targetOf('customer_lost', unlabel(raw.target, company, context), company, context) : undefined;
  const weight = part ? company.customers.find((c) => c.id === part.id)!.share : 1;
  const who = target && target.id !== 'rest' ? target.name : part?.name ?? null;
  const facts = [...storyFacts(type, size, duration, lang), ...(who ? [{ id: 'TARGET', text: 'who it is about', value: who }] : [])];
  const p = {
    id, type, target: target?.id ?? null, target_name: target?.name ?? part?.name ?? null, size: size * weight, duration, cut: size !== size0 || duration !== days0, like: like.id, chance: like.rate,
  };
  // the name is put here: the model only knows a label
  const said = placeTarget(tidyStory(raw.story), labelOf(target ?? part ?? null, company, context));
  const good = goodStory(said, !!(target || part), type, lang) && !(said.includes('{{TARGET}}') && !who);
  const fact = fill(handStory(type, who ? '{{TARGET}}' : null), facts);
  return { ...p, fact, story: good ? fill(said, facts) : fact, story_by: good ? 'model' : 'code', why: noLabel(goodWhy(raw.why_plausible, lang)) };
}
/** «C1» in a story becomes the mark that code fills with the name. */
export const placeTarget = (story: string, label: string | null): string => (label ? story.replace(new RegExp(`(?<![\\p{L}\\p{N}{])${label}(?![\\p{L}\\p{N}}])`, 'gu'), '{{TARGET}}') : story);
const LABEL_RE = /(?<![\p{L}\p{N}{])(?:C|S|CH)\d{1,2}(?![\p{L}\p{N}}])/u;
const noLabel = (why: string | null) => (why && LABEL_RE.test(why) ? null : why);

/** C1, S1, CH1: how customers, suppliers and channels are called outside this computer. */
type Named = { id: string; name: string };
function labels(company: Company, context: CompanyContext): Map<string, Named> {
  return new Map<string, Named>([...company.customers.map((c, i) => [`C${i + 1}`, c] as const), ...company.suppliers.map((x, i) => [`S${i + 1}`, x] as const), ...context.channels.map((c, i) => [`CH${i + 1}`, c] as const)]);
}
function labelOf(x: Named | null, company: Company, context: CompanyContext): string | null {
  if (!x) return null;
  for (const [label, y] of labels(company, context)) if (y.id === x.id) return label;
  return null;
}
const unlabel = (raw: unknown, company: Company, context: CompanyContext): unknown => (typeof raw === 'string' ? labels(company, context).get(raw.trim().toUpperCase())?.id ?? raw : raw);

/** The values bring their own unit: «{{DURATION}} days» is «{{DURATION}}». */
export function tidyStory(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').replace(/(\{\{(?:DURATION|SIZE)\}\})(?:[- ]?(?:%|(?:percent(?:age points)?|per cent|days?|months?|points?)(?![\p{L}])))?(?: of (?:sales|delay)(?![\p{L}]))?/gu, '$1').trim() : '';
}
/** Short, without a figure of its own, without a word of CLAIMS.md, and without an accusation when it names somebody. */
export function goodStory(said: string, named: boolean, type: EventType, lang: Lang): boolean {
  return said.length >= 10 && said.length <= 300 && !LABEL_RE.test(said) && !(named && ACCUSES.test(fold(said).s)) && numberRule(said, [...storyFacts(type, 1, 1, lang), { id: 'TARGET', text: '', value: '' }], lang).ok && forbiddenClaims(said, lang).length === 0 && !saysTheOpposite(said, type);
}

// «Sales increase and every bill is paid on time» is not the story of a fall in sales.
const L = '(?<![\\p{L}])', R = '(?![\\p{L}])';
const SELLS_MORE = new RegExp(`${L}(?:increas\\w*|grow(?:s|ing|th)?|improv\\w*|booms?|booming|record sales|better than ever|on time|punctual\\w*|every bill is paid|recover\\w*|profits?|aumenta\\w*|crece\\w*|mejora\\w*|puntual\\w*|a tiempo|cresce\\w*|melhora\\w*|em dia|augment\\w*|croissance|ameliore\\w*|a l'heure|steig\\w*|wachs\\w*|wachst|verbesser\\w*|punktlich|badh\\w*|sudhar\\w*)${R}`, 'u');
const CHEAPER = new RegExp(`${L}(?:cheaper|falls?|falling|drops?|lower|decreas\\w*|baja\\w*|barat\\w*|cae\\w*|desce\\w*|cai\\w*|baiss\\w*|moins cher\\w*|sink\\w*|billiger|fallt|sast\\w*)${R}`, 'u');
const PRICES: EventType[] = ['input_price', 'staff_cost', 'rates_up', 'currency'];
function saysTheOpposite(said: string, type: EventType): boolean {
  const s = fold(said).s;
  if (type === 'currency' || type === 'lawsuit' || type === 'credit_cut') return false;       // «the currency falls» is what makes purchases dearer
  return PRICES.includes(type) ? CHEAPER.test(s) : SELLS_MORE.test(s);
}
export function goodWhy(raw: unknown, lang: Lang): string | null {
  const why = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  return why.length >= 10 && why.length <= 300 && numberRule(why, [], lang).ok && forbiddenClaims(why, lang).length === 0 ? why : null;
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
  const who = name ?? 'One of them';
  const t: Record<EventType, string> = {
    customer_lost: `${who} stops buying.`, customer_late: `${who} pays {{SIZE}} later than usual, for {{DURATION}}.`, demand_fall: name ? `${who} buys {{SIZE}} less for {{DURATION}}.` : 'Sales fall by {{SIZE}} for {{DURATION}}.', supplier_fails: `${who} cannot deliver for {{DURATION}}.`,
    input_price: `What you buy${name ? ` from ${name}` : ''} gets {{SIZE}} dearer for {{DURATION}}.`, cyberattack: 'The computers stop for {{DURATION}}, at a cost of {{SIZE}}.', key_person: 'A key person is missing for {{DURATION}}, at a cost of {{SIZE}}.',
    credit_cut: 'The bank cuts the credit line.', rates_up: 'Interest rates go up by {{SIZE}} for {{DURATION}}.', premises_stop: 'The premises cannot be used for {{DURATION}}.', lawsuit: 'A claim costs {{SIZE}}.',
    channel_closed: `${who} stops selling for {{DURATION}}.`, staff_cost: 'Wages go up by {{SIZE}} for {{DURATION}}.', currency: 'A weaker currency makes purchases {{SIZE}} dearer for {{DURATION}}.',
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
    id: `ai_${p.id.toLowerCase()}`, name: SHORT[p.type].replace('{}', p.target_name ?? 'An input'), sentence: p.fact.text, type: p.type, target: p.target, per_year: like.rate,
    size: { median: p.size / spread, bad: p.size, max: p.size }, duration: { median: Math.max(1, Math.round(p.duration / longer)), bad: p.duration }, ...(like.share !== undefined ? { share: like.share } : {}),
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

const nameOf = (id: string | null, company: Company, context: CompanyContext): string | null =>
  id === null ? null : [...company.customers, ...company.suppliers, ...context.channels].find((x) => x.id === id)?.name ?? null;

/** Alone, then with every blow of the library that the company survives, then with the other proposals. */
export function weigh(p: Proposal, others: Proposal[], company: Company, context: CompanyContext, engine: EnginePort, j: Judge): Found {
  const e = toEvent(p, 0, company, context, engine.library);
  const alone = j.alone(e);
  if (alone.broke !== null) return { proposal: p, alone, lethal: { with: [], start: alone.start, broke: alone.broke, chance: p.chance } };
  let best: Found['lethal'] = null;
  const partners = [
    ...j.library.filter((b) => !b.lethal && !(b.event.type === p.type && b.event.target === p.target)).map((b) => ({ id: b.id, name: b.name, type: b.event.type, target_name: nameOf(b.event.target, company, context), event: b.event, chance: b.yearly })),
    ...others.filter((o) => !(o.type === p.type && o.target === p.target) && j.alone(toEvent(o, 0, company, context, engine.library)).broke === null)
      .map((o) => ({ id: o.id, name: o.story.text, type: o.type, target_name: o.target_name, event: toEvent(o, 0, company, context, engine.library), chance: o.chance })),
  ];
  for (const b of partners) {
    let hit: { start: number; broke: number } | null = null;
    for (const start of STARTS.filter((d) => d % 60 === 0)) {
      for (const gap of GAPS) for (const [first, next] of [[e, b.event], [b.event, e]]) {
        const r = engine.simulate(company, [{ ...first, day: start }, { ...next, day: start + gap }], context);
        if (r.broke !== null && (!hit || r.broke < hit.broke)) hit = { start, broke: r.broke };
      }
    }
    if (hit && (!best || p.chance * b.chance > best.chance)) best = { with: [{ id: b.id, name: b.name, type: b.type, target_name: b.target_name }], ...hit, chance: p.chance * b.chance };
  }
  return { proposal: p, alone, lethal: best };
}

// ---- the rounds ---------------------------------------------------------------------------------------------------

export interface AdversaryOptions {
  rounds?: number; lang?: Lang; signal?: AbortSignal;
  /** When a round starts, and as soon as the engine has judged each proposal: the page shows the attempts as they happen. */
  onRound?(round: number): void;
  onFound?(found: Found, round: number): void;
}

export async function adversary(company: Company, context: CompanyContext, engine: EnginePort, provider: Provider, options: AdversaryOptions = {}): Promise<AdversaryResult> {
  const out: AdversaryResult = { label: LABEL, in_survival: false, found: [], refused: [], rounds: 0, by: provider.id };
  if (provider.where === 'none') return out;
  const j = judge(company, context, engine);
  const rounds = clamp(options.rounds ?? MAX_ROUNDS, 1, MAX_ROUNDS);
  const lang = options.lang ?? 'en';
  const view = viewOf(company, context, engine.library);
  const seen = new Set<string>();
  let news: News | undefined;
  for (let round = 1; round <= rounds; round++) {
    options.onRound?.(round);
    let raw: unknown[];
    try {
      const vars: RoundVars = { lang, view, ...(news ? { news } : {}) };
      raw = parseList(await provider.ask(roundMessages(vars), { maxTokens: 1200, signal: options.signal, job: { name: 'adversary', vars } }));
    } catch { break; }
    out.rounds = round;
    const refused: News['refused'] = [], fresh: Found[] = [];
    const complain = (reason: Refused['reason'], r: unknown) => {
      out.refused.push({ reason, said: r });
      const type = isObject(r) ? EVENT_TYPES.find((t) => t === r.type) : undefined;
      refused.push({ reason, ...(type ? { type } : {}) });
    };
    for (const r of raw.slice(0, PER_ROUND)) {
      const p = checkProposal(r, company, context, engine.library, `P${out.found.length + 1}`, lang);
      if ('reason' in p) { complain(p.reason, r); continue; }
      const key = [p.type, p.target, p.like, p.size.toPrecision(3), p.duration].join('|');
      if (seen.has(key)) { complain('repeated', r); continue; }
      seen.add(key);
      const found = weigh(p, out.found.map((f) => f.proposal), company, context, engine, j);
      out.found.push(found); fresh.push(found);
      options.onFound?.(found, round);
    }
    if (out.found.filter((f) => f.lethal).length >= 3) break;
    news = { round, results: fresh.map((f) => outcomeOf(f, company, context)), refused };
  }
  out.found.sort((a, b) => Number(!!b.lethal) - Number(!!a.lethal) || (b.lethal && a.lethal ? b.lethal.chance - a.lethal.chance : a.alone.min_room - b.alone.min_room));
  return out;
}

// ---- what the model is told: made of figures and names, never of free text -------------------------------------------

export interface Outcome { type: EventType; target: string | null; size: number; duration: number; room: number; lethal: null | { day: number; with: { type: EventType; target: string | null }[] } }
export interface News { round: number; results: Outcome[]; refused: { reason: Refused['reason']; type?: EventType }[] }
export interface BusinessView {
  sector: string; sales_month: number; cash: number; best: number; worst: number;
  /** No names: a label, and the kind of business when a common word of its name says it. */
  customers: { label: string; kind?: string; share: number; crowd: boolean; pays_in_days: number }[];
  suppliers: { label: string; kind?: string; cost_rate: number; stops_share: number }[];
  channels: { label: string; kind?: string; share: number }[];
  library: { id: string; type: EventType; size: [number, number]; duration: [number, number] }[];
}
export interface RoundVars { lang: Lang; view: BusinessView; news?: News }

export function viewOf(company: Company, context: CompanyContext, library: LibraryBlow[]): BusinessView {
  const kind = (name: string) => { const k = kindOf(name); return k ? { kind: k } : {}; };
  return {
    sector: company.sector, sales_month: Math.round(company.revenue_per_day * 30.4375), cash: Math.round(company.cash),
    best: company.season.indexOf(Math.max(...company.season)) + 1, worst: company.season.indexOf(Math.min(...company.season)) + 1,
    customers: company.customers.slice(0, 20).map((c, i) => ({ label: `C${i + 1}`, ...(c.crowd ? {} : kind(c.name)), share: c.share, crowd: c.crowd, pays_in_days: c.pays_in_days })),
    suppliers: company.suppliers.slice(0, 20).map((s, i) => ({ label: `S${i + 1}`, ...kind(s.name), cost_rate: s.cost_rate, stops_share: s.stops_share })),
    channels: context.channels.slice(0, 20).map((c, i) => ({ label: `CH${i + 1}`, ...kind(c.name), share: c.share })),
    library: library.slice(0, 40).map((b) => ({ id: b.id, type: b.type, ...rangeOf(b) })),
  };
}
function outcomeOf(f: Found, company: Company, context: CompanyContext): Outcome {
  const p = f.proposal, label = (name: string | null) => (name === null ? null : [...labels(company, context)].find(([, x]) => x.name === name)?.[0] ?? null);
  return {
    type: p.type, target: label(p.target_name), size: p.size, duration: p.duration, room: Math.round(f.alone.min_room),
    lethal: f.lethal && { day: f.lethal.broke, with: f.lethal.with.map((w) => ({ type: w.type, target: label(w.target_name) })) },
  };
}

/** The messages of one round. The hosted function builds the same ones from the same variables. */
export function roundMessages({ view, news }: RoundVars): Message[] {
  const on = (x: { type: EventType; target: string | null }) => `${x.type}${x.target ? ` on ${x.target}` : ''}`;
  const told = !news ? 'This is the first round.' : [
    `Results of round ${news.round}, given by the engine:`,
    ...news.results.map((r) => `- ${on(r)}, size ${r.size.toPrecision(3)}, ${r.duration} days: ${!r.lethal ? `survived, lowest cash and credit left ${r.room}, also with every blow of the library`
      : r.lethal.with.length === 0 ? `the company ran out of cash on day ${r.lethal.day}` : `survived alone, ran out of cash on day ${r.lethal.day} together with ${r.lethal.with.map(on).join(' and ')}`}`),
    ...news.refused.map((r) => `- refused (${r.reason})${r.type ? `: ${r.type}` : ''}`),
    'Propose others: more likely, or able to break the company together with a blow it survives alone. Do not repeat a proposal.',
  ].join('\n');
  return [{ role: 'system', content: PROMPTS.adversary }, { role: 'user', content: `${describe(view)}\n\n${told}`, carries: ['company'] }];
}

const MEASURE: Record<EventType, string> = {
  customer_lost: 'part of what it owes that is never paid', customer_late: 'days of delay', demand_fall: 'part of the sales that goes', supplier_fails: 'not used', input_price: 'price rise as a fraction', cyberattack: 'cost in days of sales',
  key_person: 'cost in days of sales', credit_cut: 'not used', rates_up: 'rise as a fraction', premises_stop: 'cost in days of sales', lawsuit: 'cost in days of sales', channel_closed: 'not used', staff_cost: 'rise as a fraction', currency: 'rise as a fraction',
};

/** The business in a few lines: figures, labels and words of our own. Not one word of the owner. */
export function describe(v: BusinessView): string {
  const pc = (x: number) => `${Math.round(x * 100)} %`;
  const name = (x: { label: string; kind?: string }) => `${x.label}${x.kind ? `, ${x.kind}` : ''}`;
  return [
    'Business:', `- sector: ${v.sector}`, `- sales per month: ${v.sales_month}; cash: ${v.cash}; best month ${v.best}, worst month ${v.worst}`,
    ...v.customers.map((c) => `- customer ${name(c)}${c.crowd ? ' (many small ones, not a target)' : ''}: ${pc(c.share)} of sales, pays in ${c.pays_in_days} days`),
    ...v.suppliers.map((s) => `- supplier ${name(s)}: costs ${pc(s.cost_rate)} of sales, without it ${pc(s.stops_share)} of sales stop`),
    ...v.channels.map((c) => `- channel ${name(c)}: ${pc(c.share)} of sales`),
    '', 'Library of blows: id | type | what `size` measures and its range | range of `duration_days` | what it is',
    ...v.library.map((b) => `- ${b.id} | ${b.type} | ${MEASURE[b.type]}, ${b.size.map((x) => Number(x.toPrecision(2))).join(' to ')} | ${b.duration.join(' to ')} | ${NAMES[b.type]}`),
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
