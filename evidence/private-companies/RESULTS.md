# The page's engine on small and medium companies of Poland: results

**It ranks the companies that went bankrupt within a year above the others (0.759; 0.5 is a coin), but no advantage could be shown over two simple rules: how many months the cash lasts at the pace at which it is being lost (0.740) and the Altman score (0.765). A formula trained on past bankruptcies does better (0.801).**
It is better than counting how many months of bills there are in cash (0.610).

The sentence for the page was written before the result, one for each case, and chosen by `scripts/say.py`:
> We also tried it on 5,818 companies of Poland, more than nine in ten of them small or medium, with accounts worked back from ratios. Between one that went bankrupt within a year and one that did not, it points at the right one 76 times in 100. That is more than counting how many months of bills it has in cash (61), but no advantage over counting for how many months cash lasts at the pace it is being lost (74) and the Altman score (77) could be shown. A formula trained on past bankruptcies gets 80.

It was run once and the outcome was joined once, on 23-Dec-2026, from 14:26 to 14:51. The plan had been sealed and committed that day at 13:30, and again at 13:34 with its amendment ([PLAN.md](PLAN.md)), before any score existed. The checks without outcomes are in [CHECKS.md](CHECKS.md).

**What these companies are.** 5,818 companies of Poland, 403 of them bankrupt a year later; by their sales or assets 93 % are micro, small or medium. The set does not say which are listed, and most cannot be. It gives ratios and not accounts: assets, sales, cash, results and debts to suppliers were worked back from them, and agree by two roads.
How their costs are split between goods, wages and the rest is typical of Poland and not theirs.

## 1. The ruler

Area under the curve: of a pair made of one company that went bankrupt and one that did not, how often the first is placed as riskier. The first line is the primary measure. Intervals: 2,000 draws of companies.

| Rule | Area under the curve | 95 % interval | Engine minus this rule | 95 % interval | Read as | Bankrupt in the riskiest tenth |
|---|---|---|---|---|---|---|
| Share of random years that run out of cash | 0.759 | 0.731 to 0.788 | | | | 47 % |
| Average year: day on which cash runs out | 0.734 | 0.702 to 0.765 | +0.026 | +0.016 to +0.035 | engine better | 45 % |
| Number of blows needed | 0.712 | 0.686 to 0.738 | +0.047 | +0.033 to +0.063 | engine better | 46 % |
| Share of random years; equal shares ordered by the average year | 0.759 | 0.731 to 0.788 | 0.000 | -0.001 to +0.001 | no difference could be shown | 47 % |
| Months of cash at the pace at which it is lost | 0.740 | 0.715 to 0.766 | +0.020 | -0.004 to +0.042 | no difference could be shown | 48 % |
| Months of costs held in cash | 0.610 | 0.581 to 0.640 | +0.149 | +0.127 to +0.172 | engine better | 16 % |
| Altman Z'' | 0.765 | 0.737 to 0.794 | -0.006 | -0.031 to +0.019 | no difference could be shown | 42 % |
| Regression trained on other companies of another year of the set | 0.801 | 0.775 to 0.825 | -0.042 | -0.060 to -0.024 | engine worse | 49 % |
| The same, without the size | 0.793 | 0.766 to 0.818 | -0.034 | -0.051 to -0.017 | engine worse | 48 % |

By the rule of the plan (better only if the whole interval is above zero):
- **Months of cash, at the pace at which it is lost: no difference could be shown.** +0.020, and the interval goes from -0.004 to +0.042. This is the simple rule that a finance director would use, and the program does not beat it here.
- **Altman: no difference could be shown.** The program is a little under it.
- **Months of costs held in cash: the program is better.** It is the weaker way of counting months of cash.
- **The trained formula is better**, also without the size of the company.
- **Here the random years do add something**: +0.026 over one average year, with the whole interval above zero. On listed companies they added nothing.
- **The count of blows ranks worse than the share of years** (0.712), and worse than months of cash at its pace and than Altman. In smaller companies the count should not be used as a ruler of danger.

## 2. The table of blows

| Blows needed | Bankrupt | Share of the set | 95 % interval | Times the average of the set |
|---|---|---|---|---|
| 0 | 183 of 563 | 32.5 % | 28.8 % to 36.5 % | 4.69 |
| 1 | 185 of 4,026 | 4.6 % | 4.0 % to 5.3 % | 0.66 |
| 2 | 13 of 441 | 2.9 % | 1.7 % to 5.0 % | 0.43 |
| more than 2 | 22 of 788 | 2.8 % | 1.9 % to 4.2 % | 0.40 |
| 2 or more | 35 of 1,229 | 2.8 % | 2.1 % to 3.9 % | 0.41 |

| Step | Difference | 95 % interval | Can be claimed |
|---|---|---|---|
| 0 against 1 | 27.9 points | 24.0 to 31.8 | yes |
| 1 against 2 or more | 1.7 points | 0.5 to 2.8 | yes |
| 1 against 2 | 1.6 points | -0.2 to 3.2 | no |
| 2 against more than 2 | 0.2 points | -1.9 to 2.2 | no |

- **Both steps can be claimed**: from none to one, and from one to two or more. Two and more than two cannot be told apart.
- The large step is the first. Companies that were already running out of cash, with no blow, are 10 % of the set and hold 45 % of its bankruptcies.
- Seven in ten companies need one blow, so for most of them the count says the same thing. The plan had warned of it.
- **These are shares of a set made with one bankrupt company in 14.** In life they are far fewer. Only the difference between groups means something.

Groups of the same sizes, made with each rule:

| Groups of the same sizes, by | riskiest 563 | next 4,026 | safest 1,229 |
|---|---|---|---|
| blows needed (this engine) | 183: 32.5 % | 185: 4.6 % | 35: 2.8 % |
| months of cash, at the pace at which it is lost | 190: 33.7 % | 170: 4.2 % | 43: 3.5 % |
| months of costs held in cash | 60: 10.7 % | 281: 7.0 % | 62: 5.0 % |
| Altman | 167: 29.7 % | 207: 5.1 % | 29: 2.4 % |
| regression | 197: 35.0 % | 182: 4.5 % | 24: 2.0 % |

Months of cash alone separates the first group as well as the program (33.7 % against 32.5 %). In the other two the program is a little steeper; that was not planned as a test, and it is not claimed.

## 3. By size, and beyond «already running out»

All registered, none left out. No correction was made for looking at seven.

| Sample | Companies | Bankrupt | Engine | Months of cash, at its pace | Months of costs in cash | Altman | Regression | Average year of the engine | Engine against the first | against the second | against Altman |
|---|---|---|---|---|---|---|---|---|---|---|---|
| small and medium only | 5,402 | 391 | 0.760 (0.730 to 0.788) | 0.743 | 0.615 | 0.766 | 0.803 | 0.737 | +0.017 (-0.006 to +0.040) | +0.145 (+0.122 to +0.168) | -0.006 (-0.032 to +0.019) |
| micro: 2 million euros or less | 2,236 | 241 | 0.733 (0.696 to 0.772) | 0.741 | 0.595 | 0.734 | 0.776 | 0.717 | -0.008 (-0.037 to +0.019) | +0.138 (+0.108 to +0.169) | -0.001 (-0.034 to +0.037) |
| small | 2,113 | 108 | 0.808 (0.757 to 0.859) | 0.735 | 0.671 | 0.824 | 0.826 | 0.780 | +0.072 (+0.029 to +0.114) | +0.137 (+0.101 to +0.179) | -0.016 (-0.046 to +0.011) |
| medium | 1,053 | 42 | 0.758 (0.679 to 0.840) | 0.702 | 0.644 | 0.784 | 0.780 | 0.718 | +0.056 (+0.001 to +0.115) | +0.114 (+0.052 to +0.178) | -0.026 (-0.088 to +0.031) |
| large | 416 | 12 | 0.751 (0.587 to 0.884) | 0.593 | 0.607 | 0.746 | 0.668 | 0.642 | +0.158 (+0.026 to +0.293) | +0.145 (+0.082 to +0.207) | +0.005 (-0.099 to +0.093) |
| only companies that get through the average year | 5,255 | 220 | 0.626 (0.586 to 0.668) | 0.591 | 0.533 | 0.688 | 0.709 | 0.574 | +0.036 (-0.008 to +0.080) | +0.094 (+0.072 to +0.117) | -0.062 (-0.097 to -0.025) |
| the year before: status two years later | 9,627 | 509 | 0.699 (0.674 to 0.725) | 0.650 | 0.602 | 0.696 | - | 0.674 | +0.049 (+0.026 to +0.071) | +0.097 (+0.076 to +0.119) | +0.003 (-0.017 to +0.024) |

- Small and medium together say the same as all of them: 0.760, no advantage over months of cash at its pace nor over Altman.
- **Among the 5,255 companies that get through the average year, the program is worse than Altman** (0.626 against 0.688). On listed companies this was the sign that it said something beyond «already running out», with 19 cases; here, with 220, it is weak.
- With the accounts of a year earlier (status two years later) it is better than both forms of months of cash (0.699 against 0.650 and 0.602) and equal to Altman. In small and in medium companies, apart, it is better than months of cash at its pace; in micro ones it is not. They are secondary lines among many: leads, not results.

## 4. The share of random years

| Random years that run out | Companies | Bankrupt | Share of the set |
|---|---|---|---|
| no year | 475 | 11 | 2.3 % |
| up to 1 % | 866 | 31 | 3.6 % |
| 1 to 10 % | 1,687 | 43 | 2.5 % |
| 10 to 50 % | 1,620 | 71 | 4.4 % |
| 50 to 90 % | 655 | 71 | 10.8 % |
| over 90 %, not all | 182 | 49 | 26.9 % |
| every year | 333 | 127 | 38.1 % |

**The share is not a chance.** And its level is too hard: on average a quarter of the random years run out, because the set has no credit lines and these companies hold cash for nine days of sales. Only the order was tested.

## 5. Does it depend on the split of costs that is not theirs?

| Split of the costs | Area | 95 % interval | Against the one of the plan | 95 % interval | Blows needed: 0, 1, 2 or more |
|---|---|---|---|---|---|
| Poland (the one of the plan) | 0.759 | 0.731 to 0.788 | | | 563, 4,026, 1,229 |
| factory | 0.759 | 0.731 to 0.790 | 0.000 | -0.002 to +0.002 | 548, 4,094, 1,176 |
| services | 0.751 | 0.721 to 0.782 | -0.008 | -0.014 to -0.003 | 379, 4,680, 759 |

The most it moves is 0.008, under the 0.02 of the plan: the result does not hang on that figure.

## 6. What it does not say
- **Nothing about large customers, key suppliers or credit lines.** The set does not have them, and they are the heart of the page.
- That the difference is of the company and not of its years: the bankrupt ones are of 2000 to 2012 and the others of 2007 to 2013. It touches every rule in the table.
- How many companies go bankrupt.
- That it was tested on the real accounts: they were worked back from ratios.
- Companies of today, or of another country.

## 7. What was run
- Core, tag `core-v2.4`, commit 9d1f2b5 (`core/src` and `data`); engine, the one of tag `engine-1.4.1`, commit 4785e7c (`engine/src` is the same in both). Fingerprint of all of it: 74fd98eba7a1e74e0b256e1916b288cd5548b99c1ea079c983bdf215a3f6288a. 10,000 random years for each company, seed 1.
- The form of the input and of the output did not change. The sealed scripts ran as they are. Before the run: seal the same, 12 tests pass, and `runPlain` says the same as the function behind the page in 100 of 100 companies of another file.
- Files: `5year.arff`, 5,910 rows and 410 bankrupt; 60 repeated rows and 32 that could not be rebuilt were left out, and with them 7 bankrupt. No two rows with the same ratios had different outcomes. For the regression, 96.6 % of the companies could be found in the file of the year before and were kept out of their own training.
- **One table is not the one of the sealed script.** In the groups of the same sizes, `03_measure.py` put the companies that a rule cannot tell apart in the order of the file, and the file has the bankrupt ones at the end. 85 % of the companies are tied by months of cash at its pace, so its three groups came out as 33.7, 1.0 and 14.0 %, which said more about the file than about the rule.
  `04_report.py`, written while the program was running, was corrected after seeing it and splits the ties evenly: 33.7, 4.2 and 3.5 %. The areas, the intervals and the table of blows were never touched by this: they count ties as half.
- Scores by row are not in the repository.

## 8. Source
«Polish companies bankruptcy», UCI repository 365, S. Tomczak, from the Emerging Markets Information Service, licence CC BY 4.0: https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data . The figures of the page are in [for_page.json](for_page.json).

The sealed plan calls two commits by the names that they had before this history was cleaned for publishing: [which ones they are](../../docs/COMMIT_NAMES.md).
