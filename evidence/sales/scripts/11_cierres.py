"""Which businesses close? Simulated sales against size, age and last year's change. Rule fixed on Dec-2015..2017, tested once on Dec-2019 (closed by Dec-2021)."""
import sys, os
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
from datos import *; from rivales import *
from sklearn.metrics import roc_auc_score as auc
from sklearn.linear_model import LogisticRegression as LR
from sklearn.ensemble import HistGradientBoostingClassifier as HC
R = sys.argv[1]; D = Texas(R); X = D.X; tr = ~D.test; rng = np.random.default_rng(44); S = 1000
def pick(ts, per, groups):
    J, T = [], []
    for t in ts: c = eligible(X, t, D.first, D.last); c = c[groups[c]]; c = rng.choice(c, min(per, len(c)), replace=False); J.append(c); T.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(T)
def lib(end, per):                                                  # futures ended by 'end', train taxpayers
    j, t = pick(range(P('2008-12'), P(end) - 23), per, tr); sh = season(X, np.where(tr)[0], P('2008-01'), P(end)); return build(X, j, t, D.last, D.ended, .75, 0, sh), sh
beg = D.I.begin.values; tra = D.I.transfer.values
def at(o, LB, sh, groups):
    t = P(o); c = eligible(X, t, D.first, D.last); c = c[groups[c]]; F = build(X, c, np.full(len(c), t), D.last, D.ended, .75, 0, sh)
    F['y'] = (D.ended[c] & ~tra[c] & (D.last[c] <= t + 24)).astype(int); F['yt'] = (D.ended[c] & tra[c] & (D.last[c] <= t + 24)).astype(int); F['age'] = np.log(np.clip(t - beg[c], 12, None)); F['size'] = np.log(F['L']); return F
XS = (.5, .6, .7, .8, .9); YS = (2, 3, 4, 6, 9, 12)
def grid(LB, F, seed=3):
    out = {}; n = len(F['L']); r = {}
    for a in range(0, n, 500):
        k = np.arange(a, min(a + 500, n)); G = {u: (v[k] if isinstance(v, np.ndarray) else v) for u, v in F.items()}; s = m_real(LB, G, S, seed=seed) / G['L'][:, None, None]
        # deseasonalised against the base: sales over the normal month, times 1 (base has the level of last year)
        s = s / (G['b'] / G['L'][:, None])[:, None, :]
        for x in XS:
            u = s < x; cur = np.zeros(u.shape[:2]); best = np.zeros(u.shape[:2])
            for h in range(H): cur = np.where(u[:, :, h], cur + 1, 0); best = np.maximum(best, cur)
            for y in YS: r.setdefault((x, y), []).append((best >= y).mean(1))
    return {k: np.concatenate(v) for k, v in r.items()}
LB1, sh1 = lib('2015-12', 480); LB1c = LB1
dev = [at(o, LB1, sh1, D.test) for o in ('2015-12', '2016-12', '2017-12')]; g = [grid(LB1, F) for F in dev]
print('development businesses', [len(F['y']) for F in dev], 'closed %', [round(100 * F['y'].mean(), 1) for F in dev], 'transfers %', [round(100 * F['yt'].mean(), 1) for F in dev])
T = {k: np.mean([auc(F['y'], q[k]) for F, q in zip(dev, g)]) for k in g[0]}
print('AUC by X (rows) and Y months (columns)', YS)
for x in XS: print(x, [round(T[(x, y)], 3) for y in YS])
bx = max(T, key=T.get); print('rule chosen: under', bx[0], 'for', bx[1], 'months, AUC', round(T[bx], 3))
cols = lambda F: {'size (small first)': -F['size'], 'age (young first)': -F['age'], "last year's change (falling first)": -np.nan_to_num(F['g12']), 'last quarter against a year before': -np.nan_to_num(F['g3']), 'own noise': np.nan_to_num(F['v24'])}
print('development, simple ones:', {k: round(np.mean([auc(F['y'], cols(F)[k]) for F in dev]), 3) for k in cols(dev[0])})
def M(F, q, w):
    b = [F['size'], F['age'], np.nan_to_num(F['g12'])]; s = 0 * b[0] if q is None else np.log(np.clip(q[bx], 5e-4, None) / (1 - np.clip(q[bx], 0, .9995)))
    return np.column_stack(b if w == 'base' else [s] if w == 'sim' else b + [s] if w == 'base+sim' else b + [np.nan_to_num(F['g3']), F['gr'], np.nan_to_num(F['v24']), F['v12']])
fit = {w: LR(C=10, max_iter=2000).fit(np.vstack([(M(F, q, w)) for F, q in zip(dev, g)]), np.concatenate([F['y'] for F in dev])) for w in ('base', 'sim', 'base+sim')}
trn = [at(o, LB1, sh1, tr) for o in ('2013-12', '2014-12', '2015-12', '2016-12', '2017-12')]; hc = HC(max_iter=150, learning_rate=.05, max_leaf_nodes=15, min_samples_leaf=100, random_state=1).fit(np.vstack([M(F, None, 'all') for F in trn]), np.concatenate([F['y'] for F in trn]))
print('\n== ONE TEST: origin Dec-2019, closed by Dec-2021, taxpayers never seen'); LB2, sh2 = lib('2019-12', 330); F = at('2019-12', LB2, sh2, D.test); q = grid(LB2, F); y = F['y']; n = len(y); print('n', n, 'closed', y.sum(), f'({100*y.mean():.1f} %) ; transfers', F['yt'].sum())
rg = np.random.default_rng(6); B = [rg.integers(0, n, n) for _ in range(500)]
cand = dict(cols(F)); cand[f'SIMULATED: under {bx[0]} for {bx[1]} months'] = q[bx]
for w, l in (('base', 'size + age + change (logistic)'), ('base+sim', 'size + age + change + SIMULATED (logistic)')): cand[l] = fit[w].predict_proba(M(F, q, w))[:, 1]
cand['boosting with 7 traits (ceiling)'] = hc.predict_proba(M(F, None, 'all'))[:, 1]
def res(y, cand, F):
    keep = {}
    for k, s in cand.items():
        a = auc(y, s); bs = np.array([auc(y[i], s[i]) for i in B]); keep[k] = bs; top = np.argsort(-s, kind='stable')[:n // 10]; print(f'{k:46s} AUC {a:.3f} [{np.quantile(bs,.025):.3f}, {np.quantile(bs,.975):.3f}] | of the 10 % with highest risk closed {100*y[top].mean():.1f} % ({y[top].mean()/y.mean():.1f} times the average)')
    return keep
kp = res(y, cand, F); a, b = kp['size + age + change (logistic)'], kp['size + age + change + SIMULATED (logistic)']; print('gain of adding the simulation: AUC', round((b - a).mean(), 4), 'interval', np.quantile(b - a, [.025, .975]).round(4))
print('by fifths of the simulated share: closed %', [round(100 * y[(np.argsort(np.argsort(q[bx], kind='stable')) * 5 // n) == i].mean(), 1) for i in range(5)])
u = F['yt'] + y; print('\nsame thing, any end counts (closing or transfer):'); print({k: round(auc(u, s), 3) for k, s in cand.items()})
s12 = q[bx]; yy = P('2019-12'); fast = (D.last[F['j']] <= yy + 24)
