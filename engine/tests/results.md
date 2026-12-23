# Verification record · engine v1.1

## Reproduction

Run the commands in [README.md](../README.md) from the parent of `engine/`. Node v26.15.1 on this host returned `spawn EPERM` before starting any test under default process isolation. The request to run outside that restriction was rejected. With the process-local PowerShell setting `$env:NODE_OPTIONS='--test-isolation=none'`, `node --test engine/tests/*.test.ts` ran **94 tests with 94 passes, zero failures and zero skips**. The worker tests still used a separate Node thread. No browser was opened.

## Cash and interchange

- `cross.test.ts` compared `simulate` and `simulateReference` for seed 7, indices 0–1999. These 2,000 invented cases span 60–400 days, 1–20 days of grace and 0–150 days of trade credit. The two TypeScript implementations use the same validation. The reference tracks individual invoices. Failure, reaction, both minimum days and undefined tails matched. Observed balances total 327,234, summing H for survivors and broke + grace for the 1,016 failures.
- S18 uses |a − b| / max(|a|, |b|, revenue_per_day), with equal values scoring zero. The maximum cash ratio was **1.982044902267816 × 10⁻¹⁴** at case 1565. Maximum absolute error was 2.9103830456733704 × 10⁻¹⁰. The largest scaled difference over daily drawings, both minima and total sales was 1.4931293682928264 × 10⁻¹⁴. The specification allows 10⁻⁶.
- `cli.ts --random 200 7` first wrote 200 cases. The final runs of `--random 500` for seeds 7, 8 and 9 wrote 3 × 500 = **1,500** objects in `cross/ts_<seed>.json`. Each contains `{company,events,sales_path,opts:{H,grace_days},result}`. The full simulation result uses ordinary arrays and nulls after confirmation. The CLI replay test checked every file. Importing `browser/index.js` in Node and replaying the same inputs also matched every serialized result, including 244,093 observed closes.
- `--random-stress 6` produced `cross/ts_stress_<seed>.json` for the same three seeds. Each object includes `company,context,library,opts,stress,reverse,why`. Options contain H, grace_days, paths and seed. In addition to all stress statistics and examples, `stress.break_days[p]` gives a day or null and `stress.blows[p]` lists the full events in sampling order. In `cross.test.ts`, 3 × 6 × 200 = **3,600** paths reproduced 10,930 blows and 725 failures. The reference agreed on every failure day. The 18 × 60 example paths had 352,880 observed balances, maximum relative difference 2.4046388659608016 × 10⁻¹⁵.
- `paths.test.ts` recomputes all 10 × 20 = 200 vectors in `uniform.json` independently with unsigned BigInt arithmetic. The external Python engine was absent from this folder. These comparisons cover the two TypeScript ledgers and the generated JavaScript only.

## Single-thread benchmarks

The two speed scripts use `node --single-threaded`, Intel Core i9-14900HX and three synchronous calls per measurement. Medians include the first run. The timers exclude process startup, example loading and assertions. All amounts are invented. Times depend on host load.

| Source and workload | Runs in ms | Median in ms | Target in ms |
| --- | --- | ---: | ---: |
| `speed.ts` · stress | 707.2, 882.5, 1088.2 | 882.5 | < 1500 |
| `search_speed.ts` · reverse, 90,000 opening cash | 1589.1, 1517.8, 1074.8 | 1517.8 | < 2000 |
| Same reverse search, 190,000 opening cash | 1579.4, 1506.0, 1495.4 | 1506.0 | < 2000 |
| `search_speed.ts` · protect, whole frontier | 6700.7, 5466.8, 5726.7 | 5726.7 | < 8000 |

- Stress used the factory with six customers, four suppliers and 30 exposures. Opening cash of 5,000,000 kept survival at one and forced 10,000 × 365 = 3,650,000 daily settlements. Sampling, examples, bands and survival are included.
- Reverse used the factory with three individual customers, two suppliers and one channel. All 20 singles survived. The 20 × 19 / 2 = 190 pairs yielded 13 lethal pairs and 94 minimal triples in the first scenario. In the second, no pair was lethal, so all 12 × 11 × 10 / 6 = 220 triples qualified and 25 broke the company. Each triple tries three leaders, six starts and 4 × 4 offsets measured from that leader. The engine resumes from the last clean 60-day checkpoint and skips duplicate tied schedules only when the swapped actions write to disjoint books or factors.
- Protect used the bakery, one channel and one group per library row. Four choices including omission in each of 14 groups give 4¹⁴ = 268,435,456 possible plans. The algorithm considered 3,746 distinct candidates, including those eliminated early. It returned 11 points from 83.65% to 92.95% survival. Timings include all 13 budget caps and 2,000 paths per full evaluation. After timing, a separate replay of 11 × 2,000 = 22,000 paths recomputed every point without cached paths, fee bounds or pruning.
- The search reuses arrival calendars and paths with identical realized events. For the same company, path and initial payment, `fees.ts` bounds net cash, debt, cuts and grace over a price interval. Uncertain outcomes require direct evaluation. In `fees.test.ts`, 336 survival intervals and 284 failure intervals agreed with 7 × (336 + 284) = 4,340 direct settlements. The other 380 of 1,000 intervals fell back to individual prices. Local search tries known failures first and discards a plan only if winning every remaining path cannot improve any applicable budget.

## Search against exact enumeration

`protect.test.ts` uses seeds 1–30, with 64 paths over 120 days per plan. One group offers two levels, five offer one. Including omission gives 3 × 2⁵ = 96 plans per problem. The search considered 1,695 candidates, including early eliminations. Exact enumeration settled all 30 × 96 = 2,880 plans directly. A separate test enumerated 4,096 and rejected a larger space.

For each seed compare the best affordable survival at each of the 13 caps, including zero. The search matched **386 of 390**. Seed 2 missed at budgets 284 and 568 × 7/12. Seed 12 missed at 481 × 11/12 and 481. Each miss lost one surviving path, a worst gap of **100/64 = 1.5625 percentage points**. The mean across all caps was 4 × 1.5625/390 ≈ **0.0160 points**. These examples give no worst-case guarantee.

## Worker

`worker.test.ts` checked the four operations against their direct calls, buffer detachment, cancellation and reuse after errors. First in-flight progress in the cancellation test came after 57.0 ms. `progress.ts` measured dispatch intervals on a local worker port using the example factory. The measurement covers stress and why at 10,000 requested paths, deterministic reverse and protect at 120 paths. It cannot predict browser suspension or delivery delays.

| Job | Progress messages | Longest gap in ms |
| --- | ---: | ---: |
| stress | 28 | 90.39 |
| why | 28 | 62.72 |
| reverse | 14 | 60.04 |
| protect | 10 | 55.33 |

## Checks with optimizations disabled

For a separate check, an in-memory copy of `reverse.ts` called `createRunner` with baseline reuse disabled and visited even the duplicate tied schedules. Strict deep equality held on 18 exported stress companies and both 20-exposure benchmarks, covering 20 complete results.

An in-memory copy of `protect.ts` kept the same greedy and local moves, used `createSampler` directly for every plan, settled every path at its actual annual cost, and bypassed both fee-range reuse and early elimination. This separate run took 221.5964 s for 3,746 × 2,000 = **7,492,000 simulations**. Node's `assert.deepEqual` confirmed identical complete output from the optimized search, including the levels, costs and survival of all 11 winners. The comparison checks implementation equivalence. Only the smaller problems above were enumerated exhaustively.
