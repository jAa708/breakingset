# The attack before publishing

Four reviews of version 1, all of them made by AI on 23 December 2026. No person has reviewed the project in these roles. The reports are whole: every finding is here, also the ones that were not followed. Names of living companies and paths of a computer were
taken out and marked with [square brackets].

| Review | Who | What it saw | Findings | Kill | Hurt | Scratch |
|---|---|---|---:|---:|---:|---:|
| [stranger.md](stranger.md) | an AI reading as the owner of a small business, with no course in finance | only the pictures of the page | 64 | 5 | 37 | 22 |
| [finance-director.md](finance-director.md) | an AI reading as a finance director who sat on a credit committee | pictures, program, data and `CLAIMS.md`. It ran companies of its own | 39 | 7 | 26 | 6 |
| [auditor.md](auditor.md) | an AI reading as an auditor of honesty | evidence, data, code of the page, scripts of the first test, and sources on the web | 30 | 3 | 20 | 7 |
| **Three readers** | | | **133** | 15 | 83 | 35 |
| [code.md](code.md) | an AI of another family of models (Codex), blind | the whole code and its specifications | 55 | 32 | 18 | 5 |
| **All** | | | **188** | 47 | 101 | 40 |

The three readers are the same family of models that wrote most of the program, in a new conversation with no context: they were told what to look at and nothing about what was thought to be wrong. «Kill» means that somebody would leave or be misled, or that a wrong
result is shown. «Hurt» means that it fails in a real case. «Scratch» means that it annoys. The same fault can be in several reports, so 188 findings are fewer than 188 faults.

## Where each answer is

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
