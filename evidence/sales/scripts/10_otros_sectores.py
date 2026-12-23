"""Does the library of Texas bars and restaurants, frozen, serve companies of other sectors and countries? No sector shape is used (flat), as when the visitor does not know it.
Then: a mixed library (Texas + half of the companies of the others) against the same companies never seen."""
import sys, os
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '5'
import warnings; warnings.filterwarnings('ignore')
import io, contextlib
from datos import *; from rivales import *
R = sys.argv[1]; flat = np.ones(12); S = 200; rng = np.random.default_rng(33)
D = Texas(R); X = D.X; tr = ~D.test
def pick(X, ts, per, groups, first, last, floor=2000):
    J, T = [], []
    for t in ts: c = eligible(X, t, first, last, floor=floor); c = c[groups[c]]; c = rng.choice(c, min(per, len(c)), replace=False); J.append(c); T.append(np.full(len(c), t))
    return np.concatenate(J), np.concatenate(T)
jn, tn = pick(X, range(P('2008-12'), P('2018-02') + 1), 270, tr, D.first, D.last); FN = build(X, jn, tn, D.last, D.ended, .75, 0, flat)
ORI = [P(o) for o in ('2022-12', '2023-04', '2023-08', '2023-12', '2024-04', '2024-08')]
sub = lambda F, k: {a: (v[k] if isinstance(v, np.ndarray) else v) for a, v in F.items()}
join = lambda A, B: {a: np.concatenate([A[a], B[a]]) for a in ('gr', 'g3', 'g12', 'v24', 'v12', 'L', 'm', 'b', 'seen', 'prev', 'mon', 'closed')}
def sc(s, F, nm): return score(s, F['m'] * F['b'], F['seen'], F['L'], F['b'], F['prev'], nm, full=np.ones(len(F['L']), bool))
G = {}
for nm, fl in (('taiwan', 2000), ('oregon', 2000), ('nyc', 300)):
    Z = np.load(f'{R}/crudo/m_{nm}.npz')['X']; I = pd.read_parquet(f'{R}/crudo/i_{nm}.parquet'); half = np.random.default_rng(8).random(len(I)) < .5; a, b = I['first'].values, I['last'].values
    ts = [t for t in ORI if t + 24 < Z.shape[0] + 2]; j, t = pick(Z, ts, 1000, half, a, b, fl); F = build(Z, j, t, b, I.ended.values, .75, 0, flat); F['sec'] = I.sector.values[j] if 'sector' in I else np.full(len(j), '')
    t0 = {'taiwan': '2014-12', 'oregon': '2021-12', 'nyc': '2016-12'}[nm]; t1 = {'taiwan': '2018-02', 'oregon': '2022-11', 'nyc': '2018-02'}[nm]
    jd, td = pick(Z, range(P(t0), P(t1) + 1), 260, ~half, a, b, fl); GD = build(Z, jd, td, b, I.ended.values, .75, 0, flat); G[nm] = (F, GD)
    print(f'== {nm}: {len(j)} futures of {len(np.unique(j))} companies never seen; training paths of the others: {len(jd)}')
    sc(m_repeat(GD, F, S), F, 'a  repeat last year + noise (own)'); sc(m_real(FN, F, S), F, 'b  Texas library, frozen'); sc(m_real(GD, F, S, K=min(200, len(jd) // 20)), F, 'b  library of its own source'); sc(m_real(join(FN, GD), F, S), F, 'b  mixed library')
mix = FN
for nm in G: mix = join(mix, G[nm][1])
print('== library with everything, paths', len(mix['L']))
for nm in G: sc(m_real(mix, G[nm][0], S), G[nm][0], f'b  everything -> {nm}')
c = eligible(X, P('2022-12'), D.first, D.last); jt, tt = pick(X, ORI, 1000, D.test, D.first, D.last); FT = build(X, jt, tt, D.last, D.ended, .75, 0, flat); sc(m_real(FN, FT, S), FT, 'Texas -> Texas, flat shape'); sc(m_real(mix, FT, S), FT, 'everything -> Texas, flat shape')
EN = {'電子零組件業':'electronic parts','半導體業':'semiconductors','生技醫療業':'biotech and medical','光電業':'optoelectronics','電腦及週邊設備業':'computers','電機機械':'electrical machinery','其他電子業':'other electronics','其他':'other','通信網路業':'telecom equipment','建材營造':'building and construction','紡織纖維':'textiles','觀光餐旅':'tourism, hotels, restaurants','鋼鐵工業':'steel','資訊服務業':'information services','綠能環保':'green energy, environment','汽車工業':'automotive','化學工業':'chemicals','數位雲端':'digital and cloud','電子通路業':'electronics distribution','居家生活':'home and living','食品工業':'food','航運業':'shipping and transport','金融保險業':'finance and insurance','運動休閒':'sports and leisure','文化創意業':'culture and creative','塑膠工業':'plastics','貿易百貨':'trade and department stores','電器電纜':'cables','油電燃氣業':'oil, gas, power'}
F = G['taiwan'][0]; s = m_real(FN, F, S); sm = m_real(mix, F, S)
print('== Taiwan by sector, exam origins: real share of years down more than 30 %, simulated by Texas and by the mixed library, 80 % band (Texas / mixed), own noise v24 median')
def cells(s, F):
    q = np.quantile(s, [.1, .9], axis=1); y = F['m'] * F['b']; c = ((y >= q[0]) & (y <= q[1]))[F['seen']].mean(); ys = y[:, :12].sum(1) / F['L'] / 12; ss = s[:, :, :12].sum(2) / F['L'][:, None] / 12; return 100 * c, 100 * (ss < .7).mean(), 100 * (ys < .7).mean()
for k, e in EN.items():
    u = F['sec'] == k
    if u.sum() >= 60: a, b, r = cells(s[u], sub(F, u)); a2, b2, _ = cells(sm[u], sub(F, u)); print(f'{e:32s} n={u.sum():4d} real {r:5.1f} | Texas {b:5.1f} mixed {b2:5.1f} | band {a:4.0f} / {a2:4.0f} | v24 {np.nanmedian(F["v24"][u]):.2f}')
