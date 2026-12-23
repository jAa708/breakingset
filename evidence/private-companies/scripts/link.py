# The same company in two files. There is no identifier, but sales(n) / growth(n) = sales(n-1) to four or five digits, and the companies keep their order from file to file. No outcome.
import bisect
import numpy as np
from rebuild import accounts, ratios


def link(late, early, tol=1.2e-4):
    """{row of the later file: row of the earlier one}. Among the rows whose sales fit, the longest chain that keeps the order."""
    s = early.S.where(early.S > 0).dropna().sort_values(); key = np.log(s.to_numpy()); where = s.index.to_numpy(); prev = np.log((late.S / late.GROWTH).where(late.GROWTH > 0)); pairs = []
    for r, x in prev[np.isfinite(prev)].items():
        i, j = np.searchsorted(key, [x - tol, x + tol]); pairs += [(r, -int(q)) for q in where[i:j]]
    pairs.sort(); tails, ends, back = [], [], [None] * len(pairs)                # longest increasing chain, one candidate for each row
    for k, (r, q) in enumerate(pairs):
        q = -q; p = bisect.bisect_left(tails, q); back[k] = ends[p - 1] if p else None
        if p == len(tails): tails.append(q); ends.append(k)
        else: tails[p] = q; ends[p] = k
    out, k = {}, ends[-1] if ends else None
    while k is not None: out[pairs[k][0]] = -pairs[k][1]; k = back[k]
    return out
