// Types shared by the AI library. The Draft is the only thing a model may hand over;
// a Company is always built by code from a checked Draft.

export type Lang = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'hi';
/** What the page writes for the owner. The reader of the owner's words keeps the six of `Lang`. */
export type WriteLang = 'en' | 'es';
export type Period = 'day' | 'week' | 'month' | 'quarter' | 'year';
export type Unit = Period | 'percent' | 'days' | 'months' | 'times' | 'money';

export interface Num { v: number; unit: Unit; quote: string }

export interface DraftCustomer { name: string; amount: Num; pays_in?: Num }
export interface DraftSupplier {
  name: string; what?: string; amount: Num; paid_in?: Num; only_source?: boolean; replace_in?: Num;
}
export interface DraftLoan { name?: string; payment: Num; months_left?: Num; balance?: Num }

export interface Draft {
  sector?: string;
  currency?: string;
  sales?: Num;
  best_months?: number[];
  worst_months?: number[];
  customers: DraftCustomer[];
  small_customers?: { amount?: Num; pays_in?: Num };
  suppliers: DraftSupplier[];
  /** All that is bought, when it is known as one figure: nothing typical is added to it. The reader does not fill it; the short form and the files do. */
  purchases?: Num;
  payroll?: Num;
  rent?: Num;
  other_fixed?: Num;
  owner?: Num;
  loans: DraftLoan[];
  line?: { limit?: Num; drawn?: Num; rate?: Num };
  cash?: Num;
  key_person?: { role: string; share?: Num; replace_in?: Num };
  systems_share?: Num;
  premises_share?: Num;
  channels: { name: string; share: Num }[];
  existing_protections: { id: string; quote: string }[];
}

export function emptyDraft(): Draft {
  return { customers: [], suppliers: [], loans: [], channels: [], existing_protections: [] };
}

// ---- where the words come from ------------------------------------------------------------

export interface Source {
  id: string;                    // 'words' or the name of the file
  kind: 'words' | 'table';
  text: string;                  // the words, or the raw CSV
  rows?: string[][];             // only for tables
}

// ---- what checking a model's output leaves behind -----------------------------------------

export interface Evidence {
  source: string;                // Source.id
  start: number; end: number;    // the number itself, inside the words or inside the cell
  number: string;                // the piece of text that was read as the number
  quote: string;                 // the wider piece shown to the person
  cell?: string;                 // 'B4' for tables
  how: 'digits' | 'words' | 'fraction' | 'product';
  period: 'said' | 'assumed' | 'none';   // was the period of a money figure written near it?
  corrected?: boolean;           // the model wrote another scale; the text won
  currency?: string[];           // put by after-reader.ts: the codes that the sign beside the figure can stand for
  v?: number;                    // only for `people`, which has no place in the Draft
}

export type RefusalReason =
  | 'no-quote' | 'quote-not-found' | 'no-number-in-quote' | 'number-differs' | 'wrong-kind'
  | 'counts-people' | 'already-used' | 'gives-orders' | 'name-not-found' | 'not-in-list' | 'not-said' | 'bad-shape';

export interface Refusal { path: string; reason: RefusalReason; quote?: string; said?: unknown }

/** Two figures for the same thing. `settled` = the one the owner said is right; without it the person has to choose. */
export interface Conflict { field: string; quotes: string[]; values: number[]; settled?: number }

/** Somebody or something the owner names without the figure that would let us use it: worth a question. */
export interface Mention { kind: 'customer' | 'supplier' | 'loan' | 'channel'; name: string; lacks: string }

/** Something the reader found that the step after it does not trust: it is not in the Draft any more, or it stays and has to be confirmed. */
export interface Doubt { path: string; field: string; quote: string; why: 'denied' | 'not-in-force' | 'copies-are-not-a-policy' | 'speaks-of-something-else' | 'negative' | 'not-whole' | 'in-thousands' | 'two-currencies' | 'range' | 'old'; out: boolean; about?: string }

export interface ReadResult {
  draft: Draft;
  evidence: Record<string, Evidence>;     // by path, e.g. 'customers.0.amount'
  refused: Refusal[];
  conflicts: Conflict[];                  // two figures for the same thing: the person decides
  mentioned: Mention[];
  /** How many people work there, when the text says one figure only. Read by code; not a field of the Draft. */
  people?: { v: number; quote: string };
  /** left by after-reader.ts */
  doubts?: Doubt[];
  orders: string[];                       // pieces of the input that try to give orders to the program
  unused: UnusedNumber[];
  calls: number;                          // requests made to the model
  by: string;                             // provider id, or 'none'
}

export interface UnusedNumber { source: string; cell?: string; text: string; context: string }

// ---- the door to a model ------------------------------------------------------------------

/** What a message carries besides our own instructions. Remote doors need consent for each. */
export type Carries = 'typed' | 'file' | 'company';

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
  carries?: Carries[];
}

export interface AskOptions {
  schema?: object; maxTokens?: number; signal?: AbortSignal; temperature?: number;
  /** The same request as a job name and its variables. The hosted door sends this and never the messages (see jobs.ts); without it, it sends nothing. */
  job?: { name: 'adversary' | 'cause'; vars: object };
}

export interface Provider {
  id: string;
  where: 'this-computer' | 'hosted' | 'own-key' | 'none';
  /** one sentence for the screen: what leaves the machine */
  says: string;
  ask(messages: Message[], options?: AskOptions): Promise<string>;
}

// ---- origin of every number of the Company -------------------------------------------------

export type Origin =
  | { from: 'said'; quote: string; note?: string }
  | { from: 'file'; quote: string; file: string; cell: string; note?: string }
  | { from: 'typical'; source: string; url?: string; assumption: boolean; low?: number; high?: number; note?: string }
  | { from: 'edited'; note?: string };

export type Origins = Record<string, Origin>;
