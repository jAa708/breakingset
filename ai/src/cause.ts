// One cause, two blows. The engine finds the pairs of blows that leave a company without cash. It cannot say what would bring both at once: that is asked to a
// model. Code checks each cause with the rules of the adversary (adversary.ts), the engine plays it alone and looks for the fewest days that are enough, and
// every figure on the screen is of the engine. The pair is never a find of the model: the engine had it. A cause is «not checked» until somebody gives a
// public source for the link, and it counts in nothing until the owner accepts it.

import { ACCUSES, called, checkProposal, describe, factOf, FIXED, HALF_YEAR, kinds, LABEL_RE, legalWage, labels, labelsIn, likeOf, LISTED, parseList, PASSING, read, readProposal, REASONS, SAY, toExtraBlows, USABLE, viewOf, type BusinessView, type Proposal, type Refused } from './adversary.ts';
import { forbiddenClaims } from './claims.ts';
import type { Answer, Company, CompanyContext, EnginePort, EventType, SimResult } from './engine-port.ts';
import { numberRule } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { fold } from './quotes.ts';
import { namesSomebody, overlap, saysHowLong, stems } from './specific.ts';
import type { Message, Provider } from './types.ts';
import { isObject } from './verify.ts';
import { fallsIn, type Year } from './when.ts';

export const MOST_PAIRS = 12, MOST_CAUSES = 4, MOST_TURNS = 3, CAUSE_TOKENS = 1800;
export const NOT_CHECKED = 'not checked';
/** The kinds of blow that one cause can bring. A cyberattack, a person who leaves and a rise of interest are causes that any business has: the library has them. */
const KINDS: EventType[] = [...USABLE, 'credit_cut'];

type On = { type: EventType; target: string | null };                       // target: a label
/** A pair that leaves the company without cash, and neither half alone. */
export interface PairSeen { id: string; blows: [On, On] }
/** What the page gives of a pair: the two rows of the library of core, by position, as in `result.blows.sets`. */
export interface FromCore { blows: { sets: { blows: number[] }[] } | null; library: { key: string; type: EventType; target: string | null; name: string; proposed_by_ai?: boolean; made_of?: unknown }[] }
/** A public page about the link between one cause and two blows, found and read outside this program. */
export interface Source {
  standing: 'happened' | 'rule' | 'partly';      // it happened to somebody; there is a rule that links the two; or only a part of it is documented
  says: string; title: string; url: string;
  lasted?: string;                               // how long it lasted there. Never beside the days of the engine as if one proved the other
  but?: string;                                  // what the page does not show
  also?: { title: string; url: string }[];
}

/** What one turn told: the cause, and what the engine said. For the next turn. */
export interface Told { pair: string; cause: string; events: (On & { size: number; days: number })[]; verdict?: { least: number | null; late: boolean; room: number } }
export interface CauseVars { view: BusinessView; pairs: PairSeen[]; turn: number; told?: Told[]; refused?: CauseReason[] }
export const CAUSE_REASONS = [...REASONS, 'no-pair', 'not-the-pair'] as const;
export type CauseReason = (typeof CAUSE_REASONS)[number];
const WHY_NOT: Record<CauseReason, string> = { ...SAY, 'no-pair': 'a cause of a pair that is not in the list', 'not-the-pair': 'events that do not hit the two blows of its pair', 'not-told': 'a sentence that does not tell both events' };

export interface Cause {
  id: string;
  pair: { id: string; blows: [number, number]; names: [string, string] };   // positions in the library of core, and the names that the page shows
  /** Its story, with the names back, is proposal.story; what the engine played is proposal.fact. When it is fatal, with the fewest days that are enough. toExtraBlows() and proposal.later accept it. */
  proposal: Proposal;
  question: string;                    // to the owner, with the names back
  why: string | null;                  // why one thing reaches both ends
  /** Alone, inside the range of the library, it leaves the company without cash. */
  fatal: boolean;
  /** From how many days: with these and with any more it runs out. `late`: days that an invoice waits beyond the usual; else, days that both blows last, except the one that the library lets last less (premises closed, 90 at most) and a supplier that stops, which is not felt before the stock ends: what each one lasted is in proposal.fact, in days. null: it is not fatal, or it has no days to count. */
  least: { days: number; late: boolean } | null;
  /** The most days that the library allows, for the end of a slider; 0 when there are no days to count. */
  longest: number;
  /** The most days of each event, for atDays(). */
  reach: number[];
  /** Its worst year, with those days: the day on which cash runs out or null, what is missing on the worst day, and the room when it gets through. */
  year: SimResult & { start: number; missing: number | null };
  help: Answer | null;                 // the cheapest measure of the list that answers it, found by the engine. null: none does, or it is not fatal
  plays: string[];
  /** It went through by the third exception, the minimum wage of the law: decided after the first answers were read, so it is counted apart. */
  legal_wage: boolean;
  /** A public page about the link between the cause and the two blows, or null: then the page writes NOT_CHECKED. */
  source: Source | null;
  /** The model that wrote it, when the answer is a recorded one. */
  model: string | null;
  turn: number;
}
export interface CauseResult {
  label: 'one cause proposed by the AI, judged by the engine'; in_survival: false;
  causes: Cause[];                     // the fatal ones, those that need fewer days first; at most three
  judged: Cause[];                     // every one that the engine played, in order
  refused: { reason: CauseReason; said: unknown }[];
  pairs: PairSeen[];                   // what was asked about. Empty: the engine found no pair that one cause could bring, and nothing was asked
  turns: number; by: string;
}

type Row = PairSeen & { rows: [number, number] };
const keyOf = (blows: readonly On[]) => blows.map((x) => `${x.type}:${x.target}`).sort().join('|');
/** Up to twelve pairs of the result, in its order, for which one cause can be looked for: first the ones of two particular places, then the ones with a general fall in sales. */
export const pairsOf = (from: FromCore, company: Company, context: CompanyContext): Row[] => allPairs(from, company, context).slice(0, MOST_PAIRS).map((p, i) => ({ ...p, id: `P${i + 1}` }));
/** The pairs that a recorded answer speaks about, with the ids that it saw: the order of the result changes with what is asked to the engine. One that the engine does not find today falls out. */
function samePairs(seen: PairSeen[], from: FromCore, company: Company, context: CompanyContext): Row[] {
  const now = new Map(allPairs(from, company, context).map((p) => [keyOf(p.blows), p]));
  return seen.flatMap((s) => { const p = now.get(keyOf(s.blows)); return p ? [{ ...p, id: s.id }] : []; });
}
function allPairs(from: FromCore, company: Company, context: CompanyContext): Row[] {
  const label = new Map([...labels(company, context)].map(([l, x]) => [x.id, l])), out: Row[] = [], seen = new Set<string>();
  // a customer that goes bust without paying is another blow than one that leaves, and no cause may say it of anybody (the rules of the story)
  const on = (i: number): On | null => { const b = from.library[i]; if (!b || b.proposed_by_ai || b.made_of || !KINDS.includes(b.type) || b.key.startsWith('customer_fails')) return null; const target = b.target === null ? null : label.get(b.target); return target === undefined ? null : { type: b.type, target }; };
  const two = (from.blows?.sets ?? []).filter((s) => s.blows.length === 2), general = (s: { blows: number[] }) => s.blows.some((i) => from.library[i].type === 'demand_fall' && from.library[i].target === null);
  for (const s of [...two.filter((x) => !general(x)), ...two.filter(general)]) {
    const a = on(s.blows[0]), b = on(s.blows[1]);
    if (!a || !b) continue;
    const key = keyOf([a, b]);
    if (seen.has(key)) continue;
    seen.add(key); out.push({ id: '', blows: [a, b], rows: [s.blows[0], s.blows[1]] });
  }
  return out;
}

const say = (x: On) => `${LISTED[x.type]}${x.target ? ` (${x.target})` : ''}`;
/** The hosted function builds the same messages from the same variables. */
export function causeMessages({ view, pairs, told, refused }: CauseVars): Message[] {
  const before = !told?.length && !refused?.length ? '' : [
    '\n\nYour causes of before' + (told?.some((t) => t.verdict) ? ', played by the engine with the longest days of their range' : '') + ':',
    ...(told ?? []).map((t) => `- ${t.pair}: ${t.cause}${t.verdict ? ` -> ${t.verdict.least !== null ? `it leaves the business without cash, from ${t.verdict.least} days${t.verdict.late ? ' late' : ''}` : (t.verdict.room < 0 ? `it just gets through, short of ${-t.verdict.room} for a few days` : `it gets through, with ${t.verdict.room} left on its worst day`)}` : ''}`),
    ...(refused?.length ? [`- refused by the program: ${[...new Set(refused)].map((r) => WHY_NOT[r]).join('; ')}`] : []),
    told?.some((t) => t.verdict) ? 'Write up to four more. Do not repeat a cause. Where the business got through, look for one that hits harder or longer; where one needs very many days, look for one that a sceptic would believe for that long.' : 'Write up to four more, different from those.',
  ].join('\n');
  return [
    { role: 'system', content: PROMPTS.cause },
    { role: 'user', content: `${describe(view).split('\n\nAlready listed')[0]}\n\nPairs that leave it without cash, and neither half alone:\n${pairs.map((p) => `- ${p.id}: ${say(p.blows[0])} + ${say(p.blows[1])}`).join('\n')}\n\nKinds of event: type | target | what \`size\` measures and its range | range of \`days\`\n${kinds(view, KINDS)}${before}`, carries: ['company'] },
  ];
}

/** One question to the owner. Null when it breaks a rule: then code asks it. */
export function goodQuestion(raw: unknown, targets: (string | null)[]): string | null {
  const q = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '', bare = q.replace(LABEL_RE, 'it');
  return q.length >= 15 && q.length <= 180 && /^[^?]*\?$/.test(q) && labelsIn(q).every((l) => targets.includes(l)) && !ACCUSES.test(fold(q).s.replace(/(?<![\p{L}])(?:re)?audit(?:s|ed)?(?![\p{L}])/gu, 'check')) && !namesSomebody(q) && !saysHowLong(q) && numberRule(bare, [], 'en').ok && forbiddenClaims(q, 'en').length === 0 ? q : null;
}
/** The two events hit the two blows of the pair: the same place (that customer, supplier or channel), or the same kind of blow on the whole company. */
function hits(events: { type: EventType; target: string | null }[], blows: [On, On]): boolean {
  const one = (e: On, b: On) => (b.target !== null ? e.target === b.target : e.target === null && e.type === b.type) || (b.type === 'demand_fall' && b.target === null && e.type === 'demand_fall');
  return events.length === 2 && ((one(events[0], blows[0]) && one(events[1], blows[1])) || (one(events[0], blows[1]) && one(events[1], blows[0])));
}

/** What the hosted function gives back of an answer: the same rules as on the page, and of what breaks one, only the reason. */
export const cleanCauses = (raw: string, { view, pairs }: CauseVars): object[] => parseList(raw).slice(0, MOST_CAUSES).map((x) => {
  const pair = isObject(x) ? pairs.find((p) => p.id === x.pair) : undefined;
  if (!isObject(x) || !pair) return { refused: 'no-pair' };
  const t = readProposal({ story: x.cause, events: x.events, why: x.why }, view, 'en', true);
  if ('reason' in t) return { pair: pair.id, refused: t.reason };
  if (!hits(t.events, pair.blows)) return { pair: pair.id, refused: 'not-the-pair' };
  return { pair: pair.id, cause: t.story, events: t.events.map(({ type, target, size, days }) => ({ type, target, size, days })), why: t.why, question: goodQuestion(x.question, askable(pair.blows, view)) };
});
/** Who a question may name: the two ends of the pair, and any customer when one end is all the sales. */
const askable = (blows: readonly On[], view: BusinessView) => [...blows.map((b) => b.target), ...(blows.some((b) => b.type === 'demand_fall' && b.target === null) ? view.customers.map((c) => c.label) : [])];

export interface CauseOptions {
  /** 1 = one question. More: each turn is told what the engine said (`feedback`, true) or only what was already said (false). */
  turns?: number; feedback?: boolean; signal?: AbortSignal;
  /** What is known of a recorded cause, that is named by its first words as the model wrote them: who wrote it, and the public page about it. */
  known?: { cause: string; model: string; source?: Source }[];
  /** With recorded answers: the pairs that were asked then, as they were (CauseResult.pairs). */
  pairs?: PairSeen[];
  onTurn?(turn: number): void; onCause?(cause: Cause, turn: number): void;
}

/** Not one figure of the model: the size is the hard one of the library, with which the engine found the pair. Of a customer the model only says whether it stops or buys less. */
function atLibrarySize(p: Proposal, size: (type: EventType) => number, most: (type: EventType) => number): Proposal {
  const events = p.events.map((e) => { const said = e.type === 'demand_fall' && e.target !== null && e.said >= 0.75 ? 1 : size(e.type); return { ...e, said, size: said, cut: false, duration: FIXED.includes(e.type) ? e.duration : most(e.type) }; });
  return { ...p, ...events[0], cut: false, events, fact: factOf(events, p.later, p.month, p.lang, true) };
}
/** One cause brings both blows at once. If the company gets through that, the second one comes one month later, or two. The model does not say how many days. */
const GAPS = [0, 30, 60];
/** The proposal with both blows of `n` days, or with the invoice `n` days late. What has no days (a customer that never comes back, a claim, a bank that cuts) stays. */
function lasting(p: Proposal, n: number, late: boolean, reach: number[]): Proposal {
  const events = p.events.map((e, i) => (late ? (e.type === 'customer_late' ? { ...e, said: n, size: n } : e) : FIXED.includes(e.type) ? e : { ...e, duration: Math.max(Math.min(n, reach[i]), Math.min(e.least ?? 0, reach[i])) }));
  return { ...p, ...events[0], events, fact: factOf(events, p.later, p.month, p.lang, true) };
}

/** The same cause with other days: what the engine plays when somebody moves them. From 1 to `longest`. */
export function atDays(cause: Cause, days: number): Proposal {
  const n = Math.max(1, Math.min(cause.longest, Math.round(days)));
  return cause.longest === 0 || !Number.isFinite(n) ? cause.proposal : lasting(cause.proposal, n, cause.proposal.events.filter((e) => !FIXED.includes(e.type)).every((e) => e.type === 'customer_late'), cause.reach);
}

export async function causes(company: Company, context: CompanyContext, engine: EnginePort, from: FromCore, provider: Provider, options: CauseOptions = {}): Promise<CauseResult> {
  const pairs = options.pairs ? samePairs(options.pairs, from, company, context) : pairsOf(from, company, context), view = viewOf(company, context, engine.library), names = labels(company, context), turns = Math.min(MOST_TURNS, Math.max(1, options.turns ?? 1)), feedback = options.feedback ?? true;
  const out: CauseResult = { label: 'one cause proposed by the AI, judged by the engine', in_survival: false, causes: [], judged: [], refused: [], pairs: pairs.map(({ rows: _, ...p }) => p), turns: 0, by: provider.id };
  if (pairs.length === 0 || provider.where === 'none') return out;
  const without = engine.simulate(company, [], context), year: Year = { country: context.country, currency: company.currency, season: company.season, start_day: company.start_day }, told: Told[] = [];
  const most = (type: EventType) => { const top = likeOf(view.library, type)?.duration[1] ?? 1; return PASSING.includes(type) ? Math.min(HALF_YEAR, top) : top; };
  if (without.broke !== null) return out;                                            // it runs out by itself: no pair is needed, and none was found
  for (let turn = 1; turn <= turns; turn++) {
    options.onTurn?.(turn);
    const refused = out.refused.map((r) => r.reason), vars: CauseVars = { view, pairs: out.pairs, turn, ...(told.length ? { told: feedback ? told : told.map(({ verdict: _, ...t }) => t) } : {}), ...(turn > 1 && refused.length ? { refused } : {}) };
    let list: unknown[];
    try { list = parseList(await provider.ask(causeMessages(vars), { maxTokens: CAUSE_TOKENS, signal: options.signal, job: { name: 'cause', vars } })); } catch (e) { if (turn === 1) throw e; break; }
    out.turns = turn;
    for (const raw of list.slice(0, MOST_CAUSES)) {
      const complain = (reason: CauseReason) => { out.refused.push({ reason, said: raw }); };
      if (!isObject(raw)) { complain('bad-shape'); continue; }
      const pair = pairs.find((p) => p.id === raw.pair);
      if (!pair) { complain('no-pair'); continue; }
      // the hosted function gives back only the reason of what it refused
      if (CAUSE_REASONS.includes(raw.refused as CauseReason)) { complain(raw.refused as CauseReason); continue; }
      const asked = checkProposal({ story: raw.cause, events: raw.events, later: raw.later, month: raw.month ?? null, why: raw.why }, company, context, engine.library, `K${out.judged.length + 1}`, 'en', out.judged.length, view, true);
      if ('reason' in asked) { complain((asked as Refused).reason); continue; }
      const labelled = asked.events.map((e) => ({ type: e.type, target: e.target === null ? null : [...names].find(([, x]) => x.id === e.target)?.[0] ?? null }));
      if (!hits(labelled, pair.blows)) { complain('not-the-pair'); continue; }
      if (out.judged.some((c) => overlap(stems(c.proposal.told), stems(asked.told)) >= 0.6)) { complain('repeated'); continue; }
      const cause = judged(asked, pair, raw, turn);
      if (!cause) { complain('wrong-date'); continue; }
      out.judged.push(cause); options.onCause?.(cause, turn);
      told.push({ pair: pair.id, cause: asked.told, events: labelled.map((e, i) => ({ ...e, size: asked.events[i].said, days: asked.events[i].duration })), verdict: { least: cause.least?.days ?? null, late: cause.least?.late ?? false, room: Math.round(cause.year.min_room) } });
    }
  }
  const fatal = out.judged.filter((c) => c.fatal).sort((a, b) => (a.least?.days ?? 0) - (b.least?.days ?? 0));
  // two causes of the same pair teach less than two different ones
  const first = fatal.filter((c, i) => !fatal.slice(0, i).some((x) => x.pair.id === c.pair.id));
  out.causes = [...first, ...fatal.filter((c) => !first.includes(c))].slice(0, 3);
  for (const c of out.causes) if (engine.answer) c.help = engine.answer(toExtraBlows(c.proposal, engine.library), c.proposal.later, null);
  return out;

  /** The engine plays it alone: with the longest days of its range first, and then with fewer, until one less is not enough. null: its story names a time of the year in which its worst start is not. */
  function judged(asked: Proposal, pair: (typeof pairs)[number], raw: Record<string, unknown>, turn: number): Cause | null {
    asked = atLibrarySize(asked, (type) => likeOf(engine.library, type)!.size.bad, most);
    const ask = (p: Proposal) => engine.judge(toExtraBlows(p, engine.library), p.later, null), runs = asked.events.filter((e) => !FIXED.includes(e.type)), late = runs.length > 0 && runs.every((e) => e.type === 'customer_late');
    const top = runs.length === 0 ? 0 : late ? Math.round(likeOf(view.library, 'customer_late')!.size[1]) : Math.max(...runs.map((e) => most(e.type)));
    const reach = asked.events.map((e) => most(e.type));
    /** With `n` days and the second blow at that moment. Each length is played once. */
    const played = new Map<string, { p: Proposal; j: ReturnType<typeof ask> }>();
    const at = (n: number, later: number) => {
      const key = `${n}:${later}`, was = played.get(key);
      if (was) return was;
      const q = { ...asked, later }, p = top ? lasting(q, n, late, reach) : { ...q, fact: factOf(q.events, later, q.month, q.lang, true) }, now = { p, j: ask(p) };
      played.set(key, now); return now;
    };
    const falls = (n: number, later: number) => at(n, later).j.alone.ran_out !== null;
    // «From 98 days» says that no longer length gets through either. A longer blow is not always worse (a bill may arrive when the sales are back), so every length is played, from the longest down to the first that gets through.
    const later = GAPS.find((g) => falls(top, g)), fatal = later !== undefined;
    let days = top; if (fatal) while (days > 1 && falls(days - 1, later)) days--;
    const least: Cause['least'] = fatal && top ? { days, late } : null, { p, j } = at(days, later ?? 0);
    if (!fallsIn(asked.told, j.alone.day, year)) return null;
    // «the workshop of S2», when S2 is «the truck workshop», is S2
    const back = (s: string) => s.replace(/\b(?:the|a|an) (\p{Ll}+) of ((?:C|S|CH)\d{1,2})(?![\p{L}\p{N}])/giu, (all, thing: string, l: string) => (names.get(l) && fold(names.get(l)!.name).s.split(' ').includes(fold(thing).s) ? l : all)).replace(LABEL_RE, (l) => (names.has(l) ? called(names.get(l)!.name) : l));
    const q = goodQuestion(raw.question, askable(pair.blows, view)), text = q ? back(q) : 'Could one thing do both in your company, and for how long?';
    const words = fold(asked.told).s, known = options.known?.find((s) => words.startsWith(fold(s.cause).s));
    return {
      id: asked.id, pair: { id: pair.id, blows: pair.rows, names: [from.library[pair.rows[0]].name, from.library[pair.rows[1]].name] }, proposal: p, question: text.charAt(0).toUpperCase() + text.slice(1), why: asked.why, fatal, least, longest: top, reach,
      year: { ...read(j.alone), missing: j.alone.missing ?? null }, help: null, plays: j.plays ?? [], legal_wage: legalWage(asked.told, asked.events.map((e) => e.type)), source: known?.source ?? null, model: known?.model ?? null, turn,
    };
  }
}
/** Exactly what the first question carries of the company, for the page to show before anything leaves. */
export const whatCauseSends = (company: Company, context: CompanyContext, engine: EnginePort, from: FromCore): string => causeMessages({ view: viewOf(company, context, engine.library), pairs: pairsOf(from, company, context), turn: 1 })[1].content;
