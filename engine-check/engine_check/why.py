"""Section 6: the smallest cause of every path that broke."""
from .blows import build_blows
from .fast import Fast
from .stress import run_path


def smallest_cause(engine, events, sales):
    """Y1: passes from the latest event to the first (same day, highest index first), keeping each removal that still
    breaks, until a whole pass removes nothing."""
    kept = sorted(events, key=lambda e: (e["day"], e["index"]))
    while True:
        before = len(kept)
        for e in reversed(list(kept)):
            without = [x for x in kept if x is not e]
            if engine.run(without, sales)["broke"] is not None:
                kept = without
        if len(kept) == before:
            return kept


def why(company, context, library, paths=10000, seed=1, H=365, opts=None, at_most=600, blows=None):
    blows = build_blows(company, context, library) if blows is None else blows
    engine = Fast(company, H, opts)
    name = {b["index"]: (b["type"], b["target"]) for b in blows}
    needs = {"0": 0, "1": 0, "2": 0, "3+": 0}
    causes = {}
    analysed = 0
    for p in range(paths):
        if analysed >= at_most:
            break
        events, sales, result = run_path(engine, blows, seed, p)
        if result["broke"] is None:
            continue
        analysed += 1
        cause = smallest_cause(engine, events, sales)
        needs["3+" if len(cause) >= 3 else str(len(cause))] += 1
        key = tuple(sorted({name[e["index"]] for e in cause}, key=str))       # the set of (type, target)
        causes[key] = causes.get(key, 0) + 1
    ranked = sorted(causes.items(), key=lambda kv: (-kv[1], len(kv[0]), str(kv[0])))
    return {
        "analysed": analysed,
        "needs": {k: (v / analysed if analysed else 0.0) for k, v in needs.items()},
        "causes": [{"blows": [{"type": t, "target": x} for t, x in key], "paths": n, "share": n / analysed}
                   for key, n in ranked],
    }
