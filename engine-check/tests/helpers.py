"""Invented companies and an invented library, only for the tests. No figure here comes from anywhere."""
import copy
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from engine_check.simulate import simulate          # noqa: E402

ONES = [1.0] * 12


def base(**changes):
    """+500 a day, -12,000 every 30 days, closing cash 138,500 (tests/hand.md)."""
    company = {
        "name": "Base", "sector": "test", "currency": "X", "start_day": 0, "revenue_per_day": 1000,
        "season": [1] * 12, "cash": 100000,
        "customers": [{"id": "A", "name": "A", "share": 0.4, "pays_in_days": 30, "crowd": False},
                      {"id": "B", "name": "B", "share": 0.6, "pays_in_days": 30, "crowd": False}],
        "suppliers": [{"id": "S1", "name": "S1", "cost_rate": 0.3, "paid_in_days": 30, "stops_share": 0.5,
                       "buffer_days": 10, "replace_days": 40},
                      {"id": "S2", "name": "S2", "cost_rate": 0.1, "paid_in_days": 30, "stops_share": 0,
                       "buffer_days": 0, "replace_days": 0}],
        "other_variable_rate": 0.1,
        "payroll_month": 6000, "rent_month": 2000, "other_fixed_month": 1000, "owner_month": 3000,
        "loans": [], "line": {"limit": 0, "drawn": 0, "rate_year": 0.12},
        "can_cut": {"payroll": 0, "other": 0, "lag_days": 30},
        "insurance": {"credit_cover": 0, "interruption_cover": 0, "interruption_wait_days": 0, "cyber_cover": 0},
    }
    company.update(copy.deepcopy(changes))
    return company


def idle(**changes):
    """Sells nothing and pays nothing except what the test adds. Cash 5,000."""
    empty = {"revenue_per_day": 0, "cash": 5000, "payroll_month": 0, "rent_month": 0, "other_fixed_month": 0,
             "owner_month": 0}
    empty.update(changes)
    return base(**empty)


def event(kind, day, target=None, size=None, duration=1, share=0.0):
    """No size = null, which is 0. In a credit cut the size is left out, which is the whole line (13.7)."""
    out = {"type": kind, "target": target, "day": day, "size": size, "duration": duration, "share": share}
    if kind == "credit_cut" and size is None:
        del out["size"]
    return out


def run(company, *events, path=None, H=365, opts=None):
    return simulate(company, list(events), ONES if path is None else path, H, opts)


LIBRARY = {"blows": [
    {"type": "customer_lost", "rate": 0.10, "size": [0.3, 0.9, 1.0], "duration": [1, 1]},
    {"type": "customer_late", "rate": 0.30, "size": [25, 70, 180], "duration": [60, 180],
     "travels_with": [{"type": "customer_lost", "s": 0.2}]},
    {"type": "demand_fall", "rate": 0.15, "size": [0.12, 0.35, 0.8], "duration": [90, 240],
     "travels_with": [{"type": "customer_late", "s": 0.3}, {"type": "credit_cut", "s": 0.15}]},
    {"type": "supplier_fails", "rate": 0.08, "size": [1, 1, 1], "duration": [20, 60]},
    {"type": "input_price", "rate": 0.25, "size": [0.10, 0.35, 1.0], "duration": [90, 270]},
    {"type": "cyberattack", "rate": 0.10, "size": [2, 15, 90], "duration": [5, 21], "share": 0.5,
     "travels_with": [{"type": "lawsuit", "s": 0.1}]},
    {"type": "key_person", "rate": 0.12, "size": [3, 10, 40], "duration": [60, 150], "share": 0.1},
    {"type": "credit_cut", "rate": 0.05, "size": [1, 1, 1], "duration": [365, 365]},
    {"type": "rates_up", "rate": 0.20, "size": [0.02, 0.05, 0.15], "duration": [180, 365]},
    {"type": "premises_stop", "rate": 0.04, "size": [5, 30, 120], "duration": [10, 60], "share": 0.8},
    {"type": "lawsuit", "rate": 0.05, "size": [5, 40, 200], "duration": [1, 1]},
    {"type": "channel_closed", "rate": 0.06, "size": [1, 1, 1], "duration": [30, 120]},
    {"type": "staff_cost", "rate": 0.20, "size": [0.05, 0.15, 0.4], "duration": [365, 365]},
    {"type": "currency", "rate": 0.15, "size": [0.08, 0.25, 0.8], "duration": [120, 365]},
]}

CONTEXT = {"channels": [{"id": "shop", "name": "Shop", "share": 0.6}, {"id": "web", "name": "Web", "share": 0.3},
                        {"id": "fair", "name": "Fair", "share": 0.05}],
           "systems_share": 0.5, "key_person_share": 0.15, "premises_share": 0.7}


def bakery(**changes):
    """An invented food maker with thin margins, used by stress, why, reverse and protect."""
    company = {
        "name": "Invented Foods", "sector": "food", "currency": "X", "start_day": 60, "revenue_per_day": 4000,
        "season": [0.9, 0.9, 1, 1, 1, 0.95, 0.95, 1, 1, 1.05, 1.1, 1.3], "cash": 60000,
        "customers": [{"id": "big", "name": "Big", "share": 0.35, "pays_in_days": 60, "crowd": False},
                      {"id": "mid", "name": "Mid", "share": 0.15, "pays_in_days": 45, "crowd": False},
                      {"id": "rest", "name": "Rest", "share": 0.50, "pays_in_days": 3, "crowd": True}],
        "suppliers": [{"id": "flour", "name": "Flour", "cost_rate": 0.28, "paid_in_days": 30, "stops_share": 0.6,
                       "buffer_days": 12, "replace_days": 25},
                      {"id": "box", "name": "Boxes", "cost_rate": 0.07, "paid_in_days": 45, "stops_share": 0.2,
                       "buffer_days": 20, "replace_days": 15}],
        "other_variable_rate": 0.12,
        "payroll_month": 34000, "rent_month": 7000, "other_fixed_month": 9000, "owner_month": 6000,
        "loans": [{"id": "oven", "balance": 60000, "payment_month": 2600, "months_left": 26}],
        "line": {"limit": 30000, "drawn": 8000, "rate_year": 0.14},
        "can_cut": {"payroll": 0.2, "other": 0.25, "lag_days": 30},
        "insurance": {"credit_cover": 0, "interruption_cover": 0, "interruption_wait_days": 3, "cyber_cover": 0},
    }
    company.update(copy.deepcopy(changes))
    return company


def random_company(rng):
    def ids(prefix, n):
        return [f"{prefix}{i}" for i in range(n)]
    revenue = 10 ** rng.uniform(2, 6)
    month = revenue * 30.4375
    suppliers = [{"id": i, "name": i, "cost_rate": rng.uniform(0, 0.25), "paid_in_days": rng.choice([0, 7, 30, 60, 90]),
                  "stops_share": rng.choice([0, 0.2, 0.7, 1]), "buffer_days": rng.randint(0, 40),
                  "replace_days": rng.randint(0, 120)} for i in ids("s", rng.randint(0, 4))]
    return {
        "name": "random", "sector": "", "currency": "X", "start_day": rng.randint(0, 364), "revenue_per_day": revenue,
        "season": [rng.uniform(0.3, 2) for _ in range(12)], "cash": month * rng.uniform(0, 3),
        "customers": [{"id": i, "name": i, "share": rng.uniform(0.02, 1), "crowd": rng.random() < 0.2,
                       "pays_in_days": rng.choice([0, 1, 15, 30, 45, 60, 90, 120, 400])}
                      for i in ids("c", rng.randint(1, 5))],
        "suppliers": suppliers, "other_variable_rate": rng.uniform(0, 0.2),
        "payroll_month": month * rng.uniform(0, 0.3), "rent_month": month * rng.uniform(0, 0.1),
        "other_fixed_month": month * rng.uniform(0, 0.1), "owner_month": month * rng.uniform(0, 0.08),
        "loans": [{"id": i, "balance": 1, "payment_month": month * rng.uniform(0, 0.05),
                   "months_left": rng.randint(0, 20)} for i in ids("l", rng.randint(0, 2))],
        "line": {"limit": month * 0.6, "drawn": month * rng.uniform(0, 0.6), "rate_year": rng.uniform(0, 0.4)},
        "can_cut": {"payroll": rng.uniform(0, 0.5), "other": rng.uniform(0, 0.6), "lag_days": rng.randint(0, 60)},
        "insurance": {"credit_cover": rng.choice([0, 0.8]), "interruption_cover": rng.choice([0, 0.7]),
                      "interruption_wait_days": rng.randint(0, 5), "cyber_cover": rng.choice([0, 0.5])},
    }


def random_events(rng, company, how_many=8, H=365):
    sizes = {"customer_lost": (0, 1), "customer_late": (0, 90), "demand_fall": (0, 1), "supplier_fails": (0, 1),
             "input_price": (0, 1), "cyberattack": (0, 40), "key_person": (0, 40), "credit_cut": (0, 1),
             "rates_up": (0, 0.2), "premises_stop": (0, 40), "lawsuit": (0, 100), "channel_closed": (0, 1),
             "staff_cost": (0, 0.5), "currency": (0, 0.6)}
    events = []
    for _ in range(rng.randint(0, how_many)):
        kind = rng.choice(list(sizes))
        target = None
        if kind.startswith("customer"):
            target = rng.choice(company["customers"])["id"]
        if kind == "supplier_fails":
            if not company["suppliers"]:
                continue
            target = rng.choice(company["suppliers"])["id"]
        if kind == "input_price" and company["suppliers"] and rng.random() < 0.7:
            target = rng.choice(company["suppliers"])["id"]
        if kind == "channel_closed":
            target = "web"
        events.append(event(kind, rng.randint(0, H + 5), target, rng.uniform(*sizes[kind]), rng.randint(1, 200),
                            rng.random()))
    return events


def add_extras(rng, company, events):
    """Section 10 and the additions of the third round, some in each case."""
    month = company["revenue_per_day"] * 30.4375
    some = lambda value, otherwise=0: value if rng.random() < 0.6 else otherwise
    left = 1.0
    for c in company["customers"]:
        if rng.random() < 0.3:
            c["pays_in_days"] = -rng.choice([1, 15, 60, 180])
        c["payroll_share"] = some(rng.uniform(0, left))
        left -= c["payroll_share"]
    for s in company["suppliers"]:
        s["stock_days"] = some(rng.choice([1, 20, 100, 365]))
    company["grow_costs"] = some(rng.random())
    company["tax_month"] = some(month * rng.uniform(0, 0.05))
    company["scheduled"] = [{"day": rng.randint(0, 370), "amount": month * rng.uniform(0, 0.3)} for _ in range(rng.randint(0, 3))]
    company["can_cut"]["notice_days"] = rng.choice([0, 30, 60, 150])
    company["insurance"]["credit_wait_days"] = rng.choice([0, 30, 90, 200])
    company["insurance"]["cyber_interruption_cover"] = rng.choice([0, 0.4, 0.9])
    for e in events:
        if e["type"] == "customer_lost" and rng.random() < 0.7:
            e["regain"], e["regain_days"] = rng.random(), rng.choice([0, 20, 90, 365])
    return {"grace_days": rng.choice([3, 10, 20]), "keep_going": rng.random() < 0.5,
            "protection_one_off": some(month * 0.05), "protection_yearly": some(month * 0.12)}


def add_v14(rng, company, events, H=365, everything=False):
    """Section 13, some in each case or all of it. Returns the events, in another order, the cut of the wages by day (or
    None), and what was put in."""
    month, put = company["revenue_per_day"] * 30.4375, []

    def some(name):
        if everything or rng.random() < 0.3:
            put.append(name)
            return True

    events, owner = list(events), company["owner_month"]
    if some("owner_keeps"):
        company["owner_keeps"] = [rng.choice([0, owner, owner * rng.random()]) for _ in range(rng.randint(1, 12))]
    if some("two credit cuts"):
        company["line"]["drawn"] = company["line"]["limit"] * rng.choice([0, 0.5, 1]) * rng.random()
        first = rng.randint(0, 250)
        for day in (first, first + rng.choice([0, 0, 10, 59, 60, 61, 100])):
            events.append(event("credit_cut", day, size=rng.choice([1, rng.random(), rng.random(), rng.random()])))
    if some("same day"):
        day, who = rng.randint(0, 250), rng.choice(company["customers"])["id"]
        company["insurance"].update(interruption_cover=rng.choice([0, 0.6, 1]), cyber_interruption_cover=rng.choice([0, 0.3, 0.9]))
        lost = lambda: dict(event("customer_lost", day, who, rng.random()), regain=rng.random(),
                            regain_days=rng.choice([0, 20, 90]))
        late = lambda: event("customer_late", day, who, rng.uniform(0, 90), rng.randint(1, 200))
        stop = lambda kind: event(kind, day, None, rng.uniform(0, 40), rng.randint(5, 200), rng.random())
        groups = [[lost(), lost()], [lost(), late()], [stop("premises_stop"), stop("cyberattack")],
                  [event("credit_cut", day, size=rng.random()), event("credit_cut", day, size=rng.random())]]
        for group in rng.sample(groups, rng.randint(1, 4)):
            events += group
        places = rng.sample(range(200), len(events))
        for e, index in zip(events, places):
            e["blow_index"] = index
        kind = rng.random()
        if kind < 0.1:                                       # two halves of a blow: the same index
            events[-1]["blow_index"] = events[-2]["blow_index"]
        elif kind < 0.2:                                     # one that does not say it: its place in the list
            del events[rng.randrange(len(events))]["blow_index"]
        rng.shuffle(events)
    table = [rng.random() for _ in range(H)] if some("payroll_cut_on") else None
    return events, table, put


def random_case(seed, hard=False, extras=False):
    """`hard`: little cash, a short line and a large payroll, so that many get into trouble."""
    rng = random.Random(seed)
    company = random_company(rng)
    if hard:
        company["cash"] *= 0.15
        company["payroll_month"] *= 2.5
        for key in ("limit", "drawn"):
            company["line"][key] *= 0.3
    events, path = random_events(rng, company), [rng.uniform(0.6, 1.4) for _ in range(12)]
    if extras:
        return company, events, path, add_extras(rng, company, events)
    return company, events, path
