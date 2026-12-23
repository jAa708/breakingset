# How the sales of real companies move, and a model that imitates them (23-Dec-2026)

## In short
1. **What everybody does is wrong in the way that matters.** Repeating last year with noise says that 0.0 % of businesses lose 30 % of their sales in a year. The real figure in the exam was 6.2 %. Drawing real paths of similar businesses says 5.1 %.
2. **It travels.** The library made only with bars and restaurants of Texas, without touching anything, gave 7.4 % on 934 listed companies of Taiwan of about thirty sectors that it had never seen; the real figure was 7.6 %.
3. **Outside a pandemic, bad years are private.** Of all the yearly movement of sales, 98.3 % belongs to each business and 1.7 % is common (2008-2019 and 2022-2026).
4. **It predicts closings little.** With sales alone, the simulation orders closings slightly better than size, age and last year's change (0.656 against 0.643; 0.5 = coin, 1 = perfect). The intervals of the two overlap almost entirely.

## 1. Data (all free, opened on 23-Dec-2026)
| Source | What it is | Used |
|---|---|---|
| Texas Comptroller, https://data.texas.gov/resource/naix-2893 | monthly receipts of each place with a mixed drinks permit, Jan-2007 to Oct-2026 | 3,906,603 rows; 55,809 businesses; **29,139 with 36 months or more** |
| Taiwan stock exchanges, https://mopsov.twse.com.tw/nas/t21/ (files t21sc03 of `sii` and `otc`; described as open data at https://data.gov.tw/dataset/18420) | monthly revenue that each listed company must publish, Jan-2013 to Nov-2026 | 1,991 companies, 1,920 with 36 months or more |
| New York taxi commission, https://data.cityofnewyork.us/resource/2v9c-2k7f | monthly **trips** (not money) of each car-service company, Jan-2015 to Sep-2026 | 888 companies, 652 with 36 or more |
| Oregon liquor commission, https://data.oregon.gov/resource/gyqr-vac8 | monthly sales of each liquor store, Jan-2020 to Nov-2026 | 288 stores, 285 with 36 or more |
| Eurostat, `sts_setu_m` and `sts_trtu_m` (turnover, not adjusted for season) | sector indices, median of 8 to 27 countries | shape of the year, 2009 and 2020 |
| US Census, https://www.census.gov/retail/mrts/www/mrtssales92-present.xlsx | retail and food services by kind of business, 1992 to Oct-2026, block not adjusted | same |

**The most important limit:** the Texas figure is liquor, wine, beer and cover charge. It is not the food. In a bar it is almost everything; in a restaurant, a part.

Business = one taxpayer at one address. Closing = no sales for 6 months or more until the end of the data. Of the 29,139: 14,529 open, 9,817 closed, 4,793 transferred (another taxpayer started at the same address). 2,142 had a gap of 6 months or more and came back: counting a gap as a closing would have been an error.

## 2. What real sales do (Texas, businesses with 2,000 dollars a month or more)
**Falls against the year before**
| | falls more than 20 % | 30 % | 50 % | n |
|---|---|---|---|---|
| A month, all years | 19.9 % | 12.3 % | 5.8 % | 2,264,040 |
| A month, without 2020-21 | 17.2 % | 9.4 % | 3.4 % | 2,003,723 |
| A month of 2020 | 61.4 % | 53.9 % | 39.1 % | 136,492 |
| A whole year, all years | 13.0 % | 7.6 % | 3.2 % | 189,682 |
| A whole year, without 2020-21 | 9.4 % | 4.2 % | 1.2 % | 166,217 |
| The year 2009 | 15.3 % | 6.5 % | 1.7 % | 7,953 |
| The year 2020 | 74.0 % | 60.9 % | 33.4 % | 11,657 |

These yearly rows count only businesses that sold in both years. Section 3 also counts those that closed, with the level they had before closing, so its real figures are higher.

- **Season:** typical month from 93 % (January, November) to 108 % (March) of the average. For one business the weakest month of the year is at 77 % of its average and the strongest at 128 % (medians).
- **Length of a fall** (three months under 80 % of the year before; started in 2009-2018): half last 3 months or less, one in ten 10 or more; deepest point, 29 % below. 89 % come back over the line and 10 % stop selling first. Those started from March to May 2020: half last 8 months or less, one in ten 23 or more; 76 % below.
- **April 2020:** 45 % of businesses sold zero. The whole panel sold 7 % of April 2019.
- **Size** (years down over 30 %, without 2020-21): 8.1 % of those selling 2,000 to 5,000 dollars a month; 2.8 % of those over 100,000.
- **Age:** 6.6 % under 3 years; 2.3 % over 20 years.
- **Closing:** 9.6 % in the first year of sales, 25.4 % by the third, 35.2 % by the fifth, 50.9 % by the tenth (transfers apart; n = 37,412).

## 3. Models
Two rounds. In the first, settings were chosen (training up to 2017, 30 % of taxpayers never seen, futures of 2018-2019). Then they were frozen and the exam was run once: training with futures ended by Dec-2022 (in practice Feb-2020, because pandemic months are left out), 6,000 futures of 3,390 businesses never seen, from Dec-2022 to Aug-2026.

**Exam** (loss: pinball, as % of an average month, lower is better)
| Model | Loss, year 1 / year 2 | 80 % band holds | 95 % band holds | Year down over 30 %: simulated (real 6.2) | 6 months in a row under 80 %: simulated (real 9.6) |
|---|---|---|---|---|---|
| a. Repeat last year + noise | 14.88 / 19.02 | 89.5 % | 94.8 % | 0.0 % | 0.7 % |
| a2. Formula with 12 numbers | 11.86 / 15.08 | 83.8 % | 94.7 % | 5.8 % | 8.5 % |
| **b. Real paths of similar businesses (chosen)** | 11.41 / 14.83 | 77.6 % | 93.4 % | 5.1 % | 7.7 % |
| c. Boosting by quantiles | 11.30 / 14.61 | 76.9 % | 92.9 % | 5.7 % | 6.5 % |
| d. Small neural network (trained on the processor) | 11.13 / 14.46 | 78.6 % | 94.0 % | 5.6 % | 6.8 % |

**The network had 2.5 % less loss in the exam, and it is said here because the chosen one did not win on that measure.** Real paths stay for these reasons: they had been frozen before the exam (the network's result of the first round, 0.9 % less loss, had not arrived yet); they imitate long slumps better, which is what kills a company; and the network trained in Texas alone was 2.2 % worse in Taiwan. Trained with the four places, the network is ahead by 1.6 % in Texas, 1.7 % in Taiwan and 3.3 % in New York, and level in Oregon. By loss alone, the network would be the choice.

**What the exam missed.** Real months fell below the band 15.3 % of the time and above it 7.1 % (they should be 10 and 10). In 2024 and 2025 the typical month sold 5 % less than a year before, something the training years did not have. Seen afterwards, one common factor (3 % less in year 1, 7 % less in year 2) corrects most of it: 6.4 % simulated against 6.8 % real in a new sample.

**A pandemic is not learned from normal years.** With origins in Dec-2019 the model of normal years says 3.9 % of years down over 30 %; the real figure was 61.1 %. That is why the crisis is a separate library and a separate switch.

**Other places, library of Texas frozen** (futures of 2023-2026, years down over 30 %)
| Place | Simulated | Real | 80 % band holds |
|---|---|---|---|
| Taiwan, listed companies (5,446 futures of 934 companies) | 7.4 % | 7.6 % | 76.5 % |
| Oregon, liquor stores (883 of 149) | 1.5 % | 0.7 % | 89.7 % |
| New York, car services (741 of 164) | 8.5 % | 13.6 % | 63.9 % |

In Taiwan the total hides differences between sectors: building 16.8 % simulated against 27.0 % real; telecom equipment 10.9 against 15.7; biotech 5.7 against 3.3; cars 4.4 against 0.9.

## 4. The exported file
Mixed library of the four places: 35,914 paths of normal years and 4,430 of the crisis, 1.56 MB. Checked on companies that the file does not hold (years down over 30 %, simulated / real):

| Place and starts | Simulated / real | 80 % band holds |
|---|---|---|
| Texas, 2008-2018 | 4.7 / 4.9 | 79.4 % |
| Texas, 2023-2024 | 5.5 / 6.6 | 78.9 % |
| Taiwan, 2014-2018 | 5.5 / 6.3 | 76.4 % |
| Taiwan, 2023-2024 | 6.7 / 5.0 | 79.0 % |
| New York, 2016-2018 (the apps were taking the market) | 13.2 / 32.2 | 68.4 % |
| New York, 2023-2024 | 9.4 / 15.3 | 68.9 % |
| Oregon, 2023-2024 | 1.4 / 0.5 | 89.1 % |
| Texas, knowing only 12 months | 4.3 / 6.6 | 76.2 % |
| Crisis, Texas | 62.4 / 63.4 | 81.9 % |
| Crisis, Taiwan | 5.1 / 7.3 | 73.7 % |
| Crisis, New York (103 companies) | 73.4 / 76.7 | 77.6 % |

This check changes the companies, not the years: the file holds paths of the same years. The clean test in time is the exam of section 3. The crisis rows only say that the library of 2020 describes 2020.

The browser version gives the same result as the Python one in 20 of 20 cases.

## 5. Which businesses close?
Rule fixed with Dec-2015, 2016 and 2017: share of futures with sales under 80 % of the base for 4 months in a row (best of 30 combinations). One test: 3,381 businesses never seen, selling in Dec-2019 and with 24 months of history or more; 370 closed by Dec-2021 (10.9 %; in the earlier years, 10.1 to 11.7 %).

| Ordered by | AUC (95 % interval) | Closed among the 10 % with highest risk |
|---|---|---|
| Size | 0.618 (0.589 to 0.648) | 16.0 % |
| Age | 0.551 (0.519 to 0.583) | 15.1 % |
| Last year's change | 0.622 (0.591 to 0.655) | 29.6 % |
| Size + age + change | 0.643 (0.610 to 0.672) | 25.1 % |
| **Simulated share** | **0.656 (0.625 to 0.682)** | 24.3 % |
| The three + simulated share | 0.666 (0.632 to 0.692) | 25.4 % |
| Boosting with 7 traits | 0.682 (0.647 to 0.710) | 30.8 % |

By fifths of the simulated share, closings go up in order: 5.2, 6.8, 9.5, 11.8 and 21.4 %. Adding it to the other three raises AUC by 0.024 (0.000 to 0.045). In the riskiest tenth, last year's change alone finds more closings. Sales alone do not tell who dies: cash, debt and margins are missing, and that is the work of the rest of the product.

## 6. Sector table (`sectores.json`)
Shape of the year, change of 2009 and 2020 and worst quarter of 2020 for the Eurostat and US Census sectors; and noise of individual companies for 32 groups. Examples, worst quarter of 2020 against the year before (median of countries): travel agencies -91 %, hotels -80 %, food service -57 %, clothing shops -55 %, computer services -1 %, internet shops +12 %.

## The exam again, with a limit on what a month can sell (23-Dec-2026)

The product does not let a month sell more than **1.5 times the normal month** of its season: a company cannot sell much more than it can make. It is an assumption, and this is what it does. Script: `scripts/19_exam_with_limit.py`. The same 6,000 futures of businesses never seen, the same draws; only the simulated months are lowered, not the real ones.

| | Loss, year 1 / year 2 | 80 % band holds | 95 % band holds | Year down over 30 % (real 6.2) | Average level of the first year (real 0.996) | Years 20 % over normal (real 9.4) |
|---|---|---|---|---|---|---|
| Without limit | 11.41 / 14.83 | 77.6 % | 93.4 % | 5.1 % | 1.027 | 11.8 % |
| **Limit 1.5** | 11.75 / 15.09 | 75.9 % | 89.9 % | 5.4 % | 0.984 | 8.6 % |
| Limit 2 | 11.54 / 14.86 | 77.1 % | 92.3 % | 5.2 % | 0.999 | - |

- **What it improves:** bad years come a little closer to the real ones, and good years stop being too many.
- **What it makes worse:** the loss, by 3 %, and the 95 % band, because real businesses do have such months: 4.45 % of the real months of this exam are over 1.5 (1.83 % over 2), and 3.2 % of the real years are 50 % over normal.
- **In the library**, 5.6 % of the months of the first year are over 1.5: bars and restaurants of Texas 4.5 %, listed companies of Taiwan 8.3 %, car services of New York 12.2 %, liquor shops of Oregon 0.5 %.
- It was not chosen with this exam: it is there because a haulier of ten trucks ended a year with 1.9 million. By this exam alone, no limit or one of 2 would be better.
