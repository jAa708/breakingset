# A second technical judge: 70 of 100

An AI of another family of models (Codex) in the role of the judge who runs everything, with the rubric of the contest. On 23 December 2026, page 4. It had the public package. It scored first and read the earlier reviews afterwards. It showed that a year «saved» by the credit line could still miss a payday, and that one of the «new» pairs already failed before the line. Both are now tests of the program.
The report is in its words and in its order, and every point is here. What was changed is between [square brackets]. `material/` was its own copy: `material/repository/` is the root of this repository, and `devpost.md`, `video_guion.md` and `galeria.md` were the drafts of the entry form, of the script of the video and of the gallery.
**Where each point was answered:** [README.md](README.md).

---

**70/100.** I would shortlist the engineering demo. I would withhold a prize for demonstrated business impact. The best scene would be a return to the haulier after moving the credit slider. The “saved” company still misses November payroll-day bills and ends December short. Showing that would make this a more useful entry.

## Score locked before consulting the earlier reports

| Criterion | Points | What earned credit and what keeps it from full marks |
|---|---:|---|
| Innovation and originality | 19/25 | The unusual feature is comparing the failure combinations that disappear and appear under a priced intervention, then giving an owner a letter. Reverse stress, cut sets and repair search have precedents even in the entry’s own comparison. The claim to stand apart rests on three untested descriptions. I want a matched task and evidence the AI finds a useful scenario a simple combination search misses. |
| Technical implementation | 18/25 | The daily ledgers, independent numerical check, workers and replayable tests are substantial. A valid owner constraint crashes planning. Date sampling changes which risks the interface attributes to a loan. The bridge is drawn over an existing path. Full marks require preserving the constraint end to end and distinguishing an estimated facility from a verified payment schedule. |
| Impact and usefulness | 12/20 | A profitable firm can miss payroll before collections arrive. The tool makes that problem concrete. There is no observed owner decision, lender offer or validation of the dates, gaps or interventions. The intended audience needs an on-time-payment measure and credible local terms. |
| Integration of AI and responsible use | 10/15 | Quote checking, a direct-model comparison, refusal paths and opt-in counting matter. The strongest model result is for a different reader. Fresh tailored adversity is absent from the default public flow. The local reader still misses high-impact fields. There is no measured decision gain from the ideas. |
| User experience and presentation | 11/15 | The two individual lines beside the joint loss work even on the phone. The dominant success label, conditional debt figure, mismatched AI chart and an unfilmable correction as scripted obscure what the visitor gets. Show the actual post-plan gap and a verified correction in the shipped interface. |
| **Total** | **70/100** | **19 + 18 + 12 + 10 + 11** |

## What I ran

Paths below are relative to `material/repository/` unless indicated. D means `material/devpost.md`, R means `README.md`, V means `material/video_guion.md`, G means `material/galeria.md`. PL, US and EX mean `evidence/private-companies/RESULTS.md`, `evidence/real-engine/RESULTS.md` and `evidence/reader-exam/RESULTS.md`. Numbers after file names are one-based source lines. Screenshots are named separately. Only supplied material was used. A “holds” for a historical result means its published arithmetic and local documentation support it. I did not independently observe training, authorship or the date of a commit.

Windows, Node v26.15.1 and Python 3.11.9. I worked in a disposable copy for builds and tests, excluding the earlier verdicts. The build reads their index (`web/evidence.ts:94–104`), so I returned an empty string from that one section in the copy. The application logic was unchanged. I ran the two examples and company controls with the supplied calculation code. I kept a separate copy for the one-line reserve experiment below.

| Command or procedure | Observed result |
|---|---|
| `node web/build.ts`, then `node web/serve.ts 8130` | Blind build produced 4.47 MB. Server announced loopback. The headless Playwright route in `web/tests/test_page.py:69–76` stopped at driver startup with WinError 5. Escalation requests for Playwright and the Node test runner failed approval. No live clicks or timing claims. I inspected the page code, gallery, architecture image, desktop and phone shots, including the bridge letter and small-reader review. |
| `node --test --test-isolation=none "engine/tests/*.test.ts"` and the same for `core` | Normal test isolation hit spawn EPERM. Engine 153 passed, 0 failed, 1 skipped because the full saved files are absent. Core 116 passed, 0 failed. |
| `node <file>` for every `*.test.ts` in `ai/tests`, `api/tests`, `web/tests` | AI 576 passed, API 31 passed. Web entry 31 and units 15 passed. Both build-wrapper tests stopped at nested Node spawnSync EPERM. This is an environment failure. |
| From `engine-check/`, `python -X utf8 -m unittest discover -s tests -t .`, then `python -X utf8 against.py --cases 600 --seed S` for S = 211 through 216, and `--whole 6 --seed 421` | 214 passed. 6 × 600 = 3,600 daily cases, zero differences above 10⁻⁶. Largest relative gap 2.011 × 10⁻¹³. All six whole cases matched the figures compared. That command explicitly omitted per-path break days, per-path blows and protection results. |
| From `evidence/real-engine/scripts/`, `python -X utf8 -m unittest test_translate test_report` | 18 passed. I did not reconstruct the studies from source accounts. PL:121–127 omits row scores. The archive has no commit history. |
| From `evidence/reader-exam/`, `python -X utf8 exam/check.py`, then `python -X utf8 exam/grade.py --out answers/X` for X = ours, direct, browser | 72 cases including 12 practice, 120 sealed files verified. Saved-answer scores reproduced below. No model inference. The 308,849,921 bytes in `model/src/manifest.js:2` were absent. No external model or external data was contacted. |
| `node core/tools/try.ts data/examples/transport.json data/examples/cleaning.json` (individual calls) and the embedded EXAMPLE module from `docs/check_claims.py:29–55` via `node --input-type=module` | 9,471 and 9,480 through out of 10,000 respectively. Replayed eight judged ideas for the haulier. The reserve variation returned 9,751. I deferred the complete checker and review scripts until after scoring. |
| `node core/tools/try.ts ../../my_companies/FILE.json` separately for each of the three files | All three failed during planning. All three controls with fixed living costs completed. The isolated reserve correction also completed on all three original files. Details below. |

I did not treat the old `docs/tests.txt:1–19,38` as this build’s test run. It records 9,447 through for transport and different suite sizes. The full runner includes the embargoed scripts (`docs/run_tests.py:23–36`). I used individual commands.

## What changes the decision

### A year can be “saved” while wages or other bills go unpaid

A negative closing cash balance means some payment could not be covered after available credit. I counted a shortfall below −10⁻⁹ on any day, using the same tolerance as `engine/src/simulate.ts:413–448`. The product waits for **ten consecutive days**. “No deficit” below means no such negative cash day after management reactions. It still permits postponed tax, equipment and owner pay. There is no claim about which creditor went unpaid.

| Company and tested plan | Through under the ten-day rule, before → after | No deficit, before → after | Saved / lost by the ten-day rule | Saved years still short at least once |
|---|---:|---:|---:|---:|
| Haulier, credit level 3 | 9,471 → 9,652 | 9,110 → 9,444 | 228 / 47 | 76 of 228 |
| Cleaner, baseline only | 9,480 | 8,924 | — | — |
| Bakery, supplier terms 3 | 7,206 → 7,813 | 5,826 → 6,847 | 612 / 5 | 594 of 612 |
| Inn, supplier terms 1 and credit 3 | 1,074 → 8,846 | 0 → 6,990 | 7,772 / 0 | 1,841 of 7,772 |
| Studio, supplier terms 2 and credit 3 | 8,755 → 9,214 | 8,314 → 8,939 | 462 / 3 | 237 of 462 |

These are paired replays of 10,000 paths per company on the unmodified engine, using the original inputs including living costs. The tested plans do not include the failing reserve. For transport, 9,471 − 9,110 = 361 passing years miss a payment. Of the 228 newly passing years, 76/228 = one third still do. Under the stricter rule 465 improve and 131 deteriorate, so 9,110 + 465 − 131 = 9,444. This is a real improvement under either definition. The chart’s “still paying its bills” (`web/src/scope.js:412,582`) is false as a description of the count.

On the exact 1 January sales and fuel pair, credit level 3 leaves **€8,851.32 missing on 26 November, €19,554.46 on 26 December and €8,759.02 on day 365**. There are 11 short days in total, with no ten-day streak. The app normalizes the successful status to null, headlines “gets through” and suppresses the hole in that view (`web/src/core-port.js:93`, `web/src/dials.js:45`, `web/src/blows.js:243,268–272`). The separate CLI remedy that keeps this story funded costs €24,600 for supplier terms and fixed prices. The screenshot `09_same_year_with_the_plan.png` shows a third choice, €7,800. Its positive minimum cannot be used to illustrate the €1,100 step.

### A pair labelled new already failed before the loan

I ran `gridPair` for every eligible unordered pair, then checked every still-negative search result on **365 × 365** starts, stopping only on a failing witness. I used the same `bad` sizes, flat sales, row order on ties and ten-day rule. All singles also survived all 365 starts. There were 17 × 16 / 2 − 2 = 134 eligible pairs. The extra work covered the 134 − 34 = 100 unresolved pairs before the loan and 134 − 13 = 121 after it. This is exhaustive for the defined daily starts at these sizes, not for all severities.

| Calendar | Baseline | After €1,100 step | Shared | Gone | New |
|---|---:|---:|---:|---:|---:|
| 37 dates per shock | 34 | 13 | 7 | 27 | 6 |
| All 365 days | 37 | 15 | 10 | 27 | 5 |

Each line below is a reproducible witness. Arguments are zero-based row and start day for `oneSet` in `core/src/run.ts:740–744`. Replaying each event alone returned −1, the no-failure sentinel. The final day is the start of the ten-day streak.

| State | First row @ day | Second row @ day | Failure |
|---|---|---|---|
| Today | 6 sales fall @ 13 | 12 credit cut @ 120 | 299, 27 October |
| Today | 2 supermarket fails @ 167 | 5 cooperative late @ 210 | 269, 27 September |
| Today | 0 supermarket leaves @ 50 | 5 cooperative late @ 210 | 269, 27 September |
| Credit 3 | 2 supermarket fails @ 7 | 10 cyberattack @ 180 | 269, 27 September |
| Credit 3 | 4 supermarket late @ 239 | 6 sales fall @ 19 | 329, 26 November |

Sales fall plus a cut is already on the post-loan grid. It moves from new to shared. The two missed post-loan pairs were already on the baseline grid. Thus 7 + 1 + 2 = 10 shared, 37 − 10 = 27 gone and 15 − 10 = 5 new. The sensitivity matters precisely because this entry sells the comparison. “At least 34” is true. “Six new ones come with the line itself” goes beyond the evidence.

A different issue affects the prominent “both came in 466” in `05_two_blows.png`. `core/src/run.ts:108,184–198,252–260` uses a mean sales multiplier ≤ .90 plus **any** fuel shock. Of those 466, I found 63 with mean ≤ .66, two with fuel starting on day zero, and none with both of those conditions. They are related paths, not 466 repetitions of the plotted January story. `web/src/blows.js:103–105,182` calls this the most frequent one.

### Three businesses outside the examples

All inputs are invented. They use ordinary positive sales, one supplier, no loans and a nonzero part of the owner’s pay required for living expenses. That last field is documented in `core/src/types.ts:58`. The page asks for the owner’s draw (`web/src/own.js:31–39`, `web/src/company.js:207`). I did not find an equivalent living-cost input in that form. This is a reproduced core/CLI crash. I did not observe a crash in the public form.

| Input under `my_companies/` | Owner pay less protected amount = discretionary monthly pay | Invalid reserve in the original run | Through if the protected amount is set to zero |
|---|---:|---:|---:|
| `bakery_mx.json:49,76` | MXN 15,000 − 12,000 = 3,000 | 3,750 | 8,095 |
| `inn_pt.json:56,83` | EUR 2,200 − 1,500 = 700 | 1,100 | 2,671 |
| `studio_ca.json:56,83` | CAD 5,500 − 4,000 = 1,500 | 2,750 | 8,945 |

`core/src/model.ts:31–35` transfers the protected part to fixed bills. `core/src/run.ts:345` prices offers on the original company. `core/src/protections.ts:84–94` consequently builds some reserves from the gross draw. `engine/src/types.ts:174–177` correctly rejects them with `RangeError: Invalid owner_keeps`. This happens even when the best plan never uses a reserve. The test at `core/tests/version4.test.ts:105–110` checks the average year only.

I reran each file two ways. First I removed `context.owner_needs`, subtracted it from `company.owner_month` and added it to `company.rent_month` in temporary inputs. This preserves the engine’s fixed cash outflow but changes its label. Second, on a separate source copy, I changed only the reserve calculation at `protections.ts:88` to use `room = Math.max(0, c.owner_month - Math.max(0, x.owner_needs ?? 0))` and `month = Math.min(room, round3(l.part * room))`. I ran the original files there. Both approaches gave the same baseline totals in the paired table. The zero-floor runs above are a sensitivity check, never my substitute for an owner who needs to eat.

- **Pan del Arco, Mexico, bakery.** Cash sales and five days of flour cover (`bakery_mx.json:23–43`) make a mill interruption credible. Normal pre-tax earnings check out at 8,200 × 365 × (1 − .24 − .16) − 12 × (79,000 + 28,000 + 17,000 + 15,000) − 36,000 = MXN 91,800. A 28% sales fall leaves roughly MXN 211,000 missing in December. Extending seven-day terms by 30 days releases 8,200 × .24 × 30 = MXN 59,040 once, at a modeled annual cost of 6,800. It buys time. It cannot compensate for lost margin or supply bread without flour. All five single failures remain. I would ask about a backup mill and whether the first will really grant 37 days. The CLI prints no first step.
- **Casa da Duna, Portugal, seasonal inn.** January and February run at a quarter of normal, August at 2.1 times normal (`inn_pt.json:9–23`). A positive annual result, 1,200 × 365 × .76 − 12 × 24,450 − 18,000 = €21,480 before tax, is consistent with a 31 March miss, an April trough of about €12,000 and recovery on 8 June. A €14,000 bridge for 69 days is a reasonable question to take to a lender under the assumed cuts. The €520 step includes a €15,100 line and €672 from seven days of linen terms. The line alone got 8,688 through, terms alone 1,425, together 8,846. The top €6,590 bundle leaves only €2,690 of credit because faster collection also changes borrowing capacity. Only 278 of its 8,128 saved years ended in debt. Calling €2,260 “usually still owed” for that bundle misstates a conditional mean. Check that the agency invoices actually exist before the low season.
- **Lake Pixel Studio, Canada, software.** One client buys 56% and pays after 75 days (`studio_ca.json:23–37`). At steady activity that ties up 2,350 × .56 × 75 = CAD 98,700 versus 48,000 cash. Losing it breaks the business on 29 June and leaves about CAD 178,000 missing by December. That makes sense with fixed staff. The CAD 380 step assumes 15 extra free days from the cloud provider and CAD 63,100 extra credit. In 457 of 462 saved years the business still owes an average CAD 66,200. The facility may buffer a delay. It does little to replace a contract worth 2,350 × .56 × 365 = CAD 480,340 a year. I would separate the collection discussion from the concentration problem.

## Claims against evidence

**Holds** means supported within the specified test. **Partly** marks an omitted condition that matters. **Fails** means the literal claim conflicts with the supplied build or a reproduced result. The form’s optional reader clauses are evaluated conditionally.

| # | Claim and location | Judgment and proof |
|---:|---|---|
| 1 | R:3, D:11,81. Any company, smallest set, cheapest help | **Partly.** Positive sales required (`core/src/run.ts:43`). Triples use a shortlist of 12 (`core/src/sets.ts:233–245`). The plan frontier samples up to 400 failures and 150 near misses (`core/src/plans.ts:96–117`). “Looks for” is defensible. Absolute optimality is not. |
| 2 | D:21, R:25. Own words, file or form, 10,000 daily years | **Partly.** `core/src/run.ts:51–60,113–138` and `engine/src/simulate.ts:413–448` support the default calculation. `web/src/own.js:31–39,132–139,208–218,226–229` falls back to a fixed recording for words without a reader. A recording cannot read my firm. |
| 3 | D:23,25 versus V:18,33. Which example opens first | **Fails in D.** `data/examples/index.json:1–16` opens transport, then cleaning. R:27–33 and V have the right order. |
| 4 | D:23, R:33, V:35. Profitable 95-person cleaner, hospital late, credit cancelled two weeks later | **Holds to rounding.** `data/examples/README.md:17–21`, `cleaning.json:5,10–13,47–62` in the same folder. A deliberately focused pair. 1 to 16 January is 15 days. The first miss is £45,903 on 30 January, worst £63,087.83 on 1 March. |
| 5 | D:23, R:33. Owner unpaid for the rest of the year, back in funds on 2 June | **Partly.** Cuts start **1 March**, not on 30 January. 11 × £5,950 = £65,450 forgone and £19,107 tax still owed. 35 negative days scattered over the period. `data/examples/cleaning.json:87`, `core/src/model.ts:257–269,287–310`, `web/shots/other/bridge_letter.png`. |
| 6 | R:33, V:33–35. Needs a £70,000 bridge for 123 days, letter in two languages | **Partly.** Day 152 − 29 = 123. £63,087.83 × 1.10 = £69,396.61 rounded up to £70,000. `core/src/run.ts:216–225`, `web/src/main.js:301–308`, `web/src/letters.js:26–37`. Letter and sizing hold. Clicking Fill changes the drawing. There is no priced bridge draw and repayment run. |
| 7 | R:27, D:25, V:25. Haulier, 18 staff, ten trucks, €105,000 cash, 95 through per 100, range 87–96 | **Holds.** `data/examples/transport.json:5,41`, `core/src/run.ts:167–181`. 9,471/10,000 = 94.71%. Endpoints vary event frequencies. They are not sampling confidence limits. |
| 8 | D:25, R:27. About half the failures need no shock | **Holds.** Replayed cause split rounds to 51/26/14/9 percent needing zero/one/two/more. Weak random sales can suffice even if steady sales require two shocks. `docs/METHOD.md:25–30,43`, `core/tools/try.ts:16–19`. |
| 9 | V:20,25, R:27. Every single survives, at least 34 pairs fail | **Holds for selected severity and ten-day rule.** 17 × 37 = 629 singles, 134 compatible pairs × 37² = 183,446 pair calendars. I also tried all 365 starts per single. `core/src/sets.ts:29–45,185–208`, `core/tests/version4.test.ts:32–50`. See the wider search above. |
| 10 | R:27, D:25, V:25. Sales −34% plus dearer fuel, 29 June, 29 July, €81,200 | **Holds.** Same day-zero pair. €9,453 first short, first ten-day streak from 29 July, €81,181.67 maximum on 26 December. The 48% input increase is about 26% net after pass-through. `core/src/run.ts:201–213`, `core/src/model.ts:287–306`, `web/shots/05_two_blows.png`. |
| 11 | R:29–31, D:27, V:30. €176,000 extra for €1,100, 228 saved and 47 lost | **Holds under the stated model.** €206,000 − €30,000 = €176,000. 9,471 + 228 − 47 = 9,652. Annual availability charge only, plus 8.5% on draws. Availability assumed immediately despite 45 days to arrange. `core/src/protections.ts:99–110`, `core/src/run.ts:563–571,594–603`. |
| 12 | Same lines. Usually owes €153,000 | **Partly.** 226 of 228 saved paths end drawn. €153,000 is their rounded arithmetic mean. `core/src/run.ts:563–571,600–602` divides by debt-positive saves, while `web/src/protect.js:103` generalizes “usually” even to the inn’s 278/8,128 = 3.4%. |
| 13 | R:30, D:27, V:30. Seven stay, six **new** because of the larger line | **Partly.** Correct on the 37-day grid (`core/tests/version4.test.ts:63–70`). The attribution fails for sales plus bank cut. It was already fatal on days 13 and 120. `core/src/run.ts:575–593` classifies by membership and type, without causal testing. |
| 14 | D:51. Every pair is run on 1,369 dates | **Partly.** Correct for the haulier’s eligible pairs in the final baseline. `core/src/sets.ts:126–130,186–207` excludes incompatible pairs and those with a fatal single, and can stop at first failure. `core/src/run.ts:32–35,268–272` also skips an already failing base. |
| 15 | D:31, R:58. Independent programs give the same daily cash in 3,600 companies and agree on 78 searches | **Partly.** Daily equivalence within tolerance reproduced. Independent authorship cannot be established from a snapshot. `engine-check/README.md:14–18,45` gives 10 seeds × 6 + 18 = 78. I reran six whole cases. The default runner selects just 6 + 18 (`docs/run_tests.py:20,26,31`). This is an engine comparison, not a second implementation of the entire page. |
| 16 | R:60, D:49, V:57. Wage cuts no longer use a future loss | **Holds for the tested paths.** `core/src/model.ts:82–109`, `engine/src/simulate.ts:370–373`, `core/tests/version3.test.ts:38–57`. Four first dates and a second blow 130 days later in each example check earlier cash. |
| 17 | D:50. Hidden sheets were exposed and this was fixed | **Holds for the current tested formats.** `web/src/files.js:142–171`, `web/tests/entry.test.ts:122–144` filter hidden sheets, rows, columns and silent cells and check the outgoing content. The earlier leak is historical. |
| 18 | D:33, R:123. 15 blows, 15 protections, 35,914 sales stretches, seven in ten Texas bars/restaurants | **Holds as an inventory.** JSON lengths 15 and 15. 25,115 + 8,310 + 1,499 + 990 = 35,914 and 25,115/35,914 = 69.93%. `data/README.md:7–9,44–45`, `docs/SOURCES.md:5–24`. Three assumed frequencies understate how many severities and durations also rely on judgment. |
| 19 | R:51. Simulated downside 5.4% versus actual 6.2% in 3,390 businesses | **Partly.** Texas beverage-sales holdout. `evidence/sales/resultados.md:112–117`, `docs/EVIDENCE.md:188–200`. The capped rerun uses 200 neighbors, the page uses 400 (`core/src/sales.ts:9–11`). It is not an international calibration of this configuration. |
| 20 | D:57, R:41–48, V:52. Poland 76 versus 77, “a draw” | **Partly.** PL:11,20–28,78. Full 5,818 include 416 large firms. The 5,402 smaller ones give .760 versus .766, also 76 versus 77 rounded. Full-sample difference −.006, 95% interval [−.031, +.019]. No demonstrated superiority or equivalence. Cash burn .740, cash stock .610, trained formula .801. |
| 21 | D:59, R:41–48, V:52. US listed 76 versus 72, 71, 82 | **Holds for pair ranking.** US:21,26–32. 5,567 annual reports, 2,353 issuers, 107 positive reports. .764 versus .715, .710 and .816. Engine minus Altman interval [.012,.086]. These are rankings of reports with ties counted, not individual bankruptcy probabilities. |
| 22 | D:45,57, R:48. Plans sealed before looking | **Partly.** PL:7–9,121–127 describes a prewritten sentence and a secondary table corrected after inspection. US:8–17 explicitly calls this the fourth look at those outcomes. Predeclaring a rerun is different from a fresh holdout. No Git history here. |
| 23 | R:50, D:61,67. 95.5% did not file, average year as good on listed firms, named scenarios untested | **Holds with scope.** US:27,102,117,174–175. (1,941 − 88)/1,941 = 95.47%. .764 − .767 = −.003 with interval [−.020,.015]. PL:20–21,115 shows a .026 advantage over the average year there. Neither study validates interventions. |
| 24 | D:63, R:78–85. Sealed exam performance | **Holds on saved answers.** EX:3–15 and fresh grading at 2% tolerance. Right / missing / wrong / extra are 596/40/8/25 for checked large, 519/47/81/105 direct, 513/107/25/58 small. Right denominators 644. Output denominators 629, 705 and 596. Disputed responses can count as wrong outside the matched fields (`exam/grade.py:209–238` under EX). |
| 25 | V:42, D:35, R:70. The AI never writes a number | **Partly.** It copies digits and proposes the field and period. Code finds and parses the quote (`model/src/draft.js:112–130`). It can assign the wrong meaning. EX:24 says total sales missing or wrong in 13/55. The adversary explicitly supplies numerical severity and duration. Limit this statement to how reader values enter the draft. |
| 26 | V:38–42. The paper mill was missed and £14,000 can be typed at the warning | **Partly.** `model/recorded/print-shop.json:12–17,173–178` shows the omission. `web/src/review.js:98–105` displays a paragraph, no amount box there. The separate materials question uses a percentage (`web/src/own.js:494,528–541`). |
| 27 | D:35–39, R:71,74, V:45–47. Linked bay closure and reduced supermarket demand judged live, €88,500 answers it | **Partly.** `web/recorded.json:12`, `web/src/ai.worker.js:68–77`, `core/src/port.ts:95–129`. Replay confirmed 45 days and 70% for two months, survives alone, fails with fuel 27 September. €88,500 total prevents the ten-day failure but still leaves up to €4,610 missing (`web/shots/12_a_blow_nobody_listed.png`). |
| 28 | D:35, R:71. No counted AI proposal without acceptance, bounded magnitude | **Holds in the normal workflow.** `ai/src/adversary.ts:98–105,232–260`, `core/src/port.ts:78–84`, `web/src/adversary.js:34,56–61,78–84`, `web/src/main.js:31–34,265–287`. Trial judgment can appear before consent to include it in random years. |
| 29 | R:72. A paragraph cannot know anything of the firm or enter the letter by itself | **Fails literally on knowledge.** Trade, task and language are passed (`web/src/letters.js:49–55`, `web/src/ai.worker.js:79–83`). The separate Add button holds. Filtering is not a guarantee of truth (`docs/RESPONSIBLE_USE.md:61`). |
| 30 | R:17,76, D:39, V:42. No connected large model, local words stay local | **Holds for the configured local path, conditional on deployment.** `web/config.js:6–7`, `model/src/reader-worker.js:45`, `web/src/local.js:10–12`. No model files here. Optional provider mode discloses a destination (`web/src/ai-port.js:31–41`), and links encode the company (`web/src/link.js:80–89,112`). Do not extend the promise to those actions. |
| 31 | D:47,53, R:59, V:55–57. Ten AI reviews, 405 findings, scores 73/66/63 | **Holds as a reported tally.** `docs/EVIDENCE.md:156–177` gives 133 + 55 + 71 + 16 + 21 + 109 = 405. Overlap is explicit. No evidence for 405 unique problems or ten independent human validations. |
| 32 | D:78–83, R:110–119. Distinct combination among closest tools | **Partly.** The author explicitly did not test them. Those links and descriptions establish the scope of the comparison. They do not establish market uniqueness. The supplied material cannot independently substantiate the external bank figures in D:15 and R:21 either. |

<details>
<summary>Reproduction of the two independent checks</summary>

Run these JavaScript blocks separately via `node --input-type=module` on standard input from the repository root. No installs or outputs on disk are needed. The first is my paired audit condensed to the relevant counters, in the order printed. The array counts baseline through, baseline fully funded, plan through, plan fully funded, saved, lost, saved but short, baseline through but ending negative, plan through but ending negative, newly fully funded and newly short. For the cleaner both arms are identical. Debt statistics printed after the array are count and upper middle observed draw among indebted saves. The app reports a mean instead.

```js
import {open} from './core/src/run.ts'
import {loadSales} from './core/src/index.ts'
import {prepare} from './core/src/model.ts'
import {createDraw,throwLuck,bad} from './core/src/draw.ts'
import {offers,copy} from './core/src/protections.ts'
import {accountsOf} from './core/src/complete.ts'
import fs from 'node:fs'
const sales=loadSales(fs.readFileSync('data/sales/library.json','utf8'))
for(let id of ['transport','cleaning','inn_pt','bakery_mx','studio_ca']){
 let {company:c,context:x}=JSON.parse(fs.readFileSync(id.includes('_')?'../../my_companies/'+id+'.json':'data/examples/'+id+'.json'))
 const k=open(c,x,{sales}),state=copy(k.state),levels=offers(k.company,k.context,accountsOf(k.company,k.context)).offers
 let plan=id=='bakery_mx'?[['supplier_terms',3]]:id=='studio_ca'?[['supplier_terms',2],['credit_line',3]]:id=='inn_pt'?[['supplier_terms',1],['credit_line',3]]:id=='cleaning'?[]:[['credit_line',3]]
 for(let [name,i] of plan)console.log(id,levels.find(o=>o.entry.id===name).levels[i-1].apply(state).what)
 const a=prepare(k.state,{keep:true}),b=prepare(state,{keep:true}),luck=throwLuck(k.rows,1,10000),d=createDraw(k.rows,luck),e=createDraw(state.rows,luck),path=new Float64Array(12)
 let n=[0,0,0,0,0,0,0,0,0,0,0],savedDebt=[]
 for(let p=0;p<10000;p++){k.paths.fill(p,path);let v=k.paths.slump(path),w=k.paths.crisisDay(p),u=a.run(d(p,v,w),path),z=b.run(e(p,v,w),path)
 let ok=u.broke===null,next=z.broke===null,pay=u.min_cash>=-1e-9,paid=z.min_cash>=-1e-9
 ;[ok,pay,next,paid,!ok&&next,ok&&!next,!ok&&next&&!paid,ok&&u.cash[364]<-1e-9,next&&z.cash[364]<-1e-9,!pay&&paid,pay&&!paid].forEach((x,i)=>{if(x)n[i]++})
 if(!ok&&next&&z.drawn[364]>1e-6)savedDebt.push(z.drawn[364])
 }
 console.log(id,n,savedDebt.length,savedDebt.sort((a,b)=>a-b)[Math.floor(savedDebt.length/2)])
 if(id=='transport')for(let key of ['sales_fall','input_price:fuel']){let s=a.run([bad(k.rows.find(x=>x.key==key),0)],path.fill(1));console.log(key,s.min_cash,s.min_room,s.short_days)}
}
```

Repeat this second block with `withCredit` set to true. It prints the original grid, extra witnesses and completion count. The row IDs in each pair are in library order. Compare sets ignoring dates. Verify a witness with `oneSet(j.company,j.context,{sales},[{blow:6,day:13},{blow:12,day:120}],[])` imported from `./core/src/run.ts`, replacing the last argument with `[{protection:'credit_line',level:3}]` for the credit arm. Re-run with each event alone.

```js
import fs from 'node:fs'
import {open} from './core/src/run.ts'
import {loadSales} from './core/src/index.ts'
import {prepare} from './core/src/model.ts'
import {bad} from './core/src/draw.ts'
import {offers,copy} from './core/src/protections.ts'
import {accountsOf} from './core/src/complete.ts'
import {gridPair,pairsToTry,single} from './core/src/sets.ts'
const sales=loadSales(fs.readFileSync('data/sales/library.json','utf8'))
const j=JSON.parse(fs.readFileSync('data/examples/transport.json')),k=open(j.company,j.context,{sales}),state=copy(k.state)
const withCredit = false
if(withCredit)offers(k.company,k.context,accountsOf(k.company,k.context)).offers.find(o=>o.entry.id==='credit_line').levels[2].apply(state)
const r=prepare(state,{fixedSales:true}),alone=state.rows.map(b=>single(r,b).alone),neg=[],pos=[]
let days=state.rows.map(b=>Array.from({length:365},(_,d)=>bad(b,d)))
for(let b of state.rows)for(let e of days[b.index])if(r.run([e],state.flat).broke!==null){console.log('single',b.key,e.day);break}
for(const [i,j] of pairsToTry(state,alone)){let a=state.rows[i],b=state.rows[j],c=gridPair(r,a,b);if(c.broke===null)neg.push(c);else pos.push([i,j])}
console.log('grid',JSON.stringify(pos))
let i=0
for(let {a,b} of neg.sort((a,b)=>a.min_room-b.min_room)){
 let found=false
 for(let d=0;d<365&&!found;d++)for(let f=0;f<365;f++){let A=days[a][d],B=days[b][f],y=r.run(d<=f?[A,B]:[B,A],state.flat)
 if(y.broke!==null){console.log('extra',a,b,state.rows[a].key,state.rows[b].key,d,f,y.broke);found=true;break}}
 if(++i%10===0)console.log('done',i)
}
console.log('complete',i)
```

</details>

## Deductions in order of importance

The points above already include these issues. Times are my estimates for each narrow change. A wording fix reduces the risk of misleading a visitor. It cannot produce missing field evidence.

| Priority, severity | Where and why it costs points | Change achievable in under two hours |
|---|---|---|
| 1 · Major | “Still paying” and a green success hide residual shortfalls. The featured credit step itself fails to fund bills. See the paired table, `scope.js:412`, `blows.js:243,271`, `dials.js:45` under `web/src`. | 75 min. Use “avoids 10 consecutive days short”, show remaining maximum and first missed payment before the success branch, retain the deficit trace. Add a regression for the November miss. Say the remaining amount in V:30. |
| 2 · Major | The larger line gets blamed for a risk that existed before. The per-pair grid and the early result are combined by replacement (`core/src/sets.ts:210–214`). D:27, R:30, V:30 overstate the difference. | 60 min. Say “newly found on this grid”, publish the wider comparison and add the five witnesses to the tests. Use identical supplementary dates on both sides. Do not silently substitute 37/15 for what the live grid displays. |
| 3 · Major | The owner floor breaks all three full runs. Ignoring it inflates inn survival from 1,074 to 2,671. `core/src/protections.ts:88`, `web/src/own.js:31–39`. | 60–90 min. Use discretionary draw for both reserve percentage and cap as tried above. Test zero, part and full floor through planning. Add the floor to the form or warn that all owner pay may stop. |
| 4 · Major | The studies test ordering, while the product sells named causes and interventions. PL:83,87 shows .626 versus .688 Altman among firms surviving the ordinary year, a particularly relevant group. D:61,73–74 acknowledges no users. | 45 min. Put that subgroup and the untested outputs beside the main comparison. Supply one hand-balanced invoice/payroll calendar with a signed-off check only if someone actually performs it. A real owner pilot remains outstanding. |
| 5 · Major | Default custom-company AI is conditional on a separate large download and hardware. The impressive adversary and paragraph use recordings for examples. `web/config.js:6–7`, `model/MODEL_CARD.md:34–39`, `web/src/ai.worker.js:68–83`. | 45 min. Mark each door “local”, “recorded example” or “bring a model” before entry. State download and GPU needs. If unpublished, remove the unconditional own-words offer as well as the marked sentences. |
| 6 · Medium | The loading-bay story’s “answer” has a residual deficit. The cleaning bridge assumes unchanged cuts and no financing feedback. See claims 6 and 27. | 30 min. Put “estimated capacity assuming the same cuts, before fees and interest” on the bridge display. Change R:74 and D:37 to say how much remains unpaid and which rule is met. |
| 7 · Medium | The slider mixes a first-year cost objective, debt, owner savings and a separate story remedy. `web/src/protect.js:98` says nothing on the list gets more years through. Yet `docs/METHOD.md:53,69` admits a heuristic. I verified 9,751 − 9,705 = 46 more by adding reserve level 3, which also requires more cash. | 45 min. Use “best found within this budget”. Label the objectives “pay every bill in this story” and “reduce long shortfalls across years”. Put the 45-day lead time, drawn interest and debt frequency by the offer. Never imply the extra reserve was free or at equal budget. |
| 8 · Medium | `web/src/protect.js:103` and `main.js:545` assert “usually” on any positive conditional mean. The inn disproves it. `core/src/run.ts:590–592` also groups rate-rise pairs with cancellations. | 25 min. Use “mean owed among X of Y saved years ending drawn”. Label rates separately and describe associations. |
| 9 · Medium | Sales and fuel co-occurrence is easily read as the frequency of the exact narrated shock. The large headline uses a single assumed mix of risks. `web/src/blows.js:105,182`, `data/blows.json:3`, `docs/SOURCES.md:7–24`. | 25 min. Label the 466 as any fuel increase with mean sales at least 10% below normal. Label the range as a low/high frequency scenario. Distinguish assumptions on size and duration from measured frequencies. |
| 10 · Medium | The international pitch spans unlike trades. Texas beverage paths dominate and the sales test differs from the page. Term extensions free cash on day zero (`core/src/protections.ts:142–149`). Actual receivables, dates, prices, VAT and bank conditions can dominate. | 40 min. Show the neighbor-count mismatch and geographical mix in the assumptions panel. Ask the visitor to verify payment days and loan availability before copying a letter. Mention the annual cost of the €1,100 line is higher when drawn. |
| 11 · Medium | Step 5 puts 5,818 under “Small and medium companies”, and 2,353 above bins summing to 5,567. It says credit shocks were untested even though US:175 reports limited exposure. `web/src/proof.js:9–14,35,68–70`, `10_how_right_is_it.png`. | 30 min. Use “mostly small or medium” and “5,567 reports from 2,353 issuers”. Replace “a draw” with “no clear difference”. Say drawn credit was available for only 7% of US reports. |
| 12 · Medium | `web/src/own.js:51,139,144,175` keeps a blanket nothing-sent header in the optional provider flow and invites “any language”. `doors.js:20` assigns questions and letters to AI. R:72 denies even sector knowledge. | 30 min. Generate the header per active mode, state the six tested languages and ask for review of period and field alongside the highlighted digits. Credit code for questions and letters. Keep the existing destination preview. |
| 13 · Medium | G:12,18 requests the premises and supermarket idea. V:45–47 adds fuel. Shot 12 plots the forty customers plus workshop failure. Both stories happen to say 27 September. `web/src/adversary.js:40–60` separates the set selectors from the ideas. | 30 min. Select the matching set and expand its two effects before filming. Retake the gallery image with the actual graph labels and show the remaining €4,610. |
| 14 · Medium | Shot 11 has the older “How right is it” navigation and a percentage question. The paper warning is text. V:38–42 risks showing an edit the visitor cannot make there. The old shot alone cannot establish which model supplied it. | 30 min. Retake the real review panel with the local or clearly recorded run. Show the missed line and stop there, or show the later correction in its true units. Never enter 14,000 into a percent box. |
| 15 · Medium | D:76–83, R:108–119 compare only descriptions. No controlled test of the adversary against manual combinations. Model results on synthetic reader cases do not measure that. | 60 min. Show the best fixed-list story beside the extra linked event, the two separate effects and what remains unpaid. Say which possibility the predefined entries could not express. Claim a distinctive workflow within the reviewed set. |
| 16 · Minor | R:104 says every test. `docs/run_tests.py:1–5,20–36` makes browser tests optional and samples whole-search seeds. The archived test transcript is stale. | 20 min. Label that transcript historical and provide commands for `--page` and all 78 cases. Publish fresh summaries only after completion. |
| 17 · Minor | D:23–25 reverses the examples. V:50–57 asks viewers to digest two rulers and then AI-review counts in rapid succession. G:6–13 and `how-it-is-made.png` require close reading. The diagram’s “every bill paid on its day” contradicts the shortfalls. | 35 min. Follow tab order. Change the diagram to “bills fall due on scheduled days”. Crop the pair chart for the thumbnail. Use the review-count time to show a post-plan miss, keeping the audit trail in the repository. |

## Is AI needed?

No for the central calculation. The form, labelled file rows, assumptions, sensitivity questions, seeded paths, pair search, plan comparison, bridge size, letters, sharing and print can run without a model. See `web/src/own.js:308–345,497–505`, `core/src/run.ts:706–758` and `web/src/letters.js:26–35`. A saved proposal also replays without inference. The most striking demonstration of the engine survives removal of every model.

Yes for the implemented free-text mapping and generation of **fresh** business-specific stories or optional prose. The linked idea uses the engine’s existing primitives. AI supplies a plausible connection, target, duration and size. An engine can reject or price it, but cannot establish the causal story’s truth. A human can also specify the scenario. A checked large model gained 596 − 519 = 77 correct fields on 644 over direct prompting. That supports the constrained reader pipeline. It does not measure the value of the small model against a form or of the adversary against a human. The small model missed four of 15 contradictions. Of its 58 extra fields, 32 reflect name matching (EX:11–24). Calling all 58 invented amounts would itself exaggerate.

## Strongest objection in the final discussion

**Would you show an owner a green “gets through” after the very loan you feature still leaves €19,554 missing on a payday?** The engine already knows the shortfall. The ten-day rule can be useful, but presenting that rule as payment capacity changes the decision. Neither the bankruptcy ranking nor agreement between two implementations answers this objection. Show both outcomes on the same screen and make the funding gap the first one.

## Earlier verdicts checked after scoring

**The score stands at 70.** I finished the report and fixed the points before opening `evidence/reviews/`. In this section only, short report names and bare `README.md` references refer to that directory. R still means the project README. I grouped repeated objections by the decision they affect. The archive counts add up to 64 + 39 + 30 + 55 + 71 + 16 + 21 + 35 + 37 + 37 = 405 entries. The overlap, common model family of six readers and the visitors’ prior exposure to a line of project notes are disclosed (`README.md:7–28`). The three scores measure earlier versions. This exercise supplies no observed customer use.

### Checks that change the reading of the old reports

- **Build and study identity now hold.** I restored the full review directory and original evidence builder in the test copy. `node web/build.ts` produced 4.47 MB. With `node web/serve.ts 8130`, local GETs for `/`, `/app/main.js` and `/evidence.html` returned 200. The reader asset `/breakingset-reader/config.json.gz` returned 404 as expected without its separate files. Repeating the build with the directories listed in `web/tests/build.test.ts:21–25` and no `model/` gave 3.73 MB, `READING = null`, evidence present and no reader directory. I would retire T1 for this package. I also independently followed `evidence/real-engine/scripts/run.ts:15–20`, hashing each sorted relative name followed by its file bytes with CRLF converted to LF. The digest `74fd98eba7a1e74e0b256e1916b288cd5548b99c1ea079c983bdf215a3f6288a` matches US:203 and PL:122 exactly. T4’s code mismatch is gone. This checks the specified source and data files. It cannot recover withheld company scores, prove the dates of the plans or attest to the web interface.
- **Publication check passes within its scope.** From the supplied repository, `python -X utf8 docs/check_claims.py ..` reported seven texts, 762/762 figure matches, 24 quoted tests found, four unused claim patterns and zero problems. An earlier run on the stripped copy flagged the omitted shot 05, which exists in the original. A matched phrase does not settle meaning, population or causality. The checker’s text list (`docs/check_claims.py:17`) excludes the review index. That index links to an absent `../../CHANGES_V4.md` at line 69. **Minor.** Point directly to the three component reviews or include the file before release.
- **Regression count holds.** I ran `node <file>` separately on each of the 50 numbered `repro/*.mjs` files. All exited zero. Forty-nine executed their checks. In 18 the adapter registers a skip and the old assertion never runs (`repro/helpers.mjs:37–42`, `repro/18-adviser.mjs:3–5`). The model summary was removed. The replacement tests passed. The single-process `--test-isolation=none` workaround stalled and I stopped it. Keep one process per file. I cannot check whether the assertions are unchanged from the original review without its source history.
- **Suite cross-check.** Running each suite with `node --test --test-isolation=none` confirmed 153 engine passes and one skip, 116 core, 576 AI and 31 API passes. I corrected my initial AI tally of 570 after separating two logs named `findings-v3.test.ts` (AI 14, API 8, so 570 − 8 + 14 = 576). No points changed. In shared-process mode web returned 25 passes and 23 failures. Two were the blocked child builds. The other 21 disappeared with separate files. The suites install different global document doubles (`web/tests/entry.test.ts:18–42`, `web/tests/units.test.ts:10–13`). I would count the isolated results above and leave live browser behavior unverified.

### Which objections survive

| Earlier reader and source lines | Decision on the current answer |
|---|---|
| Stranger, `stranger.md:67–83,176–194` | **Partial, medium.** The explanation of steady versus variable sales and removal of a borrowed “reserve” answer K1 and the particular K3–4 example (`web/REVIEW.md:48–52`). K2’s question about the real bill survives. The new first-year price is a fee, the debt statistic is conditional and the inn shows why “usually” can be false. I would retire the unfinished-chart allegation on the old still alone. |
| Finance director, `finance-director.md:77–105,113–118,135–145` | **Still material, major.** The cleaner’s dates, bridge amount and letter answer the request for a concrete funding conversation. No bank offer or repayment test follows. The director’s 32, 33, 38 and 39 are expressly left open (`README.md:110–111`). Covenants, scattered small defaults and uneven paydays could decide a marginal case. The owner-floor crash makes the suggested management response particularly important. |
| Auditor, `auditor.md:16–20,60–76,138–148,182–186` | **Original engine objection resolved, population and interpretation still medium.** There is now a daily-engine study matching the supplied calculation, plus a sales study. The 200 versus 400 neighbor distinction, filing versus company denominators and thin information on drawn lines still matter. See claims above and `web/src/proof.js:9–14,35`. A rank across companies does not calibrate this owner’s percentage. |
| First code review, `code.md:16–20,36–39,60–75,100–111` | **Mixed.** For M12 the stock example can travel by ID (`web/src/link.js:78–89,114`, `web/src/main.js:626`). The plan now replays years and reports losses. M06 and M23 survive as limits on optimality and tested dates (`core/REVIEW.md:12–14,20–24`). The old loan and letter examples should not be presented as current reproductions. The new daily witnesses establish the separate calendar problem. |
| Second code review, `code-2.md:107–111,143–147,263–267,373–377` | **Specific regressions pass, two major consequences survive.** Test 12 checks the first deficit amount. It cannot detect the later display dropping the hole. Test 38 accepts alternatives including removal of an absolute phrase. It cannot certify pair coverage (`repro/12-grace.mjs:3–5`, `repro/38-grid.mjs:6–8`). Finding 56 remains true by design. `api/README.md:23` now correctly limits the burst control to one instance. |
| Judge in a hurry, `judge-in-a-hurry.md:34–49` | **Partial.** P9 and P11 have methods and denominators now. P13’s missing image has a real bridge-letter replacement. P1 still costs impact. The comparison table answers the request for named alternatives, but cannot demonstrate a win on the same task. P3 and P16 are improved by a labelled recording and still frames. The correction in shot 11 and the chart in shot 12 remain unverified or mismatched. |
| Technical judge, `technical-judge.md:123–153` | **T1 and T4 closed as above. T5 closed for automatic insertion.** `web/src/letters.js:27–35,43–55` starts with code-written text and requires a click to insert a suggestion. T8’s customer-specific terms have a passing core test. T11–12 have an ID route and a warning before copying custom figures (`web/src/main.js:570–575`, `web/src/report.js:131`). T15 has a code response (`web/REVIEW.md:227`). T2–3, T6–7, T9–10, T13–14 and T16–21 retain the qualifications in the claims and deductions above. The most consequential are listed below. |
| Visiting judge, `visitors.md:19–39,55–59,81–87` | **Partial, medium.** J21’s arithmetic now reconciles, 228 − 47 = 181. J1–3 depend on a separate deployment and a different reader from the 596/644 result. J8’s timing assumption is visible in the app. J34’s request for a local price remains open even in the response (`web/REVIEW.md:278`). |
| Workshop owner, `visitors.md:123–145,151–161,173–195` | **Partial, medium.** O1 and O5 have plausible code fixes in `web/src/main.js:622` and `web/src/own.js:46–51`. I could not certify phone reflow. O3 and O17 survive in the debt wording. O2 and O26 remain different experiences for someone typing a new company and someone watching a saved one. A phone screenshot cannot establish successful inference. |
| Accountant, `visitors.md:240–270,278–290` | **Partial, major.** A4 and A6 now have separate dates and deferred bills on the losing path. A5 still matters for the 466 co-occurrences. A11–12 now disclose losses but leave the cost and debt qualifications above. A20–22 get a separate bridge and another lender. The bridge’s effect on fees, interest, cuts and repayment is still untested. |

### Answers I would challenge in the room

1. **“Two dates everywhere” fails on a passing plan.** `web/REVIEW.md:237` and `core/REVIEW.md:99–100,115–116` describe a real improvement. The post-plan branch at `web/src/blows.js:243,271` can say the company had nothing left and discard the hole even when it went deeply negative. The program does not allocate missed payments to individual creditors. Show both dates when applicable, and always show the first shortfall even if the second date never arrives.
2. **“Every date” and the cause of the new pairs still overreach.** `core/REVIEW.md:97–98` correctly describes a 37 × 37 grid. `web/src/blows.js:35`, `web/src/main.js:552` and `web/src/protect.js:105` say “every date” during progress. Change all three to “37 start dates per shock”. The five daily witnesses above show exactly why. The earlier 30-to-9 criticism has been answered only on the specified grid.
3. **The five items are not together in all three texts.** The reply at `README.md:87` holds for the main project README and the app’s timing note (`core/src/run.ts:594–595`, `web/src/protect.js:105–107`). D:27 and V:28–30 omit the 45-day wait. V could show it if the shot is legible. The loan works from day one in the replay. A lead-time warning does not implement a delayed draw.
4. **The answer on AI is inconsistent across doors.** `ai/REVIEW.md:49–51` accurately transfers question wording and letters to code. `web/src/doors.js:20` still credits AI with both. The model may see the sector when suggesting a paragraph. The blanket privacy header also survives provider selection. The local path and a technical user’s connected path need separate promises.
5. **The release record was not refreshed as claimed.** The last half of `README.md:93` fails against `docs/tests.txt:1–3,15–20,38`. It says Page 2.1, 9,447 successful years and 58 core tests. I obtained 9,471 and 116. Keep the old record dated as history. Give the current command, result and explicit skips alongside it.

I would spend the remaining demonstration time on the first two objections. Both can be shown with the featured company, both affect the decision to borrow, and neither requires trusting an older judge.
