import contextlib
import copy
import io
import json
import math
import os
import tempfile
import unittest

import cli
from tests.helpers import CONTEXT, LIBRARY, bakery, base, event, random_case, run
from engine_check.blows import build_blows, path_events, sales_path
from engine_check.protect import Evaluator, exact, protect
from engine_check.reverse import pair_chance, reverse, triple_chance
from engine_check.simulate import simulate
from engine_check.stress import ones, stress
from engine_check.why import smallest_cause, why


def purse(**changes):
    """+100 a day, all terms 0, no fixed costs, nothing to cut. Cash 10,000."""
    c = base(cash=10000, other_variable_rate=0, payroll_month=0, rent_month=0, other_fixed_month=0, owner_month=0,
             customers=[{"id": "A", "name": "A", "share": 1, "pays_in_days": 0, "crowd": True}],
             suppliers=[{"id": "S", "name": "S", "cost_rate": 0.9, "paid_in_days": 0, "stops_share": 0,
                         "buffer_days": 0, "replace_days": 0}])
    c.update(changes)
    return c


def only(*blows):
    """A library where each blow is a one-off cost of `size` days of sales (share 0, one day)."""
    return {"blows": [{"type": kind, "rate": rate, "size": [size, size, top], "duration": [1, 1], "share": 0,
                       "travels_with": travels} for kind, rate, size, top, travels in blows]}


class Stress(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = stress(bakery(), CONTEXT, LIBRARY, paths=300, seed=1)

    def test_shape(self):
        r = self.r
        self.assertTrue(0.02 < r["broke_share"] < 0.98, r["broke_share"])
        self.assertEqual(r["broken_by_day"], sorted(r["broken_by_day"]))
        self.assertAlmostEqual(r["broken_by_day"][-1], r["broke_share"])
        for day in range(365):
            bands = [r["bands"][q][day] for q in ("5", "25", "50", "75", "95")]
            self.assertEqual(bands, sorted(bands))
        self.assertEqual(len(r["examples"]), 60)
        self.assertAlmostEqual(sum(r["blows_share"].values()), 1)

    def test_same_seed_same_result(self):
        again = stress(bakery(), CONTEXT, LIBRARY, paths=40, seed=1)
        for a, b in zip(again["examples"], self.r["examples"]):     # path p does not depend on how many paths there are
            self.assertEqual((a["events"], a["broke"]), (b["events"], b["broke"]))
        other = stress(bakery(), CONTEXT, LIBRARY, paths=40, seed=2)
        self.assertNotEqual([x["events"] for x in again["examples"]], [x["events"] for x in other["examples"]])

    def test_no_blows_nothing_breaks(self):
        r = stress(purse(), {}, {"blows": []}, paths=5)
        self.assertEqual((r["broke_share"], r["median_break_day"], r["blows_share"]), (0, None, {0: 1.0}))


class Why(unittest.TestCase):
    def test_by_hand(self):
        # Cash 10,000 + 100 a day. Costs of 4,000 (day 10), 5,000 (day 20) and 9,000 (day 30): on day 30 there are
        # 13,100 - 18,000 < 0. Latest first: without the 9,000 it does not break, so it stays. Without the 5,000:
        # 13,100 - 13,000 = 100 >= 0, it stays. Without the 4,000: 13,100 - 14,000 = -900, 9 days to recover: on day 39
        # the cash is 0, survives, so it stays. Three blows. With 4,200 the first one is still needed; with a last blow
        # of 13,000 it breaks alone.
        def e(index, kind, day, size):
            return dict(event(kind, day, size=size), index=index)
        three = [e(0, "lawsuit", 10, 4), e(1, "cyberattack", 20, 5), e(2, "key_person", 30, 9)]
        self.assertEqual(run(purse(), *three)["broke"], 30)
        self.assertEqual([x["index"] for x in smallest_cause(purse(), three, ones(365))], [0, 1, 2])
        alone = three[:2] + [e(2, "key_person", 30, 15)]
        self.assertEqual([x["index"] for x in smallest_cause(purse(), alone, ones(365))], [2])

    def test_minimal_in_the_sample(self):
        r = why(bakery(), CONTEXT, LIBRARY, paths=60, seed=1)
        self.assertGreater(r["analysed"], 0)
        self.assertAlmostEqual(sum(r["needs"].values()), 1)
        self.assertEqual(sum(c["paths"] for c in r["causes"]), r["analysed"])
        blows = build_blows(bakery(), CONTEXT, LIBRARY)
        for p in range(60):
            events, sales = path_events(blows, 1, p), sales_path(1, p)
            if simulate(bakery(), events, sales)["broke"] is None:
                continue
            cause = smallest_cause(bakery(), events, sales)
            self.assertIsNotNone(simulate(bakery(), cause, sales)["broke"])

    def test_sales_alone(self):
        r = why(purse(cash=0, rent_month=9000), {}, only(("lawsuit", 5, 1, 1, [])), paths=5)
        self.assertEqual(r["needs"]["0"], 1.0)
        self.assertEqual(r["causes"][0]["blows"], [])


class Reverse(unittest.TestCase):
    def test_alone_and_limit(self):
        # A cost of 1,000 s on day 0: cash on day 9 = 10,000 + 1,000 - 1,000 s < 0 -> breaks when s > 11.
        # On day 30 there are 3,000 more: day 0 is the worst.
        r = reverse(purse(), {}, only(("lawsuit", 0.1, 15, 20, []), ("cyberattack", 0.1, 5, 8, [])))
        a, b = r["alone"]
        self.assertEqual((a["start"], a["broke"], a["days_it_lasts"]), (0, 0, 0))
        self.assertAlmostEqual(a["limit"], 11, places=5)
        self.assertAlmostEqual(a["chance_per_year"], 1 - math.exp(-0.1))
        # 5 days of sales do not break it, nor does the maximum of 8. Lowest cash 10,000 + 100 - 5,000.
        self.assertEqual((b["broke"], b["limit"], b["start"]), (None, None, 0))
        self.assertAlmostEqual(b["min_cash"], 5100)
        self.assertEqual((r["pairs"], r["triples"]), ([], []))

    def test_pairs(self):
        # 6,000 + 6,000 on day 0: day 9 has 11,000 - 12,000 < 0, breaks. Alone, neither does. 30 days apart they do not
        # either: day 30 has 13,100 - 12,000 > 0.
        travels = [{"type": "cyberattack", "s": 0.5}]
        r = reverse(purse(), {}, only(("lawsuit", 0.1, 6, 6, travels), ("cyberattack", 0.2, 6, 6, []),
                                      ("key_person", 0.3, 1, 1, [])))
        self.assertEqual(len(r["pairs"]), 1)
        pair = r["pairs"][0]
        self.assertEqual([(b["type"], b["day"]) for b in pair["blows"]], [("lawsuit", 0), ("cyberattack", 0)])
        self.assertEqual(pair["broke"], 0)
        pa, pb = 1 - math.exp(-0.1), 1 - math.exp(-0.2)
        self.assertAlmostEqual(pair["chance_per_year"], pa * pb + pa * 0.5 * (1 - pb))
        self.assertEqual(r["triples"], [])                   # key_person is so small that it adds nothing of its own

    def test_triples(self):
        # 4,000 each: two are 8,000 < 11,000, three are 12,000 > 11,000.
        r = reverse(purse(), {}, only(("lawsuit", 0.1, 4, 4, []), ("cyberattack", 0.2, 4, 4, []),
                                      ("key_person", 0.3, 4, 4, [])))
        self.assertEqual(r["pairs"], [])
        self.assertEqual(len(r["triples"]), 1)
        self.assertEqual({b["day"] for b in r["triples"][0]["blows"]}, {0})
        expected = math.prod(1 - math.exp(-x) for x in (0.1, 0.2, 0.3))
        self.assertAlmostEqual(r["triples"][0]["chance_per_year"], expected)

    def test_chances_are_capped(self):
        blows = build_blows(base(), {}, only(("lawsuit", 0.1, 1, 1, [{"type": "cyberattack", "s": 1.0}]),
                                             ("cyberattack", 0.01, 1, 1, [{"type": "lawsuit", "s": 1.0}]),
                                             ("key_person", 0.2, 1, 1, [])))
        a, b, c = blows
        self.assertAlmostEqual(pair_chance(a, b), 1 - math.exp(-0.01))
        self.assertLessEqual(triple_chance(a, b, c), min(pair_chance(a, b), pair_chance(a, c), pair_chance(b, c)))

    def test_a_company_that_breaks_alone(self):
        # 9,000 of rent against 3,000 a month: no set of blows is a smallest cause.
        r = reverse(purse(rent_month=9000), {}, only(("lawsuit", 0.1, 1, 2, []), ("cyberattack", 0.1, 1, 2, [])))
        self.assertIsNotNone(r["without_blows"]["broke"])
        self.assertEqual((r["pairs"], r["triples"]), ([], []))


def add(key, amount):
    def change(company):
        company[key] += amount
        return company
    return change


def insure(**cover):
    def change(company):
        company["insurance"].update(cover)
        return company
    return change


def lighter_customer(company):
    company["customers"][0]["share"] = 0.02                  # under 5 %: its two blows leave the list
    company["customers"][2]["share"] = 0.83
    return company


def rarer(kind, factor):
    def change(blows):
        return [dict(b, rate=b["rate"] * factor) if b["type"] == kind else b for b in blows]
    return change


def shop(free=False):
    price = (lambda x: 0) if free else (lambda x: x)
    return [
        {"id": "reserve", "levels": [{"name": "20 days", "cost": price(3000), "company": add("cash", 60000)},
                                     {"name": "40 days", "cost": price(6500), "company": add("cash", 130000)}]},
        {"id": "insurance", "levels": [{"name": "stop and cyber", "cost": price(5000),
                                        "company": insure(interruption_cover=0.8, cyber_cover=0.8)}]},
        {"id": "credit", "levels": [{"name": "80 %", "cost": price(4000), "company": insure(credit_cover=0.8)}]},
        {"id": "backups", "levels": [{"name": "tested", "cost": price(2500), "blows": rarer("cyberattack", 0.3),
                                      "context": lambda x: dict(x, systems_share=0.2)}]},
        {"id": "customer", "levels": [{"name": "lighter", "cost": price(8000), "company": lighter_customer}]},
    ]


class Protect(unittest.TestCase):
    PATHS = 40

    def test_same_luck(self):
        # Taking a customer out of the list must not change the day of any other blow.
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, shop(), paths=1)
        _, before = ev.changed((0, 0, 0, 0, 0))
        _, after = ev.changed((0, 0, 0, 0, 1))
        self.assertEqual(len(before) - len(after), 2)
        for p in range(200):
            gone = {("customer_lost", "big"), ("customer_late", "big")}
            a = [e for e in path_events(before, 1, p) if (e["type"], e["target"]) not in gone]
            b = path_events(after, 1, p)
            extra = [e for e in a if e not in b]
            for e in extra:                                  # only what the customer pulled may differ
                self.assertIn("big", [x["target"] for x in path_events(before, 1, p)], e)

    def test_free_protection_never_lowers_survival(self):
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, shop(free=True), paths=self.PATHS)
        nothing = ev.survival((0,) * 5)
        for i, p in enumerate(shop()):
            for level in range(1, len(p["levels"]) + 1):
                plan = tuple(level if j == i else 0 for j in range(5))
                self.assertGreaterEqual(ev.survival(plan), nothing, p["id"])
        self.assertGreater(ev.survival((2, 1, 1, 1, 1)), nothing)

    def test_cost_is_paid(self):
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, shop(), paths=1)
        company, _ = ev.changed((1, 0, 0, 1, 0))
        self.assertEqual(company["rent_month"], 7000 + 5500 / 12)
        self.assertEqual(company["cash"], 120000)
        self.assertEqual(ev.company, bakery())               # the original is not touched

    def test_search_against_all_the_plans(self):
        args = (bakery(), CONTEXT, LIBRARY, shop())
        found = protect(*args, paths=self.PATHS, budget=16000, steps=6)
        every = exact(*args, paths=self.PATHS, budget=16000)
        self.assertEqual(every["plans_measured"], 3 * 2 * 2 * 2 * 2)
        for frontier in (found["frontier"], every["frontier"]):
            costs = [p["cost"] for p in frontier]
            alive = [p["survival"] for p in frontier]
            self.assertEqual((costs, alive), (sorted(set(costs)), sorted(set(alive))))
        for p in found["frontier"]:                          # the search never beats the enumeration
            best = max(q["survival"] for q in every["frontier"] if q["cost"] <= p["cost"] + 1e-9)
            self.assertLessEqual(p["survival"], best)
        self.assertEqual(found["best_for_budget"]["survival"], every["best_for_budget"]["survival"])

    def test_target(self):
        r = protect(purse(), {}, only(("lawsuit", 2, 15, 15, [])), [
            {"id": "a", "levels": [{"name": "small", "cost": 10, "company": add("cash", 1000)},
                                   {"name": "big", "cost": 30, "company": add("cash", 6000)}]}], paths=30, target=1.0)
        # A cost of 15,000 breaks 10,000 + 100 a day until day 39; with 6,000 more never.
        self.assertEqual(r["cheapest_for_target"]["plan"], [2])

    def test_too_many_plans(self):
        many = [{"id": str(i), "levels": [{"cost": 1}]} for i in range(13)]
        with self.assertRaises(ValueError):
            exact(purse(), {}, only(("lawsuit", 1, 1, 1, [])), many, paths=1)


class CommandLine(unittest.TestCase):
    def cases(self, n=12):
        out = []
        for seed in range(n):
            company, events, path = random_case(seed)
            r = simulate(company, events, path)
            result = {k: r[k] for k in ("broke", "min_cash", "min_cash_day", "cash", "drawn", "sales_total", "reacted")}
            result["cash"] = [None if math.isnan(x) else x for x in result["cash"]]      # as JSON.stringify writes it
            result["drawn"] = {str(i): None if math.isnan(x) else x for i, x in enumerate(result["drawn"])}
            out.append({"company": company, "events": events, "sales_path": path, "opts": {}, "result": result})
        return out

    def call(self, content, *flags):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "cases.json")
            with open(path, "w", encoding="utf-8") as f:
                json.dump(content, f)
            text = io.StringIO()
            with contextlib.redirect_stdout(text):
                code = cli.main([*flags, path])
        return code, text.getvalue()

    def test_compare_equal(self):
        code, text = self.call(self.cases(), "--compare")
        self.assertEqual(code, 0, text)
        self.assertIn("cases: 12", text)

    def test_compare_finds_the_case_and_the_day(self):
        cases = self.cases()
        for day in range(20, 365):
            if cases[7]["result"]["cash"][day] is not None:
                cases[7]["result"]["cash"][day] += 0.01 * cases[7]["company"]["revenue_per_day"]
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn("case 7, day 20, cash", text)

    def test_compare_finds_a_different_break(self):
        cases = self.cases(40)
        i = next(i for i, c in enumerate(cases) if c["result"]["broke"] is None)
        cases[i]["result"]["broke"] = 100
        cases[i]["result"]["cash"][110:] = [None] * 255
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn(f"case {i}, day 110, cash", text)

    def test_other_fields_do_not_hide_the_cash(self):
        cases = self.cases()
        cases[2]["result"]["reacted"] = 999
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn("daily cash: all the cases agree", text)
        self.assertIn("reacted: 1", text)

    def test_show(self):
        code, text = self.call({"company": base(), "events": [event("lawsuit", 100, size=10)]})
        self.assertEqual(code, 0)
        self.assertIn("364\t128500.000000", text)


if __name__ == "__main__":
    unittest.main()
