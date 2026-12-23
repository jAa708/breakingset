// What the core takes and gives. The page, the worker and the AI side read only this file.
// Money is in the company's own currency. Days are integers, day 0 = the day the simulation starts.
// «Runs out» = cannot pay its bills for ten days in a row (CLAIMS.md). A year either «gets through» or «runs out».
//
// VERSION 2 (23-Dec, after the first three readers). What changed for the page, by its letter in CHANGES_V2.md:
//   A1  Company has the fields of the engine 1.3 (all optional); Context: country, tax_rate, taxes_owed, equipment_year. What nobody said is filled
//       by core and listed in `filled`, each with its source. `average.accounts`: the line to compare with last year's accounts.
//   A2  Options.regain (dial, default nothing).         A3  BreakingSet.hole and .bridge; `money` goes on after the hole.
//   A4  BreakingSet.came and `counts` (new progress message). `per_year` and `once_in` are gone from the sets.
//   A7  Plan.kept_apart (own savings) in the place of sets_apart. The slider goes by `money` = price + what is kept apart in the first year.
//   A8  Plan.back_with_debt. A9 ProtectionInfo.limit.   A10 verdict `beyond-a-year`.   A11 average.repair.   A12 `range` (new progress message),
//       why.behind. A13 settings.crisis_note.           A15 proposals are cut inside core.   Pairs that cannot happen: state `impossible`.
// Added after the blind review (REVIEW.md):
//   Plans.slider: the steps, by position in `plans`; the marks (no_single, no_pair) are apart. BlowsNeeded.pairs_out, Plan.pairs_left and pairs_new: one
//   count of pairs, the cells of the triangle that end without cash. BlowsNeeded.how: what was tried. Plan.credited. Level `estimated`.
//   Progress `remedy` and `first-step`: they come before `plans`. FirstStep.first: 'bridge' or 'plan'. Job `plan-years`. Hole.missing. PlanItem.monday, .talk_to, .limit.
//   average.hole and .bridge: a company that earns money over the year but runs short before its season. first_step can be null; for_main.bridge.
//
// VERSION 3 (23-Dec, after the second blind review, CHANGES_V3.md and REVIEW.md). What changed for the page:
//   KeptApart.month and .months in the place of week and weeks.       ProtectionInfo.verdict: helps, harms, changes-little, changes-nothing; .judged.
//   Hole.times.   BlowAlone.breaks_day.   BlowInfo.per_year_from.     Why.own.   Accounts.cash_days can be null.   Settings.costs_note.
//   AverageYear.hole also with `repair`, and yearly_result always of the last day.   StoryFact.kind `short`.

import type { Company, EventType } from '../../engine/src/types.ts'
export type { Company, EventType }

// ------------------------------------------------------------------------------------------------ input

/** What the blows and the protections need to know and the Company does not hold. Everything is optional. */
export interface Context {
  country?: string            // two letters, «PL». Decides the tax rate and the kind of economy when they are not given
  tax_rate?: number           // tax on profits, 0..1. Missing: the statutory rate of the country (OECD), or the average of the OECD
  taxes_owed?: number         // sales tax and wage tax already collected and still owed today. It is paid on day 20. «If your cash includes tax you still owe, put it here»
  equipment_year?: number     // machines, vehicles and works bought in a normal year. Missing: what the sector wears out in a year, and `filled` says so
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
  /** A second event that always comes with the first, `later` days after it. Both are ONE blow: one draw, one line, one count. Its chance is never over
   *  that of the rarer of the two in the library. oneBlow() makes it from two. */
  also?: { type: EventType; target: string | null; size: { median: number; bad: number; max: number }; duration: { median: number; bad: number }; share?: number; later: number }
}

export type Part = 'average' | 'years' | 'range' | 'blows' | 'plans' | 'why'

export interface Options {
  sales?: SalesLibrary         // from loadSales(). Missing: the simple formula of ENGINE_SPEC section 5, said in `settings.sales_from`
  history?: SalesHistory
  parts?: Part[]               // default: all. While dragging a number: ['average', 'years'] with years: 600
  years?: number               // random years, default 10000
  seed?: number                // default 1
  links?: 'all' | 'measured' | 'none'         // links between blows. default 'all'
  frequency?: 'by-company' | 'low' | 'high'   // which yearly chances. default 'by-company'
  crisis?: { per_year?: number }              // a common crisis like 2020. Missing = off. {} = our yearly chance
  regain?: { part: number; days: number }     // A2. A lost customer is replaced: this part of its sales, after these days. default nothing in twelve months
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
  | { kind: 'start'; settings: Settings; company: Company; context: Context; filled: Filled[]; library: BlowInfo[]; left_out: LeftOut[] }
  | { kind: 'average'; average: AverageYear }                                   // under 300 ms
  | { kind: 'years-chunk'; chunk: YearsChunk }                                   // every 500 years or so
  | { kind: 'years'; years: RandomYears }                                        // of `run`, or of `plan-years`: the same years living with a plan
  | { kind: 'range'; range: Range }                                              // A12: right after the years
  | { kind: 'blows'; blows: BlowsNeeded }
  | { kind: 'counts'; counts: Counts }                                           // A4: after `blows`, in the same worker
  | { kind: 'remedy'; for_main: Plans['for_main'] }                              // plans.for_main, as soon as the search of plans starts
  | { kind: 'plans-working'; done: number; total: number }                      // 0..1 = done / total, only for a bar
  | { kind: 'first-step'; first_step: FirstStep | null; plan: Plan | null }      // plans.first_step and its plan, counted on every year, before the rest of the slider. The same that `plans` brings later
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
  company: Company             // as it was run: with what core filled in
  context: Context
  filled: Filled[]             // A1. Numbers nobody gave: value, source, and whether it is an assumption
  settings: Settings
  library: BlowInfo[]          // every blow this company can suffer. All `blow` numbers below are positions in this list
  left_out: LeftOut[]          // blows and protections that do not apply, each with its reason
  average?: AverageYear        // a part is missing only when it was not asked for
  years?: RandomYears
  range?: Range
  blows?: BlowsNeeded
  counts?: Counts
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
  costs_note: string          // V3 (D1). How wages are cut, in one sentence: it goes with the other assumptions
  crisis_note: string          // A13. «Years like 2020 are not among them.»
  regain: { part: number; days: number }
  sales_from: 'history' | 'sector' | 'formula'
  sales_note: string           // one sentence for the screen: whose stretches these are
  start_date: string           // «1 January», from company.start_day
  size: 'micro' | 'small' | 'medium' | 'large' | 'unknown'
  region: 'advanced' | 'emerging' | 'unknown'
}

/** A number that nobody gave. `field`: path of the company or the context («tax_month», «suppliers.0.stock_days»). */
export interface Filled { field: string; name: string; value: number; unit: 'money a month' | 'money' | 'days' | 'share'; why: string; source: Source | null; assumption: boolean }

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
  per_year_from: 'library' | 'sales' | 'person' | 'ai'   // sales: read off the sales of the company, that already hold the falls. It has no editor
  made_of: { type: EventType; target: string | null; target_name: string | null; bad_case: string; later: number }[] | null   // two events that come together and count as one blow. null: it is one event
  same_measure: string         // A5. Whether its chance and its size measure the same thing
  wait_days: number            // A6. A claim is paid this many days after it arrives
  sources: Source[]
  in_years: boolean            // false: not drawn in the random years, because the real sales paths already hold it
  edited: boolean
  proposed_by_ai: boolean
}
export type SizeUnit = 'days late' | 'share of sales' | 'price rise' | 'cost rise' | 'days of sales' | 'points of interest' | 'days stopped' | 'part of the line' | 'none'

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
  yearly_result: number        // cash on the last day of the year, minus debt drawn, against the start. Of the whole year, also when it runs out before
  accounts: Accounts
  repair: Repair | null        // A11. Only for a company whose normal year does not pay for itself. The gap of the business; what the year does is in `hole`
  hole: Hole | null            // the days without money of the normal year, when there are any, also fewer than ten in a row; with or without `repair`
  bridge: Bridge | null        // what closes it
  text: string                 // «If nothing changes, cash runs out on 14 August.»
}

/** The normal year as an owner would find it in last year's accounts: «this says you earned €61,000: did you?». Money of one year. */
export interface Accounts {
  sales: number; purchases: number; wages: number; other_costs: number      // other_costs: rent, other fixed and other variable costs
  owner: number; interest: number
  profit: number               // before tax and before what the owner takes is left in: sales - all of the above
  tax: number; equipment: number; loan_payments: number                     // what goes out after the profit
  left: number                 // what stays in the company
  bills_day: number            // everything it pays on an average day, suppliers included: the only meaning of «days of bills» in the product
  cash_days: number | null     // today's cash in days of bills. null: it pays no bills, there is nothing to divide by. Say it in words
  text: string                 // «This says that you sell €4,200,000 a year and earn €126,000 before tax. Does it match your accounts?»
}
/** A11. What closes the gap of a company that runs out with no blow. Nothing here is in the library of protections. */
export interface Repair {
  gap_month: number            // money missing every month of a normal year
  text: string                 // «Every month €4,100 more goes out than comes in.»
  remedies: { id: 'longer_loan' | 'owner_money' | 'prices' | 'dearest_cost'; name: string; amount: number; unit: 'money a month' | 'money' | 'percent' | 'months'; text: string; enough: boolean }[]   // enough: the engine checked that with it alone cash does not run out in three years
  urgent: string | null        // «Speak to your accountant this week…»: when cash runs out within twelve months
}

export interface RandomYears {
  n: number
  got_through: number          // how many of n
  of_100: number               // rounded, for the large number
  recovers: Uint8Array         // n. 1 = it ran out and, with no help, had money again before the end of the year and until the end
  passing: number              // how many of those
  money: Float32Array          // n x points. Year y, point i: money[y * points + i], day i * step
  ran_out: Int16Array          // n. Day it ran out, -1 = it got through
  still_going: Float32Array    // 365. Share of years that have not run out by that day
  bands: { days: Int16Array; p5: Float32Array; p25: Float32Array; p50: Float32Array; p75: Float32Array; p95: Float32Array } // of money left
  median_day: number | null    // first day by which half of the years that ran out had done so
  examples: ExampleYear[]      // the first 60 years, in full
  blows_per_year: Float32Array // [k] = share of years with k blows
}
/** A12. The same years with every blow at its low and at its high yearly chance: other kinds of company and other places, all at once. */
export interface Range { low: number; high: number; of_100: [number, number]; n: number; text: string }   // years got through. text: «95, between 88 and 97»

/** A4. How often things came in the random years. Years with a blow of any size, on any day; «sales fall» = a whole year 10% under normal or worse. */
export interface Counts {
  n: number
  came: Int32Array             // per blow of `library`: years in which it came
  ran_out: Int32Array          // of those, years that ran out
  pair_came: Int32Array        // library.length x library.length, symmetric: years in which both came
  pair_ran_out: Int32Array
}

export interface ExampleYear {
  year: number; ran_out: number | null
  events: PlayedBlow[]
  sales: Float32Array          // 12 multipliers of normal sales, a stretch that a real business lived
  money: MoneyLeft             // 365
}
export interface PlayedBlow { blow: number; day: number; date: string; size: number; duration: number; share: number; also?: { type: EventType; target: string | null; day: number; date: string; size: number; duration: number; share: number } }   // also: the second event of a blow made of two

export interface BlowsNeeded {
  needed: 0 | 1 | 2 | 3 | 4    // 4 = more than three: no set of up to three was found
  pairs_out: [number, number][]                       // cells of the triangle that end without cash: the one count of pairs in the product
  how: string                  // what was tried: sizes, days and sets. To print beside the result
  text: string                 // «With normal sales it takes two blows to leave it without cash.»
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
  breaks_day: number           // V3. The start on which that size was looked for: the worst one or, when no size breaks it there, the first one where the largest does
  breaks_at_text: string | null                       // «breaks it from 71 days late», with its start when it is not the one of the picture
  money: MoneyLeft             // that year, 365
}
export interface PairCell { a: number; b: number; state: 'breaks' | 'gets-through' | 'one-is-enough' | 'impossible'; set: number | null; lowest: number | null }

export interface BreakingSet {
  blows: number[]              // in the order in which they fall
  events: PlayedBlow[]
  ran_out: number; ran_out_date: string
  lasts: number                // days from the first blow
  came: number                 // A4. Of `came_of` random years, in how many all of them came, of any size. The page adds how many ran out from `counts`
  came_of: number
  hole: Hole
  bridge: Bridge | null        // A3. The first remedy of a hole that passes. null when it does not recover
  proposed_by_ai: boolean
  story: StoryFact[]
  money: MoneyLeft             // 365, with all the blows. It goes on after the hole: 0 while cash and credit are gone
  only: { blow: number; money: MoneyLeft; lowest: number; lowest_day: number; text: string }[]   // the same days with only that blow: it gets through. text says when costs were cut to do it
  text: string                 // «The hotel pays late and, 30 days later, the oven stops: cash runs out on day 118.»
}
/** A3. How deep, how long, and whether it ends. */
export interface Hole {
  from: number; from_date: string      // first day without money: ran_out, or before it when a few days were already short
  days: number                 // days without money in the year, not always in a row
  times: number                // V3. How many stretches they make. With more than one, `recovers` is the end of the last
  deepest: number; deepest_day: number // what is missing on the worst day, a positive number
  recovers: number | null      // first day from which it has money until the end of the year; null: it does not recover
  recovers_date: string | null
  ends_with: number            // cash minus debt on the last day of the year
  missing: Float32Array        // 365. What is missing each day, a positive number; 0 when there is money
  text: string                 // «Short of €25,000 for 22 days, then it recovers.» or «It does not recover within the year: up to €210,000 is missing.»
}
export interface Bridge { amount: number; days: number; from_date: string; to_date: string; text: string }   // «A bridge of €26,000 from 31 March to 25 April…»
export type StoryKind = 'start' | 'blow' | 'unpaid' | 'invoices-late' | 'sales' | 'credit-used' | 'credit-full' | 'credit-due' | 'cuts' | 'wages-stop' | 'insurance' | 'payday' | 'lowest' | 'short' | 'ran-out' | 'deepest' | 'recovers' | 'normal'
export interface StoryFact { day: number; date: string; kind: StoryKind; text: string; cash: number; money: number; amount: number | null; blow: number | null }

export interface Plans {
  plans: Plan[]                // by `money`. plans[0] costs nothing: the company as it is. The slider shows the last one within the budget
  slider: number[]             // positions in `plans` of the steps of the slider: more money, more years, always. The step for a budget is the last one it reaches
  no_single: number | null     // position of the cheapest plan found with which no blow is enough on its own. 0 when it already holds. null: not found
  no_pair: number | null       // position of the cheapest plan found with which no two blows are enough. Marks, not steps: they may give fewer years than the
                               // slider for the same money, because neither counts on a new credit line. Searched like the triangle: same sizes, same days
  first_step: FirstStep | null // where to start: closes many pairs for little money. null when no pair, or not even one blow, is needed
  for_main: { items: PlanItem[]; price: number; price_next: number; kept_apart: KeptApart | null; money: number; lowest: number; bridge: Bridge | null; text: string } | null   // bridge: what is still missing when nothing closes the hole; null = never a day without money   // cheapest plan that gets through the year of blows.main
  back_at: Int8Array           // n. First step of the slider (position in `plans`) with which that year gets through; 0 = it already did; -1 = none
  protections: ProtectionInfo[]
  text: string
}
/** The last plan of the slider whose every step closes pairs for less than the «no two blows» plan pays for each one. */
/** Where to start. `first`: what goes first. A yearly plan that takes more than a tenth of the profit goes second when the story recovers by itself: then
 *  `bridge` is the place to start, with `bridge_text`, and the plan comes after, with `plan_text`. `text` = both, in order.
 *  `plan`: its position in plans.plans; -1 in the message `first-step`, that brings the plan itself. */
export interface FirstStep { first: 'bridge' | 'plan'; bridge: Bridge | null; bridge_text: string | null; plan_text: string;
  plan: number; pairs_before: number; pairs_after: number;     // cells of the triangle that end without cash
  singles_before: number; singles_after: number; text: string }
export interface Plan {
  items: PlanItem[]
  money: number                // the slider: price + what is kept apart in the first year. Money that cannot be used for anything else that year
  price: number                // first year: one-off + yearly. What is gone
  price_next: number           // each following year
  on_frontier: boolean         // no cheaper plan gets more years through
  got_through: number; of_100: number                 // what the simulation gives with the whole plan
  credited: number             // the same count, without the years saved by a protection that has nothing to do with them (paying makes an owner react sooner). The search uses this one
  back: number; lost: number   // years that now get through; years that only now run out, because the plan has a price
  kept_apart: KeptApart | null // A7. Own savings. Never borrowed. Say it apart from the price
  back_with_debt: number       // A8. Of the years it brings back, how many end owing money on the new credit line
  owes_after: number           // what those owe at the end, on average
  through: Uint8Array          // n. 1 = that year gets through
  changed: Int32Array          // years that end otherwise than in plans[0]: they get through now, or not any more, or cash runs out on another day
  changed_money: Float32Array  // changed.length x points, same layout as RandomYears.money
  changed_ran_out: Int16Array  // -1 = it gets through now
  needed: 0 | 1 | 2 | 3 | 4    // blows it takes with this plan (4 = more than three), as in BlowsNeeded
  singles_left: number[]       // blows that still break it alone
  pairs_left: [number, number][]                      // cells of the triangle that end without cash with this plan: the two together, whether or not one is enough
  pairs_new: [number, number][]                       // of those, the ones that got through without the plan
  ready_in: number             // days until everything is in place. The years are simulated with the plan already in place
}
/** A7. «€2,600 a month that the owners do not take, until there are €66,000, 10 days of bills: full in 26 months.» Payday by payday, and only while the owners are paid. */
export interface KeptApart { month: number; target: number; days_of_bills: number; months: number; first_year: number; text: string }
export interface PlanItem { protection: string; level: number; name: string; price: number; price_next: number; what: string; monday: string; talk_to: string; limit: string; amount: number | null }   // monday, talk_to and limit are those of this level: use them and not the ones of the protection
                                 // amount: money it puts within reach (reserve, credit line)

export interface ProtectionInfo {
  id: string; name: string; plain: string
  levels: { name: string; what: string; price: number; price_next: number; ready_in: number; got_through_alone: number; estimated: boolean }[]  // years of n with only this
  verdict: 'in-a-plan' | 'helps' | 'harms' | 'changes-little' | 'changes-nothing' | 'beyond-a-year' | 'cannot-be-used'
                               // on its own, with its price, on every year. helps / harms: |saved - sunk| over 2 x sqrt(saved + sunk); under it, changes-little; changes-nothing: both are 0
  judged: { level: number; saved: number; sunk: number; got_through: number } | null     // the level that was tried alone: years it saves, years it sinks. null: it is in a plan, or cannot be used
                               // beyond-a-year: does not show in twelve months; still sound for other reasons, and `reason` says which
  reason: string               // why, in one sentence
  monday: string; talk_to: string
  limit: string                // A9. The first warning of the list, to print under «On Monday»
  limits: string[]             // all of them
  waits: string | null         // «The money arrives about 150 days after the invoice was due.»
  confidence: 'high' | 'medium' | 'low'
  proxy: string | null         // the price was measured on something else: say this when it is in the plan
  assumptions: string[]
  sources: Source[]
}

export interface Why {
  examined: number; ran_out: number
  own: boolean                 // the company runs short in a normal year, with normal sales and no blow: then nothing is said of weak sales
  need: [number, number, number, number]              // of the years that ran out: share that needed 0 (sales alone, or the company itself: `own`), 1, 2, 3 or more blows
  causes: { blows: number[]; count: number; share: number; text: string }[]           // smallest causes, most frequent first
  behind: { blow: number | null; name: string; share: number }[]       // A12. The list to print: «Weak sales, no blow» first (blow null; «Short in a normal year, no blow» when `own`), then each blow. They add up to more than 100%: a year can hold two
  by_blow: { blow: number; share: number }[]          // the same without the first line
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
  | { id: number; op: 'plan-years'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'>; plan: { protection: string; level: number }[] }   // progress `years-chunk` and `years`, as in `run`, with the plan in place: same seed, same layout. The result is only how many get through
  | { id: number; op: 'sensitivity'; company: Company; context: Context; options: Omit<Options, 'sales' | 'cancelled'>; field: string; values: number[] }
  | { id: number; op: 'cancel' }
export type Reply =
  | { id: number; type: 'loaded' }
  | { id: number; type: 'progress'; progress: Progress }
  | { id: number; type: 'result'; result: StressResult | BreakingSet | ExampleYear | Sensitivity | { got_through: number; of_100: number; n: number } }   // for `run`: the parts already sent are not repeated
  | { id: number; type: 'cancelled' }
  | { id: number; type: 'error'; message: string }
