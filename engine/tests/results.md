# Cash flow engine checks · v1.4

**154 of 154 tests passed** on 23-Dec-2026 (Node v26.15.1). The 1,500 ledgers of v1.1 and the 12 whole searches of v1.3.2 come out the same to the last bit, once what v1.4 adds (`limit`, `payroll_cut`) is taken off, but for two sizes and one tie that §13.8 changes and that `tests/cross.test.ts` names one by one. Section 13.8 is checked against a brute-force search written from its text. Of the 41 MB compared, 1.2 MB travel in `tests/pinned/`. Speed: 10,000 years in 0.47 s with the defaults and 0.58 s with every field on.

What follows is the record of the earlier rounds.

## v1.3.2

**145 of 145 tests passed** with no skips or cancellations. The [README](../README.md) gives the commands. The suite used `node --test --test-isolation=none engine/tests/*.test.ts` on Node v26.15.1, without packages or network access. The JavaScript worker ran on an isolated Node thread. The folder contained neither the Python engine nor an external sales model. The numerical comparisons below use the fast TypeScript engine and its separate invoice ledger unless indicated otherwise.

## Round 5 corrections

The review reported independent agreement on 3,000 of 3,000 daily cases and whole results for 12 companies before these corrections. This run did not repeat the Python comparison.

Both six-company files for seeds 21 and 22 were regenerated. Comparing the old and new objects showed identical inputs, `stress`, `why`, singles and pairs. The number of plans considered changed in all 12 searches. One triple and one frontier choice changed, both in seed 22 (`node engine/cli.ts --random-stress 6 22` writes it in `engine/tests/cross/`).

| Case | Previous result | Result under §12 |
| --- | --- | --- |
| 0, blows 1, 9 and 13 | Minimum room −14,808.994613949915 | Minimum room −10,189.136120241848 on day 89 |
| 1, survival of 196 / 200 | 4,348 for [2,2,0,0,2,0] | 3,666 for [1,2,0,1,0,0], saving 682 |

In case 0, the old schedule started the premises stop and cyberattack on day 0 and lost the buyer on day 60. Applying cyber index 9 before premises index 13 gives −9,538.796734082698 for that schedule. The worst schedule now starts the premises stop and customer loss on day 0 and the cyberattack on day 60. Both schedules fail on day 89. The regression in `cross.test.ts` checks the competing schedules. The [hand calculations](hand.md) give smaller examples with both index orders and the plan costs.

The revised search considers changes to a winner at any affordable budget, including two simultaneous downgrades. The 12 searches considered 1,668 + 1,468 = **3,136 candidates**, counting early rejections. A separate run of `exact` checked 12 × 729 = **8,748 plans** at 200 paths each. The complete frontiers matched for all 12 companies, including prices and levels.

The search caches independent changes to separate blow types. Each library row gets its own copy of the input parameters. A regression in `protect.test.ts` checks that when two risks share the same size object, reducing one still leaves the other charge due. Both `protect` and `exact` require the two protections in TypeScript and in the generated JavaScript.

## Previous comparison from round 4

The previous version passed 139 of 139 tests. Before replacing the six daily files, round 4 compared every input and earlier result with `crossCase(seed, index)` for indices 0 to 499. All inputs stayed the same. The regenerated files for 7, 8 and 9 kept their full SHA-256 fingerprints. For each remaining seed the comparison counted repeated losses for a target and changes to serialized results.

| Seed | Cases with repeated losses | Results that changed | Changes to failure status or day |
| --- | ---: | ---: | ---: |
| 11 | 76 | 35 | 2 |
| 12 | 74 | 26 | 1 |
| 13 | 76 | 32 | 1 |

All 35 + 26 + 32 = **93 changes** involved repeated losses. A second notice no longer postpones the first deadline. The other 1,500 − 93 = 1,407 results stayed the same. The 128 discrepancies in the earlier review came from a separate comparison with Python.

## Daily balances and compatibility

For each balance, `cross.test.ts` computes |a − b| / max(|a|, |b|, daily revenue), or zero for equal inputs, under S18. The tolerance is 10⁻⁶. The tests also check dates of failure, management action, minima and recovery, short days and the missing balances after failure is confirmed.

| Cases | Observed closes | Failures | Largest relative cash difference | Largest absolute difference |
| --- | ---: | ---: | ---: | ---: |
| Seed 7, indices 0–1,999 | 327,234 | 1,016 | 1.982044902267816 × 10⁻¹⁴ | 2.9103830456733704 × 10⁻¹⁰ |
| Seeds 11–14, 500 per seed | 377,231 | 1,195 | 1.360817614947142 × 10⁻¹⁴ | 1.3096723705530167 × 10⁻¹⁰ |

The largest relative differences occurred at index 1,565 of seed 7 and index 397 of seed 12 (combined index 897). Total closes were 327,234 + 377,231 = **704,465**. Each full path contributes H days. A stopped path contributes `broke + grace_days`. Continued paths matched stopped paths through confirmation, including failure date, cash and debt. Across daily debt, sales, minima and depth, the largest relative differences in the two batches were 4.120021299084613 × 10⁻¹⁵ and 6.0431541646041745 × 10⁻¹⁵.

The original engine was labeled v1.1. Its daily cases are independent of the v1.2 search changes. Credit cut size once had no effect. Of 422 + 405 + 387 = 1,214 full cuts, 415 + 401 + 383 = 1,199 had a size other than 1. The exporter uses 1 for the same operation under v1.3. The earlier run compared all three original files before replacing them.

For each seed, `legacy.test.ts` holds a SHA-256 fingerprint of the adjusted inputs and another of the original output bytes. The latter covers doubles in the order `broke, reacted, min_cash, min_cash_day, min_room, min_room_day, sales_total`, then both full cash and debt arrays including NaNs. Null days use −1. All **1,500 results matched bit for bit** with implicit and explicit defaults.

## Reproducible files

`cli.ts --random 200 7` wrote 200 cases. Restoring seed 7 to 500 cases reproduced the previous file byte for byte. Each of the six daily files holds 500 cases with `company, events, sales_path, opts, result`. The suite recalculated each object and the CLI cash array.

| File in tests/cross | Cases | With keep_going | Observed closes | Partial cuts |
| --- | ---: | ---: | ---: | ---: |
| ts_7.json | 500 | 0 | 82,704 | 0 |
| ts_8.json | 500 | 0 | 79,750 | 0 |
| ts_9.json | 500 | 0 | 81,639 | 0 |
| ts_11.json | 500 | 250 | 95,516 | 516 |
| ts_12.json | 500 | 250 | 97,431 | 547 |
| ts_13.json | 500 | 250 | 93,220 | 497 |

Importing `browser/index.js` in Node reproduced 3,000 results covering 244,093 + 286,167 = **530,260 balances**. Partial cuts count events with size strictly between zero and one, including those scheduled after failure.

The `ts_stress_<seed>.json` files for 7–9 contain 3 × 6 × 200 = 3,600 paths. Replay checked 10,930 events and 725 failures. The 18 × 60 examples yielded 352,880 balances with a maximum relative difference of 2.4046388659608016 × 10⁻¹⁵. The tests also reproduced causes and reverse scenarios. In `paths.test.ts` an independent BigInt calculation matched all 10 × 20 = 200 uniform draws in `uniform.json`.

For seeds 21 and 22, `cross.test.ts` reproduced the complete §11 objects. The 2 × 6 × 200 = **2,400 paths** contained 12,466 events and 367 failures. The 12 × 60 × 365 = 262,800 example balances differed from the reference by at most 3.580687802255623 × 10⁻¹⁵ in relative terms. A second check applied the 81 published plans separately and ran 81 × 200 = **16,200 paths** in JavaScript without pruning or price bounds. All costs and survival rates matched. Each company has six groups with two levels plus omission. Its 3⁶ = 729 plans exceed the export limit of 512. The tests checked that the exporter includes `exact` with 512 plans and omits it with 513.

Another Node run checked all four operations from `browser/index.js` against these 12 companies. All matched. Replaying 208 singles + 270 pairs + 360 triples = **838 schedules** in `simulateReference` with unit sales multipliers and the original options gave the same failure dates and dates of minimum room. The largest relative difference in minimum room was 1.906465390541902 × 10⁻¹⁶.

[Hand calculations](hand.md) cover all 14 blows, the seven §10 rules, repeated losses under §11 and simultaneous starts under §12. The importer matched four independently calculated blocks across 365 daily closes. September–December sales were 132,858 / 221,430 = 60%. The combined case reconciled all 91 closes and debt movements. Final cash was 1,000 + 13,680 + 190 − 16,555.50 + 3,808 − 2,808 = −685.50.

## Search against exact enumeration

`protect.test.ts` compares 30 problems with 3 × 2⁵ = 96 plans each, 64 paths and 120 days. Exhaustive enumeration covered 30 × 96 = 2,880 plans. The search considered 2,232 candidates, including early rejections. Each problem used 13 budget caps from zero through the maximum.

The search matched the exact plan in **388 of 390 budgets**. For seed 12 at 481 × 11/12 and 481, it chose [1,0,0,0,0,1] instead of [2,1,0,1,1,1] and lost one surviving path out of 64. The largest gap was 100 / 64 = **1.5625 percentage points**. The mean gap was 2 × 1.5625 / 390 ≈ 0.0080 points. No equal-survival result cost more than the exact choice in these tests.

Round 4 considered 1,695 candidates and reached the best survival in 386 of 390 budgets. The four misses each cost one path, giving a mean gap of 4 × 1.5625 / 390 ≈ 0.0160 points. These were the earlier results.

| Seed | Budgets | Selected levels | Optimal levels |
| --- | --- | --- | --- |
| 2 | 568 × 6/12 and 568 × 7/12 | 1,1,0,0,0,0 | 2,0,1,1,0,0 |
| 12 | 481 × 11/12 and 481 | 1,0,0,0,0,1 | 2,1,0,1,1,1 |

Six more problems using the newer rules, nine plans and 64 paths per plan matched the exact frontiers. The suite also checked the 4,096-plan limit. Of 1,000 price intervals in `fees.test.ts`, the bounds established survival throughout 252 and failure throughout 308. All 7 × (252 + 308) = 3,920 direct settlements agreed. The remaining 440 intervals required individual prices.

## Single-thread performance

Each row reports three runs in order and their median, including the first run. Measurements used `node --single-threaded` on an Intel Core i9-14900HX. Timers excluded startup, file loading and verification after each run. Limits apply to medians. Individual runs varied.

| Script and scenario | Three times in ms | Median in ms | Target in ms |
| --- | --- | ---: | ---: |
| `speed.ts` defaults | 727.6 · 1,084.6 · 957.6 | 957.6 | < 1,500 |
| `speed.ts` v1.3 options active | 1,116.7 · 1,186.4 · 1,060.2 | 1,116.7 | < 1,500 |
| `search_speed.ts` reverse with 90,000 cash | 1,269.0 · 1,503.4 · 1,182.8 | 1,269.0 | < 2,000 |
| `search_speed.ts` reverse with 190,000 cash | 1,664.8 · 2,128.7 · 1,845.1 | 1,845.1 | < 2,000 |
| `search_speed.ts protect` with independent blow changes cached | 5,748.4 · 9,055.5 · 6,250.9 | 6,250.9 | < 8,000 |
| `search_speed.ts protect` after isolating shared input parameters | 3,208.2 · 4,543.2 · 4,753.4 | 4,543.2 | < 8,000 |

- `speed.ts` uses the factory with six buyers, four suppliers and 30 exposures. Opening cash of 5,000,000 kept every path running to the end. Each call settled 10,000 × 365 = 3,650,000 days, including draws, examples, bands and survival. The two configurations alternated. The second used stock, advances, linked wages, notice, replacement, cost growth, taxes, scheduled payments, separate insurance, partial credit cuts and `keep_going`. Its custom sales callback generated the same §5 process.
- `search_speed.ts` used 20 factory exposures. Each scenario checked 20 × 19 / 2 = 190 pairs. The first found 13 lethal pairs and 94 minimal lethal triples. The second had no lethal pairs, so it tested all 12 × 11 × 10 / 6 = 220 triples. Of those, 25 were lethal.
- The bakery had 14 groups with three levels plus omission, giving 4¹⁴ = 268,435,456 possible plans. The search considered 10,414 candidates and returned 11 frontier points from 83.65% to 92.95% survival. All 11 × 2,000 = 22,000 path replays agreed without price bounds or pruning. Before caching independent blow changes, the same frontier took 7,970.1 · 8,308.0 · 7,809.4 ms (median 7,970.1). A discarded trial exploring the cheapest winners first took 5,699.1 · 10,562.0 · 11,412.3 ms and raised the price at 92.7% survival from 1,570 to 1,580.

### Round 4 timings for comparison

The earlier search considered 4,026 bakery candidates and returned 11 points from 83.65% to 92.95%. The first 220-triple median missed the target by 12.2 ms. The script stopped before measuring `protect` and ran again with the same code and limits.

| Script and scenario | Three times in ms | Median in ms | Target in ms |
| --- | --- | ---: | ---: |
| `speed.ts` defaults | 810.7 · 1,013.9 · 928.5 | 928.5 | < 1,500 |
| `speed.ts` v1.3 options active | 1,367.0 · 1,058.9 · 907.8 | 1,058.9 | < 1,500 |
| `search_speed.ts` reverse with 90,000 cash, series 1 | 1,231.2 · 1,349.9 · 1,558.3 | 1,349.9 | < 2,000 |
| `search_speed.ts` reverse with 190,000 cash, series 1 | 2,206.3 · 2,004.1 · 2,012.2 | 2,012.2 | < 2,000 |
| `search_speed.ts` reverse with 90,000 cash, series 2 | 1,349.9 · 1,246.6 · 1,086.8 | 1,246.6 | < 2,000 |
| `search_speed.ts` reverse with 190,000 cash, series 2 | 2,017.9 · 1,780.0 · 1,868.9 | 1,868.9 | < 2,000 |
| `search_speed.ts` protect | 5,430.9 · 5,311.9 · 5,148.9 | 5,311.9 | < 8,000 |

## Worker

`worker.test.ts` checked all four generated JavaScript operations, custom sales tables, array transfers, cancellation, errors and reuse. The first progress update during the cancellation test came after 44.6 ms, compared with 40.9 ms in round 4. Separately, `progress.ts` measured time between messages on a local port using the factory, 10,000 paths for `stress` and `why`, deterministic `reverse` and 120 paths for `protect`. The limit is 100 ms. These measurements exclude scheduling and delivery delays in a real browser.

| Operation | Updates | Longest gap in ms | Round 4 updates | Round 4 longest gap in ms |
| --- | ---: | ---: | ---: | ---: |
| stress | 16 | 47.91 | 23 | 48.81 |
| why | 15 | 48.31 | 27 | 47.75 |
| reverse | 11 | 52.72 | 12 | 57.71 |
| protect | 7 | 46.91 | 9 | 49.43 |
