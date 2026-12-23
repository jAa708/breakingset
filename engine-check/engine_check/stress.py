"""Section 6: many years of one company."""
import math

import numpy as np

from .blows import build_blows, path_events, sales_path
from .fast import Fast
from .simulate import DAYS_PER_MONTH

BANDS = (5, 25, 50, 75, 95)


def ones(H):
    return [1.0] * math.ceil(H / DAYS_PER_MONTH)


def run_path(engine, blows, seed, path):
    """`engine` = Fast(company, H, opts)."""
    events = path_events(blows, seed, path, engine.H)
    sales = sales_path(seed, path, engine.H)
    return events, sales, engine.run(events, sales)


def stress(company, context, library, paths=10000, seed=1, H=365, opts=None, examples=60, blows=None):
    blows = build_blows(company, context, library) if blows is None else blows
    engine = Fast(company, H, opts)
    cash = np.zeros((paths, H))
    broke_by_path, blows_by_path = [], []
    how_many = {}
    example_paths = []
    for p in range(paths):                                   # T1: paths are numbered from 0
        events, sales, result = run_path(engine, blows, seed, p)
        broke_by_path.append(result["broke"])
        blows_by_path.append(events)
        row = np.array(result["cash"], dtype=float)
        if result["broke"] is not None:
            row[result["broke"]:] = 0.0                      # counts as 0 from the day it broke
        cash[p] = row
        how_many[len(events)] = how_many.get(len(events), 0) + 1
        if p < examples:
            example_paths.append({"path": p, "events": events, "sales_path": sales, "broke": result["broke"],
                                  "cash": result["cash"], "drawn": result["drawn"]})
    broke_days = [d for d in broke_by_path if d is not None]
    broke_on = np.bincount(np.array(broke_days, dtype=int), minlength=H) if broke_days else np.zeros(H, dtype=int)
    broken_by_day = np.cumsum(broke_on) / paths
    bands = np.percentile(cash, BANDS, axis=0)               # T2: linear between neighbours
    return {
        "paths": paths, "seed": seed,
        "broke": broke_by_path,
        "blows_by_path": blows_by_path,
        "broke_share": len(broke_days) / paths,
        "broken_by_day": broken_by_day.tolist(),
        "bands": {str(q): bands[i].tolist() for i, q in enumerate(BANDS)},
        "median_break_day": float(np.median(broke_days)) if broke_days else None,
        "examples": example_paths,
        "blows_share": {n: how_many[n] / paths for n in sorted(how_many)},
        "blows": blows,
    }
