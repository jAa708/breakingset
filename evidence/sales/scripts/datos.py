import numpy as np, pandas as pd
from modelo import *
class Texas:
    def __init__(s, R):
        s.X = np.load(R + '/crudo/matriz_todos.npz')['X'].astype(float); s.I = pd.read_parquet(R + '/crudo/info_todos.parquet'); s.T = s.X.shape[0]
        s.test = s.I.test.values; s.last = s.I['last'].values; s.first = s.I['first'].values; s.ended = s.I.ended.values
def P(ym): p = pd.Period(ym, 'M'); return (p.year - 2007) * 12 + p.month - 1
def eligible(X, t, first, last, minhist=24, floor=2000):
    """columns that are selling at t, with at least minhist months of history"""
    y = X[t - 11:t + 1]; ok = (~np.isnan(y)).sum(0) >= 11; L = np.nanmean(np.where(ok, y, 0), 0)
    return np.where(ok & (L >= floor) & (np.nan_to_num(X[t - 2:t + 1]).sum(0) > 0) & (t - first + 1 >= minhist) & (last >= t))[0]
def season(X, cols, t0, t1):
    S = []
    for t in range(t0, t1 - 10, 12):                       # t0 must be a January
        B = X[t:t + 12][:, cols]; g = (~np.isnan(B)).all(0) & (np.nan_to_num(B).mean(0) >= 2000)
        if g.any(): S.append(np.median(B[:, g] / B[:, g].mean(0), 1))
    s = np.mean(S, 0); return s / s.mean()
def build(X, j, t, last, ended, w, wl, seas, month0=0):
    h, f = gather(X, j, t); F = features(h); mon = (t + month0) % 12 + 1; b = base(h, F['L'], mon, w, seas, wl)
    c = np.where(ended[j] & (last[j] - t <= H) & (last[j] > t), last[j] - t, 0); c = np.where(ended[j] & (last[j] == t), 1, c)
    m, seen = futures(f, b, c); F.update(h=h, b=b, m=m, seen=seen, closed=c, mon=mon, j=j, t=t, prev=np.where(np.isnan(h[:, -12:]), 0, h[:, -12:])); return F
