// The AI library. See AI_SPEC.md: the engine calculates, the AI reads, asks, attacks and explains, and code
// stands between the model and the screen in all four jobs.
//
//   const provider = chain([browserModel(worker), hosted('/api/ask', { allowed: ['typed'] }), noAI()])     // `allowed` = what the person agreed to send
//   const r = await read([wordsSource(text), tableSource(file.name, csv)], provider)                        // Draft + evidence, conflicts, mentioned, orders
//   const { company, context, origins, checks, open } = draftToCompany(r.draft, { sectors, read: r })       // checks with `blocking` go first on the screen
//   const engine = engineFromCore(core, engineModule, company, context, { sales })
//   const q = await nextQuestion(r.draft, options, engine, { asked }, provider, lang)                       // null = nothing left worth asking
//   const a = readAnswer(typed, q.unit, company.revenue_per_day, lang); if (a.ok) options = withAnswer(options, q.key, a.answer)
//   const found = await adversary(company, context, engine, provider, { onRound, onFound })                  // told as the engine judges; accepted ones: toExtraBlow(p, engine.library)
//   const letter = await advise('bank_credit_line', facts(result), provider, lang)                          // letter.parts says which fact is each figure

export * from './types.ts';
export * from './engine-port.ts';
export { engineFrom, engineFromCore, engineContext, libraryFor, type CoreModule, type EngineModule } from './engine-adapter.ts';
export { forbiddenClaims } from './claims.ts';
export { wrongMeaning } from './meaning.ts';
export { read, readerMessages, ownerInput, parseJson, PROTECTION_IDS, type ReaderOptions } from './reader.ts';
export { prepare, verifyDraft, ordersIn, SECTORS, type Verified } from './verify.ts';
export { tableSource, wordsSource, parseCsv, renderTable, cellName } from './tables.ts';
export { numbersIn, findQuote, detectLang, decimalStyle, periodsIn, monthsIn, clauseAround, fold, type Reading } from './quotes.ts';
export {
  draftToCompany, numberPaths, FIELD_KEYS, type Answer, type BuildOptions, type Built, type Check, type FieldKey, type FieldUnit, type OpenField, type SectorsFile,
} from './draft-to-company.ts';
export { effects, nextField, nextQuestion, readAnswer, withAnswer, goodQuestion, QUESTIONS, MAX_QUESTIONS, MIN_EFFECT, type Effect, type Question, type AskState } from './interviewer.ts';
export { adversary, checkProposal, toExtraBlow, toEvent, rangeOf, judge, weigh, LABEL, type AdversaryOptions, type AdversaryResult, type ExtraBlow, type Found, type Proposal } from './adversary.ts';
export { advise, buysOf, byHand, checkText, FACT_MEANING, LETTER_LANGS, type Advice, type LetterId, type TaskId } from './adviser.ts';
export { numberRule, fill, type Fact, type Filled, type Breach } from './number-rule.ts';
export { ANSWER_TOKENS, messagesOf, type Job, type JobName } from './jobs.ts';
export { browserModel, hosted, ownKey, noAI, chain, ProviderError, type Chain, type PortLike } from './providers.ts';
export { DAYS, MONTH, perDay, inDays } from './units.ts';
