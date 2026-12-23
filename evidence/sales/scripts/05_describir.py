"""Description of the Texas panel: seasonality, falls, common and own part, size and age."""
import sys, numpy as np, pandas as pd
R = sys.argv[1]; X = np.load(R + '/crudo/matriz.npz')['X'].astype(float); I = pd.read_parquet(R + '/crudo/info.parquet'); T, N = X.shape
per = pd.period_range('2007-01', periods=T, freq='M'); yr = per.year.values; mo = per.month.values
# analysis rows: active the year before (average of the 12 months before of 2,000 dollars or more)
def roll(A, k): c = np.cumsum(np.vstack([np.zeros((1, A.shape[1])), np.nan_to_num(A)]), 0); out = np.full_like(A, np.nan); out[k - 1:] = c[k:] - c[:-k]; return out
R12 = roll(X, 12); n12 = roll((~np.isnan(X)).astype(float), 12); R12[n12 < 12] = np.nan
lag = lambda A, k: np.vstack([np.full((k, A.shape[1]), np.nan), A[:-k]])
P12 = lag(R12, 12); L12 = lag(X, 12)
print('== 1 Falls of a month against the same month of the year before (business with 2,000 dollars a month or more the year before)')
ok = (P12 >= 24000) & (L12 > 0) & ~np.isnan(X); ch = np.where(ok, X / np.where(ok, L12, 1) - 1, np.nan)
def line(mask, nm): c = ch[mask & ok]; print(f'{nm:28s} n={len(c):8d} | fall >20 % {100*(c<-.2).mean():5.1f} | >30 % {100*(c<-.3).mean():5.1f} | >50 % {100*(c<-.5).mean():5.1f} | median change {100*np.median(c):5.1f} %')
Y = np.repeat(yr[:, None], N, 1)
line(ok, 'all'); line(ok & (Y != 2020) & (Y != 2021), 'without 2020-21')
for y in range(2009, 2027): line(Y == y, str(y))
print('== 2 Falls of a whole year against the year before (sum of 12 months, December to December; Oct-2026 left out)')
Dec = mo == 12; okA = (P12 >= 24000) & ~np.isnan(R12) & Dec[:, None]; ca = np.where(okA, R12 / np.where(okA, P12, 1) - 1, np.nan)
def lineA(mask, nm): c = ca[mask & okA]; print(f'{nm:28s} n={len(c):7d} | fall >20 % {100*(c<-.2).mean():5.1f} | >30 % {100*(c<-.3).mean():5.1f} | >50 % {100*(c<-.5).mean():5.1f} | median {100*np.median(c):5.1f} % | p5 {100*np.quantile(c,.05):5.1f} % p95 {100*np.quantile(c,.95):5.1f} %')
lineA(okA, 'all'); lineA(okA & (Y != 2020) & (Y != 2021), 'without 2020-21')
for y in (2009, 2010, 2015, 2019, 2020, 2021, 2023, 2024, 2025): lineA(Y == y, str(y))
print('  by size the year before (dollars a month), without 2020-21'); base = okA & (Y != 2020) & (Y != 2021)
for a, b in ((2e3, 5e3), (5e3, 1e4), (1e4, 2.5e4), (2.5e4, 5e4), (5e4, 1e5), (1e5, 1e9)): lineA(base & (P12 >= 12*a) & (P12 < 12*b), f'{a:.0f} to {b:.0f}')
print('  by age (years since the state holds it responsible), without 2020-21'); age = (np.arange(T)[:, None] - I.begin.values[None, :]) / 12
for a, b in ((0, 3), (3, 5), (5, 10), (10, 20), (20, 80)): lineA(base & (age >= a) & (age < b), f'{a} to {b} years')
print('== 3 Seasonality: month against the average of its own calendar year (businesses with the 12 months; 2020 and 2021 out)')
S = []
for y in range(2007, 2026):
    if y in (2020, 2021): continue
    B = X[yr == y]; g = (~np.isnan(B)).all(0) & (np.nan_to_num(B).mean(0) >= 2000); S.append(B[:, g] / B[:, g].mean(0))
S = np.hstack(S); print('typical month (median of businesses, %):', (100 * np.median(S, 1)).round(0).astype(int).tolist()); amp = S.max(0) / S.mean(0) - S.min(0) / S.mean(0)
print('weakest month against own average: median', round(100 * np.median(S.min(0))), '% ; strongest', round(100 * np.median(S.max(0))), '% ; n business-years', S.shape[1])
print('== 4 Length and depth of falls: spells with the 3-month average under 80 % (and 70 %) of the same 3 months one year before the spell starts')
Q = roll(X, 3) / 3; Q[roll((~np.isnan(X)).astype(float), 3) < 3] = np.nan
last = I['last'].values
for lim in (.8, .7, .5):
    res = []
    for era, a, b in (('starts 2009-2018', 24, 143), ('starts Mar to May 2020', 158, 160), ('starts 2022-2024', 180, 215)):
        dur = []; dep = []; end = []
        for j in range(N):
            t = a
            while t <= b:
                if P12[t, j] >= 24000 and Q[t - 12, j] > 0 and Q[t, j] < lim * Q[t - 12, j]:
                    s = t; deep = 1.0; out = None
                    ref = Q[s - 12:s, j]                                           # last year before the spell, repeated
                    while t < T and t <= s + 60:
                        if np.isnan(Q[t, j]): out = 'closed' if I.ended[j] else 'open'; break
                        r = Q[t, j] / ref[(t - s) % 12] if ref[(t - s) % 12] > 0 else 1; deep = min(deep, r)
                        if r >= lim: out = 'back'; break
                        t += 1
                    if out is None: out = 'long'
                    dur.append(t - s); dep.append(1 - deep); end.append(out)
                t += 1
        dur = np.array(dur); end = np.array(end); dep = np.array(dep)
        print(f'under {int(100*lim)} %, {era}: n={len(dur)} | length median {np.median(dur):.0f} months, p75 {np.quantile(dur,.75):.0f}, p90 {np.quantile(dur,.9):.0f} | deepest point median -{100*np.median(dep):.0f} % | back over the line {100*(end=="back").mean():.0f} %, sales ended first {100*(end=="closed").mean():.0f} %, longer than 60 months or still going {100*np.isin(end,["long","open"]).mean():.0f} %')
print('== 5 Common part and own part of the yearly change (log of month over same month of year before, clipped to -3..3)')
lc = np.where(ok & (X > 0), np.log(np.where(ok & (X > 0), X, 1) / np.where(ok, L12, 1)), np.nan); lc = np.where(ok & (X == 0), -3, np.clip(lc, -3, 3))
def share(mask, nm):
    Z = np.where(mask[:, None], lc, np.nan); k = (~np.isnan(Z)).sum(1) > 200; Z = Z[k]; cm = np.nanmean(Z, 1, keepdims=True); n = (~np.isnan(Z)).sum(1, keepdims=True); tot = np.nanvar(Z); com = np.nansum(n * (cm - np.nanmean(Z)) ** 2) / n.sum()
    print(f'{nm:18s} variance {tot:.3f} | common to all {100*com/tot:.1f} % | own {100-100*com/tot:.1f} %')
share((yr >= 2008), 'all years'); share((yr >= 2008) & (yr != 2020) & (yr != 2021), 'without 2020-21'); share(yr == 2020, '2020'); share((yr >= 2020) & (yr <= 2021), '2020-21')
tot = np.nansum(np.where(np.isnan(X), 0, X), 1); print('total of the panel by month in 2020 against 2019 (%), businesses with both:', [int(round(100 * np.nansum(np.where(~np.isnan(X[t]) & ~np.isnan(X[t-12]), X[t], 0)) / np.nansum(np.where(~np.isnan(X[t]) & ~np.isnan(X[t-12]), X[t-12], 0)))) for t in range(156, 168)])
c20 = ch[159]; c20 = c20[~np.isnan(c20)]; print('April 2020: share with zero sales', round(100 * (c20 <= -1).mean()), '% ; share over 90 % of the year before', round(100 * (c20 > -.1).mean()), '%')
print('== 6 Survival, all businesses first seen selling from Jul-2007 on (panel of any length)')
J = pd.read_parquet(R + '/crudo/info_todos.parquet'); J = J[J.start_seen & (J.median_sales >= 2000)]
for nm, evt in (('any end', J.ended), ('closing without a transfer', J.ended & ~J.transfer)):
    d = (J['last'] - J['first'] + 1).values; e = evt.values; surv = 1.0; out = {}
    for m in range(1, 181):
        risk = (d >= m).sum(); surv *= 1 - (e & (d == m)).sum() / max(risk, 1)
        if m in (12, 24, 36, 60, 120, 180): out[m // 12] = round(100 * (1 - surv), 1)
    print(f'{nm}: gone after years {out} (% , Kaplan-Meier, n={len(J)})')
