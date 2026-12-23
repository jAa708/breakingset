# Does simulating bad years say who fails better than simple rules?

U.S. listed companies outside finance, 2 to 1,000 million dollars in assets. Settings fixed on the reports of 2017, 2018, 2019 and 2021; tested once on those of 2022, 2023 and 2024.
The rules were written in notas.md before any outcome was joined; version B and the two pieces taken out were added after a look at the fit years and before the test years were opened. Area under the curve: the chance that a company that failed ranks above one that did not (0.5 = coin, 1 = perfect).

## Answer
1. **Better than counting months of cash, and better than the Altman score.** Yes, by about 0.07 and 0.06, with intervals above zero.
2. **Better than a regression fitted on past failures.** No. The regression ranks higher (0.816 against 0.779; the interval of the difference touches zero) and catches clearly more in the riskiest 10 % (45 % against 25 %). Adding the simulation to it improves it a little (+0.023, interval above zero).
3. **The thousands of random futures and the random blows add almost nothing to the ranking.** Without random blows: 0.778 against 0.779. One average future, no chance at all: 0.763. What works is putting cash, monthly loss, debt falling due and trend together in one month-by-month account.
4. **«Two blows together» does not explain the failures caught.** All 27 caught in the riskiest 10 % fell with no blow: they were already on course to run out of cash. Of all 107 failures, one needed two blows together.
5. **The share of futures is not a probability.** Where the simulation said 98 %, 4.8 % failed.

## The test

**all, 12 months (PRIMARY)** · 107 failures among 5,567 company-years (2,353 companies), 1.92 %. Chance: 0.445 to 0.553

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.779 | 0.748 to 0.810 | | | 25 % |
| Simulation B (long debt can be called) | 0.783 | 0.749 to 0.814 | -0.004 | -0.018 to +0.009 | 29 % |
| Simulation without random blows | 0.778 | 0.747 to 0.810 | +0.001 | -0.003 to +0.004 | 25 % |
| Same inputs, one average future (no simulation) | 0.763 | 0.732 to 0.796 | +0.016 | +0.004 to +0.028 | 25 % |
| Months of cash at current burn | 0.710 | 0.665 to 0.754 | +0.069 | +0.035 to +0.103 | 22 % |
| Months of costs held in cash | 0.662 | 0.621 to 0.702 | +0.117 | +0.075 to +0.160 | 9 % |
| Altman Z'' | 0.715 | 0.673 to 0.754 | +0.064 | +0.030 to +0.100 | 22 % |
| Cash / current liabilities | 0.673 | 0.627 to 0.716 | +0.106 | +0.065 to +0.150 | 15 % |
| Logistic regression on ratios | 0.816 | 0.774 to 0.852 | -0.037 | -0.073 to +0.002 | 45 % |
| Logistic on ratios + simulation | 0.839 | 0.802 to 0.872 | -0.060 | -0.092 to -0.027 | 50 % |
| Gradient boosting on ratios | 0.823 | 0.787 to 0.855 | -0.044 | -0.076 to -0.010 | 41 % |

Adding the simulation to the regression: +0.023 (+0.011 to +0.037).

**all, 18 months** · 152 failures among 5,567 company-years (2,353 companies), 2.73 %. Chance: 0.454 to 0.544

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.761 | 0.733 to 0.791 | | | 23 % |
| Simulation B (long debt can be called) | 0.767 | 0.736 to 0.798 | -0.005 | -0.019 to +0.007 | 30 % |
| Simulation without random blows | 0.760 | 0.731 to 0.789 | +0.002 | -0.001 to +0.004 | 23 % |
| Same inputs, one average future (no simulation) | 0.750 | 0.721 to 0.779 | +0.012 | -0.000 to +0.024 | 23 % |
| Months of cash at current burn | 0.696 | 0.654 to 0.736 | +0.066 | +0.037 to +0.094 | 19 % |
| Months of costs held in cash | 0.653 | 0.617 to 0.691 | +0.109 | +0.063 to +0.150 | 9 % |
| Altman Z'' | 0.706 | 0.664 to 0.745 | +0.056 | +0.022 to +0.088 | 23 % |
| Cash / current liabilities | 0.670 | 0.631 to 0.709 | +0.091 | +0.050 to +0.132 | 16 % |
| Logistic regression on ratios | 0.797 | 0.759 to 0.833 | -0.035 | -0.073 to +0.002 | 41 % |
| Logistic on ratios + simulation | 0.820 | 0.785 to 0.852 | -0.058 | -0.092 to -0.024 | 46 % |
| Gradient boosting on ratios | 0.818 | 0.789 to 0.849 | -0.057 | -0.088 to -0.024 | 39 % |

Adding the simulation to the regression: +0.022 (+0.011 to +0.034).

**revenue of 1 million or more, 12 months** · 87 failures among 4,035 company-years (1,777 companies), 2.16 %. Chance: 0.442 to 0.560

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.824 | 0.794 to 0.852 | | | 30 % |
| Simulation B (long debt can be called) | 0.822 | 0.789 to 0.854 | +0.001 | -0.018 to +0.018 | 36 % |
| Simulation without random blows | 0.824 | 0.793 to 0.853 | -0.001 | -0.004 to +0.004 | 31 % |
| Same inputs, one average future (no simulation) | 0.807 | 0.774 to 0.836 | +0.017 | +0.005 to +0.030 | 30 % |
| Months of cash at current burn | 0.743 | 0.694 to 0.791 | +0.080 | +0.048 to +0.116 | 22 % |
| Months of costs held in cash | 0.637 | 0.588 to 0.685 | +0.186 | +0.133 to +0.237 | 9 % |
| Altman Z'' | 0.747 | 0.702 to 0.788 | +0.077 | +0.045 to +0.112 | 30 % |
| Cash / current liabilities | 0.650 | 0.597 to 0.702 | +0.173 | +0.120 to +0.227 | 14 % |
| Logistic regression on ratios | 0.841 | 0.804 to 0.878 | -0.018 | -0.055 to +0.020 | 47 % |
| Logistic on ratios + simulation | 0.866 | 0.835 to 0.897 | -0.042 | -0.075 to -0.009 | 54 % |
| Gradient boosting on ratios | 0.839 | 0.803 to 0.871 | -0.015 | -0.048 to +0.017 | 40 % |

Adding the simulation to the regression: +0.025 (+0.012 to +0.039).

**revenue of 1 million or more, 18 months** · 124 failures among 4,035 company-years (1,777 companies), 3.07 %. Chance: 0.454 to 0.554

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.815 | 0.785 to 0.843 | | | 37 % |
| Simulation B (long debt can be called) | 0.811 | 0.779 to 0.843 | +0.003 | -0.013 to +0.018 | 35 % |
| Simulation without random blows | 0.814 | 0.785 to 0.842 | +0.001 | -0.002 to +0.003 | 35 % |
| Same inputs, one average future (no simulation) | 0.788 | 0.757 to 0.820 | +0.026 | +0.012 to +0.040 | 28 % |
| Months of cash at current burn | 0.733 | 0.686 to 0.776 | +0.081 | +0.051 to +0.112 | 23 % |
| Months of costs held in cash | 0.628 | 0.583 to 0.673 | +0.187 | +0.134 to +0.240 | 9 % |
| Altman Z'' | 0.725 | 0.681 to 0.767 | +0.089 | +0.055 to +0.126 | 27 % |
| Cash / current liabilities | 0.644 | 0.595 to 0.695 | +0.171 | +0.115 to +0.223 | 15 % |
| Logistic regression on ratios | 0.819 | 0.779 to 0.857 | -0.004 | -0.041 to +0.035 | 44 % |
| Logistic on ratios + simulation | 0.843 | 0.808 to 0.877 | -0.028 | -0.063 to +0.005 | 50 % |
| Gradient boosting on ratios | 0.831 | 0.800 to 0.861 | -0.016 | -0.048 to +0.014 | 40 % |

Adding the simulation to the regression: +0.024 (+0.011 to +0.037).

**revenue under 1 million, 12 months** · 20 failures among 1,532 company-years (800 companies), 1.31 %. Chance: 0.375 to 0.621

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.729 | 0.626 to 0.826 | | | 20 % |
| Simulation B (long debt can be called) | 0.726 | 0.616 to 0.829 | +0.003 | -0.014 to +0.016 | 20 % |
| Simulation without random blows | 0.731 | 0.628 to 0.830 | -0.002 | -0.011 to +0.005 | 15 % |
| Same inputs, one average future (no simulation) | 0.766 | 0.662 to 0.862 | -0.037 | -0.080 to +0.004 | 45 % |
| Months of cash at current burn | 0.684 | 0.566 to 0.792 | +0.046 | -0.023 to +0.137 | 25 % |
| Months of costs held in cash | 0.714 | 0.620 to 0.803 | +0.016 | -0.021 to +0.053 | 10 % |
| Altman Z'' | 0.659 | 0.558 to 0.762 | +0.070 | -0.054 to +0.198 | 15 % |
| Cash / current liabilities | 0.724 | 0.627 to 0.819 | +0.006 | -0.042 to +0.057 | 20 % |
| Logistic regression on ratios | 0.723 | 0.617 to 0.828 | +0.006 | -0.060 to +0.073 | 35 % |
| Logistic on ratios + simulation | 0.748 | 0.643 to 0.848 | -0.018 | -0.077 to +0.041 | 40 % |
| Gradient boosting on ratios | 0.734 | 0.628 to 0.840 | -0.005 | -0.094 to +0.089 | 45 % |

Adding the simulation to the regression: +0.024 (-0.012 to +0.063).

**snapshot 2022, 12 months** · 51 failures among 1,989 company-years (1,989 companies), 2.56 %. Chance: 0.427 to 0.582

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.784 | 0.732 to 0.830 | | | 22 % |
| Simulation B (long debt can be called) | 0.785 | 0.730 to 0.834 | -0.001 | -0.024 to +0.020 | 24 % |
| Simulation without random blows | 0.786 | 0.736 to 0.831 | -0.002 | -0.005 to +0.002 | 22 % |
| Same inputs, one average future (no simulation) | 0.777 | 0.728 to 0.821 | +0.007 | -0.010 to +0.026 | 25 % |
| Months of cash at current burn | 0.747 | 0.685 to 0.803 | +0.037 | -0.012 to +0.088 | 25 % |
| Months of costs held in cash | 0.650 | 0.593 to 0.708 | +0.134 | +0.081 to +0.188 | 10 % |
| Altman Z'' | 0.748 | 0.693 to 0.800 | +0.036 | -0.018 to +0.091 | 27 % |
| Cash / current liabilities | 0.658 | 0.594 to 0.718 | +0.126 | +0.070 to +0.185 | 12 % |
| Logistic regression on ratios | 0.792 | 0.723 to 0.855 | -0.008 | -0.066 to +0.047 | 43 % |
| Logistic on ratios + simulation | 0.818 | 0.756 to 0.874 | -0.034 | -0.080 to +0.011 | 47 % |
| Gradient boosting on ratios | 0.828 | 0.770 to 0.878 | -0.043 | -0.082 to -0.001 | 49 % |

Adding the simulation to the regression: +0.025 (+0.005 to +0.047).

**snapshot 2023, 12 months** · 39 failures among 1,865 company-years (1,865 companies), 2.09 %. Chance: 0.410 to 0.587

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.787 | 0.747 to 0.829 | | | 28 % |
| Simulation B (long debt can be called) | 0.779 | 0.731 to 0.825 | +0.008 | -0.012 to +0.026 | 31 % |
| Simulation without random blows | 0.788 | 0.747 to 0.831 | -0.001 | -0.004 to +0.003 | 31 % |
| Same inputs, one average future (no simulation) | 0.775 | 0.731 to 0.819 | +0.012 | -0.005 to +0.029 | 26 % |
| Months of cash at current burn | 0.725 | 0.655 to 0.786 | +0.062 | +0.016 to +0.118 | 21 % |
| Months of costs held in cash | 0.682 | 0.614 to 0.748 | +0.105 | +0.036 to +0.178 | 8 % |
| Altman Z'' | 0.725 | 0.665 to 0.781 | +0.062 | +0.021 to +0.108 | 21 % |
| Cash / current liabilities | 0.700 | 0.621 to 0.771 | +0.087 | +0.019 to +0.158 | 15 % |
| Logistic regression on ratios | 0.832 | 0.783 to 0.878 | -0.044 | -0.105 to +0.016 | 38 % |
| Logistic on ratios + simulation | 0.846 | 0.804 to 0.888 | -0.059 | -0.118 to -0.003 | 49 % |
| Gradient boosting on ratios | 0.819 | 0.775 to 0.861 | -0.032 | -0.088 to +0.028 | 31 % |

Adding the simulation to the regression: +0.015 (-0.004 to +0.034).

**snapshot 2024, 12 months** · 17 failures among 1,713 company-years (1,713 companies), 0.99 %. Chance: 0.373 to 0.638

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.755 | 0.661 to 0.831 | | | 24 % |
| Simulation B (long debt can be called) | 0.788 | 0.695 to 0.863 | -0.034 | -0.072 to +0.002 | 41 % |
| Simulation without random blows | 0.743 | 0.642 to 0.826 | +0.012 | -0.001 to +0.029 | 24 % |
| Same inputs, one average future (no simulation) | 0.711 | 0.626 to 0.789 | +0.044 | +0.014 to +0.073 | 12 % |
| Months of cash at current burn | 0.571 | 0.433 to 0.690 | +0.183 | +0.104 to +0.273 | 12 % |
| Months of costs held in cash | 0.673 | 0.565 to 0.771 | +0.082 | -0.042 to +0.212 | 6 % |
| Altman Z'' | 0.650 | 0.517 to 0.777 | +0.105 | +0.023 to +0.198 | 29 % |
| Cash / current liabilities | 0.668 | 0.545 to 0.786 | +0.086 | -0.023 to +0.220 | 12 % |
| Logistic regression on ratios | 0.836 | 0.749 to 0.911 | -0.081 | -0.162 to +0.006 | 47 % |
| Logistic on ratios + simulation | 0.875 | 0.789 to 0.937 | -0.120 | -0.192 to -0.052 | 47 % |
| Gradient boosting on ratios | 0.831 | 0.727 to 0.912 | -0.076 | -0.175 to +0.018 | 47 % |

Adding the simulation to the regression: +0.039 (+0.006 to +0.077).

**stops reporting with no merger seen and no bankruptcy (separate outcome)** · 203 failures among 5,415 company-years (2,269 companies), 3.75 %. Chance: 0.459 to 0.538

| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |
|---|---|---|---|---|---|
| Simulation (share of futures that run out of cash) | 0.753 | 0.716 to 0.789 | | | 35 % |
| Simulation B (long debt can be called) | 0.741 | 0.703 to 0.777 | +0.013 | +0.005 to +0.021 | 36 % |
| Simulation without random blows | 0.752 | 0.715 to 0.787 | +0.002 | -0.002 to +0.005 | 35 % |
| Same inputs, one average future (no simulation) | 0.738 | 0.703 to 0.774 | +0.015 | +0.001 to +0.028 | 27 % |
| Months of cash at current burn | 0.705 | 0.663 to 0.746 | +0.049 | +0.017 to +0.080 | 34 % |
| Months of costs held in cash | 0.698 | 0.663 to 0.735 | +0.055 | +0.021 to +0.087 | 28 % |
| Altman Z'' | 0.698 | 0.663 to 0.734 | +0.055 | +0.020 to +0.092 | 24 % |
| Cash / current liabilities | 0.721 | 0.685 to 0.756 | +0.032 | -0.004 to +0.067 | 31 % |
| Logistic regression on ratios | 0.624 | 0.583 to 0.663 | +0.130 | +0.094 to +0.167 | 20 % |
| Logistic on ratios + simulation | 0.644 | 0.602 to 0.685 | +0.110 | +0.076 to +0.141 | 20 % |
| Gradient boosting on ratios | 0.677 | 0.640 to 0.712 | +0.077 | +0.047 to +0.105 | 20 % |

Adding the simulation to the regression: +0.020 (+0.006 to +0.033).

## Calibration by tenth, test years, 12 months

| Tenth | Company-years | Share of futures that run out of cash | After the two-number correction | Really failed | Failures |
|---|---|---|---|---|---|
| 1 | 557 | 0.0 % | 0.21 % | 0.18 % | 1 |
| 2 | 557 | 0.0 % | 0.21 % | 0.18 % | 1 |
| 3 | 556 | 0.0 % | 0.21 % | 0.00 % | 0 |
| 4 | 557 | 0.6 % | 0.41 % | 0.18 % | 1 |
| 5 | 557 | 5.8 % | 0.82 % | 0.36 % | 2 |
| 6 | 556 | 22.9 % | 1.25 % | 1.08 % | 6 |
| 7 | 557 | 50.5 % | 1.72 % | 4.13 % | 23 |
| 8 | 556 | 73.1 % | 2.19 % | 3.60 % | 20 |
| 9 | 557 | 88.3 % | 2.88 % | 4.67 % | 26 |
| 10 | 557 | 97.9 % | 4.79 % | 4.85 % | 27 |

The correction (fitted on the early years) puts the riskiest tenth right and falls short in the middle: mean 1.47 % against 1.92 % observed.

## Blows needed to bring the company down (average path, severe blows, 12 months)

The count was defined before the test; the table by count was in the script before it ran. Severe blow = upper end of each range, all in month 1. Sizes are assumptions.

| Blows needed | Test 2022-2024: failed | 95 % interval | Fit years 2017, 2018, 2019 and 2021: failed | 95 % interval |
|---|---|---|---|---|
| none: already on course to run out | 89 of 1,984 = 4.49 % | 3.66 % to 5.49 % | 56 of 1,761 = 3.18 % | 2.46 % to 4.11 % |
| one | 14 of 1,010 = 1.39 % | 0.83 % to 2.31 % | 18 of 1,616 = 1.11 % | 0.71 % to 1.75 % |
| two together | 1 of 393 = 0.25 % | 0.04 % to 1.43 % | 2 of 554 = 0.36 % | 0.10 % to 1.31 % |
| more than two | 3 of 2,180 = 0.14 % | 0.05 % to 0.40 % | 7 of 3,035 = 0.23 % | 0.11 % to 0.47 % |

The first line is also the warning: 36 % of company-years were «already on course to run out» and 95.5 % of those did not fail within 12 months. Listed companies raise money, cut costs or sell assets. The steps from none to one and from one to more than two are clear; two against more than two is not.

| Group (test years) | n | No blow | One | Only two together | Not even two |
|---|---|---|---|---|---|
| all sizes, 12 months, failures caught (riskiest 10 %) | 27 | 100.0 % | 0.0 % | 0.0 % | 0.0 % |
| all sizes, 12 months, all failures | 107 | 83.2 % | 13.1 % | 0.9 % | 2.8 % |
| all sizes, 18 months, all failures | 152 | 77.6 % | 15.8 % | 2.0 % | 4.6 % |
| revenue 1M+, 12 months, all failures | 87 | 81.6 % | 16.1 % | 1.1 % | 1.1 % |
| all sizes, companies that did not fail | 5,415 | 34.5 % | 18.2 % | 7.2 % | 40.1 % |

## Looked at afterwards (not registered: leads, not results)

Failures that each rule leaves in its SAFEST half of companies:

| Rule | Failures left there | 95 % interval |
|---|---|---|
| simulation | 4.7 % | 1.0 % to 9.4 % |
| months of cash at burn | 15.0 % | 9.0 % to 22.7 % |
| Altman | 19.6 % | 10.6 % to 27.5 % |
| cash/current liabilities | 29.0 % | 20.6 % to 37.6 % |
| logistic | 8.4 % | 3.2 % to 14.1 % |
| logistic + simulation | 5.6 % | 1.6 % to 10.6 % |
| one average future | 5.6 % | 1.9 % to 10.9 % |

- The regression owes part of its lead to company size: refitted without size it gives 0.792 (0.816 with it) and catches 37 % in the riskiest tenth. Very small companies often vanish without a bankruptcy filing.
- For «stops reporting with no merger seen», the simulation ranks better than the regression (0.753 against 0.624), which was fitted on bankruptcies only.
- «Blows needed», a count from 0 to 3, ranks about as well as the whole simulation (0.771 against 0.779).

## Eight closed cases ([casos.json](casos.json))

Chosen by hand after the test, for being known and closed. They illustrate; they prove nothing. None of them was in the riskiest 10 %, and the last one was missed.

| Company | Figures public on | Failed on (filing) | Futures out of cash in 12 months | Riskier than | Months of cash |
|---|---|---|---|---|---|
| SmileDirectClub | 2023-02-28 | 2023-10-02 | 74 % | 76 % of companies | 7.1 |
| Tattooed Chef | 2023-05-15 | 2023-07-06 | 92 % | 88 % of companies | 0.8 |
| Waitr Holdings (ASAP) | 2023-04-17 | 2024-04-02 | 82 % | 80 % of companies | 5.0 |
| AppHarvest | 2023-03-15 | 2023-07-24 | 77 % | 79 % of companies | 7.6 |
| Shift Technologies | 2023-03-31 | 2023-10-10 | 65 % | 70 % of companies | 10.6 |
| Proterra Inc | 2023-03-17 | 2023-08-08 | 58 % | 67 % of companies | 12.1 |
| Cue Health | 2024-03-13 | 2024-05-28 | 72 % | 73 % of companies | 7.0 |
| InVivo Therapeutics | 2023-03-01 | 2024-02-01 | 0 % | 15 % of companies | 18.7 |

Cue Health a year earlier: 16 % of futures, riskier than 52 % of companies. The simulation did not see it coming.

## Limits
- 107 failures in 12 months, 152 in 18. The 2024 snapshot alone has 17: its line says little.
- Listed companies of one country that publish accounts. Nothing here was tested on small private companies, the people the product is for.
- Reports filed after 30 June, fiscal years closing between April and September, and balance sheets without current items are out. Late filers fail more, so some failures are missing (Tupperware, for example).
- Frequencies and sizes of the blows are assumptions. The fit doubled their frequency, but the ranking hardly depends on them.
- The 18-month outcome of the 2021 reports overlaps in time with the first months of the 2022 test. At 12 months the overlap is smaller: only 2021 reports filed in the spring of 2022 reach into the spring of 2023.
- Quarterly history comes from the last filed value of each quarter, not always the original. It only feeds the variability.
- The snapshot of 2020 was not done: the server slowed down to about 175 KB a second at the end.
 The table by company is not published, because it scores companies that are alive today.

## Sources
- Accounts as first filed: https://www.sec.gov/files/dera/data/financial-statement-data-sets/2018q1.zip and the same address for 2018q2, 2019q1-q2, 2020q1-q2, 2022q1-2025q2 (sub.txt and num.txt).
- Quarterly history: https://data.sec.gov/api/xbrl/frames/us-gaap/Revenues/USD/CY2019Q1.json and the like. Filing histories: https://data.sec.gov/submissions/CIK0001822928.json and the like.
- Bankruptcies: https://efts.sec.gov/LATEST/search-index (forms=8-K, items=1.03), 2016 to 23-Dec-2026, each counted filing opened.
- Altman Z'': E. I. Altman, July 2000, page 27, https://moodle2.units.it/pluginfile.php/322514/mod_resource/content/0/Zscores.pdf
- Cases: addresses inside [casos.json](casos.json).
