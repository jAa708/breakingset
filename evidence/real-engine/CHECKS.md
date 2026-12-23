# The translation, checked without outcomes

23-Dec-2026. Made with a working copy of the core (version 2, not yet final; code 40487df3…). No bankruptcy was looked at beside any figure of this page. Numbers from `scripts/03_checks.py`, `04_run.py` and `same_as_page.ts`.

## 1. Do the books of the engine say what the accounts say?
300 random companies of the early years (seed 20261223):

| Check | Result |
|---|---|
| Cash at the end of the average year, against the sum done by hand from the accounts, when nobody cuts costs | equal (1 part in 10^13) without a credit line; with one, up to 0.5 % of sales plus costs: a company that earns money pays its line back and saves that interest |
| Sales of the year in the engine, against the report | equal |
| What customers owe on day 0, against the receivables of the report | within 0.14 % of sales (days are whole numbers) |
| Numbers that the core had to fill in | one: costs that follow a rise in sales, 0.5, as on the page |
| Blows it can suffer | sales fall, cyberattack, premises, claim, staff cost: all 300 · dearer supplies 254 · key person 172 · bank cuts the line, dearer credit 24 |

24 companies spread over the file, with the function behind the page (`runNow`) and with `runPlain`: the same day, the same share of years and the same number of blows in 24 of 24.

## 2. The average year against the real year that came after
Reports of 2017 and 2018 with a report of the next year: 2,789 of 3,333. The other 544 are not in this check, so it is a check with companies that kept reporting.

| Over the assets of the first year | Engine, median | Real next year, median | Rank correlation |
|---|---|---|---|
| Cash made or burned by the business, less machines | -6.8 % | -7.1 % | 0.83 (0.80 among those that burn) |
| Change of all the cash | -9.5 % | 0.0 % | 0.03 |

By tenths of the engine, first line (engine / real): -110 / -100 · -57 / -53 · -36 / -39 · -22 / -25 · -11 / -9 · -4 / -2 · 1 / 2 · 5 / 3 · 9 / 8 · 17 / 15 %.
The second line is a warning, not an error of translation: listed companies that burn cash raise more, and accounts do not say who will. Repeating last year's operating cash does no better (0.03). **The program assumes that nobody puts in new money.**

The level of costs is the average of the income statement and the cash-flow statement, as in the first test. Against the operating cash of the next year: income statement alone 0.82, cash-flow statement alone 0.83, average 0.84.
Machines: what was bought, and not the smaller of that and depreciation, because it is closer to what was bought the next year (mean difference -0.1 % against -1.2 % of assets).

## 3. Impossible or extreme companies (all 12,533 reports; none is left out)

| What | Reports | Why, and what is done |
|---|---|---|
| No sales | 1,993 (15.9 %) | seven in ten are laboratories. One dollar a day |
| Sales under a tenth of the costs | 1,202 (9.6 %) | the same kind of company with a first contract |
| No costs at all | 48 (0.4 %) | nearly all show only a result, with sales under an unusual name. Only interest, tax, debt and machines can make them run out (a third of them do) |
| Cost of sales above sales | 476 (3.8 %) | the part above goes to fixed costs |
| Stock, payables or receivables of more than a year | 697, 190 and 119 | cut to 365 days |
| Cash for less than a week of costs | 1,162 (9.3 %) | as in the report; money comes in every day and fixed costs go out every 30, so it is not the end by itself |
| Debt due this year above a year of costs | 165 (1.3 %) | paid in twelve parts: nine in ten run out |
| Tax above the legal rate on the profit | 5,326 (42.5 %) | other years, other countries: cut |

Errors of translation found this way and corrected before the dry run: taxes paid of 10,788 million dollars in a company with assets of 991 (a mistake of units in the report); interest earned read as interest paid; 207 companies whose sales showed only as result plus costs; 17 purchases of machines
written with a minus.

## 4. Five companies by hand
Drawn at random from the early years; % of sales, rounded, so that nobody is named.

| Kind | Report | Company of the engine | Difference explained |
|---|---|---|---|
| Builder, over 1,000 million of sales | cost of sales 80, result 0.9, non-cash 3.6, operating cash 6.5, debt due 2.7, machines 2.4 | suppliers 80, wages 9.5, rent and others 4.7 (of them 1 moves with sales), interest 1.2, debt 2.7, machines 2.4; the year ends 0.2 lower | non-cash charges out of the costs; tax refund = no tax |
| Maker of devices, about 6 million | cost of sales 51, other costs 261, operating cash -192, no debt | suppliers 51, wages 144, rent and others 97; the year burns 194 | stock of 356 days, as in the report |
| Laboratory with a first product, under 2 million | cost of sales 99, other costs 76 times the sales, cash for 8 months | the same; the year burns 68 times the sales | receivables of three years of sales cut to 365 days: most of them are not from sales |
| Chemicals, about 200 million | cost of sales 94, result -2.4, interest charged 10 and paid 1.2, debt due 11, cash 0.3 | interest 1.2, debt 11 in twelve parts, machines 4; the year burns 17 | runs out in the first month: no renewal of loans |
| Laboratory without sales | costs 15.7 million, of them 0.6 non-cash; operating cash -13.9; cash 15.0 | costs 14.5, all fixed | sales of a dollar a day |

## 5. Dry run, early years, without outcomes
6,966 companies, no error, 10,000 years each: 0.30 seconds a company, 12 minutes with three processes.

- 25.2 % run out of cash in the average year (the first program: 25.3 %), half of them before day 119.
- 27 % have no random year that runs out and 21 % have all of them: ties for the primary score. Without sales, 75 % are in one of those two groups.
- Blows needed: none 1,756 · one 1,593 · two 367 · more than two 3,250. Companies that sell under a million are nearly always at one of the two ends (30 of 1,444 in the middle).
- Of the ones that run out with no blow, 7 % would get through if only the debt due this year were renewed: the lack of renewals weighs little, the lack of new money much more.
