# Can the companies be rebuilt? Checked without the outcome

23-Dec-2026. Numbers of `scripts/01_checks.py`, `02_run.py` on a sample, and `same_as_page.ts`. The last column of the files, the outcome, was not read.

## 1. The rows and their size

| File | Status known after | Rows | Repeated | Left out | Used | Micro | Small | Medium | Large | Median sales, million euros |
|---|---|---|---|---|---|---|---|---|---|---|
| 5year (main) | one year | 5,910 | 60 | 32 | 5,818 | 38 % | 36 % | 18 % | 7 % | 5.3 |
| 4year | two years | 9,792 | 82 | 83 | 9,627 | 49 % | 32 % | 14 % | 5 % | 3.4 |
| 3year | three years | 10,503 | 87 | 84 | 10,332 | 51 % | 31 % | 13 % | 4 % | 3.1 |

European limits of sales or assets (2, 10 and 50 or 43 million euros), without people. 45 people in the median company of the main file, estimated from typical wages.
Left out in the main file: 22 without current assets, depreciation or everything, 9 with a cash under zero or above current assets, 1 without sales.

## 2. Two roads to the same amount (main file)
Difference over total assets: median, and the value that 90 % and 95 % of the rows do not pass.

| Amount | Road used, and the other one | Median | 90 % | 95 % |
|---|---|---|---|---|
| Total assets | X55 / X3, and the logarithm X29 | 0.00006 | 0.00011 | 0.00012 |
| Sales | X63, and X64 | 0.00005 | 0.00046 | 0.00106 |
| Current assets | X4, and X50 | 0.00000 | 0.00002 | 0.00003 |
| Inventory | X20, and X46 | 0.00001 | 0.00003 | 0.00004 |
| Receivables | X44, and X40 | 0.00001 | 0.00002 | 0.00003 |
| Depreciation | X26, and X13 or X48 | 0.00000 | 0.00001 | 0.00001 |
| Result before tax, operating result | X18 and X22, and X19 and X42 | 0.00000 | 0.00001 | 0.00001 |
| **Cash** | X30, and X5 (not used) | 0.00252 | 0.00770 | 0.01028 |

The first seven are arithmetic: they show that the definitions were read well, not that the program is right. **Five ratios are not what their description says in many rows** and are not used by anybody: X9 (38 % of the rows), X34 (38 %), X11 and X27 (without financial costs in 44 %), and X6, zero in 38 %.

## 3. Cash
- Of all the ratios only X30 has cash alone. The cash that comes out lies between zero and all liquid assets in 99.3 % of the rows.
- Against X5: half a day of sales of difference in the median company, 2.4 days in 90 %, 4.2 in 95 %. Rank correlation 0.96.
- Median cash: 3.9 % of assets, nine days of sales. In a quarter of the companies, two days. It is 88 % of the liquid assets in the median company; the rest are short-term investments and payments in advance, which are not counted.
- Cash over assets of one year and of the next, same company: rank correlation 0.75.

## 4. In the engine
300 companies of `3year.arff` (seed 20261223): the average year, when nobody cuts costs, ends with the money that the accounts say by hand; sales equal; what customers owe, within 0.14 % of sales, and what is owed to suppliers, within 0.11 %, because days are whole numbers. The program had to fill in one number, costs that follow a rise in sales, 0.5, as on the page.
Blows that can be tried: sales fall, dearer supplies, cyberattack, premises, claim, staff cost, all 300; key person, 274. `runPlain` and the function behind the page say the same in 24 of 24.

## 5. The same company from one year to the next

| From | To | Rows | Found | Three years of results add up to X24 |
|---|---|---|---|---|
| 5year | 4year | 5,910 | 5,696 (96 %) | 97 % of 5,453 |
| 4year | 3year | 9,792 | 9,537 (97 %) | 98 % of 8,566 |
| 3year | 2year | 10,503 | 9,606 (91 %) | 98 % of 6,363 |

**The average year of the engine against the real year that came after** (`3year` against `4year`, 9,431 companies that kept reporting), over assets:

| | Engine, median | Real, median | Rank correlation |
|---|---|---|---|
| Result after interest and tax | 2.9 % | 3.0 % | 0.61 |
| Change of cash | 2.9 % | 0.0 % | 0.01 |

By tenths of the engine, first line (engine / real): -23 / -7 · -6 / -1 · 0 / 0 · 0 / 0 · 2 / 2 · 4 / 4 · 7 / 6 · 11 / 9 · 16 / 14 · 30 / 24 %.
Two warnings. The worst losses do not repeat: the companies that lose 23 % of their assets lose 7 % the next year, and the program assumes that they go on. And the cash of the next year cannot be told from the result: owners, banks and investments move it. The test on listed companies had the same (0.03).

## 6. Trial with other rows, without outcomes
3,000 companies of `3year.arff`, 0.19 seconds each, no error: 9.6 % run out of cash in the average year; on average 25 % of the random years run out; 6 % of the companies have no year that runs out and 6 % have all. Blows needed: none 288 · one 2,111 · two 217 · more than two 384.
This is far from life, where companies like these have credit lines that the set does not show. **The level cannot be used. Only the order is measured.**

The measurement was tried with invented scores and invented outcomes: over 300 draws of invented outcomes the area is 0.500 on average, with a deviation of 0.014.
