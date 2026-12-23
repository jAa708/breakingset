# The rules beside the engine, from the same rebuilt accounts. Higher = riskier.
import numpy as np, pandas as pd
def rulers(a):
    """a: accounts() of rebuild.py."""
    flow = a.NP + a.DEP; costs = (a.S - (a.OP + a.DEP.clip(lower=0))).clip(lower=0) + (a.OP - a.GP).clip(lower=0) + (a.GP - a.NP).clip(lower=0); cash = a.CASH.clip(lower=0); o = pd.DataFrame(index=a.index)
    burn = (cash / (-flow / 12)).where(flow < 0, np.inf); held = cash / (costs / 12).replace(0, np.nan)
    o["months_burn"] = -burn.clip(upper=1e6); o["months_costs"] = -held.fillna(1e3)
    x1, x3, x4 = (a.CA - a.STL) / a.TA, a.OP / a.TA, a.EQ / a.TL.replace(0, np.nan)
    o["altman"] = -(6.56 * x1 + 3.26 * a.BEYOND_CAPITAL / a.TA + 6.72 * x3 + 1.05 * x4)
    f = pd.DataFrame(dict(X1=x1, X2=a.BEYOND_CAPITAL / a.TA, X3=x3, X4=x4, lcash=np.log((cash / a.STL.replace(0, np.nan)).clip(1e-3, 1e3)), mburn=burn.clip(0, 60), lcost=np.log(held.clip(1e-2, 1e3)), flow=flow / a.TA, debt=a.TL / a.TA, finance=(a.OP - a.GP).clip(lower=0) / a.TA, g=np.log(a.GROWTH.clip(.01, 100)).fillna(0), lta=np.log(a.TA)), index=a.index)
    return o, f.replace([np.inf, -np.inf], np.nan)


def regression(train, y, test, size=True):
    """The recipe of the test on listed companies: ratios cut at the 1st and 99th percentile of the training rows, standardised, L2, C = 1."""
    from sklearn.linear_model import LogisticRegression
    c = [k for k in train if size or k != "lta"]; m = train[c].median(); X, Z = train[c].fillna(m), test[c].fillna(m); lo, hi = X.quantile(.01), X.quantile(.99); X, Z = X.clip(lo, hi, axis=1), Z.clip(lo, hi, axis=1); mu, sd = X.mean(), X.std().replace(0, 1)
    return LogisticRegression(C=1, max_iter=2000).fit((X - mu) / sd, y).decision_function((Z - mu) / sd)
