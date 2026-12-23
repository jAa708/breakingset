"""Round 1 (development). Train: futures ended by Dec-2017, 70 % of taxpayers. Look: 30 % of taxpayers never seen, origins from Dec-2017 (normal) and Dec-2019 (pandemic)."""
import sys, time, os
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import numpy as np, warnings; warnings.filterwarnings('ignore')
from datos import *; from sklearn.neighbors import NearestNeighbors
R = sys.argv[1]; D = Texas(R); X = D.X; rng = np.random.default_rng(11); t0 = time.time()
tr = ~D.test
def donors(a, b, per_month, groups, minhist=24):
    J, Tt = [], []
    for t in range(P(a), P(b) + 1):
        c = eligible(X, t, D.first, D.last, minhist); c = c[groups[c]]; c = rng.choice(c, min(per_month, len(c)), replace=False); J.append(c); Tt.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(Tt)
seas = season(X, np.where(tr)[0], P('2008-01'), P('2017-12')); print('common shape Jan..Dec', (100 * seas).round(0))
jd, td = donors('2008-12', '2015-12', 350, tr); print('donors', len(jd))
jt = []; tt = []
for o in ('2017-12', '2018-04', '2018-08', '2018-12'):
    c = eligible(X, P(o), D.first, D.last); c = c[D.test[c]]; c = rng.choice(c, min(1000, len(c)), replace=False); jt.append(c); tt.append(np.full(len(c), P(o)))
jt = np.concatenate(jt); tt = np.concatenate(tt); c = eligible(X, P('2019-12'), D.first, D.last); c = c[D.test[c]]; jp = rng.choice(c, 1500, replace=False); tp_ = np.full(1500, P('2019-12'))
def calm(F, lim=P('2020-02')):                                    # normal test: months after Feb-2020 are not scored
    u = F['t'][:, None] + np.arange(1, H + 1) <= lim; F['seen'] = F['seen'] & u; return F
def feats(F, names): return np.column_stack([F[k] if k != 'size' else np.log(F['L']) for k in names])
SC = None
def z(A, mu, sd): return np.nan_to_num((A - mu) / sd)
def knn_draw(FD, FT, names, wt, K, S, seed=3):
    A = feats(FD, names); mu = np.nanmean(A, 0); sd = np.nanstd(A, 0); nn = NearestNeighbors(n_neighbors=K, n_jobs=5).fit(np.clip(z(A, mu, sd), -3, 3) * wt); ix = nn.kneighbors(np.clip(z(feats(FT, names), mu, sd), -3, 3) * wt, return_distance=False)
    r = np.random.default_rng(seed); pick = np.take_along_axis(ix, r.integers(0, K, (len(ix), S)), 1); return FD['m'][pick] * FT['b'][:, None, :]
if len(sys.argv) > 2 and sys.argv[2] == 'base':
    for w in (1.0, .75, .5, .25):
        for wl in (0, .35, .7):
            FD = build(X, jd, td, D.last, D.ended, w, wl, seas); FT = calm(build(X, jt, tt, D.last, D.ended, w, wl, seas)); act = FT['m'] * FT['b']
            sim = knn_draw(FD, FT, ['gr', 'g3', 'g12', 'v24', 'size'], np.array([1, 1, 1, 1, .5]), 200, 200); score(sim, act, FT['seen'], FT['L'], FT['b'], FT['prev'], f'base own {w} recent {wl}', full=FT['seen'][:, :12].all(1) | ((FT['closed'] > 0) & (FT['t'] <= P('2019-02'))))
        print(round(time.time() - t0), 's', flush=True)
if len(sys.argv) > 2 and sys.argv[2] == 'knn':
    w, wl = float(sys.argv[3]), float(sys.argv[4])
    FD = build(X, jd, td, D.last, D.ended, w, wl, seas); FT = calm(build(X, jt, tt, D.last, D.ended, w, wl, seas)); act = FT['m'] * FT['b']; fu = FT['seen'][:, :12].all(1) | ((FT['closed'] > 0) & (FT['t'] <= P('2019-02')))
    for names, wt in ((['v24'], [1]), (['gr', 'v24'], [1, 1]), (['g3', 'v24'], [1, 1]), (['gr', 'g12', 'v24'], [1, .5, 1]), (['gr', 'g3', 'v24', 'size'], [1, 1, 1, .5]), (['gr', 'g3', 'g12', 'v24', 'size'], [1, 1, 1, 1, .5]), (['gr', 'g3', 'g12', 'v24', 'size'], [1, 1, 1, 2, .5]), (['gr', 'g3', 'g12', 'v24', 'v12', 'size'], [1, 1, 1, 1.5, 1, .5]), (['gr', 'v12'], [1, 1])):
        score(knn_draw(FD, FT, names, np.array(wt), 200, 200), act, FT['seen'], FT['L'], FT['b'], FT['prev'], ' '.join(names) + ' ' + str(wt[-2:]), full=fu)
    names, wt = ['gr', 'g3', 'g12', 'v24', 'size'], np.array([1, 1, 1, 2, .5])
    for K in (50, 100, 400, 800): score(knn_draw(FD, FT, names, wt, K, 200), act, FT['seen'], FT['L'], FT['b'], FT['prev'], f'K={K}', full=fu)
    print(round(time.time() - t0), 's')
