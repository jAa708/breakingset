"""20 test cases, all with invented companies and fixed random numbers. Expected output from the Python reference."""
import sys, json, numpy as np
from ref import Model
R = sys.argv[1]; M = Model(R + '/modelo_ventas.json'); S = json.load(open(R + '/sectores.json', encoding='utf-8')); r = np.random.default_rng(2026); cases = []
sh = {None: None, 'I56 Eurostat': S['eurostat']['I56']['shape'], 'J62 Eurostat': S['eurostat']['J62']['shape'], '45112 US Census': S['us']['45112']['shape'], 'I55 Eurostat': S['eurostat']['I55']['shape'], 'G4791 Eurostat': S['eurostat']['G4791']['shape']}
def hist(n, lvl, noise, trend, shape, month):
    k = (month - 1 - np.arange(n)[::-1]) % 12; z = np.array(shape or [1] * 12)[k]; return (lvl * z * np.exp(trend * (np.arange(n) - n + 1) / 12 + r.normal(0, noise, n))).round(0).tolist()
spec = [('restaurant, 36 months', 36, 48000, .08, 0, 'I56 Eurostat', 12, None), ('restaurant falling 25 % a year', 36, 48000, .08, -.29, 'I56 Eurostat', 6, None), ('software, growing', 24, 90000, .12, .3, 'J62 Eurostat', 9, None), ('toy shop', 36, 25000, .1, 0, '45112 US Census', 1, None),
        ('hotel', 24, 140000, .1, .05, 'I55 Eurostat', 3, None), ('online shop, 12 months only', 12, 30000, .2, .1, 'G4791 Eurostat', 11, None), ('12 months, flat, no shape', 12, 10000, .03, 0, None, 7, None), ('very bumpy projects', 36, 80000, .7, 0, None, 5, None),
        ('very calm subscription', 36, 60000, .01, .02, None, 12, None), ('one month unknown', 24, 52000, .1, 0, None, 4, 'null'), ('two months closed', 24, 33000, .1, 0, None, 10, 'zero'), ('18 months: too short for the year before', 18, 21000, .15, 0, None, 2, None),
        ('collapse in the last quarter', 24, 45000, .08, 0, None, 8, 'collapse'), ('boom in the last quarter', 24, 45000, .08, 0, None, 8, 'boom'), ('crisis from month 1, places where people gather', 36, 48000, .08, 0, 'I56 Eurostat', 12, ('c', 1, 0)), ('crisis from month 7, makers and traders', 24, 300000, .12, 0, None, 12, ('c', 7, 1)),
        ('crisis from month 24', 24, 70000, .1, 0, None, 5, ('c', 24, 0)), ('crisis from month 4, transport of people', 24, 15000, .2, 0, None, 3, ('c', 4, 2)), ('preset bumpy, flat year', 12, 20000, 0, 0, None, 12, 'preset'), ('tiny company', 24, 90, .3, 0, None, 6, None)]
for i, (nm, n, lvl, noi, tr, s, mo, x) in enumerate(spec, 1):
    h = hist(n, lvl, noi, tr, sh[s], mo)
    if x == 'null': h[-5] = None
    if x == 'zero': h[-6] = h[-7] = 0
    if x == 'collapse': h[-3:] = [round(v * .35) for v in h[-3:]]
    if x == 'boom': h[-3:] = [round(v * 2.2) for v in h[-3:]]
    if x == 'preset': h = [20000.0] * 12
    u = r.random(3).round(6).tolist(); cr = dict(start=x[1], source=x[2], u=r.random(3).round(6).tolist()) if isinstance(x, tuple) else None; g = M.J['presets']['bumpy'] if x == 'preset' else None
    o = M.simulate(h, mo, u, sh[s], cr, g); K = len(o['near']); al = M.simulate(h, mo, (np.arange(K) + .5) / K, sh[s], None, g)['paths'][:, :12].sum(1)
    cases.append(dict(id=i, name=nm, input=dict(history=h, month=mo, shape=sh[s], u=u, crisis=cr, traitsGiven=g), expected=dict(traits={k: round(float(o["traits"][k]), 12) for k in ('L', 'gr', 'g3', 'v24')}, codes=o['codes'].tolist(), first_neighbours=o['near'][:5].tolist(), last_neighbour=int(o['near'][-1]), base=o['base'][:12].round(9).tolist(), paths=o["paths"].round(9).tolist(), year_total_all_neighbours=dict(min=round(float(al.min()), 9), mean=round(float(al.mean()), 9), max=round(float(al.max()), 9)))))
json.dump(dict(model='modelo_ventas.json 1.0', note='Invented companies. year_total_all_neighbours = sales of months 1 to 12 using each of the k neighbours once, without the crisis.', tolerance='1e-6 of the value', cases=cases), open(R + '/casos_prueba.json', 'w', encoding='utf-8'), indent=1)
for c in cases: e = c['expected']; print(c['id'], c['name'][:44].ljust(44), 'v24', round(e['traits']['v24'], 3), e['codes'], 'year mean / last year', round(e['year_total_all_neighbours']['mean'] / e['traits']['L'] / 12, 2))
