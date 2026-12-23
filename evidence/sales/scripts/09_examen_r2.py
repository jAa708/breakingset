"""Round 2, the exam. Settings frozen in notas.md. One run."""
import sys, os, time
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
from datos import *; from rivales import *
R = sys.argv[1]; part = sys.argv[2]; D = Texas(R); X = D.X; tr = ~D.test; rng = np.random.default_rng(22); S = 200
seas = season(X, np.where(tr)[0], P('2008-01'), P('2019-12'))
def pick(ts, per, groups):
    J, T = [], []
    for t in ts: c = eligible(X, t, D.first, D.last); c = c[groups[c]]; c = rng.choice(c, min(per, len(c)), replace=False); J.append(c); T.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(T)
jn, tn = pick(range(P('2008-12'), P('2018-02') + 1), 270, tr); ja, ta = pick(range(P('2008-12'), P('2020-12') + 1), 207, tr)
jt, tt = pick([P(o) for o in ('2022-12', '2023-04', '2023-08', '2023-12', '2024-04', '2024-08')], 1000, D.test)
FN = build(X, jn, tn, D.last, D.ended, .75, 0, seas); FA = build(X, ja, ta, D.last, D.ended, .75, 0, seas); FT = build(X, jt, tt, D.last, D.ended, .75, 0, seas); act = FT['m'] * FT['b']; one = np.ones(len(jt), bool)
sc = lambda s, nm, F=FT: score(s, F['m'] * F['b'], F['seen'], F['L'], F['b'], F['prev'], nm, full=np.ones(len(F['L']), bool))
if __name__ == '__main__':
    if part == '1':
        print('train paths, normal years', len(jn), '| all years', len(ja), '| test', len(jt), 'futures of', len(np.unique(jt)), 'businesses never seen;', 'closed inside the 24 months:', round(100 * (FT['closed'] > 0).mean(), 1), '%')
        sc(m_repeat(FN, FT, S), 'a  repeat last year + noise'); sc(m_formula(fit_formula(FN), FT, S), 'a2 formula, 12 numbers'); s = m_real(FN, FT, S); sc(s, 'b  real paths, normal years'); sc(m_real(FA, FT, S), 'b  real paths, all years')
        for o in ('2022-12', '2023-04', '2023-12', '2024-08'):
            k = tt == P(o); G = {a: (v[k] if isinstance(v, np.ndarray) else v) for a, v in FT.items()}; sc(s[k], '   b by origin ' + o, G)
        L = FT['L']
        for a, b in ((2e3, 1e4), (1e4, 3e4), (3e4, 1e9)): k = (L >= a) & (L < b); G = {a_: (v[k] if isinstance(v, np.ndarray) else v) for a_, v in FT.items()}; sc(s[k], f'   b size {a:.0f} to {b:.0f}', G)
        v = FT['v24']; q = np.nanquantile(v, [0, .33, .67, 1])
        for i in range(3): k = (v >= q[i]) & (v <= q[i + 1]); G = {a_: (x[k] if isinstance(x, np.ndarray) else x) for a_, x in FT.items()}; sc(s[k], f'   b own noise {q[i]:.2f} to {q[i+1]:.2f}', G)
    if part == '2': sc(m_boost(FN, FT, S), 'c  boosting by quantiles')
    if part == '3': sc(m_net(FN, FT, S), 'd  small neural network')
