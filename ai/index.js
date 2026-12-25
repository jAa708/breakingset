// The AI library. See AI_SPEC.md: the engine calculates. The AI has two jobs, it reads and it proposes blows, and code
// stands between the model and the screen in both. The questions, the letters and the summary are written by code.
//
//   const provider = chain([browserModel(worker), hosted('/api/ask', { allowed: ['typed'] }), noAI()])     // `allowed` = what the person agreed to send
//   const r = await read([wordsSource(text), tableSource(file.name, csv)], provider)                        // Draft + evidence, conflicts, mentioned, orders
//   const { company, context, origins, checks, open } = buildCompany(r.draft, { sectors, read: r })         // checks with `blocking` go first on the screen
//   const engine = core.portFromCore(company, context, sales, options)
//   const q = await nextQuestion(r.draft, options, engine, { asked, lang })                                 // no model; null = nothing left worth asking
//   const a = readAnswer(typed, q.unit, company.revenue_per_day, lang); if (a.ok) options = withAnswer(options, q.key, a.answer)
//   const found = await adversary(company, context, engine, provider, { onRound, onFound })                  // told as the engine judges; accepted ones: toExtraBlows(p, engine.library)
//   const letters = lettersFor({ ...result, company, context }, plan, { lang, example })                     // whole, no model; print letter.check above each one

export * from './types.js';
export * from './engine-port.js';
export { engineFromCore,                 } from './engine-adapter.js';
export { forbiddenClaims } from './claims.js';
export { read } from './read.js';
export { afterReader } from './after-reader.js';
export { read as readAlone, readerMessages, ownerInput, parseJson, PROTECTION_IDS,                    } from './reader.js';
export { prepare, verifyDraft, ordersIn, SECTORS,               } from './verify.js';
export { tableSource, wordsSource, parseCsv, renderTable, cellName } from './tables.js';
export { numbersIn, findQuote, detectLang, decimalStyle, periodsIn, monthsIn, clauseAround, fold,              } from './quotes.js';
export { numberPaths,                               } from './draft-to-company.js';
/** The whole step from Draft to company, with the inputs of version 2. */
export { buildCompany, buildCompany as draftToCompany, forBuild, ALL_KEYS, NEW_KEYS,                                                                                                  } from './build-company.js';
export { effects, nextField, nextQuestion, readAnswer, withAnswer,                                        QUESTIONS, MAX_QUESTIONS, MIN_EFFECT,                                           } from './interviewer.js';
export { adversary, checkProposal, choose, toExtraBlow, toExtraBlows, toEvents, rangeOf, judge, weigh, LABEL, RANGE_NOTE, SHOWN, whatAdversarySends,                                                                                                  } from './adversary.js';
export { buysOf, lettersFor, NOTE, notWritten, onMonday, summaryFor,                                                                                  } from './letters.js';
export { kindsOf,           } from './cause-kinds.js';
export { atDays, causes, causesFor, causeMessages,                                                      NOT_CHECKED, pairsOf, whatCauseSends,                                                                                            } from './cause.js';
export { numberRule, fill,                                     } from './number-rule.js';
export { ANSWER_TOKENS, messagesOf, SECOND_STEP, secondMessages, secondSize,                        } from './jobs.js';
export { browserModel, hosted, ownKey, noAI, chain, ProviderError,                           } from './providers.js';
export { DAYS, MONTH, perDay, inDays } from './units.js';
export { longerLoans, longerLoanText, rateInside } from './loan.js';
