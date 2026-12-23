// The AI library. See AI_SPEC.md: the engine calculates, the AI reads, asks, attacks and explains, and code
// stands between the model and the screen in all four jobs.
//
//   const provider = chain([browserModel(worker), hosted('/api/ask', { allowed: ['typed'] }), noAI()])     // `allowed` = what the person agreed to send
//   const r = await read([wordsSource(text), tableSource(file.name, csv)], provider)                        // Draft + evidence, conflicts, mentioned, orders
//   const { company, context, origins, checks, open } = buildCompany(r.draft, { sectors, read: r })         // checks with `blocking` go first on the screen
//   const engine = core.portFromCore(company, context, sales, options)
//   const q = await nextQuestion(r.draft, options, engine, { asked }, provider, lang)                       // null = nothing left worth asking
//   const a = readAnswer(typed, q.unit, company.revenue_per_day, lang); if (a.ok) options = withAnswer(options, q.key, a.answer)
//   const found = await adversary(company, context, engine, provider, { onRound, onFound })                  // told as the engine judges; accepted ones: toExtraBlows(p, engine.library)
//   const letter = await advise('bank_credit_line', facts(result), provider, lang)                          // letter.parts says which fact is each figure

export * from './types.ts';
export * from './engine-port.ts';
export { engineFromCore, type CoreModule } from './engine-adapter.ts';
export { forbiddenClaims } from './claims.ts';
export { wrongMeaning } from './meaning.ts';
export { read } from './read.ts';
export { afterReader } from './after-reader.ts';
export { read as readAlone, readerMessages, ownerInput, parseJson, PROTECTION_IDS, type ReaderOptions } from './reader.ts';
export { prepare, verifyDraft, ordersIn, SECTORS, type Verified } from './verify.ts';
export { tableSource, wordsSource, parseCsv, renderTable, cellName } from './tables.ts';
export { numbersIn, findQuote, detectLang, decimalStyle, periodsIn, monthsIn, clauseAround, fold, type Reading } from './quotes.ts';
export { numberPaths, type Answer, type SectorsFile } from './draft-to-company.ts';
/** The whole step from Draft to company, with the inputs of version 2. */
export { buildCompany, buildCompany as draftToCompany, forBuild, ALL_KEYS, NEW_KEYS, type AnyField, type AnyKey, type AnyUnit, type BuildOptions, type Built, type Check, type NewKey } from './build-company.ts';
export { effects, nextField, nextQuestion, readAnswer, withAnswer, goodQuestion, type AnswerProblem, type AnswerResult, QUESTIONS, MAX_QUESTIONS, MIN_EFFECT, type Effect, type Question, type AskState } from './interviewer.ts';
export { adversary, checkProposal, choose, toExtraBlow, toExtraBlows, toEvents, rangeOf, judge, weigh, LABEL, RANGE_NOTE, SHOWN, whatAdversarySends, type AdversaryOptions, type AdversaryResult, type ExtraBlow, type Found, type Proposal, type Run } from './adversary.ts';
export { advise, buysOf, byHand, checkText, FACT_MEANING, LETTER_LANGS, NEVER_SENT, whatIsSent, type Advice, type LetterId, type TaskId } from './adviser.ts';
export { bridgeLetters, type BridgeCase, type BridgeId, type BridgeLetter } from './bridge.ts';
export { numberRule, fill, sameFigures, type Fact, type Filled, type Breach } from './number-rule.ts';
export { readAgain, writeAgain, type Again } from './again.ts';
export { ANSWER_TOKENS, messagesOf, SECOND_STEP, secondMessages, secondSize, type Job, type JobName } from './jobs.ts';
export { browserModel, hosted, ownKey, noAI, chain, ProviderError, type Chain, type PortLike } from './providers.ts';
export { DAYS, MONTH, perDay, inDays } from './units.ts';
