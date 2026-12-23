# The page's engine on small and medium companies of Poland: what will be done, written before looking

Written on 23-Dec-2026, before any score of this program was joined to any outcome of this set. Seal: [SEAL.txt](SEAL.txt). Checks made without outcomes: [CHECKS.md](CHECKS.md).

## 0. What kind of test this is
- The test on listed companies ([../real-engine/RESULTS.md](../real-engine/RESULTS.md)) says nothing about small private ones, which are those the page is for. This one uses a public set of Polish companies, more than nine in ten of them small or medium by their money.
- **The first look at this set by this program.** Nothing was fitted on it. It runs once and it is published whatever comes out.
- What the author knew when he wrote this: the published description of the set, with how many went bankrupt in each file, and the results of the test on listed companies. He did not look at who went bankrupt beside any figure: every script throws away the last column when it reads, except one line of `03_measure.py`.
- The set gives 64 ratios and not the accounts. **The accounts were worked back from the ratios; the companies are not invented, but one thing in them is typical and not theirs: how their costs are split** (section 4).

## 1. Question
With one year of accounts, does the program rank the companies that went bankrupt within the next year above the ones that did not, and better than simple rules? And do bankruptcies go down with the number of blows it says a company can take?

## 2. The set, and how it was made
- «Polish companies bankruptcy», UCI repository 365, from the Emerging Markets Information Service, licence CC BY 4.0: https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data . Five files; the names mislead: `5year.arff` holds the accounts whose outcome is known **one** year later, and `1year.arff` five years later.
- Main file: `5year.arff`, 5,910 rows, 410 bankrupt. Second horizon: `4year.arff`, status two years later, 9,792 rows, 515 bankrupt.
- **The bankrupt ones are of 2000 to 2012 and the others of 2007 to 2013**, and there is one bankrupt for every thirteen others. So: (a) shares of bankrupt companies here are shares of the set, never a frequency of real life; (b) part of what any rule sees may be the years and not the company. The set does not say the year of each row, so this cannot be taken out.
- It does not say which companies are listed, nor their sector. At the end of 2013, 450 companies were listed on the main market of Warsaw and 445 on NewConnect (Warsaw Stock Exchange, report of 2013), against more than ten thousand in these files: most of them are not listed, and it cannot be said which.
- Money: the amounts are read as thousands of zlotys. The set does not say it. As zlotys, the median company would own 3,700 euros; as thousands, 3.7 million. The ranking hardly depends on it: only the size of a claim is in money.

**Size** (section 1 of the checks). Of the 5,818 companies that can be rebuilt in the main file, by the European limits of sales or assets, without people, which the set does not give: micro 38 %, small 36 %, medium 18 %, large 7 %. Median sales 5.3 million euros, median assets 3.7 million. Zlotys at the average rate of 2008 to 2013.

**The same company in several files.** There is no identifier, but sales divided by their growth give the sales of the year before, and the files keep the order: 96 % of the companies of the main file are found in `4year.arff`. A ratio that the search does not use (the results of three years added) confirms 97 % of them.
Inside one file no company appears twice, apart from 60 repeated rows, which are left out. So each row counts as one company and the intervals are drawn by rows. The other files are used only to train a rival and for the second horizon, never added to the main one: that would count the same company several times.

## 3. From the ratios back to the accounts
Only identities. Two roads to the same amount agree to four or five digits (CHECKS.md, section 2).

| Amount | From |
|---|---|
| Total assets | working capital in money (X55) over working capital on assets (X3); its logarithm (X29) agrees |
| Short-term liabilities, total liabilities, current assets | X51, X2, X4 |
| Sales | X63, sales over short-term liabilities; X64 agrees. X9, «sales over assets», is something else in 38 % of the rows and is not used |
| Inventory, receivables | days of sales, X20 and X44 |
| **Cash** | total liabilities less X30 times sales: X30 is the only ratio with cash alone. It is not mixed with receivables or short-term investments |
| Results: operating, before tax, after tax | X22, X18, X1 |
| Depreciation | X26 |
| Net financial cost | operating result less result before tax, if it is positive |
| Tax | result before tax less result after tax, if it is positive |

**Cash was the doubt.** X5, which nobody uses here to rebuild anything, holds cash plus receivables over the costs of a day. The cash worked back from X30 and that of X5 differ by half a day of sales in the median company and by 4.2 days or less in 95 % of them; the order of the companies is nearly the same (0.96). It lies between zero and all liquid assets in 99.3 %.

## 4. From the accounts to a company of the engine

| Field | What goes in | Kind |
|---|---|---|
| Sales, cash, days to collect | as above. One crowd of customers | identity |
| What running the company costs in a year | sales less operating result, without depreciation | identity |
| Split of those costs: goods that move with sales, wages, rent, others | wages 10.5 %: Poland, businesses outside finance, 2008 to 2013, personnel over personnel plus purchases (Eurostat, sbs_na_sca_r2). The rest, 77 % goods, 2 % rent and 11 % others: mean of factories, shops and construction in `data/sectors.json` | **typical, not theirs** |
| Days of stock, days to pay | inventory over goods; all short-term liabilities over what is bought. The set does not split bills of suppliers from short bank loans | identity over a typical split |
| Interest | net financial cost of the year, paid in twelve parts | identity |
| Tax | that of the year | identity |
| Machines bought | depreciation: what keeps a company the size it is, the rule of `data/sectors.json` | assumed |
| Repayment of loans, unused credit, what the owners take | unknown = 0 | missing |
| Sector | unknown. The program takes its general figures: how sales move, how much depends on the premises | typical |
| Season, imports, platforms, names of customers and suppliers, insurance | unknown = none | missing |
| People | wages over 45,763 zlotys, the cost of an employee in the same table of Eurostat | estimated |

Left out: rows without one of the needed amounts, without sales, or with a cash under zero or above current assets: 32 of 5,850.

## 5. The run
`runPlain` with the options of the page: 10,000 random years, seed 1, library of real sales, normal chances. Core, tag `core-v2.3.2` (28c4183); engine, tag `engine-1.4.1` (300ad18). In zlotys and with Poland as country, so the program uses the chances it has for that kind of economy.

> **Amendment of 23-Dec-2026, 13:35, before any score of the main file existed.** The core named above is not the one that will run. The program is being corrected for the last time (`CHANGES_V4.md`: every pair of blows searched, a limit of 1.5 times the normal month to what a simulated company can sell, how often blows happen), and
> this set deserves one look and not two. The core and the engine will be the final ones of that correction; their tags and commits are written in RESULTS.md, and they are fixed before the run. Nothing else of the plan changes. If the final core asks for its input or gives its output in another form, only that form is
> adapted, and RESULTS.md says it. The trial figures of section 8 and of CHECKS.md, section 6, are of the core named above.

**Our library and this set.** One figure of our library of blows was worked out from this same set, without its outcomes: how often sales fall 10 % or more in a year (`data/blows.json`, fall in sales). It does not reach these scores: when the library of real sales is loaded, as here and on the page, the chance and the size of that blow come from it.

## 6. Scores and measures
From risky to safe, as in the test on listed companies: **(b), primary**, share of random years in which cash runs out; (a) the average year; (c) blows needed; (d) b, with its ties in the order of a.

**Primary measure: area under the curve of (b) in `5year.arff`.** Interval of 95 %, 2,000 draws of companies, seed 20261223.

Rulers beside it, from the same rebuilt accounts and the same draws:
1. **Months of cash**, two forms, because in these companies one has many ties: months at the pace at which cash is lost (result plus depreciation under zero; 15 % of the companies; the rest tied as safest), and months of costs held in cash.
2. **Altman Z''** for companies that do not trade: 6.56 working capital, 3.26 equity beyond share capital, 6.72 operating result, 1.05 equity over liabilities. The ratio «retained earnings» of the set is zero in 38 % of the rows, so it is not used.
3. **A regression on the same accounts** (twelve ratios, the recipe of the first test), trained on `4year.arff`, another year of the set with the status two years later. Trained in five parts: when it is asked about a company, that company was not in its training, as far as the links can tell (96 %). Also without the size, because size may only say the year.

Secondary, all published: small and medium together, and each size apart; only the companies that get through the average year; `4year.arff`, status two years later; the companies by bands of the share.

**Table of blows needed**: 0, 1, 2, more than two, and the last two joined, with intervals. It will be lopsided: the median company holds cash for nine days of sales, and in the trial of section 8 seven in ten needed one blow. As the shares are of the set, «times the average of the set» goes beside them. Four groups of the same sizes made with each ruler, beside it.

**What depends on the typical split.** The main file is run twice more, with all companies as factories (wages 19 %, goods 68 %) and as services (wages 46 %, goods 25 %). If the area moves more than 0.02 with either, the page says that the result depends on a figure that is not of the companies.

## 7. How it will be read, whatever it is
«Better» only if the whole interval of the difference is above zero, «worse» if it is all below; if not, «no difference could be shown».

| If | then we say |
|---|---|
| **Well**: (b) is better than both forms of months of cash and than Altman | «On 5,818 Polish companies, more than nine in ten small or medium, it ranks the ones that went bankrupt within a year better than counting months of cash and than the Altman score», with the area, the regression beside it, and that the accounts were worked back from ratios |
| **Equal**: it is not better than one of them | the area, and «in smaller companies no advantage over [that rule] could be shown». The claim on listed companies stays, with the word «listed» in it |
| **Badly**: it is worse than one of them, or its interval holds 0.5 | «in smaller companies it ranks worse than [that rule]», on the page, in the same place and size as the other test |
| A step of the table of blows is not above zero with its interval | that step is not claimed for smaller companies |
| The regression is better | it is said |

**Added on 23-Dec-2026, 13:35, before any score of the main file existed.**

*Better than one form of months of cash and not than the other.* It is not «well». We say «better than» only of the form that it beats and, in the same sentence, that no advantage over the other could be shown. Where one figure of months of cash is shown, it is always that of the form that does best.
The same with Altman. When several cases are true at once, the worst one is said.

*The sentence for the page*, for an owner, is chosen by the result and written now (`scripts/say.py`, which fills in the figures). «The right one» is the area under the curve: of a pair made of one company that went bankrupt and one that did not, how often the first is placed as riskier, ties as half. All of them start with:
«We also tried it on 5,818 companies of Poland, more than nine in ten of them small or medium, with accounts worked back from ratios.»

| Case | It goes on |
|---|---|
| Well | «Between one that went bankrupt within a year and one that did not, it points at the right one B times in 100; the best way of counting months of cash gets M, the Altman score Z, and tossing a coin 50.» |
| Better than some and not than others | «… it points at the right one B times in 100. That is more than [the rules it beats, with their figure], but no advantage over [the others, with their figure] could be shown.» |
| Equal to all | «… B times in 100. The best way of counting months of cash gets M and the Altman score Z: no advantage over either could be shown.» |
| Worse than any of them | «… B times in 100. [That rule] does better: to know which small company is in danger, use that before this page.» |
| Its interval holds 0.5 | «It could not tell the ones that went bankrupt within a year from the others better than tossing a coin: do not use this page to know which small company is in danger.» |
| And if the regression is better | «A formula trained on past bankruptcies gets R.» |
| And if the area moves more than 0.02 with another split of the costs | «The result moves if their costs are split in another way, and the ratios do not say how they were.» |

(The number of companies may go down by a few: if two rows with the same ratios turn out to have different outcomes, both are left out and counted.)

## 8. What it cannot say, even if it comes out well
- How many companies go bankrupt, or the chance of one: the set was made with many more bankrupt ones than there are.
- That the program was tested on the real accounts of these companies. It was tested on accounts worked back from their ratios, with a typical split of costs.
- Anything about large customers, key suppliers or credit lines: the set does not have them, and they are the heart of the page. Without a line of credit the program is harder on these companies than life: in a trial with 3,000 rows of another file it ran out in 25 % of the random years and in 10 % of the average ones. Only the order is measured, not the level.
- That it is the best way to rank these companies. Models trained on this very set with its 64 ratios are expected to do much better; this program never learned from a bankruptcy.
- Companies of today: these are accounts of 2000 to 2013, of one country.
- That the lead, if there is one, is of the company and not of its years (section 2).
- That it was checked with owners: an owner knows things that no set has.

## 9. Order
`test_rebuild` · `01_checks.py` · `02_run.py` on a sample of another file · `03_measure.py --rehearsal`, with invented scores and invented outcomes · `seal.py write` — **up to here without outcomes** — then, with the go: `seal.py check` · `02_run.py` for `one_year`, `two_years`, `one_year_factory`, `one_year_services` · `03_measure.py`, which refuses to run twice · `say.py` · RESULTS.md. Scores by row stay in the workshop.
