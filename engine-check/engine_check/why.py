"""Section 6: the smallest cause of every path that broke."""
from .blows import build_blows
from .simulate import simulate
from .stress import run_path


def smallest_cause(company, events, sales, H=365, opts=None):
    """One pass, latest event first: a removal is kept if the company still breaks."""
    kept = sorted(events, key=lambda e: (e["day"], e["index"]))
    for e in reversed(list(kept)):
        without = [x for x in kept if x is not e]
        if simulate(company, without, sales, H, opts)["broke"] is not None:
            kept = without
    return kept


def why(company, context, library, paths=10000, seed=1, H=365, opts=None, at_most=600, blows=None):
    blows = build_blows(company, context, library) if blows is None else blows
    needs = {"0": 0, "1": 0, "2": 0, "3+": 0}
    causes = {}
    analysed = 0
    for p in range(paths):
        if analysed >= at_most:
            break
        events, sales, result = run_path(company, blows, seed, p, H, opts)
        if result["broke"] is None:
            continue
        analysed += 1
        cause = smallest_cause(company, events, sales, H, opts)
        needs["3+" if len(cause) >= 3 else str(len(cause))] += 1
        key = tuple(sorted(e["index"] for e in cause))
        causes[key] = causes.get(key, 0) + 1
    name = {b["index"]: (b["type"], b["target"]) for b in blows}
    ranked = sorted(causes.items(), key=lambda kv: (-kv[1], len(kv[0]), kv[0]))
    return {
        "analysed": analysed,
        "needs": {k: (v / analysed if analysed else 0.0) for k, v in needs.items()},
        "causes": [{"blows": [name[i] for i in key], "indices": list(key), "paths": n, "share": n / analysed}
                   for key, n in ranked],
    }
