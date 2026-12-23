"""Other panels to the same shape (months x business, months counted from Jan-2007): Taiwan listed companies, Oregon stores, New York car-service companies."""
import sys, glob, re, io, csv, numpy as np, pandas as pd
R = sys.argv[1]; IX = pd.period_range('2007-01', '2026-11', freq='M')
def close(W, lastgood, name, extra=None):
    W = W.reindex(IX[IX <= lastgood]).astype(float); A = W.values; pos = A > 0; k = pos.sum(0) >= 12; W = W.loc[:, k]; A = W.values; pos = A > 0; T = len(A)
    first = pos.argmax(0); last = T - 1 - pos[::-1].argmax(0); t = np.arange(T)[:, None]; A = np.where((t >= first) & (t <= last), A, np.nan)
    r = np.random.default_rng(99).permutation(A.shape[1]); I = pd.DataFrame({'id': np.arange(1, len(r) + 1), 'first': first[r], 'last': last[r], 'ended': (last <= T - 7)[r]})
    if extra is not None: I['sector'] = extra.reindex(W.columns).values[r]
    np.savez_compressed(f'{R}/crudo/m_{name}.npz', X=A[:, r].astype('float64')); I.to_parquet(f'{R}/crudo/i_{name}.parquet'); npos = pos.sum(0)
    print(name, 'series', len(I), 'with 36+ months', (npos >= 36).sum(), 'ended', I.ended.sum(), 'months', IX[first.min()], '->', IX[last.max()], 'median size', np.nanmedian(np.nanmedian(np.where(pos, A, np.nan), 0)).round(0)); return I
O = pd.read_csv(R + '/crudo/oregon.csv'); O['m'] = pd.to_datetime(O.date).dt.to_period('M'); print('Oregon months', O.m.min(), O.m.max(), O.groupby('m').size().tail(4).to_dict())
W = O.pivot_table(index='m', columns='id', values='total_sales', aggfunc='sum'); close(W, O.m.max(), 'oregon')
N = pd.read_csv(R + '/crudo/nyc.csv'); print('NYC sample', N.shape, N.isna().sum().to_dict()); N['m'] = pd.PeriodIndex.from_fields(year=N.year, month=N.month, freq='M'); print(N.groupby('m').size().tail(4).to_dict())
W = N.pivot_table(index='m', columns='id', values='trips', aggfunc='sum'); W = W.where(W > 0); close(W, N.m.max(), 'nyc')
rows = []; bad = 0
for f in sorted(glob.glob(R + '/crudo/tw_*_*_*.csv')):
    mk, y, k = re.search(r'tw_(sii|otc)_(\d+)_(\d+)', f).groups(); d = pd.read_csv(f, encoding='utf-8-sig', dtype=str)
    if d.shape[1] < 8: bad += 1; continue
    d.columns = list(range(d.shape[1])); rows.append(pd.DataFrame({'id': d[2].str.strip(), 'sec': d[4].str.strip(), 'm': pd.Period(f'{int(y) + 1911}-{int(k):02d}', 'M'), 'v': pd.to_numeric(d[5].str.replace(',', ''), errors='coerce')}))
Z = pd.concat(rows); print('Taiwan rows', len(Z), 'bad files', bad, 'companies', Z.id.nunique(), 'negatives', (Z.v < 0).sum()); Z['v'] = Z.v.clip(lower=0)
W = Z.groupby(['m', 'id']).v.max().unstack(); sec = Z.sort_values('m').groupby('id').sec.last(); print(sec.value_counts().to_dict())
close(W, Z.m.max(), 'taiwan', sec)
