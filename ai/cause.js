// One cause, two blows. The engine finds the pairs of blows that leave a company without cash. It cannot say what would bring both at once: that is asked to a
// model. Code checks each cause with the rules of the adversary (adversary.ts), the engine plays it alone and looks for the fewest days that are enough, and
// every figure on the screen is of the engine. The pair is never a find of the model: the engine had it. A cause is «not checked» until somebody gives a
// public source for the link, and it counts in nothing until the owner accepts it.

import { ACCUSES, called, checkProposal, describe, factOf, FIXED, HALF_YEAR, kinds, LABEL_RE, legalWage, labels, labelsIn, likeOf, LISTED, parseList, PASSING, read, readProposal, REASONS, SAY, toExtraBlows, USABLE, viewOf,                                                } from './adversary.js';
import { kindsOf,           } from './cause-kinds.js';
import { forbiddenClaims } from './claims.js';

import { kindOf, thingsIn } from './kinds.js';
import { numberRule } from './number-rule.js';
import { PROMPTS } from './prompts.js';
import { fold } from './quotes.js';
import { namesSomebody, overlap, saysHowLong, stems } from './specific.js';

import { isObject } from './verify.js';
import { fallsIn,           } from './when.js';

export const MOST_PAIRS = 12, MOST_CAUSES = 4, MOST_TURNS = 3, CAUSE_TOKENS = 1800;
export const NOT_CHECKED = 'not checked';
/** The kinds of blow that one cause can bring. A cyberattack, a person who leaves and a rise of interest are causes that any business has: the library has them. */
const KINDS              = [...USABLE, 'credit_cut'];

                                                                            // target: a label
/** A pair that leaves the company without cash, and neither half alone. */

/** What the page gives of a pair: the two rows of the library of core, by position, as in `result.blows.sets`. */

/** A public page about the link between one cause and two blows, found and read outside this program. */

/** What one turn told: the cause, and what the engine said. For the next turn. */

export const CAUSE_REASONS = [...REASONS, 'no-pair', 'not-the-pair']         ;

const WHY_NOT                              = { ...SAY, 'no-pair': 'a cause of a pair that is not in the list', 'not-the-pair': 'events that do not hit the two blows of its pair', 'not-told': 'a sentence that does not tell both events' };

const keyOf = (blows               ) => blows.map((x) => `${x.type}:${x.target}`).sort().join('|');
/** Up to twelve pairs of the result, in its order, for which one cause can be looked for: first the ones of two particular places, then the ones with a general fall in sales. */
export const pairsOf = (from          , company         , context                )        => allPairs(from, company, context).slice(0, MOST_PAIRS).map((p, i) => ({ ...p, id: `P${i + 1}` }));
/** The pairs that a recorded answer speaks about, with the ids that it saw: the order of the result changes with what is asked to the engine. One that the engine does not find today falls out. */
function samePairs(seen            , from          , company         , context                )        {
  const now = new Map(allPairs(from, company, context).map((p) => [keyOf(p.blows), p]));
  return seen.flatMap((s) => { const p = now.get(keyOf(s.blows)); return p ? [{ ...p, id: s.id }] : []; });
}
function allPairs(from          , company         , context                )        {
  const label = new Map([...labels(company, context)].map(([l, x]) => [x.id, l])), out        = [], seen = new Set        ();
  // a customer that goes bust without paying is another blow than one that leaves, and no cause may say it of anybody (the rules of the story)
  const on = (i        )            => { const b = from.library[i]; if (!b || b.proposed_by_ai || b.made_of || !KINDS.includes(b.type) || b.key.startsWith('customer_fails')) return null; const target = b.target === null ? null : label.get(b.target); return target === undefined ? null : { type: b.type, target }; };
  const two = (from.blows?.sets ?? []).filter((s) => s.blows.length === 2), general = (s                     ) => s.blows.some((i) => from.library[i].type === 'demand_fall' && from.library[i].target === null);
  for (const s of [...two.filter((x) => !general(x)), ...two.filter(general)]) {
    const a = on(s.blows[0]), b = on(s.blows[1]);
    if (!a || !b) continue;
    const key = keyOf([a, b]);
    if (seen.has(key)) continue;
    seen.add(key); out.push({ id: '', blows: [a, b], rows: [s.blows[0], s.blows[1]] });
  }
  return out;
}

const say = (x    ) => `${LISTED[x.type]}${x.target ? ` (${x.target})` : ''}`;
/** The hosted function builds the same messages from the same variables. */
export function causeMessages({ view, pairs, told, refused }           )            {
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
export function goodQuestion(raw         , targets                   )                {
  const q = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '', bare = q.replace(LABEL_RE, 'it').replace(/\bmost of\b/gi, 'of');      // «most of your trips» gives no figure
  return q.length >= 15 && q.length <= 180 && /^[^?]*\?$/.test(q) && labelsIn(q).every((l) => targets.includes(l)) && !ACCUSES.test(fold(q).s.replace(/(?<![\p{L}])(?:re)?audit(?:s|ed)?(?![\p{L}])/gu, 'check')) && !namesSomebody(q) && !saysHowLong(bare) && numberRule(bare, [], 'en').ok && forbiddenClaims(q, 'en').length === 0 ? q : null;
}
/** The two events hit the two blows of the pair: the same place (that customer, supplier or channel), or the same kind of blow on the whole company. */
export function hits(events                                              , blows          )          {
  const one = (e    , b    ) => (b.target !== null ? e.target === b.target : e.target === null && e.type === b.type) || (b.type === 'demand_fall' && b.target === null && e.type === 'demand_fall');
  return events.length === 2 && ((one(events[0], blows[0]) && one(events[1], blows[1])) || (one(events[0], blows[1]) && one(events[1], blows[0])));
}

/** What the hosted function gives back of an answer: the same rules as on the page, and of what breaks one, only the reason. */
export const cleanCauses = (raw        , { view, pairs }           )           => parseList(raw).slice(0, MOST_CAUSES).map((x) => {
  const pair = isObject(x) ? pairs.find((p) => p.id === x.pair) : undefined;
  if (!isObject(x) || !pair) return { refused: 'no-pair' };
  const t = readProposal({ story: x.cause, events: x.events, why: x.why }, view, 'en', true);
  if ('reason' in t) return { pair: pair.id, refused: t.reason };
  if (!hits(t.events, pair.blows)) return { pair: pair.id, refused: 'not-the-pair' };
  return { pair: pair.id, cause: t.story, events: t.events.map(({ type, target, size, days }) => ({ type, target, size, days })), why: t.why, question: goodQuestion(x.question, askable(pair.blows, view)) };
});
/** Who a question may name: the two ends of the pair, and any customer when one end is all the sales. */
const askable = (blows               , view              ) => [...blows.map((b) => b.target), ...(blows.some((b) => b.type === 'demand_fall' && b.target === null) ? view.customers.map((c) => c.label) : [])];

/** Not one figure of the model: the size is the hard one of the library, with which the engine found the pair. Of a customer the model only says whether it stops or buys less. */
function atLibrarySize(p          , size                             , most                             )           {
  const events = p.events.map((e) => { const said = e.type === 'demand_fall' && e.target !== null && e.said >= 0.75 ? 1 : size(e.type); return { ...e, said, size: said, cut: false, duration: FIXED.includes(e.type) ? e.duration : most(e.type) }; });
  return { ...p, ...events[0], cut: false, events, fact: factOf(events, p.later, p.month, p.lang, true) };
}
/** One cause brings both blows at once. If the company gets through that, the second one comes one month later, or two. The model does not say how many days. */
const GAPS = [0, 30, 60];
/** The proposal with both blows of `n` days, or with the invoice `n` days late. What has no days (a customer that never comes back, a claim, a bank that cuts) stays. */
function lasting(p          , n        , late         , reach          )           {
  const events = p.events.map((e, i) => (late ? (e.type === 'customer_late' ? { ...e, said: n, size: n } : e) : FIXED.includes(e.type) ? e : { ...e, duration: Math.max(Math.min(n, reach[i]), Math.min(e.least ?? 0, reach[i])) }));
  return { ...p, ...events[0], events, fact: factOf(events, p.later, p.month, p.lang, true) };
}

/** The same cause with other days: what the engine plays when somebody moves them. From 1 to `longest`. */
export function atDays(cause       , days        )           {
  const n = Math.max(1, Math.min(cause.longest, Math.round(days)));
  return cause.longest === 0 || !Number.isFinite(n) ? cause.proposal : lasting(cause.proposal, n, cause.proposal.events.filter((e) => !FIXED.includes(e.type)).every((e) => e.type === 'customer_late'), cause.reach);
}

/** An owner often writes what is bought and not who sells it: «Imported board». A board does not ask for more money: its supplier does. */
const whoSells = (name        )         => (/^(?:the|a|an|our|its|my)\s| \p{Lu}/iu.test(name.replace(/ \p{Ll}+/gu, '')) || kindOf(name) || called(name).startsWith('the ') || thingsIn(name).length === 0 ? name : `The supplier of ${name.charAt(0).toLowerCase()}${name.slice(1)}`);

/** Everything that is needed to judge a cause on one company. */
function bench(given         , context                , engine            , from          ) {
  const company = { ...given, suppliers: given.suppliers.map((s) => ({ ...s, name: whoSells(s.name) })) };
  const view = viewOf(given, context, engine.library), names = labels(company, context), year       = { country: context.country, currency: company.currency, season: company.season, start_day: company.start_day };
  const most = (type           ) => { const top = likeOf(view.library, type)?.duration[1] ?? 1; return PASSING.includes(type) ? Math.min(HALF_YEAR, top) : top; };
  // two causes of one pair run the same blows: the engine is asked once
  const seen = new Map                                         ();
  const ask = (p          ) => { const key = JSON.stringify([p.later, p.events.map((e) => [e.type, e.target, e.size, e.duration])]), was = seen.get(key) ?? engine.judge(toExtraBlows(p, engine.library), p.later, null); seen.set(key, was); return was; };
  const labelOf = (id               ) => (id === null ? null : [...names].find(([, x]) => x.id === id)?.[0] ?? null);
  return { view, labelOf, judge, help: (c       ) => { if (engine.answer) c.help = engine.answer(toExtraBlows(c.proposal, engine.library), c.proposal.later, null); } };

  /** The rules first, and then the engine. */
  function judge(raw                         , pair     , before         , turn        , mode                  , known                                                        )                      {
    const asked = checkProposal({ story: raw.cause, events: raw.events, later: raw.later, month: raw.month ?? null, why: raw.why }, company, context, engine.library, `K${before.length + 1}`, 'en', before.length, view, mode);
    if ('reason' in asked) return (asked           ).reason;
    if (!hits(asked.events.map((e) => ({ type: e.type, target: labelOf(e.target) })), pair.blows)) return 'not-the-pair';
    if (before.some((c) => overlap(stems(c.proposal.told), stems(asked.told)) >= 0.6)) return 'repeated';
    return played(asked, pair, raw, turn, known) ?? 'wrong-date';
  }

  /** The engine plays it alone: with the longest days of its range first, and then with fewer, until one less is not enough. null: its story names a time of the year in which its worst start is not. */
  function played(asked          , pair     , raw                         , turn        , known                                                        )               {
    asked = atLibrarySize(asked, (type) => likeOf(engine.library, type) .size.bad, most);
    const runs = asked.events.filter((e) => !FIXED.includes(e.type)), late = runs.length > 0 && runs.every((e) => e.type === 'customer_late');
    const top = runs.length === 0 ? 0 : late ? Math.round(likeOf(view.library, 'customer_late') .size[1]) : Math.max(...runs.map((e) => most(e.type)));
    const reach = asked.events.map((e) => most(e.type));
    /** With `n` days and the second blow at that moment. */
    const at = (n        , later        ) => { const q = { ...asked, later }, p = top ? lasting(q, n, late, reach) : { ...q, fact: factOf(q.events, later, q.month, q.lang, true) }; return { p, j: ask(p) }; };
    const falls = (n        , later        ) => at(n, later).j.alone.ran_out !== null;
    // «From 98 days» says that no longer length gets through either. A longer blow is not always worse (a bill may arrive when the sales are back), so every length is played, from the longest down to the first that gets through.
    const later = GAPS.find((g) => falls(top, g)), fatal = later !== undefined;
    let days = top; if (fatal) while (days > 1 && falls(days - 1, later)) days--;
    const least                 = fatal && top ? { days, late } : null, { p, j } = at(days, later ?? 0);
    if (!fallsIn(asked.told, j.alone.day, year)) return null;
    // «the workshop of S2», when S2 is «the truck workshop», is S2
    const back = (s        ) => s.replace(/\b(?:the|a|an) (\p{Ll}+) of ((?:C|S|CH)\d{1,2})(?![\p{L}\p{N}])/giu, (all, thing        , l        ) => (names.get(l) && fold(names.get(l) .name).s.split(' ').includes(fold(thing).s) ? l : all)).replace(LABEL_RE, (l) => (names.has(l) ? called(names.get(l) .name) : l));
    const q = goodQuestion(raw.question, askable(pair.blows, view)), text = q ? back(q) : 'Could one thing do both in your company, and for how long?';
    return {
      id: asked.id, pair: { id: pair.id, blows: pair.rows, names: [from.library[pair.rows[0]].name, from.library[pair.rows[1]].name] }, proposal: p, question: text.charAt(0).toUpperCase() + text.slice(1), why: asked.why, fatal, least, longest: top, reach,
      year: { ...read(j.alone), missing: j.alone.missing ?? null }, help: null, plays: j.plays ?? [], legal_wage: legalWage(asked.told, asked.events.map((e) => e.type)), source: known?.source ?? null, model: known?.model ?? null, turn,
    };
  }
}
/** The fatal ones that are shown: those that need fewer days first, and two causes of the same pair only when there are no more pairs. */
function best(judged         , most        )          {
  const fatal = judged.filter((c) => c.fatal).sort((a, b) => (a.least?.days ?? 0) - (b.least?.days ?? 0)), first = fatal.filter((c, i) => !fatal.slice(0, i).some((x) => x.pair.id === c.pair.id));
  return [...first, ...fatal.filter((c) => !first.includes(c))].slice(0, most);
}

export async function causes(company         , context                , engine            , from          , provider          , options               = {})                       {
  const pairs = options.pairs ? samePairs(options.pairs, from, company, context) : pairsOf(from, company, context), turns = Math.min(MOST_TURNS, Math.max(1, options.turns ?? 1)), feedback = options.feedback ?? true;
  const out              = { label: 'one cause proposed by the AI, judged by the engine', in_survival: false, causes: [], judged: [], refused: [], pairs: pairs.map(({ rows: _, ...p }) => p), turns: 0, by: provider.id };
  if (pairs.length === 0 || provider.where === 'none') return out;
  if (engine.simulate(company, [], context).broke !== null) return out;               // it runs out by itself: no pair is needed, and none was found
  const { view, labelOf, judge, help } = bench(company, context, engine, from), told         = [];
  for (let turn = 1; turn <= turns; turn++) {
    options.onTurn?.(turn);
    const refused = out.refused.map((r) => r.reason), vars            = { view, pairs: out.pairs, turn, ...(told.length ? { told: feedback ? told : told.map(({ verdict: _, ...t }) => t) } : {}), ...(turn > 1 && refused.length ? { refused } : {}) };
    let list           ;
    try { list = parseList(await provider.ask(causeMessages(vars), { maxTokens: CAUSE_TOKENS, signal: options.signal, job: { name: 'cause', vars } })); } catch (e) { if (turn === 1) throw e; break; }
    out.turns = turn;
    for (const raw of list.slice(0, MOST_CAUSES)) {
      const complain = (reason             ) => { out.refused.push({ reason, said: raw }); };
      if (!isObject(raw)) { complain('bad-shape'); continue; }
      const pair = pairs.find((p) => p.id === raw.pair);
      if (!pair) { complain('no-pair'); continue; }
      // the hosted function gives back only the reason of what it refused
      if (CAUSE_REASONS.includes(raw.refused               )) { complain(raw.refused               ); continue; }
      const start = typeof raw.cause === 'string' ? fold(raw.cause.trim()).s : '', known = options.known?.find((k) => start.startsWith(fold(k.cause).s));
      const cause = judge(raw, pair, out.judged, turn, true, known ? { model: known.model, source: known.source ?? null } : null);
      if (typeof cause === 'string') { complain(cause); continue; }
      out.judged.push(cause); options.onCause?.(cause, turn);
      told.push({ pair: pair.id, cause: cause.proposal.told, events: cause.proposal.events.map((e) => ({ type: e.type, target: labelOf(e.target), size: e.said, days: e.duration })), verdict: { least: cause.least?.days ?? null, late: cause.least?.late ?? false, room: Math.round(cause.year.min_room) } });
    }
  }
  out.causes = best(out.judged, 3); out.causes.forEach(help);
  return out;
}

// ---- the library: written beforehand by strong models for every company of a trade, believed by both blind readers, and played now on this one ----------------

/** One cause of the library. `kind`: Kind.key of cause-kinds.ts. The labels are roles: C1 a large customer, S1 the main supplier… */

/** The roles of a kind on the labels of a pair, or null when it is another kind. «The same supplier» has to be the same one. */
export function rolesOn(kind      , blows                   )                             {
  for (const [a, b] of [[0, 1], [1, 0]]) {
    const map = new Map                (), fits = [[kind.blows[0], blows[a]], [kind.blows[1], blows[b]]].every(([k, x]) => {
      if (k.type !== x.type || (k.target === null) !== (x.target === null)) return false;
      if (k.target === null) return true;
      if (map.has(k.target)) return map.get(k.target) === x.target;
      if ([...map.values()].includes(x.target )) return false;
      map.set(k.target, x.target ); return true;
    });
    if (fits) return map;
  }
  return null;
}
/** The events of a kind on some labels, as a model would have written them. Its figures are not used: judging puts the ones of the library and of the engine. */
export const eventsOf = (kind      , forGood         , map                     )           => kind.blows.map((b) => {
  const target = b.target === null ? null : map.get(b.target) ;
  return b.type === 'customer_lost' && !forGood ? { type: 'demand_fall', target, size: 1, days: 183 } : { type: b.type, target, size: b.type === 'demand_fall' ? 0.3 : null, days: null };
});
export const inLabels = (text        , map                     )         => text.replace(LABEL_RE, (l) => map.get(l) ?? l);

/** This company says that it is of the kind that the cause needs: in its name, in what it buys, or in the names of who it buys from and sells to. */
export function isOfKind(only                      , company         , context                )          {
  if (!only?.length) return true;
  const words = [company.name, ...Object.values(context.buys ?? {}), ...[...company.customers, ...company.suppliers, ...context.channels].map((x) => x.name)], things = thingsIn(...words, kindOf(company.name)), own = stems(words.join(' '));
  // what any company of its trade says of itself tells nothing
  const plain = stems('small large company companies business trade shop shops workshop workshops farm farms clinic clinics makers maker using own with that have work works service services firm firms school schools centre centres kitchen kitchens carrier carriers contractor contractors retailers manufacturers factories software repair repairs repairers operators tourism local selling fitting storing street city office offices products goods customers clients');
  // a shop with a large customer has customers of the trade, and one that sells through a platform is on it: the company has already said it
  const large = company.customers.some((c) => !c.crowd), platform = context.channels.length > 0;
  return only.some((o) => (large && /\b(?:trade customers|bulk buyers|business customers|serving businesses|large clients|bulk retailers)\b/i.test(o)) || (platform && /\b(?:platforms?|marketplaces?)\b/i.test(o)) || (!/\s/.test(o) && kindOf(o) !== undefined && kindOf(o) === kindOf(company.name)) || thingsIn(o).some((t) => things.includes(t)) || [...stems(o)].some((w) => !plain.has(w) && own.has(w)));
}

/** A line that rests on invoices: there is one, and at least three tenths of the sales are paid two weeks later or more. Whether the bank really lends on them, only the owner knows: it is the question. */
export const lendsOnInvoices = (company         )          => company.line.limit > 0 && company.customers.reduce((n, c) => n + (c.pays_in_days >= 15 ? c.share : 0), 0) >= 0.3;

export async function causesFor(company         , context                , engine            , from          , library              , options                                                                        = {})                         {
  const trade = library.trades[company.sector] ?? [], mine = trade.filter((w) => isOfKind(w.only, company, context) && (!w.kind.endsWith('+credit_cut') || w.kind.startsWith('customer_late') || lendsOnInvoices(company))), kinds = new Map(kindsOf(company.sector).map((k) => [k.key, k])), pairs = allPairs(from, company, context).map((p, i) => ({ ...p, id: `P${i + 1}` })), out                = { causes: [], longer: [], judged: [], pairs: pairs.length, with_cause: 0, other_kind: 0, refused: 0 };
  out.other_kind = trade.length - mine.length;
  if (pairs.length === 0 || mine.length === 0 || engine.simulate(company, [], context).broke !== null) return out;
  const { judge, help } = bench(company, context, engine, from), enough = (c       ) => c.least === null || c.least.days <= (c.least.late ? library.read_for.late : library.read_for.days);
  for (const pair of pairs) {
    const fit = mine.flatMap((w) => { const kind = kinds.get(w.kind), map = kind && rolesOn(kind, pair.blows); return kind && map ? [{ w, kind, map }] : []; });
    if (fit.length > 0) out.with_cause++;
    for (const { w, kind, map } of fit) {
      if (options.signal?.aborted) return out;
      const raw = { cause: inLabels(w.cause, map), events: eventsOf(kind, w.for_good, map), why: w.why, question: w.question && inLabels(w.question, map) };
      const cause = judge(raw, pair, out.judged, 1, 'library', { model: w.model, source: (w.precedent && library.precedents[w.precedent]) || null });
      if (typeof cause === 'string') { if (cause !== 'repeated') out.refused++; continue; }
      out.judged.push(cause); options.onCause?.(cause);
      await new Promise((go) => setTimeout(go, 0));                                    // the page can draw, or stop it
    }
  }
  const most = options.most ?? 3; out.causes = best(out.judged.filter(enough), most); out.longer = best(out.judged.filter((c) => !enough(c)), most - out.causes.length); [...out.causes, ...out.longer].forEach(help);
  return out;
}
/** Exactly what the first question carries of the company, for the page to show before anything leaves. */
export const whatCauseSends = (company         , context                , engine            , from          )         => causeMessages({ view: viewOf(company, context, engine.library), pairs: pairsOf(from, company, context), turn: 1 })[1].content;
