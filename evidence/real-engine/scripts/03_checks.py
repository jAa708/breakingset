# Checks of the translation. Only accounts, no outcome and no score of a company against what happened to it. Everything on the fit years (2017 to 2021), except the count of cuts.
import argparse, json, os, subprocess, sys
import numpy as np, pandas as pd
from importlib import import_module
accounts = import_module("02_translate").accounts
p = argparse.ArgumentParser()
for k in ("first-test", "extra", "out"): p.add_argument("--" + k, required=True)
a = p.parse_args(); here = os.path.dirname(os.path.abspath(__file__)); SEED = 20261223; R = {}
d = accounts(a.first_test, a.extra).set_index("adsh"); n = pd.read_parquet(a.out + "/notes.parquet").set_index("adsh"); d = d.loc[n.index]

# 1. What is missing, cut or impossible, by group of years. Shares of reports
flag = lambda k: n[k].fillna(False).astype(bool)
W = dict(no_sales=n.sales == "none", sales_from_costs=n.sales == "from costs", only_a_result=n.sales == "only its result", cost_of_sales_typical=(n.goods == "typical") & ~n.sales.isin(["none", "only its result"]), cost_of_sales_cut_at_sales=flag("goods_cut"),
         costs_only_from_income_statement=n.running_from == "income statement", receivables_typical=(n.collect == "typical") & (n.sales != "none"), receivables_cut_at_365=flag("collect_cut") & (n.sales != "none"), payables_typical=(n.pay == "typical") & (n.goods_year > 0), payables_cut_at_365=flag("pay_cut") & (n.goods_year > 0),
         stock_cut_at_365=flag("stock_cut"), interest_paid=n.interest == "paid", interest_charged=n.interest == "charged", interest_typical=n.interest == "typical", tax_cut_at_legal_rate=flag("tax_cut"), dividends_cut=flag("dividends_cut"),
         drawn_line=n.drawn > 0, debt_due=n.due_year > 0, no_costs_at_all=n.no_costs)
R["fields"] = {k: {s: round(float(v[n.split == s].mean()), 4) for s in ("fit", "test")} for k, v in W.items()}
E = dict(cash_under_a_week=n.cash < n.yearly_costs * 7 / 365, cash_over_five_years=n.cash > 5 * n.yearly_costs, costs_over_ten_times_sales=(n.running > 10 * n.sales_year) & (n.sales != "none"), sales_over_ten_times_assets=n.sales_year > 10 * d.TA, debt_due_over_a_year_of_costs=n.due_year > n.yearly_costs)
R["extreme"] = {k: {s: round(float(v[n.split == s].mean()), 4) for s in ("fit", "test")} for k, v in E.items()}
R["count"] = {k: int(v.sum()) for k, v in {**W, **E}.items()}

# 2. 300 random companies of the fit years in the engine: do its books say what the accounts say?
f = n[n.split == "fit"]; pick = f.sample(300, random_state=SEED).index
want = set(pick); rows = [json.loads(l) for l in open(a.out + "/companies_fit.ndjson", encoding="utf8") if json.loads(l[:l.index(",")] + "}")["id"] in want]
tmp = a.out + "/sample300.json"; json.dump(rows, open(tmp, "w"))
g = pd.DataFrame(json.loads(subprocess.run(["node", os.path.join(here, "average.ts"), tmp], capture_output=True, text=True, check=True).stdout)).set_index("id")
s = n.loc[g.index]; ac = d.loc[g.index]; big = s.yearly_costs + s.sales_year
rel = lambda x: dict(median=float(x.abs().median()), p99=float(x.abs().quantile(.99)), max=float(x.abs().max()))
sale = s.sales.isna()                                       # sales read as they are in the report
R["sample"] = dict(n=len(g), errors=0, change_without_reaction_against_hand=rel((g.unmoved - s.change) / big), sales_against_report=rel(((g.sales - ac.rev) / ac.rev)[sale]),
                   owed_by_customers_against_report=rel(((g.owed_to - ac.ar) / ac.rev)[sale & ac.ar.notna() & ~flag("collect_cut").loc[g.index]]), filled_by_core=sorted({x for l in g.filled for x in l}), blows=pd.Series([b for l in g.blows for b in l]).value_counts().to_dict(),
                   react=float(g.reacted.notna().mean()), run_out=float(g.broke.notna().mean()))
R["sample"]["largest_difference_with_a_drawn_line"] = float(((g.unmoved - s.change) / big)[s.drawn > 0].abs().max() if (s.drawn > 0).any() else 0); R["sample"]["largest_difference_without"] = float(((g.unmoved - s.change) / big)[s.drawn == 0].abs().max())

# 3. The average year against the following real year of the same company (snapshots 2017 and 2018, whose next report is in the table of accounts)
u = pd.read_parquet(a.first_test + "/datos/clean/universo.parquet", columns=["cik", "Y", "C0", "ocf", "capex", "TA"]); u["Y"] -= 1
w = n[n.snapshot.isin([2017, 2018])].reset_index().merge(u, left_on=["cik", "snapshot"], right_on=["cik", "Y"]).merge(d[["TA", "C0", "ocf"]].rename(columns=lambda c: c + "_now"), left_on="adsh", right_index=True)
ids = set(w.adsh); tmp = a.out + "/next_year.ndjson"
with open(tmp, "w", encoding="utf8") as o: o.writelines(l for l in open(a.out + "/companies_fit.ndjson", encoding="utf8") if json.loads(l[:l.index(",")] + "}")["id"] in ids)
g = pd.DataFrame(json.loads(subprocess.run(["node", os.path.join(here, "average.ts"), tmp], capture_output=True, text=True, check=True).stdout)).set_index("id"); w = w.join(g[["change", "unmoved"]], on="adsh", rsuffix="_engine"); w.to_parquet(a.out + "/next_year.parquet")
real, free = (w.C0 - w.C0_now) / w.TA_now, (w.ocf - w.capex.fillna(0)) / w.TA_now
paid = lambda c: (c + w.due_year + w.dividends_year) / w.TA_now          # before paying back debt and dividends, to compare with operating cash less equipment
rho = lambda x, y: round(float(x.corr(y, method="spearman")), 3)
R["next_year"] = dict(n=len(w), of=int(n.snapshot.isin([2017, 2018]).sum()), change_of_cash=dict(rho=rho(w.unmoved / w.TA_now, real), rho_last_year_repeated=rho(w.ocf_now / w.TA_now, real), median_engine=float((w.unmoved / w.TA_now).median()), median_real=float(real.median())),
                      operating_cash_less_equipment=dict(rho=rho(paid(w.unmoved), free), median_engine=float(paid(w.unmoved).median()), median_real=float(free.median()), rho_burning=rho(paid(w.unmoved)[w.unmoved < 0], free[w.unmoved < 0])))
q = pd.qcut(paid(w.unmoved), 10, labels=False); R["next_year"]["tenths"] = [dict(engine=round(float(paid(w.unmoved)[q == i].median()), 3), real=round(float(free[q == i].median()), 3), change_of_cash=round(float(real[q == i].median()), 3)) for i in range(10)]
sec = w.groupby("sector").apply(lambda x: pd.Series(dict(n=len(x), rho=rho(paid(w.unmoved)[x.index], free[x.index]), off=float((paid(w.unmoved)[x.index] - free[x.index]).median()))), include_groups=False); R["next_year"]["by_sector"] = {k: dict(n=int(v.n), rho=v.rho, median_difference=round(v.off, 3)) for k, v in sec.iterrows()}
json.dump(R, open(a.out + "/checks.json", "w"), indent=1); print(json.dumps(R, indent=1))
