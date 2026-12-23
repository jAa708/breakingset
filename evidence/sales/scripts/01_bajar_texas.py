"""Download Texas mixed beverage gross receipts (facts by month and the table of places), without names. Open interface, no key."""
import concurrent.futures as cf, io, sys, time, urllib.parse, urllib.request, pathlib
import pandas as pd
OUT = pathlib.Path(sys.argv[1]) / 'crudo'; OUT.mkdir(exist_ok=True, parents=True)
URL = 'https://data.texas.gov/resource/naix-2893.csv?'
def get(q, tries=4):
    for k in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(URL + urllib.parse.urlencode(q), headers={'User-Agent': 'research-client/1.0'}), timeout=240)
            return r.read()
        except Exception as e:
            err = e; time.sleep(5 * (k + 1))
    raise err
def quarter(yq):
    y, q = yq; f = OUT / f'f_{y}_{q}.parquet'
    if f.exists(): return pd.read_parquet(f, columns=['total']).shape[0], 0
    m1 = 3 * q - 2; nxt = f'{y + (q == 4)}-{(m1 + 2) % 12 + 1:02d}-01T00:00:00'
    b = get({'$select': 'taxpayer_number as tp,location_number as loc,tabc_permit_number as permit,obligation_end_date_yyyymmdd as d,liquor_receipts as liq,wine_receipts as wine,beer_receipts as beer,cover_charge_receipts as cover,total_receipts as total',
             '$where': f"obligation_end_date_yyyymmdd >= '{y}-{m1:02d}-01T00:00:00' and obligation_end_date_yyyymmdd < '{nxt}'", '$order': ':id', '$limit': 400000})
    d = pd.read_csv(io.BytesIO(b), dtype={'tp': str, 'loc': str, 'permit': str}); d['d'] = pd.to_datetime(d.d)
    d.to_parquet(f); return len(d), len(b)
t = time.time()
jobs = [(y, q) for y in range(2007, 2027) for q in (1, 2, 3, 4)]
with cf.ThreadPoolExecutor(5) as ex: res = list(ex.map(quarter, jobs))
print('rows', sum(r[0] for r in res), 'MB', round(sum(r[1] for r in res) / 1e6), 's', round(time.time() - t))
f = OUT / 'lugares.parquet'
if not f.exists():
    b = get({'$select': 'taxpayer_number as tp,location_number as loc,tabc_permit_number as permit,location_address as addr,location_city as city,location_zip as zip,location_county as county,responsibility_begin_date_yyyymmdd as ini,responsibility_end_date_yyyymmdd as fin,count(*) as n',
             '$group': 'tp,loc,permit,addr,city,zip,county,ini,fin', '$limit': 1000000})
    d = pd.read_csv(io.BytesIO(b), dtype=str); d.to_parquet(f); print('places', len(d), 'MB', round(len(b) / 1e6))
