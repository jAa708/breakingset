> History. These are the results of the second run (23-Dec-2026, 11:18), as they were published, before the last corrections of the program. The results that count are in [RESULTS.md](RESULTS.md).

# The page's own engine on companies that really went bankrupt: results

**The program that visitors use ranks the companies that went bankrupt within a year better than counting months of cash (0.768 against 0.710) and better than the Altman score (0.715), and worse than a formula trained on past bankruptcies (0.816).**
0.5 is a coin, 1 is perfect. The random years add nothing to that ranking: one average year, without chance, gives 0.767.

**These are the figures of the second run, made with the corrected program.** The first run gave 0.769. Correcting the program made the ranking one thousandth worse, and no claim changes.

| | First run | Second run |
|---|---|---|
| Why | the test that was planned | a blind review found errors in the program, some of them in what it answers; they were corrected and the test repeated |
| Plan | [REGISTRO.md](REGISTRO.md), commit of 23-Dec-2026 07:01 | [SECOND_RUN.md](SECOND_RUN.md), commit of 23-Dec-2026 10:38: the same test, word for word |
| Results | [RESULTS_FIRST_RUN.md](RESULTS_FIRST_RUN.md), as they were published | this page |
| Program | core 2 (07:45), engine 1.3.2 (07:49) | core 2.3 (10:48), engine 1.4.1 (10:17) |
| Run on the test years | once, 08:05 to 08:14; measured by 08:17 | once, 11:06 to 11:11; measured by 11:18 |

All of it uses outcomes that an earlier, simpler program had already used ([../failures/resultados.md](../failures/resultados.md)). The second run is the third look at them: it checks that the corrected program still does what was said of the first one. **It is not new evidence.**
Nothing was fitted on bankruptcies in either run. The companies given to the program are the same file in both, sealed before the first run. The translation of the accounts and its checks are in [CHECKS.md](CHECKS.md).

## 1. The ruler, both runs

5,567 yearly reports of 2022, 2023 and 2024, of 2,353 companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets. 107 were followed by a bankruptcy filing within 365 days.
The first line is the primary measure. Area under the curve and its 95 % interval, from 2,000 draws of companies.

| Rule | First run | Second run | Second engine minus this rule | 95 % interval | Read as | Riskiest tenth, first run | Riskiest tenth, second run |
|---|---|---|---|---|---|---|---|
| Share of random years that run out of cash | 0.769 (0.741 to 0.796) | 0.768 (0.740 to 0.794) | | | | 22 % | 22 % |
| Average year: day on which cash runs out | 0.767 (0.736 to 0.799) | 0.767 (0.736 to 0.799) | +0.001 | -0.016 to +0.017 | no difference could be shown | 24 % | 24 % |
| Number of blows needed | 0.769 (0.741 to 0.796) | 0.769 (0.740 to 0.796) | -0.001 | -0.014 to +0.011 | no difference could be shown | 24 % | 24 % |
| Share of random years; equal shares ordered by the average year | 0.769 (0.739 to 0.800) | 0.769 (0.739 to 0.800) | -0.001 | -0.014 to +0.012 | no difference could be shown | 25 % | 25 % |
| Months of cash at current burn | 0.710 (0.665 to 0.754) | 0.710 (0.665 to 0.754) | +0.058 | +0.023 to +0.094 | engine better | 22 % | 22 % |
| Altman Z'' | 0.715 (0.673 to 0.754) | 0.715 (0.673 to 0.754) | +0.053 | +0.018 to +0.088 | engine better | 22 % | 22 % |
| Logistic regression on ratios, fitted on past bankruptcies | 0.816 (0.774 to 0.852) | 0.816 (0.774 to 0.852) | -0.048 | -0.087 to -0.006 | engine worse | 45 % | 45 % |
| First simulation (the simpler monthly program) | 0.779 (0.748 to 0.810) | 0.779 (0.748 to 0.810) | -0.011 | -0.028 to +0.005 | no difference could be shown | 25 % | 25 % |
| First program, one average future | 0.763 (0.732 to 0.796) | 0.763 (0.732 to 0.796) | +0.005 | -0.012 to +0.021 | no difference could be shown | 25 % | 25 % |

- **Better than months of cash and than Altman: yes, in both runs.** The whole intervals are above zero.
- **The trained formula is better, in both.** It also catches 45 % of the bankruptcies in its riskiest tenth, about double.
- **Against the first, simpler program: no difference could be shown** (0.768 against 0.779). With sales of a million or more the engine is the lower one (0.806 against 0.824).
- **Chance adds nothing to the ranking.** Share of random years, the average year and the count of blows rank the same (0.768, 0.767, 0.769). The random years answer another question: what would happen if.

## 2. What the corrections changed

The difference on the same companies, with the same draws:

| Same companies, second run minus first | First run | Second run | Difference | 95 % interval | Read as |
|---|---|---|---|---|---|
| Share of random years that run out of cash | 0.7692 | 0.7680 | -0.0012 | -0.0018 to -0.0005 | lower |
| Average year: day on which cash runs out | 0.7674 | 0.7673 | -0.0001 | -0.0002 to -0.0000 | lower |
| Number of blows needed | 0.7695 | 0.7693 | -0.0002 | -0.0005 to -0.0001 | lower |
| Share of random years; equal shares ordered by the average year | 0.7695 | 0.7687 | -0.0008 | -0.0014 to -0.0003 | lower |
| 2022 to 2024, 18 months: random years | 0.7543 | 0.7532 | -0.0012 | -0.0018 to -0.0006 | lower |
| sales of one million or more, 12 months: random years | 0.8080 | 0.8064 | -0.0016 | -0.0025 to -0.0008 | lower |
| sales under one million, 12 months: random years | 0.7014 | 0.7014 | +0.0000 | +0.0000 to +0.0000 | no difference could be shown |
| reports of 2022, 12 months: random years | 0.7859 | 0.7844 | -0.0015 | -0.0026 to -0.0005 | lower |
| reports of 2023, 12 months: random years | 0.7760 | 0.7751 | -0.0009 | -0.0022 to +0.0003 | no difference could be shown |
| reports of 2024, 12 months: random years | 0.7151 | 0.7141 | -0.0009 | -0.0023 to +0.0005 | no difference could be shown |
| without the six filings of a subsidiary only: random years | 0.7680 | 0.7669 | -0.0012 | -0.0018 to -0.0006 | lower |
| without the years that close in October: random years | 0.7686 | 0.7675 | -0.0011 | -0.0018 to -0.0005 | lower |
| only companies that get through the average year in both runs: random years | 0.7864 | 0.7869 | +0.0005 | -0.0018 to +0.0028 | no difference could be shown |
| 2017, 2018, 2019 and 2021, 12 months (seen before by the first test): random years | 0.7606 | 0.7590 | -0.0016 | -0.0024 to -0.0009 | lower |

**The corrected program ranks a little worse, by about one thousandth, and the interval says that it is not noise.** It is far below anything that would be seen on the page: rounded, the figure is 0.77 in both runs. The two runs put the companies in nearly the same order (rank correlation 0.999).

**Share of random years.** 951 companies change, 264 of them by more than one point in a hundred; in 819 more years run out. Looked at afterwards: about two thirds of that movement (1.5 points on average, 0.5 without it) comes from one correction, costs that were cut and now come back when the money does.
The rest is shared by the others (the wage cut is decided with what is known that day, blows that cannot come together no longer do, the limit of the key person) and was not separated. If costs stayed cut the area would be 0.768 as well.

**Blows needed.** 34 of the 5,567 companies (0.6 %) need another number of blows; 8 of them when two and more than two go together. None of the 34 went bankrupt within a year.

| First run (rows), second run (columns) | 0 | 1 | 2 | more than 2 |
|---|---|---|---|---|
| 0 | 1,940 | 0 | 0 | 0 |
| 1 | 1 | 1,024 | 0 | 1 |
| 2 | 0 | 6 | 241 | 3 |
| more than 2 | 0 | 0 | 23 | 2,328 |

| Why the group changed | Companies | Of them, also when two and more than two go together |
|---|---|---|
| more dates are tried | 29 | 6 |
| another rule or limit | 4 | 1 |
| costs that were cut come back when the money does | 1 | 1 |

- *More dates are tried*: the corrected search looks around the worst dates of each blow and each pair, so it finds that fewer blows are enough. In the reports of 2017, 2018, 2019 and 2021, 43 of 6,966 companies change, 36 of them for this.
- *Costs that were cut come back*: before, they stayed cut for the rest of the year. Now they come back when the money does. One company that got through its average year no longer does; six in the earlier reports need fewer blows.
- *Another rule or limit*: four companies without sales. The program measures the cost of replacing the key person in days of sales, and the corrected one stops at ten years of them. A company without sales enters this test as selling one dollar a day (REGISTRO.md, section 3), so that cost falls from about 58,000 dollars to 3,650, and it needs more blows.
  It comes from how this test writes a company without sales. With the old cost, the four go back to their number.

**What the rule lets us say, before and after:** the same in every line.

| What the rule lets us say | First run | Second run |
|---|---|---|
| engine against months of cash | better | better |
| engine against Altman | better | better |
| engine against the trained formula | worse | worse |
| engine against the first, simpler program | no difference could be shown | no difference could be shown |
| random years against one average year | no difference could be shown | no difference could be shown |
| blows, 0 against 1: test years | holds | holds |
| blows, 1 against 2 or more: test years | holds | holds |
| blows, 1 against 2: test years | cannot be claimed | cannot be claimed |
| blows, 2 against more than 2: test years | cannot be claimed | cannot be claimed |
| blows, 0 against 1: early years | holds | holds |
| blows, 1 against 2 or more: early years | holds | holds |
| blows, 1 against 2: early years | cannot be claimed | cannot be claimed |
| blows, 2 against more than 2: early years | cannot be claimed | cannot be claimed |

## 3. Blows needed and bankruptcies, both runs

| Blows needed | First run | 95 % interval | Second run | 95 % interval |
|---|---|---|---|---|
| 0 | 88 of 1,940 = 4.54 % | 3.70 % to 5.56 % | 88 of 1,941 = 4.53 % | 3.69 % to 5.55 % |
| 1 | 14 of 1,026 = 1.36 % | 0.81 % to 2.28 % | 14 of 1,030 = 1.36 % | 0.81 % to 2.27 % |
| 2 | 1 of 250 = 0.40 % | 0.07 % to 2.23 % | 1 of 264 = 0.38 % | 0.07 % to 2.11 % |
| more than 2 | 4 of 2,351 = 0.17 % | 0.07 % to 0.44 % | 4 of 2,332 = 0.17 % | 0.07 % to 0.44 % |
| 2 or more | 5 of 2,601 = 0.19 % | 0.08 % to 0.45 % | 5 of 2,596 = 0.19 % | 0.08 % to 0.45 % |

| Step | First run | Second run |
|---|---|---|
| 0 against 1 | 3.17 points (2.02 to 4.38), holds | 3.17 points (2.02 to 4.38), holds |
| 1 against 2 or more | 1.17 points (0.50 to 1.97), holds | 1.17 points (0.50 to 1.96), holds |
| 1 against 2 | 0.97 points (-0.15 to 1.97), cannot be claimed | 0.98 points (-0.08 to 1.96), cannot be claimed |
| 2 against more than 2 | 0.23 points (-0.30 to 1.13), cannot be claimed | 0.21 points (-0.30 to 1.07), cannot be claimed |

- **Two steps can be claimed: from none to one, and from one to two or more.** The same two hold in the reports of 2017, 2018, 2019 and 2021 (3.1 %, 1.1 % and 0.3 %), at 18 months (6.1 %, 1.9 % and 0.5 %) and with sales of a million or more (6.1 %, 1.4 % and 0.2 %).
- **Two and more than two cannot be told apart**: they go together.
- 35 % of the companies were already running out of cash with no blow, and **95.5 % of those did not go bankrupt within a year**. The engine has no new money and no renewal of loans; listed companies raise money, cut or sell.
- Of the 107, 88 needed no blow, 14 one, 1 two and 4 more than two, the same as in the first run. So this says nothing about companies that fall by two blows together.

**The bars need something beside them.** Any rule that ranks well makes a slope like this one. The engine and four other rules, in groups of the same sizes (second run):

| Groups of the same sizes, by | riskiest 1,941 | next 1,030 | safest 2,596 |
|---|---|---|---|
| blows needed (this engine) | 88: 4.53 % | 14: 1.36 % | 5: 0.19 % |
| months of cash | 79: 4.07 % | 13: 1.26 % | 15: 0.58 % |
| Altman | 67: 3.45 % | 27: 2.62 % | 13: 0.50 % |
| first simulation | 85: 4.38 % | 18: 1.75 % | 4: 0.15 % |
| regression | 89: 4.58 % | 11: 1.07 % | 7: 0.27 % |

Months of cash alone gives 4.1 %, 1.3 % and 0.6 %. The slope of the engine is a little steeper at the safe end; this table was not planned as a test of that, and it is not claimed.

## 4. Ties, and score (d)

| Random years that run out | Reports | Went bankrupt | Share |
|---|---|---|---|
| no year | 1,256 | 0 | 0.00 % |
| up to 1 % of the years | 1,162 | 6 | 0.52 % |
| 1 to 10 % | 761 | 4 | 0.53 % |
| 10 to 50 % | 371 | 6 | 1.62 % |
| 50 to 90 % | 130 | 5 | 3.85 % |
| over 90 %, not all | 176 | 13 | 7.39 % |
| every year | 1,711 | 73 | 4.27 % |

- 23 % of the companies have no random year that runs out and 31 % have all of them. Within each group the share says nothing, so its «riskiest tenth» is a tie among 1,711 companies and its 22 % is only a proportional part.
- Putting the ties in the order of the average year (score d) changes nothing in the ranking (0.769) and gives 25 % in the riskiest tenth. Months of cash: 22 %.
- **The share is not a chance of bankruptcy.** Where every one of the 10,000 years ran out, 4.3 % went bankrupt.
- The registered table by tenths is not shown: its last three tenths all have a share of 100 % and only the order of the file told them apart. The bands above take its place, and were chosen after the first run.

## 5. Other samples, second run

All registered, none left out. No correction was made for looking at ten. The first run is in the table of differences above.

| Sample | Reports | Bankruptcies | Engine | Months of cash | Altman | Regression | First simulation | Average year of the engine | Engine against months of cash | Engine against Altman |
|---|---|---|---|---|---|---|---|---|---|---|
| 2022 to 2024, 18 months | 5,567 | 152 | 0.753 | 0.696 | 0.706 | 0.797 | 0.763 | 0.751 | +0.057 (+0.026 to +0.090) | +0.047 (+0.012 to +0.086) |
| sales of one million or more, 12 months | 4,035 | 87 | 0.806 | 0.743 | 0.747 | 0.841 | 0.824 | 0.798 | +0.063 (+0.028 to +0.100) | +0.060 (+0.022 to +0.097) |
| sales under one million, 12 months | 1,532 | 20 | 0.701 | 0.684 | 0.659 | 0.723 | 0.729 | 0.750 | +0.018 (-0.072 to +0.123) | +0.043 (-0.072 to +0.152) |
| reports of 2022, 12 months | 1,989 | 51 | 0.784 | 0.747 | 0.748 | 0.792 | 0.784 | 0.777 | +0.037 (-0.010 to +0.090) | +0.037 (-0.012 to +0.089) |
| reports of 2023, 12 months | 1,865 | 39 | 0.775 | 0.725 | 0.725 | 0.832 | 0.787 | 0.781 | +0.050 (+0.002 to +0.109) | +0.050 (-0.007 to +0.104) |
| reports of 2024, 12 months | 1,713 | 17 | 0.714 | 0.571 | 0.650 | 0.836 | 0.755 | 0.710 | +0.143 (+0.049 to +0.235) | +0.064 (-0.010 to +0.144) |
| without the six filings of a subsidiary only | 5,561 | 101 | 0.767 | 0.702 | 0.713 | 0.813 | 0.775 | 0.763 | +0.065 (+0.027 to +0.103) | +0.054 (+0.020 to +0.088) |
| without the years that close in October | 5,521 | 107 | 0.767 | 0.710 | 0.714 | 0.815 | 0.778 | 0.767 | +0.058 (+0.023 to +0.094) | +0.053 (+0.015 to +0.088) |
| only companies that get through the average year | 3,626 | 19 | 0.787 | 0.536 | 0.653 | 0.794 | 0.797 | 0.763 | +0.251 (+0.073 to +0.428) | +0.134 (-0.014 to +0.277) |
| 2017, 2018, 2019 and 2021, 12 months (seen before by the first test) | 6,966 | 83 | 0.759 | 0.670 | 0.736 | - | 0.781 | 0.766 | +0.089 (+0.046 to +0.140) | +0.023 (-0.021 to +0.066) |

- The lead over months of cash is seen in 2023 and in 2024, and not in 2022 alone. **The lead over Altman is not seen in any single year, nor in the reports of 2017, 2018, 2019 and 2021.** It needs the three test years together.
- With sales under a million (20 bankruptcies) no lead can be shown over anything.
- Among the companies that get through the average year (19 bankruptcies in 3,626), the share of random years still ranks (0.787) where months of cash does not (0.536). It is the only sign that the program says something beyond «already running out», and it rests on 19 cases.
- **Filings of a subsidiary only: six of the 107** (Iconic Brands, UpHealth, AERWINS, RVL Pharmaceuticals, Wejo and One World Products). Without them, 0.767 against 0.702 and 0.713: nothing changes.
- Years that close in October: nothing changes. This program uses no quarterly figure.

## 6. What could not be tried

Public accounts do not name customers or suppliers. Four of the fifteen blows were therefore never tried: a large customer leaves, goes bust or pays late, and a key supplier stops. Neither were a platform that closes and a jump of the currency, because the accounts used do not say who depends on them.
The two blows of a credit line were tried only where one is drawn (7 % of the reports). So **this test says nothing about the part of the page that looks at the largest customer**, and with those names the count of blows could only be the same or lower.
Corrections that only concern a named customer, a key supplier or a platform are outside this test for the same reason.

## 7. The ones it missed

The same five in both runs: companies that needed two blows or more and went bankrupt within a year. In all five the report showed cash for more than a year at the pace of the last one, or a business that was earning cash, and no debt due that could be seen. The accounts did not show it, and the engine did not either.
One is public and closed: **InVivo Therapeutics** (28 of 10,000 years out of cash, «more than two blows», the same in both runs). Its decisive trial failed eight days after the figures were public.

Looked at afterwards: none of the 1,256 companies with no year out of cash went bankrupt within a year. Among as many of the safest by other rules: months of cash 8, Altman 3, the trained formula 3, the first program 1 or 2 (ties split).

## 8. The eight closed cases, second run

Chosen by hand after the test of the first program, because they are known and closed. They illustrate; they prove nothing.

| Company | Figures public on | Filing | Years out of cash, of 10,000 | Average year runs out on day | Blows needed | Riskier than |
|---|---|---|---|---|---|---|
| SmileDirectClub | 2023-02-28 | 2023-10-02 | 10,000 | 149 | 0 | 80 % |
| Tattooed Chef | 2023-05-15 | 2023-07-06 | 10,000 | 29 | 0 | 92 % |
| Waitr Holdings (ASAP) | 2023-04-17 | 2024-04-02 | 9,910 | 149 | 0 | 68 % |
| AppHarvest | 2023-03-15 | 2023-07-24 | 10,000 | 89 | 0 | 85 % |
| Shift Technologies | 2023-03-31 | 2023-10-10 | 10,000 | 239 | 0 | 73 % |
| Proterra Inc | 2023-03-17 | 2023-08-08 | 9,997 | 269 | 0 | 69 % |
| Cue Health | 2024-03-13 | 2024-05-28 | 10,000 | 179 | 0 | 78 % |
| InVivo Therapeutics | 2023-03-01 | 2024-02-01 | 28 | gets through | more than two | 32 % |

Place by score (d). Only Tattooed Chef is in the riskiest tenth: «caught» may be said only of that one.

## 9. What was run

- Second run: core, tag `core-v2.3`, commit ffe0433 (`core/src` and `data`); engine, tag `engine-1.4.1`, commit 4785e7c (`engine/src`). Taken with `git archive`. Fingerprint of all of it: 36acd36a4634479aa65c8a65d2ada9ccb63f06a34fb0c81cfcd4afd9ab83a9b9. First run: tags `core-v2` and `engine-1.3.2`, fingerprint 416f4e52787b38369c0b1a18a28ffe65f130c39a16c5aedd40870621ce5329c4.
- The form of the input and of the output did not change, so nothing was adapted: the sealed scripts of the first plan ran as they are, in a folder of their own.
- Before the test: seal of the plan and of the translated companies the same; 14 tests of the translation and 4 of the sentences pass; `runPlain` gives the same as the function behind the page in 24 of 24 companies; the measurement was rehearsed with invented outcomes.
- The test: 5,567 companies, no error, 10,000 years each, seed 1. The areas of the older rules give their published figures to the fourth decimal in both runs.
- Written before the run: `07_compare.py` (both runs on the same companies), `why_groups.ts`, `prepare_second.sh`. After it, the causes in `why_groups.ts` were made finer, without touching a measure. `06_report.py` turns the figures into these tables and into `for_page.json` (now under `second_run`, and the first under `first_run`).
- Scores of single companies are not in the repository: they are about companies that are alive.

## 10. Limits

- Listed companies of one country. **Nothing here was tested on small private companies, which are the ones the page is for.**
- The same outcomes, looked at for the third time. New evidence would be other companies or other years.
- 107 bankruptcies; 17 of them in the reports of 2024.
- Reports filed late or without the usual lines are out, and late filers fail more.
- Yearly accounts do not say wages, seasons, unused credit or who the customers are: those were typical figures or zero (REGISTRO.md, section 3).
