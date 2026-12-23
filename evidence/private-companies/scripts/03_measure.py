# Joins the outcome, once, and measures. Written before any score was joined to it; PLAN.md says what is primary and how it is read.
#   03_measure.py <folder with the five files> <workshop> [--rehearsal]        rehearsal: invented outcomes; the real one is not read
import json, os, sys
import numpy as np, pandas as pd
from scipy.stats import rankdata
from rebuild import RATE, accounts, ratios
from rulers import regression, rulers
SRC, W = sys.argv[1:3]; TRY = "--rehearsal" in sys.argv; SEED, DRAWS = 20261223, 2000; DONE = W + "/measured.json"
if not TRY and os.path.exists(DONE): sys.exit("The outcome has already been joined once.")
OURS = dict(b="Share of random years that run out of cash", a="Average year: day on which cash runs out", c="Number of blows needed", d="Share of random years; equal shares ordered by the average year")
RIVALS = dict(months_burn="Months of cash at the pace at which it is lost", months_costs="Months of costs held in cash", altman="Altman Z''", regression="Regression trained on other companies of another year of the set", regression_no_size="The same, without the size")
pct = lambda v: [round(float(x), 4) for x in np.nanpercentile(v, [2.5, 97.5])]
def word(v): lo, hi = np.nanpercentile(v, [2.5, 97.5]); return "higher" if lo > 0 else "lower" if hi < 0 else "no difference could be shown"
def auc(y, s): r = rankdata(s); n1 = y.sum(); n0 = len(y) - n1; return (r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0) if n1 and n0 else np.nan
def top(y, s, q=.10): k = q * len(y); c = np.sort(s)[::-1][int(np.ceil(k)) - 1]; above, tie = s > c, s == c; return (y[above].sum() + y[tie].sum() * (k - above.sum()) / tie.sum()) / y.sum()
def wilson(k, n, z=1.959964): f, d = k / n, 1 + z * z / n; m = f + z * z / 2 / n; h = z * np.sqrt(f * (1 - f) / n + z * z / 4 / n / n); return [round((m - h) / d, 5), round((m + h) / d, 5)]


def outcome(k, n):
    """1 = went bankrupt. The only place where the last column is read."""
    if TRY: return np.random.default_rng(k).random(n) < .07
    v = [l.rsplit(",", 1)[1].strip() for l in open(f"{SRC}/{k}year.arff", encoding="ascii").read().split("@data")[1].strip().splitlines()]; assert set(v) == {"0", "1"} and len(v) == n; return np.array(v) == "1"


def scores(name):
    t = pd.read_json(f"{W}/scores_{name}.ndjson", lines=True, dtype={"id": str}); assert "error" not in t or t.error.isna().all(); t["row"] = t.id.str[2:].astype(int); t = t.set_index("row").sort_index()
    day, room = t.average_runs_out_day.fillna(365), t.smallest_room / t.costs; key = pd.Series(0.0, index=t.index); key.iloc[np.lexsort((room, day))] = np.arange(len(t), 0, -1)
    o = pd.DataFrame(dict(b=1 - t.through_share, blows=t.blows_needed.astype(int))); o["a"] = key.groupby([day, room]).transform("mean"); o["c"] = -o.blows; o["d"] = o.b.rank(method="min") + o.a.rank() / (len(o) + 1); return o


def block(t, name, rules, draws=DRAWS, main="b"):
    Y = t.y.to_numpy().astype(int); S = {k: t[k].to_numpy(float) for k in rules}; rng = np.random.default_rng(SEED); B = {k: np.empty(draws) for k in rules}
    for d in range(draws):
        i = rng.integers(0, len(Y), len(Y))
        for k in rules: B[k][d] = auc(Y[i], S[k][i])
    N = {**OURS, **RIVALS}
    return dict(sample=name, companies=len(t), bankrupt=int(Y.sum()), rules={k: dict(name=N.get(k, k), auc=round(float(auc(Y, S[k])), 4), interval=pct(B[k]), in_riskiest_tenth=round(float(top(Y, S[k])), 4)) for k in rules},
                against={u: {k: dict(difference=round(float(auc(Y, S[u]) - auc(Y, S[k])), 4), interval=pct(B[u] - B[k]), read=word(B[u] - B[k])) for k in rules if k != u} for u in rules if u in OURS} if main else {})


def groups(t, col="blows", draws=DRAWS):
    """Bankrupt companies by blows needed. The set was made with one bankrupt in fifteen: the shares are of the set, and `times_the_average` is what can be compared."""
    Y, g = t.y.to_numpy().astype(int), t[col].to_numpy(); sets = {"0": g == 0, "1": g == 1, "2": g == 2, "more than 2": g == 3, "2 or more": g >= 2}; rng = np.random.default_rng(SEED); steps = {("0", "1"): [], ("1", "2 or more"): [], ("1", "2"): [], ("2", "more than 2"): []}
    for _ in range(draws):
        i = rng.integers(0, len(Y), len(Y)); m = {k: Y[i][v[i]].mean() if v[i].any() else np.nan for k, v in sets.items()}
        for (u, v), w in steps.items(): w.append(m[u] - m[v])
    share = {k: float(Y[m].mean()) if m.any() else None for k, m in sets.items()}
    return dict(table={k: dict(bankrupt=int(Y[m].sum()), of=int(m.sum()), share=None if share[k] is None else round(share[k], 5), interval=wilson(int(Y[m].sum()), int(m.sum())) if m.any() else None, times_the_average=None if share[k] is None else round(share[k] / Y.mean(), 2)) for k, m in sets.items()},
                steps={f"{u} against {v}": dict(difference=round((share[u] or 0) - (share[v] or 0), 5), interval=[round(float(x), 5) for x in np.nanpercentile(w, [2.5, 97.5])], claimed=bool(np.nanpercentile(w, 2.5) > 0)) for (u, v), w in steps.items()})


def same_sizes(t, by): n = t.blows.value_counts().reindex([0, 1, 2, 3], fill_value=0); edge = np.cumsum([0, *n]); return groups(t.assign(k=np.searchsorted(edge, (-t[by]).rank(method="first"), side="left") - 1), "k", 200)["table"]


def table(k, name):
    d = ratios(f"{SRC}/{k}year.arff"); y = outcome(k, len(d)); a = accounts(d); o, f = rulers(a); t = scores(name).join(o); t["y"] = y[t.index]; t["euros"] = a.S.loc[t.index] / np.mean(RATE) / 1e3; t["assets"] = a.TA.loc[t.index] / np.mean(RATE) / 1e3
    same = d.assign(y=y).groupby(list(d.columns), dropna=False).y.transform("nunique").to_numpy(); two = [i for i in t.index if same[i] > 1]; return t.drop(index=two), f, len(two)


T, F5, both5 = table(5, "one_year"); Q, F4, both4 = table(4, "two_years"); link = {int(k): v for k, v in json.load(open(W + "/links.json"))["54"].items()}
# The regression: trained on file 4 (status two years later) without the companies it is then asked about. Five parts, by company
fold = pd.Series(np.random.default_rng(SEED).integers(0, 5, len(T)), index=T.index)
for nm, size in (("regression", True), ("regression_no_size", False)):
    T[nm] = 0.0
    for j in range(5):
        ask = fold.index[fold == j]; ours = {link[i] for i in ask if i in link}; learn = [i for i in Q.index if i not in ours]; T.loc[ask, nm] = regression(F4.loc[learn], Q.y.loc[learn].astype(int), F5.loc[ask], size)
ALL = [*OURS, *RIVALS]; sme = lambda t: ((t.euros <= 50) | (t.assets <= 43)); micro = lambda t: ((t.euros <= 2) | (t.assets <= 2)); small = lambda t: ((t.euros <= 10) | (t.assets <= 10)) & ~micro(t)
R = dict(rehearsal=TRY, code=json.load(open(W + "/run_one_year.json"))["code"] if os.path.exists(W + "/run_one_year.json") else None, same_ratios_two_outcomes=[both5, both4], linked_in_training=round(float(np.mean([i in link for i in T.index])), 4),
         primary=block(T, "status one year later (PRIMARY: b)", ALL), secondary=[block(T[sme(T)], "small and medium only", ALL), block(T[micro(T)], "micro: 2 million euros or less", ALL, 1000), block(T[small(T)], "small", ALL, 1000), block(T[sme(T) & ~micro(T) & ~small(T)], "medium", ALL, 1000), block(T[~sme(T)], "large", ALL, 1000), block(T[T.blows > 0], "only companies that get through the average year", ALL, 1000), block(Q, "the year before: status two years later", [*OURS, "months_burn", "months_costs", "altman"], 1000)],
         blows=dict(one_year=groups(T), small_and_medium=groups(T[sme(T)]), two_years=groups(Q)), same_sizes={k: same_sizes(T, k) for k in ("months_burn", "months_costs", "altman", "regression")}, ties=dict(no_year_runs_out=round(float((T.b == 0).mean()), 4), every_year_runs_out=round(float((T.b == 1).mean()), 4)), splits={})
band = pd.cut(T.b, [-1, 0, .01, .1, .5, .9, .99999, 1], labels=["no year", "up to 1 %", "1 to 10 %", "10 to 50 %", "50 to 90 %", "over 90 %, not all", "every year"]); R["bands"] = {k: [int(g.y.sum()), len(g)] for k, g in T.groupby(band, observed=False)}
for s in ("factory", "services"):
    u = scores("one_year_" + s).loc[T.index].add_suffix("_" + s); t = T.join(u); R["splits"][s] = dict(ruler=block(t, f"costs split as in «{s}»", ["b", "b_" + s, "months_burn", "months_costs", "altman"], 1000)["rules"]["b_" + s], minus_primary=None, blows=groups(t.assign(blows=t["blows_" + s]), draws=500)["table"]); rng = np.random.default_rng(SEED); Y = t.y.to_numpy().astype(int); x, z = t["b_" + s].to_numpy(), t.b.to_numpy(); D = []
    for _ in range(1000): i = rng.integers(0, len(Y), len(Y)); D.append(auc(Y[i], x[i]) - auc(Y[i], z[i]))
    R["splits"][s]["minus_primary"] = dict(difference=round(float(auc(Y, x) - auc(Y, z)), 4), interval=pct(D))
if not TRY: T.to_parquet(W + "/joined.parquet")
json.dump(R, open(W + "/rehearsal.json" if TRY else DONE, "w"), indent=1); x = R["primary"]; print(x["sample"], x["companies"], x["bankrupt"], "| same ratios with two outcomes:", both5, both4); print(pd.DataFrame(x["rules"]).T.to_string()); print(pd.DataFrame(x["against"]["b"]).T.to_string()); print(json.dumps(R["blows"]["one_year"], indent=1)); print({k: (v["ruler"]["auc"], v["minus_primary"]) for k, v in R["splits"].items()})
