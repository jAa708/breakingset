// The AI library. See AI_SPEC.md: the engine calculates, the AI reads, asks, attacks and explains, and code
// stands between the model and the screen in all four jobs.

export * from './types.ts';
export * from './engine-port.ts';
export { read, readerMessages, ownerInput, parseJson, PROTECTION_IDS, type ReaderOptions } from './reader.ts';
export { prepare, verifyDraft, ordersIn, SECTORS, type Verified } from './verify.ts';
export { tableSource, wordsSource, parseCsv, renderTable, cellName } from './tables.ts';
export { numbersIn, findQuote, detectLang, decimalStyle, periodsIn, monthsIn, clauseAround, fold, type Reading } from './quotes.ts';
export {
  draftToCompany, numberPaths, FIELD_KEYS, type Answer, type BuildOptions, type Built, type Check, type FieldKey, type FieldUnit, type OpenField, type SectorsFile,
} from './draft-to-company.ts';
export { effects, nextField, nextQuestion, readAnswer, withAnswer, goodQuestion, QUESTIONS, MAX_QUESTIONS, MIN_EFFECT, type Effect, type Question, type AskState } from './interviewer.ts';
export { adversary, checkProposal, toBlow, toEvent, rangeOf, judge, weigh, LABEL, type AdversaryResult, type Found, type Proposal } from './adversary.ts';
export { advise, byHand, checkText, FACT_MEANING, LETTER_LANGS, type Advice, type LetterId, type TaskId } from './adviser.ts';
export { numberRule, fill, type Fact, type Filled, type Breach } from './number-rule.ts';
export { browserModel, hosted, ownKey, noAI, chain, ProviderError, type Chain, type PortLike } from './providers.ts';
export { DAYS, MONTH, perDay, inDays } from './units.ts';
