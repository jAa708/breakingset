"""Clean panel: business (taxpayer at an address), month, sales. No names, no addresses in the output; the id is a random number."""
import sys, glob, re, numpy as np, pandas as pd
R = sys.argv[1]; LAST = pd.Period('2026-10', 'M')
D = pd.concat([pd.read_parquet(f, columns=['tp', 'loc', 'd', 'total', 'cover']) for f in sorted(glob.glob(R + '/crudo/f_*.parquet'))], ignore_index=True)
D['m'] = D.d.dt.to_period('M'); D = D[D.m <= LAST]; D['key'] = D.tp + '_' + D['loc']
L = pd.read_parquet(R + '/crudo/lugares.parquet'); L['key'] = L.tp + '_' + L['loc']; L['n'] = L.n.astype(int)
L['a'] = (L.addr.fillna('').str.upper().str.replace(r'[^A-Z0-9 ]', ' ', regex=True).str.replace(r'\b(STE|SUITE|UNIT|BLDG|NO|STREET|ST|AVENUE|AVE|ROAD|RD|DRIVE|DR|BLVD|BOULEVARD|HWY|HIGHWAY|LN|LANE|PKWY|PARKWAY)\b', ' ', regex=True).str.replace(r'\s+', ' ', regex=True).str.strip()) + '|' + L.zip.fillna('').str[:5]
L['ini'] = pd.to_datetime(L.ini, errors='coerce')
b = L.sort_values('n').groupby('key').agg(a=('a', 'last'), ini=('ini', 'min'))
D = D.join(b, on='key'); D['biz'] = D.tp + '#' + D.a
ini = D.groupby('biz').ini.min(); addr = D.groupby('biz').a.first(); tp = D.groupby('biz').tp.first()
W = D.groupby(['m', 'biz']).total.sum().unstack().sort_index()
W = W.reindex(pd.period_range('2007-01', LAST, freq='M')).astype('float32')
A = W.values; pos = A > 0; has = pos.any(0); W = W.loc[:, has]; A = W.values; pos = A > 0
first = pos.argmax(0); last = len(A) - 1 - pos[::-1].argmax(0); npos = pos.sum(0); span = last - first + 1
t = np.arange(len(A))[:, None]; inside = (t >= first) & (t <= last)
print('businesses with any sales', A.shape[1], '| months inside life', inside.sum(), '| missing rows inside', round(100 * (inside & np.isnan(A)).sum() / inside.sum(), 2), '% | zero inside', round(100 * (inside & (A == 0)).sum() / inside.sum(), 2), '%')
N = len(A); ended = last <= N - 1 - 6
info = pd.DataFrame({'biz': W.columns, 'first': first, 'last': last, 'npos': npos, 'ended': ended, 'a': addr[W.columns].values, 'tp': tp[W.columns].values, 'ini': ini[W.columns].values})
# another taxpayer starts at the same address around the end
g = {k: v for k, v in info.groupby('a')[['first', 'tp']]}
def transf(r):
    if not r.ended: return False
    q = g[r.a]; q = q[q.tp != r.tp]
    return bool(((q['first'] >= r['last'] - 3) & (q['first'] <= r['last'] + 6)).any())
info['transfer'] = info.apply(transf, axis=1)
info['start_seen'] = info['first'] >= 6
im = pd.to_datetime(info.ini); info['begin'] = np.minimum(np.where(im.notna(), (im.dt.year - 2007) * 12 + im.dt.month - 1, 9999), info['first'])
med = np.nanmedian(np.where(pos, A, np.nan), 0); info['median_sales'] = med
rng = np.random.default_rng(20261223); info['id'] = rng.permutation(len(info)) + 1
grp = pd.factorize(info.tp)[0]; gid = rng.permutation(grp.max() + 1); info['group'] = gid[grp] + 1       # taxpayer, anonymous
info['test'] = np.random.default_rng(7).random(grp.max() + 1)[grp] < 0.30
q = info[(info.npos >= 36)]
print('with 36 months or more of sales', len(q), '| ended', q.ended.sum(), 'of which transfers', q.transfer.sum(), '| start seen', q.start_seen.sum())
print('all: ended', info.ended.sum(), 'transfers', info.transfer.sum(), '| test share', info.test.mean().round(3))
print('median monthly sales, quantiles', np.nanquantile(q.median_sales, [.05, .25, .5, .75, .95]).round(0))
gaps = inside & ~pos; gl = []                                   # longest run without sales inside life, 36+ businesses
for j in np.where(npos >= 36)[0]:
    x = gaps[first[j]:last[j] + 1, j]
    if x.any(): d = np.diff(np.r_[0, x.astype(int), 0]); gl.append((np.where(d == -1)[0] - np.where(d == 1)[0]).max())
gl = np.array(gl); print('of them, with some month without sales', len(gl), '| with a gap of 6 months or more and back', (gl >= 6).sum())
keep = info.npos.values >= 36; I = info[keep].reset_index(drop=True); X = np.where(inside, np.nan_to_num(A, nan=np.nan), np.nan)[:, keep]
np.savez_compressed(R + '/crudo/matriz.npz', X=X.astype('float32')); I.drop(columns=['biz', 'a', 'tp', 'ini']).to_parquet(R + '/crudo/info.parquet')
allw = np.where(inside, A, np.nan).astype('float32'); np.savez_compressed(R + '/crudo/matriz_todos.npz', X=allw); info.drop(columns=['biz', 'a', 'tp', 'ini']).to_parquet(R + '/crudo/info_todos.parquet')
mm, jj = np.where(~np.isnan(X)); P = pd.DataFrame({'id': I.id.values[jj].astype('int32'), 'month': (np.array([str(p) for p in W.index]))[mm], 'sales': X[mm, jj].astype('int32')})
P = P.sort_values(['id', 'month']); P['month'] = P.month.astype('category'); P.to_parquet(R + '/panel.parquet', compression='zstd', index=False)
S = pd.DataFrame({'id': I.id, 'group': I.group, 'first_month': [str(W.index[k]) for k in I['first']], 'last_month': [str(W.index[k]) for k in I['last']], 'months_with_sales': I.npos, 'start_seen': I.start_seen, 'status': np.where(~I.ended, 'open', np.where(I.transfer, 'transfer', 'closed')), 'test': I.test, 'median_sales_usd': I.median_sales.round(0).astype(int), 'age_months_at_first': (I['first'] - I.begin)})
S.sort_values('id').to_csv(R + '/businesses.csv', index=False)
print('panel', len(P), 'rows,', S.status.value_counts().to_dict())
