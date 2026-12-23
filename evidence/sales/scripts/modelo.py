"""Common pieces: features of a business at a date, base (what a normal month would be) and the ways of drawing futures."""
import numpy as np
H = 24; Q = np.array([.025, .1, .25, .5, .75, .9, .975]); EPS = 0.02; CAP = 8.0
def gather(X, j, t, back=36, ahead=H):
    T = X.shape[0]; P = np.vstack([np.full((back, X.shape[1]), np.nan), X, np.full((ahead, X.shape[1]), np.nan)])
    h = P[(t[:, None] + back + np.arange(-back + 1, 1)[None, :]), j[:, None]]; f = P[(t[:, None] + back + np.arange(1, ahead + 1)[None, :]), j[:, None]]
    return h, f
def features(h):
    """h: n x 36, last column = last month. Works with 12 months; with 24 the memory of the year before enters."""
    y1 = h[:, -12:]; y0 = h[:, -24:-12]; L = np.nanmean(y1, 1); has24 = (~np.isnan(y0)).sum(1) >= 11
    with np.errstate(all='ignore'):
        g12 = np.where(has24, np.log(np.clip(L / np.nanmean(np.where(has24[:, None], y0, 1), 1), .05, 20)), np.nan)
        d = np.log(np.clip(y1, EPS * L[:, None], None) / np.clip(y0, EPS * L[:, None], None)); d = np.clip(d, -2, 2)
        v24 = np.where(has24, np.nanstd(np.where(has24[:, None], d, 0), 1), np.nan)
        s = np.log(np.clip(y1, EPS * L[:, None], None) / L[:, None]); v12 = np.nanstd(np.diff(s, axis=1), 1) / np.sqrt(2)
        g3 = np.where(has24, np.log(np.clip(np.nanmean(y1[:, -3:], 1) / np.clip(np.nanmean(np.where(has24[:, None], y0[:, -3:], 1), 1), EPS * L, None), .05, 20)), np.nan)
        gr = np.log(np.clip(np.nanmean(y1[:, -3:], 1) / L, .05, 20))
    return dict(L=L, g12=g12, g3=g3, gr=gr, v24=v24, v12=v12, has24=has24)
def base(h, L, month, w, seas, wl=0.0):
    """Normal month h=1..24: level x (w own shape of last year + (1-w) shape of the sector). month = calendar month (1-12) of the origin."""
    n = len(L); own = h[:, -12:] / L[:, None]; k = (month[:, None] + np.arange(12)) % 12                      # calendar index of h=1..12
    sec = seas[k]; own = np.where(np.isnan(own), sec, own); s = w * own + (1 - w) * sec
    kk = (month[:, None] - 12 + np.arange(12)) % 12; r3 = np.nanmean(h[:, -3:], 1) / np.clip((w * own + (1 - w) * seas[kk])[:, -3:].mean(1), .05, None) / L
    lev = L * np.clip(r3, .3, 3) ** wl; b = lev[:, None] * np.clip(s, .05, None)
    return np.hstack([b, b])
def futures(f, b, closed_h):
    """Multipliers of the future over the base. closed_h: h of the last month with sales (0 = did not close inside the future). Returns filled multipliers and the mask of months really sold."""
    m = np.clip(f / b, 0, CAP); seen = ~np.isnan(m); n = len(m)
    for i in np.where(closed_h > 0)[0]:
        c = closed_h[i]; z = m[i, max(0, c - 4):c - 1]; z = z[~np.isnan(z)]; m[i, c - 1:] = np.median(z) if len(z) else 1.0; seen[i, c - 1:] = False
    bad = np.isnan(m)
    if bad.any():
        for i in np.where(bad.any(1))[0]:
            g = ~bad[i]; m[i] = np.interp(np.arange(H), np.where(g)[0], m[i, g]) if g.any() else 1.0
    return m, seen
def score(sim, act, seen, L, b, prev12, tag, out=print, full=None):
    """sim n x S x 24 (money), act n x 24 (money, filled), seen mask. Losses as % of the average month of the last year."""
    q = np.quantile(sim, Q, axis=1); y = act; r = {}
    e = (y[None] - q) / L[None, :, None]; tau = Q[:, None, None]; pin = np.maximum(tau * e, (tau - 1) * e).mean(0) * 2
    pin = np.minimum(pin, 5); r['pin12'] = 100 * pin[:, :12][seen[:, :12]].mean(); r['pin24'] = 100 * pin[:, 12:][seen[:, 12:]].mean() if seen[:, 12:].any() else np.nan
    c80 = (y >= q[1]) & (y <= q[5]); c95 = (y >= q[0]) & (y <= q[6]); low = y < q[1]; hi = y > q[5]
    r['c80'] = 100 * c80[seen].mean(); r['c95'] = 100 * c95[seen].mean(); r['low'] = 100 * low[seen].mean(); r['high'] = 100 * hi[seen].mean()
    k12 = seen[:, :12].all(1) if full is None else full
    ys = y[k12, :12].sum(1) / (12 * L[k12]); ss = sim[k12, :, :12].sum(2) / (12 * L[k12, None])
    for lim in (.2, .3, .5): r[f'yr{int(100*lim)}'] = (100 * (ss < 1 - lim).mean(), 100 * (ys < 1 - lim).mean())
    pv = np.clip(prev12, 1, None); mr = y[:, :12] / pv; ms = sim[:, :, :12] / pv[:, None, :]; okm = seen[:, :12] & (prev12 > EPS * L[:, None])
    r['mo30'] = (100 * (ms < .7).transpose(0, 2, 1)[okm].mean(), 100 * (mr < .7)[okm].mean())
    def w3(a): c = np.cumsum(np.concatenate([np.zeros(a.shape[:-1] + (1,)), a], -1), -1); return ((c[..., 3:] - c[..., :-3]) / 3).min(-1)
    a3 = w3((y / b)[k12, :12]); s3 = w3((sim / b[:, None, :])[k12][:, :, :12]); r['worst3'] = (100 * (s3 < .7).mean(), 100 * (a3 < .7).mean())
    # length: longest run of months under 80 % of the base in the first 12
    def run(u):
        best = np.zeros(u.shape[:-1]); cur = np.zeros(u.shape[:-1])
        for t in range(u.shape[-1]): cur = np.where(u[..., t], cur + 1, 0); best = np.maximum(best, cur)
        return best
    ra = run((y / b)[k12, :12] < .8); rs = run((sim / b[:, None, :])[k12][:, :, :12] < .8); r['run6'] = (100 * (rs >= 6).mean(), 100 * (ra >= 6).mean())
    p2 = lambda t: f'{t[0]:.1f}/{t[1]:.1f}'
    out(f"{tag:34s} pinball {r['pin12']:6.2f} {r['pin24']:6.2f} | 80 % band holds {r['c80']:5.1f} (below {r['low']:4.1f} above {r['high']:4.1f}) 95 %: {r['c95']:5.1f} | sim/real: year down>20 {p2(r['yr20'])} >30 {p2(r['yr30'])} >50 {p2(r['yr50'])} | month down>30 {p2(r['mo30'])} | worst quarter <70 {p2(r['worst3'])} | 6+ months <80 {p2(r['run6'])}")
    return r
