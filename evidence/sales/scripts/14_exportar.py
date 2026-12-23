"""Exports the chosen model: two libraries of real paths (normal years, common crisis), coded in one byte per month, and the presets. Only businesses of the train side, so the file can be checked on companies it does not hold."""
import sys, os, json, base64
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
from datos import *
R = sys.argv[1]; rng = np.random.default_rng(55); flat = np.ones(12); TR = ('gr', 'g3', 'v24')
LO, HI = .02, 8.0; enc = lambda m: np.where(m < LO / 2, 0, 1 + np.round(254 * (np.log(np.clip(m, LO, HI)) - np.log(LO)) / np.log(HI / LO))).astype(np.uint8)
def pick(X, ts, per, groups, first, last, floor=2000):
    J, T = [], []
    for t in ts: c = eligible(X, t, first, last, floor=floor); c = c[groups[c]]; c = rng.choice(c, min(per, len(c)), replace=False); J.append(c); T.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(T)
D = Texas(R); src = {'texas': (D.X, D.first, D.last, D.ended, ~D.test, 2000)}
for nm, fl in (('taiwan', 2000), ('nyc', 300), ('oregon', 2000)):
    Z = np.load(f'{R}/crudo/m_{nm}.npz')['X']; I = pd.read_parquet(f'{R}/crudo/i_{nm}.parquet'); src[nm] = (Z, I['first'].values, I['last'].values, I.ended.values, ~(np.random.default_rng(8).random(len(I)) < .5), fl)
#            first span                 second span (base, memory and future clear of the pandemic)       paths a month
plan = {'texas': [('2008-12', '2018-02', 165), ('2023-06', '2024-10', 400)], 'taiwan': [('2014-12', '2018-02', 130), ('2023-06', '2024-11', 180)], 'nyc': [('2016-12', '2018-02', 60), ('2023-06', '2024-09', 45)], 'oregon': [('2023-06', '2024-11', 55)]}
SRC = ['texas', 'taiwan', 'nyc', 'oregon']; parts = []; cr = []
for i, nm in enumerate(SRC):
    X, f, l, e, g, fl = src[nm]
    for a, b, per in plan[nm]: j, t = pick(X, range(P(a), P(b) + 1), per, g, f, l, fl); F = build(X, j, t, l, e, .75, 0, flat); F['src'] = np.full(len(j), i); parts.append(F)
    if nm != 'oregon': j, t = pick(X, [P('2020-02')], {'texas': 3500, 'taiwan': 900, 'nyc': 300}[nm], g, f, l, fl); F = build(X, j, t, l, e, .75, 0, flat); F['src'] = np.full(len(j), i); cr.append(F)
cat = lambda L, k: np.concatenate([F[k] for F in L])
N = {k: cat(parts, k) for k in ('gr', 'g3', 'v24', 'v12', 'm', 'closed', 'src')}; C = {k: cat(cr, k) for k in ('gr', 'g3', 'v24', 'v12', 'm', 'closed', 'src')}
mu = {k: float(np.nanmean(N[k])) for k in TR}; sd = {k: float(np.nanstd(N[k])) for k in TR}
ok = ~np.isnan(N['v24']) & (N['v24'] > 0) & (N['v12'] > 0); bb = np.polyfit(np.log(N['v12'][ok]), np.log(N['v24'][ok]), 1)
mu = {k: round(v, 6) for k, v in mu.items()}; sd = {k: round(v, 6) for k, v in sd.items()}
code = lambda F: np.stack([np.round((np.clip(np.nan_to_num((F[k] - mu[k]) / sd[k]), -3, 3) + 3) / 6 * 250) for k in TR], 1).astype(np.uint8)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a, np.uint8).tobytes()).decode()
def pack(F, seed):
    p = np.random.default_rng(seed).permutation(len(F['m'])); return dict(n=len(p), paths=b64(enc(F['m'])[p]), traits=b64(code(F)[p]), source=b64(F['src'][p]), closed=b64(F['closed'][p]))
pre = {}
for nm, q in (('calm', .15), ('typical', .5), ('bumpy', .85)): pre[nm] = {'gr': round(mu['gr'], 4), 'g3': round(mu['g3'], 4), 'v24': round(float(np.nanquantile(N['v24'], q)), 4)}
J = dict(name='monthly sales paths', version='1.0', built='2026-12-23', horizon=24, base=dict(own=.75, common=.25), traits=list(TR), mean=mu, sd=sd, clip=3, trait_levels=250, k=200, multiplier=dict(low=LO, high=HI, levels=254, zero_code=0), v24_from_v12=dict(a=round(float(bb[1]), 5), b=round(float(bb[0]), 5)), presets=pre,
         sources=['bars and restaurants, Texas, one by one', 'listed companies of all sectors, Taiwan', 'car-service companies, New York (trips)', 'liquor stores, Oregon'], normal=pack(N, 1), crisis=pack(C, 2), crisis_month_1='March 2020')
s = json.dumps(J, separators=(',', ':')); open(R + '/modelo_ventas.json', 'w', encoding='utf-8').write(s)
print('file', round(len(s) / 1e6, 2), 'MB | normal paths', len(N['m']), 'by source', np.bincount(N['src']).tolist(), '| crisis paths', len(C['m']), np.bincount(C['src']).tolist(), '| closed inside', round(100 * (N['closed'] > 0).mean(), 1), '%'); print('mean', mu, 'sd', sd, 'v24~v12', bb.round(3), 'presets', pre)
for i, nm in enumerate(SRC):
    k = N['src'] == i; y = N['m'][k][:, :12].mean(1); print(nm, 'normal: year of the path under 70 % of the base', round(100 * (y < .7).mean(), 1), '%'); k = C['src'] == i
    if k.any(): m = C['m'][k]; print('    crisis: median multiplier month 1..12', np.median(m, 0)[:12].round(2).tolist(), '| year under 70 %', round(100 * (m[:, :12].mean(1) < .7).mean(), 1), '%')
