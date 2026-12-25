// Job 3: look for the blow that the library does not list. The model proposes in two steps (ideas without a figure, then the events they
// bring), code refuses what the library already says and cuts every size to its range, and the engine is the only referee.

import { EVENT_TYPES, type Answer, type Company, type CompanyContext, type EnginePort, type Event, type EventType, type ExtraBlow, type LibraryBlow, type SimResult, type WorstYear } from './engine-port.ts';
import { fill, numberRule, type Fact, type Filled } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { forbiddenClaims } from './claims.ts';
import { fold } from './quotes.ts';
import { countryName, kindOf, placeIn, thingsIn } from './kinds.ts';
import { inside, isAbout, isPlural, manyDo, namesSomebody, notTold, overlap, ownWords, saysHowLong, saysMore, stems, stockCause, withoutSpans } from './specific.ts';
import { isObject } from './verify.ts';
import type { Lang, Message, Provider } from './types.ts';
import { fallsIn, monthOfStory, type Year } from './when.ts';

export type { ExtraBlow } from './engine-port.ts';

export const LABEL = 'proposed by the AI, judged by the engine';
/** A15: said beside every proposal. */
export const RANGE_NOTE = 'Size and days proposed by the AI, inside the range of the library.';
export const MAX_ROUNDS = 4;
/** What the screen shows at most. */
export const SHOWN = 3;
const PER_ROUND = 6;

/** One event as the engine runs it. */
export interface Run {
  type: EventType;
  target: string | null;              // id, as the engine takes it: null for a customer that buys less, because the engine takes the fall of all the sales
  target_name: string | null;
  size: number; duration: number;     // after the cut, rounded as the sentence says them; of a customer that buys less, its own percentage
  least?: number;                     // a supplier stays away at least the days that this company needs to replace it: the engine plays them, so the sentence says them
  said: number;                       // the size in the words of the sentence: the part of ITS orders
  cut: boolean;                       // the model asked for more or less than the library allows
  like: string;                       // library blow whose yearly chance it takes
  share?: number;                     // part of the sales that stops: of THIS platform, or of this company without computers, person or premises. Judged and accepted with the same one
}
export interface Proposal extends Run {   // the fields of `Run` are those of its first event
  id: string;                         // 'P1', 'P2'…
  fact: Filled;                       // what the engine runs, in words written by code: «In October, the wax maker cannot deliver for 21 days, and 30 days later the inns buy 30 % less for 2 months.»
  story: Filled;                      // the reason: words of the model without one figure, with the names put back by code
  story_by: 'model';                  // a proposal without a good story is refused: what makes it worth showing is the story
  events: Run[];                      // one or two, judged as one
  later: number;                      // days between the two
  told: string;                       // the story with its labels, before the names: «Summer Inn» is not a season
  month: number | null;               // 1 to 12 when the only time that the story names is a month: the worst start falls in it, or the proposal is refused
  chance: number;                     // of one year: that of the rarest library blow it resembles. Only to put them in order
  why: string | null;
  lang: Lang;
  order: number;                      // place in the answer of the model, which puts the most believable first
}
export const REASONS = ['bad-shape', 'unknown-type', 'no-like', 'no-target', 'in-library', 'common-cause', 'not-about-it', 'says-figures', 'accuses', 'names-somebody', 'words', 'opposite', 'says-more', 'not-told', 'repeated', 'wrong-date', 'contained'] as const;
export type Refused = { reason: (typeof REASONS)[number]; said: unknown };

export interface Found {
  proposal: Proposal;
  alone: SimResult & { start: number };                                   // on the worst start that the search of the page finds
  /** The proposal alone, or with one more blow of the library that does not do it alone. */
  lethal: { with: Partner[]; start: number; broke: number; chance: number } | null;
  needed: number | null;              // part of the worst case proposed by the AI that is enough, 0 to 1: `proposal` is already cut to it. null when it does not apply
  sooner: number | null;              // for a company that runs out of cash with no blow: how many days earlier it happens
  plays: string[];                    // what the engine plays of each event, in its words: to print under the idea
  /** What can be done about it: the measure of the list that answers it, found by the engine. null: none does. Only in the ideas of `found` that end without cash. */
  answer?: Answer | null;
  /** The same in one line, always with something to do. */
  todo?: string;
}
const NO_ANSWER = 'Nothing in our list of protections answers this one by itself. Take it to your accountant as it is: the cause, the days and what is missing.';
export interface Partner { id: string; name: string; type: EventType; target_name: string | null }
export interface AdversaryResult {
  label: typeof LABEL;
  in_survival: false;                 // it never enters the percentage by itself: the person accepts it with toExtraBlows()
  /** For the screen: at most three that leave it without cash, the ones that need least on top. If none does, the one that came closest, alone. */
  found: Found[];
  reached: boolean;                   // false: `found` holds only the one that came closest, and `alone.min_room` is what was left
  judged: Found[];                    // every one that the engine judged, in order
  broke_without: number | null;       // day on which the company runs out of cash with no blow at all
  refused: Refused[];
  rounds: number;
  by: string;
}

// ---- one proposal, in the words of the model ---------------------------------------------------------------------------
// This part knows labels and ranges and nothing else, so the hosted function runs exactly the same rules.

export interface Told { story: string; events: { type: EventType; target: string | null; size: number; days: number }[]; later: number; month: number | null; why: string | null }

/** What makes extra shifts believable: the work goes on by another road. */
const STOPS: EventType[] = ['premises_stop', 'supplier_fails', 'channel_closed', 'lawsuit', 'cyberattack'];
type NeedsKind = 'customers' | 'suppliers' | 'channels';
const NEEDS: Partial<Record<EventType, NeedsKind>> = { customer_lost: 'customers', customer_late: 'customers', supplier_fails: 'suppliers', input_price: 'suppliers', channel_closed: 'channels' };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Its days say nothing by themselves: a customer that leaves does not come back in the year, and a claim is paid once. */
export const FIXED: EventType[] = ['customer_lost', 'credit_cut', 'lawsuit'];
const SHORTEST = 14;
/** A cause with a story passes: an outbreak does not keep the customers away for a year. The falls that last are already in the library. */
export const PASSING: EventType[] = ['demand_fall', 'customer_late'];
export const HALF_YEAR = 183;

/** Range of the library: never beyond the bad case one in ten. A shorter blow than the usual one is allowed, because its cause is a particular one. A claim never costs more than a month of sales. */
export function rangeOf(b: LibraryBlow): { size: [number, number]; duration: [number, number] } {
  const mild = (median: number, bad: number) => (median > 0 && bad > 0 ? (median * median) / bad : 0);
  const most = Math.min(b.size.bad, b.type === 'lawsuit' ? 30 : Infinity), longest = Math.max(1, Math.min(365, Math.round(Math.max(b.duration.bad, b.duration.median))));
  return {
    size: [Math.min(mild(b.size.median, b.size.bad), b.size.median, most), most],
    duration: [FIXED.includes(b.type) ? longest : clamp(Math.round(mild(b.duration.median, b.duration.bad)), 1, Math.min(SHORTEST, longest)), longest],
  };
}
/** The library blow of the same kind: its range and its chance are the ones used. With several, the one that happens most often comes first in core. */
export const likeOf = <T extends { type: EventType; size: unknown }>(library: readonly T[], type: EventType): T | undefined => library.find((b) => b.type === type);

export const LABEL_RE = /(?<![\p{L}\p{N}{])(?:C|S|CH)\d{1,2}(?![\p{L}\p{N}}])/gu;
export const labelsIn = (s: string) => [...new Set(s.match(LABEL_RE) ?? [])];
const oneLine = (x: unknown) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '');

/** «The hospital C1», «C1 (the hospital)» and «customer C1» are «C1»: code puts the whole name in its place. */
export function tidyStory(raw: unknown, view: BusinessView): string {
  let s = oneLine(raw).replace(/^["«“]|["»”]$/g, '').replace(/\s*[;—–]\s*/g, ', ').replace(/[.\s]+$/, '');
  for (const x of [...view.customers, ...view.suppliers, ...view.channels]) {
    const words = ['main', 'biggest', 'largest', 'customers?', 'clients?', 'suppliers?', 'channels?', 'group', 'company', ...`${x.kind ?? ''} ${'sells' in x ? (x.sells ?? []).join(' ') : ''}`.split(/[^\p{L}]+/u).filter((w) => w.length > 2 && w !== 'and')].map((w) => fold(w).s.replace(/s$/, 's?')).join('|');
    const own = fold(x.kind ?? '-').s.split(/[^\p{L}]+/u).filter((w) => w.length > 2 && w !== 'and').join('|') || '-';
    s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:the|a|an|its|our) )?(?:(?:${words}) ){0,3}${x.label}(?![\\p{L}\\p{N}])(?: (?:(?:small|other|many) )*(?:customers|clients)(?!\\p{L})| \\([^)]*\\)|, (?:the|a|an) (?:(?:${words}) ?){1,3},| (?:the|a|an) (?:${words})(?!\\p{L})|(?: (?:(?:casual|regular|young|loyal) )?(?:${own}))+(?!\\p{L}))?`, 'giu'), x.label);
  }
  return withoutSpans(s);
}

/** Four exceptions, only for the cause of a pair (cause.ts), where they are the thing itself and no accusation nor filler: the audit of a certificate, a bank that lends nothing on old invoices, a minimum wage that the law raises when the pair has the wages in it, and a bank that lends on invoices and lends less when there are fewer. */
const PAPER = /(?<![\p{L}])(?:certificat\w*|accredit\w*|licen[cs]e\w*|permit|approval|hygiene rating)(?![\p{L}])/u, OLD_INVOICES = /(?<![\p{L}])(?:invoices?|bills?)(?![\p{L}])/u, BANK = /(?<![\p{L}])(?:the bank|its bank|lender|credit line)(?![\p{L}])/gu;
const DESK = /(?<![\p{L}])(?:accounts payable|finance (?:team|department|system)|payment (?:system|platform|process\w*)|invoicing (?:system|platform)|billing (?:system|process\w*)|procurement (?:process|system))(?![\p{L}])/gu;
/** Decided after the first answers were read (evidence/cause/PLAN.md): the table counts with it and without it. */
export const legalWage = (story: string, types: EventType[]): boolean => types.includes('staff_cost') && /(?<![\p{L}])minimum wage(?![\p{L}])/u.test(fold(story).s) && !/(?<![\p{L}])(?:agree\w*|bargain\w*|unions?|strikes?|negotiat\w*)(?![\p{L}])/u.test(fold(story).s);
/** What leaves a company with fewer invoices, and how the sentence has to say it. */
const FEWER_BY: EventType[] = ['customer_lost', 'demand_fall', 'supplier_fails', 'premises_stop', 'channel_closed'];
const FEWER_INVOICES = /lends? on (?:the|its|your|their) (?:unpaid )?invoices[^.]*(?:fewer|less|no new)|(?:fewer|no new) (?:\p{L}+ )?invoices/u;
/** A person of the company who falls ill is a blow of the list. A guest who does is what a claim is about. */
const GUEST_ILL = /(?<![\p{L}])(guests?|diners?|eaters?|patients?|children|people|somebody|customers|visitors) (?:who \p{L}+ )?falls? ill(?![\p{L}])/gu;
function withoutExceptions(story: string, types: EventType[]): string {
  const s = (legalWage(story, types) ? fold(story).s.replace(/minimum wage/g, 'it') : fold(story).s).replace(GUEST_ILL, '$1 are harmed').replace(/(?<![\p{L}])retires? (?=(?:the|its|that|this|an?|old) )/gu, 'withdraws '), paper = PAPER.test(s) ? s.replace(/(?<![\p{L}])(?:re)?audit(?:s|ed|or|ors)?(?![\p{L}])/gu, 'check') : s;
  if (types.includes('credit_cut') && types.some((t) => FEWER_BY.includes(t)) && FEWER_INVOICES.test(s)) return paper.replace(BANK, 'it');
  // An invoice only grows old when somebody pays late: with any other blow beside it, the bank is the common cause of any business. How it grew old is part of that chain: its desk, its system, its approvals.
  return types.includes('credit_cut') && types.includes('customer_late') && OLD_INVOICES.test(s) ? paper.replace(DESK, 'it').replace(BANK, 'it') : paper;
}
/** «C1 moves its volume to carriers that hold it» and «C1 stops booking courses» are orders that stop. */
const TAKES_AWAY = /(?<![\p{L}])(?:moves?|shifts?|diverts?|switch(?:es)?|takes?|sends?|gives?) (?:all )?(?:its|their|the)?\s?(?:\w+ )?(?:volumes?|loads?|orders?|business|contracts?|works?|goods|visits|custom|freight|deliveries|elsewhere)(?![\p{L}])|(?<![\p{L}])(?:stops? (?:placing (?:\w+ )?orders|\p{Ll}+ing)|does (?:that|the|its) work itself)(?![\p{L}])/giu;
/** `cause`: the sentence tells the one cause of two blows, so it needs both events. 'library': it was written beforehand for the trade, so it does not have to speak of this company in particular. */
export function readProposal(raw: unknown, view: BusinessView, lang: Lang = 'en', cause: boolean | 'library' = false): Told | { reason: Refused['reason'] } {
  if (!isObject(raw) || !Array.isArray(raw.events) || raw.events.length < 1 || raw.events.length > 4) return { reason: 'bad-shape' };
  const story = tidyStory(raw.story, view), named = labelsIn(story);
  let events: Told['events'] = [];
  for (const e of raw.events) {
    if (!isObject(e)) return { reason: 'bad-shape' };
    const type = EVENT_TYPES.find((t) => t === e.type);
    if (!type) return { reason: 'unknown-type' };
    const like = likeOf(view.library, type);
    if (!like) { if (raw.events.length > 1) continue; return { reason: 'no-like' }; }
    const target = targetOf(type, e.target, named.filter((l) => !(raw.events as unknown[]).some((o) => isObject(o) && o.target === l)), view);
    if (target === undefined) { if (raw.events.length > 1) continue; return { reason: 'no-target' }; }
    // «C1 buys a third less»: up to all of it, as a customer that leaves, while what it takes from all the sales stays inside the range of a general fall
    const share = type === 'demand_fall' && target ? shareOf(target, view) : 1, size: [number, number] = share > 0 && share < 1 ? [Math.min(0.1, like.size[1]), Math.min(1, like.size[1] / share)] : like.size;
    const said = Number(e.size), days = Number(e.days);
    events.push({ type, target, size: type === 'credit_cut' ? size[1] : neat(type, clamp(e.size !== null && Number.isFinite(said) ? said : (size[0] + size[1]) / 2, ...size), size[1]), days: neatDays(clamp(e.days !== null && Number.isFinite(days) ? days : (like.duration[0] + like.duration[1]) / 2, ...like.duration), PASSING.includes(type) ? Math.min(HALF_YEAR, like.duration[1]) : like.duration[1]) });
  }
  // Only what the story tells is run, and nothing twice: a customer that buys less is already in the fall of all the sales, and a business with less work does not pay extra shifts.
  // «neither S1 nor S2 can fill the order» is «S1 and S2 cannot fill the order»
  const plainly = cause ? story.replace(/\bneither ((?:C|S|CH)\d{1,2}) nor ((?:C|S|CH)\d{1,2}) can\b/g, '$1 and $2 cannot') : story;
  const says = (e: { type: EventType; target: string | null }) => { const s = e.target ? about(cause ? oneOf(plainly, e.target) : story, e.target) : story; return cause && ['demand_fall', 'customer_lost'].includes(e.type) ? s.replace(TAKES_AWAY, 'stops ordering') : cause ? s.replace(/\bcan no longer\b/g, 'cannot') : s; };
  events = events.filter((e) => (e.target === null || named.includes(e.target)) && !notTold(says(e), e.type, lang));
  // The pair of a cause is of the engine, which plays both of its blows: there nothing is taken away for being near the other.
  if (!cause && events.some((e) => e.type === 'customer_lost' || (e.type === 'demand_fall' && e.target))) events = events.filter((e) => e.type !== 'demand_fall' || e.target);
  if (!cause && !events.some((e) => STOPS.includes(e.type))) events = events.filter((e) => e.type !== 'staff_cost');
  events = events.filter((e, i) => !events.slice(0, i).some((o) => o.target === e.target && (o.type === e.type || (e.target !== null && [o.type, e.type].includes('customer_lost'))))).slice(0, 2);
  if (events.length === 0) return { reason: 'not-told' };
  const [a, b] = events, types = events.map((e) => e.type), plain = cause ? withoutExceptions(story, types) : story;
  if (cause && !b) return { reason: 'not-told' };
  // One event that the library already runs with the same target is the library with other words, whatever its cause.
  // A customer that buys almost nothing for almost half a year has left, and that is listed too.
  if (!b && (a.type !== 'demand_fall' || !a.target || shareOf(a.target, view) >= 0.8 || (a.size > 0.75 && a.days > 150))) return { reason: 'in-library' };

  if (story.length < 30 || story.length > 300 || /[.!?]\s/.test(story) || /-(?:C|S|CH)\d/.test(story) || forbiddenClaims(story, lang).length > 0) return { reason: 'words' };
  if (saysHowLong(story) || !numberRule(story.replace(LABEL_RE, 'it'), [], lang).ok) return { reason: 'says-figures' };
  if (named.length > 0 && ACCUSES.test(fold(plain).s)) return { reason: 'accuses' };
  if (namesSomebody(story)) return { reason: 'names-somebody' };
  if (stockCause(plain)) return { reason: 'common-cause' };
  if (types.some((t) => saysTheOpposite(story, t))) return { reason: 'opposite' };
  if ((cause !== 'library' && !isAbout(story, wordsOf(view))) || ownWords(story, types) < 3) return { reason: 'not-about-it' };
  if (ALL_FALL.test(fold(story).s) && !events.some((e) => e.target === null || shareOf(e.target, view) >= 0.8)) return { reason: 'says-more' };
  if (events.some((e) => delivers(story, e, view))) return { reason: 'not-about-it' };
  if (named.some((l) => !events.some((e) => e.target === l) && !onlyItsThings(story, l)) || saysMore(story, types, lang)) return { reason: 'says-more' };
  const month = monthOfStory(story, { country: view.country, season: new Array(12).fill(1), start_day: 0 });
  // One ward is not the hospital, and one building is not seventy offices: that customer goes on buying the rest.
  if (ONE_PART.test(fold(story).s) && !MANY_PARTS.test(fold(story).s)) for (const e of events) if (e.type === 'demand_fall' && e.target) e.size = Math.min(e.size, A_PART);
  const later = b ? Math.round(clamp(Number.isFinite(Number(raw.later)) ? Number(raw.later) : 0, 0, 90)) : 0;
  if (b && contains(a, b, later, view)) return { reason: 'contained' };
  return { story, events, later, month, why: goodWhy(raw.why, lang) };
}
/** The part of the sales from which a stop is the whole business. */
const WHOLE = 0.8;
/** «The premises close and the guests buy less»: when almost everything stops, a fall of the sales inside those same days is the same loss told twice. So is a platform that
 *  closes, or a customer that leaves, beside that same customer buying less. */
function contains(a: Told['events'][number], b: Told['events'][number], later: number, view: BusinessView): boolean {
  const stops = (e: Told['events'][number]) => (e.type === 'premises_stop' ? view.premises_share ?? 1 : e.type === 'supplier_fails' ? view.suppliers.find((s) => s.label === e.target)?.stops_share ?? 0 : e.type === 'channel_closed' ? view.channels.find((c) => c.label === e.target)?.share ?? 0 : 0);
  const less = (e: Told['events'][number]) => e.type === 'demand_fall' || e.type === 'customer_lost';
  if (less(b) && stops(a) >= WHOLE) return later + b.days <= a.days;
  return less(a) && stops(b) >= WHOLE && a.days <= later + b.days && later === 0;
}
/** Rounded as the sentence says it, so that what is read is exactly what is run, and never above the range. */
function neat(type: EventType, size: number, most: number): number {
  const step = type === 'rates_up' ? 0.001 : type === 'customer_late' || DAYS_OF_SALES.includes(type) ? 1 : 0.01, up = Math.round(size / step) * step, x = up > most ? Math.floor(most / step + 1e-9) * step : up;
  return x > 0 ? Number(x.toPrecision(6)) : size;
}
const MONTH_DAYS = 30.4375;
const neatDays = (days: number, most: number) => Math.max(1, Math.min(Math.round(most), days >= 60 ? Math.round(Math.round(days / MONTH_DAYS) * MONTH_DAYS) : Math.round(days)));
const shareOf = (label: string, view: BusinessView) => [...view.customers, ...view.channels].find((x) => x.label === label)?.share ?? 1;
const ONE_PART = /\b(?:an?|one|the|that|single) (?:[a-z'-]+ ){0,3}(?:building|block|ward|wing|tenant|campus|hall|branch|floor|corridor|(?:regional|large|single|main|c\d+) store)\b/, MANY_PARTS = /\b(?:several|many|some|all|various|cluster|across|entire|buildings|blocks|wards|wings|stores)\b/, A_PART = 0.25;
const ALL_FALL = /\b(?:all|every|total) (?:the |of its |of the )?sales? (?:fall|stop|drop|disappear|are lost|vanish)/;
/** The words around a label, up to the next one: what the story says of it. */
function about(story: string, l: string): string {
  return [...story.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${l}(?![\\p{L}\\p{N}])`, 'gu'))].map((m) => story.slice(Math.max(0, m.index - (l.startsWith('S') ? 18 : 45)), m.index).split(LABEL_RE).at(-1) + ' ' + story.slice(m.index + l.length, m.index + 110).split(LABEL_RE)[0]).join(' · ');
}
/** «C1 and C2 stop ordering» says it of both: the list becomes the one that is asked about. */
const oneOf = (story: string, l: string): string => story.replace(/(?<![\p{L}\p{N}])(?:C|S|CH)\d{1,2}(?:(?:, and|,| and| or) (?:both )?(?:C|S|CH)\d{1,2})+(?![\p{L}\p{N}])/gu, (list) => (labelsIn(list).includes(l) ? l : list));
/** «S1's lamps lack the new label» says what the thing is, not that S1 does something. */
const onlyItsThings = (story: string, l: string) => l.startsWith('S') && !new RegExp(`${l}(?!'s)(?![\\p{L}\\p{N}])|${l}'s (?:[\\p{Ll}-]+ ){0,6}(?:deliver\\w*|pric\\w*|costs?|stops?|halts?|cannot arrive|late)`, 'u').test(story);
/** «The fuel company cannot deliver fruit»: a supplier only brings what it sells. */
function delivers(story: string, e: Told['events'][number], view: BusinessView): boolean {
  const sells = view.suppliers.find((x) => x.label === e.target)?.sells ?? [], what = new RegExp(`${e.target} [\\p{L} ]{0,20}?deliver\\w*((?: (?!and |so |while |to )[\\p{Ll}-]+){1,4})`, 'u').exec(story)?.[1];
  const things = what && sells.length > 0 ? thingsIn(what) : [];
  return things.length > 0 && !things.some((t) => sells.includes(t));
}
/** Words of our own that describe this company. */
const wordsOf = (v: BusinessView): string[] => [...(v.trade ?? []), ...[...v.customers, ...v.suppliers, ...v.channels].flatMap((x) => [x.kind ?? '', ...('sells' in x ? x.sells ?? [] : [])])];

/** The label that the event is about; undefined when it needs one and there is none. `free` = labels of the story that no event took. */
function targetOf(type: EventType, raw: unknown, free: string[], view: BusinessView): string | null | undefined {
  const s = typeof raw === 'string' ? raw.trim().toUpperCase() : '', kind = NEEDS[type] ?? (type === 'demand_fall' ? 'customers' : undefined);
  if (!kind) return null;
  const list = (type === 'demand_fall' ? [...view.customers, ...view.channels] : view[kind]) as { label: string; crowd?: boolean }[], only = free.filter((l) => list.some((x) => x.label === l));
  const hit = list.find((x) => x.label === s) ?? (only.length === 1 ? list.find((x) => x.label === only[0]) : undefined);
  if (type === 'demand_fall') return hit?.label ?? null;
  if (!hit) return undefined;
  return kind === 'customers' && hit.crowd ? undefined : hit.label;          // a crowd does not leave, or pay late, on one day
}

// «Sales increase and every bill is paid on time» is not the story of a fall in sales.
const L = '(?<![\\p{L}])', R = '(?![\\p{L}])';
const SELLS_MORE = new RegExp(`${L}(?:(?:sales|business|demand|orders|trade) (?:\\w+ )?(?:increas\\w*|grow\\w*|ris(?:e|es|ing)|improv\\w*|recover\\w*)|booms?|booming|record sales|better than ever|(?:pa(?:y|ys|id)|delivers?) on time|punctual\\w*|every bill is paid|aumentan las ventas|las ventas (?:aumentan|crecen|mejoran)|puntual\\w*|a tiempo|vendas (?:crescem|aumentam|melhoram)|em dia|ventes augmentent|croissance|a l'heure|umsatz (?:steigt|wachst)|punktlich|bikri badh\\w*)${R}`, 'u');
const CHEAPER = new RegExp(`${L}(?:cheaper|gets? cheap|prices? (?:falls?|drops?)|barat\\w*|moins cher\\w*|billiger|sast\\w*)${R}`, 'u');
const DEARER = new RegExp(`${L}(?:dearer|rais\\w*|ris(?:e|es|ing)|higher|surcharg\\w*|asks? more|more expensive|pays? more|sube\\w*|mas car[oa]s?|encarec\\w*|mais car[oa]s?|plus cher\\w*|teurer|mehnga)${R}`, 'u');
const PRICES: EventType[] = ['input_price', 'staff_cost', 'rates_up', 'currency'];
function saysTheOpposite(said: string, type: EventType): boolean {
  const s = fold(said).s;
  return PRICES.includes(type) ? CHEAPER.test(s) && !DEARER.test(s) : type === 'demand_fall' || type === 'customer_lost' || type === 'customer_late' ? SELLS_MORE.test(s) : false;
}
export function goodWhy(raw: unknown, lang: Lang): string | null {
  const why = oneLine(raw);
  return why.length >= 10 && why.length <= 300 && labelsIn(why).length === 0 && !saysHowLong(why) && numberRule(why, [], lang).ok && forbiddenClaims(why, lang).length === 0 ? why : null;
}

// A named customer may be a real company: no invented accusation about it may reach the screen.
export const ACCUSES = new RegExp('(?<![\\p{L}])(?:audit\\w*|investigat\\w*|discrepan\\w*|fraud\\w*|scandal\\w*|corrupt\\w*|brib\\w*|illegal\\w*|crimin\\w*|launder\\w*|sanction\\w*|debts?|indebted|lawsuit|sued|police|raid\\w*|arrest\\w*|negligen\\w*|violat\\w*|downgrad\\w*|(?:hygiene|safety) failures?|fail(?:s|ed) (?:an|its|the) (?:\\w+ )?inspection|misconduct|malpractice|money trouble|cash[- ]?(?:flow )?(?:problems?|crisis|crunch|trouble)|financial (?:difficult\\w*|trouble|distress|restructuring)|' +
  'auditoria\\w*|investigac\\w*|fraude\\w*|escandalo\\w*|corrupcion|corrupcao|soborno\\w*|ilegal\\w*|delito\\w*|deudas?|dividas?|policia|negligenc\\w*|enquete\\w*|scandale\\w*|dettes?|pots-de-vin|betrug\\w*|ermittlung\\w*|skandal\\w*|korrupt\\w*|schulden|strafbar\\w*|dhokha\\w*|ghotala\\w*|karz|\u0927\u094b\u0916\u093e\u0927\u0921\u093c\u0940|\u0918\u094b\u091f\u093e\u0932\u093e|\u0915\u0930\u094d\u091c)(?![\\p{L}])', 'u');

// ---- the same proposal for the engine and the screen: here the names come back -------------------------------------------

type Named = { id: string; name: string; share?: number };
/** C1, S1, CH1: how customers, suppliers and channels are called outside this computer. */
export function labels(company: Company, context: CompanyContext): Map<string, Named> {
  return new Map<string, Named>([...company.customers.map((c, i) => [`C${i + 1}`, c] as const), ...company.suppliers.map((x, i) => [`S${i + 1}`, x] as const), ...context.channels.map((c, i) => [`CH${i + 1}`, c] as const)]);
}

export function checkProposal(raw: unknown, company: Company, context: CompanyContext, library: LibraryBlow[], id: string, lang: Lang = 'en', order = 0, view = viewOf(company, context, library), cause: boolean | 'library' = false): Proposal | Refused {
  const told = readProposal(raw, view, lang, cause);
  if ('reason' in told) return { reason: told.reason, said: raw };
  const names = labels(company, context), asked = (raw as { events: { type?: unknown; size?: unknown; days?: unknown }[] }).events;
  const events: Run[] = told.events.map((e) => {
    const who = e.target ? names.get(e.target)! : null, like = likeOf(library, e.type)!, first = asked.find((o) => o.type === e.type), least = e.type === 'supplier_fails' ? company.suppliers.find((x) => x.id === who?.id)?.replace_days ?? 0 : 0;
    return { type: e.type, target: who?.id ?? null, target_name: who?.name ?? null, size: e.size, said: e.size, duration: Math.max(e.days, least), least, cut: e.size < Number(first?.size) || e.days < Number(first?.days), like: like.id, ...stops(e.type, who?.id ?? null, context, like.share) };
  });
  // the platform and the customer that stands for its payments have one name: one of the two is enough
  const same = events.filter((e) => e.target_name !== null).map((e) => e.target_name); if (new Set(same).size < same.length && events.some((e) => e.type === 'channel_closed')) return { reason: 'contained', said: raw };
  const named = nameThem(told.story, view, names);
  if (CLUMSY.test(named)) return { reason: 'words', said: raw };
  const story = fill(named + '.', labelsIn(told.story).flatMap((l) => { const name = names.get(l)!.name; return [{ id: l, text: 'who it is about', value: called(name) }, { id: `${l}_BARE`, text: 'who it is about', value: inside(name).replace(/^(?:the|our|its|my) /, '') }]; }));
  return { id, ...events[0], cut: events.some((e) => e.cut), events, later: told.later, told: told.story, month: told.month, fact: factOf(events, told.later, told.month, lang), story: capital(story), story_by: 'model', lang, chance: Math.min(...events.map((e) => library.find((b) => b.id === e.like)!.rate)), why: told.why, order };
}
/** What the engine runs, in one sentence written here from its own figures. */
/** `exact`: in days and not in months, where a day more or less is what is said. */
export function factOf(events: Run[], later: number, month: number | null, lang: Lang, exact = false): Filled {
  // «buys 100 % less» is «buys nothing»
  const said = events.map((e, i) => (e.type === 'demand_fall' && e.target_name !== null && e.said >= 0.995 ? sentenceOf(e.type, e.target_name, i + 1).replace(/\{\{SIZE\d\}\} less/, 'nothing') : sentenceOf(e.type, e.target_name, i + 1))), facts = events.flatMap((e, i) => factsOf(e, i + 1, lang, exact));
  if (later > 0) facts.push({ id: 'LATER', text: 'days between the two', value: count(later, SPANS[lang][0], lang) });
  return capital(fill(`${month ? `In ${MONTHS[month - 1]}, ` : ''}${said[0]}${said[1] ? `${later > 0 ? ', and {{LATER}} later ' : ' and, at the same time, '}${said[1]}` : ''}.`, facts));
}
/** The same story with a part of its size and of its days. */
function milder(p: Proposal, part: number): Proposal {
  const events = p.events.map((e) => {
    const said = neat(e.type, e.said * part, e.said), duration = FIXED.includes(e.type) ? e.duration : Math.max(neatDays(e.duration * part, e.duration), Math.min(e.least ?? 0, e.duration));
    return { ...e, said, size: e.said > 0 ? (e.size / e.said) * said : e.size, duration };
  });
  return { ...p, ...events[0], cut: p.cut, events, fact: factOf(events, p.later, p.month, p.lang) };
}
/** «The supermarket» is «the supermarket» inside a sentence, and «Seventy offices» is «the seventy offices». */
/** What a visitor writes for a name is often only what it is: «Fuel company», «Supermarket». Inside a sentence it takes its article. A name of its own («Harbour Hotel») does not. */
const ONLY_WHAT_IT_IS = /^(?!(?:the|a|an|our|its|my)\s)\p{L}[\p{Ll}'-]*(?: [\p{Ll}'-]+)*? ?(?:company|workshop|factory|mill|laboratory|lab|wholesaler|platform|operator|agency|council|caterer|canteen|supplier|importer|merchant|hospital|university|insurer|packer|fleet|co-?operative|bank|farm|school|library|clinic|shop|store|chain|group|reseller|publisher|marketplace|market|supermarket|service|district|buyer|distributor|manufacturer|maker|garage|bakery|butcher|hotel|restaurant|government|ministry|landlord|dealer|carrier|processor|builder|airline|broker|studio|firm)$/iu;
export const called = (name: string): string => (!isPlural(name) && ONLY_WHAT_IT_IS.test(name) && !/ \p{Lu}/u.test(name) ? 'the ' + name.charAt(0).toLowerCase() + name.slice(1) : withArticle(name));
const withArticle = (name: string) => (isPlural(name) && /^[a-z]/i.test(name) && !/^(?:the|our|its|my)\s/i.test(name) ? 'the ' : '') + inside(name);
const SIZES = 'large|big|small|major|single|main|busy|local|nearby|regional|older|old|new|key|public|important|individual|few';
const PLACES_OF = '(?:office |farm |shop |market )?(?:tenants?|blocks?|buildings?|sites?|stores?|shops?|units?|floors?|offices?|landlords?|managers?)';
/** After a name in the plural these are things of theirs, not what they do. */
const NOUNS = /^(?:parents|students|visits|visitors|listings|loads|sales|buyers|contracts|budgets|invoices|meals|bookings|projects|programmes|walls|pipes|rooms|leases)$/;
/** A name where only a common word fits: «the remaining the forty small customers», «a university in the university». */
const CLUMSY = new RegExp(`(?<!\\p{L})(?:an?|the|one|other|remaining|associated|affected|same|various|certain|casual|several|many|some|site|building|${SIZES}) \\{\\{[A-Z]+\\d+\\}\\}|\\}\\} \\{\\{|among \\{\\{\\w+\\}\\}'`, 'iu');
/** Labels become marks, and the words around them agree with the name: «C3 buys less» is «the seventy offices buy less», «in C3 buildings» is «in buildings among the seventy offices», «S2's butcher shop» is «the butcher shop». */
function nameThem(story: string, view: BusinessView, names: Map<string, Named>): string {
  let s = story;
  const a = '(?<![\\p{L}\\p{N}{])', z = '(?![\\p{L}\\p{N}}])', re = (x: string) => new RegExp(x, 'giu');
  for (const { label: l, kind = '-' } of [...view.customers, ...view.suppliers, ...view.channels]) {
    const name = names.get(l)?.name ?? '', own = fold(`${kind} ${name}`).s.split(/[^\p{L}]+/u).filter((w) => w.length > 2 && !/^(?:the|and|its|our|own|small|customers?)$/.test(w)).map((w) => w.replace(/s$/, '')).join('|') || '-';
    s = s.replace(re(`(?<!\\p{L})(?:an?|the|one) (?:${own})s? (?:in|at|of) ${l}(?:'s (?:group|network|estate))?${z}`), l).replace(re(`${a}${l}(?:'s)? (?=(?:${own})s?(?:[ ,.]|$))`), 'the ');
    if (isPlural(name)) {
      s = s.replace(re(`${a}${l}(?:'s)? (?:[\\p{Ll}-]+ ){0,4}?(?:customers|clients|members|accounts)(?!\\p{L})`), `some of ${l}`)
        .replace(re(`(^|(?:an?|the|one|another|each|some|several|many|two|few|${SIZES}|in|at|of|for|from|to|so|and|,) |)${a}${l}(?:'s)? (${PLACES_OF})(?![\\p{L}'])`), (_, before: string, noun: string) => `${before}${/s$/.test(noun) || /(?:an?|the|one|another|each|\p{Ll}{4,}) $/iu.test(before) ? '' : /^[aeiou]/i.test(noun) ? 'an ' : 'a '}${noun} among ${l}`)
        .replace(re(`(?<= )(?:in|at|within) ${l}${z}`), `among ${l}`)
        .replace(re(`(?<!(?<!\\p{L})(?:in|at|of|for|to|from|with|by|on|between|among|near|around) )${a}${l} ((?:never|also|then|soon|simply|still|no longer) )?(\\p{Ll}+s)(?!\\p{L})`), (_, how: string | undefined, v: string) => (NOUNS.test(v) ? `${l}' ${v}` : `${l} ${how ?? ''}${manyDo(v)}`));
    } else s = s.replace(re(`(?<=(?:^|\\s)(?:an?|the|one|another|each|some|several|many|its) (?:[\\p{Ll}-]+ )?(?:${SIZES}) )${l}${z}`), `{{${l}_BARE}}`);      // «a large C1 store» is «a large supermarket store»
    s = s.replace(re(`${a}${l}'s${z}`), `{{${l}}}${/s$/.test(name) ? "'" : "'s"}`).replace(re(a + l + z), `{{${l}}}`);
  }
  return s;
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The first letter of the sentence, wherever it comes from. */
function capital(x: Filled): Filled {
  const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), [first, ...rest] = x.parts;
  if (!first) return x;
  return { text: up(x.text), parts: ['fact' in first ? { fact: { ...first.fact, value: up(first.fact.value) } } : { ...first, text: up(first.text) }, ...rest] };
}

const SPANS: Record<Lang, [string, string, string, string]> = {
  en: ['days', 'months', 'days of sales', 'points'], es: ['días', 'meses', 'días de ventas', 'puntos'], pt: ['dias', 'meses', 'dias de vendas', 'pontos'], fr: ['jours', 'mois', 'jours de ventes', 'points'],
  de: ['Tage', 'Monate', 'Tagesumsätze', 'Punkte'], hi: ['दिन', 'महीने', 'दिन की बिक्री', 'अंक'],
};
const DAYS_OF_SALES: EventType[] = ['cyberattack', 'key_person', 'premises_stop', 'lawsuit'];
function factsOf({ type, said: size, duration, target_name }: Run, n: number, lang: Lang, exact: boolean): Fact[] {
  const [days, months, ofSales, points] = SPANS[lang], whole = Math.max(1, Math.round(size));
  const big = type === 'customer_late' ? count(whole, days, lang) : DAYS_OF_SALES.includes(type) ? count(whole, ofSales, lang) : type === 'rates_up' ? `${Number((size * 100).toFixed(1))} ${points}` : `${Math.round(size * 100)} %`;
  return [
    { id: `DURATION${n}`, text: 'how long it lasts', value: duration >= 60 && !exact ? count(Math.round(duration / MONTH_DAYS), months, lang) : count(duration, days, lang) },
    { id: `SIZE${n}`, text: 'how big it is', value: big },
    ...(target_name ? [{ id: `WHO${n}`, text: 'who it is about', value: called(target_name) }] : []),
  ];
}
/** «1 day», not «1 days». Spans of two months or more never need it. */
function count(n: number, unit: string, lang: Lang): string {
  if (n !== 1 || lang === 'hi') return `${n} ${unit}`;
  return `1 ${lang === 'de' ? unit.replace(/^Tage$/, 'Tag').replace(/^Tagesumsätze$/, 'Tagesumsatz') : unit.replace(/^(days|días|dias|jours)/, (w) => w.slice(0, -1))}`;
}
function sentenceOf(type: EventType, target: string | null, n: number): string {
  const named = target !== null, many = named && isPlural(target), who = `{{WHO${n}}}`, size = `{{SIZE${n}}}`, days = `{{DURATION${n}}}`;
  const t: Record<EventType, string> = {
    customer_lost: `${who} stops buying`, customer_late: `${who} pays ${size} later than usual, for ${days}`, demand_fall: named ? `${who} ${many ? 'buy' : 'buys'} ${size} less for ${days}` : `sales fall by ${size} for ${days}`, supplier_fails: `${who} cannot deliver for ${days}`,
    input_price: `what you buy${named ? ` from ${who}` : ''} gets ${size} dearer for ${days}`, cyberattack: `the computers stop for ${days}, at a cost of ${size}`, key_person: `a key person is missing for ${days}, at a cost of ${size}`,
    credit_cut: 'the bank cuts the credit line', rates_up: `interest rates go up by ${size} for ${days}`, premises_stop: `the premises cannot be used for ${days}`, lawsuit: `a claim costs ${size}`,
    channel_closed: `${who} stops selling for ${days}`, staff_cost: `wages cost ${size} more for ${days}`, currency: `a weaker currency makes purchases ${size} dearer for ${days}`,
  };
  return t[type];
}

/** The part of the sales that an event stops, worked out once: the platform it closes, or what the company said of its computers, its person and its premises. The library only has the typical one, and of the first platform. */
function stops(type: EventType, target: string | null, context: CompanyContext, typical?: number): { share?: number } {
  const own: Partial<Record<EventType, number | undefined>> = { cyberattack: context.systems_share, key_person: context.key_person_share, premises_stop: context.premises_share, channel_closed: context.channels?.find((c) => c.id === target)?.share };
  const share = own[type] ?? typical;
  return share === undefined ? {} : { share };
}
/** The events of a proposal on their days. */
export function toEvents(p: Proposal, day: number, company: Company, context: CompanyContext, library: LibraryBlow[]): Event[] {
  return p.events.map((e, i) => ({
    type: e.type, target: e.target, day: day + (i > 0 ? p.later : 0), size: e.size, duration: e.duration, share: e.share ?? stops(e.type, e.target, context, library.find((b) => b.id === e.like)?.share).share ?? 0,
  }));
}

const SHORT: Record<EventType, string> = {
  customer_lost: '{} stops buying', customer_late: '{} pays late', demand_fall: 'Sales fall', supplier_fails: '{} cannot deliver', input_price: '{} gets dearer', cyberattack: 'Computers stop', key_person: 'Key person missing',
  credit_cut: 'Credit line cut', rates_up: 'Rates go up', premises_stop: 'Premises closed', lawsuit: 'A claim', channel_closed: '{} closes', staff_cost: 'Wages go up', currency: 'Weaker currency',
};
/** One blow for each event. How often each happens is that of the library blow it resembles; its size and days are the ones the engine judged. */
export function toExtraBlows(p: Proposal, library: LibraryBlow[]): ExtraBlow[] {
  return p.events.map((e, i) => {
    const like = library.find((b) => b.id === e.like)!, sentence = p.events.length === 1 ? p.fact.text : factOf([e], 0, null, p.lang).text;
    const spread = like.size.median > 0 ? like.size.bad / like.size.median : 1, longer = like.duration.median > 0 ? like.duration.bad / like.duration.median : 1;
    return {
      id: `ai_${p.id.toLowerCase()}${i > 0 ? '_b' : ''}`, name: e.type === 'demand_fall' && e.target_name ? `${e.target_name} ${isPlural(e.target_name) ? 'buy' : 'buys'} less` : SHORT[e.type].replace('{}', e.target_name ?? 'An input'), sentence, type: e.type, target: e.target, per_year: like.rate,
      size: { median: e.size / spread, bad: e.size, max: e.size }, duration: { median: Math.max(1, Math.round(e.duration / longer)), bad: e.duration }, ...(e.share !== undefined ? { share: e.share } : {}),      // without it, core takes the one of the target
    };
  });
}
/** The first event only. A proposal of two needs toExtraBlows(). */
export const toExtraBlow = (p: Proposal, library: LibraryBlow[]): ExtraBlow => toExtraBlows(p, library)[0];
// ---- the referee -----------------------------------------------------------------------------------------------

// The dates are those of the page: core searches the worst year of each proposal as if it had been accepted, alone and beside every blow of the
// library, and this side only reads the answer. A calendar of our own once said 27 September beside a year that ended on 27 October.

const worse = (a: SimResult, b: SimResult) => (a.broke !== null && b.broke !== null ? a.broke < b.broke : a.broke !== null ? true : b.broke !== null ? false : a.min_room < b.min_room);
export const read = (y: WorstYear): SimResult & { start: number } => ({ broke: y.ran_out, min_room: y.min_room, min_room_day: y.min_room_day, start: y.day });

/** The company before any proposal: with no blow, and with each one of the library alone. */
export interface Judge { without: SimResult; library: { type: EventType; target: string | null; result: SimResult }[]; year: Year }

export function judge(company: Company, context: CompanyContext, engine: EnginePort): Judge {
  const without = engine.simulate(company, [], context), alone = new Map(engine.singles().map((x) => [x.id, read(x)]));
  return {
    without, library: engine.blows(company, context).flatMap((b) => { const result = alone.get(b.id); return result ? [{ type: b.event.type, target: b.event.target, result }] : []; }),
    year: { country: context.country, currency: company.currency, season: company.season, start_day: company.start_day, low: monthOf(without.min_room_day, company) },
  };
}

const nameOf = (id: string | null, company: Company, context: CompanyContext): string | null =>
  id === null ? null : [...company.customers, ...company.suppliers, ...context.channels].find((x) => x.id === id)?.name ?? null;
const PARTS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
/** A company that runs out of cash by itself needs a blow that brings the day closer by at least this much. */
const SOONER = 14;

/** The proposal as one blow. If the company gets through it, also with each blow of the library that the company survives. null: its story names a month, a
 *  season or a holiday, and the worst start is not in it. */
export function weigh(p: Proposal, company: Company, context: CompanyContext, engine: EnginePort, j: Judge): Found | null {
  const ask = (q: Proposal, only?: string | null) => engine.judge(toExtraBlows(q, engine.library), q.later, only), fits = (y: WorstYear) => fallsIn(p.told, y.day, j.year);
  const all = ask(p), alone = read(all.alone);
  if (all.without.ran_out !== null) {
    if (!fits(all.alone)) return null;
    const sooner = alone.broke === null ? 0 : all.without.ran_out - alone.broke;
    return { proposal: p, alone, lethal: sooner >= SOONER ? { with: [], start: alone.start, broke: alone.broke!, chance: p.chance } : null, needed: null, sooner, plays: all.plays ?? [] };
  }
  // The AI says how bad it can be; the engine looks for how little of it is enough, and that is what is shown.
  if (alone.broke !== null) {
    for (const part of PARTS) {
      const less = part === 1 ? p : milder(p, part), judged = part === 1 ? all : ask(less, null), y = judged.alone;
      if (y.ran_out !== null && fits(y)) return { proposal: less, alone: read(y), lethal: { with: [], start: y.day, broke: y.ran_out, chance: p.chance }, needed: part, sooner: null, plays: judged.plays ?? [] };
    }
    return null;
  }
  // Nothing twice: not the same kind of blow on the same target (a customer that buys less is a fall in sales), nor another one on the same customer.
  const twice = (w: { type: EventType; target: string | null }) => { const who = nameOf(w.target, company, context); return p.events.some((e) => (e.type === w.type && (e.target === w.target || e.type === 'demand_fall')) || (who !== null && e.target_name === who)); };
  const beside = all.with_each.filter((w) => w.ran_out !== null && !twice(w)), other = beside.filter(fits).sort((a, b) => b.yearly - a.yearly)[0];
  if (!other) return beside.length > 0 || !fits(all.alone) ? null : { proposal: p, alone, lethal: null, needed: null, sooner: null, plays: all.plays ?? [] };
  for (const part of PARTS) {
    const less = part === 1 ? p : milder(p, part), judged = part === 1 ? all : ask(less, other.id), y = part === 1 ? other : judged.with_each[0];
    if (y && y.ran_out !== null && fits(y)) return { proposal: less, alone: read(judged.alone), lethal: { with: [{ id: other.id, name: other.name, type: other.type, target_name: nameOf(other.target, company, context) }], start: y.day, broke: y.ran_out, chance: p.chance * other.yearly }, needed: part, sooner: null, plays: judged.plays ?? [] };
  }
  return null;
}

/** At most three, different from each other: first the ones that do it alone, the one that needs least on top; with the same need, the most believable. */
export function choose(judged: Found[]): { found: Found[]; reached: boolean } {
  const lethal = judged.filter((f) => f.lethal);
  if (lethal.length === 0) return { found: judged.length === 0 ? [] : [judged.reduce((a, b) => (worse(b.alone, a.alone) ? b : a))], reached: false };
  const need = (f: Found) => (f.sooner !== null ? 1 - f.sooner / 366 : (f.needed ?? 1) + (f.lethal!.with.length > 0 ? 1 : 0));
  lethal.sort((a, b) => need(a) - need(b) || a.proposal.order - b.proposal.order || b.lethal!.chance - a.lethal!.chance);
  // Two causes of the same events teach less than two different ones.
  const first = lethal.filter((f, i) => !lethal.slice(0, i).some((g) => keyOf(g.proposal) === keyOf(f.proposal)));
  return { found: [...first, ...lethal.filter((f) => !first.includes(f))].slice(0, SHOWN), reached: true };
}

// ---- the rounds ---------------------------------------------------------------------------------------------------

export interface AdversaryOptions {
  rounds?: number; lang?: Lang; signal?: AbortSignal;
  /** When a round starts, and as soon as the engine has judged each proposal: the page shows the attempts as they happen. */
  onRound?(round: number): void;
  onFound?(found: Found, round: number): void;
}
export const IDEA_TOKENS = 700, EVENT_TOKENS = 1500;
/** Ideas need some variety; the events do not. */
export const IDEA_TEMPERATURE = 0.6;

/** One round: ideas, then events. The hosted function does both steps by itself and its answer already holds the events. */
export async function askRound(provider: Provider, vars: RoundVars, signal?: AbortSignal): Promise<unknown[]> {
  const first = parseList(await provider.ask(ideaMessages(vars), { maxTokens: IDEA_TOKENS, temperature: IDEA_TEMPERATURE, signal, job: { name: 'adversary', vars } }));
  if (first.some(isObject)) return first;
  const ideas = goodIdeas(first, vars);
  return ideas.length === 0 ? [] : parseList(await provider.ask(eventMessages(vars, ideas), { maxTokens: EVENT_TOKENS, signal }));
}

export async function adversary(company: Company, context: CompanyContext, engine: EnginePort, provider: Provider, options: AdversaryOptions = {}): Promise<AdversaryResult> {
  const out: AdversaryResult = { label: LABEL, in_survival: false, found: [], reached: false, judged: [], broke_without: null, refused: [], rounds: 0, by: provider.id };
  if (provider.where === 'none') return out;
  const j = judge(company, context, engine);
  out.broke_without = j.without.broke;
  const rounds = clamp(options.rounds ?? MAX_ROUNDS, 1, MAX_ROUNDS), lang = options.lang ?? 'en', view = viewOf(company, context, engine.library), weak = weakOf(company, context, j);
  let news: News | undefined;
  for (let round = 1; round <= rounds; round++) {
    options.onRound?.(round);
    let raw: unknown[];
    try { raw = await askRound(provider, { lang, view, round, weak, ...(news ? { news } : {}) }, options.signal); } catch { break; }
    out.rounds = round;
    const refused: News['refused'] = [], fresh: Found[] = [];
    const complain = (reason: Refused['reason'], said: unknown) => { out.refused.push({ reason, said }); if (!refused.includes(reason)) refused.push(reason); };
    raw.slice(0, PER_ROUND).forEach((r, i) => {
      const there = isObject(r) ? REASONS.find((x) => x === r.refused) : undefined;      // the hosted function already refused it, with the same rules
      if (there) return complain(there, r);
      const p = checkProposal(r, company, context, engine.library, `P${out.judged.length + 1}`, lang, i, view);
      if ('reason' in p) return complain(p.reason, r);
      if (out.judged.some((f) => sameAs(f.proposal, p))) return complain('repeated', r);
      const found = weigh(p, company, context, engine, j);
      if (!found) return complain('wrong-date', r);
      out.judged.push(found); fresh.push(found);
      options.onFound?.(found, round);
    });
    if (new Set(out.judged.filter((f) => f.lethal).map((f) => keyOf(f.proposal))).size >= SHOWN) break;
    news = { results: fresh.map((f) => outcomeOf(f, company, context)), refused };
  }
  const shown = choose(out.judged);
  // an idea that ends without cash ends in something to do, and not only in a scare
  for (const f of shown.found) if (f.lethal && engine.answer) { f.answer = engine.answer(toExtraBlows(f.proposal, engine.library), f.proposal.later, f.lethal.with[0]?.id ?? null); f.todo = f.answer?.text ?? NO_ANSWER; }
  return { ...out, ...shown };
}
/** The same events on the same targets, or the same story with other words. */
function sameAs(a: Proposal, b: Proposal): boolean {
  return overlap(stems(a.story.text), stems(b.story.text)) >= (keyOf(a) === keyOf(b) ? 0.4 : 0.6);
}
const keyOf = (p: Proposal) => p.events.map((e) => `${e.type}:${e.target ?? e.target_name}`).sort().join('|');

// ---- what the model is told: made of figures and words of our own, never of free text -----------------------------------

type On = { type: EventType; target: string | null };
export interface Outcome { events: (On & { size: number; days: number })[]; room: number; lethal: null | { day: number; with: On[] } }
export interface News { results: Outcome[]; refused: Refused['reason'][] }
export interface BusinessView {
  sector: string; trade?: string[]; country?: string; people?: number; premises_share?: number; machines_share?: number;
  sales_month: number; cash: number; best: number; worst: number;
  /** No names: a label, and what our closed lists recognise in what the owner wrote (kinds.ts). */
  customers: { label: string; kind?: string; sells?: string[]; share: number; crowd: boolean; pays_in_days: number; wages?: number }[];
  suppliers: { label: string; kind?: string; sells?: string[]; from?: string; cost_rate: number; stops_share: number; stock_days?: number }[];
  channels: { label: string; kind?: string; share: number }[];
  library: { id: string; type: EventType; size: [number, number]; duration: [number, number] }[];
}
/** Where the engine found it weakest before asking: the month of its lowest cash, and the listed blows that leave it with least. */
export interface Weak { month: number; blows: On[]; first: number; room: number }        // first = month in which the year of the engine starts; room = cash and unused credit at the lowest point with no blow
export interface RoundVars { lang: Lang; view: BusinessView; round: number; weak: Weak; news?: News }

export function viewOf(company: Company, context: CompanyContext, library: LibraryBlow[]): BusinessView {
  const some = <K extends string, V>(k: K, v: V | undefined | null) => (v === undefined || v === null || (Array.isArray(v) && v.length === 0) ? {} : { [k]: v }) as { [P in K]?: NonNullable<V> };
  const own = thingsIn(company.name), kind = kindOf(company.name), year = company.revenue_per_day * 365;
  return {
    sector: company.sector, ...some('trade', own.length > 0 ? own : kind ? [kind] : []), ...some('country', countryName(context.country) && context.country), ...some('people', context.people), ...some('premises_share', context.premises_share),
    ...some('machines_share', context.equipment_year && year > 0 ? Number((context.equipment_year / year).toPrecision(2)) : undefined),
    sales_month: Math.round(company.revenue_per_day * 30.4375), cash: Math.round(company.cash),
    best: company.season.indexOf(Math.max(...company.season)) + 1, worst: company.season.indexOf(Math.min(...company.season)) + 1,
    customers: company.customers.slice(0, 20).map((c, i) => ({ label: `C${i + 1}`, ...some('kind', kindOf(c.name)), ...some('sells', thingsIn(c.name)), share: c.share, crowd: c.crowd, pays_in_days: c.pays_in_days, ...some('wages', c.payroll_share || undefined) })),
    suppliers: company.suppliers.slice(0, 20).map((s, i) => ({ label: `S${i + 1}`, ...some('kind', kindOf(s.name)), ...some('sells', thingsIn(s.name, context.buys?.[s.id])), ...some('from', placeIn(s.name, context.buys?.[s.id])), cost_rate: s.cost_rate, stops_share: s.stops_share, ...some('stock_days', s.stock_days) })),
    channels: context.channels.slice(0, 20).map((c, i) => ({ label: `CH${i + 1}`, ...some('kind', kindOf(c.name)), share: c.share })),
    library: library.slice(0, 40).map((b) => ({ id: b.id, type: b.type, ...rangeOf(b) })),
  };
}
const FIRST_OF = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
function monthOf(day: number, company: Company): number { const d = (company.start_day + day) % 365; return FIRST_OF.filter((x) => x <= d).length; }
export function weakOf(company: Company, context: CompanyContext, j: Judge): Weak {
  const worst = [...j.library].filter((b) => USABLE.includes(b.type)).sort((a, b) => (worse(a.result, b.result) ? -1 : 1)).slice(0, 3), label = (id: string | null) => (id === null ? null : [...labels(company, context)].find(([, x]) => x.id === id)?.[0] ?? null);
  return { month: monthOf(j.without.min_room_day, company), first: monthOf(0, company), room: Math.round(j.without.min_room), blows: worst.map((b) => ({ type: b.type, target: label(b.target) })) };
}
const saysWeak = (w: Weak) => `Measured by the engine: its cash is lowest in ${MONTHS[w.month - 1]}${w.blows.length ? `, and what hurts it most is ${w.blows.map((b) => `${LISTED[b.type]}${b.target ? ` (${b.target})` : ''}`).join('; ')}` : ''}. Look for causes that reach those places.`;
function outcomeOf(f: Found, company: Company, context: CompanyContext): Outcome {
  const label = (name: string | null) => (name === null ? null : [...labels(company, context)].find(([, x]) => x.name === name)?.[0] ?? null);
  return {
    events: f.proposal.events.map((e) => ({ type: e.type, target: label(e.target_name), size: e.size, days: e.duration })), room: Math.round(f.alone.min_room),
    lethal: f.lethal && { day: f.lethal.broke, with: f.lethal.with.map((w) => ({ type: w.type, target: label(w.target_name) })) },
  };
}

/** Where each round looks: the later ones do not repeat the first. */
const LOOK = [
  'what its customers do by themselves because of the kind of place they are, and what that brings to this business',
  'the exact things that it buys, handles, carries, cooks, measures or sells: diseases, recalls, bans, cold, ports, harvests',
  'the licences, inspections, certificates, machines, vehicles and buildings that this trade cannot work without',
  'its street, its town, the weather and its best month',
];
const on = (x: On) => `${x.type}${x.target ? ` on ${x.target}` : ''}`;

/** Step 1. The hosted function builds the same messages from the same variables. */
export function ideaMessages({ lang, view, round, weak, news }: RoundVars): Message[] {
  const told = !news ? [] : [
    'Results of the round before, given by the engine:',
    ...news.results.map((r) => `- ${r.events.map((e) => `${on(e)}, size ${e.size.toPrecision(2)}, ${e.days} days`).join(' + ')}: ${!r.lethal ? `it got through, with ${r.room} left on its worst day` : `it ran out of cash on day ${r.lethal.day}${r.lethal.with.length ? `, together with ${r.lethal.with.map(on).join(' and ')}` : ''}`}`),
    ...(news.refused.length ? [`- refused: ${news.refused.map((r) => SAY[r]).join('; ')}`] : []),
    `With no blow it has ${weak.room} left on its worst day. The year goes from ${MONTHS[weak.first - 1]} to ${MONTHS[(weak.first + 10) % 12]}: what happens in its first months is seen whole, what happens at its end is hardly seen.`,
    'Look for causes that hit harder places of this business, and different from those.', '',
  ];
  return [{ role: 'system', content: PROMPTS.adversary }, { role: 'user', content: `${describe(view)}\n\n${saysWeak(weak)}\n${told.join('\n')}\nThis time look first at ${LOOK[(round - 1) % LOOK.length]}.\nLanguage: ${LANGUAGE[lang]}.`, carries: ['company'] }];
}
/** Exactly what the first question carries of the company, for the page to show before anything leaves. The second adds the ideas of the model. */
export const whatAdversarySends = (company: Company, context: CompanyContext, engine: EnginePort, lang: Lang = 'en'): string => ideaMessages({ lang, view: viewOf(company, context, engine.library), round: 1, weak: weakOf(company, context, judge(company, context, engine)) })[1].content;
/** Step 2: the ideas that code let through, and what each kind of event measures. */
export function eventMessages({ lang, view, weak, news }: RoundVars, ideas: string[]): Message[] {
  return [{ role: 'system', content: PROMPTS['adversary-events'] }, { role: 'user', content: `${describe(view)}\n\n${saysWeak(weak)}\n\nKinds of event: type | target | what \`size\` measures and its range | range of \`days\`\n${kinds(view)}${news && !news.results.some((x) => x.lethal) ? '\n\nThe events of the round before were too mild: it got through all of them. Choose the ideas that reach many of its customers at once, or two places (the weather, a ban, a rule, a strike; not one building or one ward), and give them the worst size and days that the trade has seen.' : ''}\n\nIdeas:\n${ideas.map((x) => `- ${x}`).join('\n')}\n\nLanguage: ${LANGUAGE[lang]}.`, carries: ['company'] }];
}
export const MOST_IDEAS = 12, IDEA_LENGTH = 320;
/** Short sentences about this company, without the causes that any company has, and different from each other. */
export function goodIdeas(raw: unknown[], { view }: RoundVars): string[] {
  const out: string[] = [], words = wordsOf(view);
  for (const r of raw.slice(0, MOST_IDEAS)) {
    const s = tidyStory(r, view), key = stems(s);
    if (s.length < 25 || s.length > IDEA_LENGTH || stockCause(s) || !isAbout(s, words) || (labelsIn(s).length > 0 && ACCUSES.test(fold(s).s)) || out.some((o) => overlap(stems(o), key) >= 0.6)) continue;
    out.push(s);
  }
  return out;
}
const LANGUAGE: Record<Lang, string> = { en: 'English', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', hi: 'Hindi' };
export const SAY: Record<Refused['reason'], string> = {
  'bad-shape': 'events badly written', 'unknown-type': 'an event of an unknown kind', 'no-like': 'a kind of event that this business does not have', 'no-target': 'an event without its label', 'in-library': 'a blow that the list already has', 'common-cause': 'a cause that any company has',
  'not-about-it': 'a story that is not about this business', 'says-figures': 'a story with a figure or a duration', accuses: 'an accusation', 'names-somebody': 'the name of an authority or a firm', words: 'a forbidden word, or more than one sentence', opposite: 'a story that tells the opposite', 'says-more': 'a story that tells something that is not in its events', 'not-told': 'an event that its story does not tell', repeated: 'the same again', 'wrong-date': 'a story of a month, a season or a holiday, when the worst moment for this business is another one', contained: 'two events when one already contains the other: if the business is closed, nobody buys less',
};

const MEASURE: Record<EventType, [target: string, size: string]> = {
  customer_lost: ['customer', 'part of its last invoices that is never paid'], customer_late: ['customer', 'days of delay'], demand_fall: ['customer, channel or null = all the sales', 'part of its orders, or of the sales, that goes'], supplier_fails: ['supplier', 'not used, 0'], input_price: ['supplier', 'price rise as a fraction'], cyberattack: ['null', 'cost in days of sales'],
  key_person: ['null', 'cost in days of sales'], credit_cut: ['null', 'not used, 0'], rates_up: ['null', 'rise as a fraction'], premises_stop: ['null', 'not used, 0'], lawsuit: ['null', 'cost in days of sales'], channel_closed: ['channel', 'not used, 0'], staff_cost: ['null', 'extra cost of wages as a fraction (overtime, extra shifts, temporary staff)'], currency: ['null', 'rise as a fraction'],
};
/** What the two steps may use: never the causes that any company has. */
export const USABLE: EventType[] = ['customer_lost', 'customer_late', 'demand_fall', 'supplier_fails', 'input_price', 'premises_stop', 'lawsuit', 'channel_closed', 'staff_cost', 'currency'];
export function kinds(view: BusinessView, which: EventType[] = USABLE): string {
  return which.flatMap((t) => {
    const b = likeOf(view.library, t);
    if (!b) return [];
    const size = t === 'demand_fall' ? [0.1, 1] : b.size;
    return [`- ${t} | ${MEASURE[t][0]} | ${MEASURE[t][1]}${/not used/.test(MEASURE[t][1]) ? '' : `, ${size.map((x) => Number(x.toPrecision(2))).join(' to ')}`} | ${b.duration.join(' to ')}`];
  }).join('\n');
}

/** The business in a few lines: figures, labels and words of our own. Not one word of the owner. */
export function describe(v: BusinessView): string {
  const pc = (x: number) => `${Math.round(x * 100)} %`, small = (x: number) => (x > 0 && x < 0.01 ? 'less than 1 %' : pc(x));
  const name = (x: { label: string; kind?: string; sells?: string[]; from?: string }) => `${x.label}${x.kind ? `, ${x.kind}` : ''}${x.sells?.length ? ` (${x.sells.join(', ')})` : ''}${x.from ? `, from ${x.from}` : ''}`;
  return [
    'Business:', `- sector: ${v.sector}${v.trade?.length ? `; what it does or sells: ${v.trade.join(', ')}` : ''}${v.country ? `; country: ${countryName(v.country)}` : ''}${v.people ? `; people: ${v.people}` : ''}`,
    `- sales per month: ${v.sales_month}; cash: ${v.cash}; best month: ${MONTHS[v.best - 1]}, worst month: ${MONTHS[v.worst - 1]}`,
    ...(v.premises_share !== undefined ? [`- ${pc(v.premises_share)} of its sales need its premises`] : []), ...(v.machines_share !== undefined ? [`- it spends ${small(v.machines_share)} of its sales on machines and vehicles`] : []),
    ...v.customers.map((c) => `- customer ${name(c)}${c.crowd ? ' (many small ones, never all at the same time)' : ''}: ${pc(c.share)} of sales, pays ${c.pays_in_days < 0 ? `${-c.pays_in_days} days before` : `in ${c.pays_in_days} days`}${c.wages ? `; ${pc(c.wages)} of the wages work for it` : ''}`),
    ...v.suppliers.map((s) => `- supplier ${name(s)}: costs ${pc(s.cost_rate)} of sales, without it ${pc(s.stops_share)} of sales stop${s.stock_days !== undefined ? `; stock for ${s.stock_days} days` : ''}`),
    ...v.channels.map((c) => `- channel ${name(c)}: ${pc(c.share)} of sales`),
    '', `Already listed, with any cause: ${[...new Set(v.library.map((b) => LISTED[b.type]))].join('; ')}.`,
  ].join('\n');
}
export const LISTED: Record<EventType, string> = {
  customer_lost: 'a large customer leaves', customer_late: 'a customer pays late', demand_fall: 'all the sales fall', supplier_fails: 'a supplier cannot deliver', input_price: 'a purchase gets dearer', cyberattack: 'the computers stop', key_person: 'a key person is missing', credit_cut: 'the bank cuts the credit line',
  rates_up: 'interest rates rise', premises_stop: 'the premises close', lawsuit: 'a claim or a fine', channel_closed: 'a sales platform closes the account', staff_cost: 'wages rise', currency: 'the currency gets weaker',
};

export function parseList(text: string): unknown[] {
  const clean = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const a = clean.indexOf('['), b = clean.lastIndexOf(']');
  for (const s of [clean.slice(a, b + 1), clean.slice(clean.indexOf('{'), clean.lastIndexOf('}') + 1)]) {
    try {
      const v = JSON.parse(s.replace(/,\s*([}\]])/g, '$1'));
      if (Array.isArray(v)) return v;
      if (isObject(v)) return Object.values(v).find(Array.isArray) ?? [v];
    } catch { /* next */ }
  }
  return whole(clean.slice(Math.max(0, a)));
}
/** An answer cut by its length: the objects that did arrive whole. */
function whole(s: string): unknown[] {
  const out: unknown[] = [];
  for (let from = 0, open = 0, i = 0, text = false; i < s.length; i++) {
    if (s[i] === '"' && s[i - 1] !== '\\') text = !text;
    if (text) continue;
    if (s[i] === '{' && open++ === 0) from = i;
    if (s[i] === '}' && open > 0 && --open === 0) { try { out.push(JSON.parse(s.slice(from, i + 1))); } catch { /* not this one */ } }
  }
  return out;
}
