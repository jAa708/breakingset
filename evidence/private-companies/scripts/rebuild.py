# From the 64 ratios of «Polish companies bankruptcy» (UCI 365) back to the accounts, and from the accounts to a company of the engine. PLAN.md, sections 3 and 4, explains it.
# The outcome is never read here: `ratios` throws away the last column of every row.
import json, math, os
import numpy as np, pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
S_ = json.load(open(os.path.join(HERE, "..", "..", "..", "data", "sectors.json"), encoding="utf8"))["sectors"]; typ = lambda s, k: S_[s][k]["typical"]
MONEY = 1000.0                                   # the amounts of the set are read as thousands of zlotys (inferred: PLAN.md, section 2)
# Poland, businesses outside finance, 2008 to 2013, Eurostat sbs_na_sca_r2 (B-N_S95_X_K): million euros a year of purchases (V13110) and of personnel (V13310), and employees (V16130)
PURCHASES = [651708.5, 556227.5, 607542.8, 675645.6, 671549.0, 684194.6]; PERSONNEL = [79794.7, 65856.1, 73693.6, 76382.8, 78787.9, 77997.1]; EMPLOYEES = [6882191, 6735302, 6656108, 6662360, 6610043, 6522474]
RATE = [3.5121, 4.3276, 3.9947, 4.1206, 4.1847, 4.1975]   # zlotys for a euro, yearly average, ECB
WAGES = sum(PERSONNEL) / (sum(PURCHASES) + sum(PERSONNEL)); JOB = float(np.mean([p * 1e6 / n * r for p, n, r in zip(PERSONNEL, EMPLOYEES, RATE)]))
def shares(sectors, wages=None):
    """Parts of the running costs: goods that move with sales, wages, rent, others. The proportions of data/sectors.json; wages apart when they are known."""
    m = {k: sum(typ(s, k) for s in sectors) / len(sectors) for k in ("inputs", "payroll", "owner", "rent", "other", "other_variable_part")}; w = m["payroll"] + m["owner"]; rest = m["inputs"] + m["rent"] + m["other"]
    w = w / (w + rest) if wages is None else wages; return dict(goods=(1 - w) * m["inputs"] / rest, wages=w, rent=(1 - w) * m["rent"] / rest, other=(1 - w) * m["other"] / rest, moves=m["other_variable_part"])
SPLITS = dict(poland=shares(["manufacturing", "retail", "construction"], WAGES), factory=shares(["manufacturing"]), services=shares(["professional services"]))


def ratios(path):
    rows = open(path, encoding="ascii").read().split("@data")[1].strip().splitlines()
    return pd.DataFrame([[np.nan if v == "?" else float(v) for v in l.split(",")[:64]] for l in rows], columns=[f"X{i}" for i in range(1, 65)])


def accounts(d):
    """Only identities. TA total assets, STL short-term liabilities, S net sales, OP operating result, GP result before tax, NP after tax, DEP depreciation... in thousands of zlotys."""
    log, wc = 10 ** d.X29, d.X55 / d.X3; a = pd.DataFrame(index=d.index)
    a["TA"] = np.where((wc / log - 1).abs() < 3e-4, wc, log); a["STL"] = d.X51 * a.TA; a["TL"] = d.X2 * a.TA; a["CA"] = d.X4 * a.STL; a["EQ"] = d.X10 * a.TA; a["LTL"] = (d.X38 - d.X10) * a.TA
    s = d.X63 * a.STL; a["S"] = s.where(s.notna() & (a.STL > 0), d.X64 * (a.TA - a.CA)).fillna(d.X36 * a.TA)
    a["INV"] = d.X20 * a.S / 365; a["REC"] = d.X44 * a.S / 365; a["LIQUID"] = d.X40 * a.STL          # cash, short-term investments and what is paid in advance
    a["CASH"] = a.TL - d.X30 * a.S                                                                   # X30 = (total liabilities - cash) / sales: the only ratio with cash alone
    a["GP"] = d.X18 * a.TA; a["NP"] = d.X1 * a.TA; a["OP"] = d.X22 * a.TA; a["DEP"] = d.X26 * a.TL - a.NP; a["TOTAL_COSTS"] = a.STL / d.X52; a["GROWTH"] = d.X21; a["BEYOND_CAPITAL"] = d.X25 * a.TA
    return a.replace([np.inf, -np.inf], np.nan)


NEEDED = ["TA", "STL", "TL", "CA", "S", "INV", "REC", "CASH", "GP", "NP", "OP", "DEP"]
def company(a, split="poland", name="x"):
    """a: one row of accounts() as a dict. Returns company, context and notes, or None with the reason when a needed amount is missing or impossible."""
    miss = [k for k in NEEDED if not (isinstance(a[k], (int, float)) and math.isfinite(a[k]))]
    if miss: return None, None, dict(out="missing " + ", ".join(miss))
    slack = 2e-3 * a["TA"]
    if a["S"] <= 0: return None, None, dict(out="no sales")
    if a["CASH"] < -slack or a["CASH"] > max(0.0, a["CA"]) + slack: return None, None, dict(out="cash under zero or above current assets")
    n, p = {}, SPLITS[split]; sales = a["S"]; cash = min(max(0.0, a["CASH"]), max(0.0, a["CA"])); dep = max(0.0, a["DEP"])
    running = sales - (a["OP"] + dep)                                   # what running the company takes in money: sales less the operating result, depreciation apart
    n["no_costs"] = running <= 0; running = max(0.0, running)
    goods = running * p["goods"]; wages, rent, other = (running * p[k] for k in ("wages", "rent", "other"))
    n["goods_cut"] = goods > sales
    if goods > sales: spare = goods - sales; goods = sales; t = wages + rent + other; wages, rent, other = (x + spare * x / t for x in (wages, rent, other))
    variable = max(0.0, min(p["moves"] * other / sales, 1 - goods / sales)); fixed = other - variable * sales
    finance = max(0.0, a["OP"] - a["GP"]); tax = max(0.0, a["GP"] - a["NP"]); bought = goods + rent + other
    day = lambda v: int(math.floor(min(365.0, max(0.0, v)) + 0.5)); collect, pay, stock = 365 * a["REC"] / sales, 365 * a["STL"] / bought if bought else 0.0, 365 * a["INV"] / goods if goods else 0.0
    for k, v in (("collect", collect), ("pay", pay), ("stock", stock)): n[k + "_cut"] = v > 365
    M = lambda x: x * MONEY / 12
    c = dict(name=name, sector="unknown", currency="PLN", start_day=0, revenue_per_day=sales * MONEY / 365, season=[1] * 12, cash=cash * MONEY,
             customers=[dict(id="all", name="All customers", share=1, pays_in_days=day(collect), crowd=True)],
             suppliers=[dict(id="all", name="All suppliers", cost_rate=goods / sales, paid_in_days=day(pay), stops_share=0, buffer_days=0, replace_days=30, stock_days=day(stock))] if goods > 0 else [],
             other_variable_rate=variable, payroll_month=M(wages), rent_month=M(rent), other_fixed_month=M(max(0.0, fixed)), owner_month=0, tax_month=M(tax),
             loans=[dict(id="finance", balance=max(0.0, a["LTL"] if math.isfinite(a["LTL"]) else 0.0) * MONEY, payment_month=M(finance), months_left=1200)] if finance > 0 else [], line=dict(limit=0, drawn=0, rate_year=0.09),
             can_cut=dict(payroll=0.2, other=0.3, lag_days=30), insurance=dict(credit_cover=0, interruption_cover=0, interruption_wait_days=3, cyber_cover=0))
    x = dict(country="PL", equipment_year=dep * MONEY, taxes_owed=0, people=max(1, round(wages * MONEY / JOB)))
    n.update(out="", costs=max(1.0, (running + finance + tax) * MONEY), change=(sales - running - finance - tax - dep) * MONEY, people=x["people"], collect=day(collect), pay=day(pay), stock=day(stock), cash=cash * MONEY, sales=sales * MONEY, assets=a["TA"] * MONEY)
    return c, x, n
if __name__ == "__main__": print(json.dumps(SPLITS, indent=1), "wages", round(WAGES, 4), "a job", round(JOB))
