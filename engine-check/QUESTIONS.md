# Questions on ENGINE_SPEC.md v1

Each entry: what the text leaves open · **Read:** what this engine does · **Other:** the alternative and how much it changes.
"Base" is the company of `tests/hand.md` (sells 1,000 a day; customer A 400 of them; closes at 138,500). "Invented" is
`bakery()` in `tests/helpers.py`, with an invented library. Codes are used in the comments of the code.

## To decide first (they change results, not decimals)

- **S14. Section 7, test 4 is not true for this engine as written.** More cash can break a company earlier, because management
  reacts later. Rent 9,000, owner 3,000, no sales: with 11,800 it reacts on day 1 and breaks on day 59; with 11,900 it pays
  12,000 on day 29 and breaks on day 29. In 1,500 random companies with 10 % more cash, 2 did worse. A free protection that only
  brings cash has the same effect. **Read:** the test is required only when there is nothing to cut (holds in 300 of 300);
  the counterexample is a test too. **Other:** change step 9 (react by date, or let the owner always stop).
- **P2. A protection that takes a blow out of the list moves the index of all the later ones, and with it their luck.** With a
  customer going under 5 %, 283 of 300 paths change blows that have nothing to do with it. That contradicts "same luck
  for every plan". **Read:** in `protect` each blow keeps the index it has with no protection; new ones go after the last.
  **Other:** index in the new list; survival of plans is then compared with different luck.
- **V2. "Lowest cash" does not separate the blows that survive thanks to the line:** step 8 brings cash back to exactly 0, so they
  all tie at 0. Invented, "big" pays 70 days late: starts 0 to 210 all give 0. **Read:** literal, ties go to the earliest start
  (day 0, `limit` 109.5 days) and the lowest index (the 12 for triples). **Other:** lowest `cash + limit - drawn`: the worst start is
  day 60 and `limit` 97.5 days. The second looks better; the text should say it.
- **P1. Does the company pay the yearly cost of its protections?** The text gives them a cost but no payment. **Read:** yes, cost / 12 with
  each monthly payment, added to the rent (management cannot cut it). **Other:** cost only on the axis of the frontier. Invented,
  four protections for 19,500: survival 98.0 % paying, 98.7 % not paying.

## Section 1, company

- **S1.** `(start_day + t) mod 365` with t negative (sales before day 0). **Read:** mathematical, day -1 is day 364. **Other:** `%` of
  JavaScript gives a negative month. Base with January x 7: on day 0 it collects 666.67; without the wrap, an error or January's 4,666.67.
- **S2.** Thresholds (0.05 of sales) before or after normalising shares? **Read:** after, dividing once, sum from left to right. A share exactly
  at 0.05 may fall on either side if it is normalised twice, and that moves every later index.
- **S3.** What else is an error? **Read:** days and months that are not integers, repeated ids, shares or season that add up to 0, short `sales_path`,
  unknown event type, unknown target. In an event, `size`, `share` or `duration` null = 0. **Other:** ignore them in silence.
- **S9.** `drawn` above `limit` at the start. **Read:** accepted; step 8 draws at least 0; step 9 uses `limit - drawn` as it is, negative.
  **Other:** `min(-cash, limit - drawn)` literal is negative and takes cash away: with 1,000 drawn, limit 600 and cash -5
  on day 29 it would end the day at -405, not -5.

## Section 2, events

- **S4.** Event with `duration` 0: is it ever active? **Read:** what happens "on `day`" (one-off cost, receivables erased or moved,
  credit cut) happens anyway. **Other:** nothing happens; lawsuit of 10 on day 100 in Base: 10,000 of difference from day 100.
- **S5.** Do erased receivables include what was due after H - 1? "Dropped from cash" says nothing of the debt. **Read:** yes, so results up to day t never
  depend on H. **Other:** only up to H - 1. Base, A pays in 120 days and leaves on day 270, cover 0.8: insurance on day
  360 is 38,400 against 30,400. **The likeliest difference between the two programs.**
- **S6.** `round(2.5)`. **Read:** half up, 3, as `Math.round` (sizes and durations). **Other:** half to even, 2: Base, A late from day 100, 400 of
  difference on day 102.
- **S7.** Two `customer_late` active at once on the same customer. **Read:** days add up (what is owed is moved once by each event, so new sales match).
  **Other:** the longest one. Delays of 20 (from day 100) and 10 (from day 110): the sale of day 115 is due on 175 or on 165; 400 a day from day 160.
- **S8.** `supplier_fails`, "until". **Read:** the end is the first normal day, `max(duration, replace_days)` replaces the duration, and if
  `buffer_days` is not shorter than that, sales never stop. Two failures of the same supplier multiply (1.15 x 1.15). **Other:** end
  included: one more day, Base day 140, 500 of sales.
- **S10.** `credit_cut`: is the limit frozen or does it go down as the line is repaid? **Read:** frozen at what was drawn at the start of that day, so what
  is repaid can be drawn again until day + 60. `duration` is ignored. **Other:** each repayment lowers it: with 10,000
  drawn and 4,000 repaid, 4,000 less to draw.

## Section 3, simulation

- **S12.** Cash under 0 in the last days with fewer than `grace_days` days left. **Read:** it did not break. Base, lawsuit of 1,000,000 on day
  364: cash -861,500 and survives. **Other:** count it as broken on the first short day.
- **S13.** `reacted`. **Read:** the day the cuts start (`t + lag`), and null if the simulation ends or breaks before. **Other:** the day it was decided (59
  against 74 in the test), or the date even if never reached. Cash does not change.
- **S15.** Interruption cover. **Read:** (a) the first paid day is `day + wait`; (b) sales taken away = sales that day without the insured events already past
  their wait, all else equal, less the real ones; (c) base cost rates, no multipliers; (d) a negative margin pays 0. **Other:** (a) `day + wait + 1`:
  240 less on day 148 in the test; (b) all insured events count when one is past its wait: 3,850 against 3,100 in the test of two attacks
  (from day 150); (c) margin with the day's multipliers.
- **S16.** `cash[t]`, `drawn[t]`: **Read:** at the end of the day, after the line. The days from `broke` to `broke + 9` have cash; after that, cash and
  drawn are NaN. `sales_total` stops there too. `min_cash_day` is the first if several tie. **Other:** NaN from `broke`; `drawn` 0.
  `--compare` ignores `drawn` after the stop.
- **S17.** `-1e-9` is absolute. With amounts of 1e10 the rounding of a double is 1e-6: a company at exactly 0 may count as short in one engine
  only. **Read:** literal. **Other:** `-1e-9 * revenue_per_day`.
- **S18.** "1e-6 relative" near cash 0 says nothing. **Read:** `--compare` divides by the larger of the two balances and one day of sales.

## Section 4, uniform numbers

- **R1.** "One step of Halley refinement off". **Read:** no refinement. **Other:** with it; z changes by at most 1.13e-9 relative.
- **R2.** "First 20 values for seed 1": of which path and stream? **Read:** `u(1, 0, 1, k)`, k = 0..19, written in `tests/uniform_python.json`. The test
  also accepts objects `{seed, path, stream, k, u}`, which is safer. It is skipped until the file of the other program exists.

## Section 5, blows

- **B1.** Format of `data/blows.json` (does not exist yet). **Read:** the one at the top of `blows.py`; `travels_with` is written in the blow that pulls.
- **B2.** Names inside `company_context`. **Read:** `channels`, `systems_share`, `key_person_share`, `premises_share`. **Other:** any other name falls back to the typical
  value of the library without a warning.
- **B3.** `a*64 + b` repeats with 65 blows or more (a, 64 + j = a + 1, j). **Read:** literal. Invented has 19; 14 large customers and 14
  suppliers would give 67. **Other:** `a*4096 + b`.
- **B4.** Median 0 has no logarithm. **Read:** the quantile is 0. Durations have no maximum. Rate 0 never happens.
- **B5.** Can a blow that was not going to happen this year be pulled in? **Read:** yes (`T_b >= H` counts as "not yet processed"), and it does not happen if
  it lands at H or later. **Other:** only among those that happen: in the test with s = 1, none instead of all.
- **B6.** "minus sd^2 / 2". **Read:** `exp(s_m - sd^2/2)`, outside the recursion; the mean is 1.00 in all months. **Other:** inside each s_m: seed 1, path 0, month
  11, 1.0335 against 1.0485 (1.4 % less sales). `exp(s_m) - sd^2/2` changes the third or fourth decimal.
- **B7.** A pair between supplier blows, or from one to all. **Read:** every target, also another supplier. Only customer with customer needs the same target.

## Section 6, results

- **T1.** Number of the first path. **Read:** 0; the 60 examples are 0..59 and "the first" 600 that broke go in that order. **Other:** 1: every path is another.
- **T2.** Percentiles. **Read:** linear between neighbours. **Other:** nearest. Invented, 300 paths, 5 % on day 364: 3,279 against 3,313. Median day: mean of the two middle ones.
- **T3.** Number of blows of a path that broke. **Read:** all those of the year, also after the break.
- **Y1.** `why` in one pass is not always minimal, because one blow can save the company from another (an early one makes management react
  sooner, S14): in 1 of 254 random broken companies one more blow could go. **Read:** one pass.
  **Other:** repeat until nothing goes. On the same day, the highest index goes first. A cause is the set of (type, target).
- **V1.** "Worst start" when several break. **Read:** the earliest day of breaking, then the lowest cash, then the earliest start. **Other:** fewest days from blow
  to break: invented, "big" 180 days late breaks on day 119 from start 0 or 30; 0 against 30.
- **V3.** `limit` when size does nothing (`supplier_fails`, `credit_cut`, `channel_closed`). **Read:** null. If it breaks even with size 0: 0. **Other:** the literal bisection
  gives `max / 2^24`. Bisection also assumes that a larger size is never better, which S14 can break.
- **V4.** Days of the triples. **Read:** each of the three first, at 0, 60, .., 300; the other two 0, 30, 60 or 90 days after the first. **Other:** each one
  after the previous (up to 180 days apart), 6 orders.
- **V5.** Chance of a triple: the text only gives pairs. **Read:** `pa pb pc` times `P(xy) / (px py)` for each of its pairs, capped by the smallest pair.
  Without `travels_with` it is the plain product.
- **V6.** Company that breaks with no blow at all. **Read:** `pairs` and `triples` empty (nothing is minimal) and `without_blows` says so.
- **P3.** Which budgets? **Read:** 0 to `budget` (or the price of everything) in 12 equal steps; only plans that no cheaper one equals are returned.
  **P4.** Order: company and context, then the list of blows, then changes to the blows. **P5.** Greedy = the addition with most survival; ties, the
  cheapest. It stops if no single step improves, so two protections that only work together are missed: that is what `exact` is for.
