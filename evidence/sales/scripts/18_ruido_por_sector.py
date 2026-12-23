"""Own noise (v24) and yearly falls by sector and size, for a visitor without monthly figures. Plus one diagnosis after the exam: how much of the miss of 2023-2026 is the common slow fall."""
import sys, os, json
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
sys.argv = [sys.argv[0], sys.argv[1]]; from datos import *; from ref import Model
R = sys.argv[1]; txt = open(R + '/scripts/10_otros_sectores.py', encoding='utf-8').read(); EN = eval(txt[txt.index('EN = {') + 5:txt.index('}', txt.index('EN = {')) + 1])
flat = np.ones(12); D = Texas(R); out = []
def rows(X, f, l, e, floor, dec):
    J, T = [], []
    for y in dec: t = P(f'{y}-12'); c = eligible(X, t, f, l, floor=floor); J.append(c); T.append(np.full(len(c), t))
    j, t = np.concatenate(J), np.concatenate(T); return j, build(X, j, t, l, e, .75, 0, flat)
def cell(F, k): z = F['m'][k][:, :12].mean(1) if False else (F['m'] * F['b'])[k][:, :12].sum(1) / F['L'][k] / 12; return dict(n=int(k.sum()), noise=round(float(np.nanmedian(F['v24'][k])), 3), noise_low=round(float(np.nanquantile(F['v24'][k], .25)), 3), noise_high=round(float(np.nanquantile(F['v24'][k], .75)), 3), year_down_20=round(float((z < .8).mean()), 4), year_down_30=round(float((z < .7).mean()), 4), year_down_50=round(float((z < .5).mean()), 4))
I = pd.read_parquet(R + '/crudo/i_taiwan.parquet'); Z = np.load(R + '/crudo/m_taiwan.npz')['X']; j, F = rows(Z, I['first'].values, I['last'].values, I.ended.values, 2000, [2014, 2015, 2016, 2017, 2018, 2021, 2022, 2023, 2024]); sec = I.sector.values[j]
print('Taiwan, December to December, years 2015-2019 and 2022-2025'); 
for z, en in EN.items():
    k = sec == z
    if k.sum() >= 100: c = cell(F, k); c.update(sector=en, companies=int(len(np.unique(j[k]))), source='Taiwan, listed companies'); out.append(c); print(en.ljust(32), c['companies'], c['n'], c['noise'], c['year_down_20'], c['year_down_30'], c['year_down_50'])
k = np.ones(len(j), bool); c = cell(F, k); print('all', c)
sz = F['L'] / 1000; print('Taiwan by size (millions of NTD a month):', {f'{a}-{b}': (cell(F, (sz >= a) & (sz < b))['noise'], cell(F, (sz >= a) & (sz < b))['year_down_30'], int(((sz >= a) & (sz < b)).sum())) for a, b in ((2, 30), (30, 100), (100, 300), (300, 1000), (1000, 1e9))})
j, F = rows(D.X, D.first, D.last, D.ended, 2000, [2008, 2010, 2012, 2014, 2016, 2018, 2022, 2023, 2024]); L = F['L']; bs = []
for a, b in ((2e3, 5e3), (5e3, 1e4), (1e4, 2.5e4), (2.5e4, 5e4), (5e4, 1e5), (1e5, 1e9)): c = cell(F, (L >= a) & (L < b)); c['usd_a_month'] = [a, b if b < 1e9 else None]; bs.append(c); print('Texas bars and restaurants', a, b, c)
c = cell(F, np.ones(len(j), bool)); c.update(sector='bars and restaurants', companies=int(len(np.unique(j))), source='Texas'); out.append(c)
for nm, en, ys, fl in (('nyc', 'car services (trips)', [2016, 2017, 2018, 2022, 2023, 2024], 300), ('oregon', 'liquor stores', [2021, 2022, 2023, 2024], 2000)):
    I = pd.read_parquet(f'{R}/crudo/i_{nm}.parquet'); Z = np.load(f'{R}/crudo/m_{nm}.npz')['X']; j, G = rows(Z, I['first'].values, I['last'].values, I.ended.values, fl, ys); c = cell(G, np.ones(len(j), bool)); c.update(sector=en, companies=int(len(np.unique(j))), source=nm); out.append(c); print(en, c)
S = json.load(open(R + '/sectores.json', encoding='utf-8')); S['noise_by_sector'] = out; S['noise_by_size_texas'] = bs; json.dump(S, open(R + '/sectores.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('== diagnosis after the exam (not a test): Texas, origins Dec-2022 to Aug-2024, simulated futures times one common factor per month')
M = Model(R + '/modelo_ventas.json'); rng = np.random.default_rng(77); J, T = [], []
for o in ('2022-12', '2023-04', '2023-08', '2023-12', '2024-04', '2024-08'): c = eligible(D.X, P(o), D.first, D.last); c = c[D.test[c]]; c = rng.choice(c, 1000, replace=False); J.append(c); T.append(np.full(1000, P(o)))
j, t = np.concatenate(J), np.concatenate(T); F = build(D.X, j, t, D.last, D.ended, .75, 0, flat); s = M.batch(M.codes({k: np.where(np.isnan(F[k]), M.J['mean'][k], F[k]) for k in M.J['traits']}), F['b']); act = F['m'] * F['b']; md = np.median(s, 1); fac = np.ones((len(j), 24))
for o in np.unique(t):
    k = t == o; r = np.where(F['seen'][k], np.log(np.clip(act[k], 1, None) / np.clip(md[k], 1, None)), np.nan); fac[k] = np.exp(np.nanmedian(r, 0))
print('common factor, average months 1-12 and 13-24:', fac[:, :12].mean().round(3), fac[:, 12:].mean().round(3)); one = np.ones(len(j), bool); score(s, act, F['seen'], F['L'], F['b'], F['prev'], 'file as it is', full=one); score(s * fac[:, None, :], act, F['seen'], F['L'], F['b'], F['prev'], 'file x common factor (hindsight)', full=one)
