# The page's own engine on companies that really went bankrupt: results

**The program that visitors use ranks the listed companies that went bankrupt within a year better than counting months of cash (0.764 against 0.710) and better than the Altman score (0.715), and worse than a formula trained on past bankruptcies (0.816).**
0.5 is a coin, 1 is perfect. The random years add nothing to that ranking: one average year, without chance, gives 0.767.

**These are the figures of the third run, made with the final program.** The first run gave 0.769 and the second 0.768. No difference with either could be shown, and nothing that was claimed stops holding. On small and medium companies of Poland the result is weaker: [../private-companies/RESULTS.md](../private-companies/RESULTS.md).

| | First run | Second run | Third run |
|---|---|---|---|
| Why | the test that was planned | a blind review found errors in the program | two blind judges and three visitors found the last things to correct |
| Plan | [REGISTRO.md](REGISTRO.md), commit of 23-Dec-2026 07:01 | [SECOND_RUN.md](SECOND_RUN.md), 10:38 | [THIRD_RUN.md](THIRD_RUN.md), 13:34 |
| Results | [RESULTS_FIRST_RUN.md](RESULTS_FIRST_RUN.md) | [RESULTS_SECOND_RUN.md](RESULTS_SECOND_RUN.md) | this page |
| Program | core 2 (07:45), engine 1.3.2 (07:49) | core 2.3 (10:48), engine 1.4.1 (10:17) | core 2.4 (14:17), engine 1.4.1 (10:17) |
| Run on the test years | once, measured by 08:17 | once, measured by 11:18 | once, from 14:45 to 15:01, measured at 15:03 |

An earlier, simpler program had already used these outcomes ([../failures/resultados.md](../failures/resultados.md)): this is the fourth look at them. It checks that the program still does what was said of it. **It is not new evidence.** Nothing was fitted on bankruptcies in any run, and the companies given to the program are the same sealed file in the three.
The translation of the accounts and its checks are in [CHECKS.md](CHECKS.md).

## 1. The ruler, three runs

5,567 yearly reports of 2022, 2023 and 2024, of 2,353 companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets. 107 were followed by a bankruptcy filing within 365 days.
The first line is the primary measure. Area under the curve and its 95 % interval, from 2,000 draws of companies.

| Rule | First run | Second run | Third run | Last engine minus this rule | 95 % interval | Read as | Riskiest tenth, last run |
|---|---|---|---|---|---|---|---|
| Share of random years that run out of cash | 0.769 (0.741 to 0.796) | 0.768 (0.740 to 0.794) | 0.764 (0.734 to 0.792) | | | | 22 % |
| Average year: day on which cash runs out | 0.767 (0.736 to 0.799) | 0.767 (0.736 to 0.799) | 0.767 (0.736 to 0.799) | -0.003 | -0.020 to +0.015 | no difference could be shown | 24 % |
| Number of blows needed | 0.769 (0.741 to 0.796) | 0.769 (0.740 to 0.796) | 0.769 (0.740 to 0.796) | -0.005 | -0.016 to +0.007 | no difference could be shown | 24 % |
| Share of random years; equal shares ordered by the average year | 0.769 (0.739 to 0.800) | 0.769 (0.739 to 0.800) | 0.765 (0.735 to 0.797) | -0.001 | -0.016 to +0.013 | no difference could be shown | 24 % |
| Months of cash at current burn | 0.710 (0.665 to 0.754) | 0.710 (0.665 to 0.754) | 0.710 (0.665 to 0.754) | +0.054 | +0.017 to +0.093 | engine better | 22 % |
| Altman Z'' | 0.715 (0.673 to 0.754) | 0.715 (0.673 to 0.754) | 0.715 (0.673 to 0.754) | +0.049 | +0.012 to +0.086 | engine better | 22 % |
| Logistic regression on ratios, fitted on past bankruptcies | 0.816 (0.774 to 0.852) | 0.816 (0.774 to 0.852) | 0.816 (0.774 to 0.852) | -0.052 | -0.092 to -0.011 | engine worse | 45 % |
| First simulation (the simpler monthly program) | 0.779 (0.748 to 0.810) | 0.779 (0.748 to 0.810) | 0.779 (0.748 to 0.810) | -0.015 | -0.032 to +0.002 | no difference could be shown | 25 % |
| First program, one average future | 0.763 (0.732 to 0.796) | 0.763 (0.732 to 0.796) | 0.763 (0.732 to 0.796) | +0.001 | -0.016 to +0.018 | no difference could be shown | 25 % |

- **Better than months of cash and than Altman: yes, in the three runs.** The whole intervals are above zero.
- **The trained formula is better, in the three.** It also catches 45 % of the bankruptcies in its riskiest tenth, about double.
- **Against the first, simpler program: no difference could be shown** (0.764 against 0.779). With sales of a million or more the engine is the lower one (0.804 against 0.824, and the whole interval is under zero).
- **Chance adds nothing to the ranking.** Share of random years, average year and count of blows: 0.764, 0.767 and 0.769. The random years answer another question: what would happen if.
- Rounded, the figure of the page goes from 0.77 to **0.76**.

## 2. What the last corrections changed

The difference on the same companies, with the same draws:

| Score | Runs | Difference | 95 % interval | Read as |
|---|---|---|---|---|
| Share of random years that run out of cash | 3 minus 1 | -0.0050 | -0.0132 to +0.0027 | no difference could be shown |
| Average year: day on which cash runs out | 3 minus 1 | -0.0001 | -0.0002 to -0.0000 | lower |
| Number of blows needed | 3 minus 1 | -0.0005 | -0.0008 to -0.0002 | lower |
| Share of random years; equal shares ordered by the average year | 3 minus 1 | -0.0040 | -0.0085 to +0.0002 | no difference could be shown |
| Share of random years that run out of cash | 3 minus 2 | -0.0038 | -0.0121 to +0.0039 | no difference could be shown |
| Average year: day on which cash runs out | 3 minus 2 | +0.0000 | +0.0000 to +0.0000 | no difference could be shown |
| Number of blows needed | 3 minus 2 | -0.0002 | -0.0005 to -0.0001 | lower |
| Share of random years; equal shares ordered by the average year | 3 minus 2 | -0.0032 | -0.0076 to +0.0009 | no difference could be shown |

**No difference could be shown in the primary measure**, with the second run or with the first. The count of blows moves two ten-thousandths, and its interval is all under zero.

**Share of random years.** 1,959 companies change, 264 of them by more than one point in a hundred and none by more than ten; in 1,612 fewer years run out and in 347 more. All of it comes from one correction, the limit of 1.5 times the normal month to what a simulated company can sell: without it, the final program gives the figure of the second run in the 1,959, to the last digit
(looked at afterwards, without outcomes). In the program costs follow a rise in sales, so a limit to the best months also takes away their costs. It touches 242 companies without sales too, whose costs followed the movement of sales that they do not have: that comes from how this test writes them (REGISTRO.md, section 3).
The other two corrections named in THIRD_RUN.md do not reach this figure: the search of pairs only counts blows, and the frequencies changed in how they are told, not in their value.

**Blows needed.** 56 of the 5,567 companies (1 %) need another number of blows: all of them passed from more than two to two. None went bankrupt within a year. With two and more than two joined, as the page shows them, no company changes.

| Second run (rows), third run (columns) | 0 | 1 | 2 | more than 2 |
|---|---|---|---|---|
| 0 | 1,941 | 0 | 0 | 0 |
| 1 | 0 | 1,030 | 0 | 0 |
| 2 | 0 | 0 | 264 | 0 |
| more than 2 | 0 | 0 | 56 | 2,276 |

| Why the group changed | Companies | Of them, also when two and more than two go together |
|---|---|---|
| sets on dates that had not been tried | 56 | 0 |

The cause is one: the search now tries every pair on every combination of 37 dates, and finds pairs that it had not found. In every one of the 56, the pair that was found also breaks the company in the program of the second run. In the reports of 2017, 2018, 2019 and 2021, 65 of 6,966 change, for the same cause.

**What the rule lets us say, in the three runs:**

| What the rule lets us say | First run | Second run | Third run |
|---|---|---|---|
| engine against months of cash | better | better | better |
| engine against Altman | better | better | better |
| engine against the trained formula | worse | worse | worse |
| engine against the first, simpler program | no difference could be shown | no difference could be shown | no difference could be shown |
| random years against one average year | no difference could be shown | no difference could be shown | no difference could be shown |
| blows, 0 against 1: test years | holds | holds | holds |
| blows, 1 against 2 or more: test years | holds | holds | holds |
| blows, 1 against 2: test years | cannot be claimed | cannot be claimed | holds **(changed)** |
| blows, 2 against more than 2: test years | cannot be claimed | cannot be claimed | cannot be claimed |
| blows, 0 against 1: early years | holds | holds | holds |
| blows, 1 against 2 or more: early years | holds | holds | holds |
| blows, 1 against 2: early years | cannot be claimed | cannot be claimed | cannot be claimed |
| blows, 2 against more than 2: early years | cannot be claimed | cannot be claimed | cannot be claimed |

One line changes: from one blow to exactly two, in the test years. **It is not claimed.** It rests on one bankruptcy among 320 companies, it does not hold in the earlier reports, and the plan only foresaw claims with two and more than two joined.

## 3. Blows needed and bankruptcies, three runs

| Blows needed | First run | Second run | Third run |
|---|---|---|---|
| 0 | 88 of 1,940 = 4.54 % (3.70 % to 5.56 %) | 88 of 1,941 = 4.53 % (3.69 % to 5.55 %) | 88 of 1,941 = 4.53 % (3.69 % to 5.55 %) |
| 1 | 14 of 1,026 = 1.36 % (0.81 % to 2.28 %) | 14 of 1,030 = 1.36 % (0.81 % to 2.27 %) | 14 of 1,030 = 1.36 % (0.81 % to 2.27 %) |
| 2 | 1 of 250 = 0.40 % (0.07 % to 2.23 %) | 1 of 264 = 0.38 % (0.07 % to 2.11 %) | 1 of 320 = 0.31 % (0.06 % to 1.75 %) |
| more than 2 | 4 of 2,351 = 0.17 % (0.07 % to 0.44 %) | 4 of 2,332 = 0.17 % (0.07 % to 0.44 %) | 4 of 2,276 = 0.18 % (0.07 % to 0.45 %) |
| 2 or more | 5 of 2,601 = 0.19 % (0.08 % to 0.45 %) | 5 of 2,596 = 0.19 % (0.08 % to 0.45 %) | 5 of 2,596 = 0.19 % (0.08 % to 0.45 %) |

| Step | First run | Second run | Third run |
|---|---|---|---|
| 0 against 1 | 3.17 points (2.02 to 4.38), holds | 3.17 points (2.02 to 4.38), holds | 3.17 points (2.02 to 4.38), holds |
| 1 against 2 or more | 1.17 points (0.50 to 1.97), holds | 1.17 points (0.50 to 1.96), holds | 1.17 points (0.50 to 1.96), holds |
| 1 against 2 | 0.97 points (-0.15 to 1.97), cannot be claimed | 0.98 points (-0.08 to 1.96), cannot be claimed | 1.05 points (0.08 to 1.98), holds |
| 2 against more than 2 | 0.23 points (-0.30 to 1.13), cannot be claimed | 0.21 points (-0.30 to 1.07), cannot be claimed | 0.14 points (-0.31 to 0.84), cannot be claimed |

- **Two steps can be claimed: from none to one, and from one to two or more.** The same two hold in the reports of 2017, 2018, 2019 and 2021 (3.1 %, 1.1 % and 0.3 %), at 18 months (6.1 %, 1.9 % and 0.5 %) and with sales of a million or more (6.1 %, 1.4 % and 0.2 %).
- **Two and more than two cannot be told apart**: they go together.
- 35 % of the companies were already running out of cash with no blow, and **95.5 % of those did not go bankrupt within a year**. The engine has no new money and no renewal of loans; listed companies raise money, cut or sell.
- Of the 107, 88 needed no blow, 14 one, 1 two and 4 more than two, the same in the three runs. So this says nothing about companies that fall by two blows together.

**The bars need something beside them.** Any rule that ranks well makes a slope like this one. The engine and four other rules, in groups of the same sizes:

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
| no year | 1,786 | 3 | 0.17 % |
| up to 1 % of the years | 724 | 3 | 0.41 % |
| 1 to 10 % | 695 | 4 | 0.58 % |
| 10 to 50 % | 346 | 6 | 1.73 % |
| 50 to 90 % | 127 | 5 | 3.94 % |
| over 90 %, not all | 125 | 11 | 8.80 % |
| every year | 1,764 | 75 | 4.25 % |

- 32 % of the companies have no random year that runs out and 32 % have all of them. Within each group the share says nothing, so its «riskiest tenth» is a tie among 1,764 companies and its 22 % is only a proportional part.
- Putting the ties in the order of the average year (score d) changes nothing in the ranking (0.765) and gives 24 % in the riskiest tenth. Months of cash: 22 %.
- **The share is not a chance of bankruptcy.** Where every one of the 10,000 years ran out, 4.3 % went bankrupt.
- The registered table by tenths is not shown: its last tenths all have a share of 100 % and only the order of the file told them apart. The bands above take its place, and were chosen after the first run.

## 5. Other samples, third run

All registered, none left out. No correction was made for looking at ten.

| Sample | Reports | Bankruptcies | Engine | Months of cash | Altman | Regression | First simulation | Average year of the engine | Engine against months of cash | Engine against Altman |
|---|---|---|---|---|---|---|---|---|---|---|
| 2022 to 2024, 18 months | 5,567 | 152 | 0.753 | 0.696 | 0.706 | 0.797 | 0.763 | 0.751 | +0.058 (+0.025 to +0.091) | +0.048 (+0.011 to +0.087) |
| sales of one million or more, 12 months | 4,035 | 87 | 0.804 | 0.743 | 0.747 | 0.841 | 0.824 | 0.798 | +0.060 (+0.023 to +0.099) | +0.057 (+0.017 to +0.095) |
| sales under one million, 12 months | 1,532 | 20 | 0.692 | 0.684 | 0.659 | 0.723 | 0.729 | 0.750 | +0.008 (-0.080 to +0.118) | +0.033 (-0.085 to +0.144) |
| reports of 2022, 12 months | 1,989 | 51 | 0.773 | 0.747 | 0.748 | 0.792 | 0.784 | 0.777 | +0.027 (-0.027 to +0.085) | +0.026 (-0.032 to +0.082) |
| reports of 2023, 12 months | 1,865 | 39 | 0.779 | 0.725 | 0.725 | 0.832 | 0.787 | 0.781 | +0.053 (+0.008 to +0.107) | +0.054 (-0.001 to +0.106) |
| reports of 2024, 12 months | 1,713 | 17 | 0.715 | 0.571 | 0.650 | 0.836 | 0.755 | 0.710 | +0.143 (+0.050 to +0.234) | +0.065 (-0.011 to +0.144) |
| without the six filings of a subsidiary only | 5,561 | 101 | 0.763 | 0.702 | 0.713 | 0.813 | 0.775 | 0.763 | +0.061 (+0.021 to +0.102) | +0.050 (+0.012 to +0.087) |
| without the years that close in October | 5,521 | 107 | 0.764 | 0.710 | 0.714 | 0.815 | 0.778 | 0.767 | +0.054 (+0.016 to +0.091) | +0.049 (+0.009 to +0.086) |
| only companies that get through the average year | 3,626 | 19 | 0.759 | 0.536 | 0.653 | 0.794 | 0.797 | 0.763 | +0.224 (+0.007 to +0.437) | +0.107 (-0.056 to +0.274) |
| 2017, 2018, 2019 and 2021, 12 months (seen before by the first test) | 6,966 | 83 | 0.761 | 0.670 | 0.736 | - | 0.781 | 0.766 | +0.090 (+0.046 to +0.141) | +0.025 (-0.020 to +0.067) |

- The lead over months of cash is seen in 2023 and in 2024, and not in 2022 alone. **The lead over Altman is not seen in any single year, nor in the reports of 2017, 2018, 2019 and 2021.** It needs the three test years together.
- With sales under a million (20 bankruptcies) no lead can be shown over anything.
- Among the companies that get through the average year (19 bankruptcies in 3,626), the share of random years ranks better than months of cash (0.759 against 0.536), with an interval that almost touches zero. It rests on 19 cases, and **on the companies of Poland, with 220, the program did worse than Altman there**. It should not be used as a sign that the program says more than «already running out».
- **Filings of a subsidiary only: six of the 107** (Iconic Brands, UpHealth, AERWINS, RVL Pharmaceuticals, Wejo and One World Products). Without them, 0.763 against 0.702 and 0.713: nothing changes.
- Years that close in October: nothing changes. This program uses no quarterly figure.

## 6. What could not be tried

Public accounts do not name customers or suppliers. Four of the fifteen blows were therefore never tried: a large customer leaves, goes bust or pays late, and a key supplier stops. Neither were a platform that closes and a jump of the currency, because the accounts used do not say who depends on them.
The two blows of a credit line were tried only where one is drawn (7 % of the reports). So **this test says nothing about the part of the page that looks at the largest customer**, and with those names the count of blows could only be the same or lower.

## 7. The ones it missed

The same five in the three runs: companies that needed two blows or more and went bankrupt within a year. In all five the report showed cash for more than a year at the pace of the last one, or a business that was earning cash, and no debt due that could be seen. The accounts did not show it, and the engine did not either.
One is public and closed: **InVivo Therapeutics** (none of its 10,000 years out of cash, «more than two blows»; in the runs before, 28 years). Its decisive trial failed eight days after the figures were public.

Looked at afterwards: of the 1,786 companies with no year out of cash, 3 went bankrupt within a year. Among as many of the safest by other rules: months of cash 12, Altman 4, the trained formula 5, the first program 2 (ties split).

## 8. The eight closed cases, third run

Chosen by hand after the test of the first program, because they are known and closed. They illustrate; they prove nothing.

| Company | Figures public on | Filing | Years out of cash, of 10,000 | Average year runs out on day | Blows needed | Riskier than |
|---|---|---|---|---|---|---|
| SmileDirectClub | 2023-02-28 | 2023-10-02 | 10,000 | 149 | 0 | 79 % |
| Tattooed Chef | 2023-05-15 | 2023-07-06 | 10,000 | 29 | 0 | 92 % |
| Waitr Holdings (ASAP) | 2023-04-17 | 2024-04-02 | 9,981 | 149 | 0 | 68 % |
| AppHarvest | 2023-03-15 | 2023-07-24 | 10,000 | 89 | 0 | 85 % |
| Shift Technologies | 2023-03-31 | 2023-10-10 | 10,000 | 239 | 0 | 72 % |
| Proterra Inc | 2023-03-17 | 2023-08-08 | 9,997 | 269 | 0 | 68 % |
| Cue Health | 2024-03-13 | 2024-05-28 | 10,000 | 179 | 0 | 77 % |
| InVivo Therapeutics | 2023-03-01 | 2024-02-01 | 0 | gets through | more than two | 21 % |

Place by score (d). Only Tattooed Chef is in the riskiest tenth: «caught» may be said only of that one.

## 9. What was run

- Third run: core, tag `core-v2.4`, commit 9d1f2b5 (`core/src` and `data`); engine, tag `engine-1.4.1`, commit 4785e7c (`engine/src`, the same in both tags). Taken with `git archive`. Fingerprint of all of it: 74fd98eba7a1e74e0b256e1916b288cd5548b99c1ea079c983bdf215a3f6288a. Fingerprints of the runs before: 416f4e52… and 36acd36a….
- The form of the input and of the output did not change, so nothing was adapted: the sealed scripts of the first plan ran as they are, in a folder of their own.
- Before the test: seal of the plan and of the translated companies the same; 18 tests pass; `runPlain` gives the same as the function behind the page in 100 of 100 companies.
- The test: 5,567 companies, no error, 10,000 years each, seed 1. The older rules give their published figures to the fourth decimal in the three runs.
- `08_compare_runs.py` and `why_sets.ts`, written before the run, compare the runs. The first try of the comparison stopped by itself after the measures were saved: `why_sets.ts` did not yet search as completely as the program. It was given the same search and the comparison was done again; the test was not.
- `06_report.py` turns the figures into these tables and into [for_page.json](for_page.json), which holds the third run and, under `first_run` and `second_run`, the ones before.
- Scores of single companies are not in the repository: they are about companies that are alive.

## 10. Limits

- Listed companies of one country. On small and medium ones, see the test of Poland: there no advantage over months of cash at its pace or over Altman could be shown.
- The same outcomes, looked at for the fourth time. New evidence would be other companies or other years.
- 107 bankruptcies; 17 of them in the reports of 2024.
- Reports filed late or without the usual lines are out, and late filers fail more.
- Yearly accounts do not say wages, seasons, unused credit or who the customers are: those were typical figures or zero (REGISTRO.md, section 3).
