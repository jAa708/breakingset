# The attack before publishing

Fifteen reviews, all of them made by AI on 23 December 2026: four of version 1 and, each time that the findings were answered, a second blind review of the code, two judges with the rubric of the contest and three visitors of the page, and then the same again with five new readers. No person has reviewed the project yet. The reports are whole: every finding is here, also the ones that were not followed. Names of living companies and paths of a computer were
taken out and marked with [square brackets].

| Review | Who | What it saw | Findings | Kill | Hurt | Scratch |
|---|---|---|---:|---:|---:|---:|
| [stranger.md](stranger.md) | an AI reading as the owner of a small business, with no course in finance | only the pictures of the page | 64 | 5 | 37 | 22 |
| [finance-director.md](finance-director.md) | an AI reading as a finance director who sat on a credit committee | pictures, program, data and `CLAIMS.md`. It ran companies of its own | 39 | 7 | 26 | 6 |
| [auditor.md](auditor.md) | an AI reading as an auditor of honesty | evidence, data, code of the page, scripts of the first test, and sources on the web | 30 | 3 | 20 | 7 |
| **Three readers** | | | **133** | 15 | 83 | 35 |
| [code.md](code.md) | an AI of another family of models (Codex), blind | the whole code and its specifications | 55 | 32 | 18 | 5 |
| [code-2.md](code-2.md) | the same family, blind again, on version 2 | the whole code and its specifications | 71 | 50 | 19 | 2 |
| **Five reviews** | | | **259** | 97 | 120 | 42 |

| Verdict | Who | What it saw | Points | Score |
|---|---|---|---:|---:|
| [judge-in-a-hurry.md](judge-in-a-hurry.md) | an AI of another family (Codex) as a judge of this contest | the form, the script, the gallery and the README, as in ten minutes | 16 | **73 of 100** |
| [technical-judge.md](technical-judge.md) | the same family, as the judge who runs everything | the public package, which it built, tested and searched again | 21 | **66 of 100** |
| [visitors.md](visitors.md), J | an AI using the page as a judge | the page in a browser | 35 | **63 of 100** |
| [visitors.md](visitors.md), O | an AI as the owner of a workshop | the page on a phone | 37 | |
| [visitors.md](visitors.md), A | an AI as an accountant, who worked out two companies by hand | the page in a browser | 37 | |
| **Five more, of page 3** | | | **146** | |
| [judge-in-a-hurry-2.md](judge-in-a-hurry-2.md) | an AI of another family (Codex), another judge with ten minutes | the form, the script, the pictures and the README | 21 | **63 of 100** |
| [technical-judge-2.md](technical-judge-2.md) | the same family, another judge who runs everything | the public package, and the earlier reviews after scoring | 17 | **70 of 100** |
| [visitors-2.md](visitors-2.md), K | an AI as a judge who builds AI products | the page in a browser | 40 | **71 of 100** |
| [visitors-2.md](visitors-2.md), B | an AI as a baker who writes in Spanish | the page on a laptop and a phone | 37 | |
| [visitors-2.md](visitors-2.md), L | an AI as a bank's loan officer, who worked out the sums by hand | the page in a browser | 43 | |
| **Five more, of page 4** | | | **158** | |

**563 findings in all.** The scores are of pages 3 and 4, each one before its corrections. Nobody has scored page 5. The three AIs that tried version 6 on 25 December are told in [docs/EVIDENCE.md](../../docs/EVIDENCE.md), section 4, and are not counted here.

**A last look, not counted above:** two AIs that had not written the program tried again the 29 gravest findings on page 5. 21 were gone, 8 were gone in part, and they found 4 new ones. The 4 new ones were corrected afterwards, and most of what was left of the 8: [web/REVIEW.md](../../web/REVIEW.md), «Two more, on page 5».

The three readers, and the six visitors, are the same family of models that wrote most of the program, in a new conversation with no context: they were told what to look at and nothing about what was thought to be wrong. The visitors found notes of the author loaded in their session, with one line about this project. They set them aside, and each report says it. «Kill» means that somebody would leave or be misled, or that a wrong
result is shown. «Hurt» means that it fails in a real case. «Scratch» means that it annoys. The second blind review used its own words, grave, medium and minor, and they are in the same columns. The same fault can be in several reports, so 563 findings are fewer than 563 faults.

**The second blind review can be run.** Its author left a script for each of the 50 grave findings. All 50 failed on the version that was read.

**49 of 50 pass on this version; 1 tested code that is no longer there.** That one is 18: a model no longer writes the summary for the owner. It says so when it runs, with the test that took its place.

```
node --test "evidence/reviews/repro/[0-9]*.mjs"
```

They are the reviewer's own, in [repro/](repro/). What each one asserts was not touched. [helpers.mjs](repro/helpers.mjs), which they share, was brought to the names of today, and says where.

## Where each answer is

The first four reviews:

| Findings | Answer |
|---|---|
| Stranger, all | [web/REVIEW.md](../../web/REVIEW.md), section 2 |
| Finance director, what the page shows or asks | [web/REVIEW.md](../../web/REVIEW.md), section 3 |
| Finance director, how the company is calculated: 11, 16, 19, 20, 23, 28, 29, 31 and 33 | the tests A2 and A5 to A15 of [version2.test.ts](../../core/tests/version2.test.ts), and [data/README.md](../../data/README.md) |
| Finance director, the three companies of its own | [core/SANITY.md](../../core/SANITY.md), section (e), with its expectations beside the results |
| Auditor, the test on bankruptcies: 1, 4, 5, 6, 10, 16, 21 and 22 | run again with the engine of the page, with its plan and its limits: [evidence/real-engine](../real-engine/RESULTS.md) |
| Auditor, the words of the page: 2, 3, 7, 8, 11, 12, 14, 17, 20, 26, 27 and 28 | [web/REVIEW.md](../../web/REVIEW.md), sections 2 and 4 |
| Auditor 9, the study of sales without evidence | published in [evidence/sales](../sales/resultados.md) |
| Auditor 13 and 15, late payment and years like 2020 | [data/README.md](../../data/README.md), and the tests A5 and A12 of [version2.test.ts](../../core/tests/version2.test.ts) |
| Auditor 18, 19, 23, 24, 25, 29 and 30 | below |
| Code, the calculation: M01, M02, M06 to M09, M11, M15, M20 to M29, H01 to H05, H14, R02 to R04 | [core/REVIEW.md](../../core/REVIEW.md) |
| Code, the AI and the hosted function: M03, M04, M14, M15, M29, H06, H08, H10 to H12, R05 | [ai/REVIEW.md](../../ai/REVIEW.md) |
| Code, the page: M04, M05, M10 to M13, M16 to M19, M21, M24, M25, M30 to M32, H06, H07, H09, H13, H15 to H18, R01 | [web/REVIEW.md](../../web/REVIEW.md), section 1 |

The second blind review. A number in two rows has an answer in both:

| Findings | Answer | Tests |
|---|---|---|
| The calculation, the search and the prices: 1 to 12, 28 to 32, 35 to 41, 44, 45, 47 to 49, 60 to 65, 69 and 70 | [core/REVIEW.md](../../core/REVIEW.md), version 2 | [version3.test.ts](../../core/tests/version3.test.ts) |
| What the AI reads, asks and writes: 13 to 19, 33, 34, 46 and 47 | [ai/REVIEW.md](../../ai/REVIEW.md), the second blind review | [findings-v3.test.ts](../../ai/tests/findings-v3.test.ts) |
| The hosted function: 51 to 57 | the same | [findings-v3.test.ts](../../api/tests/findings-v3.test.ts) |
| The form, the files, the links and the report: 19 to 27, 36, 37, 42 to 45, 50, 66 to 68 and 71 | [web/REVIEW.md](../../web/REVIEW.md), second blind review | [entry.test.ts](../../web/tests/entry.test.ts) and [test_page.py](../../web/tests/test_page.py) |
| The second program: 58 and 59 | [engine-check/README.md](../../engine-check/README.md) | [test_v14.py](../../engine-check/tests/test_v14.py) |

The judges (P is the one in a hurry, T the technical one) and the visitors (J, O and A). The decisions, E1 to E18, are in [CHANGES_V4.md](../../CHANGES_V4.md), with the points that each one answers:

| Decision | Points | Answer |
|---|---|---|
| E1 to E9 and E12, what is calculated and how it is told: two dates, what a blow is, the price of a plan, what it does to years and pairs, when it starts, years that cannot be, how often, what is still not paid, protections, the account of the first screen | T2, T3, T8 to T10, T13 to T16; J4 to J8, J16, J17, J20, J21; O3, O11, O14, O17, O18, O22, O23; A2, A4 to A12, A14 to A16, A21, A26, A31; P6, P10 | [core/REVIEW.md](../../core/REVIEW.md), version 4, and [web/REVIEW.md](../../web/REVIEW.md). Tests: [version4.test.ts](../../core/tests/version4.test.ts) |
| E10 and E11, the letters and the AI | T5, T7; J1 to J3, J10 to J12; O2, O15, O26; A3, A22, A25, A29, A30; P3 | [ai/REVIEW.md](../../ai/REVIEW.md), after the technical judge and three visitors. Tests: [letters.test.ts](../../ai/tests/letters.test.ts). The paragraph of the AI was taken out later, with its test |
| E13 to E16 and E18, the form, the report, the evidence and the rest of the page | J9, J13 to J15, J18, J19, J22 to J35; O1, O4 to O10, O12, O13, O16, O19 to O21, O24, O25, O27 to O37; A1, A13, A17 to A20, A23, A24, A27, A28, A32 to A37; P7, P12, P14, P15; T11, T12, T18, T21 | [web/REVIEW.md](../../web/REVIEW.md) |
| E17, words that promise, and all that is said in the texts | see below | the texts |

What the two judges said of the texts:

| Point | What was done |
|---|---|
| P1, T6: who it is for has not tried it, and the listed companies are not its public | «A prototype, for owners and their accountants» at the top. The cleaning company is told by the decision that it has to take. A test on 5,818 companies of Poland, most of them small or medium, with its plan sealed before: a draw with the Altman score, and it is said |
| P2, T4: the evidence cannot be tied to the version | the runs are named with their dates and their plans; one error is told from the finding to its test |
| P3, T7: the public page and the video are two experiences | the video uses the page as it is published. The text says which model does what, and what was recorded |
| P4, T20: the comparison with what exists | a table of the closest tools, for whom each one is, how it chooses the blows and whether it looks for the remedy, from their public pages |
| P5, T3: «smallest» and «cheapest» promised more than the search does | «at least», «the smallest it finds», «the cheapest help it can find», and in Limits: a search and not a proof |
| P6, P10, T2, T9: the price, the debt, the years lost, the new pairs and the day of the plan | the five together, beside the figure, in the README, the form and the video |
| P8, T8: an idea of the AI with two effects was counted as one blow | «one linked idea with two effects» |
| P9: the comparison with other rules lacked its method | «How to read the tables» in [docs/EVIDENCE.md](../../docs/EVIDENCE.md) |
| P11, T17: the exam of the reader without its errors and its denominators | right, missed, wrong and not said, with the two denominators, for each reader. The caption of the picture says that some figures are guesses |
| P13, T21: a picture that was missing, and notes for the editor | the gallery was written again |
| P16: the video was crowded | about twenty seconds shorter, still frames, no slider, a finished result in the place of a terminal |
| T1, T19: the public copy did not build, and the record of the tests was old | the suite builds the page first, and the record is written again on the final version |
| The diagram sent the form through the AI | the form and the file go straight to the company |

The second round of judges (P2 and T2) and of visitors (K, B and L). The decisions, F1 to F35, are in [CHANGES_V5.md](../../CHANGES_V5.md):

| Points | Answer |
|---|---|
| Every point of K, B and L that is seen on the page, and those of P2 and T2 about it | [web/REVIEW.md](../../web/REVIEW.md), version 5, by its number |
| The two counts, the year with a plan, what arrives late, the order of the guesses, the owner who cannot live without pay, the pairs that were called new: T2, P2, K3, K5, K7, B3, B8, B10, B11, B19, B25, B34, L2, L3, L9, L10, L13, L17, L18, L23, L26, L30 and L41 | [core/REVIEW.md](../../core/REVIEW.md), version 5. Tests: [version5.test.ts](../../core/tests/version5.test.ts) |
| The letters and the ideas: B2, B7, B12, K12, K13, K32, L1, L4, L6 to L8, L11, L27, L29, L33 and L39 | [ai/REVIEW.md](../../ai/REVIEW.md), after a bank loan officer, a baker and three judges. Tests: [letters.test.ts](../../ai/tests/letters.test.ts) |
| Who buys and who sells, and the figures that nobody used: B1, B5, B30, K22 | [model/RESULTS.md](../../model/RESULTS.md), after the reading |

What they said of the texts:

| Point | What was done |
|---|---|
| P2, T2: 2,353 companies over bars that add up to 5,567 | «5,567 yearly reports of 2,353 companies», in every text |
| P2, T2, K15: a test of order, told as if it checked dates and advice; «a draw» | «a historical test of order: it does not check dates, amounts or advice»; «no clear difference»; beside it, where the Altman score does better |
| P2, T2: the headline was the fee, and what still fails with the loan was not said | the credit that is asked for first, then what is owed, and how many of the years saved still miss a payday |
| P2, K2, T2: «the AI never writes a number» said of everything | said only of the reader. The size and the days of a blow are proposed by the AI, and it is said |
| K14, P2: the AI came late, and that the small model was trained for this was only in the evidence | the video shows it at half a minute, the form gives it its own line, and the README opens its part with it |
| P2: the video explained too much | one date and one amount for the first story, one frame for the two tests, one mistake in the place of the counts |
| T2: the examples in another order than on the page | the haulier first, everywhere |
| T2: the idea of the loading bay «answered» by a credit line that still leaves bills unpaid | it is said: up to €4,610 on some days |
| P2, T2: the diagram said «every bill paid on its day» | «bills fall due on their day», and the person who checks each line is in it |
| P2, T2: the comparison with other tools is only of descriptions | it stays, and it says so: nobody ran them |

The two programs then found one more, that no reader had seen. In a search for the size that breaks a company, two starts that leave the same room were told apart by rounding, and in one company the answer was «no size breaks it» when a delay of 178.5 days did. It is rule 13.8 of [ENGINE_SPEC.md](../../ENGINE_SPEC.md).

## The last seven of the auditor

- 18: the page, its evidence and the texts take the address of the repository from one place, `web/config.js`; it is filled in when the repository is published.
- 19 and 25: the report of the first test lost its internal notes, and says «run out of cash» of simulated futures.
- 23: the evidence page says, beside each chance, whether it is for each customer, for each supplier or for the whole company.
- 24: the texts name the years that were used: 2017, 2018, 2019 and 2021.
- 29 and 30: the sources carry their unit, say when a figure is our own calculation from the file, and name whom they quote. Two were checked again on their page.

## What was not followed

[web/DECISIONS.md](../../web/DECISIONS.md) gives the reasons. The main ones:

- There is no version of the report for a bank (finance director, 32). There is a letter, which asks.
- The conditions that a bank writes in a loan (33), small customers who never pay (38) and extra pays in some months (39) are not simulated. The page says so in its last step.
- Some words stay, because the first screen explains them or a sentence goes with them: «blow», «dearer», «goes bust» (stranger, S22).
- The line that stops in November (stranger, S14) was a picture taken before the chart had finished.
- The judges asked for an owner or an accountant who has used it in a real decision. There is none yet, and the texts say so.
- One idea with two effects still counts as one blow of the AI, and it says so. Pairs are counted on 37 start days for each blow: on every day of the year the haulier has at least 37 and not 34.
- From the second blind review nothing was refused. Finding 56 was answered with words: each copy of the hosted function still counts the minute by itself, and its documentation now says so. What stays as a limit is said in [core/REVIEW.md](../../core/REVIEW.md): the search of blows and the search of plans are searches, not proofs, and other dates or another plan could be better.
