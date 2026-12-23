"""Sections 1 to 3 of ENGINE_SPEC.md v1.4: one company, one future.

Reference path: plain Python, in the order of the text, no tricks. The numbers in the comments
(1. to 10.) are the steps of section 3. Codes such as S4 are the decisions of section 8; 10.1 to 10.7 and 13.1 to 13.7 are
the points of sections 10 and 13, whose defaults leave every number as it was.
fast.py gives the same numbers sooner; this file is the one to read next to the text.
"""
import math

DAYS_PER_MONTH = 30.4375
NAN = float("nan")

CUSTOMER_TYPES = ("customer_lost", "customer_late")
STOPS = ("cyberattack", "key_person", "premises_stop", "channel_closed")       # sales x (1 - share)
ONE_OFF = ("cyberattack", "key_person", "premises_stop", "lawsuit")            # size x revenue_per_day on `day`
INTERRUPTIONS = ("premises_stop", "cyberattack")                               # what interruption cover pays for
PART = ("demand_fall", "credit_cut", "customer_lost")                          # their size is a part, 0..1 (13.5)
MOST_MONEY = 1e15                                                              # 13.5: no amount is larger
MOST_KEEPS = 12                                                                # 13.1: one for each payday of a year
EVENT_TYPES = ("customer_lost", "customer_late", "demand_fall", "supplier_fails", "input_price",
               "cyberattack", "key_person", "credit_cut", "rates_up", "premises_stop", "lawsuit",
               "channel_closed", "staff_cost", "currency")
EVENT_NAMES = ("type", "target", "day", "size", "duration", "share")           # always written (13.7)


class InputError(ValueError):
    """A negative, non finite or impossible input. Thrown before the simulation."""


def round_half_up(x):
    """S6: half up. Python's round() sends 2.5 to 2."""
    return math.floor(x + 0.5)


# ---------------------------------------------------------------- section 1: the company

def _number(value, where):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InputError(f"{where}: missing or not a number ({value!r})")
    try:
        number = float(value)
    except OverflowError:                                    # an integer longer than any double
        number = math.inf
    if not math.isfinite(number) or number < 0:
        raise InputError(f"{where}: negative or not finite ({value!r})")
    return number


def _money(value, where):
    number = _number(value, where)
    if number > MOST_MONEY:
        raise InputError(f"{where}: more than {MOST_MONEY:g} ({value!r})")
    return number


def _days(value, where, most=math.inf):
    number = _number(value, where)
    if number != math.floor(number):
        raise InputError(f"{where}: days and months are integers ({value!r})")
    if number > most:
        raise InputError(f"{where}: goes from 0 to {most} ({value!r})")
    return int(number)


def _share(value, where):
    number = _number(value, where)
    if number > 1:                                           # 13.5: exactly, only a sum has room for rounding
        raise InputError(f"{where}: goes from 0 to 1 ({value!r})")
    return number


def _terms(value, where):
    """pays_in_days: negative = paid in advance, down to -180 (10.2)."""
    if isinstance(value, (int, float)) and not isinstance(value, bool) and -180 <= value < 0:
        return -_days(-value, where)
    return _days(value, where)


def _optional(raw, key, default):
    """A field that is missing or null takes its default."""
    value = raw.get(key)
    return default if value is None else value


def _object(value, where):
    if not isinstance(value, dict):
        raise InputError(f"{where}: missing or not an object ({value!r})")
    return value


def _list(value, where):
    if not isinstance(value, (list, tuple)):
        raise InputError(f"{where}: missing or not a list ({value!r})")
    return value


def check_ids(items, where):
    """13.5: text, not empty, not repeated in its list."""
    seen = set()
    for item in _list(items, where):
        name = _object(item, where).get("id")
        if not isinstance(name, str) or not name:
            raise InputError(f"{where}: an id is text that is not empty ({name!r})")
        if name in seen:
            raise InputError(f"{where}: repeated id {name!r}")
        seen.add(name)
    return items


def check_company(raw):
    """Returns a clean copy with normalised shares. Raises InputError. A field with no default that is missing or null is
    an error of its check."""
    season = _list(_object(raw, "company").get("season"), "season")
    if len(season) != 12:
        raise InputError("season: 12 numbers are needed")
    company = {
        "name": raw.get("name", ""),
        "start_day": _days(raw.get("start_day"), "start_day", 364),
        "revenue_per_day": _money(raw.get("revenue_per_day"), "revenue_per_day"),
        "season": [_number(s, "season") for s in season],
        "cash": _money(raw.get("cash"), "cash"),
        "other_variable_rate": _number(raw.get("other_variable_rate"), "other_variable_rate"),
    }
    for key in ("payroll_month", "rent_month", "other_fixed_month", "owner_month"):
        company[key] = _money(raw.get(key), key)
    company["tax_month"] = _money(_optional(raw, "tax_month", 0), "tax_month")
    company["grow_costs"] = _share(_optional(raw, "grow_costs", 0), "grow_costs")
    company["scheduled"] = [(_days(_object(x, "scheduled").get("day"), "scheduled day"),
                             _money(x.get("amount"), "scheduled amount"))
                            for x in _list(_optional(raw, "scheduled", []), "scheduled")]
    company["owner_keeps"] = [_money(x, "owner_keeps") for x in _list(_optional(raw, "owner_keeps", []), "owner_keeps")]
    if len(company["owner_keeps"]) > MOST_KEEPS:
        raise InputError(f"owner_keeps: at most {MOST_KEEPS} amounts")
    if any(x > company["owner_month"] for x in company["owner_keeps"]):
        raise InputError("owner_keeps: no amount may be larger than owner_month")
    company["season_mean"] = sum_of(company["season"]) / 12
    if not 0 < company["season_mean"] < math.inf:
        raise InputError("season: its mean must be above 0, and finite")

    company["customers"] = [{
        "id": c["id"], "name": c.get("name", c["id"]), "crowd": bool(c.get("crowd", False)),
        "share": _number(c.get("share"), f"customer {c['id']} share"),               # a weight: not limited to 1 (13.5)
        "pays_in_days": _terms(c.get("pays_in_days"), f"customer {c['id']} pays_in_days"),
        "payroll_share": _share(_optional(c, "payroll_share", 0), f"customer {c['id']} payroll_share"),
    } for c in check_ids(raw.get("customers"), "customers")]
    if sum_of([c["payroll_share"] for c in company["customers"]]) > 1 + 1e-9:      # 0.3 + 0.6 + 0.1 may pass 1 by rounding
        raise InputError("customers: the payroll shares add up to more than 1")
    share_sum = sum_of([c["share"] for c in company["customers"]])
    if not 0 < share_sum < math.inf:
        raise InputError("customers: the shares must add up to more than 0, and finite")
    for c in company["customers"]:
        c["share"] = c["share"] / share_sum

    company["suppliers"] = [{
        "id": s["id"], "name": s.get("name", s["id"]),
        "cost_rate": _number(s.get("cost_rate"), f"supplier {s['id']} cost_rate"),
        "paid_in_days": _days(s.get("paid_in_days"), f"supplier {s['id']} paid_in_days"),
        "stops_share": _share(s.get("stops_share"), f"supplier {s['id']} stops_share"),
        "buffer_days": _days(s.get("buffer_days"), f"supplier {s['id']} buffer_days"),
        "replace_days": _days(s.get("replace_days"), f"supplier {s['id']} replace_days"),
        "stock_days": _days(_optional(s, "stock_days", 0), f"supplier {s['id']} stock_days", 365),
    } for s in check_ids(raw.get("suppliers"), "suppliers")]

    company["loans"] = [{
        "id": l["id"], "balance": _money(l.get("balance"), f"loan {l['id']} balance"),
        "payment_month": _money(l.get("payment_month"), f"loan {l['id']} payment_month"),
        "months_left": _days(l.get("months_left"), f"loan {l['id']} months_left"),
    } for l in check_ids(raw.get("loans"), "loans")]
    line = _object(raw.get("line"), "line")
    company["line"] = {"limit": _money(line.get("limit"), "line limit"), "drawn": _money(line.get("drawn"), "line drawn"),
                       "rate_year": _number(line.get("rate_year"), "line rate_year")}
    cut = _object(raw.get("can_cut"), "can_cut")
    company["can_cut"] = {
        "payroll": _share(cut.get("payroll"), "can_cut payroll"),
        "other": _share(cut.get("other"), "can_cut other"),
        "lag_days": _days(cut.get("lag_days"), "can_cut lag_days"),
        "notice_days": _days(_optional(cut, "notice_days", 60), "can_cut notice_days"),
    }
    ins = _object(raw.get("insurance"), "insurance")
    company["insurance"] = {
        "credit_cover": _share(ins.get("credit_cover"), "credit_cover"),
        "interruption_cover": _share(ins.get("interruption_cover"), "interruption_cover"),
        "interruption_wait_days": _days(ins.get("interruption_wait_days"), "interruption_wait_days"),
        "cyber_cover": _share(ins.get("cyber_cover"), "cyber_cover"),
        "credit_wait_days": _days(_optional(ins, "credit_wait_days", 90), "credit_wait_days"),
        "cyber_interruption_cover": _share(_optional(ins, "cyber_interruption_cover", ins.get("interruption_cover")),
                                           "cyber_interruption_cover"),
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
    """Clean copies with `until`, the first day on which the event is no longer active, in the order of 13.4. An event of
    day H or later does nothing, but it is checked like the others (13.6)."""
    customer_ids = {c["id"] for c in company["customers"]}
    suppliers = {s["id"]: s for s in company["suppliers"]}
    events = []
    indexed = False
    for place, raw in enumerate(_list(raw_events, "events")):
        kind = _object(raw, "event").get("type")
        if kind not in EVENT_TYPES:
            raise InputError(f"event of unknown type {kind!r}")
        for name in EVENT_NAMES:                          # a forgotten size must not pass as 0; one written null is 0
            if name not in raw and (kind, name) != ("credit_cut", "size"):
                raise InputError(f"{kind}: {name} is missing")
        e = {
            "type": kind,
            "target": raw.get("target"),
            "day": _days(raw.get("day"), f"{kind} day"),
            # Only a credit cut may come with no size: it takes the whole line.
            "size": (_share if kind in PART else _number)(_optional(raw, "size", 0.0) if "size" in raw else 1.0, f"{kind} size"),
            "duration": _days(_optional(raw, "duration", 0), f"{kind} duration"),
            "share": _share(_optional(raw, "share", 0.0), f"{kind} share"),
            "place": place,
            "blow_index": _days(_optional(raw, "blow_index", place), f"{kind} blow_index"),
        }
        indexed = indexed or raw.get("blow_index") is not None
        if kind in ONE_OFF:
            _money(e["size"] * company["revenue_per_day"], f"{kind} charge")
        check_target(kind, e["target"], customer_ids, suppliers)

        e["until"] = e["day"] + e["duration"]
        if kind == "customer_lost":                       # until the end, duration ignored
            e["until"] = max(H, e["day"])
            e["regain"] = _share(_optional(raw, "regain", 0), "customer_lost regain")
            e["regain_days"] = _days(_optional(raw, "regain_days", 365), "customer_lost regain_days")
        if kind == "supplier_fails":
            supplier = suppliers[e["target"]]
            e["until"] = e["day"] + max(e["duration"], supplier["replace_days"])
            e["stops_from"] = e["day"] + supplier["buffer_days"]
            e["stops_share"] = supplier["stops_share"]
        if e["day"] < H:                                  # day >= H does nothing
            events.append(e)
    return in_order(events) if indexed else events


def check_target(kind, target, customer_ids, supplier_ids):
    """S3: an unknown target is an error, and so is one in a blow that takes none. The channels are only in the context, so
    here any id of a channel is good."""
    if target is not None and (not isinstance(target, str) or not target):
        raise InputError(f"{kind}: a target is an id ({target!r})")
    if kind in CUSTOMER_TYPES:
        good = target in customer_ids
    elif kind == "supplier_fails":
        good = target in supplier_ids
    elif kind == "input_price":
        good = target is None or target in supplier_ids
    elif kind == "channel_closed":
        good = target is not None
    else:
        good = target is None
    if not good:
        raise InputError(f"{kind}: unknown target {target!r}")


def in_order(events):
    """13.4: by day, then by blow_index, then by place in the list. From here on every loop goes through them in this order.
    With no index given the place decides, and each day already comes that way: the list is left alone, because taking the
    same products in another order would move the last bit of what v1.3.2 gave."""
    return sorted(events, key=lambda e: (e["day"], e["blow_index"], e["place"]))


def check_options(opts):
    """grace_days (default 10), keep_going (10.7), payroll_cut_on (13.2), and what protections cost (P1 and section 9):
    protection_one_off, and a twelfth of protection_yearly with each monthly payment. An unknown name is an error."""
    opts = opts or {}
    unknown = set(opts) - {"grace_days", "H", "keep_going", "payroll_cut_on", "protection_one_off", "protection_yearly"}
    if unknown:
        raise InputError(f"unknown options {sorted(unknown)}")
    out = {
        "grace_days": _days(_optional(opts, "grace_days", 10), "grace_days"),
        "keep_going": bool(_optional(opts, "keep_going", False)),
        "payroll_cut_on": opts.get("payroll_cut_on"),
        "protection_one_off": _money(_optional(opts, "protection_one_off", 0.0), "protection_one_off"),
        "protection_yearly": _money(_optional(opts, "protection_yearly", 0.0), "protection_yearly"),
    }
    if out["payroll_cut_on"] is not None and not callable(out["payroll_cut_on"]):
        raise InputError("payroll_cut_on: a function of the day is needed")
    if out["grace_days"] < 1:
        raise InputError("grace_days: at least 1")
    return out


def payroll_cut_of(options, company, t):
    """13.2: the part of the wages that is cut. Asked once, on the day the cuts start."""
    decide = options["payroll_cut_on"]
    return company["can_cut"]["payroll"] if decide is None else _share(decide(t), "payroll_cut_on")


def owner_takes(company, t):
    """13.1: what the owners take on the payday of day t while management has not reacted."""
    keeps, payday = company["owner_keeps"], (t + 1) // 30 - 1
    return max(0.0, company["owner_month"] - (keeps[payday] if payday < len(keeps) else 0.0))


def losses_until(events, customer_id, t):
    """Losses of that customer up to day t, the latest one last (13.4 decides between two of the same day)."""
    return sorted((e for e in events if e["type"] == "customer_lost" and e["target"] == customer_id and e["day"] <= t),
                  key=lambda e: e["day"])


def place_kept(events, customer_id, t):
    """10.4 and section 11: part of the customer's place that is sold on day t. The latest loss decides: 0 from its day,
    its `regain` from day + regain_days."""
    losses = losses_until(events, customer_id, t)
    if not losses:
        return 1.0
    latest = losses[-1]
    return latest["regain"] if t >= latest["day"] + latest["regain_days"] else 0.0


def wages_gone_with(events, customer_id, t, notice_days):
    """10.3 and section 11: part of the wages of that customer that has left. They leave when the notice of any loss
    ends, a new loss does not bring them back, and only the `regain` of the latest loss does."""
    if not any(e["day"] + notice_days <= t for e in losses_until(events, customer_id, t)):
        return 0.0
    return 1 - place_kept(events, customer_id, t)


def after_the_break(cash):
    """10.7. `cash` has a value every day."""
    short = [t for t, value in enumerate(cash) if value < -1e-9]
    recovered = 0 if not short else short[-1] + 1
    return {"short_days": len(short), "deepest": min([0.0] + list(cash)),
            "recovered": recovered if recovered < len(cash) or not short else None}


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
    options = check_options(opts)
    grace_days = options["grace_days"]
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
    credit_due = {}                 # day -> limits that remain after each cut

    def add(book, day, amount):
        book[day] = book.get(day, 0.0) + amount

    # Before day 0: the books of a normal month.
    for c in co["customers"]:
        n = c["pays_in_days"]
        for k in range(n):                                # none if the customer pays in advance (10.2)
            add(receivables[c["id"]], k, revenue * c["share"] * season(co, k - n))
    for s in co["suppliers"]:
        n = s["paid_in_days"]
        for k in range(n):                                # 10.1: what was bought is for the sales of stock_days later
            add(outflow, k, revenue * s["cost_rate"] * season(co, k - n + s["stock_days"]))
    opening_receivables = sum_of([v for book in receivables.values() for v in book.values()])

    opening_payables = sum_of(list(outflow.values()))
    if options["protection_one_off"]:
        add(one_off, 0, options["protection_one_off"])
    for day, amount in co["scheduled"]:                   # 10.6
        if day < H:
            add(one_off, day, amount)

    cash = opening_cash
    limit = co["line"]["limit"]
    drawn = co["line"]["drawn"]
    opening_room = opening_cash + limit - drawn
    months_left = [loan["months_left"] for loan in co["loans"]]
    reacts_on = None                # day on which management reacts, once decided
    payroll_cut = None              # part of the wages that it cuts, known on that day (13.2)
    short = 0
    broke = None
    cash_by_day = [NAN] * H
    drawn_by_day = [NAN] * H
    limit_by_day = [NAN] * H
    room_by_day = [NAN] * H
    sales_total = 0.0
    ledger = {"collected": 0.0, "insurance": 0.0, "suppliers": 0.0, "other_variable": 0.0, "monthly": 0.0,
              "one_off": 0.0, "drawn": 0.0, "repaid": 0.0, "erased": 0.0,
              "opening_receivables": opening_receivables, "opening_payables": opening_payables, "bought": 0.0,
              "sold_on_account": 0.0, "in_advance": 0.0}

    for t in range(H):
        drawn_at_start = drawn
        reacted = reacts_on is not None and t >= reacts_on
        if t == reacts_on:
            payroll_cut = payroll_cut_of(options, co, t)
        active = [e for e in events if e["day"] <= t < e["until"]]

        # 1. Events that start today, one after another (13.4).
        for e in events:
            if e["day"] != t:
                continue
            if e["type"] == "customer_lost":
                book = receivables[e["target"]]
                erased = 0.0
                for due in book:
                    if due >= t:
                        gone = book[due] * min(1.0, e["size"])
                        book[due] -= gone
                        erased += gone
                ledger["erased"] += erased
                if insurance["credit_cover"] > 0:
                    add(insurance_in, t + insurance["credit_wait_days"], insurance["credit_cover"] * erased)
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
                remains = limit * not_under_zero(1 - e["size"])
                limit = max(remains, drawn_at_start)
                credit_due.setdefault(t + 60, []).append(remains)

        # 2. Demand and operations.
        level = sales_path[math.floor(t / DAYS_PER_MONTH)]    # the demand without the season
        demand = level * season(co, t)
        for e in active:
            if e["type"] == "demand_fall":
                demand *= not_under_zero(1 - e["size"])
                level *= not_under_zero(1 - e["size"])
        ops = 1.0
        ops_without_insured_stops = 1.0      # ops if the insured stops past their wait had not happened
        insured_stops = []                   # (first day, place in the order of 13.4, type, factor) of those past their wait
        for e in active:
            if e["type"] in STOPS:
                factor = not_under_zero(1 - e["share"])
            elif e["type"] == "supplier_fails" and t >= e["stops_from"]:
                factor = not_under_zero(1 - e["stops_share"])
            else:
                continue
            ops *= factor
            if e["type"] in INTERRUPTIONS and t >= e["day"] + insurance["interruption_wait_days"]:
                insured_stops.append((e["day"], events.index(e), e["type"], factor))
            else:
                ops_without_insured_stops *= factor
        # What the insured stops take away, with the cover that pays it: [cover, part of ops, sales].
        if insurance["cyber_interruption_cover"] == insurance["interruption_cover"]:
            taken = [[insurance["interruption_cover"], ops_without_insured_stops - ops, 0.0]]
        else:                                # each stop, in order of start, what it adds to the ones before
            taken, before = [], ops_without_insured_stops
            for _, _, kind, factor in sorted(insured_stops):
                cover = insurance["interruption_cover" if kind == "premises_stop" else "cyber_interruption_cover"]
                taken.append([cover, before - before * factor, 0.0])
                before *= factor

        # 3. Sales of each customer still buying.
        sales_today = 0.0
        in_advance = 0.0
        buying_share = 0.0                   # sum of the shares that still buy
        for c in co["customers"]:
            share = c["share"] * place_kept(events, c["id"], t)
            if share == 0:
                continue
            buying_share += share
            sale = revenue * share * demand * ops
            sales_today += sale
            for part in taken:
                part[2] += revenue * share * demand * part[1]
            if c["pays_in_days"] < 0:        # 10.2: today it pays what it will receive in so many days
                in_advance += revenue * share * season(co, t - c["pays_in_days"]) * level * ops
                continue
            ledger["sold_on_account"] += sale
            extra = 0
            for e in active:
                if e["type"] == "customer_late" and e["target"] == c["id"]:
                    extra += round_half_up(e["size"])
            add(receivables[c["id"]], t + c["pays_in_days"] + extra, sale)
        sales_total += sales_today
        for cover, _, lost_sales in taken:
            if cover > 0 and lost_sales > 0:
                margin = not_under_zero(1 - co["other_variable_rate"] - base_cost_rates)
                add(insurance_in, t + 45, cover * lost_sales * margin)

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
            bought = sales_today
            if s["stock_days"] > 0:          # 10.1: today it buys what will be sold in so many days
                bought = revenue * season(co, t + s["stock_days"]) * level * ops * buying_share
            add(outflow, t + s["paid_in_days"], bought * rate)
            ledger["bought"] += bought * rate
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
            growth = 1 + co["grow_costs"] * max(0.0, sales_path[math.floor(t / DAYS_PER_MONTH)] - 1.1)        # 10.5
            payroll *= growth
            other_fixed *= growth
            wages_gone = 0.0                 # 10.3 and 10.4: wages of the lost customers whose notice has passed
            for c in co["customers"]:
                wages_gone += c["payroll_share"] * wages_gone_with(events, c["id"], t, co["can_cut"]["notice_days"])
            payroll *= not_under_zero(1 - wages_gone)
            if reacted:
                payroll *= not_under_zero(1 - payroll_cut)
                other_fixed *= not_under_zero(1 - co["can_cut"]["other"])
            monthly += payroll + co["rent_month"] + other_fixed
            monthly += 0.0 if reacted else owner_takes(co, t) + co["tax_month"]
            monthly += options["protection_yearly"] / 12
            for i, loan in enumerate(co["loans"]):
                if months_left[i] > 0:
                    monthly += loan["payment_month"]
                    months_left[i] -= 1
            monthly += drawn_at_start * rate_year / 12

        # 6. Cash of the day.
        if reacts_on == t:                                # one month of what was cut (step 9)
            add(one_off, t, co["payroll_month"] * payroll_cut)
        collected = sum_of([book.pop(t, 0.0) for book in receivables.values()]) + in_advance
        suppliers_today = outflow.pop(t, 0.0)
        one_off_today = one_off.pop(t, 0.0)
        insurance_today = insurance_in.pop(t, 0.0)
        cash += collected - suppliers_today - other_variable - monthly - one_off_today + insurance_today
        ledger["collected"] += collected
        ledger["in_advance"] += in_advance
        ledger["insurance"] += insurance_today
        ledger["suppliers"] += suppliers_today
        ledger["other_variable"] += other_variable
        ledger["monthly"] += monthly
        ledger["one_off"] += one_off_today

        # 7. Credit due: what is drawn above the limit that remains (all of it if the cut was whole).
        for remains in credit_due.get(t, []):
            above = not_under_zero(drawn - remains)
            cash -= above
            ledger["repaid"] += above
            drawn -= above
            limit = min(limit, remains)      # section 11: a later cut is not undone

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

        # 9. Management reacts once. Base values: what the owners keep does not move the threshold (13.6).
        fixed_day = (co["payroll_month"] + co["rent_month"] + co["other_fixed_month"]
                     + co["owner_month"] + co["tax_month"]) / DAYS_PER_MONTH
        react_below = min(30 * fixed_day, 0.5 * opening_room)
        if reacts_on is None and cash + limit - drawn < react_below:
            reacts_on = t + max(1, co["can_cut"]["lag_days"])

        # 10. Trouble.
        cash_by_day[t] = cash
        drawn_by_day[t] = drawn
        limit_by_day[t] = limit
        room_by_day[t] = cash + limit - drawn
        if cash < -1e-9:
            short += 1
        else:
            short = 0
        if short >= grace_days and broke is None:
            broke = t - grace_days + 1
            if not options["keep_going"]:
                break

    last_day = t if H > 0 else -1
    min_cash, min_cash_day = lowest(cash_by_day[:last_day + 1])
    min_room, min_room_day = lowest(room_by_day[:last_day + 1])
    ledger["owed_at_end"] = sum_of([v for book in receivables.values() for v in book.values()])
    ledger["payable_at_end"] = sum_of(list(outflow.values()))
    out = {
        "broke": broke,
        "min_cash": min_cash,
        "min_cash_day": min_cash_day,
        "min_room": min_room,
        "min_room_day": min_room_day,
        "cash": cash_by_day,
        "drawn": drawn_by_day,
        "limit": limit_by_day,                               # 13.3
        "room": room_by_day,
        "sales_total": sales_total,
        # S13: a day of reaction that the simulation never reaches is not a reaction.
        "reacted": reacts_on if reacts_on is not None and reacts_on <= last_day else None,
        "payroll_cut": payroll_cut,
        "last_day": last_day,
        "ledger": ledger,
    }
    if options["keep_going"]:
        out.update(after_the_break(cash_by_day))
    return out
