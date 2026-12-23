# All the runs of the same test, in order: same companies, same outcomes, same draws. Nothing is run again. (07_compare.py did it for the first two.)
#   08_compare_runs.py --first-test <folder> --runs <workshop 1> <workshop 2> <workshop 3> ... [--rehearsal]     writes runs.json in the last one
import argparse, itertools, json, os, subprocess
import numpy as np, pandas as pd
from scipy.stats import rankdata
SEED, DRAWS = 20261223, 2000; NAMES = dict(b="Share of random years that run out of cash", a="Average year: day on which cash runs out", c="Number of blows needed", d="Share of random years; equal shares ordered by the average year")
here = os.path.dirname(os.path.abspath(__file__)); pct = lambda v: [round(float(x), 4) for x in np.nanpercentile(v, [2.5, 97.5])]
def word(v): lo, hi = np.nanpercentile(v, [2.5, 97.5]); return "higher" if lo > 0 else "lower" if hi < 0 else "no difference could be shown"
def auc(y, s): r = rankdata(s); n1 = y.sum(); n0 = len(y) - n1; return (r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0) if n1 and n0 else np.nan


def scores(workshop, group):
    """The four scores, as in 05_measure.py: from risky to safe."""
    t = pd.read_json(f"{workshop}/scores_{group}.ndjson", lines=True, dtype={"id": str}).set_index("id"); assert "error" not in t or t.error.isna().all()
    day, room = t.average_runs_out_day.fillna(365), t.smallest_room / t.costs; key = pd.Series(0.0, index=t.index); key.iloc[np.lexsort((room, day))] = np.arange(len(t), 0, -1)
    o = pd.DataFrame(dict(b=1 - t.through_share, blows=t.blows_needed.astype(int), day=t.average_runs_out_day)); o["a"] = key.groupby([day, room]).transform("mean"); o["c"] = -o.blows; o["d"] = o.b.rank(method="min") + o.a.rank() / (len(o) + 1); return o


def together(runs, group, first_test, rehearsal):
    t = pd.read_parquet(first_test + "/tabla_limpia.parquet", columns=["report_id", "split", "snapshot", "cik", "revenue"] + ([] if rehearsal else ["failed_12m"])).set_index("report_id"); t = t[t.split == group]
    for n, w in enumerate(runs, 1): x = scores(w, group); assert set(x.index) == set(t.index); t = t.join(x.add_suffix(str(n)))
    if rehearsal: t["failed_12m"] = (np.random.default_rng(1).random(len(t)) < .02 * (1 + 2 * t.b1)).astype(int)
    return t


def differences(t, pairs, draws):
    Y = t.failed_12m.to_numpy(); keys = [k + str(n) for k in NAMES for n in sorted({n for p in pairs for n in p})]; S = {k: t[k].to_numpy(float) for k in keys}; rng = np.random.default_rng(SEED); by = list(t.reset_index().groupby("cik").indices.values()); B = {k: np.empty(draws) for k in keys}
    for d in range(draws):
        i = np.concatenate([by[j] for j in rng.integers(0, len(by), len(by))])
        for k in keys: B[k][d] = auc(Y[i], S[k][i])
    A = {k: float(auc(Y, S[k])) for k in keys}
    return dict(rows=len(t), bankruptcies=int(Y.sum()), areas={k: dict(name=n, **{str(r): round(A[k + str(r)], 4) for r in sorted({n for p in pairs for n in p})}) for k, n in NAMES.items()},
                against={f"{v} minus {u}": {k: dict(difference=round(A[k + str(v)] - A[k + str(u)], 4), interval=pct(B[k + str(v)] - B[k + str(u)]), read=word(B[k + str(v)] - B[k + str(u)])) for k in NAMES} for u, v in pairs})


def moves(t, u, v, group, runs):
    G = ["0", "1", "2", "more than 2"]; x, y = t[f"blows{u}"], t[f"blows{v}"]; m = pd.crosstab(x, y).reindex(index=range(4), columns=range(4), fill_value=0); ch = t[x != y]; j = x.clip(upper=2) != y.clip(upper=2); last = runs[-1]; ids, out = f"{last}/changed_{u}{v}_{group}.json", f"{last}/why_{u}{v}_{group}.json"
    json.dump(list(ch.index), open(ids, "w")); subprocess.run(["node", here + "/why_sets.ts", f"{last}/companies_{group}.ndjson", ids, out, f"{runs[u - 1]}/frozen_{group}", f"{runs[v - 1]}/frozen_{group}"], check=True, stdout=subprocess.DEVNULL); w = json.load(open(out))
    assert all(w[i]["before"] == x[i] and w[i]["after"] == y[i] for i in ch.index); assert not any(w[i]["cause"] == "SEARCH LOST IT" for i in ch.index), "the later search misses a set that the earlier one found"
    why = pd.Series({i: {"search": "sets on dates that had not been tried", "rule": "a rule of the year, or the size of a blow"}[w[i]["cause"]] for i in ch.index}, dtype=object); gap = (t[f"b{v}"] - t[f"b{u}"]).round(6); same = (t[f"day{u}"] == t[f"day{v}"]) | (t[f"day{u}"].isna() & t[f"day{v}"].isna())
    return dict(companies=len(t), changed=len(ch), changed_joining_two_or_more=int(j.sum()), fewer_blows=int((y < x).sum()), more_blows=int((y > x).sum()), table={G[a]: {G[b]: int(m.loc[a, b]) for b in range(4)} for a in range(4)}, why=why.value_counts().to_dict(), why_joining=why[j[ch.index]].value_counts().to_dict() if len(ch) else {}, bankruptcies_among_changed=int(ch.failed_12m.sum()),
                average_year_other_day=int((~same).sum()), share_of_years=dict(other_value=int((gap != 0).sum()), over_1_point=int((gap.abs() > .01).sum()), over_10_points=int((gap.abs() > .10).sum()), more_run_out=int((gap > 0).sum()), fewer_run_out=int((gap < 0).sum()), mean_change=round(float(gap.mean()), 5), rank_correlation=round(float(t[f"b{u}"].corr(t[f"b{v}"], method="spearman")), 4)))


def said(m):
    """What the rule of REGISTRO.md lets us say of a run."""
    B = m["primary"]["against"]["b"]; w = dict(higher="better", lower="worse"); s = {f"{n}: {t}": ("holds" if v["claimed"] else "cannot be claimed") for t, g in (("test years", "test_12"), ("early years", "fit_12")) for n, v in ((f"blows, {a}", b) for a, b in m["blows"][g]["steps"].items())}
    return {**{f"engine against {n}": w.get(B[k]["read"], B[k]["read"]) for k, n in (("months_of_cash", "months of cash"), ("altman", "Altman"), ("regression", "the trained formula"), ("first", "the first, simpler program"))}, "random years against one average year": w.get(B["a"]["read"], B["a"]["read"]), **s}


if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("--first-test", required=True); p.add_argument("--runs", nargs="+", required=True); p.add_argument("--rehearsal", action="store_true"); a = p.parse_args(); n = len(a.runs); T, F = (together(a.runs, g, a.first_test, a.rehearsal) for g in (("fit" if a.rehearsal else "test"), "fit"))
    pairs = sorted({(n - 1, n), (1, n)}); R = dict(rehearsal=a.rehearsal, runs=n, test=differences(T, pairs, DRAWS), sales_of_a_million_or_more=differences(T[T.revenue >= 1e6], pairs, 1000), early=differences(F, pairs, 1000), moves=dict(test=moves(T, n - 1, n, "fit" if a.rehearsal else "test", a.runs), early=moves(F, n - 1, n, "fit", a.runs)))
    if not a.rehearsal:
        M = [json.load(open(w + "/measured.json")) for w in a.runs]
        for i, m in enumerate(M, 1):
            for k in NAMES:
                if str(i) in R["test"]["areas"][k]: assert m["primary"]["rules"][k]["auc"] == R["test"]["areas"][k][str(i)] and m["fit_years"]["rules"][k]["auc"] == R["early"]["areas"][k][str(i)], (i, k)
        R["claims"] = {k: [said(m)[k] for m in M] for k in said(M[0])}
    json.dump(R, open(a.runs[-1] + ("/runs_rehearsal.json" if a.rehearsal else "/runs.json"), "w"), indent=1); print(json.dumps(R, indent=1))
