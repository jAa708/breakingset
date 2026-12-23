"""Section 6: many years of one company."""
import math

import numpy as np

from .blows import build_blows, path_events, sales_path
from .simulate import DAYS_PER_MONTH, simulate

BANDS = (5, 25, 50, 75, 95)


def ones(H):
    return [1.0] * math.ceil(H / DAYS_PER_MONTH)


def run_path(company, blows, seed, path, H=365, opts=None):
    events = path_events(blows, seed, path, H)
    sales = sales_path(seed, path, H)
    return events, sales, simulate(company, events, sales, H, opts)


def survival(company, blows, paths, seed, H=365, opts=None):
    """Share of the paths 0 .. paths - 1 that do not break."""
    alive = sum(1 for p in range(paths) if run_path(company, blows, seed, p, H, opts)[2]["broke"] is None)
    return alive / paths


def stress(company, context, library, paths=10000, seed=1, H=365, opts=None, examples=60, blows=None):
    blows = build_blows(company, context, library) if blows is None else blows
    cash = np.zeros((paths, H))
    broke_days = []
    how_many = {}
    example_paths = []
    for p in range(paths):                                   # paths are numbered from 0 (T1)
        events, sales, result = run_path(company, blows, seed, p, H, opts)
        row = np.array(result["cash"], dtype=float)
        if result["broke"] is not None:
            row[result["broke"]:] = 0.0                      # counts as 0 from the day it broke
            broke_days.append(result["broke"])
        cash[p] = row
        how_many[len(events)] = how_many.get(len(events), 0) + 1
        if p < examples:
            example_paths.append({"path": p, "events": events, "sales_path": sales, "broke": result["broke"],
                                  "cash": result["cash"]})
    broke_on = np.bincount(np.array(broke_days, dtype=int), minlength=H) if broke_days else np.zeros(H, dtype=int)
    broken_by_day = np.cumsum(broke_on) / paths
    bands = np.percentile(cash, BANDS, axis=0)               # linear between the two nearest (T2)
    return {
        "paths": paths, "seed": seed,
        "broke_share": len(broke_days) / paths,
        "broken_by_day": broken_by_day.tolist(),
        "bands": {str(q): bands[i].tolist() for i, q in enumerate(BANDS)},
        "median_break_day": float(np.median(broke_days)) if broke_days else None,
        "examples": example_paths,
        "blows_share": {n: how_many[n] / paths for n in sorted(how_many)},
        "blows": blows,
    }
