"""The same simulation, sooner. For stress, why, reverse and protect; simulate.py stays as the reference.

What is sold, collected and owed does not depend on the cash, so it is worked out for the whole year with arrays.
Only the line, the management reaction and the break depend on the cash of the day before: a short loop does them.
tests/test_fast.py checks that both give the same on random companies.
"""
import math

import numpy as np

from .simulate import (DAYS_PER_MONTH, INTERRUPTIONS, NAN, ONE_OFF, STOPS, InputError, check_company, check_events,
                       check_options, not_under_zero, round_half_up, season, sum_of)


class Fast:
    """One company prepared once; run(events, sales_path) as many times as needed."""

    def __init__(self, company, H=365, opts=None):
        self.H = H
        self.grace_days, self.one_off_day_0 = check_options(opts)
        self.co = co = check_company(company)
        revenue = co["revenue_per_day"]
        self.month_of = np.array([math.floor(t / DAYS_PER_MONTH) for t in range(H)], dtype=int)
        self.normal_day = revenue * np.array([season(co, t) for t in range(H)])
        self.months_needed = math.ceil(H / DAYS_PER_MONTH)

        def before(days):                                    # sales of the days before day 0, by day k when they are due
            return revenue * np.array([season(co, k - days) for k in range(days)], dtype=float)

        self.opening_book = {c["id"]: c["share"] * before(c["pays_in_days"]) for c in co["customers"]}
        self.opening_outflow = np.zeros(H)
        for s in co["suppliers"]:
            due = s["cost_rate"] * before(s["paid_in_days"])[:H]
            self.opening_outflow[:len(due)] += due
        self.margin = not_under_zero(1 - co["other_variable_rate"] - sum_of([s["cost_rate"] for s in co["suppliers"]]))
        self.pay_days = list(range(29, H, 30))
        self.loans = [sum_of([l["payment_month"] for l in co["loans"] if n < l["months_left"]])
                      for n in range(len(self.pay_days))]
        fixed_day = (co["payroll_month"] + co["rent_month"] + co["other_fixed_month"]
                     + co["owner_month"]) / DAYS_PER_MONTH
        line = co["line"]
        self.react_below = min(30 * fixed_day, 0.5 * (co["cash"] + line["limit"] - line["drawn"]))

    def _collected(self, customer, events, sales):
        """What the customer pays on each day. `events`: the delays and the loss of this customer."""
        H, terms = self.H, customer["pays_in_days"]
        opening = self.opening_book[customer["id"]]
        if not events:
            out = np.zeros(H)
            out[:terms] = opening[:H]
            if terms < H:
                out[terms:] += sales[:H - terms]
            return out, []
        extra = np.zeros(H, dtype=int)
        moves = 0
        for e in events:
            if e["type"] == "customer_late":
                extra[e["day"]:e["until"]] += round_half_up(e["size"])
                moves += round_half_up(e["size"])
        book = np.zeros(H + terms + 2 * moves + 1)
        book[:terms] = opening
        due = np.arange(H) + terms + extra
        erased = []
        done = 0
        for e in sorted(events, key=lambda x: x["day"]):
            day = e["day"]
            book += np.bincount(due[done:day], weights=sales[done:day], minlength=len(book))
            done = day
            if e["type"] == "customer_lost":
                gone = book[day:] * min(1.0, e["size"])
                book[day:] -= gone
                erased.append((day, float(gone.sum())))
            else:
                late = round_half_up(e["size"])
                if late:
                    owed = book[day:len(book) - late].copy()
                    book[day:day + late] = 0.0
                    book[day + late:] = owed
        book += np.bincount(due[done:], weights=sales[done:], minlength=len(book))
        return book[:H], erased

    def run(self, raw_events, sales_path):
        H, co = self.H, self.co
        insurance = co["insurance"]
        events = check_events(raw_events, co, H)
        path = np.array(sales_path, dtype=float)
        if len(path) < self.months_needed or not np.all(np.isfinite(path)) or np.any(path < 0):
            raise InputError("sales_path: one multiplier per month, finite and not negative")

        # Demand and operations.
        demand = self.normal_day * path[self.month_of]
        ops, ops_without = np.ones(H), np.ones(H)
        by_customer = {}
        extra_in = np.zeros(H + 91)                          # insurance received less one-off costs
        extra_in[0] -= self.one_off_day_0
        cuts = {}
        dues = set()
        for e in events:
            kind, day, until = e["type"], e["day"], e["until"]
            if kind in ONE_OFF:
                cost = e["size"] * co["revenue_per_day"]
                extra_in[day] -= cost
                if kind == "cyberattack":
                    extra_in[day + 45] += insurance["cyber_cover"] * cost
            if kind == "demand_fall":
                demand[day:until] *= not_under_zero(1 - e["size"])
            elif kind in STOPS:
                factor = not_under_zero(1 - e["share"])
                ops[day:until] *= factor
                if kind in INTERRUPTIONS:                    # only until its wait is over
                    ops_without[day:min(until, day + insurance["interruption_wait_days"])] *= factor
                else:
                    ops_without[day:until] *= factor
            elif kind == "supplier_fails":
                factor = not_under_zero(1 - e["stops_share"])
                ops[e["stops_from"]:until] *= factor
                ops_without[e["stops_from"]:until] *= factor
            elif kind in ("customer_lost", "customer_late"):
                by_customer.setdefault(e["target"], []).append(e)
            elif kind == "credit_cut":
                cuts[day] = True
                dues.add(day + 60)

        # Customers.
        sold = demand * ops
        buying = np.zeros(H)
        net = np.zeros(H)
        for c in co["customers"]:
            own = by_customer.get(c["id"], [])
            share = np.full(H, c["share"])
            for e in own:
                if e["type"] == "customer_lost":
                    share[e["day"]:] = 0.0
            buying += share
            collected, erased = self._collected(c, own, sold * share)
            net += collected
            for day, amount in erased:
                extra_in[day + 90] += insurance["credit_cover"] * amount
        sales = sold * buying
        if insurance["interruption_cover"] > 0 and H > 45:
            taken = demand * buying * (ops_without - ops) * insurance["interruption_cover"] * self.margin
            extra_in[45:H] += taken[:H - 45]

        # Suppliers and other variable costs.
        outflow = self.opening_outflow.copy()
        for s in co["suppliers"]:
            cost = sales * s["cost_rate"]
            for e in events:
                if e["type"] == "supplier_fails" and e["target"] == s["id"]:
                    cost[e["day"]:e["until"]] *= 1.15
                elif (e["type"] == "input_price" and e["target"] in (None, s["id"])) or e["type"] == "currency":
                    cost[e["day"]:e["until"]] *= 1 + e["size"]
            if s["paid_in_days"] < H:
                outflow[s["paid_in_days"]:] += cost[:H - s["paid_in_days"]]
        net += extra_in[:H] - outflow - sales * co["other_variable_rate"]
        return self._cash(net.tolist(), sales, events, cuts, dues)

    def _cash(self, net, sales, events, cuts, dues):
        """Steps 5 to 10: what depends on the cash."""
        H, co = self.H, self.co
        opening, line = co["cash"], co["line"]
        cash, limit, drawn = opening, line["limit"], line["drawn"]
        keep_payroll = not_under_zero(1 - co["can_cut"]["payroll"])
        keep_other = not_under_zero(1 - co["can_cut"]["other"])
        lag = max(1, co["can_cut"]["lag_days"])
        severance = co["payroll_month"] * co["can_cut"]["payroll"]
        react_below, grace_days = self.react_below, self.grace_days
        reacts_on, short, broke, last_day = None, 0, None, H - 1
        min_cash = min_room = math.inf
        min_cash_day = min_room_day = None
        cash_series, drawn_series = [NAN] * H, [NAN] * H
        for t in range(H):
            at_start = drawn
            if t in cuts:
                limit = at_start
            cash += net[t]
            if t % 30 == 29:
                payroll, rate = co["payroll_month"], line["rate_year"]
                for e in events:
                    if e["day"] <= t < e["until"]:
                        if e["type"] == "staff_cost":
                            payroll *= 1 + e["size"]
                        elif e["type"] == "rates_up":
                            rate += e["size"]
                if reacts_on is not None and t >= reacts_on:
                    cash -= payroll * keep_payroll + co["other_fixed_month"] * keep_other
                else:
                    cash -= payroll + co["other_fixed_month"] + co["owner_month"]
                cash -= co["rent_month"] + self.loans[t // 30] + at_start * rate / 12
            if t == reacts_on:
                cash -= severance
            if t in dues:
                cash -= drawn
                drawn = limit = 0.0
            if cash < 0:
                draw = min(-cash, limit - drawn)
                if draw > 0:
                    drawn += draw
                    cash += draw
            elif drawn > 0 and cash > opening:
                repay = min(drawn, cash - opening)
                drawn -= repay
                cash -= repay
            room = cash + limit - drawn
            if reacts_on is None and room < react_below:
                reacts_on = t + lag
            if cash < min_cash:
                min_cash, min_cash_day = cash, t
            if room < min_room:
                min_room, min_room_day = room, t
            cash_series[t] = cash
            drawn_series[t] = drawn
            if cash < -1e-9:
                short += 1
                if short >= grace_days:
                    broke, last_day = t - grace_days + 1, t
                    break
            else:
                short = 0
        return {
            "broke": broke, "min_cash": min_cash, "min_cash_day": min_cash_day,
            "min_room": min_room, "min_room_day": min_room_day,
            "cash": cash_series, "drawn": drawn_series,
            "sales_total": float(sales[:last_day + 1].sum()),
            "reacted": reacts_on if reacts_on is not None and reacts_on <= last_day else None,
            "last_day": last_day,
        }
