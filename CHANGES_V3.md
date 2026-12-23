# Decisions after the second blind review of the code (23-Dec-2026, 10:00)

A reviewer of another family of models read commit 8716635 blind and left 71 findings (50 grave, 19 media, 2 menor). All 50 reproductions were run again by the director and fail as described. All 71 are corrected.
The list and the scripts, pointed at this repository: `WORKSHOP/repro_live/` (`HALLAZGOS.md`, `NN-name.mjs`; run them one by one with node; each must pass when its finding is fixed). If a script asserts something that a decision below
rules out, say it and write the test that corresponds. Never change a script to make it pass.

## Who owns what
| Owner | Files | Findings |
|---|---|---|
| core | `engine/`, `core/`, `data/`, `ENGINE_SPEC.md` | 1 to 12, 28 to 32, 35, 36 (limits in the model), 37, 38, 39 to 41, 44 (state «no bills»), 45 (shares), 47 (port), 48, 49, 60 to 65, 69, 70 |
| ai | `ai/`, `api/` | 13 to 18, 19 (its half), 33, 34, 46, 47 (its half), 51 to 57 |
| page | `web/` | 19 to 27, 36, 37, 42 to 45, 50, 66 to 68, 71, and every sentence that changes because of the others |
| python | `engine-check/` | 58, 59 and section 13 of `ENGINE_SPEC.md` |
| director | `CLAIMS.md`, `README.md`, `docs/`, `evidence/` | figures after the change |

## Decisions
**D1 · What is known, and when (1).** The size of the wage cut is decided once, on the day management reacts, with what is known that day: blows that have already begun (their length is known) and the sales of the months up to that one; the months that
have not come are taken like the current one. A later blow does not make the cut larger: a little pessimistic, and it is said in the assumptions. Nothing before a blow may depend on that blow: test on every blow and every pair of the library in the six
examples, identical cash until the day the first one starts.

**D2 · Same-day order (2, 58).** The stable index of the blow travels from the core to the engine as `blow_index`, also for the halves of a blow made of two (same index, the first half first).

**D3 · Halves of a blow (3, 29, 47, 63).** One constructor of events for everything: search, random years, story, referee of the AI, accepted proposal. The chance of a blow made of two is capped after the edits, unless the person edited that very blow.

**D4 · The reserve (4, 5).** It is kept from what the owners take, payday by payday, until the target is reached to the cent (the last deduction is partial), and only while the owners are being paid. New field of the company `owner_keeps` (section 13 of the
specification). Its price, its text and the ledger use the same schedule.

**D5 · One ledger, one story (6 to 12, 31, 39, 40, 49, 70).** Every figure of a story (line, lowest point, missing money, days, recovery, year-end result, last invoice, claims) comes from the same run, always continued to the end of the year. What the chart draws is never more than cash plus unused credit. The
engine gives the credit limit of each day. «Never without money» is said only when cash plus credit was never under zero; the ten-day rule stays for «runs out of cash». The money of a remedy is replayed: the sentence that says how much time it buys is what came out.

**D6 · The search says what it searched (38).** Besides the grid, every pair that gets through on the grid is refined around its worst dates (starts moved to the paydays and to every 15 days around, until nothing worsens). What is not found is said as «none found on the
dates tried», in every output: facts for the AI, screen, report, letters. Triples the same way as far as time allows; say how far.

**D7 · Two shocks that overlap (28).** One rule for search, random years and prices: two blows that cannot come together never come together in a random year either (the first that is drawn stays).

**D8 · Protections (30, 32, 48, 65).** A protection never makes a blow longer. A single protection is judged by the whole replay: gained years, lost years and the difference; the words are «helps», «harms», «changes little» with its figure, or «changes nothing» only when it is
exactly so. Fees that depend on the invoices are calculated on what is left after the other measures of the plan, and that is the price used to search, to charge and to show. Nothing eligible: not offered. A cost that is not a finite number stops with an error.

**D9 · The cause (41).** «Weak sales» is said only of years that get through with normal sales and no blow, and do not with theirs. The rest is «this company runs short in a normal year».

**D10 · Editing (36, 37).** Shares and cuts are kept between 0 and 100 % at the editor, at the core and at the engine. The chance of a fall in sales comes from the sales data and is shown without an editor, with its source.

**D11 · The reader is frozen (15, 16, 17, 46).** The sealed exam was taken with it. Corrections go after it (`after-reader.ts`, which only removes or asks, and `build-company.ts`). `draft-to-company.ts` may change only if the saved answers of the exam, scored again, give the same figures to the last digit: run it
and say it. A sign, an exponent or a scale that code cannot resolve becomes a question, never a figure. Two currencies in one text: it asks which one, and builds nothing with both. Sales of zero are not guessed.

**D12 · Words with quantities (18, 33, 34).** A quantity written in words is a figure for the guard, in the six languages. A letter goes to the customer who qualifies, and speaks only of the action of the plan that was chosen.

**D13 · Files (19 to 23, 26, 42, 50, 66 to 68).** Hidden sheets, rows and columns are not read; the page says how many it left out. What would be sent is shown exactly before it is sent. A total of purchases replaces the typical suppliers, it is not added to them. Labels: exact phrases first,
balances are not flows, what is ambiguous is asked and not chosen beforehand. Signs are kept until somebody decides. Months must follow one another. What was cut for its size is said. The last file chosen wins.

**D14 · Form and links (24, 25, 27, 35, 43 to 45).** The same limits as the engine, checked before accepting. A link that would build an impossible company is refused with a sentence. A new company starts with clean options. Shares are shown as the engine uses them.

**D15 · Public function (51 to 57).** Reserve everything or nothing; contradictory or missing usage keeps the reservation; an answer that is not a number is «not sure»; totals for the whole life do not expire; what was spent beyond the estimate is recorded; the limit by minute says what it covers; facts are checked by
their name and shape.

**D16 · The test on bankruptcies.** The core changes, so the test is run again with the corrected core, with the same plan. It is published as what it is: a second run after correcting errors, beside the first, whatever comes out.
