# core

Joins the engine (`engine/src`, specification 1.4) with the real data (`data/`) and gives the page everything it shows. No packages, no network, TypeScript with erasable syntax.
**The whole contract is [src/types.ts](src/types.ts)**: input, progress messages, result, worker messages.

```ts
import { runStressTest, loadSales, facts, sensitivity } from './core/src/index.ts'
const sales = loadSales(await (await fetch('data/sales/library.json')).text())        // 1.6 MB, once
const result = await runStressTest(company, context, { sales }, p => { /* p.kind: start, average, years-chunk, years, range, blows, counts, remedy, plans-working, first-step, plans, why */ })
```

| part | what it holds | when |
|---|---|---|
| `average` | the year with today's sales and no blow; its accounts, to compare with the real ones; what closes the gap when it does not pay for itself | first, under 300 ms |
| `years` | 10,000 random years: «money left» every 4 days (`money[y * 92 + i]`), the day each one ran out, which of those recover, bands, 60 in full | in slices of 500 |
| `blows` | 0, 1, 2, 3 or more blows needed; the triangle; each breaking set with its story, its hole and its bridge | third |
| `counts` | in how many of those years each blow, and each pair, came; and how many of them ran out | with `blows` |
| `range` | the same count with the low and with the high chances of the library | after |
| `plans` | the steps of the slider, two marks, the first step, the remedy of the story, each protection on its own. `remedy` and `first-step` (with its plan, counted on every year) come before, one after the other | fourth |
| `why` | of the years that ran out, what was behind | last |

**It comes in two rounds.** `blows` and `plans` arrive twice. First with `final: false`, as soon as they can: their stories, prices and years are good, their counts of pairs are not (`needed`, `pairs_out`, `count`, `pairs_*`, `singles_left`, the marks, `first_step`) and are not to be shown.
Then every pair is tried on the 37 x 37 combinations of the dates, for the company as it is and for each step of the slider: `looking` says how far it is, and both come again with `final: true`. `remedy` comes again if the set of the story changed; `first-step` comes once, final. In the
worker, helpers share that work (`core/src/worker.ts` starts them by itself; in Node, `core/tools/helpers.ts`). `runNow` does it all in one thread. `search: 'first'` stops after the first round, for tests.

## What the page has to know

**Version 5 (CHANGES_V5.md)**

- **Two counts, always together (F3)**: `years.got_through` (never ten days in a row without money) and `years.all_paid` (every payment covered on its day). In each plan, `got_through`, `all_paid`, and `saved_short`: how many of the saved ones still miss a payment. The sentences are `years.paid_text` and `plan.paid_text`.
- **How a story ends (F4)**: `set.outcome` is `runs-out`, `misses-payments`, `delays` (no payment missed and nine tenths or more of the credit line owed on the last day) or `gets-through`. Only the last one is green. `set.still_short` goes first when it is not null. `set.ends`: what is in the bank and what is owed on the last day.
- **What arrives late (F5)**: a year that misses its first payment before the plan can be in place (`ready_in`) is not saved. It is in `plan.late`, out of every other count, and its line stays as it is without the plan, also in `plan-years`.
- **What opens step 3 (F7)**: `blows.main` is, among the smallest sets, the one behind more of the years that ran out (`set.behind`). An example with `about.focus` opens with another one and then `blows.focus_note` says so. `set.guess`: the figure that nobody gave and that the story rests on; for that, send in `options.guessed` the paths that the form filled in.
- **How often (F8)**: `set.came_text` is the whole sentence.
- **From the accounts to the bank (F9)**: `average.to_bank.lines` add up to the unit; print them exact, with `exactIn`. `average.line_text`: why the line on the chart does not end where the bank does.
- **Growth (F11)**: `growthOf(history, company)` says whether twelve months rise so evenly that it has to be asked. If the company grows, `options.growing`: the season is the one of the trade, and the normal year goes on at that pace. The random years do not get it on top: they already are stretches of businesses that had grown the same.
- **Guesses (F12)**: `guessesOf(company, context, options)`, or op `guesses`: from the figure that moves most. `whatChanged(before, after, field, years, currency)`: the line after an answer. `context.extra_pay`: the extra pay of December, paid on the 20th.
- **A normal year with a hole that passes (F13)**: `plans.with_bridge`, the same years with that bridge, goes before the plans.
- **The year that justifies a letter (F14)**: `plan.closes`, the year of one or two blows that the plan closes with every payment covered and that needs most of what is asked for, or `plan.closes_why`. Never one that the plan leaves without cash on other days, nor one that came in fewer than 10 of every 10,000 years; null until `plans.final`. `plan.pairs_new` are pairs that we had not found before, not new ones: `plan.pairs_known` says which already fail today on other days.

**Before that**

- **Two dates (E1)**: `hole.dates.first_short` is the first day that cannot be paid in full, with what is missing; `ten_days`, the first of ten in a row, which is what «runs out» means here. The first one goes large. `hole.waits` (E8): what was not paid while costs were cut; `hole.ends_with` takes off the tax that waits.
- **What a plan leaves (E4)**: `years_text` (saved, lost, net) and `pairs_text` (kept, and the ones that we had not found before). `credit` (E3) is said beside the price, always. `when_text` (E5): the simulation has the plan from the first day.
- **How often (E7)**: `library[i].often.text` says two things, any size and this size. When `confidence.per_year` is `chosen`, do not print «measured»: `often.changed` says which figure of its sources was picked.
- `context.owner_needs`: money a month, part of `owner_month`, that is paid even when costs are cut. `options.sales_cap`: a month sells at most this many times its normal month (1.5), an assumption said in `settings.sales_cap_note`.
- Any plan that a person ticks: job `{ op: 'plan', plan }`, or `planNow`. It answers a whole `Plan`.
- `plans.fears`: for the blows enough alone, the largest customer and the premises, what the list has and why it is not in the plan. `plans.titles` and `plans.keep_cover` go with the lists.

- `blow` is always a position in `result.library`; each entry carries its name, yearly chance, bad case, sources, assumptions, and `same_measure`: whether its chance and its size measure the same thing.
- `result.company` is the company as it was run and `result.filled` lists every number that nobody gave, with its source or the word assumption. Show them: a missing tax or a missing machine moves the result.
- `average.accounts.text` asks «does it match your last accounts?». `accounts.bills_day` is the only meaning of «days of bills».
- `average.hole` is there with or without `repair`: the days without money of the normal year, also when they are fewer than ten in a row. `yearly_result` is always the one of the last day. `accounts.cash_days` is null for a company without bills: say it in words.
- `average.repair` (the same as `plans.repair`) is not null when the company does not pay for itself, whatever the number of blows needed: the answer starts there (the monthly gap, four remedies with their amounts, `urgent`), not with the plans.
- `settings.costs_note` goes with the assumptions: how the wage cut is decided, and that it can be a little pessimistic.
- **A set of blows** has `hole` (how much, how many days, in how many stretches, whether it recovers) and `bridge` (null when it does not recover). `money` goes on after the hole. Strong red only when `hole.recovers === null`.
- **How often**, for any cell of the triangle: `counts.pair_came[a * m + b]` and `counts.pair_ran_out[a * m + b]`, m = `library.length`; for one blow, `counts.came` and `counts.ran_out`. Those blows had any size: do not say it of the story, where both are at their worst size.
- **One count of pairs**: the cells of the triangle that end without cash, the two together, whether or not one is enough: `blows.pairs_out`, in words in `blows.count.text` («43 pairs, 39 of them because one of the two is enough alone»), `plan.pairs_left`, `first_step.pairs_before` and `pairs_after`. `plan.pairs_new`: cells that we had not found without the plan and find with it. State `impossible`: the two cannot both count; leave it empty.
- **The slider** is `plans.slider`: positions in `plans.plans`, more money and more years at each step, and no two steps after the first print the same price. Each one is the best we found up to that price: never write «the best plan». For a budget, the last one with `money <= budget`; more budget never gives fewer years. `no_pair` and `no_single` are marks apart, not steps: they do not count on a new credit line, so they can give fewer years for the same money.
- `plan.money` = `price` (what is gone) + what is kept apart in the first year. Say `kept_apart.text` next to the price, never inside it. `back_with_debt` and `owes_after`: years that come back owing the bank.
- `got_through` is what the simulation gives. `credited` leaves out the few years saved by a protection that has nothing to do with them; the search chooses with it.
- `changed` holds every year that ends otherwise than without the plan, also when cash runs out on another day.
- `first_step.first` says what goes first: `plan`, or `bridge` when the plan takes more than a tenth of the profit and the story recovers by itself. Then show `bridge_text`, and `plan_text` after it, with the slider at zero. In the message `first-step`, `first_step.plan` is -1 and the plan comes beside it; `plans` brings the same one with its position.
- **All the years with a plan**: job `{ op: 'plan-years', company, context, options, plan }`, progress `years-chunk` and `years`, same seed and layout. A worker does one job at a time.
- `hole.missing[t]`: what is missing on day t. `money` is 0 on those days.
- What to do on Monday, whom to ask and the first warning are in each item of a plan (`monday`, `talk_to`, `limit`): they belong to the level that is bought. The ones of `protections` speak of all its levels.
- `first_step` can be null: then the place to start is `for_main`, the remedy of the story, which may carry a `bridge` for what it leaves open. The first remedy of a hole that passes is `set.bridge`.
- `blows.how` says which sizes, days and sets were tried. It goes beside the result: it is a search and not a proof, so what is not found is «none found on the dates tried».
- `alone[i].breaks_at_text` names a day when the size that breaks it was found on another start than the one of the picture (`breaks_day`).
- `library[i].per_year_from`: `sales` = read off the sales of the company; show it with its source and without an editor. `person`, `library` or `ai` for the others.
- `protections[i].judged`: the level tried alone on every year, the years it saves and the years it sinks. `verdict` is `helps` or `harms` only when |saved - sunk| is over 2 x sqrt(saved + sunk), `changes-little` under it, `changes-nothing` when both are 0. Always print both figures (`reason` does).
- `why.own`: the company runs short in a normal year. Then nothing is said of weak sales.
- The price of an item of a plan is the one that it has inside that plan: a fee on invoices, or what a bank lends on them, depends on the other measures.
- For the form, `data/sectors.json` has in `outside` what to ask with its typical value and source: tax by country, wages on top of the pay (to turn what people are paid into what they cost), usual payment terms, days of notice. By sector: `equipment` and `stock_days`.
- `settings.crisis_note` goes beside the large figure, with `range.text`.
- For any two blows on any days with any plan, `oneSet`: do not guess the result of a cell with other days from the triangle.
- Facts for letters come from what the plan really buys: DISCOUNT and DISCOUNT_DAYS (also as DAYS_WANTED) only with level 1 of faster_collection, the discount, and then CUSTOMER is the largest one that qualifies for it, ADVANCE, ADVANCE_DAYS and RECOURSE only from level 2, invoice finance. A letter whose facts are missing is not offered.
- `portFromCore(company, context, sales, options)`: the engine port of `ai/src/engine-port.ts` over this core. **`port.judge(blow, later?, only?)`** says what an idea of the AI does, alone and with each blow of the library: it takes the idea in exactly as if it had been accepted and uses the search of the triangle, so the day, the date and the missing money are the ones of the year that the page plays. It also says in words what the engine plays (`plays`) and which blows cannot come together with it (`cannot`). One customer that buys less is `demand_fall` with that customer as its target and its own percentage: only its sales fall, on its own terms. **`port.answer(blow, later, only)`**: the cheapest measure with which that idea gets through, looked for on its worst dates again. Nobody else needs a calendar of dates. `port.singles()`: the library alone. `port.tryBlow(event)`: one event, cut at the case one in ten of the library (`used`, `cut`, `note`) and judged the same way.
- **A proposal of the AI with two events is one blow**: `oneBlow(toExtraBlows(p, library), p.later, p.fact.text)` gives one `ExtraBlow` with `also`. Give it to `extra_blows` as it is (`also` included wherever the options are copied, checked or put in a link, and in the text that makes its id). It has one chance a year, never over that of the rarer of the two in the library, one draw, one line in the triangle and in `why`, and it counts as one. `library[i].made_of` has the two halves, with `later`: say that it is made of two. In `set.events` it is one entry with `also`, and in the story two facts with the same `blow`.
- While a number is being dragged: `{ parts: ['average', 'years'], years: 600 }`. On release, everything.
- An empty currency, no sales, an amount over 10^15 or a number of years that is not between 1 and 200,000 throws a `RangeError` with a sentence that can be shown.
- In a worker: `src/worker.ts` (messages `Job` and `Reply`). Arrays are transferred, not copied; a part already sent as progress is not sent again.

## Thousands of companies, no texts: `runPlain`

```ts
import { readFileSync } from 'node:fs'
import { runPlain, loadSales } from './core/src/index.ts'          // Node 26 runs it as it is, from the root of the project
const sales = loadSales(readFileSync('data/sales/library.json', 'utf8'))      // once; the same sales paths as the page
const r = runPlain(company, context, { sales, years: 300, seed: 1 })
// { average_runs_out_day: 163 | null, through_share: 0.94, blows_needed: 0 | 1 | 2 | 3, smallest_room: 41200 }
```

- `company` and `context` are the ones of [src/types.ts](src/types.ts). What is missing is filled in as on the page (tax by `context.country`, machines by sector, stock from `buffer_days`): put `tax_month: 0`, `context.equipment_year: 0` or `context.taxes_owed: 0` when the accounts say it is nothing.
- `average_runs_out_day`: normal sales and no blow. `smallest_room`: the least cash plus unused credit of that same year. `blows_needed`: 3 = more than two. `through_share`: of `years` random years (300 if missing).
- `parts: ['years']` leaves the search of blows out (`blows_needed: null`): several times faster. `average_runs_out_day` and `smallest_room` always come.
- An impossible company (shares that do not add up, negative sales) throws a `RangeError` or a `TypeError`: catch it and count it.

## Checks

From the root: `node --test core/tests/*.test.ts` · `node core/tools/cross_export.ts f.json` and `python -X utf8 core/tests/cross_check.py f.json` (against the Python engine) · `node core/tools/sanity.ts` (writes [SANITY.md](SANITY.md)) ·
`node --single-threaded core/tools/speed.ts` · `node core/tools/try.ts data/examples/transport.json` (a result as text). What the engine lacks: [ENGINE_REQUESTS.md](ENGINE_REQUESTS.md). The blind reviews, one by one: [REVIEW.md](REVIEW.md).
