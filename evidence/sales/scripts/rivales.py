"""The four ways of drawing futures. Each takes training features FD (with multipliers m) and test features FT and returns n x S x 24 of money."""
import numpy as np
from scipy.special import ndtr, ndtri
from sklearn.neighbors import NearestNeighbors
from modelo import *
def feats(F, names): return np.column_stack([F[k] if k != 'size' else np.log(F['L']) for k in names])
def zed(A, mu, sd): return np.clip(np.nan_to_num((A - mu) / sd), -3, 3)
def m_repeat(FD, FT, S, seed=3):
    r = np.random.default_rng(seed); ok = FD['seen'][:, :12]; base = np.clip(FD['prev'], EPS * FD['L'][:, None], None)
    e = np.clip(np.log(np.clip(FD['m'][:, :12] * FD['b'][:, :12], EPS * FD['L'][:, None], None) / base), -2, 2)[ok]; sg = e.std(); n = len(FT['L'])
    y1 = np.clip(FT['prev'], EPS * FT['L'][:, None], None)[:, None, :] * np.exp(r.normal(0, sg, (n, S, 12))); y2 = y1 * np.exp(r.normal(0, sg, (n, S, 12))); return np.concatenate([y1, y2], 2)
def fit_formula(FD):
    lm = np.log(np.clip(FD['m'], EPS, None)); lm = np.clip(lm, -2.5, 2); v = np.clip(np.nan_to_num(FD['v24'], nan=np.nanmedian(FD['v24'])), .05, .8); h = np.arange(1, H + 1); n = len(lm)
    A = np.column_stack([np.ones(n), np.nan_to_num(FD['gr']), np.nan_to_num(FD['g3'])]); B = np.linalg.lstsq(A, np.median(lm.reshape(n, 6, 4), 2), rcond=None)[0]                 # mean by blocks of four months
    mu = np.repeat(A @ B, 4, 1); e = np.clip(lm - mu, -2, 2); V = np.column_stack([np.ones(n), v ** 2]); C = {}
    pairs = [(i, k) for i in range(0, 24, 3) for k in range(i, 24, 3)]; rows = []; tg = []
    for i, k in pairs:
        cv = np.linalg.lstsq(V, e[:, i] * e[:, k], rcond=None)[0]; rows.append([1, min(i, k) + 1, float(i == k)]); tg.append(cv)
    th = np.linalg.lstsq(np.array(rows), np.array(tg), rcond=None)[0]; return dict(B=B, th=np.clip(th, 0, None))
def m_formula(par, FT, S, seed=3, df=4):
    r = np.random.default_rng(seed); n = len(FT['L']); v = np.clip(np.nan_to_num(FT['v24'], nan=.25), .05, .8); V = np.column_stack([np.ones(n), v ** 2]); s0, sw, se = [np.sqrt(V @ par['th'][i])[:, None, None] for i in range(3)]
    A = np.column_stack([np.ones(n), np.nan_to_num(FT['gr']), np.nan_to_num(FT['g3'])]); mu = np.repeat(A @ par['B'], 4, 1); mix = np.sqrt((df - 2) / r.chisquare(df, (n, S, 1)))
    z = mix * (s0 * r.normal(size=(n, S, 1)) + sw * np.cumsum(r.normal(size=(n, S, H)), 2)) + se * r.normal(size=(n, S, H)) * np.sqrt((df - 2) / r.chisquare(df, (n, S, H)))
    return np.clip(np.exp(mu[:, None, :] + z), 0, CAP) * FT['b'][:, None, :]
def m_real(FD, FT, S, names=('gr', 'g3', 'v24'), wt=(1, 1, 1), K=200, seed=3):
    A = feats(FD, names); mu = np.nanmean(A, 0); sd = np.nanstd(A, 0); wt = np.array(wt, float); nn = NearestNeighbors(n_neighbors=K, n_jobs=5).fit(zed(A, mu, sd) * wt)
    ix = nn.kneighbors(zed(feats(FT, names), mu, sd) * wt, return_distance=False); r = np.random.default_rng(seed)
    return FD['m'][np.take_along_axis(ix, r.integers(0, K, (len(ix), S)), 1)] * FT['b'][:, None, :]
def by_quantiles(qv, CH, FT, S, seed):
    """qv n x 24 x 7 quantiles of the multiplier -> paths with the month-to-month link CH (Cholesky)"""
    r = np.random.default_rng(seed); n = len(qv); u = ndtr(r.normal(size=(n, S, H)) @ CH.T); pk = np.r_[.002, Q, .998]; lo = np.clip(qv[..., :1] - 1.2 * (qv[..., 1:2] - qv[..., :1]), 0, None); hi = qv[..., -1:] + 1.2 * (qv[..., -1:] - qv[..., -2:-1]); K = np.concatenate([lo, qv, hi], -1)
    out = np.empty((n, S, H))
    for h in range(H):
        ix = np.clip(np.searchsorted(pk, u[:, :, h]) - 1, 0, 7); w = np.clip((u[:, :, h] - pk[ix]) / (pk[ix + 1] - pk[ix]), 0, 1); k = K[:, h]; a = np.take_along_axis(k, ix, 1); b = np.take_along_axis(k, ix + 1, 1); out[:, :, h] = a + w * (b - a)
    return np.clip(out, 0, CAP) * FT['b'][:, None, :]
def link(qv, m):
    pk = np.r_[.002, Q, .998]; n = len(m); U = np.empty_like(m)
    for i in range(n):
        for h in range(H): k = np.r_[max(0, qv[i, h, 0] * .5), qv[i, h], qv[i, h, -1] * 1.5]; U[i, h] = np.interp(m[i, h], np.maximum.accumulate(k) + np.arange(9) * 1e-9, pk)
    Z = ndtri(np.clip(U, .002, .998)); C = np.corrcoef(Z.T); return np.linalg.cholesky(C + 1e-6 * np.eye(H))
NM = ('gr', 'g3', 'g12', 'v24', 'v12', 'size')
def m_boost(FD, FT, S, seed=3, rows=300000):
    from sklearn.ensemble import HistGradientBoostingRegressor as G
    r = np.random.default_rng(seed); A = feats(FD, NM); n = len(A); i = r.integers(0, n, rows); h = r.integers(0, H, rows); mk = lambda A_, F, i, h: np.column_stack([A_[i], h, (F['mon'][i] + h) % 12])
    XX = mk(A, FD, i, h); yy = FD['m'][i, h]; At = feats(FT, NM); nt = len(At); it = np.repeat(np.arange(nt), H); ht = np.tile(np.arange(H), nt); Xt = mk(At, FT, it, ht); ic = r.choice(n, 1500, replace=False); Xc = mk(A, FD, np.repeat(ic, H), np.tile(np.arange(H), 1500)); qt, qc = [], []
    for q in Q: g = G(loss='quantile', quantile=q, max_iter=150, learning_rate=.08, max_leaf_nodes=31, min_samples_leaf=200, random_state=1).fit(XX, yy); qt.append(g.predict(Xt)); qc.append(g.predict(Xc))
    qt = np.sort(np.clip(np.stack(qt, 1), 0, None), 1).reshape(nt, H, 7); qc = np.sort(np.clip(np.stack(qc, 1), 0, None), 1).reshape(-1, H, 7); return by_quantiles(qt, link(qc, FD['m'][ic]), FT, S, seed)
def m_net(FD, FT, S, seed=3, epochs=30):
    import torch; torch.set_num_threads(5); torch.manual_seed(1); A = feats(FD, NM); mu = np.nanmean(A, 0); sd = np.nanstd(A, 0)
    def inp(F): a = zed(feats(F, NM), mu, sd); c = 2 * np.pi * F['mon'] / 12; return torch.tensor(np.column_stack([a, np.isnan(F['g12']), np.sin(c), np.cos(c)]), dtype=torch.float32)
    x = inp(FD); y = torch.tensor(FD['m'], dtype=torch.float32); tq = torch.tensor(Q, dtype=torch.float32); net = torch.nn.Sequential(torch.nn.Linear(9, 96), torch.nn.SiLU(), torch.nn.Linear(96, 96), torch.nn.SiLU(), torch.nn.Linear(96, H * 7))
    def fw(x): o = net(x).view(-1, H, 7); med = .9 + o[..., 3:4]; s = torch.nn.functional.softplus(o - 1.5); up = torch.cumsum(s[..., 4:], -1); dn = torch.flip(torch.cumsum(torch.flip(s[..., :3], [-1]), -1), [-1]); return torch.cat([med - dn, med, med + up], -1)
    opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-4); sch = torch.optim.lr_scheduler.CosineAnnealingLR(opt, epochs)
    for ep in range(epochs):
        p = torch.randperm(len(x))
        for a in range(0, len(x), 256): i = p[a:a + 256]; e = y[i][..., None] - fw(x[i]); l = torch.maximum(tq * e, (tq - 1) * e).mean(); opt.zero_grad(); l.backward(); opt.step()
        sch.step()
    with torch.no_grad(): qt = np.sort(np.clip(fw(inp(FT)).numpy(), 0, None), -1); ic = np.random.default_rng(seed).choice(len(x), 1500, replace=False); qc = np.sort(np.clip(fw(x[ic]).numpy(), 0, None), -1)
    return by_quantiles(qt, link(qc, FD['m'][ic]), FT, S, seed)
