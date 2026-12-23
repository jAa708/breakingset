# The page's own engine on companies that really went bankrupt: what will be done, written before looking

Written on 23-Dec-2026, before any score of this program was joined to any outcome. The seal of the files is in [SEAL.txt](SEAL.txt); the checks made without outcomes, in [CHECKS.md](CHECKS.md).

## 0. What kind of look this is

- **It is a second look.** The outcomes of 2022, 2023 and 2024 were already used once, to publish the first test ([../failures/resultados.md](../failures/resultados.md)). That test ran a simpler monthly program written for it, not the
  program of the page. This one runs the program of the page.
- **Nothing here is fitted on bankruptcies.** The first program had settings chosen on the bankruptcies of 2017 to 2021. This one has none: every constant is a figure of `data/sectors.json`, a default of the page, or a cut written below.
- **It runs once on the test years and it is published whatever comes out**, better or worse than the first one, and it is the one that the page will show.
- What the author of this file already knew when he wrote it: all the published results of the first test, the report of the auditor, the eight published cases, and the text of the filings of the six companies of section 6. He had not seen
  which companies went bankrupt beside any figure of this program.

## 1. Question

With only the figures of one public yearly report, does the program that visitors use rank the companies that went bankrupt within the next 12 months above the ones that did not? And does the number of blows it says a company can take go with
fewer bankruptcies?

## 2. Companies, dates and outcomes: those of the first test

- Test years: 5,567 yearly reports of 2,353 companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets; reports of 2022, 2023 and 2024. 107 were followed by a bankruptcy filing within 365 days of the day the
  report was made public, 152 within 548 days.
- Early years: 6,966 reports of 2017, 2018, 2019 and 2021. They are run too, and shown apart as «seen before».
- Figures: as first filed, from the files of the SEC used by the first test, plus three figures read from the same files: interest paid, taxes paid and dividends (`scripts/01_extra_tags.py`).
- The program starts from the balance sheet; the 365 days of the outcome start when the report is public, about two or three months later. The first test did the same.
- **No quarterly figure is used.** The first program took the variability of sales from quarterly data as last filed, and in 46 reports that close in October it read one quarter too many. Here that cannot happen: the movement of sales is the typical one
  of the sector, as on the page when nobody gives a history.
- What the program knows about blows and sales was put together in December 2026, later than these accounts. It says how common things are; it holds nothing about these companies.

## 3. From the accounts to a company of the engine

`scripts/translate.py`. In brackets, the share of the 12,533 reports (all years) in which something was missing or cut.

| Field of the engine | From the accounts | When it is missing or cannot be |
|---|---|---|
| Cash | cash plus short-term investments | |
| Sales a day | sales of the year / 365, the same every day and every month: a yearly report does not show the season. The typical season of the sector is not used, because it would put in the books of day 0 more or fewer receivables than the report has | result plus costs (1.7 %). No sales at all: one dollar a day (15.9 %). Only a result is seen: sales equal to it, no costs (0.4 %) |
| What running the company costs in a year | sales less the average of (a) the operating result without depreciation, pay in shares and write-offs, and (b) the operating cash flow before interest and tax. The same average as the first test, so that both programs read the same accounts | the income statement alone if that average leaves no costs (0.2 %) |
| Suppliers | one supplier that stands for all: cost of sales / sales, and it moves with sales | typical share of the sector (22.5 %). Never above sales: the rest is capacity and goes to fixed costs (3.8 %) |
| Days of stock | 365 x inventory / cost of sales, cut to 0..365 | no inventory in the report = no stock; cut in 5.6 % |
| Days to pay | 365 x payables / (cost of sales + rent + other costs), cut to 0..365: the measure of `data/sectors.json` | typical days, never more than the balance sheet allows (2.9 %); cut in 1.5 % |
| Days to collect | 365 x receivables / sales, cut to 0..365, from one crowd of customers. Beyond 365 days nothing changes within the year | typical days, never more than the balance sheet allows (14.3 %); cut in 0.9 % |
| Wages, rent, other costs | what is left of the running costs, split as in the sector (public accounts do not show wages). A quarter to a half of «other» moves with sales, the typical part, never above the typical amount | |
| Loans | debt due within the year, paid in twelve equal parts. The program has no renewal of loans and no new money | debt that the report calls by an unusual name is not seen |
| Long debt | interest only: what falls due this year is already above | |
| Interest | paid; else charged | 9 % of the debt, the default of the page (5.2 %). A figure above a quarter of all assets is not used: a mistake of units or the discount of convertible notes |
| Credit line | what is drawn, when the report calls it a credit line (7.5 %): interest, no repayment in twelve parts. The limit is what is drawn. Everything unused = unknown = 0 | |
| Tax | paid; else charged; else the legal rate (25.57 %). Never above that rate on the profit of the year (cut in 42 %: eight in ten of those made no profit that year) | |
| Machines | what was bought in the year | none in the report = 0 |
| What the owners take | dividends, never above what the year left (cut in 2.4 %) | none in the report = 0 |
| People | wages / 98,571 dollars (47.39 an hour, private employers, BLS, September 2026, x 2,080 hours). It only decides the size class of the chances and the pay of the key person | |
| What managers can cut | the defaults of the page: a fifth of wages, three tenths of other fixed costs, 30 days to do it | |
| Insurance, taxes owed today, imports, platforms | unknown = none | |

**What public accounts do not say, and what that takes away.** They do not name customers or suppliers. So four of the fifteen blows cannot be tried: a large customer leaves, goes bust or pays late, and a key supplier stops. Two more need something not
known: a platform that closes and a jump of the currency. Two need a credit line and are tried only where one is drawn. What is left for everybody: sales fall, a cyberattack, the premises closed, a claim, dearer staff; dearer supplies, when what is bought weighs 5 % of sales;
and the loss of a key person, when a tenth of sales depends on one, which the library assumes under 50 people and, in the bad case, up to 249.
So the count of blows here is a count **without the blows that owners fear most**, and it can only come out higher than on the page.

## 4. The run

`runPlain` of the core with the options of the page: 10,000 random years, seed 1, the library of real sales, normal chances, no common crisis, core and engine frozen in a copy before starting. The fingerprint of all the code and data goes with the results.
If the core of version 2 changes the form of its input, only the form of the translation may change, and it is written here.

## 5. Scores and measures, fixed now

Scores, from risky to safe:
- **(b), primary**: share of the 10,000 random years in which cash runs out. Equal shares are ties and count half.
- (a) the average year: day on which cash runs out if nothing changes, earlier = riskier; ties, and the companies that do not run out, by the lowest money left (cash plus unused credit) over the costs of a year, lower = riskier.
- (c) blows needed, as the page counts them: 0, 1, 2, more than two.
- (d), only secondary: (b), with equal shares put in the order of (a). In the early years, 27 % of the companies have no year that runs out and 21 % have all of them: within those groups (b) alone says nothing, and the riskiest tenth is all of it a tie.

**Primary measure:** area under the curve of (b), bankruptcies within 12 months, the three test years together. Interval: 2,000 draws of companies (all the reports of a company go together), 95 %, seed 20261223.

Beside it, on the same companies and the same draws: months of cash at the current burn, Altman Z'', the regression fitted on past bankruptcies, the first simulation, and the one average future of the first program. Also the share of bankruptcies in the riskiest tenth.

Secondary, all of them published: 18 months; sales of a million or more, and under; each year alone; (a), (c) and (d) in every table; only the companies that get through the average year (does the program say anything beyond «already running out»?); the early years; bankruptcies by tenth.

**Table of blows needed**: bankruptcies among companies that need 0, 1, 2 and more than two, with intervals, and the last two joined, because the first test could not tell them apart. Beside it, four groups of the same sizes made with months of cash alone, with Altman, with the first simulation and with the regression. The same table again with companies that sell a million or more: under that, almost no company needs one or two blows, because blows to sales do nothing to it.

## 6. Two checks that the auditor asked for

- Without the filings made by a subsidiary and not by the listed company. He counted five; reading the filings there are **six**: Iconic Brands (TopPop), UpHealth, AERWINS (A.L.I. Technologies), RVL Pharmaceuticals, Wejo, and One World Products (its Colombian subsidiary).
- Without the reports that close in October.

## 7. How the results will be read, whatever they are

- «Better than X» only if the whole interval of the difference is above zero; «worse than X» if it is all below; if not, «no difference could be shown».
- A step of the table of blows (0 to 1, 1 to 2 or more) is claimed only if the whole interval of its difference is above zero.
- If (b) is worse than the first program, the page shows the lower figure and the 0.78 goes to the evidence page, with the name of the program it belongs to.
- If (a) ranks as well as (b), the page says that the random years add nothing to the ranking.
- The share of years is never called a chance of bankruptcy.

## 8. What can go wrong, said beforehand

- The program has no new money and no renewal of loans. Listed companies raise money all the time: in the check with the real following year the change of cash cannot be told from the accounts at all (rank correlation 0.03), although the cash that the business itself makes or burns can (0.83). So many
  companies «already running out» will not go bankrupt.
- 16 % of the companies sell nothing. For them no blow to sales does anything, and nearly all random years are the same year.
- The largest debts of some companies are under names of their own and are not seen.
- Listed companies of one country. It says nothing about small private companies, which are the ones the page is for.

## 9. Order

`01_extra_tags.py` · `02_translate.py` · `python -m unittest test_translate` · `03_checks.py` · `04_run.py <workshop> fit` · `05_measure.py --rehearsal` (invented outcomes) · `seal.py <workshop> write` — **up to here on 23-Dec, without outcomes** — then, once the core is
final: `seal.py <workshop> check` · tests and `same_as_page.ts` again · `04_run.py <workshop> fit` and `test` · `05_measure.py`, which refuses to run twice. Scores of single companies stay in the workshop: they are about companies that are alive.
