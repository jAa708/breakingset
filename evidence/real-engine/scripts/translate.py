# From one public yearly report to a Company of the engine (ENGINE_SPEC.md 1.3). The rules are explained in REGISTRO.md, section 3.
# Nothing here was fitted on bankruptcies: every constant is a figure of data/sectors.json, a default of the page, or a cut written below.
import datetime as dt
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SECTORS = json.load(open(os.path.join(HERE, "..", "..", "..", "data", "sectors.json"), encoding="utf8"))
TYPICAL = SECTORS["sectors"]
US_TAX = SECTORS["outside"]["tax_rate"]["by_country"]["US"]
DEBT_RATE = 0.09            # when the interest is not in the report: the default of the page (CHANGES_V2.md, A8)
JOB = 47.39 * 2080          # dollars a year: hourly cost of private employers, BLS, September 2026, by a full-time year
CAN_CUT = dict(payroll=0.2, other=0.3, lag_days=30)      # defaults of the page (ai/src/draft-to-company.ts)
NO_COVER = dict(credit_cover=0, interruption_cover=0, interruption_wait_days=3, cyber_cover=0)
TOKEN = 365.0               # a company without sales sells one dollar a day: the engine measures some blows in days of sales


def sector_of(sic):
    """Industry code of the SEC to one of the twelve sectors of the page. The nearest one when there is no equal."""
    s = int(sic)
    two = s // 100
    if two <= 9: return "farming"
    if 15 <= two <= 17: return "construction"
    if two <= 39: return "manufacturing"                 # mines and wells (10 to 14) too: no sector of the page is closer
    if two <= 47: return "transport"
    if two == 48: return "software"                      # telephone, radio, television
    if two == 49: return "manufacturing"                 # power, water, waste
    if two == 58: return "food"
    if two <= 59: return "retail"                        # wholesale too
    if two == 70 or two in (78, 79, 84): return "tourism"  # hotels, cinemas, leisure
    if two == 73: return "software" if 7370 <= s <= 7379 else "professional services"
    if two in (75, 76): return "repairs"
    if two in (80, 83): return "health services"
    if two == 82: return "education"
    return "professional services"                       # 65, 67 (only patent owners), 72, 81, 86, 87, 89 and the rest


def known(x):
    return x is not None and not (isinstance(x, float) and math.isnan(x))


def translate(a):
    """a: one row of the accounts (names of the first test: 03_extrae.py and 04_universo.py, plus 01_extra_tags.py). Returns company, context, notes."""
    n = {}                                               # what was missing, cut or guessed
    g = lambda k: a.get(k) if known(a.get(k)) else None
    sector = sector_of(a["sic"]); t = TYPICAL[sector]; typ = lambda k: t[k]["typical"]
    cash, debt_now, debt_long = max(0.0, a["C0"]), max(0.0, a["D1"]), max(0.0, a["DL"])
    debt = debt_now + debt_long

    # interest: what was paid; else what was charged; else the rule of the page. Above a quarter of all the assets it is not interest paid with money:
    # a mistake of units in the report, or the discount of convertible notes
    interest = DEBT_RATE * debt; n["interest"] = "typical" if debt else "none"
    for name, k in (("paid", "int_paid"), ("charged", "int_exp")):
        if g(k) is not None and abs(a[k]) <= 0.25 * a["TA"]: interest = abs(a[k]); n["interest"] = name; break
    # tax: what was paid; else what was charged; never above the legal rate on the profit of the year (what is above belongs to other years)
    most = US_TAX * max(0.0, a["OI"] - interest)
    n["tax"], tax = next(((name, max(0.0, a[k])) for name, k in (("paid", "tax_paid"), ("charged", "tax")) if g(k) is not None), ("typical", most))
    if tax > most: tax = most; n["tax_cut"] = True

    # sales. When the report does not show them under a usual name: result plus costs
    sales = g("rev")
    if sales is None:
        costs = g("costs") if g("costs") is not None else (g("cogs") or 0.0) + (g("opex") or 0.0)
        if costs > 0 and a["OI"] + costs > 0.01 * costs: sales = a["OI"] + costs; n["sales"] = "from costs"
    # what the company makes in a year before interest and tax: half from the income statement without its non-cash charges, half from the cash-flow statement
    booked = a["OI"] + a["NC"]
    operating = 0.5 * booked + 0.5 * (a["ocf"] + interest + tax)
    if not sales and operating > TOKEN: sales = operating; n["sales"] = "only its result"      # it earns money and no sales are seen: no costs are seen either
    sales = max(0.0, sales or 0.0)
    if sales < TOKEN: sales = TOKEN; n["sales"] = "none"
    running = sales - operating
    if running <= 0 and n.get("sales") != "only its result":                                    # a large payment in advance, or a gain, hides the costs
        running = sales - booked if sales > booked else (g("cogs") or 0.0) + (g("opex") or 0.0); n["running_from"] = "income statement"
        operating = sales - running
    n["no_costs"] = running <= 0
    running = max(0.0, running)
    dividends, equipment = abs(g("div") or 0.0), abs(g("capex") or 0.0)      # some reports write them with a minus
    if dividends > max(0.0, operating - interest - tax): dividends = max(0.0, operating - interest - tax); n["dividends_cut"] = True   # what is above what the year left is not of a normal year

    # cost of sales: one supplier that stands for all of them, and moves with sales
    whole = typ("inputs") + typ("payroll") + typ("owner") + typ("rent") + typ("other")
    if n.get("sales") in ("none", "only its result"): goods = 0.0
    elif g("cogs") is not None: goods = max(0.0, a["cogs"])
    else: goods = typ("inputs") / whole * min(running, sales * whole); n["goods"] = "typical"
    if goods > sales: n["goods_cut"] = True              # what costs more than it sells for is capacity, not purchases
    goods = min(goods, running, sales)

    # the rest: wages, rent and others in the proportions of the sector. A part of the others moves with sales
    rest = running - goods; w = (typ("payroll") + typ("owner"), typ("rent"), typ("other")); total = sum(w)
    payroll, rent, other = (rest * x / total for x in w)
    moves = typ("other_variable_part")
    variable = 0.0 if n.get("sales") == "none" else max(0.0, min(moves * typ("other"), moves * other / sales, 1 - goods / sales))
    fixed = max(0.0, other - variable * sales)

    # days
    bought = goods + rent + other                        # what is bought from others, as data/sectors.json measures the days to pay
    seen = max(0.0, a["ca"] - a["C0"] - (g("inv") or 0.0)); owed = max(0.0, a["cl"] - debt_now)
    if g("ar") is not None: collect = 365 * max(0.0, a["ar"]) / sales
    else: collect = min(typ("customers_pay_days"), 365 * seen / sales); n["collect"] = "typical"
    if g("ap") is not None: pay = 365 * max(0.0, a["ap"]) / bought if bought else 0.0
    else: pay = min(typ("suppliers_paid_days"), 365 * owed / bought) if bought else 0.0; n["pay"] = "typical"
    stock = 365 * max(0.0, g("inv") or 0.0) / goods if goods else 0.0
    for k, v in (("collect", collect), ("pay", pay), ("stock", stock)):
        if v > 365: n[k + "_cut"] = True
    day = lambda v: int(math.floor(min(365.0, v) + 0.5))

    # debt: what is drawn on credit lines keeps its place and nothing more can be drawn; what is due within the year is paid in twelve parts; the rest pays interest only
    line_now, line_long = min(max(0.0, g("loc") or 0.0), debt_now), min(max(0.0, g("locn") or 0.0), debt_long)
    drawn = line_now + line_long; due = debt_now - line_now; long = debt_long - line_long
    rate = min(0.25, interest / debt) if debt and interest else DEBT_RATE
    on_loans = max(0.0, interest - rate * drawn)
    loans = []
    if due > 0: loans.append(dict(id="due", balance=due, payment_month=due / 12, months_left=12))
    if on_loans > 0 or long > 0: loans.append(dict(id="long", balance=long, payment_month=on_loans / 12, months_left=1200))

    end = dt.date(int(a["period"]) // 10000, int(a["period"]) // 100 % 100, int(a["period"]) % 100) + dt.timedelta(days=1)
    company = dict(
        name=str(a["adsh"]), sector=sector, currency="USD", start_day=min(364, (end - dt.date(end.year, 1, 1)).days), revenue_per_day=sales / 365, season=[1] * 12, cash=cash,
        customers=[dict(id="all", name="All customers", share=1, pays_in_days=day(collect), crowd=True)],
        suppliers=[dict(id="all", name="All suppliers", cost_rate=goods / sales, paid_in_days=day(pay), stops_share=0, buffer_days=0, replace_days=30, stock_days=day(stock))] if goods > 0 else [],
        other_variable_rate=variable, payroll_month=payroll / 12, rent_month=rent / 12, other_fixed_month=fixed / 12, owner_month=dividends / 12, tax_month=tax / 12,
        loans=loans, line=dict(limit=drawn, drawn=drawn, rate_year=rate), can_cut=dict(CAN_CUT), insurance=dict(NO_COVER),
    )
    context = dict(country="US", equipment_year=equipment, taxes_owed=0, people=max(1, round(payroll / JOB)))
    n.update(sales_year=sales, running=running, goods_year=goods, payroll_year=payroll, interest_year=interest, tax_year=tax, equipment_year=equipment,
             dividends_year=dividends, due_year=due, drawn=drawn, yearly_costs=max(1.0, running + interest + tax),
             # the average year by hand, if nobody reacts: the engine must give the same
             change=sales - goods - payroll - rent - fixed - variable * sales - on_loans - rate * drawn - due - tax - equipment - dividends)
    return company, context, n
