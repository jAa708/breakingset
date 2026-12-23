# Joins the outcome and measures. Written before any outcome was joined to any score of this program; REGISTRO.md says what is primary and how it is read.
#   05_measure.py --rehearsal ...   uses invented outcomes (drawn at random) and reads no real one: it only tests that this file works, with the scores of the fit years in the place of those of the test years
import argparse, json, os, sys
import numpy as np, pandas as pd
from scipy.stats import rankdata
p = argparse.ArgumentParser(); p.add_argument("--first-test", required=True); p.add_argument("--out", required=True); p.add_argument("--rehearsal", action="store_true"); a = p.parse_args()
SEED, DRAWS = 20261223, 2000; done = a.out + "/measured.json"
if not a.rehearsal and os.path.exists(done): sys.exit("The outcome has already been joined once.")
# Filings of a subsidiary only, read in the text of the filings before the join (the auditor counted five; One World Products is the sixth)
SUBSIDIARY = ["0001477932-23-002106", "0001628280-23-010152", "0001193125-23-087988", "0001558370-23-004211", "0001864448-23-000068", "0001493152-23-017550"]
RIVALS = dict(months_of_cash="Months of cash at current burn", altman="Altman Z''", regression="Logistic regression on ratios, fitted on past bankruptcies", first="First simulation (the simpler monthly program)", first_average="First program, one average future")
OURS = dict(b="Share of random years that run out of cash", a="Average year: day on which cash runs out", c="Number of blows needed", d="Share of random years; equal shares ordered by the average year")


def load(group):
    t = pd.read_parquet(a.first_test + "/tabla_limpia.parquet", columns=["split", "snapshot", "cik", "report_id", "revenue", "fiscal_year_end", "months_of_cash_at_burn", "altman_z2", "logistic_prob", "sim_share_12m"] + ([] if a.rehearsal else ["failed_12m", "failed_18m"]))
    if a.rehearsal: t = t[t.split == "fit"]; t = t[t.snapshot > 2017].assign(snapshot=lambda x: x.snapshot.map({2018: 2022, 2019: 2023, 2021: 2024})) if group == "test" else t[t.snapshot < 2021]
    t = t[t.split == (a.rehearsal and "fit" or group)].merge(pd.read_json(f"{a.out}/scores_{'fit' if a.rehearsal else group}.ndjson", lines=True, dtype={"id": str}), left_on="report_id", right_on="id", validate="1:1")
    if a.rehearsal:
        r = np.random.default_rng(1); t["failed_12m"] = (r.random(len(t)) < .02 * (1 + 2 * (1 - t.through_share))).astype(int); t["failed_18m"] = np.maximum(t.failed_12m, (r.random(len(t)) < .008).astype(int))
    if "error" in t: assert t.error.isna().all()
    t["b"] = 1 - t.through_share; t["blows"] = t.blows_needed.astype(int); t["c"] = -t.blows
    order = np.lexsort((t.smallest_room / t.costs, t.average_runs_out_day.fillna(365))); key = np.empty(len(t)); key[order] = np.arange(len(t), 0, -1)
    same = pd.Series(list(zip(t.average_runs_out_day.fillna(365), t.smallest_room / t.costs))); t["a"] = pd.Series(key).groupby(same).transform("mean").to_numpy()      # equal companies, equal place
    t["d"] = t.b.rank(method="min") + t.a.rank() / (len(t) + 1)
    t["months_of_cash"] = -t.months_of_cash_at_burn.clip(upper=1e6); t["altman"] = -t.altman_z2; t["regression"] = t.logistic_prob; t["first"] = t.sim_share_12m
    if a.rehearsal: t["first_average"] = np.random.default_rng(2).random(len(t))
    elif group == "test":
        q = pd.read_parquet(a.first_test + "/datos/clean/prueba_puntajes.parquet", columns=["adsh", "r_avg"]); t = t.merge(q, left_on="report_id", right_on="adsh", validate="1:1").rename(columns=dict(r_avg="first_average"))
    return t


def auc(y, s):
    r = rankdata(s); n1 = y.sum(); n0 = len(y) - n1
    return (r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0) if n1 and n0 else np.nan


def top(y, s, q=.10):                                        # share of the bankruptcies in the riskiest tenth; ties split evenly
    k = q * len(y); c = np.sort(s)[::-1][int(np.ceil(k)) - 1]; above, tie = s > c, s == c
    return (y[above].sum() + y[tie].sum() * (k - above.sum()) / tie.sum()) / y.sum()


def wilson(k, n, z=1.959964):
    if n == 0: return [None, None]
    f, d = k / n, 1 + z * z / n; m = f + z * z / 2 / n; h = z * np.sqrt(f * (1 - f) / n + z * z / 4 / n / n); return [round((m - h) / d, 5), round((m + h) / d, 5)]


pct = lambda v: [round(float(x), 4) for x in np.nanpercentile(v, [2.5, 97.5])]
def word(lo, hi): return "higher" if lo > 0 else "lower" if hi < 0 else "no difference could be shown"


def block(t, y, name, draws=DRAWS, ours=("b", "a", "c", "d")):
    rules = {**{k: OURS[k] for k in ours}, **{k: v for k, v in RIVALS.items() if k in t and t[k].notna().all()}}; Y = t[y].to_numpy(); S = {k: t[k].to_numpy(float) for k in rules}
    rng = np.random.default_rng(SEED); by = list(t.groupby("cik").indices.values()); B = {k: np.empty(draws) for k in rules}; C = {k: np.empty(draws) for k in rules}
    for d in range(draws):
        i = np.concatenate([by[j] for j in rng.integers(0, len(by), len(by))])
        for k in rules: B[k][d] = auc(Y[i], S[k][i]); C[k][d] = top(Y[i], S[k][i])
    out = dict(sample=name, rows=len(t), companies=int(t.cik.nunique()), bankruptcies=int(Y.sum()), rules={}, against={})
    for k, v in rules.items(): out["rules"][k] = dict(name=v, auc=round(float(auc(Y, S[k])), 4), interval=pct(B[k]), in_riskiest_tenth=round(float(top(Y, S[k])), 4), in_riskiest_tenth_interval=pct(C[k]))
    for k in ours: out["against"][k] = {r: dict(difference=round(float(auc(Y, S[k]) - auc(Y, S[r])), 4), interval=pct(B[k] - B[r]), read=word(*pct(B[k] - B[r]))) for r in rules if r != k}
    return out


def groups(t, y, col="blows", draws=DRAWS):
    """Bankruptcies by blows needed: 0, 1, 2, more than two, and the last two joined; and the steps between neighbours, with intervals by companies."""
    Y = t[y].to_numpy(); g = t[col].to_numpy(); sets = {"0": g == 0, "1": g == 1, "2": g == 2, "more than 2": g == 3, "2 or more": g >= 2}
    table = {k: dict(bankruptcies=int(Y[m].sum()), of=int(m.sum()), share=round(float(Y[m].mean()), 5) if m.any() else None, interval=wilson(int(Y[m].sum()), int(m.sum()))) for k, m in sets.items()}
    rng = np.random.default_rng(SEED); by = list(t.groupby("cik").indices.values()); steps = {("0", "1"): [], ("1", "2 or more"): [], ("1", "2"): [], ("2", "more than 2"): []}
    for _ in range(draws):
        i = np.concatenate([by[j] for j in rng.integers(0, len(by), len(by))]); m = {k: Y[i][v[i]].mean() if v[i].any() else np.nan for k, v in sets.items()}
        for (u, v), w in steps.items(): w.append(m[u] - m[v])
    return dict(table=table, steps={f"{u} against {v}": dict(difference=round(float((table[u]["share"] or 0) - (table[v]["share"] or 0)), 5), interval=[round(float(x), 5) for x in np.nanpercentile(w, [2.5, 97.5])], claimed=bool(np.nanpercentile(w, 2.5) > 0)) for (u, v), w in steps.items()})


def same_sizes(t, y, by):
    """Four groups of the same sizes made with another rule alone, so that the bars have something beside them."""
    n = t.blows.value_counts().reindex([0, 1, 2, 3], fill_value=0); place = (-t[by]).rank(method="first"); edge = np.cumsum([0, *n]); x = t.assign(k=np.searchsorted(edge, place, side="left") - 1); return groups(x, y, "k", 200)["table"]


T, F = load("test"), load("fit"); months = T.fiscal_year_end // 100 % 100
R = dict(rehearsal=a.rehearsal, code=json.load(open(a.out + "/run_test.json"))["code"] if os.path.exists(a.out + "/run_test.json") else None,
         primary=block(T, "failed_12m", "2022 to 2024, 12 months (PRIMARY: b)"),
         secondary=[block(T, "failed_18m", "2022 to 2024, 18 months"), block(T[T.revenue >= 1e6].reset_index(drop=True), "failed_12m", "sales of one million or more, 12 months"), block(T[~(T.revenue >= 1e6)].reset_index(drop=True), "failed_12m", "sales under one million, 12 months"),
                    *[block(T[T.snapshot == s].reset_index(drop=True), "failed_12m", f"reports of {s}, 12 months", 1000) for s in (2022, 2023, 2024)],
                    block(T[~T.report_id.isin(SUBSIDIARY)].reset_index(drop=True), "failed_12m", "without the six filings of a subsidiary only", 1000), block(T[months != 10].reset_index(drop=True), "failed_12m", "without the years that close in October", 1000),
                    block(T[T.blows > 0].reset_index(drop=True), "failed_12m", "only companies that get through the average year", 1000)],
         blows=dict(test_12=groups(T, "failed_12m"), test_18=groups(T, "failed_18m"), test_12_sales_of_a_million_or_more=groups(T[T.revenue >= 1e6].reset_index(drop=True), "failed_12m"), fit_12=groups(F, "failed_12m")), same_sizes=dict(months_of_cash=same_sizes(T, "failed_12m", "months_of_cash"), altman=same_sizes(T, "failed_12m", "altman"), first_simulation=same_sizes(T, "failed_12m", "first"), regression=same_sizes(T, "failed_12m", "regression")),
         fit_years=block(F, "failed_12m", "2017 to 2021, 12 months (seen before by the first test)", 1000))
T["tenth"] = pd.qcut(T.b.rank(method="first"), 10, labels=False) + 1
R["tenths"] = [dict(tenth=int(i), n=len(g), years_that_run_out=round(float(g.b.mean()), 4), went_bankrupt=round(float(g.failed_12m.mean()), 4), bankruptcies=int(g.failed_12m.sum())) for i, g in T.groupby("tenth")]
R["ties"] = dict(no_year_runs_out=round(float((T.b == 0).mean()), 4), every_year_runs_out=round(float((T.b == 1).mean()), 4)); R["agreement_with_first_simulation"] = round(float(T.b.corr(T["first"], method="spearman")), 3)
# The rivals must give the figures already published, to the fourth decimal: if not, the join is wrong
R["published_figures_found_again"] = None if a.rehearsal else {k: [R["primary"]["rules"][k]["auc"], v, abs(R["primary"]["rules"][k]["auc"] - v) < 6e-5] for k, v in dict(months_of_cash=.7102, altman=.7151, regression=.8159, first=.7789).items()} | dict(rows=[len(T), 5567, len(T) == 5567], bankruptcies=[int(T.failed_12m.sum()), 107, int(T.failed_12m.sum()) == 107])
if not a.rehearsal: T.to_parquet(a.out + "/joined_test.parquet")
json.dump(R, open(a.out + "/rehearsal.json" if a.rehearsal else done, "w"), indent=1)
print(R["published_figures_found_again"]); x = R["primary"]; print(x["sample"], x["rows"], x["bankruptcies"]); print(pd.DataFrame(x["rules"]).T.to_string()); print(pd.DataFrame(x["against"]["b"]).T.to_string()); print(json.dumps(R["blows"]["test_12"], indent=1))
