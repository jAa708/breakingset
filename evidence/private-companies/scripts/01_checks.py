# Can the companies be rebuilt? Everything here is done without the outcome.     01_checks.py <folder with the five files> <workshop>
import json, os, subprocess, sys
import numpy as np, pandas as pd
from link import link
from rebuild import RATE, SPLITS, accounts, company, ratios
SRC, W = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); R = {}; SEED = 20261223
D = {k: ratios(f"{SRC}/{k}year.arff") for k in range(1, 6)}; A = {k: accounts(d) for k, d in D.items()}; q = lambda x, ps=(.5, .9, .95): [round(float(v), 5) for v in x.dropna().quantile(list(ps))]
# 1. Two roads to the same amount: difference over total assets, median, 90 % and 95 %. The first road is the one used
d, a = D[5], A[5]; T = a.TA; gap = lambda x, y: dict(rows=int(((x - y) / T).notna().sum()), median_p90_p95=q(((x - y) / T).abs()))
R["identities_file_5"] = {
    "total assets: working capital, and the logarithm": gap(T, 10 ** d.X29), "sales: over short-term liabilities (X63), and over fixed assets (X64)": gap(d.X63 * a.STL, d.X64 * (T - a.CA)), "sales: X63, and total sales over assets (X36)": gap(d.X63 * a.STL, d.X36 * T),
    "current assets: X4, and over total liabilities (X50)": gap(a.CA, d.X50 * a.TL), "inventory: days (X20), and what is missing in X46": gap(a.INV, a.CA - d.X46 * a.STL), "receivables: days (X44), and what is missing in X40": gap(a.REC, a.CA - a.INV - a.LIQUID),
    "depreciation: X26, X13 and X48": [gap(a.DEP, d.X13 * a.S - a.GP), gap(a.DEP, a.OP - d.X48 * T)], "result before tax: X18, and X19": gap(a.GP, d.X19 * a.S), "operating result: X22, and X42": gap(a.OP, d.X42 * a.S), "costs: X52, and X56": gap(a.TOTAL_COSTS, (1 - d.X56) * a.S)}
# 2. Cash. It comes from X30 alone; X5 is not used to rebuild anything and holds cash plus receivables over the costs of a day
costs = d.X33 * a.STL - a.DEP; other = d.X5 / 365 * costs + a.STL - a.REC; day = a.S / 365
R["cash"] = dict(between_zero_and_liquid_assets=round(float(((a.CASH > -2e-3 * T) & (a.CASH < a.LIQUID + 2e-3 * T)).mean()), 4), against_X5_over_assets=gap(a.CASH, other), against_X5_in_days_of_sales=q(((a.CASH - other) / day).abs()), rank_correlation_with_X5=round(float(a.CASH.corr(other, method="spearman")), 4),
                 cash_over_assets=q(a.CASH / T, (.05, .25, .5, .75, .95)), cash_in_days_of_sales=q(a.CASH / day, (.05, .25, .5, .75, .95)), liquid_less_cash_over_assets=q((a.LIQUID - a.CASH) / T, (.05, .5, .95)), cash_as_part_of_liquid_assets=q((a.CASH / a.LIQUID).clip(0, 1), (.05, .25, .5, .75, .95)))
# ratios that are written in two different ways in the set: not used by anybody here
z = (d.X11 - d.X18).abs() < 1e-5; R["ratios_not_used"] = dict(X9_is_not_sales_over_assets=round(float(((d.X9 * T / a.S - 1).abs() > .01).mean()), 3), X34_is_not_costs_over_liabilities=round(float(((d.X34 * a.TL / (d.X33 * a.STL) - 1).abs() > .01).mean()), 3), X11_without_financial_costs=round(float(z.mean()), 3), X6_zero=round(float((d.X6 == 0).mean()), 3))
# 3. Population, by file: what can be rebuilt, and the size in money
eur = 1e3 / np.mean(RATE); R["population"] = {}; made = {}
for k in range(1, 6):
    dup = D[k].duplicated(); rows = [company(r, name=f"{k}-{i:05d}") for i, r in zip(A[k].index, A[k].to_dict("records"))]; why = pd.Series([n["out"] for _, _, n in rows]); keep = (why == "") & ~dup.to_numpy(); n = pd.DataFrame([n for _, _, n in rows]); made[k] = [(rows[i][0], rows[i][1], rows[i][2]) for i in np.flatnonzero(keep)]
    b, s = A[k].TA[keep.to_numpy()] * eur / 1e6, A[k].S[keep.to_numpy()] * eur / 1e6; micro = (s <= 2) | (b <= 2); small = ((s <= 10) | (b <= 10)) & ~micro; medium = ((s <= 50) | (b <= 43)) & ~micro & ~small; g = n[keep.to_numpy()]
    R["population"][k] = dict(rows=len(rows), repeated=int(dup.sum()), left_out={w: int(c) for w, c in why[~dup.to_numpy()].value_counts().items() if w}, used=int(keep.sum()), size=dict(micro=round(float(micro.mean()), 3), small=round(float(small.mean()), 3), medium=round(float(medium.mean()), 3), large=round(float((~micro & ~small & ~medium).mean()), 3)),
                              million_euros_of_sales=q(s, (.05, .25, .5, .75, .95)), million_euros_of_assets=q(b, (.05, .25, .5, .75, .95)), people_estimated=q(g.people, (.05, .25, .5, .75, .95)), cuts={c: round(float(g[c].astype(bool).mean()), 4) for c in ("goods_cut", "collect_cut", "pay_cut", "stock_cut", "no_costs")},
                              days=dict(collect=q(g.collect, (.25, .5, .75)), pay=q(g.pay, (.25, .5, .75)), stock=q(g.stock, (.25, .5, .75))), growth_missing=round(float(D[k].X21.isna().mean()), 3))
    with open(f"{W}/companies_{k}.ndjson", "w", newline="\n") as f: f.writelines(json.dumps(dict(id=c["name"], company=c, context=x, costs=m["costs"]), allow_nan=False) + "\n" for c, x, m in made[k])
    g.assign(id=[c["name"] for c, _, _ in made[k]]).to_parquet(f"{W}/notes_{k}.parquet", index=False)
def engine(path): return pd.DataFrame(json.loads(subprocess.run(["node", here + "/average.ts", path], capture_output=True, text=True, check=True).stdout)).set_index("id")
# 4. 300 companies of file 3 in the engine: its books against the amounts of the set
r = np.random.default_rng(SEED); pick = [made[3][i] for i in sorted(r.choice(len(made[3]), 300, replace=False))]; json.dump([dict(id=c["name"], company=c, context=x) for c, x, _ in pick], open(W + "/sample.json", "w")); g = engine(W + "/sample.json"); m = pd.DataFrame([n for _, _, n in pick], index=g.index); aa = A[3].loc[[int(i[2:]) for i in g.index]]; aa.index = g.index; big = m.sales + m.costs; ok = ~m.collect.eq(365)
R["engine_300"] = dict(change_against_hand=q(((g.unmoved - m.change) / big).abs(), (.5, 1)), sales=q((g.sales / m.sales - 1).abs(), (.5, 1)), receivables_over_sales=q(((g.owed_to - aa.REC * 1000) / m.sales)[ok].abs(), (.5, 1)), payables_over_sales=q(((g.owed_by - aa.STL * 1000 * SPLITS["poland"]["goods"] / (1 - SPLITS["poland"]["wages"])) / m.sales)[~m.pay_cut.astype(bool) & ~m.goods_cut.astype(bool)].abs(), (.5, 1)), filled=sorted({x for l in g.filled for x in l}), blows=pd.Series([b for l in g.blows for b in l]).value_counts().to_dict(), run_out=round(float(g.broke.notna().mean()), 3))
# 5. The same company one year later: file 3 against file 4
L = {(hi, lo): link(A[hi], A[lo]) for hi, lo in ((5, 4), (4, 3), (3, 2), (2, 1))}; R["links"] = {}
for (hi, lo), l in L.items():
    x = {"rows": len(A[hi]), "linked": len(l)}
    if (lo, lo - 1) in L:          # check with a ratio that the link does not use: X24 holds the results of three years together
        l2 = L[(lo, lo - 1)]; t = [(D[hi].X24[r] * A[hi].TA[r], A[hi].GP[r] + A[lo].GP[p] + A[lo - 1].GP[l2[p]], A[hi].TA[r]) for r, p in l.items() if p in l2]; e = pd.Series([abs(u - v) / w for u, v, w in t]).dropna(); x["three_years_add_up_to_X24"] = round(float((e < 1e-3).mean()), 4); x["checked"] = len(e)
    R["links"][f"{hi} to {lo}"] = x
json.dump({f"{h}{l}": {str(k): v for k, v in x.items()} for (h, l), x in L.items()}, open(W + "/links.json", "w"))
g = engine(W + "/companies_3.ndjson"); m = pd.DataFrame([n for _, _, n in made[3]], index=[c["name"] for c, _, _ in made[3]]); rows = [(f"3-{p:05d}", p, r) for r, p in L[(4, 3)].items() if f"3-{p:05d}" in g.index]; i, now, nxt = (list(x) for x in zip(*rows)); T3 = A[3].TA.loc[now].to_numpy(); cash = lambda k, ix: A[k].CASH.loc[ix].to_numpy()
own = pd.Series((g.unmoved.loc[i].to_numpy() / 1000) / T3); real_result = pd.Series((A[4].OP - (A[4].OP - A[4].GP).clip(lower=0) - (A[4].GP - A[4].NP).clip(lower=0)).loc[nxt].to_numpy() / T3); real_cash = pd.Series((cash(4, nxt) - cash(3, now)) / T3); sp = lambda x, y: round(float(x.corr(y, method="spearman")), 3); t = pd.qcut(own.rank(method="first"), 10, labels=False)
R["next_year"] = dict(companies=len(i), result=dict(rho=sp(own, real_result), median_engine=round(float(own.median()), 4), median_real=round(float(real_result.median()), 4), rho_among_losing=sp(own[own < 0], real_result[own < 0])), change_of_cash=dict(rho=sp(own, real_cash), median_real=round(float(real_cash.median()), 4), rho_among_losing=sp(own[own < 0], real_cash[own < 0])),
                      tenths=[dict(engine=round(float(own[t == j].median()), 3), real_result=round(float(real_result[t == j].median()), 3), real_change_of_cash=round(float(real_cash[t == j].median()), 3)) for j in range(10)])
json.dump(R, open(W + "/checks.json", "w"), indent=1); print(json.dumps(R, indent=1))
