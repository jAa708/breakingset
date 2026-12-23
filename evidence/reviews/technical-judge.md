# A technical judge: 66 of 100

An AI of another family of models (Codex) in the role of the judge who runs everything, with the rubric of the contest. On 23 December 2026, page 3. It had the public package, built it, ran the tests, wrote three companies of its own and a wider search. The four pairs that it found and the program did not are now a test of the program.
The report is in its words and in its order, and every point is here. What was changed is between [square brackets]. `material/` was its own copy: `material/repository/` is the root of this repository, and `devpost.md`, `video_guion.md` and `galeria.md` were the drafts of the entry form, of the script of the video and of the gallery.
**Where each point was answered:** [README.md](README.md).

---

**66/100. Hold the release for a clean build and correct the central comparison before recording.** The £62,000 bridge and the July cash shortfall are reproducible scenarios. The sentence “9 of those 30 pairs” is false even under the program's own search. Five of the nine are new. A wider search on the program's own dates also finds failures behind cells marked “gets through both.”

## Scorecard

| Criterion | Points | Judgment and what would earn the rest |
|---|---:|---|
| Innovation and originality | 19/25 | The useful invention is the workflow from an owner’s description to a pair, a calendar, a priced intervention and the same year replayed. Reverse stress and minimal cut sets are acknowledged prior art. The closest bank tool already pairs shock search with repair. Show the actual comparison set and an owner task where the paired search changes the decision. |
| Technical implementation | 15/25 | Two implementations, reproducible shocks, counterfactual replays and unusually serious regression testing earn substantial credit. The delivered build fails. Search misses become categorical answers, and the plan comparison confuses counts with identities. A clean export, truthful cell states and tests of the advice across dates would recover most of the loss. |
| Impact and usefulness | 12/20 | The working-capital question is real. It is useful to distinguish a temporary hole from a persistent loss. Evidence stops before the owner's actual decision. The data do not establish private-firm performance, affordable credit, time to implement or avoided shortfalls. Show a closed case and what an owner or accountant actually changed. |
| Integration of AI and responsible use | 9/15 | The reader comparison and local numerical checks are substantive. New visitors cannot try the advertised reading without connecting a model, the interviewer is hardwired to templates, and a bank pledge passed the checks. Earn the rest with a reproducible personal-input route, honest denominators, and a controlled letter workflow. |
| User experience and presentation | 11/15 | The two single traces against the joint trace make the opening legible, including on the supplied phone image. The crowded plan view, hidden timing assumptions, broken remedy route and discrepancies between the film and the default experience cost points. Show the decisions and their limits on the same screen. |
| **Total** | **66/100** | **19 + 15 + 12 + 9 + 11** |

Scores are my judgment on the supplied snapshot. I did not assume the placeholders were broken public links. I have no evidence of a deployed build or a finished video.

## What I ran

Paths below start at `material/repository/` unless stated otherwise. I used Node v26.15.1 and Python 3.11.9, with a disposable copy inside the assignment folder for generated files. No installs, uploads, external model calls or visible windows. I used the command list in `docs/run_tests.py:19–36` in batches, preserving the submitted `docs/tests.txt`. The following records the actual checks, including exceptions.

| Command or batch | Observed result |
|---|---|
| `node web/build.ts` | **Failed** with `ERR_MODULE_NOT_FOUND` for `model/src/texts.js`. No `model/` directory. Both model settings were empty. |
| Diagnostic copy only, `node web/judge-build.ts`, then `node web/serve.ts 8130` | I removed the static import and replaced line 81 with `if (config.READER_FILES) checkReader(F, (await import('../model/src/texts.js')).SAY)`. Built 3.50 MB. Local GETs of /, app/main.js, data/recorded.json, evidence.html and sw.js all returned 200. This tests static delivery only. |
| `PAGE=http://127.0.0.1:8130/` in the environment, `python -X utf8 web/tests/test_page.py "route 1440"` | Playwright stopped with Windows error 5 creating its pipe. Automatic approval review failed on the retry without further explanation. I inspected the page code, the supplied desktop and phone images, the gallery, the diagram and the script. I cannot certify interactions, browser speed, offline operation or print output. |
| `node --test` with each suite's files | The sandbox denied child creation with `spawn EPERM` and automatic approval review also failed on that retry without further explanation. With `--test-isolation=none`, 21 of 46 web checks failed in the shared process. I reran **each file separately** with `node <file>` to restore process isolation. Counts below are per-file results. |
| Each `*.test.ts` under engine/tests, core/tests, ai/tests, api/tests and web/tests | Engine 153/154, core 97/97, AI 602/602, API 32/32, web 46/46. 930 passed, zero failed, one engine test skipped for missing full comparison fixtures (`engine/tests/cross.test.ts:394`). |
| `node --test --test-isolation=none "evidence/reviews/repro/[0-9]*.mjs"` (files expanded) | 50/50 passed. Each script also exited cleanly in a fresh Node process. |
| From engine-check, `python -X utf8 -m unittest discover -s tests -t .` | 214 passed. |
| There, `python -X utf8 against.py --cases 600 --seed S` for 211 through 216, then `--odd 2000` for 311 through 316 | 6 × 600 = 3,600 daily comparisons, none over 1e-6, largest relative difference 2.011e-13. Of 6 × 2,000 boundary cases, both accepted 512 + 523 + 531 + 527 + 522 + 513 = 3,128 and refused 8,872. No disagreement. |
| There, `python -X utf8 against.py --whole 6 --seed S` for 401, 403, 411, 412, 413, 415, 421–424. From root, `node engine/cli.ts --random-stress 6 S` for 31–33, then in engine-check `python -X utf8 cli.py --compare-stress ../engine/tests/cross/ts_stress_S.json` | 10 × 6 + 3 × 6 = 78 cases. Zero mismatches across 58,570 comparisons, including 1,532 shock entries, 734 pairs, 1,599 triples and 92 plan costs. First 60 omit the two path-level comparisons and protection, last 18 omit `exact`. |
| `node core/tools/cross_export.ts <local-json>` then `python -X utf8 core/tests/cross_check.py <same-json>` | On 6 × 60 = 360 example years, 77 failed and the largest daily relative difference was 5.6e-12. Largest gap in years through at the same spend was 0.0 points. |
| From evidence/real-engine/scripts, `python -X utf8 -m unittest test_translate test_report` | 18 passed. I also ran `node run.ts <sample.ndjson> <out.ndjson>` on the two demos and my three companies, then `node same_as_page.ts <sample.ndjson> 5`. All five matched the page function on the latter's 2,000-year check. I repeated the fingerprint on the original with `--limit 0`. See finding 4. |
| From evidence/reader-exam, `python -X utf8 exam/check.py`, then `python -X utf8 exam/grade.py --out answers/X` for ours, direct, browser | 60 sealed + 12 development cases passed structure checks, 120 sealed files verified. Regraded saved outputs, with the 2% tolerance of `evidence/reader-exam/exam/grade.py:21,170,253–256`. See the table below. No fresh inference or training. |
| `python -X utf8 docs/check_claims.py ../../material` | Seven texts, 667/667 figure matches, 20 named tests found, zero flags. I also ran its `EXAMPLE` block separately and replayed the saved transport proposals through `adversary`, `toExtraBlows`, `oneBlow` and `runNow`. Eight judged, 16 refused, two surfaced in four rounds. |
| `node core/tools/try.ts data/examples/transport.json` and the same for `cleaning.json` | The companies got through 9,442 and 9,480 of 10,000 years, respectively. About 9.9 and 9.8 seconds respectively for all parts while other tests ran. These are CLI timings. The three additional inputs and command appear below. |

The claims checker is a consistency check. `docs/check_claims.py:97–117,130–136` accepts PART entries without opening a proof, matches expressions against other text and checks for FAIL in a log. For example, `docs/claims.json:13,16,89` backs 10,000 with a button label, the 15-tool survey with its own assertion, and running time with a category. It never tested the clean build or the identity of the remaining pairs.

### Reader exam, with the denominators restored

| Saved run | Correct / expected | Wrong / submitted | Extra / submitted | Missing expected fields | Contradictions noticed |
|---|---:|---:|---:|---:|---:|
| Large model plus verification | 596/644 = 92.5% | 8/629 = 1.3% | 25/629 = 4.0% | 644 − 604 = 40 | 15/15 |
| Same model directly | 519/644 = 80.6% | 81/705 = 11.5% | 105/705 = 14.9% | 644 − 597 = 47 | 8/15 |
| Small browser reader | 513/644 = 79.7% | 25/596 = 4.2% | 58/596 = 9.7% | 644 − 537 = 107 | 11/15 |

Sources are `evidence/reader-exam/grade_{ours,direct,browser}.txt:1–4` and `evidence/reader-exam/RESULTS.md:3–26`. “Extra” means absent from the key at that location. Some reflect different name splits. The grader adds attempted resolutions of disputed values to wrong answers, so missing uses the matched count (`evidence/reader-exam/exam/grade.py:225–239`). The large reader has (8 + 25)/629 = **5.2%** of submissions wrong or extra. The page also runs a later filter, yielding 595/644, 8 wrong and 23 extra on saved material. That filter postdates the exam. The comparison supports the whole pipeline on invented examples, including a possible retry (`ai/src/reader.ts:54–71`). It does not isolate the effect of one prompting technique.


## The comparison that changes the verdict

I reproduced the haulier in two ways. First I read the actual plan objects from `runNow`. Then I kept the same normal sales, shock sizes, rules and plans, and allowed both start dates to vary independently across the 37 dates already in the code. I stopped at the first failure for each compatible pair. The appendix gives runnable code. No single broke the company on that grid at any of the five budgets I checked. **Two is a defensible minimum here. The list of pairs is incomplete.** The size qualification matters. The same CLI output says a sales fall of 42% alone suffices. In the random simulation, 54% of failed years needed no listed shock. A manager should see those two facts beside the opening pair (`docs/METHOD.md:41–45`, `core/tools/try.ts:11`).

| First-year price | Page search | From original 30 | Newly found vs original 30 | Wider grid | Years back | Years lost | Through / 10,000 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| €0 | 30 | 30 | 0 | 34 | 0 | 0 | 9,442 |
| €360 | 16 | 13 | 3 | 22 | 150 | 18 | 9,574 |
| €710 | 13 | 8 | 5 | 17 | 196 | 52 | 9,586 |
| €1,100 | 9 | 4 | 5 | 13 | 226 | 47 | 9,621 |
| €3,700 | 7 | 4 | 3 | 12 | 278 | 38 | 9,682 |

“From original 30” and “Newly found” split the page count only. Use `runNow(j.company,j.context,{sales}).plans.plans.map(p=>[p.money,p.pairs_left.length,p.pairs_new.length,p.back,p.lost,p.got_through])` with the appendix's inputs and `runNow` from `core/src/run.ts`. Subtract new from total for old. Add back and subtract lost from 9,442 for the last column. On the wider grid **seven** of the original 30 can still fail at €1,100 and **eight** at €3,700. The more expensive plan leaves one more of the original set exposed on this grid.

At €1,100 the five new results all pair a credit cut with something else. Those partners are a supermarket default, cooperative default, sales decline, workshop failure and fuel increase. The first three remain new at €3,700. These are changes in search results. The search alone cannot prove each new failure was caused by the price. The €1,100 is a fee for another €176,000 of capacity (€206,000 total), with 8.5% on use. Among 226 rescued paths, 223 end in debt averaging €153,000 **among those owing**. The net benefit is 226 − 47 = 179 years, or 1.79 percentage points. See `core/src/protections.ts:93–104`, `core/src/run.ts:462–487` and the CLI output.

Four missed cases before protection follow. Day 0 is 1 January. Each shock alone survives. These examples falsify the reassuring cell labels without changing the model.

| First shock | Day | Second shock | Day | Failure starts |
|---|---:|---|---:|---:|
| Supermarket leaves | 15 | Fuel rises | 59 | 329 |
| Supermarket leaves | 0 | Cyberattack | 150 | 209 |
| Supermarket leaves | 0 | Premises close | 105 | 209 |
| Cooperative leaves | 15 | Supermarket pays late | 179 | 209 |

The grid establishes lower bounds under fixed assumptions. It still leaves most of the 365 × 365 calendars, alternative sizes and different sales paths untested. The agreement of the two engines cannot settle this question. The page chooses which inputs to try.

## Statements against evidence

D = `material/devpost.md`, R = `material/repository/README.md`, V = `material/video_guion.md`. Line numbers refer to this export. “Holds” for a published statistic means the supplied evidence supports the stated comparison within its population. I did not reconstruct private scores, consult outside sources or verify authors' independence.

| Statement and location | Verdict | Evidence and boundary |
|---|---|---|
| D:15, R:21 · 32 banks, $708bn, half at 27 days | Holds in part | `docs/SOURCES.md:584–585` records both, with 597,000 businesses observed in 2015. Recency and “latest” cannot be established from this folder. |
| D:17, R:23,98–104 · distinctive among 15 closest tools | Holds in part | Three comparisons are named. R:101 describes an analogous search and repair for banks. `docs/claims.json:16` repeats the assertion. I found no auditable list of 15 or test of paid products. |
| D:11,21, R:3, V:63 · seeks the smallest failure and cheapest protection | Holds in part | `core/src/sets.ts:81–96,136–151,175–208`, `docs/METHOD.md:36–45,53–66`. A bounded search. The slider uses up to 400 failed and 150 close years before rescoring. A documented alternative saves another 42 years. The exhaustive 729-plan comparison concerns another search. |
| D:21, R:27, V:39–43 · describe your own business in words | Holds in part | `web/config.js:6–7`, `web/src/own.js:39,54–70,105–110,134–155`, `web/tests/real_model.py:16,23–26`. Form works without inference. The words demonstration needs a model and the test also fills the name. Picture 11 shows the quote for half, alongside estimated fields absent from V:41. |
| R:17,80,89–92, V:9 · build, run locally in seconds with nothing to install | Does not hold | `web/build.ts:11,79–81` fails before checking configuration. No reader source in the export. Browser timing remains open. |
| D:23, R:29, V:21,26,31 · 94/100, range 86–96, survives each single | Holds | CLI gives 9,442/10,000 = 94.42%. The range changes frequency assumptions. It is a sensitivity range. 17 rows × 37 dates = 629 single trials at the selected sizes. `docs/METHOD.md:36–43`, `core/src/sets.ts:27–33`. |
| R:29 · fuel gets 26% dearer | Holds in part | `core/src/story.ts:22,61` and the transport trace. About 48% gross, 47% passed on, roughly 48% × 53% ≈ 25.4% retained (25.525% before rounding the inputs). The sales fall is 34.159%, displayed as 34%. |
| D:23, R:29,37, V:26,71 · 29 July, up to €81,200, no recovery | Holds | Under the ten-day definition. Day 209 starts the qualifying spell. €81,181.67 on 26 December rounds to €81,200. Already €9,453 short on 29 June for a shorter spell. `engine/src/simulate.ts:438–444`, `core/src/story.ts:121–139`. |
| D:49, R:29, V:26 · 30 pairs | Holds in part | 30 found with refinement after 25 initially, per `docs/METHOD.md:37–45`. Four more witnesses above. `docs/how-it-is-made.svg:40–45` overstates coverage of worst days. |
| R:31 · €1,100 leaves nine of those 30 | Does not hold | 9 − 5 = 4 identified survivors in the shipped search. `core/src/run.ts:476–487` already computes the distinction. |
| D:23, R:32–33, V:29–31 · counts fall to nine and seven, nearly all rescued years owe about €150k | Holds in part | Totals reproduce for the search. 223/226 = 98.7% at €1,100, €153k mean. The €3,700 step includes seven days more supplier credit. See plan table and `core/src/run.ts:468–473`. |
| D:25, R:35, V:34–36 · a profitable cleaner needs a £62,000 bridge | Holds in part | `data/examples/cleaning.json:10–13`, `core/tools/try.ts:5–6`, `core/src/run.ts:197–203,402–413`. £83,358.75 normal pre-tax profit. The featured 47-day delay plus cancellation is selected in advance. Short spells of 10 + 7 + 5 + 3 = 25 days. £56,338.08 peak × 1.10 = £61,971.89 rounded up to £62,000. 1 March to recovery on 2 June spans 93 days. A financing estimate only. |
| D:29, R:53, V:58 · two programs agree on 3,600 daily cases and 78 searches | Holds | Repeated within tolerance and for compared outputs as itemized above. `engine-check/README.md:14–18,45`, `docs/run_tests.py:29–32`. Independence of authors cannot be inferred from agreement. |
| D:31, R:108 · sources and assumptions for 15 blows and 15 protections | Holds in part | The two data catalogues have 15 entries each. Three assumed annual rates in `data/blows.json:502,892,1466`. Dependence and prices also need judgment. See `docs/SOURCES.md:7,255` and R:108 on US/UK costs. A source can describe a proxy. |
| D:31 · every simulated year follows a real stretch, seven in ten from bars and restaurants | Holds in part | 25,115 + 8,310 + 1,499 + 990 = 35,914. 25,115/35,914 = 69.9%. `data/README.md:20–21,38–45`, `core/src/sales.ts:9–11,122–142`. Normalized history feeds a neighbor sampler in the default flow. The fallback without the library is synthetic. |
| R:47 · 5.1% versus 6.2% real sales drops over 30% | Holds in part | `evidence/sales/resultados.md:45–52`, `docs/EVIDENCE.md:143–154`. Texas mixed drinks, 6,000 futures of 3,390 businesses, 200 neighbors. The current mixed library uses 400. This is a 1.1 percentage point gap on that exercise. |
| D:33, R:66, V:43 · an AI interviewer words what matters most | Does not hold | `web/src/ai.worker.js:51–54` passes `ai.noAI()` even when connected. `ai/src/interviewer.ts:21–36,48–66` ranks tested missing fields by the spread across alternatives. The page asks a template question. |
| D:35, R:70, V:46–48 · recorded closure plus order cut survives alone, fails with workshop on 27 October | Holds | `web/recorded.json:2–8`, `web/src/ai.worker.js:27–31,64–75`. Replayed the saved idea. Workshop on 1 May, compound shock 90 days later, €28k peak, 15 days short, final recovery 30 November. The second shock contains two interventions. |
| D:33,37, R:67,72, V:12–13,48 · recorded, judged live, acceptance needed to count | Holds | `web/src/ai-port.js:23–35`, `web/src/main.js:30–33,261`, `ai/src/adversary.ts:334–341,431–459`. Recorded proposals enter the referee. Acceptance changes the library. Frequency is assigned by code. |
| R:68 · adviser cannot add an offer or promise | Does not hold | `ai/src/adviser.ts:59–93,105–136`. The test below returned model text containing a pledge. `web/src/letters.js:46–59,65` leaves sending to the user. |
| D:63,69, R:65,74 · 92.5% right, 1.3% wrong versus 80.6%, 11.5% | Holds in part | Regraded counts above. Different denominators, extra submissions omitted, synthetic cases, incomplete isolation of why it helps. `evidence/reader-exam/RESULTS.md:3–26`. Small-reader grades reproduce from saved answers only. |
| D:43,51, R:41, V:53 · the page's engine tested on 5,567 reports and 107 companies went bankrupt | Holds in part | `evidence/real-engine/RESULTS.md:10–17,21,211–224`, `docs/EVIDENCE.md:15`. 2,353 issuers, 2022–24. 107 reports followed by filings, six subsidiary-only. Third look at the outcomes, different snapshot fingerprint. |
| D:59, R:43, V:53 · ranking beats months of cash and Altman, loses to regression | Holds | `evidence/real-engine/RESULTS.md:21–33`. AUC 0.768 versus 0.710, 0.715 and 0.816. Paired 95% intervals exclude zero. The riskiest tenth captures 22% versus regression's 45%. The simple predecessor scored 0.779. |
| D:61, R:44–46, V:53 · 4.5%, 1.4%, 0.2%, and 95.5% did not file | Holds | `evidence/real-engine/RESULTS.md:109–135`. 88/1,941, 14/1,030, 5/2,596. Complement 1,853/1,941 = 95.47%. Cash groups 79, 13, 15 with same denominators. Exactly two had only one filing in 264. Private SMEs untested. |
| D:67, R:45 · one average year ranks as well | Holds in part | `evidence/real-engine/RESULTS.md:26–28`. Difference 0.768 − 0.767 = 0.001, paired interval −0.016 to +0.017. No demonstrated advantage. Equivalence would need its own margin and test. |
| D:45–53, R:54–57, V:56–58 · 259 review findings, 50 failed then pass now, rounding tie | Holds in part | `evidence/reviews/README.md:3–25,56`, `engine-check/README.md:26–28`. 64 + 39 + 30 + 55 + 71 = 259 entries, possibly overlapping. 178.5-day tie documented. Current scripts pass. No earlier checkout here to test prior failures, chronology or blinding. |


## Deductions in order of urgency

Each estimate covers one change to the submission, including a focused check. They are my estimates in minutes. For gaps that require fieldwork, the short fix narrows the claim. Full points would still require the evidence in the scorecard.

1. **High · The public package fails before rendering.** R:80,89 and `web/build.ts:11,79–81`. An optional reader is an unconditional build dependency. **45 min.** Use the guarded import tested above, remove references to absent training files, apply the omission rule at D:3 across all texts, then build and serve a fresh copy of the public export. Test both configurations if shipping both.
2. **High · The leading sales argument miscounts the original risks.** R:31, V:29–31, `core/src/run.ts:368–375,476–487`, `web/src/protect.js:94–102`, `web/src/blows.js:128–136`. The “closest” fallback spans all plans immediately after discussing a no-new-credit constraint. The seven-pair plan uses credit. New cells are disabled and their tooltip blames price. **85 min.** Print “30 found before. 9 found now. 4 carried over, 5 new with a credit cut.” List changed names, show 226 helped and 47 hurt next to the net, delete the unfiltered fallback and assert these splits in the demo check. Use the same wording in the pitch.
3. **High · Failed searches look like safe combinations.** `web/src/blows.js:71,131–136,155–158`, `core/src/sets.ts:29–30,81–96,136–151,175–208`. Forty initial calendars and selective local moves can miss a failure, and the first failure need not be the worst. Triples are restricted too. **90 min.** Change legend, tooltip, captions and diagram to “no failure found on tested dates” and “at least this many pairs found.” Put the four witnesses in regression tests and give the appendix as a slower audit option. Changing the search itself requires refreshing the film, figures and benchmark checks.
4. **High · The published benchmark cannot be tied exactly to this release.** `evidence/real-engine/scripts/run.ts:9–22,34` hashes TypeScript sources and five data files with normalized line endings. I got `375b508e72662809206c5b6de54819b79eedb33438c81e2d3db968b5d50dcf78`. The second run in `evidence/real-engine/RESULTS.md:211–216` gives `36acd36a4634479aa65c8a65d2ada9ccb63f06a34fb0c81cfcd4afd9ab83a9b9`. This establishes a different snapshot. A comment could cause it. Individual scores are withheld. **35 min.** Label the result “tested on core 2.3 / engine 1.4.1”, publish both fingerprints and a source diff or frozen manifest. Follow `evidence/real-engine/SECOND_RUN.md:23–24` if output changed. Until checked, remove the claim of exact identity.
5. **High · An unapproved commitment can enter a copyable bank letter.** R:68, `ai/src/adviser.ts:59–93,105–136` and `docs/RESPONSIBLE_USE.md:57–59`. I tested the English filter with a stub. This establishes a reachable failure, without estimating how often a model would produce it. **60 min.** Keep the copyable letter restricted to fixed clauses and engine facts. Put optional prose in a separate suggestion box. Add this as a regression case, remove the guarantee and keep unreviewed translations marked draft.

   ```js
   import {checkText, advise} from './ai/src/adviser.ts'
   const reply = 'We pledge our equipment as collateral and shall repay the full balance on demand.'
   console.log(checkText(reply, [], 'en', 'bank_credit_line')) // []
   console.log(await advise('bank_credit_line',
     [{id:'COMPANY',value:'Fictional'},{id:'LIMIT',value:'USD 1234'}],
     {where:'own',id:'test',ask:async()=>reply})) // by model, pledge included
   ```

6. **High · Evidence for the customer decision is missing.** D:43,59–61,73–75, V:53, `evidence/real-engine/RESULTS.md:119–125,218–224`. A filing rank on listed firms cannot validate a pair, a quote or a rescue. One filing in the exact-two group and no named trading partners make this particularly weak evidence for the headline. No observed uptake, willingness to pay or independent professional sign-off. **40 min.** Put the target population and endpoint beside the ruler. Say “107 reports followed by filings, including six subsidiary-only.” Replace a review-count slide with one worked decision and the facts an accountant must verify. Reserve claims of impact for closed private cases.
7. **High · The film's AI experience differs from the default route.** D:21,33,37, R:66, V:12–13,39–43, `web/src/own.js:105–110`, `web/src/ai.worker.js:51–54`. A visitor pasting the script cannot click Read with the shipped settings. The interviewer never uses a model on that route. **45 min.** Lead with the form, caption the full connected segment as optional, retain the shortened-wait label, and show the switch back to a recorded example. Call the questions rule-based. Replace “in any language” with the languages tested.
8. **High · An AI idea can change both the unit of risk and the timing of receipts.** R:67,70, `ai/src/adversary.ts:26–30,334–341`, `core/src/library.ts:196–206,229–244`, `engine/src/simulate.ts:175–176,317–340`. A 70% cut by a 30% buyer becomes a 21% general sales drop for 61 days. Other buyers pay sooner than the supermarket's 60 days (`data/examples/transport.json:42–63`). A closure and this drop count as one row, timed together. Adding the workshop makes three physical events. The assigned rate is the lesser analogue rate, 4.41% here, with no observation of this joint event. **65 min.** Show the translated inputs before acceptance. Label bundles, warn about the collection approximation, and default them to scenario replay only until the user chooses a rate.
9. **High · Lead times and available cash can reverse the advice.** `core/src/plans.ts:22–32`, `core/src/protections.ts:108–121,236`, `core/src/run.ts:293,487`. The readiness field screens options and supplies a label. The replay starts fully protected. Canada below assumes a year's sales effort already completed. **60 min.** Put “once in place” and days to readiness over the gain, add a “needed within” choice using `ready_within` and show a near-term fallback. Separate fees, interest, own funds and committed capacity. Ask for local quotes.
10. **High · The meaning of a cash failure changes with pay and calendar assumptions.** R:37, `engine/src/simulate.ts:376–390,438–444`, `core/src/model.ts:26–31`, `web/src/blows.js:170–171`. Thirty-day pay cycles generate precise calendar dates. Reaction suspends owner pay, equipment and taxes without booking the missed payments as arrears. The story filters out the earlier short spell. **70 min.** Show first unpaid day, start of ten consecutive days and peak separately. Mark dates illustrative, state what spending stopped, and provide the owner's essential-pay sensitivity below. Avoid calling a surviving year fully paid.
11. **Medium · A shared example changes its recommendation and loses provenance.** `web/src/link.js:80–88,108–117`, `web/src/main.js:30–49,542–544`. I passed cleaning through `linkOf` and `companyFromLink` with a local location object. It comes back as own, with null origins and no focus. Rerunning without `about.focus` preserves 9,480 successes but selects falling sales plus a credit cut, £53,700 short for 61 days and a £60k bridge for 241 days to 28 October. **75 min.** For unchanged examples encode a validated example ID and restore the matching focus and invented label. Preserve estimate flags for own inputs. Assert identical selected events and bridge after reopening.
12. **Medium · Sharing has a privacy cost.** R:17, `web/src/main.js:494–500`, `web/src/report.js:116–118`, `web/src/link.js:80–88`. Names, figures and supplied history can travel in a compressed fragment, also in a report link. The clipboard warning comes after copying. A URL fragment stays out of a normal HTTP request but is readable by anyone with the URL. **35 min.** Warn before copying or printing. Make the embedded link opt-in. Distinguish local computation from data explicitly sent to a chosen model.
13. **Medium · Competing definitions of “best” and “first” are crowded into the plan view.** `core/src/run.ts:292–323,383–400,416–424`, `web/shots/07_first_step.png`. €360 is a cheaper improvement. €1,100 is a heuristic starting point. The CLI’s €24,600 for terms and fixed prices targets zero short days in the displayed story with up to two eligible nonbank measures. Protection against any pair has another constraint. **55 min.** Label each objective over its number. Keep one choice and its trade-off visible, with the other objectives expandable. Show the lower-cost step and how many years it saves.
14. **Medium · The bridge animation implies a tested facility.** V:34–36, `web/src/main.js:274–280`, `web/src/dials.js:43–46`, `core/src/run.ts:197–203,402–413`. It overlays the gap assuming unchanged cost cuts. The 10% cushion and the annual plan threshold of 10% of profit do not compare actual costs. A bank already cutting credit is a poor assumed source. **30 min.** Say “illustrative funding envelope”, show four spells and 93 days of availability, ask for a committed independent source, fees and repayment terms.
15. **Medium · The café's repair button goes to a section that omits its remedies.** `web/src/protect.js:47` promises four whenever repair exists. `web/src/blows.js:34,74–78` requires zero shocks needed. Japan needs one and has three remedies (`core/src/repair.ts:16–18,34–43`). **35 min.** Render repair whenever present. Derive the number from the list and test this company through steps 4 → 3.
16. **Medium · Two labels confuse count and likelihood.** `core/src/run.ts:168–180,224–225,405–409`, `web/src/blows.js:171`. Canada and Mexico each hear “Today three blows are enough” while the minimum is one. The “likeliest” story ranks smallest sets by broad co-occurrence, including annual falls of at least 10%. Picture 05's 466 co-occurrences and 122 failures do not measure the exact 34% shock on the displayed date. **25 min.** Say “Three different shocks can each do it” and “Most frequent combination among the smallest sets we found, with sizes and dates chosen for stress.”
17. **Medium · The reader's headline omits the errors owners must review.** D:63, R:74, `evidence/reader-exam/RESULTS.md:14–26`. The small reader misses or misreads total sales in 13/55 eligible cases. Six cases each in several languages are weak support for broad claims. **25 min.** Use the regraded fractions above, include extras and missing, and show confirmation of sales, loans and one filled estimate before launching.
18. **Medium · Sales and shock precision exceeds transfer evidence.** R:47,108, `web/src/proof.js:43–44`, `data/README.md:38–45`, `docs/SOURCES.md:255`. Sixteen of 26 dependence links are assumptions. Texas-heavy histories and US/UK pricing dominate the narrative even for unrelated trades and currencies. **35 min.** Name the Texas test beside its percentages, distinguish 200 from 400 neighbors, label the range as frequency sensitivity and highlight the assumptions that drive the selected case.
19. **Medium · Green checks give a stale release signal.** R:92, V:84, `docs/EVIDENCE.md:11`, `docs/tests.txt:1–4,15–23`, `docs/run_tests.py:67–72`. The log says Page 2.1, 9,447 successes and 58 core tests. I got 9,442 and 97. The standard command omits browser checks, and the claims checker missed the central false statement. **45 min.** Mark the old log historical, separate browser and unit commands, record skips, add assertions for build and pair identity, and regenerate the log from the release archive on a browser-capable runner.
20. **Medium · Novelty and AI benefit are poorly isolated.** D:17,33,69, R:98–104. An AI-assisted survey and a reader benchmark do not establish a unique optimizer or better decisions from proposed shocks. **50 min.** Limit comparison to the three documented products, state what was only read, and add one before/after run that names the extra action triggered by a proposal. If there is none, claim scenario discovery alone.
21. **Minor · Image and rehearsal instructions can mislead the editor.** `material/galeria.md:11,18–19`, V:39–46, `web/tests/test_page.py:398`, `web/tests/real_model.py:25–26,33`. Picture 12 already shows the dated recorded proposal. Both tests can write that name. Picture 11's 50% has a quote, while 39 days, 33% and £2,444 are absent from the pasted text. The diagram also routes the form through the reader (`docs/how-it-is-made.svg:16–30`). **40 min.** Split live and recorded filenames, remove the stale retake note, indicate inferred fields and draw the direct form path in SVG and PNG. Keep the date and model credit legible on mobile.


## Three businesses I made and ran

From `material/repository` I ran the following command. All inputs are fictional. Amounts are local currencies even where the console prints only a dollar sign. These are complete structured cases, bypassing text extraction. I left the tax estimate to the engine and set a flat seasonal profile to isolate each exposure. My arithmetic follows the engine's pre-tax convention in `core/src/complete.ts:18–29,54–57`. For daily amounts I examined the selected set's events and daily balances from `runNow` with the same arguments as `core/tools/try.ts:3–12`.

```sh
node core/tools/try.ts ../../my_companies/canada.json ../../my_companies/mexico.json ../../my_companies/japan.json
```

| Input from assignment root | Through / 10,000 | Frequency range per 100 | Minimum shocks on normal sales | Single shocks that suffice |
|---|---:|---:|---:|---:|
| `my_companies/canada.json:1–89` · payroll software | 9,534 | 80–97 | 1 | 3 |
| `my_companies/mexico.json:1–108` · carton manufacturing | 9,278 | 80–96 | 1 | 3 |
| `my_companies/japan.json:1–82` · neighborhood café | 3,880 | 26–45 | 1 | 7 |

### Canada — the distribution contract expires before a replacement channel exists

CAD 4,000 × 365 × (1 − 0.08 − 0.04) − 88,500 × 12 − 12,000 = **210,800 profit**. The monthly sum includes 71,000 payroll, 3,000 rent, 9,000 other and 5,500 owner pay. Losing a 52% reseller hurts later than default because old invoices keep coming for 60 days. The model puts failure on 27 October, peak gap 68,784, versus 29 July on default. The order makes business sense.

The suggested package costs 470 + 25,000 + 360 = 25,830. It yields 9,534 + 234 − 12 = 9,756, with 212 rescued paths owing 55,200 on average. Its key maneuver replaces (52% − 40%) × 1,460,000 = **175,200 of annual sales** with smaller accounts immediately in the replay. The catalogue allows 365 days to do it (`data/protections.json:281–289`). The downsizing assumption also needs checking against staff commitments. I would ask for a renewal or staged exit and a pipeline of signed replacement contracts before counting that gain. The CAD 400 credit step gets 9,654 through yet raises found pairs from 29 to 33. The two objectives really do disagree.

### Mexico — production restarts before collections do

MXN 48,000 × 365 × (1 − 0.36 − 0.06 − 0.10) − 558,000 × 12 − 330,000 − 85,600 = **1,298,000 profit**. Monthly fixed outlays here are 340,000 + 68,000 + 115,000 + 35,000. Interest is 12 × 50,000 − 1,080,000 × 12/24 + 160,000 × 16% = 85,600.

In a 120-day imported-board interruption, ten days of stock protect production, then 85% stops until 1 May. Customers take 35 and 75 days to pay. A 30 May failure and a 29 July trough of 625,858 are credible even after restart. There are 124 short days over a 154-day window to 31 October. Peak × 1.10, rounded up, gives 690,000. By year-end cash of 189,478 less drawings of 398,410 leaves **−208,932**. Recovery still relies on credit.

The engine's 6,900 fee buys 1,150,000 extra capacity at 16% on use. 9,278 + 392 − 7 = 9,663, with 379 rescued paths owing 1,330,000 on average. I would compare a committed facility including drawn interest against a qualified second board source and a customer advance. The bigger line bridges invoices. It cannot restart a press without board.

### Japan — the owner cannot live on deferred pay

JPY 100,000 × 365 × (1 − 0.32 − 0.06) − 2,280,000 × 12 − 240,000 = **−4,970,000**. Monthly costs are 1,320,000 + 420,000 + 320,000 + 220,000. The gap is 4,970,000/12 ≈ 414,167. An ordinary year has 13 short days and up to 432,000 missing, yet survives because none lasts ten consecutive days. The model signals exhaustion around month 13. Supplier terms cost 110,000 and yield 3,880 + 1,089 − 31 = 4,938. This buys time.

I moved the owner's essential draw to noncuttable payroll in memory. With the same annual loss, the normal year now fails **28 August**. Reproduce with `averageYear(open({...j.company,owner_month:0,payroll_month:1540000},j.context)).text` from `core/src/run.ts:37,69`, using Japan as `j`. That is a sensitivity test of essential spending, without changing the file. The suggested price lift is 4,970,000/36,500,000 = 13.6% with unchanged units. The rent alternative consumes 414,000/420,000 ≈ 99% of rent. The engine itself flags that as excessive. I would test menu prices and demand before counting either remedy. The immediate question is how to close the operating loss while paying the owner.

## Is AI needed?

**The signature cash calculation runs entirely without a model.** I reproduced the scenarios from structured inputs. The form, estimates, numerical parsing, question selection, year generation, search, plan replay, bridge arithmetic and standard letters survive. The public examples even retain an interactive replay because the ideas are stored. The software could ship a manually curated scenario in the same format.

A model supplies a genuine convenience in mapping unstructured multilingual descriptions to proposed fields with quotations. It can also originate a business-specific explanation and a new combination beyond the fixed menu. Without inference there is no fresh personalized proposal or custom paragraph through those paths. Numeric checks can reject an unsupported number while leaving a correct quote attached to the wrong business fact. On replay the program judged eight proposals, rejected 16 others and surfaced two. Accepting the loading-bay idea alone changed 9,442 to 9,432 years through, and accepting the ferry alternative alone gave 9,425. These are sensitivity results under assigned frequencies (`core/src/library.ts:229–233`, `core/src/draw.ts:44–66`). They give no estimate of the new ideas' real incidence or decision value.

The strongest AI evidence is the saved reader comparison, 596 − 519 = 77 more correct fields on the same 644 expected. The next useful demonstration would show one confirmed correction that changes an owner's chosen action. A model-generated letter adds much less value and carries a specific risk shown above.

## Strongest objection for the final discussion

**Would we trust the owner to spend money on the strength of a square marked safe?** I can make that square fail with the team's own simulator, its own shock sizes and two dates from its own calendar. The remedy then introduces bank-dependent combinations that the headline hides. Two matching calculators and a ranking study on listed companies cannot validate a decision the search never checked. I would credit this as an exploratory tool and withhold top marks until a user can distinguish a witnessed failure, an untested calendar and an affordable, implementable remedy.

## Reproducible date check

Run the block from `material/repository` as standard input to `node --input-type=module` in Node 26. The first table prints price, pair count, new pairs, recovered years, lost years and total through. Each missed witness prints both shock keys and start days followed by failure day. Each six-number summary prints price, page count, grid count, page pairs absent from grid, new page pairs versus baseline and grid pairs shared with the original 30. I obtained the rows below. The helper uses the workshop only to construct and price the same plans.

```text
0    30 34 0 0 30
360  16 22 0 3 17
710  13 17 0 5 11
1100  9 13 0 5  7
3700  7 12 0 3  8
```

```js
import { readFileSync as read } from 'node:fs'
import { open, runNow } from './core/src/run.ts'
import { loadSales } from './core/src/sales.ts'
import { prepare } from './core/src/model.ts'
import { active, DATES, search } from './core/src/sets.ts'
import { bad } from './core/src/draw.ts'
import { impossible } from './core/src/library.ts'
import { Workshop } from './core/src/plans.ts'
import { offers } from './core/src/protections.ts'
import { accountsOf } from './core/src/complete.ts'
const j = JSON.parse(read('data/examples/transport.json','utf8'))
const sales = loadSales(read('data/sales/library.json','utf8'))
console.log(runNow(j.company,j.context,{sales}).plans.plans.map(p=>
  [p.money,p.pairs_left.length,p.pairs_new.length,p.back,p.lost,p.got_through]))
const k = open(j.company,j.context,{sales})
const w = new Workshop(k.state,offers(k.company,k.context,accountsOf(k.company,k.context)).offers)
let original
for (const [credit_line,supplier_terms] of [[0,0],[1,0],[2,0],[3,0],[3,1]]) {
  const c = Uint8Array.from(w.offers,o=>({credit_line,supplier_terms}[o.entry.id]||0))
  const s = w.build(c), rows = s.rows.filter(active)
  const g = search(prepare(s,{fixedSales:true}),s.rows,{refine:true})
  let v = g.next()
  while (!v.done) v = g.next()
  const ids = (a,b)=>[a,b].sort((x,y)=>x-y).join()
  const found = new Set(v.value.pairs.map(p=>ids(...p.rows)))
  original ??= found
  const r = prepare(s,{keep:true})
  const broke = events=>r.run(events,s.flat).broke
  const all = new Set()
  for (const a of rows) for (const d of DATES)
    if (broke([bad(a,d)]) !== null) throw Error('single')
  for (const a of rows) for (const b of rows) {
    if (a.index >= b.index || impossible(a,b)) continue
    const id = ids(a.index,b.index)
    nextPair: for (const d of DATES) for (const e of DATES) {
      const day = broke([bad(a,d),bad(b,e)].sort((x,y)=>x.day-y.day))
      if (day === null) continue
      all.add(id)
      if (!found.has(id)) console.log(a.key,d,b.key,e,day)
      break nextPair
    }
  }
  console.log(w.price(c),found.size,all.size,found.difference(all).size,
              found.difference(original).size,all.intersection(original).size)
}
```
