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
//
// VERSION 4 (23-Dec, after two judges and three visitors, CHANGES_V4.md). What is new for the page:
//   Two rounds: `blows` and `plans` come twice. The first time with final: false, as fast as before: their stories, prices and years are good, their counts of
//   pairs are not (pairs_out, count, pairs_*, needed, singles_left, marks, first_step) and must not be shown. The second time, final: true, after every pair was tried on
//   37 x 37 dates. In between, `looking`. `first-step` comes once, final.
//   Context.owner_needs. Options.sales_cap. Settings.sales_cap, .sales_cap_note, .dates_note.
//   Hole.dates and .waits (E1, E8), also for the normal year (AverageYear.hole, or .waits when costs were cut and it was never short). AverageYear.bank. Accounts.lines (E12).
//   BlowInfo.often (E7).   BlowsNeeded.count, .enough_text, .fall_note (E2, E4).   ExampleYear.sales_change, .sales_text (E6).
//   Plan.net, .pairs_kept, .pairs_gone, .years_text, .pairs_text, .when_text, .credit, .price_text (E3, E4, E5).   PlanItem.ready_in, .price_from.
//   Plans.repair, .fears, .titles, .keep_cover (E9).   Bridge.missing, .ask.   Why.first_cause, .headline (A7, E2).
//   Job `plan`: any plan, also one that the person ticks, whole.
// VERSION 4.1 (the same day, second technical judge). Two counts, always together: `got_through` (never ten days in a row without money) and `all_paid` (not one payment missed).
//   RandomYears.all_paid, .paid, .paid_text.   Plan.all_paid, .saved_short, .paid_text; .late, .late_text; .pairs_known.   Plan.credit.usually.   ProtectionInfo.judged.late.
//   BreakingSet.still_short, .came_text.   Hole.last_day.   `owner_needs` also limits the reserve that the owners keep apart.
// VERSION 5 (the same day, CHANGES_V5.md; the letter and number is the decision).
//   F4 BreakingSet.outcome, .ends.   F7 .behind, .behind_text, .guess; Options.guessed; `sets.main` is the set behind most of the years that ran out.   F8 .came_ran_out, .came_as_hard, .came_text; .lasts_text.
//   F9 AverageYear.to_bank, .line_text.   F11 Options.growing, growthOf().   F12 Context.extra_pay, guessesOf() (op `guesses`), whatChanged().
//   F13 Plans.with_bridge; Waits.tax_covered, .tax_first (F20); Repair.best_month, .worst_month; Plan.price_countries; one price for each thing; no measure that costs as much as the money it frees.   F14 Plan.closes, .closes_why.

// ------------------------------------------------------------------------------------------------ input

/** What the blows and the protections need to know and the Company does not hold. Everything is optional. */

/** Last 12 to 36 months of sales, oldest first. null = unknown, 0 = no sales. `month` = calendar month (1..12) of the last one. */

/** What the person changed by hand in a blow. Keys of `Options.edits`: the `key` of BlowInfo («customer_loss:hotel») or its `id`. */

/** A blow proposed by the AI and accepted by the person. Same units as the engine (ENGINE_SPEC section 2). */

/** V4. Pieces of the grid of dates, done by other threads, in the order in which they were given. */

/** Opaque: made by loadSales(json) or loadSales(text) from data/sales/library.json. */

// --------------------------------------------------------------------------------------- progress messages
// runStressTest(company, context, options, onProgress) calls onProgress in this order. Each message carries a finished part of the
// result (the same object that comes back at the end), except `years-chunk`, which repeats a slice so that the drawing can start.

// ----------------------------------------------------------------------------------------------- result

/** A number that nobody gave. `field`: path of the company or the context («tax_month», «suppliers.0.stock_days»). */

                                                                            // chosen (V4, E7): one of the measured figures of its sources, picked for this kind of company: not to be called measured. Only for per_year: `often.changed` says which

/** One blow aimed at this company. */

/** V4 (E7). `strong`: chance in a year of one at least as strong as the case that is played. `text`: «A fall of 10% or more: about once in 4 years. One this strong: about once in 40.»
 *  `changed`: when the chance was chosen for this company among those of its sources, which one and why; then it is not called measured. */

/** Money left = cash + unused credit - the part of this month's fixed payments and loan payments already built up since the last
 *  payday. Paydays are every 30 days; on them it equals cash + unused credit. Never under 0. After running out it stays at 0.
 *  Two rules keep the line honest between paydays: it is never under the straight line from what was left on one payday to what is left on the next, and it shows 0 only on days
 *  when cash and credit are really gone (while it still pays, never under 1% of the opening money). So it reaches 0 on the day cash runs out. */

/** V5 (F9). `lines` add up to `change` = end - start, to the unit. The first is «What is left» of accounts.lines. `cuts`: costs were cut in this normal year, and `text` says it first. */

/** V5 (F12). A figure that nobody gave, and what it moves. `points`: years of every 100 between its low and its high value; `money`: the same, of what a normal year leaves. The list goes from the one that moves most. */

/** V5 (F11). Twelve months that rise. `rises`: ask «Are you growing, or is this your season?» (`question`). `per_year`: growth of a year at that pace. `total` against `normal`: what the months add up to, and the normal day times 365. */

/** The normal year as an owner would find it in last year's accounts: «this says you earned €61,000: did you?». Money of one year. */

/** A11. What closes the gap of a company that runs out with no blow. Nothing here is in the library of protections. */

/** A12. The same years with every blow at its low and at its high yearly chance: other kinds of company and other places, all at once. */
                                                                                                          // years got through. text: «95, between 88 and 97»

/** A4. How often things came in the random years. Years with a blow of any size, on any day; «sales fall» = a whole year 10% under normal or worse. */

                                                                                                                                                                                                                                                      // also: the second event of a blow made of two

/** A3. How deep, how long, and whether it ends. */

/** V4 (E1). `first_short`: the first day that cannot be paid in full, with what is missing that day; `payday`: whether wages, rent and loans fall on it.
 *  `ten_days`: the first of ten days in a row without money, what this product calls running out of cash; null when it never happens. */

/** V4 (E8). At what price the year goes on. `still`: the cuts are in force on the last day. Money of the whole year: `owner` not paid, `machines` not bought, `tax_owed` not paid and still
 *  owed, `dismissals` what letting people go cost. `tax_note`, `dismissals_note`: sentences to print with it. */

/** V4: an estimate of the money and the days. `missing`: what is short on the worst day; `amount` is a tenth more. `ask`: whom to ask; no bank that cut the line in this very story. */
                                                                                                                                                                                          // «A bridge of €26,000 from 31 March to 25 April…»

/** V4 (E9). `answers`: protections that this company can use against that blow. `in_plan`: some of them is in the first step (or, without one, in the last step of the slider). */
/** V5 (F14). A set of `blows.sets` that leaves the company without cash today and that the plan closes with every payment covered. The one that needs most of what is asked for: the largest amount missing today; among
 *  the ones within 5% of it, the one that came in most years. `main`: it is the one on the screen (`sets.main`); when it is not, say which year is told. `text` ends with how often it came. Never one that the plan leaves without cash on other start days (it is not in `pairs_left` nor in
 *  `singles_left`), nor one that came in fewer than ten of every 10,000 years. null in the first round, until every pair is tried. `in_time`: its first missed payment comes after the plan can be in place; those go before the others. Never one in which the bank cuts the line, when the plan asks the bank for more. */

/** The last plan of the slider whose every step closes pairs for less than the «no two blows» plan pays for each one. */
/** Where to start. `first`: what goes first. A yearly plan that takes more than a tenth of the profit goes second when the story recovers by itself: then
 *  `bridge` is the place to start, with `bridge_text`, and the plan comes after, with `plan_text`. `text` = both, in order.
 *  `plan`: its position in plans.plans; -1 in the message `first-step`, that brings the plan itself. */

/** A7. «€2,600 a month that the owners do not take, until there are €66,000, 10 days of bills: full in 26 months.» Payday by payday, and only while the owners are paid. */

                                                                                                                                                                                                                                                                         // price_from: the country of the price, when it is not the one of the company. monday, talk_to and limit are those of this level: use them and not the ones of the protection
                                 // amount: money it puts within reach (reserve, credit line)

/** One fact for the adviser (AI_SPEC section 4). Ids S1..S6, COMPANY, CUSTOMER... are those of ai/src/adviser.ts. */

/** sensitivity(): how far one number of the company can move the result. */

export class CancelledError extends Error { constructor() { super('cancelled'); this.name = 'CancelledError' } }

// ----------------------------------------------------------------------------------------------- worker
// new Worker('core/worker.js', { type: 'module' }). One job at a time; a new one cancels the one before.

