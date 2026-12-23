"""The exported file itself, checked on companies it does not hold (30 % of the taxpayers of Texas, half of the companies of the other places), in both spans, in the crisis, and with only 12 months of history."""
import sys, os
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
from datos import *; from ref import Model
R = sys.argv[1]; M = Model(R + '/modelo_ventas.json'); flat = np.ones(12); rng = np.random.default_rng(66); D = Texas(R); src = {'texas': (D.X, D.first, D.last, D.ended, D.test, 2000)}
def pick(X, ts, per, groups, first, last, floor=2000):
    J, T = [], []
    for t in ts: c = eligible(X, t, first, last, floor=floor); c = c[groups[c]]; c = rng.choice(c, min(per, len(c)), replace=False); J.append(c); T.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(T)
for nm, fl in (('taiwan', 2000), ('nyc', 300), ('oregon', 2000)):
    Z = np.load(f'{R}/crudo/m_{nm}.npz')['X']; I = pd.read_parquet(f'{R}/crudo/i_{nm}.parquet'); src[nm] = (Z, I['first'].values, I['last'].values, I.ended.values, np.random.default_rng(8).random(len(I)) < .5, fl)
sc = lambda s, F, nm: score(s, F['m'] * F['b'], F['seen'], F['L'], F['b'], F['prev'], nm, full=np.ones(len(F['L']), bool))
ALL = []
for nm, a, b, per in (('texas', '2008-12', '2018-02', 45), ('texas', '2023-06', '2024-10', 250), ('taiwan', '2014-12', '2018-02', 90), ('taiwan', '2023-06', '2024-11', 180), ('nyc', '2016-12', '2018-02', 60), ('nyc', '2023-06', '2024-09', 45), ('oregon', '2023-06', '2024-11', 60)):
    X, f, l, e, g, fl = src[nm]; j, t = pick(X, range(P(a), P(b) + 1), per, g, f, l, fl); F = build(X, j, t, l, e, .75, 0, flat); s = M.batch(M.codes({k: np.where(np.isnan(F[k]), M.J['mean'][k], F[k]) for k in M.J['traits']}), F['b']); sc(s, F, f'{nm} {a} to {b} n={len(j)}'); ALL.append((nm, a, F, s))
print('== only 12 months of history known (Texas, 2023-06 to 2024-10)'); F = ALL[1][2]; v = np.exp(M.J['v24_from_v12']['a'] + M.J['v24_from_v12']['b'] * np.log(np.maximum(.01, F['v12']))); G = dict(gr=F['gr'], g3=np.full(len(v), M.J['mean']['g3']), v24=v); sc(M.batch(M.codes(G), F['b']), F, 'texas, 12 months')
print('== level: average of the year over last year, simulated and real, by own noise (all places, second span)')
F = {k: np.concatenate([a[2][k] for a in ALL if a[1] == '2023-06']) for k in ('v24', 'm', 'b', 'L', 'seen', 'closed')}; s = np.concatenate([a[3].mean(1)[:, :12].sum(1) for a in ALL if a[1] == '2023-06']); sd_ = np.concatenate([np.median(a[3][:, :, :12].sum(2), 1) for a in ALL if a[1] == '2023-06']); y = (F['m'] * F['b'])[:, :12].sum(1)
for a, b in ((0, .1), (.1, .2), (.2, .4), (.4, .8), (.8, 3)): k = (F['v24'] >= a) & (F['v24'] < b); print(f'noise {a} to {b}: n={k.sum()} mean simulated {np.mean(s[k]/F["L"][k]/12):.2f} real {np.mean(y[k]/F["L"][k]/12):.2f} | median simulated {np.median(sd_[k]/F["L"][k]/12):.2f} real {np.median(y[k]/F["L"][k]/12):.2f}')
print('== crisis: library of the crisis on companies it does not hold, origin Feb-2020 (same event, other companies)')
for i, nm in enumerate(('texas', 'taiwan', 'nyc')):
    X, f, l, e, g, fl = src[nm]; j, t = pick(X, [P('2020-02')], 1500, g, f, l, fl); F = build(X, j, t, l, e, .75, 0, flat); sc(M.batch(M.codes({k: np.where(np.isnan(F[k]), M.J['mean'][k], F[k]) for k in M.J['traits']}), F['b'], 'crisis', i), F, f'crisis {nm} n={len(j)}')
