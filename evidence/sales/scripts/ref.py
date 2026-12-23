"""The same model written apart in Python, from the specification. Reads the exported file only."""
import json, base64, math, numpy as np
class Model:
    def __init__(s, f):
        J = s.J = json.load(open(f, encoding='utf-8')); b = lambda x: np.frombuffer(base64.b64decode(x), np.uint8)
        s.B = {k: dict(p=b(J[k]['paths']).reshape(-1, 24), t=b(J[k]['traits']).reshape(-1, 3).astype(int), s=b(J[k]['source']), c=b(J[k]['closed'])) for k in ('normal', 'crisis')}
        M = J['multiplier']; s.dec = np.r_[0, M['low'] * np.exp(np.arange(255) / M['levels'] * math.log(M['high'] / M['low']))]
    def codes(s, F):
        J = s.J; return np.stack([np.floor((np.clip((F[k] - J['mean'][k]) / J['sd'][k], -J['clip'], J['clip']) + J['clip']) / (2 * J['clip']) * J['trait_levels'] + .5) for k in J['traits']], -1).astype(int)
    def traits(s, hist):
        y = np.array([np.nan if v is None else v for v in hist], float); y1 = y[-12:]; L = np.nanmean(y1); f = .02 * L; r = dict(L=L, gr=math.log(np.clip(np.nanmean(y1[-3:]) / L, .05, 20)), g3=s.J['mean']['g3'])
        y0 = y[-24:-12] if len(y) >= 24 else np.array([]); r['has24'] = bool((~np.isnan(y0)).sum() >= 11)
        if r['has24']: r['g3'] = math.log(np.clip(np.nanmean(y1[-3:]) / max(np.nanmean(y0[-3:]), f), .05, 20)); r['v24'] = float(np.nanstd(np.clip(np.log(np.maximum(y1, f) / np.maximum(y0, f)), -2, 2)))
        else: v12 = np.nanstd(np.diff(np.log(np.maximum(y1, f) / L))) / math.sqrt(2); r['v24'] = math.exp(s.J['v24_from_v12']['a'] + s.J['v24_from_v12']['b'] * math.log(max(.01, v12)))
        return r
    def nearest(s, lib, q, src=None):
        B = s.B[lib]; d = ((B['t'] - q) ** 2).sum(1); i = np.arange(len(d)) if src is None else np.where(B['s'] == src)[0]; return i[np.lexsort((i, d[i]))][:s.J['k']]
    def simulate(s, history, month, u, shape=None, crisis=None, given=None):
        t = s.traits(history); t.update(given or {}); q = s.codes(t); sh = np.ones(12) if shape is None else np.array(shape, float); y1 = np.array([np.nan if v is None else v for v in history[-12:]], float); c = sh[(month + np.arange(12)) % 12]
        own = np.where(np.isnan(y1), c, y1 / t['L']); base = np.tile(t['L'] * np.maximum(.05, s.J['base']['own'] * own + s.J['base']['common'] * c), 2); near = s.nearest('normal', q); u = np.asarray(u, float); m = s.dec[s.B['normal']['p'][near[np.floor(u * len(near)).astype(int)]]].copy(); nc = None
        if crisis:
            nc = s.nearest('crisis', q, crisis['source']); k = crisis['start']; z = s.dec[s.B['crisis']['p'][nc[np.floor(np.asarray(crisis['u']) * len(nc)).astype(int)]]]; d = np.clip(m[:, max(0, k - 4):k - 1].mean(1), .3, 3) if k > 1 else np.ones(len(u)); m[:, k - 1:] = np.minimum(s.J['multiplier']['high'], z[:, :25 - k] * d[:, None])
        return dict(traits=t, codes=q, base=base, near=near, nearC=nc, paths=m * base)
    def batch(s, codes, base, lib='normal', src=None, chunk=400, S=None):
        """all k neighbours once, for many businesses: n x k x 24"""
        B = s.B[lib]; i = np.arange(len(B['t'])) if src is None else np.where(B['s'] == src)[0]; T = B['t'][i].astype(np.int32); K = min(s.J['k'], len(i)); out = []
        for a in range(0, len(codes), chunk):
            q = codes[a:a + chunk]; d = sum((T[None, :, j] - q[:, None, j]) ** 2 for j in range(3)); ix = np.argpartition(d, K - 1, axis=1)[:, :K]; out.append(s.dec[B['p'][i[ix]]] * base[a:a + chunk][:, None, :])
        return np.concatenate(out)
