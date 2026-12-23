"""After the exam the small network had 2.5 % less loss than the real paths in Texas. Does it hold outside Texas, and with the mixed library? Paired by business."""
import sys, os
sys.argv = [sys.argv[0], sys.argv[1]]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '10_otros_sectores.py'), encoding='utf-8').read()
a, b = src.split("print('== library with everything")[0], src.split("print('== library with everything")[1]
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(a)
import torch
jt, tt = pick(X, ORI, 1000, D.test, D.first, D.last); FT = build(X, jt, tt, D.last, D.ended, .75, 0, flat)
FT['sec'] = np.full(len(jt), ''); tests = {'texas': FT, **{k: v[0] for k, v in G.items()}}
def loss(s, F):
    q = np.quantile(s, Q, axis=1); y = F['m'] * F['b']; e = (y[None] - q) / F['L'][None, :, None]; t = Q[:, None, None]; p = np.minimum(np.maximum(t * e, (t - 1) * e).mean(0) * 2, 5); return np.where(F['seen'], p, np.nan)
rg = np.random.default_rng(1)
for tag, FDx in (('trained in Texas', FN), ('trained with everything', mix)):
    allF = join(join(join(tests['texas'], tests['taiwan']), tests['oregon']), tests['nyc']); sn = m_net(FDx, allF, S); sb = m_real(FDx, allF, S); z = 0; print('==', tag)
    for nm, F in tests.items():
        n = len(F['L']); a_, b_ = sb[z:z + n], sn[z:z + n]; z += n; sc(a_, F, f'real paths -> {nm}'); sc(b_, F, f'network    -> {nm}')
        la, lb = np.nanmean(loss(a_, F), 1), np.nanmean(loss(b_, F), 1); ok = ~np.isnan(la); uj, inv = np.unique(F['j'][ok], return_inverse=True); A = np.bincount(inv, la[ok]); Bb = np.bincount(inv, lb[ok]); d = [(Bb[i].sum() / A[i].sum() - 1) * 100 for i in (rg.integers(0, len(uj), len(uj)) for _ in range(400))]
        print(f'      network against paths: loss {100*(Bb.sum()/A.sum()-1):+.1f} % [{np.quantile(d,.025):+.1f}, {np.quantile(d,.975):+.1f}]', flush=True)
