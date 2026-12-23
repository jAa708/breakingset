# Does simulating bad years say who fails better than simple rules? · working notes

## 0. Written on 23-Dec-2026 03:45 Cali, BEFORE any outcome was joined to any figure
(only seen so far: number of 8-K filings with item 1.03 per half-year, file sizes, column names)

### Data
- Figures as first filed, with the filing date: U.S. SEC «Financial Statement Data Sets», quarterly files 2018q1-2025q2 (Q1 and Q2 of each year),
  https://www.sec.gov/files/dera/data/financial-statement-data-sets/<yyyyqn>.zip (only sub.txt and num.txt). Not the «frames» interface for the
  annual figures: frames gives the LAST filed value of each period, so a survivor would show next year's restated figure and a failed company the original.
- Quarterly history (revenue, operating result) for the variability: https://data.sec.gov/api/xbrl/frames/us-gaap/<Concept>/USD/CY<yyyy>Q<n>.json.
- Outcome: 8-K filings with item 1.03, https://efts.sec.gov/LATEST/search-index (forms=8-K, items=1.03), 2016 to today; cross-checked with
  https://data.sec.gov/submissions/CIK<10 digits>.json for the companies of the universe if the download budget allows.

### Universe and dates
- Snapshot Y = annual report (10-K or 10-KT, not amendments) for a fiscal year ended between 1-Oct-Y and 31-Mar-(Y+1), filed 1-Jan to 30-Jun of Y+1.
  Snapshots 2017, 2018, 2019, 2021 (fit) and 2022, 2023, 2024 (test, used once). 2020 apart, reported only if the budget allows.
- The clock starts on the FILING date.
- Out: SIC 6000-6499 and 6700-6799 except 6794 (banks, brokers, insurers, trusts, blank checks), missing SIC; total assets outside 2 to 1,000 million USD;
  no revenue and no operating cost (shells); companies with an item 1.03 in the 24 months before the filing date (already in bankruptcy);
  missing cash, or missing both operating cash flow and operating result, or missing liabilities needed by the rules. All rules are compared on the same companies.
- Primary sample: that universe. Secondary, also fixed now: only companies with revenue of at least 1 million USD (the product is for companies with customers).

### Outcome
- Fails: first 8-K item 1.03 dated within 365 days (primary) and 548 days after the filing date. Each filing of a counted failure is opened and must
  mention a petition, receivership, assignment for creditors or similar proceeding; those that do not are dropped and listed.
- Separate outcome: stops reporting = no total assets reported for any quarter ending from 9 months after the filing date on, and no item 1.03.

### The simulation (monthly, 18 months, 2,000 futures per company, seed fixed)
- Start: cash + short investments. Base monthly operating cash = half reported operating cash flow, half (operating result + depreciation + stock pay +
  impairments − interest), divided by 12. Less investment that cannot be postponed: 0.5 × min(capex, depreciation) / 12 [assumption].
- Revenue: log random walk; monthly spread from the company's own year-on-year quarterly changes, shrunk toward the median of its 2-digit SIC with weight n/(n+4);
  drift = half of last year's growth (clipped −70 % to +30 % log). Lost revenue costs its gross margin; 30 % of the loss is offset by cutting costs [assumption].
- Margin: persistent noise (0.9 monthly) with the spread of the company's own quarterly operating margin, shrunk the same way.
- Debt due within a year: falls due in one random month of the first 12; with probability (1−rho) it is not renewed and is paid from cash.
  rho depends on two groups: healthy (positive equity and operating cash before interest above 1.5 × interest) and weak. From month 13, 1/60 of the long debt a month, same renewal draw.
- New money: when cash is under 2 months of costs the company tries to raise 6 months of burn; monthly probability pi (half of it with negative equity).
- Random blows, yearly frequency × kappa [ALL ASSUMPTIONS, not sourced]: largest customer leaves 10 % (−10 to −35 % of revenue, stays), input cost jump 15 %
  (+5 to +20 % of cost of revenue, 6 months), stoppage or cyberattack 5 % (25 to 100 % of a month without revenue + 1 to 5 % of yearly revenue in costs),
  large unpaid invoices 10 % (15 to 50 % of receivables lost), lender closes the door 5 % (debt due is called, no new money for 6 months),
  claim, fine or repair 5 % (2 to 10 % of yearly costs), slump in demand 10 % (−10 to −30 % for 9 months).
- Fails in a future when cash < m months of costs. Score = share of the 2,000 futures that fail within 12 (or 18) months.
- Free parameters, chosen ONLY with 2017, 2018, 2019 and 2021 by mean area under the curve at 12 months over the four snapshots:
  rho weak {0.3, 0.5, 0.7, 0.9} (healthy = half way to 1), pi {0, 0.1, 0.25, 0.5}, kappa {0.5, 1, 2}, m {0, 0.5, 1}.

### What it is compared with (test years)
1. Months of cash at the current burn: cash / (−operating cash flow / 12); companies that do not burn = all tied as safest.
   Variant fixed now, because it has no ties: cash / (yearly cash costs / 12).
2. Altman Z'' 1995 = 6.56 × working capital/assets + 3.26 × retained earnings/assets + 6.72 × operating result/assets + 1.05 × book equity/liabilities.
3. Cash / current liabilities.
4. Logistic regression (L2, C = 1, standardised ratios clipped at 1st and 99th percentile of the fit years) fitted on 2017-2019 and 2021.
5. Chance (0.5; labels shuffled 1,000 times).
6. Reference, not a rival rule: the same regression plus the simulation score, to see whether the simulation adds anything; and gradient boosting on the same ratios.

### How it is read
- Primary: area under the curve, 12 months, the three test snapshots pooled; 95 % interval by 2,000 bootstrap draws of companies (a company with several snapshots goes together).
- «Better than X» is said only if the 95 % interval of the paired difference is above zero. «As good as» is not said from a difference that includes zero: «no difference could be shown».
- Also: share of failures in the riskiest 10 %, calibration by tenth (raw, and after a two-number correction fitted on the early years), number of failures and companies.
- Combination: baseline path (no noise, average) plus each blow at its severe size (upper end of the range), one at a time and in pairs. Among failures caught
  (riskiest 10 %): share that fall with no blow, with one, only with two together, or with neither.

## 0b. Added 23-Dec-2026 04:00, before any test-year outcome was joined (fit years were already seen)
- A look at the fit years (outcome from the search list alone) showed that the pieces run and that debt over assets, which the simulation hardly uses, says something.
  So a SECOND version is registered, reported beside the first and never instead of it. Version B = the same, plus: in a month in which the company loses cash,
  its long debt can be called (breach of loan terms) with a monthly chance chosen on the fit years among 1, 2, 4, 8 and 15 %. The primary test is still the first version.
- «Stops reporting» is read from each company's filing history (no 10-K, 10-Q, 20-F or 40-F filed between 270 and 548 days after the figures were public), better than the total-assets
  frames written above. Those with a merger or change-of-control 8-K are told apart.
- The Altman formula was opened at source: E. I. Altman, «Predicting Financial Distress of Companies: Revisiting the Z-Score and ZETA Models», July 2000, page 27,
  https://moodle2.units.it/pluginfile.php/322514/mod_resource/content/0/Zscores.pdf : Z'' = 6.56 X1 + 3.26 X2 + 6.72 X3 + 1.05 X4.
- The fit grid is run with 120 futures per company and 12 months to stay under 5 minutes; the chosen settings are run with 2,000 futures and 18 months.
- Two pieces taken out, also registered before the test, to know WHAT works: the simulation without the random blows (kappa = 0), and one average future with the same
  inputs and no chance at all (lowest cash over monthly costs in 12 months, debt due paid in month 6).

## 1. Fitted on 2017, 2018, 2019 and 2021 (23-Dec-2026 04:03), before opening the test years' results
- Outcome cleaning (done without seeing any score): 236 filings opened; dropped by hand because they were about a minor subsidiary (Avadel, Edison Nation, DarkPulse, Clearday, Gold Flora's of
  October 2024; its own receivership of March 2025 counts) or carried the wrong item number (Luna Innovations, Zoom Telephonics, BitNile/Ault). A subsidiary that holds the main operations counts (Wejo, RVL, National CineMedia, One World Products).
- 144 settings, mean area under the curve 0.718 to 0.772 (the choice of settings matters little). Chosen by the written rule: rho weak 0.3, pi 0.1, kappa 2, m 0.
- Version B: 15 % a month (the edge of what was allowed).

## 2. After the test (23-Dec-2026 04:15)
- The test ran once (scripts/08_prueba.py; it refuses to run again). Areas rechecked with scikit-learn on eight rules: same four decimals.
- Version B, the simulation without random blows and the single average future are reported beside the first version in resultados.md.
- scripts/11_despues.py and the regression without size were looked at afterwards and are labelled so.
- 2020 snapshot not done: download stalled (about 175 KB per second); the unfinished pieces were deleted.
- Order of the scripts: 01, 02, 02b, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12. motor.py is the engine, comun.py the shared pieces.
