"""Sections 1 to 3 of ENGINE_SPEC.md v1.1: one company, one future.

Reference path: plain Python, in the order of the text, no tricks. The numbers in the comments
(1. to 10.) are the steps of section 3. Codes such as S4 are the decisions of section 8.
fast.py gives the same numbers sooner; this file is the one to read next to the text.
"""
import math

DAYS_PER_MONTH = 30.4375
NAN = float("nan")

CUSTOMER_TYPES = ("customer_lost", "customer_late")
STOPS = ("cyberattack", "key_person", "premises_stop", "channel_closed")       # sales x (1 - share)
ONE_OFF = ("cyberattack", "key_person", "premises_stop", "lawsuit")            # size x revenue_per_day on `day`
INTERRUPTIONS = ("premises_stop", "cyberattack")                               # what interruption cover pays for
EVENT_TYPES = ("customer_lost", "customer_late", "demand_fall", "supplier_fails", "input_price",
               "cyberattack", "key_person", "credit_cut", "rates_up", "premises_stop", "lawsuit",
               "channel_closed", "staff_cost", "currency")


class InputError(ValueError):
    """A negative, non finite or impossible input. Thrown before the simulation."""


def round_half_up(x):
    """S6: half up. Python's round() sends 2.5 to 2."""
    return math.floor(x + 0.5)


# ---------------------------------------------------------------- section 1: the company

def _number(value, where):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InputError(f"{where}: not a number ({value!r})")
    if not math.isfinite(value) or value < 0:
        raise InputError(f"{where}: negative or not finite ({value!r})")
    return float(value)


def _days(value, where):
    number = _number(value, where)
    if number != math.floor(number):
        raise InputError(f"{where}: days and months are integers ({value!r})")
    return int(number)


def _unique(items, where):
    ids = [item["id"] for item in items]
    if len(set(ids)) != len(ids):
        raise InputError(f"{where}: repeated id")


def check_company(raw):
    """Returns a clean copy with normalised shares. Raises InputError."""
    if len(raw["season"]) != 12:
        raise InputError("season: 12 numbers are needed")
    company = {
        "name": raw.get("name", ""),
        "start_day": _days(raw["start_day"], "start_day"),
        "revenue_per_day": _number(raw["revenue_per_day"], "revenue_per_day"),
        "season": [_number(s, "season") for s in raw["season"]],
        "cash": _number(raw["cash"], "cash"),
        "other_variable_rate": _number(raw["other_variable_rate"], "other_variable_rate"),
    }
    for key in ("payroll_month", "rent_month", "other_fixed_month", "owner_month"):
        company[key] = _number(raw[key], key)
    company["season_mean"] = sum_of(company["season"]) / 12
    if company["season_mean"] <= 0:
        raise InputError("season: its mean must be above 0")

    company["customers"] = [{
        "id": c["id"], "name": c.get("name", c["id"]), "crowd": bool(c.get("crowd", False)),
        "share": _number(c["share"], f"customer {c['id']} share"),
        "pays_in_days": _days(c["pays_in_days"], f"customer {c['id']} pays_in_days"),
    } for c in raw["customers"]]
    _unique(company["customers"], "customers")
    share_sum = sum_of([c["share"] for c in company["customers"]])
    if share_sum <= 0:
        raise InputError("customers: the shares must add up to more than 0")
    for c in company["customers"]:
        c["share"] = c["share"] / share_sum

    company["suppliers"] = [{
        "id": s["id"], "name": s.get("name", s["id"]),
        "cost_rate": _number(s["cost_rate"], f"supplier {s['id']} cost_rate"),
        "paid_in_days": _days(s["paid_in_days"], f"supplier {s['id']} paid_in_days"),
        "stops_share": _number(s["stops_share"], f"supplier {s['id']} stops_share"),
        "buffer_days": _days(s["buffer_days"], f"supplier {s['id']} buffer_days"),
        "replace_days": _days(s["replace_days"], f"supplier {s['id']} replace_days"),
    } for s in raw["suppliers"]]
    _unique(company["suppliers"], "suppliers")

    company["loans"] = [{
        "id": l["id"], "balance": _number(l["balance"], "loan balance"),
        "payment_month": _number(l["payment_month"], "loan payment_month"),
        "months_left": _days(l["months_left"], "loan months_left"),
    } for l in raw["loans"]]
    company["line"] = {k: _number(raw["line"][k], f"line {k}") for k in ("limit", "drawn", "rate_year")}
    company["can_cut"] = {
        "payroll": _number(raw["can_cut"]["payroll"], "can_cut payroll"),
        "other": _number(raw["can_cut"]["other"], "can_cut other"),
        "lag_days": _days(raw["can_cut"]["lag_days"], "can_cut lag_days"),
    }
    ins = raw["insurance"]
    company["insurance"] = {
        "credit_cover": _number(ins["credit_cover"], "credit_cover"),
        "interruption_cover": _number(ins["interruption_cover"], "interruption_cover"),
        "interruption_wait_days": _days(ins["interruption_wait_days"], "interruption_wait_days"),
        "cyber_cover": _number(ins["cyber_cover"], "cyber_cover"),
    }
    return company


def sum_of(values):
    """Left to right, as a loop in any language does it."""
    total = 0.0
    for v in values:
        total += v
    return total


def month(company, t):
    # S1: day -1 is day 364. Python's % already wraps that way.
    return min(11, math.floor(((company["start_day"] + t) % 365) / DAYS_PER_MONTH))


def season(company, t):
    return company["season"][month(company, t)] / company["season_mean"]


# ---------------------------------------------------------------- section 2: the events

def check_events(raw_events, company, H):
    """Clean copies with `until`, the first day on which the event is no longer active."""
    customer_ids = {c["id"] for c in company["customers"]}
    suppliers = {s["id"]: s for s in company["suppliers"]}
    events = []
    for raw in raw_events:
        kind = raw["type"]
        if kind not in EVENT_TYPES:
            raise InputError(f"event of unknown type {kind!r}")
        e = {
            "type": kind,
            "target": raw.get("target"),
            "day": _days(raw["day"], f"{kind} day"),
            "size": _number(raw.get("size") or 0.0, f"{kind} size"),
            "duration": _days(raw.get("duration") or 0, f"{kind} duration"),
            "share": _number(raw.get("share") or 0.0, f"{kind} share"),
        }
        if kind in CUSTOMER_TYPES and e["target"] not in customer_ids:
            raise InputError(f"{kind}: unknown customer {e['target']!r}")
        if kind == "supplier_fails" and e["target"] not in suppliers:
            raise InputError(f"{kind}: unknown supplier {e['target']!r}")
        if kind == "input_price" and e["target"] is not None and e["target"] not in suppliers:
            raise InputError(f"{kind}: unknown supplier {e['target']!r}")

        e["until"] = e["day"] + e["duration"]
        if kind == "customer_lost":                       # until the end, duration ignored
            e["until"] = max(H, e["day"])
        if kind == "supplier_fails":
            supplier = suppliers[e["target"]]
            e["until"] = e["day"] + max(e["duration"], supplier["replace_days"])
            e["stops_from"] = e["day"] + supplier["buffer_days"]
            e["stops_share"] = supplier["stops_share"]
        if e["day"] < H:                                  # day >= H does nothing
            events.append(e)
    return events


def check_options(opts):
    """grace_days (default 10) and one_off_day_0 (P1: what protections cost once). An unknown one is an error."""
    opts = opts or {}
    unknown = set(opts) - {"grace_days", "H", "one_off_day_0"}
    if unknown:
        raise InputError(f"unknown options {sorted(unknown)}")
    grace_days = 10 if opts.get("grace_days") is None else _days(opts["grace_days"], "grace_days")
    if grace_days < 1:
        raise InputError("grace_days: at least 1")
    return grace_days, _number(opts.get("one_off_day_0") or 0.0, "one_off_day_0")


def not_under_zero(factor):
    return factor if factor > 0.0 else 0.0


# ---------------------------------------------------------------- section 3: the simulation

def lowest(values):
    """The smallest value and its day, the first one if several tie."""
    best, best_day = NAN, None
    for day, value in enumerate(values):
        if best_day is None or value < best:
            best, best_day = value, day
    return best, best_day


def simulate(company, events, sales_path, H=365, opts=None):
    grace_days, one_off_day_0 = check_options(opts)
    co = check_company(company)
    events = check_events(events, co, H)
    sales_path = [_number(m, "sales_path") for m in sales_path]
    if len(sales_path) < math.ceil(H / DAYS_PER_MONTH):
        raise InputError("sales_path: one multiplier per month is needed")

    revenue = co["revenue_per_day"]
    opening_cash = co["cash"]
    insurance = co["insurance"]
    base_cost_rates = sum_of([s["cost_rate"] for s in co["suppliers"]])

    # Books by due day. S5: days after H - 1 are kept, they never reach the cash but they are owed.
    receivables = {c["id"]: {} for c in co["customers"]}
    outflow = {}
    one_off = {}
    insurance_in = {}
    credit_due_days = set()

    def add(book, day, amount):
        book[day] = book.get(day, 0.0) + amount

    # Before day 0: the books of a normal month.
    for c in co["customers"]:
        n = c["pays_in_days"]
        for k in range(n):
            add(receivables[c["id"]], k, revenue * c["share"] * season(co, k - n))
    for s in co["suppliers"]:
        n = s["paid_in_days"]
        for k in range(n):
            add(outflow, k, revenue * s["cost_rate"] * season(co, k - n))
    opening_receivables = sum_of([v for book in receivables.values() for v in book.values()])

    if one_off_day_0:
        add(one_off, 0, one_off_day_0)

    cash = opening_cash
    limit = co["line"]["limit"]
    drawn = co["line"]["drawn"]
    opening_room = opening_cash + limit - drawn
    months_left = [loan["months_left"] for loan in co["loans"]]
    lost = set()                    # customers that no longer buy
    reacts_on = None                # day on which management reacts, once decided
    short = 0
    broke = None
    cash_by_day = [NAN] * H
    drawn_by_day = [NAN] * H
    room_by_day = [NAN] * H
    sales_total = 0.0
    ledger = {"collected": 0.0, "insurance": 0.0, "suppliers": 0.0, "other_variable": 0.0, "monthly": 0.0,
              "one_off": 0.0, "drawn": 0.0, "repaid": 0.0, "erased": 0.0,
              "opening_receivables": opening_receivables}

    for t in range(H):
        drawn_at_start = drawn
        reacted = reacts_on is not None and t >= reacts_on
        active = [e for e in events if e["day"] <= t < e["until"]]

        # 1. Events that start today.
        for e in events:
            if e["day"] != t:
                continue
            if e["type"] == "customer_lost":
                lost.add(e["target"])
                book = receivables[e["target"]]
                erased = 0.0
                for due in book:
                    if due >= t:
                        gone = book[due] * min(1.0, e["size"])
                        book[due] -= gone
                        erased += gone
                ledger["erased"] += erased
                if insurance["credit_cover"] > 0:
                    add(insurance_in, t + 90, insurance["credit_cover"] * erased)
            if e["type"] == "customer_late":
                extra = round_half_up(e["size"])
                moved = {}
                for due, amount in receivables[e["target"]].items():
                    add(moved, due + extra if due >= t else due, amount)
                receivables[e["target"]] = moved
            if e["type"] in ONE_OFF:
                cost = e["size"] * revenue
                add(one_off, t, cost)
                if e["type"] == "cyberattack" and insurance["cyber_cover"] > 0:
                    add(insurance_in, t + 45, insurance["cyber_cover"] * cost)
            if e["type"] == "credit_cut":
                limit = drawn_at_start
                credit_due_days.add(t + 60)

        # 2. Demand and operations.
        demand = sales_path[math.floor(t / DAYS_PER_MONTH)] * season(co, t)
        for e in active:
            if e["type"] == "demand_fall":
                demand *= not_under_zero(1 - e["size"])
        ops = 1.0
        ops_without_insured_stops = 1.0      # ops if the insured stops past their wait had not happened
        for e in active:
            if e["type"] in STOPS:
                factor = not_under_zero(1 - e["share"])
            elif e["type"] == "supplier_fails" and t >= e["stops_from"]:
                factor = not_under_zero(1 - e["stops_share"])
            else:
                continue
            ops *= factor
            if not (e["type"] in INTERRUPTIONS and t >= e["day"] + insurance["interruption_wait_days"]):
                ops_without_insured_stops *= factor

        # 3. Sales of each customer still buying.
        sales_today = 0.0
        lost_sales = 0.0
        for c in co["customers"]:
            if c["id"] in lost:
                continue
            sale = revenue * c["share"] * demand * ops
            extra = 0
            for e in active:
                if e["type"] == "customer_late" and e["target"] == c["id"]:
                    extra += round_half_up(e["size"])
            add(receivables[c["id"]], t + c["pays_in_days"] + extra, sale)
            sales_today += sale
            lost_sales += revenue * c["share"] * demand * (ops_without_insured_stops - ops)
        sales_total += sales_today
        if insurance["interruption_cover"] > 0 and lost_sales > 0:
            margin = not_under_zero(1 - co["other_variable_rate"] - base_cost_rates)
            add(insurance_in, t + 45, insurance["interruption_cover"] * lost_sales * margin)

        # 4. Suppliers and other variable costs.
        for s in co["suppliers"]:
            rate = s["cost_rate"]
            for e in active:
                if e["type"] == "supplier_fails" and e["target"] == s["id"]:
                    rate *= 1.15
                if e["type"] == "input_price" and e["target"] in (None, s["id"]):
                    rate *= 1 + e["size"]
                if e["type"] == "currency":
                    rate *= 1 + e["size"]
            add(outflow, t + s["paid_in_days"], sales_today * rate)
        other_variable = sales_today * co["other_variable_rate"]

        # 5. Monthly payments.
        monthly = 0.0
        if (t + 1) % 30 == 0:
            payroll = co["payroll_month"]
            rate_year = co["line"]["rate_year"]
            for e in active:
                if e["type"] == "staff_cost":
                    payroll *= 1 + e["size"]
                if e["type"] == "rates_up":
                    rate_year += e["size"]
            other_fixed = co["other_fixed_month"]
            if reacted:
                payroll *= not_under_zero(1 - co["can_cut"]["payroll"])
                other_fixed *= not_under_zero(1 - co["can_cut"]["other"])
            monthly += payroll + co["rent_month"] + other_fixed
            monthly += 0.0 if reacted else co["owner_month"]
            for i, loan in enumerate(co["loans"]):
                if months_left[i] > 0:
                    monthly += loan["payment_month"]
                    months_left[i] -= 1
            monthly += drawn_at_start * rate_year / 12

        # 6. Cash of the day.
        if reacts_on == t:                                # one month of what was cut (step 9)
            add(one_off, t, co["payroll_month"] * co["can_cut"]["payroll"])
        collected = sum_of([book.pop(t, 0.0) for book in receivables.values()])
        suppliers_today = outflow.pop(t, 0.0)
        one_off_today = one_off.pop(t, 0.0)
        insurance_today = insurance_in.pop(t, 0.0)
        cash += collected - suppliers_today - other_variable - monthly - one_off_today + insurance_today
        ledger["collected"] += collected
        ledger["insurance"] += insurance_today
        ledger["suppliers"] += suppliers_today
        ledger["other_variable"] += other_variable
        ledger["monthly"] += monthly
        ledger["one_off"] += one_off_today

        # 7. Credit due.
        if t in credit_due_days:
            cash -= drawn
            ledger["repaid"] += drawn
            drawn = 0.0
            limit = 0.0

        # 8. Line of credit.
        if cash < 0:
            draw = min(-cash, not_under_zero(limit - drawn))
            drawn += draw
            cash += draw
            ledger["drawn"] += draw
        elif drawn > 0 and cash > opening_cash:
            repay = min(drawn, cash - opening_cash)
            drawn -= repay
            cash -= repay
            ledger["repaid"] += repay

        # 9. Management reacts once.
        fixed_day = (co["payroll_month"] + co["rent_month"] + co["other_fixed_month"]
                     + co["owner_month"]) / DAYS_PER_MONTH
        react_below = min(30 * fixed_day, 0.5 * opening_room)
        if reacts_on is None and cash + limit - drawn < react_below:
            reacts_on = t + max(1, co["can_cut"]["lag_days"])

        # 10. Trouble.
        cash_by_day[t] = cash
        drawn_by_day[t] = drawn
        room_by_day[t] = cash + limit - drawn
        if cash < -1e-9:
            short += 1
        else:
            short = 0
        if short >= grace_days:
            broke = t - grace_days + 1
            break

    last_day = t if H > 0 else -1
    min_cash, min_cash_day = lowest(cash_by_day[:last_day + 1])
    min_room, min_room_day = lowest(room_by_day[:last_day + 1])
    ledger["owed_at_end"] = sum_of([v for book in receivables.values() for v in book.values()])
    ledger["payable_at_end"] = sum_of(list(outflow.values()))
    return {
        "broke": broke,
        "min_cash": min_cash,
        "min_cash_day": min_cash_day,
        "min_room": min_room,
        "min_room_day": min_room_day,
        "cash": cash_by_day,
        "drawn": drawn_by_day,
        "room": room_by_day,
        "sales_total": sales_total,
        # S13: a day of reaction that the simulation never reaches is not a reaction.
        "reacted": reacts_on if reacts_on is not None and reacts_on <= last_day else None,
        "last_day": last_day,
        "ledger": ledger,
    }
