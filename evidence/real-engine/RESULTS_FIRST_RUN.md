> History. These are the results of the first run (23-Dec-2026, 08:17), as they were published, before errors of the program were corrected. The results that count are in [RESULTS.md](RESULTS.md).

# The page's own engine on companies that really went bankrupt: results

**The program that visitors use ranks the companies that went bankrupt within a year better than counting months of cash (0.769 against 0.710) and better than the Altman score (0.715), and worse than a formula trained on past bankruptcies (0.816).**
0.5 is a coin, 1 is perfect. The random years add nothing to that ranking: one average year, without chance, gives 0.767.

This is a second look at outcomes that were already used once, by a program with no setting fitted on them. The plan was committed before any score was joined to an outcome ([REGISTRO.md](REGISTRO.md)): in the history of the repository it is the commit of 07:01 of 23-Dec-2026,
«Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome».
The test years were run once, the same day from 08:05 to 08:14, and joined and measured once, by 08:17. The translation of the accounts and its checks are in [CHECKS.md](CHECKS.md).

## 1. The ruler

5,567 yearly reports of 2022, 2023 and 2024, of 2,353 companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets. 107 were followed by a bankruptcy filing within 365 days.
The first line is the primary measure. Intervals: 2,000 draws of companies.

| Rule | Area under the curve | 95 % interval | Engine minus this rule | 95 % interval | Read as | Bankruptcies in the riskiest tenth |
|---|---|---|---|---|---|---|
| Share of random years that run out of cash | 0.769 | 0.741 to 0.796 | | | | 22 % |
| Average year: day on which cash runs out | 0.767 | 0.736 to 0.799 | +0.002 | -0.015 to +0.018 | no difference could be shown | 24 % |
| Number of blows needed | 0.769 | 0.741 to 0.796 | 0.000 | -0.013 to +0.013 | no difference could be shown | 24 % |
| Share of random years; equal shares ordered by the average year | 0.769 | 0.739 to 0.800 | 0.000 | -0.014 to +0.013 | no difference could be shown | 25 % |
| Months of cash at current burn | 0.710 | 0.665 to 0.754 | +0.059 | +0.024 to +0.096 | engine better | 22 % |
| Altman Z'' | 0.715 | 0.673 to 0.754 | +0.054 | +0.019 to +0.089 | engine better | 22 % |
| Logistic regression on ratios, fitted on past bankruptcies | 0.816 | 0.774 to 0.852 | -0.047 | -0.086 to -0.005 | engine worse | 45 % |
| First simulation (the simpler monthly program) | 0.779 | 0.748 to 0.810 | -0.010 | -0.027 to +0.006 | no difference could be shown | 25 % |
| First program, one average future | 0.763 | 0.732 to 0.796 | +0.006 | -0.011 to +0.022 | no difference could be shown | 25 % |

- **Better than months of cash and than Altman: yes.** Both intervals are above zero.
- **The trained formula is better, and now the whole interval says so.** In the first test that interval touched zero. It also catches 45 % of the bankruptcies in its riskiest tenth, about double.
- **Against the first, simpler program: no difference could be shown.** The figure is a little lower (0.769 against 0.779), so the page must use 0.77 and not 0.78. With sales of a million or more the engine is clearly the lower one (0.808 against 0.824, difference -0.016, interval -0.032 to -0.002).
- **Chance adds nothing to the ranking.** Share of random years, the average year and the count of blows rank the same (0.769, 0.767, 0.769). The random years answer another question: what would happen if.

The result is close to the first one, neither much better nor much worse, and the two programs put the companies in nearly the same order (rank correlation 0.93). The areas were computed again with another library (scikit-learn), and the four older rules give their published figures to the fourth decimal.

## 2. Ties, and score (d)

| Random years that run out | Reports | Went bankrupt | Share |
|---|---|---|---|
| no year | 1,256 | 0 | 0.00 % |
| up to 1 % of the years | 1,165 | 6 | 0.52 % |
| 1 to 10 % | 777 | 5 | 0.64 % |
| 10 to 50 % | 362 | 5 | 1.38 % |
| 50 to 90 % | 123 | 5 | 4.07 % |
| over 90 %, not all | 189 | 13 | 6.88 % |
| every year | 1,695 | 73 | 4.31 % |

- 23 % of the companies have no random year that runs out and 30 % have all of them. Within each group the share says nothing, so its «riskiest tenth» is a tie among 1,695 companies and its 22 % is only a proportional part.
- Putting the ties in the order of the average year (score d) changes nothing in the ranking (0.769) and gives 25 % in the riskiest tenth. Months of cash: 22 %.
- **The share is not a chance of bankruptcy.** Where every one of the 10,000 years ran out, 4.3 % went bankrupt.
- The registered table by tenths is in the raw figures but it is not shown: the last three tenths all have a share of 100 % and only the order of the file told them apart. The bands above take its place, and were chosen after the run.

## 3. Blows needed and bankruptcies

| Blows needed | Went bankrupt | Share | 95 % interval |
|---|---|---|---|
| 0 | 88 of 1,940 | 4.54 % | 3.70 % to 5.56 % |
| 1 | 14 of 1,026 | 1.36 % | 0.81 % to 2.28 % |
| 2 | 1 of 250 | 0.40 % | 0.07 % to 2.23 % |
| more than 2 | 4 of 2,351 | 0.17 % | 0.07 % to 0.44 % |
| 2 or more | 5 of 2,601 | 0.19 % | 0.08 % to 0.45 % |

| Step | Difference | 95 % interval | Can be claimed |
|---|---|---|---|
| 0 against 1 | 3.17 points | 2.02 to 4.38 | yes |
| 1 against 2 or more | 1.17 points | 0.50 to 1.97 | yes |
| 1 against 2 | 0.97 points | -0.15 to 1.97 | no |
| 2 against more than 2 | 0.23 points | -0.30 to 1.13 | no |

- **Two steps can be claimed: from none to one, and from one to two or more.** The same two hold in the reports of 2017, 2018, 2019 and 2021 (3.1 %, 1.1 % and 0.3 %), at 18 months (6.1 %, 2.0 % and 0.5 %) and with sales of a million or more (6.1 %, 1.4 % and 0.2 %).
- **Two and more than two cannot be told apart**, as in the first test: they go together.
- 35 % of the companies were already running out of cash with no blow, and **95.5 % of those did not go bankrupt within a year**. The engine has no new money and no renewal of loans; listed companies raise money, cut or sell.
- Of the 107, 88 needed no blow, 14 one, 1 two and 4 more than two. So this says nothing about companies that fall by two blows together.

**The bars need something beside them.** Any rule that ranks well makes a slope like this one. The engine and four other rules, in groups of the same sizes:

| Groups of the same sizes, by | riskiest 1,940 | next 1,026 | safest 2,601 |
|---|---|---|---|
| blows needed (this engine) | 88: 4.54 % | 14: 1.36 % | 5: 0.19 % |
| months of cash | 79: 4.07 % | 13: 1.27 % | 15: 0.58 % |
| Altman | 67: 3.45 % | 26: 2.53 % | 14: 0.54 % |
| first simulation | 85: 4.38 % | 18: 1.75 % | 4: 0.15 % |
| regression | 89: 4.59 % | 11: 1.07 % | 7: 0.27 % |

Months of cash alone gives 4.1 %, 1.3 % and 0.6 %. The slope of the engine is a little steeper at the safe end; this table was not planned as a test of that, and it is not claimed.

## 4. Other samples

All registered, none left out. No correction was made for looking at ten.

| Sample | Reports | Bankruptcies | Engine | Months of cash | Altman | Regression | First simulation | Average year of the engine | Engine against months of cash | Engine against Altman |
|---|---|---|---|---|---|---|---|---|---|---|
| 2022 to 2024, 18 months | 5,567 | 152 | 0.754 | 0.696 | 0.706 | 0.797 | 0.763 | 0.751 | +0.059 (+0.028 to +0.092) | +0.049 (+0.013 to +0.088) |
| sales of one million or more, 12 months | 4,035 | 87 | 0.808 | 0.743 | 0.747 | 0.841 | 0.824 | 0.798 | +0.065 (+0.029 to +0.102) | +0.061 (+0.023 to +0.098) |
| sales under one million, 12 months | 1,532 | 20 | 0.701 | 0.684 | 0.659 | 0.723 | 0.729 | 0.750 | +0.018 (-0.072 to +0.123) | +0.043 (-0.072 to +0.152) |
| reports of 2022, 12 months | 1,989 | 51 | 0.786 | 0.747 | 0.748 | 0.792 | 0.784 | 0.777 | +0.039 (-0.008 to +0.092) | +0.038 (-0.010 to +0.091) |
| reports of 2023, 12 months | 1,865 | 39 | 0.776 | 0.725 | 0.725 | 0.832 | 0.787 | 0.781 | +0.051 (+0.003 to +0.108) | +0.051 (-0.006 to +0.105) |
| reports of 2024, 12 months | 1,713 | 17 | 0.715 | 0.571 | 0.650 | 0.836 | 0.755 | 0.710 | +0.144 (+0.050 to +0.236) | +0.065 (-0.008 to +0.144) |
| without the six filings of a subsidiary only | 5,561 | 101 | 0.768 | 0.702 | 0.713 | 0.813 | 0.775 | 0.763 | +0.066 (+0.029 to +0.104) | +0.055 (+0.021 to +0.090) |
| without the years that close in October | 5,521 | 107 | 0.769 | 0.710 | 0.714 | 0.815 | 0.778 | 0.767 | +0.059 (+0.024 to +0.095) | +0.054 (+0.016 to +0.090) |
| only companies that get through the average year | 3,627 | 19 | 0.786 | 0.536 | 0.653 | 0.794 | 0.797 | 0.763 | +0.251 (+0.073 to +0.427) | +0.134 (-0.014 to +0.276) |
| 2017, 2018, 2019 and 2021, 12 months (seen before by the first test) | 6,966 | 83 | 0.761 | 0.670 | 0.736 | - | 0.781 | 0.766 | +0.090 (+0.048 to +0.141) | +0.025 (-0.020 to +0.069) |

- The lead over months of cash is seen in 2023 and in 2024, and not in 2022 alone. **The lead over Altman is not seen in any single year, nor in the reports of 2017, 2018, 2019 and 2021.** It needs the three test years together.
- With sales under a million (20 bankruptcies) no lead can be shown over anything.
- Among the companies that get through the average year (19 bankruptcies in 3,627), the share of random years still ranks (0.786) where months of cash does not (0.536). It is the only sign that the program says something beyond «already running out», and it rests on 19 cases.
- **Filings of a subsidiary only: six of the 107** (Iconic Brands, UpHealth, AERWINS, RVL Pharmaceuticals, Wejo and One World Products; the audit of the first test had counted five). Without them, 0.768 against 0.702 and 0.713: nothing changes.
- Years that close in October: nothing changes. This program uses no quarterly figure.

## 5. What could not be tried

Public accounts do not name customers or suppliers. Four of the fifteen blows were therefore never tried: a large customer leaves, goes bust or pays late, and a key supplier stops. Neither were a platform that closes and a jump of the currency, because the accounts used do not say who depends on them.
The two blows of a credit line were tried only where one is drawn (7 % of the reports). So **this test says nothing about the part of the page that looks at the largest customer**, and with those names the count of blows could only be the same or lower.

## 6. The ones it missed

Five companies needed two blows or more and went bankrupt within a year. In all five the report showed cash for more than a year at the pace of the last one, or a business that was earning cash, and no debt due that could be seen. The accounts did not show it, and the engine did not either.
One is public and closed: **InVivo Therapeutics** (28 of 10,000 years out of cash, «more than two blows»). Its decisive trial failed eight days after the figures were public.

Looked at afterwards: none of the 1,256 companies with no year out of cash went bankrupt within a year. Among as many of the safest by other rules: months of cash 8, Altman 3, the trained formula 3, the first program 1 or 2 (ties split).

## 7. The eight closed cases of the first test, in this engine

Chosen by hand after the first test, because they are known and closed. They illustrate; they prove nothing.

| Company | Figures public on | Filing | Years out of cash, of 10,000 | Average year runs out on day | Blows needed | Riskier than |
|---|---|---|---|---|---|---|
| SmileDirectClub | 2023-02-28 | 2023-10-02 | 10,000 | 149 | 0 | 80 % |
| Tattooed Chef | 2023-05-15 | 2023-07-06 | 10,000 | 29 | 0 | 92 % |
| Waitr Holdings (ASAP) | 2023-04-17 | 2024-04-02 | 9,928 | 149 | 0 | 68 % |
| AppHarvest | 2023-03-15 | 2023-07-24 | 10,000 | 89 | 0 | 85 % |
| Shift Technologies | 2023-03-31 | 2023-10-10 | 10,000 | 239 | 0 | 74 % |
| Proterra Inc | 2023-03-17 | 2023-08-08 | 9,997 | 269 | 0 | 69 % |
| Cue Health | 2024-03-13 | 2024-05-28 | 10,000 | 179 | 0 | 78 % |
| InVivo Therapeutics | 2023-03-01 | 2024-02-01 | 28 | gets through | more than two | 32 % |

Place by score (d). Only Tattooed Chef is in the riskiest tenth: «caught» may be said only of that one.

## 8. What was run

- Core: tag `core-v2`, the commit of 07:45, «Core version 2: taxes, stock, wages that follow customers…» (`core/src` and `data`). Engine: tag `engine-1.3.2`, the commit of 07:49, «Engine 1.3.2 final, documents in English» (`engine/src`). Taken with `git archive`. Fingerprint of all of it: 416f4e52787b38369c0b1a18a28ffe65f130c39a16c5aedd40870621ce5329c4.
- Before the test: seal of the plan and of the translated companies the same; 14 tests of the translation pass; `runPlain` gives the same as the function behind the page in 24 of 24 companies; the early years with the final code give the four figures of the dry run for all 6,966 companies, to the last digit.
- The test: 5,567 companies, no error, 10,000 years each, seed 1, 9 minutes with three processes. The scripts of the plan were not changed; `scripts/06_report.py`, written afterwards, only turns their figures into these tables and into `for_page.json` (now under `first_run`).
- Scores of single companies are not in the repository: they are about companies that are alive.

## 9. Limits

- Listed companies of one country. **Nothing here was tested on small private companies, which are the ones the page is for.**
- Same outcomes as the first test, and the author of the translation knew its published results. Nothing was fitted, but it is not a fresh sample.
- 107 bankruptcies; 17 of them in the reports of 2024.
- Reports filed late or without the usual lines are out, and late filers fail more.
- Yearly accounts do not say wages, seasons, unused credit or who the customers are: those were typical figures or zero (REGISTRO.md, section 3).
