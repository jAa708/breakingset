import sys, os, time
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
sys.argv = [sys.argv[0], sys.argv[1]]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '06_ronda1.py'), encoding='utf-8').read())
from rivales import *
W, WL, S = .75, 0, 200
FD = build(X, jd, td, D.last, D.ended, W, WL, seas); FT = calm(build(X, jt, tt, D.last, D.ended, W, WL, seas)); FP = build(X, jp, tp_, D.last, D.ended, W, WL, seas)
fu = FT['seen'][:, :12].all(1) | ((FT['closed'] > 0) & (FT['t'] <= P('2019-02'))); one = np.ones(len(jp), bool)
sub = np.random.default_rng(5).choice(len(jd), 6000, replace=False); FS = {k: (v[sub] if isinstance(v, np.ndarray) else v) for k, v in FD.items()}
par = fit_formula(FD); print('formula: level, walk per month, single month (constant and by own volatility squared)\n', par['th'].round(4), '\nmean\n', par['B'].round(3))
M = {'a  repeat last year + noise': lambda F: m_repeat(FD, F, S), 'a2 formula, 12 numbers': lambda F: m_formula(par, F, S), 'b  real paths, 3 traits': lambda F: m_real(FD, F, S), 'b  real paths, 3 traits + size': lambda F: m_real(FD, F, S, ('gr', 'g3', 'v24', 'size'), (1, 1, 1, .5)),
     'b  real paths, 6 traits': lambda F: m_real(FD, F, S, NM, (1, 1, 1, 1.5, 1, .5)), 'b  3 traits, 6,000 paths, K=60': lambda F: m_real(FS, F, S, K=60), 'b  3 traits, 6,000 paths, K=120': lambda F: m_real(FS, F, S, K=120),
     'c  boosting by quantiles': lambda F: m_boost(FD, F, S), 'd  small neural network': lambda F: m_net(FD, F, S)}
if __name__ == '__main__':
    for nm, f in M.items():
        t1 = time.time(); s = f(FT); score(s, FT['m'] * FT['b'], FT['seen'], FT['L'], FT['b'], FT['prev'], nm, full=fu); print('    ', round(time.time() - t1), 's', flush=True)
    print('-- origins in Dec-2019 (the pandemic arrives in month 3; nothing like it in the training years)')
    for nm in ('a  repeat last year + noise', 'b  real paths, 3 traits', 'd  small neural network'): score(M[nm](FP), FP['m'] * FP['b'], FP['seen'], FP['L'], FP['b'], FP['prev'], nm, full=one)
