// What the core takes and gives. The page, the worker and the AI side read only this file.
// Money is in the company's own currency. Days are integers, day 0 = the day the simulation starts.
// «Runs out» = cannot pay its bills for ten days in a row (CLAIMS.md). A year either «gets through» or «runs out».

import type { Company, EventType } from '../../engine/src/types.ts'
export type { Company, EventType }

// ------------------------------------------------------------------------------------------------ input

/** What the blows and the protections need to know and the Company does not hold. Everything is optional. */
export interface Context {
  channels?: { id: string; name: string; share: number; paid_by?: string }[] // platforms it sells through, share of sales 0..1; paid_by = id of the customer that stands for its payments
  systems_share?: number      // share of sales that stops without computers
  key_person_share?: number   // share of sales that depends on one person
  key_person_days?: number    // days to replace that person
  premises_share?: number     // share of sales that needs the premises
  buys?: Record<string, string> // what each supplier sells, in a few words, by its id: { fuel: 'diesel' }. Only for the letters
  imports_share?: number      // share of purchases paid in, or priced in, another currency. Missing = that blow is left out
  people?: number             // people working in it, the owner included
  region?: 'advanced' | 'emerging' // kind of economy; when missing it is read from the currency
  equipment_price?: number    // price of the one machine that would stop it. Missing = that protection is left out
  in_place?: string[]         // ids of data/protections.json that it already has: they are not offered again
}

/** Last 12 to 36 months of sales, oldest first. null = unknown, 0 = no sales. `month` = calendar month (1..12) of the last one. */
export interface SalesHistory { month: number; values: (number | null)[] }

/** What the person changed by hand in a blow. Keys of `Options.edits`: the `key` of BlowInfo («customer_loss:hotel») or its `id`. */
export interface BlowEdit { per_year?: number; size_median?: number; size_bad?: number; days_median?: number; days_bad?: number; off?: boolean }

/** A blow proposed by the AI and accepted by the person. Same units as the engine (ENGINE_SPEC section 2). */
export interface ExtraBlow {
  id: string; name: string; sentence: string; type: EventType; target: string | null
  per_year: number; size: { median: number; bad: number; max: number }; duration: { median: number; bad: number }; share?: number
}

export type Part = 'average' | 'years' | 'blows' | 'plans' | 'why'

export interface Options {
  sales?: SalesLibrary         // from loadSales(). Missing: the simple formula of ENGINE_SPEC section 5, said in `settings.sales_from`
  history?: SalesHistory
  parts?: Part[]               // default: all. While dragging a number: ['average', 'years'] with years: 600
  years?: number               // random years, default 10000
  seed?: number                // default 1
  links?: 'all' | 'measured' | 'none'         // links between blows. default 'all'
  frequency?: 'by-company' | 'low' | 'high'   // which yearly chances. default 'by-company'
  crisis?: { per_year?: number }              // a common crisis like 2020. Missing = off. {} = our yearly chance
  trend?: number               // sales of the whole sector move this much in the year, -0.05 = five percent less. default 0
  edits?: Record<string, BlowEdit>
  extra_blows?: ExtraBlow[]
  focus?: string[]             // keys of the blows of the set to open first (about.focus of an example). Default: the likeliest of the smallest
  ready_within?: number        // offer only protections that can be in place within these days
  cancelled?: () => boolean    // looked at every few milliseconds; the run stops with a CancelledError
}

/** Opaque: made by loadSales(json) or loadSales(text) from data/sales/library.json. */
export interface SalesLibrary { readonly kind: 'paths'; readonly n: number; readonly n_crisis: number }

// --------------------------------------------------------------------------------------- progress messages
// runStressTest(company, context, options, onProgress) calls onProgress in this order. Each message carries a finished part of the
// result (the same object that comes back at the end), except `years-chunk`, which repeats a slice so that the drawing can start.

export type Progress =
  | { kind: 'start'; settings: Settings; library: BlowInfo[]; left_out: LeftOut[] }
  | { kind: 'average'; average: AverageYear }                                   // under 300 ms
  | { kind: 'years-chunk'; chunk: YearsChunk }                                   // every 500 years or so
  | { kind: 'years'; years: RandomYears }
  | { kind: 'blows'; blows: BlowsNeeded }
  | { kind: 'plans-working'; done: number; total: number }                      // 0..1 = done / total, only for a bar
  | { kind: 'plans'; plans: Plans }
  | { kind: 'why'; why: Why }

export interface YearsChunk {
  from: number                 // first year of this slice
  count: number
  money: Float32Array          // count x points, same layout as RandomYears.money
  ran_out: Int16Array          // count
  done: number; total: number  // years simulated so far, years asked for
  got_through: number          // so far
}

// ----------------------------------------------------------------------------------------------- result

export interface StressResult {
  company: Company
  context: Context
  settings: Settings
  library: BlowInfo[]          // every blow this company can suffer. All `blow` numbers below are positions in this list
  left_out: LeftOut[]          // blows and protections that do not apply, each with its reason
  average?: AverageYear        // a part is missing only when it was not asked for
  years?: RandomYears
  blows?: BlowsNeeded
  plans?: Plans
  why?: Why
  ms: Partial<Record<Part | 'total', number>>
}

export interface Settings {
  days: 365
  step: number                 // days between two points of the arrays of the random years (4)
  points: number               // points per year in those arrays (92): point i is day i * step
  years: number; seed: number; grace_days: number
  links: 'all' | 'measured' | 'none'; frequency: 'by-company' | 'low' | 'high'
  crisis_per_year: number      // 0 = off
  sales_from: 'history' | 'sector' | 'formula'
  sales_note: string           // one sentence for the screen: whose stretches these are
  start_date: string           // «1 January», from company.start_day
  size: 'micro' | 'small' | 'medium' | 'large' | 'unknown'
  region: 'advanced' | 'emerging' | 'unknown'
}

export interface LeftOut { what: 'blow' | 'protection'; id: string; name: string; reason: string }

export type Confidence = 'measured' | 'survey' | 'assumption'
export interface Source { publisher: string; url: string; year: number | string; geography: string; says: string }

/** One blow aimed at this company. */
export interface BlowInfo {
  key: string                  // «customer_loss:hotel», «lawsuit»
  id: string                   // entry of data/blows.json, or the id of an extra blow
  type: EventType; target: string | null; target_name: string | null
  name: string                 // «Hotel leaves»: at most four words, for the triangle
  sentence: string             // «The hotel stops buying from you.»
  per_year: number             // yearly rate used in the random years
  once_in: string              // «about once in 10 years»
  size: { median: number; bad: number; max: number }  // engine units
  days: { median: number; bad: number }
  share: { typical: number; bad: number } | null     // share of sales that stops, for the blows that stop sales
  bad_case: string             // «45 days late for 365 days»: the case one in ten, the one used to look for what breaks it
  bad_value: number; bad_unit: SizeUnit
  confidence: { per_year: Confidence; size: Confidence; duration: Confidence }
  assumptions: string[]        // plain sentences; show them next to the sources
  sources: Source[]
  in_years: boolean            // false: not drawn in the random years, because the real sales paths already hold it
  edited: boolean
  proposed_by_ai: boolean
}
export type SizeUnit = 'days late' | 'share of sales' | 'price rise' | 'cost rise' | 'days of sales' | 'points of interest' | 'days stopped' | 'none'

/** Money left = cash + unused credit - the part of this month's fixed payments and loan payments already built up since the last
 *  payday. Paydays are every 30 days; on them it equals cash + unused credit. Never under 0. After running out it stays at 0.
 *  Two rules keep the line honest between paydays: it is never under the straight line from what was left on one payday to what is left on the next, and it shows 0 only on days
 *  when cash and credit are really gone (while it still pays, never under 1% of the opening money). So it reaches 0 on the day cash runs out. */
export type MoneyLeft = Float32Array

export interface AverageYear {
  ran_out: number | null       // day of the first year on which cash runs out if nothing changes
  ran_out_date: string | null  // «14 August»
  later: number | null         // if it gets through the year: day (up to 1095) on which it would run out going on like this
  money: MoneyLeft             // 365 values, one per day
  cash: Float32Array; drawn: Float32Array             // 365, straight from the engine
  lowest: number; lowest_day: number                  // of money left
  yearly_result: number        // cash at the end of the year, minus debt drawn, against the start
  text: string                 // «If nothing changes, cash runs out on 14 August.»
}

export interface RandomYears {
  n: number
  got_through: number          // how many of n
  of_100: number               // rounded, for the large number
  money: Float32Array          // n x points. Year y, point i: money[y * points + i], day i * step
  ran_out: Int16Array          // n. Day it ran out, -1 = it got through
  still_going: Float32Array    // 365. Share of years that have not run out by that day
  bands: { days: Int16Array; p5: Float32Array; p25: Float32Array; p50: Float32Array; p75: Float32Array; p95: Float32Array } // of money left
  median_day: number | null    // half of the years that ran out had done so by this day
  examples: ExampleYear[]      // the first 60 years, in full
  blows_per_year: Float32Array // [k] = share of years with k blows
}
export interface ExampleYear {
  year: number; ran_out: number | null
  events: PlayedBlow[]
  sales: Float32Array          // 12 multipliers of normal sales, a stretch that a real business lived
  money: MoneyLeft             // 365
}
export interface PlayedBlow { blow: number; day: number; date: string; size: number; duration: number; share: number }

export interface BlowsNeeded {
  needed: 0 | 1 | 2 | 3 | 4    // 4 = more than three: no set of up to three was found
  text: string                 // «It takes two blows to bring it down.»
  alone: BlowAlone[]           // one per entry of `library`, same order
  pairs: PairCell[]            // the triangle: every a < b, in order (0,1) (0,2) (1,2) (0,3) ...
  sets: BreakingSet[]          // smallest first, then the likeliest. Every subset of a set gets through. Empty when needed is 0 or 4
  main: number | null          // position in `sets` of the one to open first: the one of `Options.focus`, else the first
  tested: { single: number; pairs: number; triples: number }  // schedules simulated
}
export interface BlowAlone {
  blow: number
  breaks: boolean              // on its own, at its bad case, on its worst day
  start: number                // that worst day
  ran_out: number | null; lasts: number | null        // day, and days counted from the blow
  lowest: number; lowest_day: number                  // money left, when it gets through
  breaks_at: number | null     // smallest size that breaks it (engine unit). null: no size does, or size does not apply
  breaks_at_text: string | null                       // «breaks it from 71 days late»
  money: MoneyLeft             // that year, 365
}
export interface PairCell { a: number; b: number; state: 'breaks' | 'gets-through' | 'one-is-enough'; set: number | null; lowest: number | null }

export interface BreakingSet {
  blows: number[]              // in the order in which they fall
  events: PlayedBlow[]
  ran_out: number; ran_out_date: string
  lasts: number                // days from the first blow
  per_year: number             // rough yearly chance of all of them in one year, from the same sources
  once_in: string
  proposed_by_ai: boolean
  story: StoryFact[]
  money: MoneyLeft             // 365, with all the blows
  only: { blow: number; money: MoneyLeft; lowest: number; lowest_day: number }[]   // the same days with only that blow: it gets through
  text: string                 // «The hotel pays late and, 30 days later, the oven stops: cash runs out on day 118.»
}
export type StoryKind = 'start' | 'blow' | 'unpaid' | 'invoices-late' | 'sales' | 'credit-used' | 'credit-full' | 'credit-due' | 'cuts' | 'insurance' | 'payday' | 'lowest' | 'short' | 'ran-out'
export interface StoryFact { day: number; date: string; kind: StoryKind; text: string; cash: number; money: number; amount: number | null; blow: number | null }

export interface Plans {
  plans: Plan[]                // by price. plans[0] costs nothing: the company as it is. The slider shows the last one within the budget
  no_single: number | null     // position of the cheapest plan with which no blow breaks it alone. 0 when it already holds. null: not found
  no_pair: number | null       // position of the cheapest plan with which no two blows break it: the mark on the slider. Neither mark counts on a new credit line
  first_step: FirstStep | null // where to start: closes many pairs for little money. null when no pair, or not even one blow, is needed
  for_main: { items: PlanItem[]; price: number; price_next: number; sets_apart: number; lowest: number; text: string } | null   // cheapest plan that gets through the year of blows.main
  back_at: Int8Array           // n. First plan with which that year gets through; 0 = it already did; -1 = none
  protections: ProtectionInfo[]
  text: string
}
/** The last plan of the slider whose every step closes pairs for less than the «no two blows» plan pays for each one. */
export interface FirstStep { plan: number; pairs_before: number; pairs_after: number; singles_before: number; singles_after: number; text: string }
export interface Plan {
  items: PlanItem[]
  price: number                // first year: one-off + yearly, interest included, money borrowed or set aside not included
  price_next: number           // each following year
  on_frontier: boolean         // no cheaper plan gets more years through
  got_through: number; of_100: number
  back: number; lost: number   // years that now get through; years that only now run out, because the plan has a price
  sets_apart: number           // money borrowed and kept apart as a reserve. It is not in the price: say both («€24,000, and €130,000 borrowed and kept apart»)
  owes_after: number           // borrowed money still owed at the end, on average, in the years it brings back (credit line and borrowed reserve)
  through: Uint8Array          // n. 1 = that year gets through
  changed: Int32Array          // years whose outcome changes against plans[0]
  changed_money: Float32Array  // changed.length x points, same layout as RandomYears.money
  changed_ran_out: Int16Array  // -1 = it gets through now
  needed: 0 | 1 | 2 | 3 | 4    // blows it takes with this plan (4 = more than three), as in BlowsNeeded
  singles_left: number[]       // blows that still break it alone
  pairs_left: [number, number][]                      // pairs that still break it
  ready_in: number             // days until everything is in place. The years are simulated with the plan already in place
}
export interface PlanItem { protection: string; level: number; name: string; price: number; price_next: number; what: string; amount: number | null }   // amount: money it puts within reach (reserve, credit line)

export interface ProtectionInfo {
  id: string; name: string; plain: string
  levels: { name: string; what: string; price: number; price_next: number; ready_in: number; got_through_alone: number }[]  // years of n with only this
  verdict: 'in-a-plan' | 'not-worth-it-here' | 'does-not-help' | 'cannot-be-used'
  reason: string               // why, in one sentence
  monday: string; talk_to: string
  waits: string | null         // «The money arrives about 150 days after the invoice was due.»
  confidence: 'high' | 'medium' | 'low'
  proxy: string | null         // the price was measured on something else: say this when it is in the plan
  assumptions: string[]
  sources: Source[]
}

export interface Why {
  examined: number; ran_out: number
  need: [number, number, number, number]              // of the years that ran out: share that needed 0 (sales alone), 1, 2, 3 or more blows
  causes: { blows: number[]; count: number; share: number; text: string }[]           // smallest causes, most frequent first
  by_blow: { blow: number; share: number }[]          // share of those years whose smallest cause holds this blow
  text: string
}

/** One fact for the adviser (AI_SPEC section 4). Ids S1..S6, COMPANY, CUSTOMER... are those of ai/src/adviser.ts. */
export interface Fact { id: string; text: string; value: string }

/** sensitivity(): how far one number of the company can move the result. */
export interface Sensitivity { field: string; points: number; at: { value: number; got_through: number; of_100: number }[] }

export class CancelledError extends Error { constructor() { super('cancelled'); this.name = 'CancelledError' } }

// ----------------------------------------------------------------------------------------------- worker
// new Worker('core/worker.js', { type: 'module' }). One job at a time; a new one cancels the one before.

export type Job =
  | { id: number; op: 'load'; sales: string | object }                                           // once; answers `loaded`
  | { id: number; op: 'run'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'> }
  | { id: number; op: 'set'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'>; events: { blow: number; day: number }[]; plan?: { protection: string; level: number }[] }
  | { id: number; op: 'year'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'>; year: number; plan?: { protection: string; level: number }[] }
  | { id: number; op: 'sensitivity'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'>; field: string; values: number[] }
  | { id: number; op: 'cancel' }
export type Reply =
  | { id: number; type: 'loaded' }
  | { id: number; type: 'progress'; progress: Progress }
  | { id: number; type: 'result'; result: StressResult | BreakingSet | ExampleYear | Sensitivity }   // for `run`: the parts already sent are not repeated
  | { id: number; type: 'cancelled' }
  | { id: number; type: 'error'; message: string }
