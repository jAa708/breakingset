"""Other open sources: Taiwan listed companies (monthly revenue), Oregon liquor stores, New York car-service bases (trips), US Census retail by kind of business, Eurostat turnover by country and sector."""
import concurrent.futures as cf, io, json, sys, time, urllib.parse, urllib.request, pathlib
import pandas as pd
OUT = pathlib.Path(sys.argv[1]) / 'crudo'; UA = {'User-Agent': 'research-client/1.0'}
def raw(u, tries=3, to=120):
    for k in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=to).read()
        except Exception as e: err = e; time.sleep(3 * (k + 1))
    return err
def save(name, u):
    f = OUT / name
    if f.exists(): return name, f.stat().st_size
    b = raw(u)
    if not isinstance(b, bytes): return name, repr(b)
    f.write_bytes(b); return name, len(b)
soc = lambda host, i, q: f'https://{host}/resource/{i}.csv?' + urllib.parse.urlencode(q)
print(save('oregon.csv', soc('data.oregon.gov', 'gyqr-vac8', {'$select': 'liquor_store_number as id,city,date,consumer_sales,licensee_sales,total_sales', '$limit': 200000})))
print(save('nyc.csv', soc('data.cityofnewyork.us', '2v9c-2k7f', {'$select': 'base_license_number as id,year,month,total_dispatched_trips as trips,unique_dispatched_vehicles as cars', '$limit': 200000})))
print(save('census.xlsx', 'https://www.census.gov/retail/mrts/www/mrtssales92-present.xlsx'))
E = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
for ds in ('sts_setu_m', 'sts_trtu_m'):
    f = OUT / f'{ds}.json'
    geos = ['AT','BE','BG','CY','CZ','DE','DK','EE','EL','ES','FI','FR','HR','HU','IE','IT','LT','LU','LV','MT','NL','NO','PL','PT','RO','SE','SI','SK']
    q = [('format', 'JSON'), ('lang', 'en'), ('s_adj', 'NSA'), ('unit', 'I21'), ('sinceTimePeriod', '2005-01')] + [('geo', g) for g in geos]
    print(save(f'{ds}.json', E + ds + '?' + urllib.parse.urlencode(q)))
def tw(a):
    m, y, k = a; r = save(f'tw_{m}_{y}_{k:02d}.csv', f'https://mopsov.twse.com.tw/nas/t21/{m}/t21sc03_{y}_{k}.csv'); time.sleep(0.25); return r
jobs = [(m, y, k) for m in ('sii', 'otc') for y in range(102, 116) for k in range(1, 13) if (y, k) <= (115, 11)]
with cf.ThreadPoolExecutor(4) as ex: R = list(ex.map(tw, jobs))
print('Taiwan files', len(R), 'ok', sum(isinstance(r[1], int) and r[1] > 5000 for r in R), 'MB', round(sum(r[1] for r in R if isinstance(r[1], int)) / 1e6))
print([r for r in R if not isinstance(r[1], int) or r[1] < 5000][:20])
