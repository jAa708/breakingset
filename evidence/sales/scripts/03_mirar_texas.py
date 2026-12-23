import sys, glob, pandas as pd, numpy as np
R = sys.argv[1]
D = pd.concat([pd.read_parquet(f) for f in sorted(glob.glob(R + '/crudo/f_*.parquet'))], ignore_index=True)
print(D.shape, D.isna().sum().to_dict()); print(D.total.describe(percentiles=[.01,.05,.1,.25,.5,.75,.9,.99]).round(0).to_dict())
print('zero', (D.total == 0).mean(), 'neg', (D.total < 0).mean())
D['m'] = D.d.dt.to_period('M'); D['key'] = D.tp + '_' + D['loc']
print('duplicates key-month', D.duplicated(['key', 'm']).mean(), 'permit-month', D.duplicated(['permit', 'm']).mean())
print('keys', D.key.nunique(), 'permits', D.permit.nunique())
g = D.groupby('permit').key.nunique(); print('permits with >1 key', (g > 1).mean()); g = D.groupby('key').permit.nunique(); print('keys with >1 permit', (g > 1).mean())
print('rows by month tail', D.groupby('m').size().tail(14).to_dict())
# permit renumbering in 2021?
f = D.groupby('permit').m.min().dt.year.value_counts().sort_index(); print('new permits by year', f.to_dict())
f = D.groupby('key').m.min().dt.year.value_counts().sort_index(); print('new keys by year', f.to_dict())
f = D[D.total > 0].groupby('key').m.max().dt.year.value_counts().sort_index(); print('last positive year of keys', f.to_dict())
print(D.permit.str.extract(r'^([A-Z]+)')[0].value_counts().head(10).to_dict())
