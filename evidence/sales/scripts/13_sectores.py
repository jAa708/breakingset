"""Sector table from official monthly series, not adjusted for season: shape of the year, common falls of 2009 and 2020. Eurostat (turnover, 28 countries) and US Census (retail and food services)."""
import sys, json, re, numpy as np, pandas as pd
R = sys.argv[1]; rows = []
def feats(s):
    """s: Series by month (period index). Returns shape, yearly changes, worst quarter of 2020 and of 2008-10 against the year before"""
    s = s.dropna(); s = s[s > 0]; y = s.groupby(s.index.year); full = y.count() == 12; an = y.sum()[full]; sh = []
    for yy in an.index:
        if yy in (2020, 2021): continue
        z = s[s.index.year == yy]; sh.append(z.values / z.mean())
    if len(sh) < 5: return None
    ch = an.pct_change(); ch = ch[[i - 1 in an.index for i in an.index]]; q = s.rolling(3).sum(); yq = q / q.shift(12) - 1
    w = lambda a, b: yq[(yq.index >= a) & (yq.index <= b)].min() if ((yq.index >= a) & (yq.index <= b)).any() else np.nan
    nor = ch[[i not in (2009, 2020, 2021) for i in ch.index]]
    return dict(shape=np.median(sh, 0), y2009=ch.get(2009, np.nan), y2020=ch.get(2020, np.nan), q2020=w('2020-03', '2021-02'), q2009=w('2008-09', '2010-06'), worst_normal_year=nor.min(), n=len(an), first=str(s.index[0]), last=str(s.index[-1]))
def eurostat(name):
    J = json.load(open(f'{R}/crudo/{name}.json', encoding='utf-8')); ids, size = J['id'], J['size']; cat = {d: sorted(J['dimension'][d]['category']['index'], key=J['dimension'][d]['category']['index'].get) for d in ids}; lab = J['dimension']['nace_r2']['category']['label']
    print(name, J['updated'], {d: len(cat[d]) for d in ids}, [k for d in ids if d.startswith('indic') for k in cat[d]]); k = np.array([int(a) for a in J['value']]); v = np.array(list(J['value'].values()), float); ix = np.unravel_index(k, size); D = pd.DataFrame({d: np.array(cat[d])[ix[i]] for i, d in enumerate(ids)}); D['v'] = v
    ind = [d for d in ids if d.startswith('indic')][0]; D = D[D[ind].str.contains('TUR|TOVT|TOTV', regex=True)] if D[ind].str.contains('TUR|TOVT|TOTV', regex=True).any() else D
    print('   indicator used', D[ind].unique()); return D, lab
out = {}
for nm in ('sts_setu_m', 'sts_trtu_m'):
    D, lab = eurostat(nm)
    for n, g in D.groupby('nace_r2'):
        F = []
        for geo, h in g.groupby('geo'):
            s = pd.Series(h.v.values, index=pd.PeriodIndex(h.time.values, freq='M')).sort_index(); s = s[~s.index.duplicated()]; s = s.reindex(pd.period_range(s.index[0], s.index[-1], freq='M')); f = feats(s)
            if f: F.append(f)
        if len(F) >= 8:
            m = lambda k: float(np.nanmedian([f[k] for f in F])); sh = np.median([f['shape'] for f in F], 0); out[n] = dict(label=lab[n], source='Eurostat ' + nm, countries=len(F), shape=(sh / sh.mean()).round(3).tolist(), year_2009=round(m('y2009'), 3), year_2020=round(m('y2020'), 3), worst_quarter_2020=round(m('q2020'), 3), worst_quarter_2020_hardest_quarter_of_countries=round(float(np.nanquantile([f['q2020'] for f in F], .25)), 3), worst_quarter_2009=round(m('q2009'), 3))
for k, v in out.items(): print(k, v['label'][:60], v['countries'], '| 2009', v['year_2009'], '2020', v['year_2020'], 'worst quarter', v['worst_quarter_2020'], '| shape', v['shape'])
x = pd.ExcelFile(R + '/crudo/census.xlsx'); S = {}
for sh in x.sheet_names:
    if not re.fullmatch(r'\d{4}', sh): continue
    d = x.parse(sh, header=None); y = int(sh); hd = [i for i in range(10) if str(d.iat[i, 2]).startswith('Jan')][0]; months = [c for c in range(2, d.shape[1]) if re.match(r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s*\d{4}', str(d.iat[hd, c]).strip())]
    for i in range(len(d)):
        a, b = str(d.iat[i, 0]).strip(), str(d.iat[i, 1]).strip()
        if b.upper().startswith('ADJUSTED'): break
        if b and b != 'nan' and i > 5:
            for m in range(len(months)):
                val = pd.to_numeric(d.iat[i, months[m]], errors='coerce')
                if val == val: S.setdefault((a, b.split('(')[0].strip()), {})[pd.Period(f'{y}-{m+1:02d}', 'M')] = float(val)
us = {}
for (a, b), z in S.items():
    f = feats(pd.Series(z).sort_index())
    if f and a not in ('nan', ''): us[a] = dict(label=b, source='US Census monthly retail', shape=(f['shape'] / f['shape'].mean()).round(3).tolist(), year_2009=round(float(f['y2009']), 3), year_2020=round(float(f['y2020']), 3), worst_quarter_2020=round(float(f['q2020']), 3), worst_quarter_2009=round(float(f['q2009']), 3), first=f['first'], last=f['last'])
print('US series', len(us))
for k, v in us.items(): print(k, v['label'][:60], v['first'], v['last'], '| 2009', v['year_2009'], '2020', v['year_2020'], 'worst quarter', v['worst_quarter_2020'], '| shape', v['shape'])
json.dump({'eurostat': out, 'us': us}, open(R + '/sectores.json', 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
