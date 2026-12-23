# Second blind review of the code

The reviewer is an AI of another family of models (Codex). It got a copy of the repository as it was on 23 December 2026 at 09:15 (page 2.2), and nobody told it what was thought to be wrong. The report is in its words and in its order, and every finding is here. Only two of its words of severity were translated
(«medium» and «minor»), and what was changed because the folder is another one is between [square brackets]. Line numbers are those of that version.

**Where each one was answered:** [README.md](README.md). **The scripts** in [repro/](repro/) failed on the version that was read, all 50, and they pass on this one. They say what the program has to do, so they run on the program of this repository:

```
node --test "evidence/reviews/repro/[0-9]*.mjs"
```

---

**50 grave · 19 medium · 2 minor** across 71 reproduced findings. I would hold publication until the following three issues are resolved and the other grave cases are triaged.

| Priority | What can go wrong | First check |
| --- | --- | --- |
| #26 | Hidden workbook data enters a model request after a file is selected for model reading. | [Inspect the outgoing messages](repro/26-hidden.mjs) |
| #1 | A shock 100 days in the future triggers a cash failure today. | [Compare outcomes before the shock](repro/01-future.mjs) |
| #38 | A two-blow failure on an untested date becomes a categorical assurance that more than three blows are needed. | [Replay the missed pair](repro/38-grid.mjs) |

## Reading and rerunning the findings

Paths and one-based line numbers refer to [the root of the repository, in the version that was read]. Run each numbered script separately with Node 26.15.1, for example `node [evidence/reviews/]repro/01-future.mjs`. All 50 numbered scripts exited with **ERR_ASSERTION** at the reported discrepancy. They express the expected behavior after correction. No application source was changed.

Days in the tests start at zero. Unless overridden, `tiny()` in [helpers.mjs](repro/helpers.mjs) uses a synthetic company with flat sales of 1,000 a day, cash of 10,000, immediate collection and zero regular costs, tax, equipment, loans and credit. It uses the transport example as a schema. The scripts use actual repository code for calculations, parsers and handlers. Some cases use the public core or AI functions directly. A failing assertion there establishes an incorrect result for that input, without implying a particular sequence of browser clicks.

The DOM, worker boundary, print dialog and providers are local test doubles. The report tests substitute only the build-time evidence paragraph at import and supply an empty plan. [workbook.mjs](repro/workbook.mjs) contains a synthetic XLSX in memory, its generation recipe and a minimal XML adapter for that fixture. The workbook reader, ZIP handling, handler, table conversion and model-message preparation are real. No workbook, request, key or company was sent to a service.

| Area | Finding numbers |
| --- | --- |
| Cash, recovery, insurance and replay | 1–12, 31, 39–41, 49 |
| AI reading, advice and proposed events | 13–18, 29, 33–34, 46–47, 63–64 |
| Forms, files, links and printed reports | 19–27, 35–37, 42–45, 50, 66–68, 70–71 |
| Search, pricing and protections | 28, 30, 32, 38, 48, 65 |
| Hosted function and accounting | 51–57 |
| Independent checker, validation and suite gaps | 58–62, 69 |

## Grave

### 1. A future sales fall can trigger a cash failure on day zero

**grave** · `core/src/model.ts:70–90,211` · `core/src/run.ts:169` · [Run 01-future.mjs](repro/01-future.mjs)

The control survives a one-unit day-0 shortfall. Add a sales fall on day 100 and the story says cash ran out on day 0, “-100 days after it starts”. The wage cut and severance decision uses missing work from the entire future path. Base each decision on observations available by that date. Assert identical cash prefixes before a shock in both search and replay.

### 2. Reordering simultaneous stoppages flips survival

**grave** · `core/src/draw.ts:51–55,64–72` · `core/src/model.ts:208–212` · `engine/src/simulate.ts:229–230` · `ENGINE_SPEC.md:202–203` · [Run 02-order.mjs](repro/02-order.mjs)

Run a fully covered premises stop and an uncovered cyber outage together. With the same indexed blows and a 1,180,000 bill, reversing the list changes day-200 cash from −30,095.50 to +11,904.50 and failure to survival. The 42,000 difference is 42 payable days × 1,000. Core supplies row, while the engine orders ties by blow_index or arrival. Propagate the stable index through expansion and translation and break ties within a pair consistently.

### 3. The second event of a blow loses customer replacement

**grave** · `core/src/library.ts:195–200` · `core/src/draw.ts:52–55,63–71` · [Run 03-regain.mjs](repro/03-regain.mjs)

Set replacement to 100% after 30 days. Losing A alone ends at 345,000 (10,000 + 335 × 1,000). Attach the identical loss as the second half of a zero-cost staff event and only 10,000 remains. Derive regain and regain_days for each eligible half and preserve both in bad cases and random draws.

### 4. The reserve never reaches its quoted target

**grave** · `core/src/protections.ts:67–77` · [Run 04-reserve.mjs](repro/04-reserve.mjs)

On an owner draw of 12,000 the first level promises 3,950. It retains just 3,000. At 692 a week, ceiling(3,950/692) = 6 weeks. They become floor(42/30) = 1 deduction and the balance is dropped. Accumulate actual retained payments up to the target, including a partial final deduction, and price the same schedule.

### 5. A reserve keeps paying owners after drawings stop

**grave** · `core/src/protections.ts:73–76` · `engine/src/simulate.ts:379` · [Run 05-withdrawals.mjs](repro/05-withdrawals.mjs)

With 10,000 monthly drawings and a large day-100 bill, management reacts on day 101. On day 149 cash falls by 1,500 despite 1,000 in receipts and all drawings suspended. The 2,500 restored draw is an unconditional bill. Apply the reserve inside the owner-payment rule so it also stops in distress.

### 6. A looming bill creates spendable money on the chart

**grave** · `core/src/model.ts:182–188` · [Run 06-money.mjs](repro/06-money.mjs)

Start with 40 and no credit and schedule a 100,000 bill for day 29. On day 28 the ledger has 29,040. The graph shows 96,668 (= 29,040 + 69,960 × 29/30) because the day-29 shortfall of 69,960 turns a reserve into an addition. Clamp the reserve at zero and the plotted balance at cash plus unused credit.

### 7. A recovered year returns a stopped ledger

**grave** · `core/src/run.ts:60–72` · [Run 07-recovery.mjs](repro/07-recovery.mjs)

With the bill from #6, the text reports recovery and the line ends at 265,040 (40 + 365,000 − 100,000). End cash is zero. The code copies the stopped ledger before switching the line and result to a full replay. Build all arrays, extrema and results from the selected run.

### 8. The graph forgets a second credit cut

**grave** · `core/src/model.ts:143–148,204–206` · `core/src/story.ts:100–104` · `engine/src/simulate.ts:276–278,396–402` · [Run 08-cuts.mjs](repro/08-cuts.mjs)

Apply two 50% cuts on days 0 and 29. At day 29 the graph shows 35,010 instead of 30,010 + 10,000 × 0.5² = 32,510. The first-cut reconstruction also feeds lower bounds. Expose the effective daily limit from the ledger to the graph, bounds and narrative.

### 9. Two customers taking all sales leave phantom revenue in the story

**grave** · `core/src/story.ts:48–58,67–68` · [Run 09-loss.mjs](repro/09-loss.mjs)

Lose A (60%) then B (40%). B is reported as 4,870 per month instead of 1,000 × 30.4375 × 40% = 12,175. Its share is applied again to the remainder. Sum disjoint customer shares, account for replacement, and apply general demand factors separately.

### 10. The last invoice date is a day late

**grave** · `core/src/story.ts:75` · [Run 10-invoice.mjs](repro/10-invoice.mjs)

Lose a 30-day customer on day 30. The last sale was on day 29, collected on day 59. The story marks day 60, when receipts have stopped. Read the last payable entry from the actual schedule, including any delays.

### 11. A remedy promises a year even when cash runs out immediately

**grave** · `core/src/repair.ts:32–34` · `web/src/blows.js:76` · `web/src/report.js:71` · [Run 11-remedy.mjs](repro/11-remedy.mjs)

Set rent to 35,000 and a day-0 bill to 100,000. The proposed 55,000 (= 12 × 35,000 − 365 × 1,000) “buys a year”. Even paying it all upfront leaves 10,000 + 55,000 + 1,000 − 100,000 = −34,000 and the company fails from day 0. Replay the advertised timing and condition the sentence on actual survival.

### 12. A short cash deficit is described as uninterrupted liquidity

**grave** · `core/src/run.ts:165–170` · [Run 12-grace.mjs](repro/12-grace.mjs)

With no opening cash, 1,000 daily receipts and a 2,500 bill, the first two balances are −1,500 and −500. A later staff shock has no effect. The ten-day failure test correctly stays clear, yet the returned hole has no missing cash and says “It is never without money.” Track actual deficits separately from the failure threshold.

### 13. Negative interview answers become positive

**grave** · `ai/src/interviewer.ts:90–108,116–127` · `web/src/own.js:291–294` · [Run 13-interview.mjs](repro/13-interview.mjs)

Ask the money parser for -500, −500 or (500). All three return ok and +500, while the local number parser preserves the sign. Retain sign and accounting parentheses through tokenization, then reject a negative amount where prohibited.

### 14. The interviewer accepts a fragment as the entire amount

**grave** · `ai/src/interviewer.ts:92–97,116–125` · [Run 14-scale.mjs](repro/14-scale.mjs)

Without a language hint, 1,5 millones becomes 1.5 and 1e6 becomes 1. The Hindi answer १२ लाख also becomes 12 instead of 1,200,000 without a hint. The web number reader returns 1,500,000 and 1,000,000 for the first two inputs. Stop accepting the first numeric prefix. Resolve scale and exponent for the complete token or ask for clarification.

### 15. The source check endorses positive cash from a negative quote

**grave** · `ai/src/after-reader.ts:85,132–143` · [Run 15-sign.mjs](repro/15-sign.mjs)

Give the reader “Cash $-500” and a stub returning 500 with that exact quote. It verifies the digits and leaves +500 with no doubt. “Cash (USD 500)” and a spaced Unicode minus also pass. Check signs across the whole amount including symbol, currency and whitespace, and require resolution before use.

### 16. Mixed currencies are silently added at parity

**grave** · `ai/src/verify.ts:497–504` · `ai/src/build-company.ts:41–44` · [Run 16-currency.mjs](repro/16-currency.mjs)

Read monthly USD sales and explicitly EUR cash, with USD proposed by the stub. The built company holds 5,000 USD cash and has no checks or doubts. Associate each figure with its currency and block mixed amounts until the user supplies amounts in one currency.

### 17. An explicit zero for sales is replaced with estimated sales

**grave** · `ai/src/draft-to-company.ts:96–115` · `ai/src/build-company.ts:41–44` · [Run 17-zero.mjs](repro/17-zero.mjs)

The reader verifies monthly sales of zero and 5,000 in cash. The builder estimates 5,000 / 33 = 151.515… daily sales from cash, marked typical, without a blocking check. Reserve inference for absent sales. Block explicit zero consistently with web/src/own.js:165.

### 18. Invented durations survive the figure guard

**grave** · `ai/src/number-rule.ts:35–47,81` · `ai/src/adviser.ts:84–95,121–125` · [Run 18-adviser.mjs](repro/18-adviser.mjs)

Provide only survival as a fact. The adviser accepts the unsupported need for “two more months of cash” on try one, with no breaches. The letter checker also accepts “Can we pay in two business days instead?” with no facts. Check spelled quantities, including modifiers before time units, against allowed fact slots in every supported language.

### 19. The importer adds estimates on top of total purchases

**grave** · `web/src/own.js:169–170` · `ai/src/draft-to-company.ts:212–222` · [Run 19-purchases.mjs](repro/19-purchases.mjs)

Import monthly sales of 100,000 and purchases of 1,000. The supplier rates sum to 0.010 + 0.206 = 0.216 instead of 0.010, an extra 20,600 a month. Even zero purchases produces 21.6%. Convert total purchases to the aggregate inputs ratio using matched periods. Only estimate a remainder for partial lists.

### 20. Loan principal is imported as a recurring payment

**grave** · `web/src/files.js:139–144,162–170` · `web/src/own.js:141–147,166` · [Run 20-labels.mjs](repro/20-labels.mjs)

Import Loan balance 120,000. The preselected row becomes 120,000 a month and an inferred 24 × 120,000 = 2,880,000 principal. The same broad matching maps Cash flow 80,000 to cash on hand and Owner salary 8,000 to payroll while adding a typical owner draw. Match specific phrases first, distinguish stocks from flows and require confirmation on ambiguous labels.

### 21. A negative credit limit creates borrowing capacity

**grave** · `web/src/files.js:164–170` · `web/src/own.js:141–147,167` · [Run 21-credit.mjs](repro/21-credit.mjs)

A Credit line of −30,000 is preselected as money going out. The company instead gains 30,000 in undrawn credit. Restrict absolute-value conversion to expense flows. Require correction of signed limits, drawings and balances.

### 22. Pasting monthly sales strips signs and leading thousands

**grave** · `web/src/files.js:193–201` · [Run 22-paste.mjs](repro/22-paste.mjs)

Paste twelve lines of −500. The result is twelve positive 500s. With 123 456.78 the result is 456.78 each. The arbitrary prefix captures the sign or first group as a label. Parse an entire amount first and strip only a validated month prefix.

### 23. A two-year gap becomes consecutive months

**grave** · `web/src/files.js:177–190,202–216` · [Run 23-history.mjs](repro/23-history.mjs)

Import January through November 2024 followed by December 2026. The month-only modulo test returns 12 consecutive entries, omitting 24 missing months. Validate year × 12 + month whenever years are given and reject or explicitly represent gaps.

### 24. The form builds a company the engine rejects

**grave** · `web/src/own.js:63,82` · `web/src/company.js:22` · `engine/src/types.ts:196` · [Run 24-form.mjs](repro/24-form.mjs)

Enter USD, sales 60,000, largest share 30%, pays −240 days. The form produces a customer with −240 when the engine minimum is −180. Align the controls with the engine and validate the assembled company before accepting it.

### 25. A link passes validation and restores an unusable company

**grave** · `web/src/link.js:32–36,76–79,86–101` · `core/src/run.ts:31–38` · [Run 25-link.mjs](repro/25-link.mjs)

Round-trip a blank currency. Both encoder and decoder accept it, then core rejects it. The same mismatch occurs with a negative scheduled payment, duplicate customer IDs and an all-zero season. Validate full company invariants at both ends and return a LinkProblem before installing invalid state.

### 26. Hidden workbook contents reach the model

**grave** · `web/src/files.js:99–117` · `web/src/own.js:124–134,176–180` · `web/src/ai.worker.js:23–25` · `ai/src/tables.ts:60–68` · [Run 26-hidden.mjs](repro/26-hidden.mjs)

Choose the synthetic workbook, then Read it with the model. The preview shows one sheet. The captured model input includes PrivateRow (7,654,321 in a hidden row) and PrivateSheet (7,654,322 on a veryHidden sheet). This occurs after the model action, with no separate choice for hidden content. Exclude hidden sheets, rows and columns by default. Preview the exact outgoing ranges and require explicit inclusion. The stub captures messages before transport.

### 27. A new company inherits the last company’s risk edits

**grave** · `web/src/own.js:198–213` · [Run 27-carry.mjs](repro/27-carry.mjs)

Import 100,000 monthly sales, switch off the lawsuit probability, then import a different 200,000-sales file in the same sector. The second company inherits per_year = 0. Give each new intake a fresh identity. Preserve options only during edits to that intake.

### 28. The random years contain a pair the search calls impossible

**grave** · `core/src/library.ts:237–240` · `core/src/draw.ts:47–56` · `core/src/run.ts:154–160,205–208` · [Run 28-imports.mjs](repro/28-imports.mjs)

In transport set imported share to 1 and both the fuel price and currency chances to 90%. With seed 1, 43 of 50 paths contain both, while their triangle cell says impossible and the pair is excluded from protection search. Use one rule for overlapping imported cost shocks in drawing, pricing and search.

### 29. The AI referee and the ledger disagree on survival

**grave** · `core/src/port.ts:37,45,82–85` · `core/src/draw.ts:63–64` · [Run 29-judge.mjs](repro/29-judge.mjs)

With 20,000 cash, 10,000 rent and full replacement after 30 days, replay the same lost customer. The main simulation survives. The referee drops replacement and reports day 89. Use the same event constructor and options for scoring as for the accepted event.

### 30. A backup supplier lengthens a short outage

**grave** · `core/src/protections.ts:116–120` · [Run 30-supplier.mjs](repro/30-supplier.mjs)

Set the workshop replacement and outage to one day, with no buffer. Buying the first backup level increases the bad outage from 1 day to 14. The floor for a reduction exceeds the original duration. Cap both adjusted durations at their previous values, as already done for replacement time.

### 31. Restored monthly costs omit sales growth

**grave** · `core/src/model.ts:151–154,162–173,195–201` · `engine/src/simulate.ts:371–379` · [Run 31-growth.mjs](repro/31-growth.mjs)

Use 1.5× sales, 50% cost growth above 1.1× and fully cuttable fixed costs of 1,000. At the return to normal on payday 59 the ledger adds 500 instead of 1,500 − 1,000 × (1 + 0.5 × 0.4) = 300. Apply the payday growth factor to the payroll and fixed costs reinstated on recovery.

### 32. A protection that loses 322 successful years is described as unchanged

**grave** · `core/src/run.ts:253–255,308–318` · [Run 32-verdict.mjs](repro/32-verdict.mjs)

On bookshop the baseline is 1,022 of 10,000. Full replay of level 1 credit insurance gets through 700, a loss of 322. The reason says “It changes nothing”. The quick score can only add successes to the baseline. Count newly lost paths too, and distinguish harm, uncertainty and small gains from equality.

### 33. The discount letter goes to a customer already paying immediately

**grave** · `core/src/facts.ts:30–31,42–44` · `core/src/protections.ts:135–149` · `ai/src/adviser.ts:177` · `ai/src/letters.ts:30` · [Run 33-letter.mjs](repro/33-letter.mjs)

Give A 70% of sales at zero days and B 30% at 60 days. Only B qualifies. The fallback letter addresses A, states zero days and offers 2% off for paying within 10. Select the recipient from eligible invoices. Omit the offer entirely when no suitable recipient exists.

### 34. The adviser adds a discount to a finance-only plan

**grave** · `core/src/facts.ts:17–19` · `core/src/run.ts:316–319` · `core/src/protections.ts:134–152` · [Run 34-action.mjs](repro/34-action.mjs)

Choose invoice finance, level 2. Its Monday action is to request a quote. S6 instead uses the generic protection action, which also tells the owner to print a 2% discount on every new invoice. Read the action from the selected plan item.

### 35. A valid 100% allocation fails validation

**grave** · `engine/src/types.ts:197–203` · `engine-check/engine_check/simulate.py:102` · [Run 35-payroll.mjs](repro/35-payroll.mjs)

Use payroll shares of 33%, 56% and 11%. The sum is 100%, but the JavaScript sum of fractions is 1.0000000000000002. Validation rejects it. Apply a small tolerance to the sum, consistent with the independent checker, while validating each individual share strictly.

### 36. The editor can report twice the entire revenue as lost

**grave** · `web/src/blows.js:184–201` · `core/src/library.ts:89–94` · `core/src/story.ts:84` · `engine/src/simulate.ts:174–175` · [Run 36-fall.mjs](repro/36-fall.mjs)

Enter 200% less sales. The story claims a loss of 60,875 a month against 30,437.50 of sales. The simulation floors sales at zero. Bound percentage losses and cuts to [0,1] at edit and model boundaries and describe the effective value.

### 37. Changing the annual sales-fall chance has no effect

**grave** · `web/src/blows.js:200` · `core/src/library.ts:90,128–130` · `core/src/draw.ts:25–32` · `core/src/run.ts:149–152` · [Run 37-frequency.mjs](repro/37-frequency.mjs)

Set the transport sales fall to 0 then 99 per 100 years. The library reports each edit. Both 100-year runs count 20 falls and 95 successful paths. The count comes from the sales paths. Keep the derived frequency read-only and explain its source, or consistently model an editable frequency.

### 38. A missed two-blow failure becomes a claim that more than three are needed

**grave** · `core/src/sets.ts:61–76` · `core/src/run.ts:208–213` · `core/src/facts.ts:22` · `web/src/report.js:23,61` · [Run 38-grid.mjs](repro/38-grid.mjs)

Only two shocks are active. Each stops 40% for 30 days. Both starting on day 30 leave 29 × 1,200 × 0.6² − 17,000 = −4,472 on day 59. Each alone survives. The search starts pairs every 60 days, reports gets-through, and supplies “more than three” to the adviser. The search description discloses sampling, but this fact and printed conclusion are absolute. Cover the missing starts and carry “none found on tested dates” through every output.

### 39. A loss-making company’s recovery disappears

**grave** · `core/src/run.ts:65–74` · `core/src/repair.ts:9–14` · `CLAIMS.md:35` · [Run 39-unreported.mjs](repro/39-unreported.mjs)

With zero opening cash and 50,000 owner drawings per month, the ledger runs short on day 29, stops drawings, recovers on day 49 and ends at +315,000 (365,000 − 50,000). Because a repair exists, the average-year result ends at −20,000 and omits recovery. Always replay through year-end to report recovery, even when the normal accounts also need repair. Keep the business gap and the simulated outcome distinct.

### 40. An early stop is reported as the full-year result

**grave** · `core/src/run.ts:65–72` · `core/src/types.ts:190` · [Run 40-annual.mjs](repro/40-annual.mjs)

With rent of 35,000 and no other costs the run stops at day 119. yearly_result returns −20,000, the change at that point. The full ledger loses 365 × 1,000 − 12 × 35,000 = −55,000. Compute the defined year-end figure on the continued ledger or explicitly return unavailable after a permanent stop.

### 41. The explanation blames weak sales even when every month beats normal

**grave** · `core/src/run.ts:451–474` · `web/src/report.js:66` · [Run 41-why.mjs](repro/41-why.mjs)

Set rent to 80,000 and trend to +50% for 50 paths. The minimum of 600 monthly factors is 1.0616, yet the explanation says 100% needed no blow because sales were weak. Removing all discrete shocks proves only that the business ran short without them. Replay normal sales before assigning the cause and report structural deficits separately.

### 42. Parentheses turn a purchase percentage into money

**grave** · `web/src/files.js:164–170` · `web/src/numbers.js:41` · `web/src/own.js:169–170` · [Run 42-percent.mjs](repro/42-percent.mjs)

Read Purchases (25%) under a monthly heading. The parser takes the magnitude 25 but labels it a monthly currency amount. At sales of 100,000 that becomes 0.025% for the named supplier. Use the shared percent detector before sign handling and require confirmation for negative ratios.

### 43. The short form silently relabels a foreign amount

**grave** · `web/src/numbers.js:9–24` · `web/src/own.js:60–76` · [Run 43-manualcurrency.mjs](repro/43-manualcurrency.mjs)

Choose USD and type EUR 5000 into Cash. The number reader discards EUR and the submitted company has 5,000 USD. Retain currency metadata, reject conflicting codes and ask for a single reporting currency before building.

### 44. A company with no bills gets an invalid cash runway

**grave** · `core/src/complete.ts:26–28` · `web/src/format.js:27` · `web/src/report.js:54` · [Run 44-billdays.mjs](repro/44-billdays.mjs)

Render the report for a company with zero cash and zero bills. The printed text says “NaN days of all its bills” because it divides 0 by 0. Positive cash gives infinity. Return a distinct no-bills state and render it in words.

### 45. The report understates customer concentration

**grave** · `web/src/link.js:33,99–101` · `web/src/report.js:49–54` · `core/src/library.ts:75–76` · [Run 45-shares.mjs](repro/45-shares.mjs)

Round-trip two named customers with weights 0.2 each. The report prints 20% each, but the ledger assigns 0.2 / 0.4 = 50% to each. Losing one removes 15,218.75 of 30,437.50 monthly sales. Normalize weights before displaying them everywhere or require a unit total at intake.

### 46. The evidence check accepts the leading digit of scientific notation

**grave** · `ai/src/verify.ts:53,246–262` · `ai/src/after-reader.ts:128–143` · [Run 46-exponent.mjs](repro/46-exponent.mjs)

Read “Cash 1e6” with the model proposing 1. Evidence covers only offsets 5 to 6 and the draft retains 1 with no warning. Verify the entire numeric token, including exponent syntax. Flag unsupported representations before accepting any substring.

### 47. Accepting a platform closure changes which sales are lost

**grave** · `ai/src/adversary.ts:311–315,329–335` · `core/src/port.ts:47–51` · [Run 47-channel.mjs](repro/47-channel.mjs)

Give channels A and B shares of 10% and 80%. With 18,000 rent and 10,000 cash, closing B for 180 days is judged at 80% and breaks the company on day 29. Conversion uses the first channel’s 10%, and the accepted shock survives. Resolve the share once per target and carry it through conversion. This uses the AI and core libraries directly.

### 48. A customer cap reduces the financed invoices but leaves the full fee

**grave** · `core/src/plans.ts:23–33` · `core/src/protections.ts:95–107,135–151` · `data/protections.json:540–550` · [Run 48-bundle.mjs](repro/48-bundle.mjs)

Cap the sole 30-day customer at 40% and finance its invoices. The advance releases only 0.4 × 1,000 × (30 − 6) = 9,600. Finance still costs 8,400, versus 3,400 quoted on that same capped book. The latter follows 146,000 × (0.01625 + 0.85 × 0.095 × 30/365) = 3,341.50, rounded upward. Recalculate dependent fees on the eligible volume after other measures and use that result for search, debit and display.

### 49. The insurance story drops invoices frozen by a platform

**grave** · `core/src/model.ts:94–105,121–129` · `core/src/story.ts:67–75,108–110` · [Run 49-hold.mjs](repro/49-hold.mjs)

Close a platform on day 0, then default its payer on day 10 under full insurance. On day 30 cash rises by 36,000 (30,000 held + 10 × 600). The story says 26,000 because its receivables calculation misses the synthetic payment delay. Use the translated collection schedule to value claims and invoice losses.

### 50. An earlier file can replace a later selection

**grave** · `web/src/own.js:109–125,150–155,174` · [Run 50-race.mjs](repro/50-race.mjs)

Delay the first file’s read, select a second file and then release the first. Using the figures builds 35,000 monthly sales from the first CSV even though the latest selection was 65,000. The preview also switches back. Give each selection a sequence number and ignore obsolete reads, failures and model results.

## Medium

### 51. Rejected reservations consume global capacity

**medium** · `api/src/limits.ts:112–123`

With a fresh memoryStore, both visitor limits at 5, day and total at 1 and money at 5, call admit with cost 6. It returns limit-money. A different visitor with cost 1 then gets limit-day. The refund covers only money and leaves both shared counters at 1 despite zero model calls. Reserve the shared counters atomically or roll back all increments on every refusal.

### 52. Contradictory usage reports trigger refunds

**medium** · `api/src/handler.ts:78–90,127–133`

Call handle locally for a read of “Cash 500” with input and output rates of 1 and 2, no thinking allowance and a fake provider returning {}. Missing usage retains 9,265 millionths of a dollar. With prompt_tokens 100 and total_tokens 80, only 100 remain booked, a refund of 9,165 despite inconsistent data. The valid 100/150 control books 100 + 2 × 50 = 200. Require consistent integer counts and retain the reservation if they disagree.

### 53. A null counter reply is accepted as zero

**medium** · `api/src/limits.ts:73–82`

Pass a fake Redis transport returning two results, null and 1, for an increment and expiry. add returns 0 because Number(null) is 0. A store that did not confirm a count is treated as healthy. Validate the numeric response before conversion and validate expiry separately. Return unsure on malformed replies.

### 54. Lifetime limits expire during inactivity

**medium** · `api/src/limits.ts:15–26,91,120–129` · `api/README.md:20,27–29`

With a fake clock and memoryStore set total to 1 and money to 5. Admit one cost-5 request. Advance 401 days and repeat. Both return ok because the lifetime counters expire after 400 days. Keep lifetime totals until an explicit budget reset or publish a rolling policy. This is a clock test, with no real provider charges.

### 55. Settlement ignores a recorded overrun

**medium** · `api/src/limits.ts:126–129` · `api/README.md:28–29`

Book 5 in spent, then settle(store, 5, 9). Reading spent with a zero increment returns 5. A charge above the estimate leaves the next decision understated by 4. Record the excess and flag the mismatch. The README conditions its budget guarantee on the provider respecting length. This probes reconciliation when that assumption fails.

### 56. The minute limit is local even with a shared store

**medium** · `api/src/limits.ts:116–119` · `api/README.md:22,34–36`

Use one shared store, two fresh near stores, the same address and clock, visitorMinute 1 and higher daily limits. Both admissions succeed in that minute. The source acknowledges approximation, but the configuration table does not describe that scope. Document it explicitly or enforce a shared minute counter if it is intended as a hard limit.

### 57. A summary figure can contain an organization name

**medium** · `api/src/check.ts:81–92,96–100`

Call cleanJob for advise, summary, en with S1 value “Acme Ltd 62”. The job is accepted. The filter allows three words with a digit and cannot enforce numeric-only facts at the boundary. Validate by fact ID and construct the formatted value on the server. This was a synthetic direct input. I found no evidence of the normal page automatically sending a visitor’s name this way.

### 58. The independent checker ignores explicit order on insured stops

**medium** · `engine-check/engine_check/simulate.py:177–185,387–397` · `engine/src/simulate.ts:229–230`

Repeat #2 in Python without the scheduled bill, with blow_index 0 on cyber and 1 on premises. Reverse the array while retaining those indices. Closing cash changes from 1,313,904.50 to 1,355,904.50. check_events discards the field and the simulation uses list position. Carry the explicit index and use position only as its fallback.

### 59. The two company validators accept different contracts

**medium** · `engine-check/engine_check/simulate.py:124–145` · `engine/src/types.ts:172–192`

Call Python check_company on transport with credit_cover set to 2, then separately on two identical loans with id z, balance 1, one month left and payment 1. Both pass. The TypeScript contract caps cover at 1 and requires distinct IDs. Use share validation and the loan uniqueness check in the reference implementation and share invalid-input fixtures.

### 60. An empty set crashes when the company already runs short

**medium** · `core/src/run.ts:164–173,544–548`

Call oneSet on tiny with rent_month 40000, context ctx, empty options and an empty array of events. It dereferences events[0].day when broke is set. The library explicitly recognizes the empty set at line 198. Return the no-blow result or a clear validation error. I did not find a normal click path sending this empty array.

### 61. A zero-length batch returns perfect survival

**medium** · `core/src/run.ts:45,107–126`

Run runNow(tiny(), ctx, {parts:['years'], years:0}). It reports 0 successes in 0 trials as 100 of 100 and yields NaN percentiles through arithmetic on an empty column. Require a positive bounded integer before allocating the batch. The standard page uses 10,000.

### 62. Large scheduled amounts escape the scale check

**medium** · `core/src/run.ts:31–38,63–66` · `engine/src/types.ts:166`

Set a day-0 scheduled amount of 1e50. averageYear accepts it, reports −1e50 and contains −Infinity in cash[0]. tax_month of 1e50 also passes. The finite check precedes Float32 narrowing and excludes the stopped tail. Bound all monetary fields, including derived charges, and verify the output representation. These are direct core calls beyond the usual UI limits.

### 63. A compound probability can exceed both components

**medium** · `core/src/library.ts:88–94,189–200`

Add a cyberattack followed by a lawsuit five days later, each initially at 0.5, then set edits.ai_cyberattack.per_year to 0.9 on tiny. The compound info reports 0.9 while the component chances are 0.0233 and 0.105, and the published assumption still promises the lower cap. Apply the cap after edits or explicitly identify a manual override. Reproduced through Options.

### 64. The proposed-event range check can have no range

**medium** · `core/src/library.ts:228–235` · `core/src/port.ts:54–77`

With systems_share zero, the referee library omits cyberattack. Pass tryBlow a cyberattack of size 200, duration 900 and share 1. The used event is unchanged while the note says it is inside the library range. Reject unsupported events or use an explicit fallback bound. This is a direct port test.

### 65. Zero eligible turnover produces free invoice finance

**medium** · `core/src/protections.ts:135–144` · `core/src/format.ts:51–54`

Give named A zero share and a crowd 100%, both on 30-day terms. Levels 2 and 3 still appear at zero cost. The crowd passes the slow threshold, the named list is nonempty, and its weighted term divides 0 by 0. price turns NaN into 0. Require positive eligible volume and reject non-finite costs before rounding.

### 66. A payment term can disappear from the short form

**medium** · `web/src/own.js:19–20,70–83`

Select USD, enter 100,000 monthly sales and a 90-day customer term, leaving the largest share empty. The built company has just the crowd on 28 days and no checks. The code removes pays from answers but only applies it with a positive share. Ask for the missing share or disable the dependent field with an explanation.

### 67. CSV delimiter detection counts quoted punctuation

**medium** · `web/src/files.js:35–47`

Read the two lines `"Name; period; source",Monthly` and `Sales,100000`. Both rows become single cells because two quoted semicolons outvote the comma. A file with CR-only line endings also merges `Name,Amount`, `Sales,1000`, `Rent,500` into a single row. Detect separators outside quotes across records and recognize CR, LF and CRLF.

### 68. File cutoffs silently drop relevant figures

**medium** · `web/src/files.js:5,21–22,40,99–107` · `web/src/own.js:129–134`

Use a header, 3,000 identical Rent rows, then Sales 20000. readCsv returns 3,000 rows and loses Sales. A 21,000-character plain text file returns 20,000 characters. Neither result carries a truncation warning. Report what was dropped and require an explicit choice or a smaller file before using partial figures.

### 69. Seven shipped regression checks cannot run on this snapshot

**medium** · `engine/tests/cross.test.ts:77,97,115,204,274` · `engine/tests/legacy.test.ts:25`

Run the Node suite below. Six cross tests and one legacy test stop at ENOENT. The whole engine/tests/cross directory is absent. The first missing files on the tested paths are ts_7.json, ts_stress_7.json, ts_stress_21.json and ts_stress_22.json. Supply the pinned comparison batches or an independently versioned fixture source. Regenerating historical expectations with today’s engine would erase the comparison.

## Minor

### 70. The channel story has two values for the same loss

**minor** · `core/src/story.ts:58,108–110`

Use a 40% channel on tiny, sales_fall on day 0 and platform_closed on day 5. The sentence rounds 30,437.5 × (1 − 0.5002) × 0.4 to 6,090. The structured amount is 12,175 because it omits the sales factor. Reuse the same unrounded number for the sentence and its metadata. I did not see the latter amount printed separately.

### 71. Full-width punctuation defeats full-width digits

**minor** · `web/src/numbers.js:3–7,15–24`

readNumber on １２３４．５６ returns NaN while the interview parser returns 1,234.56. Digits are normalized but the full-width decimal dot remains. Normalize compatible punctuation alongside digits and keep invalid grouping checks. The form rejects this input visibly.

## Verification record

| Check | Outcome |
| --- | --- |
| `node --test --test-isolation=none --test-reporter=spec engine/tests/*.test.ts core/tests/*.test.ts ai/tests/*.test.ts api/tests/*.test.ts` | 671 passed out of 678. Rerunning the seven failures by test-name filter confirmed missing files in every case, as detailed in #69. Default test isolation could not spawn a child process here (EPERM). |
| `node --test --test-isolation=none web/tests/units.test.ts` | 15 passed out of 15. |
| Python unittest discovery under `engine-check/` with bytecode disabled | 165 passed out of 165. |
| Full runs on the six companies indexed by `data/examples/index.json` | 6 × 10,000 = 60,000 baseline paths with the supplied sales library. I also replayed plan items with planYears. The separate single-protection explanation in #32 fails against full replay. |
| `node web/build.ts` with OUT in a fresh temporary directory inside the assignment | Build succeeded. Summing generated file sizes gave 3,036,575 bytes. The directory was removed after inspection. |
| Numbered regression scripts | 50 intentional assertion failures out of 50. No missing module or setup errors in the final run. |
| Hosted function | In-memory counters, fake clock, synthetic requests and stubbed Redis and model responses only. No live endpoint, billing or provider behavior was tested. |

## Not reproduced

- I could not verify global optimality of the published plan search. The sampled frontier and the restricted triple shortlist warrant comparison against exhaustive small cases. The concrete date miss in #38 and pricing discrepancy in #48 stand independently.
- I did not reproduce a transfer to a live provider, a real budget overrun or a production outage. #26 ends at the model boundary. #51–57 describe local accounting and validation behavior.
- I did not check visual layout, actual printing, assistive technology, service-worker behavior on a device or timing on visitors’ hardware. The browser was never opened. The unfinished web connection to the blow-proposal model was excluded as requested. The AI and core libraries were tested independently of that connection.
