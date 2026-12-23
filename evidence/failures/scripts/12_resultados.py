# Writes resultados.md from the saved numbers (no figure typed by hand in the tables)
import json,os,pandas as pd
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),".."); C=P+"/datos/clean/"; R=json.load(open(C+"prueba.json")); G=json.load(open(C+"golpes.json")); T=json.load(open(C+"golpes_tasas.json")); M=json.load(open(C+"mitad_segura.json")); K=json.load(open(P+"/casos.json",encoding="utf8"))["cases"]
p=lambda v,n=1:f"{100*v:.{n}f} %"; ci=lambda c,n=3:f"{c[0]:.{n}f} to {c[1]:.{n}f}"
L=[]; w=L.append
def tabla(b):
    w(f"\n**{b['sample']}** · {b['failures']} failures among {b['rows']:,} company-years ({b['companies']:,} companies), {p(b['rate'],2)}. Chance: {b['chance'][0]:.3f} to {b['chance'][2]:.3f}\n")
    w("| Rule | Area under the curve | 95 % interval | Simulation minus this rule | 95 % interval | Failures in the riskiest 10 % |\n|---|---|---|---|---|---|")
    for r in b["rules"]: w(f"| {r['rule']} | {r['auc']:.3f} | {ci(r['auc_ci'])} | "+("" if r["rule"].startswith("Simulation (") else f"{r['sim_minus_rule']:+.3f} | {r['dif_ci'][0]:+.3f} to {r['dif_ci'][1]:+.3f}")+("| |" if r["rule"].startswith("Simulation (") else " |")+f" {p(r['top10'],0)} |")
    a=b["adding_simulation_to_logistic"]; w(f"\nAdding the simulation to the regression: {a['dif']:+.3f} ({a['ci'][0]:+.3f} to {a['ci'][1]:+.3f}).")
w("""# Does simulating bad years say who fails better than simple rules?

U.S. listed companies outside finance, 2 to 1,000 million dollars in assets. Settings fixed on the reports of 2017, 2018, 2019 and 2021; tested once on those of 2022, 2023 and 2024.
The rules were written in notas.md before any outcome was joined; version B and the two pieces taken out were added after a look at the fit years and before the test years were opened. Area under the curve: the chance that a company that failed ranks above one that did not (0.5 = coin, 1 = perfect).

## Answer
1. **Better than counting months of cash, and better than the Altman score.** Yes, by about 0.07 and 0.06, with intervals above zero.
2. **Better than a regression fitted on past failures.** No. The regression ranks higher (0.816 against 0.779; the interval of the difference touches zero) and catches clearly more in the riskiest 10 % (45 % against 25 %). Adding the simulation to it improves it a little (+0.023, interval above zero).
3. **The thousands of random futures and the random blows add almost nothing to the ranking.** Without random blows: 0.778 against 0.779. One average future, no chance at all: 0.763. What works is putting cash, monthly loss, debt falling due and trend together in one month-by-month account.
4. **«Two blows together» does not explain the failures caught.** All 27 caught in the riskiest 10 % fell with no blow: they were already on course to run out of cash. Of all 107 failures, one needed two blows together.
5. **The share of futures is not a probability.** Where the simulation said 98 %, 4.8 % failed.

## The test""")
for b in R["blocks"]: tabla(b)
w("\n## Calibration by tenth, test years, 12 months\n\n| Tenth | Company-years | Share of futures that run out of cash | After the two-number correction | Really failed | Failures |\n|---|---|---|---|---|---|")
for r in R["calibration12"]: w(f"| {r['t']} | {r['n']} | {p(r['simulated'])} | {p(r['corrected'],2)} | {p(r['failed'],2)} | {r['failures']} |")
w("\nThe correction (fitted on the early years) puts the riskiest tenth right and falls short in the middle: mean 1.47 % against 1.92 % observed.")
w("\n## Blows needed to bring the company down (average path, severe blows, 12 months)\n\nThe count was defined before the test; the table by count was in the script before it ran. Severe blow = upper end of each range, all in month 1. Sizes are assumptions.\n\n| Blows needed | Test 2022-2024: failed | 95 % interval | Fit years 2017, 2018, 2019 and 2021: failed | 95 % interval |\n|---|---|---|---|---|")
for k,n in enumerate(["none: already on course to run out","one","two together","more than two"]):
    a,b=T[f"test 2022-2024|{k}"],T[f"fit 2017-2021|{k}"]; w(f"| {n} | {a['failures']} of {a['companies']:,} = {p(a['rate'],2)} | {p(a['ci'][0],2)} to {p(a['ci'][1],2)} | {b['failures']} of {b['companies']:,} = {p(b['rate'],2)} | {p(b['ci'][0],2)} to {p(b['ci'][1],2)} |")
w("\nThe first line is also the warning: 36 % of company-years were «already on course to run out» and 95.5 % of those did not fail within 12 months. Listed companies raise money, cut costs or sell assets. The steps from none to one and from one to more than two are clear; two against more than two is not.")
w("\n| Group (test years) | n | No blow | One | Only two together | Not even two |\n|---|---|---|---|---|---|")
for k in ("test 2022-2024 | all sizes | y12 | failures caught (riskiest 10 %)","test 2022-2024 | all sizes | y12 | all failures","test 2022-2024 | all sizes | y18 | all failures","test 2022-2024 | revenue 1M+ | y12 | all failures","test 2022-2024 | all sizes | companies that did not fail"):
    v=G[k]; w(f"| {k.replace('test 2022-2024 | ','').replace('y12','12 months').replace('y18','18 months').replace(' | ',', ')} | {v['n']:,} | {p(v['falls_with_no_blow'])} | {p(v['one_blow'])} | {p(v['only_two_together'])} | {p(v['not_even_two'])} |")
w("\n## Looked at afterwards (not registered: leads, not results)\n\nFailures that each rule leaves in its SAFEST half of companies:\n\n| Rule | Failures left there | 95 % interval |\n|---|---|---|")
for k,v in M.items(): w(f"| {k} | {p(v['failures_left_in_safest_half'])} | {p(v['ci'][0])} to {p(v['ci'][1])} |")
w("""
- The regression owes part of its lead to company size: refitted without size it gives 0.792 (0.816 with it) and catches 37 % in the riskiest tenth. Very small companies often vanish without a bankruptcy filing.
- For «stops reporting with no merger seen», the simulation ranks better than the regression (0.753 against 0.624), which was fitted on bankruptcies only.
- «Blows needed», a count from 0 to 3, ranks about as well as the whole simulation (0.771 against 0.779).

## Eight closed cases ([casos.json](casos.json))

Chosen by hand after the test, for being known and closed. They illustrate; they prove nothing. None of them was in the riskiest 10 %, and the last one was missed.

| Company | Figures public on | Failed on (filing) | Futures out of cash in 12 months | Riskier than | Months of cash |
|---|---|---|---|---|---|""")
for c in K: w(f"| {c['name']} | {c['figures_public_on']} | {c['failure_date_filing']} | {p(c['simulation']['share_of_futures_out_of_cash_12m'],0)} | {p(c['simulation']['riskier_than_share_of_companies'],0)} of companies | {c['simple_rules']['months_of_cash_at_burn']} |")
w("""
Cue Health a year earlier: 16 % of futures, riskier than 52 % of companies. The simulation did not see it coming.

## Limits
- 107 failures in 12 months, 152 in 18. The 2024 snapshot alone has 17: its line says little.
- Listed companies of one country that publish accounts. Nothing here was tested on small private companies, the people the product is for.
- Reports filed after 30 June, fiscal years closing between April and September, and balance sheets without current items are out. Late filers fail more, so some failures are missing (Tupperware, for example).
- Frequencies and sizes of the blows are assumptions. The fit doubled their frequency, but the ranking hardly depends on them.
- The 18-month outcome of the 2021 reports overlaps in time with the first months of the 2022 test. At 12 months the overlap is smaller: only 2021 reports filed in the spring of 2022 reach into the spring of 2023.
- Quarterly history comes from the last filed value of each quarter, not always the original. It only feeds the variability.
- The snapshot of 2020 was not done: the server slowed down to about 175 KB a second at the end.
- The table by company is not published, because it scores companies that are alive today.

## Sources
- Accounts as first filed: https://www.sec.gov/files/dera/data/financial-statement-data-sets/2018q1.zip and the same address for 2018q2, 2019q1-q2, 2020q1-q2, 2022q1-2025q2 (sub.txt and num.txt).
- Quarterly history: https://data.sec.gov/api/xbrl/frames/us-gaap/Revenues/USD/CY2019Q1.json and the like. Filing histories: https://data.sec.gov/submissions/CIK0001822928.json and the like.
- Bankruptcies: https://efts.sec.gov/LATEST/search-index (forms=8-K, items=1.03), 2016 to 23-Dec-2026, each counted filing opened.
- Altman Z'': E. I. Altman, July 2000, page 27, https://moodle2.units.it/pluginfile.php/322514/mod_resource/content/0/Zscores.pdf
- Cases: addresses inside [casos.json](casos.json).
""")
open(P+"/resultados.md","w",encoding="utf8").write("\n".join(L))
