# The first run against the second: same companies, same outcomes, same draws. Nothing is run again.
#   07_compare.py --first <workshop> --second <workshop> --first-test <folder> [--rehearsal]     (rehearsal: invented outcomes on the early years; no real one is read)
import argparse, json, os, subprocess
import numpy as np, pandas as pd
from scipy.stats import rankdata
p = argparse.ArgumentParser(); [p.add_argument("--" + k, required=True) for k in ("first", "second", "first-test")]; p.add_argument("--rehearsal", action="store_true"); a = p.parse_args(); here = os.path.dirname(os.path.abspath(__file__))
SEED, DRAWS = 20261223, 2000; NAMES = dict(b="Share of random years that run out of cash", a="Average year: day on which cash runs out", c="Number of blows needed", d="Share of random years; equal shares ordered by the average year")
SUBSIDIARY = ["0001477932-23-002106", "0001628280-23-010152", "0001193125-23-087988", "0001558370-23-004211", "0001864448-23-000068", "0001493152-23-017550"]
pct = lambda v: [round(float(x), 4) for x in np.nanpercentile(v, [2.5, 97.5])]
def word(lo, hi): return "higher" if lo > 0 else "lower" if hi < 0 else "no difference could be shown"
def auc(y, s):
    r = rankdata(s); n1 = y.sum(); n0 = len(y) - n1; return (r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0) if n1 and n0 else np.nan


def scores(workshop, group):
    """The four scores, as in 05_measure.py: from risky to safe."""
    t = pd.read_json(f"{workshop}/scores_{group}.ndjson", lines=True, dtype={"id": str}).set_index("id")
    if "error" in t: assert t.error.isna().all()
    day, room = t.average_runs_out_day.fillna(365), t.smallest_room / t.costs; key = pd.Series(0.0, index=t.index); key.iloc[np.lexsort((room, day))] = np.arange(len(t), 0, -1)
    o = pd.DataFrame(dict(b=1 - t.through_share, blows=t.blows_needed.astype(int), day=t.average_runs_out_day, room=room)); o["a"] = key.groupby([day, room]).transform("mean"); o["c"] = -o.blows; o["d"] = o.b.rank(method="min") + o.a.rank() / (len(o) + 1)
    return o


def both(group):
    x, y = scores(a.first, group), scores(a.second, group); assert set(x.index) == set(y.index)
    t = pd.read_parquet(a.first_test + "/tabla_limpia.parquet", columns=["report_id", "split", "snapshot", "cik", "revenue", "fiscal_year_end"] + ([] if a.rehearsal else ["failed_12m", "failed_18m"])).set_index("report_id")
    t = t[t.split == group].join(x.add_suffix("1")).join(y.add_suffix("2")); assert t.b1.notna().all() and t.b2.notna().all() and len(t) == len(x)
    if a.rehearsal: r = np.random.default_rng(1); t["failed_12m"] = (r.random(len(t)) < .02 * (1 + 2 * t.b1)).astype(int); t["failed_18m"] = np.maximum(t.failed_12m, (r.random(len(t)) < .008).astype(int))
    return t


def block(t, y, name, draws=DRAWS):
    Y = t[y].to_numpy(); S = {k + n: t[k + n].to_numpy(float) for k in NAMES for n in "12"}; rng = np.random.default_rng(SEED); by = list(t.reset_index().groupby("cik").indices.values()); D = {k: np.empty(draws) for k in NAMES}
    for d in range(draws):
        i = np.concatenate([by[j] for j in rng.integers(0, len(by), len(by))]); yy = Y[i]
        for k in NAMES: D[k][d] = auc(yy, S[k + "2"][i]) - auc(yy, S[k + "1"][i])
    out = dict(sample=name, rows=len(t), bankruptcies=int(Y.sum()), scores={})
    for k, n in NAMES.items():
        one, two = float(auc(Y, S[k + "1"])), float(auc(Y, S[k + "2"])); lo, hi = pct(D[k]); out["scores"][k] = dict(name=n, first=round(one, 4), second=round(two, 4), difference=round(two - one, 4), interval=[lo, hi], read=word(*np.nanpercentile(D[k], [2.5, 97.5])))
    return out


def moves(t, group):
    """Companies that change group of blows, why, and how much the other scores move."""
    G = ["0", "1", "2", "more than 2"]; m = pd.crosstab(t.blows1, t.blows2).reindex(index=range(4), columns=range(4), fill_value=0); ch = t[t.blows1 != t.blows2]; j1, j2 = t.blows1.clip(upper=2), t.blows2.clip(upper=2)
    ids, out = f"{a.second}/changed_{group}.json", f"{a.second}/why_{group}.json"; json.dump(list(ch.index), open(ids, "w"))
    subprocess.run(["node", here + "/why_groups.ts", f"{a.second}/companies_{group}.ndjson", ids, out], env=dict(os.environ, STRESS_ROOT=f"{a.second}/frozen_{group}"), check=True, stdout=subprocess.DEVNULL); w = json.load(open(out)); assert all(w[i]["more_dates"] == ch.blows2[i] for i in ch.index)
    def cause(i): return "more dates are tried" if w[i]["few_dates"] == ch.blows1[i] else "costs that were cut come back when the money does" if w[i]["costs_stay_cut"] == ch.blows1[i] else "another rule or limit"
    why = pd.Series([cause(i) for i in ch.index], index=ch.index, dtype=object); same = lambda x, y: (x == y) | (x.isna() & y.isna()); gap = (t.b2 - t.b1).abs()
    return dict(companies=len(t), changed=len(ch), changed_joining_two_or_more=int((j1 != j2).sum()), fewer_blows=int((ch.blows2 < ch.blows1).sum()), more_blows=int((ch.blows2 > ch.blows1).sum()),
                table={G[i]: {G[j]: int(m.loc[i, j]) for j in range(4)} for i in range(4)}, why=why.value_counts().to_dict(), why_joining={k: int(v) for k, v in why[(j1 != j2)[ch.index]].value_counts().items()}, bankruptcies_among_changed=int(ch.failed_12m.sum()),
                bankruptcies_by_move={f"{G[x]} to {G[y]}": f"{int(g.failed_12m.sum())} of {len(g)}" for (x, y), g in ch.groupby(["blows1", "blows2"])},
                average_year=dict(other_day=int((~same(t.day1, t.day2)).sum()), other_lowest_cash=int(((t.room1 - t.room2).abs() > 1e-9).sum())), share_of_years=dict(other_value=int((gap > 0).sum()), over_1_point=int((gap > .01).sum()), over_10_points=int((gap > .10).sum()), higher=int((t.b2 > t.b1).sum()), lower=int((t.b2 < t.b1).sum()), largest=round(float(gap.max()), 4), rank_correlation=round(float(t.b1.corr(t.b2, method="spearman")), 4)))


T, F = both("test" if not a.rehearsal else "fit"), both("fit"); R = dict(rehearsal=a.rehearsal, samples=[], moves={}); months = T.fiscal_year_end // 100 % 100
for t, y, n, d in ((T, "failed_12m", "2022 to 2024, 12 months (PRIMARY: b)", DRAWS), (T, "failed_18m", "2022 to 2024, 18 months", DRAWS), (T[T.revenue >= 1e6], "failed_12m", "sales of one million or more, 12 months", DRAWS), (T[~(T.revenue >= 1e6)], "failed_12m", "sales under one million, 12 months", DRAWS),
                   *[(T[T.snapshot == s], "failed_12m", f"reports of {s}, 12 months", 1000) for s in sorted(T.snapshot.unique())], (T[~T.index.isin(SUBSIDIARY)], "failed_12m", "without the six filings of a subsidiary only", 1000), (T[months != 10], "failed_12m", "without the years that close in October", 1000),
                   (T[(T.blows1 > 0) & (T.blows2 > 0)], "failed_12m", "only companies that get through the average year in both runs", 1000), (F, "failed_12m", "2017, 2018, 2019 and 2021, 12 months (seen before by the first test)", 1000)): R["samples"].append(block(t, y, n, d))
R["moves"] = dict(test=moves(T, "fit" if a.rehearsal else "test"), early=moves(F, "fit"))
if not a.rehearsal:
    # the areas have to be those of 05_measure.py in both runs, and what the rule of REGISTRO.md lets us say is read off again
    M = {n: json.load(open(w + "/measured.json")) for n, w in (("first", a.first), ("second", a.second))}; x = R["samples"]
    for n in M:
        for k in NAMES: assert abs(M[n]["primary"]["rules"][k]["auc"] - x[0]["scores"][k][n]) < 1e-9 and abs(M[n]["fit_years"]["rules"][k]["auc"] - x[-1]["scores"][k][n]) < 1e-9, (n, k)
    said = lambda m: {**{f"engine against {k}": m["primary"]["against"]["b"][k]["read"] for k in ("months_of_cash", "altman", "regression", "first", "a")}, **{f"blows, {k}: test years": "holds" if v["claimed"] else "cannot be claimed" for k, v in m["blows"]["test_12"]["steps"].items()}, **{f"blows, {k}: early years": "holds" if v["claimed"] else "cannot be claimed" for k, v in m["blows"]["fit_12"]["steps"].items()}}
    R["claims"] = {k: dict(first=v, second=said(M["second"])[k], changed=v != said(M["second"])[k]) for k, v in said(M["first"]).items()}
json.dump(R, open(a.second + ("/comparison_rehearsal.json" if a.rehearsal else "/comparison.json"), "w"), indent=1)
f = lambda x: f"{x:+.4f}"; print("| Sample | Score | First run | Second run | Difference | 95 % interval | Read as |\n|---|---|---|---|---|---|---|")
for b in R["samples"]:
    for k, v in b["scores"].items():
        if b is R["samples"][0] or k == "b": print(f"| {b['sample']} | {v['name']} | {v['first']:.3f} | {v['second']:.3f} | {f(v['difference'])} | {f(v['interval'][0])} to {f(v['interval'][1])} | {v['read']} |")
print(json.dumps(R["moves"], indent=1)); print(json.dumps(R.get("claims"), indent=1))
