import contextlib
import copy
import io
import json
import math
import os
import tempfile
import unittest

import cli
from tests.helpers import CONTEXT, LIBRARY, ONES, bakery, base, event, random_case, run
from engine_check.blows import build_blows, path_events, sales_path
from engine_check.protect import Evaluator, exact, protect
from engine_check.reverse import bad_event, pair_chance, reverse, triple_chance, worst
from engine_check.fast import Fast
from engine_check.simulate import InputError, simulate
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
        self.assertEqual([x["index"] for x in smallest_cause(Fast(purse()), three, ones(365))], [0, 1, 2])
        alone = three[:2] + [e(2, "key_person", 30, 15)]
        self.assertEqual([x["index"] for x in smallest_cause(Fast(purse()), alone, ones(365))], [2])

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
            self.minimal(bakery(), smallest_cause(Fast(bakery()), events, sales), sales)

    def minimal(self, company, cause, sales):
        self.assertIsNotNone(simulate(company, cause, sales)["broke"])
        for e in cause:
            self.assertIsNone(simulate(company, [x for x in cause if x is not e], sales)["broke"])

    def test_minimal_in_random_companies(self):
        # Y1: with one pass, one in some hundreds was not minimal; repeating it, none.
        broken = 0
        for seed in range(400):
            company, events, sales = random_case(seed, hard=True)
            events = [dict(e, index=i) for i, e in enumerate(events)]
            if simulate(company, events, sales)["broke"] is not None:
                broken += 1
                self.minimal(company, smallest_cause(Fast(company), events, sales), sales)
        self.assertGreater(broken, 100)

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
        # 5 days of sales do not break it, nor does the maximum of 8. Lowest room 10,000 + 100 - 5,000 (no line).
        self.assertEqual((b["broke"], b["limit"], b["start"]), (None, None, 0))
        self.assertAlmostEqual(b["min_room"], 5100)
        self.assertEqual((r["pairs"], r["triples"]), ([], []))

    def test_the_worst_start_looks_at_the_room(self):
        # V2: cash 0 and a line of 10,000. A cost of 3,000 always leaves cash 0 while the line is in use, on any start;
        # the room tells them apart. January (31 days) sells nothing, so the first start has the least: 10,000 - 3,000.
        c = purse(cash=0, season=[0] + [12 / 11] * 11, line={"limit": 10000, "drawn": 0, "rate_year": 0})
        r = reverse(c, {}, only(("lawsuit", 0.1, 3, 3, [])))
        a = r["alone"][0]
        self.assertEqual((a["start"], a["broke"]), (0, None))
        self.assertAlmostEqual(a["min_cash"], 0)
        self.assertAlmostEqual(a["min_room"], 7000)

    def test_limit_between_bad_and_max(self):
        # Breaks from 11 on (test_alone_and_limit). Bad 5 does not and max 20 does: 24 steps between 5 and 20.
        library = {"blows": [{"type": "lawsuit", "rate": 0.1, "size": [2, 5, 20], "duration": [1, 1]}]}
        a = reverse(purse(), {}, library)["alone"][0]
        self.assertIsNone(a["broke"])
        self.assertTrue(0 < a["limit"] - 11 <= 15 / 2 ** 24, a["limit"])

    def test_limit_of_a_credit_cut(self):
        # 10,000 drawn of 20,000 and 6,000 in cash, nothing else: on day 60 what is above 20,000 x (1 - size) is paid. It
        # breaks when that passes 6,000: size 0.8. Cut whole, on day 60 at the earliest: the start on day 0.
        c = purse(revenue_per_day=0, cash=6000, line={"limit": 20000, "drawn": 10000, "rate_year": 0})
        library = {"blows": [{"type": "credit_cut", "rate": 0.1, "size": [0.5, 1, 1], "duration": [1, 1]}]}
        a = reverse(c, {}, library)["alone"][0]
        self.assertEqual((a["start"], a["broke"]), (0, 60))
        self.assertAlmostEqual(a["limit"], 0.8, places=6)

    def test_limit_without_size(self):
        # V3: a supplier that fails has no size: null, even if it breaks the company.
        c = purse(cash=100, rent_month=2500)
        c["suppliers"][0].update(stops_share=1, replace_days=60)
        library = {"blows": [{"type": "supplier_fails", "rate": 0.1, "size": [1, 1, 1], "duration": [30, 60]},
                             {"type": "demand_fall", "rate": 0.1, "size": [0.9, 1, 1], "duration": [100, 100]}]}
        a, b = reverse(c, {}, library)["alone"]
        self.assertIsNotNone(a["broke"])
        self.assertIsNone(a["limit"])
        self.assertTrue(0 < b["limit"] < 1)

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

    def test_a_trio_that_a_pair_explains_is_not_a_trio(self):
        # The second and third blows of a trio can fall on days that the search of pairs does not try (30 and 90, for one: its
        # first blow goes on 0, 60, ..). If those two break the company there, the trio is not a smallest cause.
        library = {"blows": [b for b in LIBRARY["blows"] if b["type"] in
                             ("customer_late", "demand_fall", "supplier_fails", "credit_cut", "rates_up", "key_person")]}
        company = bakery(cash=45000)
        r = reverse(company, CONTEXT, library)
        self.assertGreater(len(r["pairs"]) + len(r["triples"]), 3)
        blows = build_blows(company, CONTEXT, library)
        for found in r["pairs"] + r["triples"]:
            events = [bad_event(blows[b["index"]], b["day"]) for b in found["blows"]]
            self.assertEqual(simulate(company, events, ones(365))["broke"], found["broke"])
            for e in events:
                self.assertIsNone(simulate(company, [x for x in events if x is not e], ones(365))["broke"])

    def test_a_tie_goes_to_the_earliest_start(self):
        # A payroll 15 % dearer for a year from day 0, 30 or 60 with the lowest room on the same day: day 0 wins, though rounding
        # may put another a hair lower.
        tries = [(0, None, {"broke": None, "min_room": 35697.03537273682}), (60, None, {"broke": None, "min_room": 35697.03537273673}),
                 (90, None, {"broke": None, "min_room": 38752.3})]
        self.assertEqual(worst(tries, 1000)[0], 0)
        self.assertEqual(worst([(0, None, {"broke": 90, "min_room": -5}), (30, None, {"broke": 80, "min_room": -1})], 1)[0], 30)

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
    company["customers"][0]["share"] = 0.02                  # under 5 %: its two blows stay in the list (P2)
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
        {"id": "backups", "levels": [{"name": "tested", "cost": price(1500), "one_off": price(1000),
                                      "blows": rarer("cyberattack", 0.3),
                                      "context": lambda x: dict(x, systems_share=0.2)}]},
        {"id": "customer", "levels": [{"name": "lighter", "cost": price(8000), "company": lighter_customer}]},
    ]


NOTHING_TO_CUT = {"owner_month": 0, "can_cut": {"payroll": 0, "other": 0, "lag_days": 30}}


class Protect(unittest.TestCase):
    PATHS = 300

    def test_same_luck(self):
        # P2: with a customer under 5 % every blow keeps its place, its index and its day.
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, shop(), paths=1)
        _, _, before = ev.changed((0, 0, 0, 0, 0))
        _, _, after = ev.changed((0, 0, 0, 0, 1))
        self.assertEqual(before, after)
        # The backups change the rate and the share of the attacks, and nothing of the others except what they pulled.
        _, _, backups = ev.changed((0, 0, 0, 1, 0))
        self.assertEqual([b["index"] for b in backups], [b["index"] for b in before])
        self.assertEqual([b for b in backups if b["type"] != "cyberattack"],
                         [b for b in before if b["type"] != "cyberattack"])
        self.assertEqual({b["share"] for b in backups if b["type"] == "cyberattack"}, {0.2})

    def test_removing_a_blow_is_an_error(self):
        remove = [{"id": "x", "levels": [{"cost": 0, "blows": lambda blows: blows[1:]}]}]
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, remove, paths=1)
        with self.assertRaises(InputError):
            ev.survival((1,))

    def test_free_protection_never_lowers_survival(self):
        # Required only with nothing to cut (S14).
        ev = Evaluator(bakery(cash=30000, payroll_month=39000, **NOTHING_TO_CUT), CONTEXT, LIBRARY, shop(free=True),
                       paths=self.PATHS)
        nothing = ev.survival((0,) * 5)
        self.assertTrue(0.1 < nothing < 0.9, nothing)
        for i, p in enumerate(shop()):
            for level in range(1, len(p["levels"]) + 1):
                plan = tuple(level if j == i else 0 for j in range(5))
                self.assertGreaterEqual(ev.survival(plan), nothing, p["id"])
        self.assertGreater(ev.survival((2, 1, 1, 1, 1)), nothing)

    def test_cost_is_paid(self):
        ev = Evaluator(bakery(), CONTEXT, LIBRARY, shop(), paths=1)
        company, opts, _ = ev.changed((1, 0, 0, 1, 0))
        self.assertEqual((company["rent_month"], opts["protection_yearly"], opts["protection_one_off"]), (7000, 4500, 1000))
        self.assertEqual(company["cash"], 120000)
        self.assertEqual((ev.yearly((1, 0, 0, 1, 0)), ev.cost((1, 0, 0, 1, 0))), (4500, 5500))
        self.assertEqual(ev.company, bakery())               # the original is not touched

    def test_the_cost_is_out_of_the_threshold(self):
        # Section 9. No sales, 12,000 a month and 24,100 of cash: it reacts under 11,827.5 (30 days of fixed costs; half of
        # the room is 12,050). A cost of 100 on day 0 and 100 a month leave 11,900 on day 29 and the threshold where it was.
        c = base(revenue_per_day=0, cash=24100, can_cut={"payroll": 0, "other": 0, "lag_days": 0})
        self.assertIsNone(run(c, H=30)["reacted"])
        r = run(c, H=59, opts={"protection_one_off": 100, "protection_yearly": 1200})
        self.assertAlmostEqual(r["cash"][0], 24000)
        self.assertAlmostEqual(r["cash"][29], 11900)
        self.assertIsNone(r["reacted"])                      # 11,900 > 11,827.5; with the 100 inside it would be 11,926
        r = run(c, H=59, opts={"protection_one_off": 100, "protection_yearly": 2400})
        self.assertEqual(r["reacted"], 30)

    def test_what_adds_nothing_is_not_taken(self):
        # Neither a free change that adds nothing (fewer protections win the tie) nor one that costs.
        useless = [{"id": "x", "levels": [{"cost": 0, "company": add("cash", 0)}, {"cost": 5, "company": add("cash", 1)}]}]
        r = protect(purse(), {}, only(("lawsuit", 2, 15, 15, [])), useless, paths=20)
        self.assertEqual([p["plan"] for p in r["frontier"]], [[0]])

    def test_search_against_all_the_plans(self):
        args = (bakery(cash=30000, payroll_month=39000), CONTEXT, LIBRARY, shop())
        found = protect(*args, paths=self.PATHS, budget=16000)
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

    def test_ties_between_plans(self):
        # Section 11: the cheaper, then fewer protections, then the order of the list. A cost of 15,000 on some day: 6,000 more
        # of cash saves every path, and it can come from `big` (2), from `other` (2) or from `half` + `rest` (1 + 1).
        shop = [{"id": "half", "levels": [{"cost": 1, "company": add("cash", 3000)}]},
                {"id": "rest", "levels": [{"cost": 1, "company": add("cash", 3000)}]},
                {"id": "big", "levels": [{"cost": 3, "company": add("cash", 6000)}, {"cost": 2, "company": add("cash", 6000)}]},
                {"id": "other", "levels": [{"cost": 2, "company": add("cash", 6000)}]}]
        args = (purse(), {}, only(("lawsuit", 50, 15.5, 15.5, [])), shop)
        self.assertEqual(exact(*args, paths=30)["frontier"][-1]["plan"], [0, 0, 2, 0])
        self.assertEqual(protect(*args, paths=30)["frontier"][-1]["plan"], [0, 0, 2, 0])

    def test_two_that_only_work_together(self):
        # P5. A cost of 18,000 early in every year (rate 50) against 10,000 + 100 a day. Each protection adds
        # 4,000: one leaves 14,000, not enough on the first days; both, 18,000. No single step improves anything.
        four = [{"id": x, "levels": [{"cost": 1, "company": add("cash", 4000)}]} for x in "ab"]
        r = protect(purse(), {}, only(("lawsuit", 50, 18, 18, [])), four, paths=40)
        self.assertEqual(r["frontier"][-1]["plan"], [1, 1])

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


def as_json(value):
    """As JSON.stringify writes it: NaN is null."""
    if isinstance(value, dict):
        return {k: as_json(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [as_json(v) for v in value]
    return None if isinstance(value, float) and math.isnan(value) else value


class CommandLine(unittest.TestCase):
    """The other engine is played by this one: these tests check the comparison, not that both engines agree."""

    def cases(self, n=12):
        out = []
        for seed in range(n):
            company, events, path = random_case(seed, hard=True)
            r = simulate(company, events, path)
            for key in ("ledger", "last_day", "room"):
                r.pop(key)
            out.append(as_json({"company": company, "events": events, "sales_path": path,
                                "opts": {"H": 365, "grace_days": 10}, "result": r}))
        return out

    def call(self, content, *flags):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "cases.json")
            with open(path, "w", encoding="utf-8") as f:
                json.dump(content, f, allow_nan=False)
            text = io.StringIO()
            with contextlib.redirect_stdout(text):
                code = cli.main([*flags, path])
        return code, text.getvalue()

    def test_compare_equal(self):
        code, text = self.call(self.cases(), "--compare")
        self.assertEqual(code, 0, text)
        self.assertIn("cases: 12", text)
        self.assertNotIn("not compared", text)

    def test_other_names(self):
        cases = self.cases()
        for c in cases:                                      # salesPath and H at the top, arrays written as objects
            c["salesPath"], c["H"], c["opts"] = c.pop("sales_path"), 365, {"grace_days": 10}
            c["result"]["cash"] = {str(i): x for i, x in enumerate(c["result"]["cash"])}
            del c["result"]["min_room"]
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 0, text)
        self.assertIn("missing in the file: min_room (12 cases)", text)

    def test_compare_finds_the_case_the_day_and_the_events(self):
        cases = self.cases()
        i = next(i for i, c in enumerate(cases) if c["result"]["broke"] is None and c["events"])
        day = min(cases[i]["events"][0]["day"], 364)
        cases[i]["events"][0]["day"] = day
        r = simulate(cases[i]["company"], cases[i]["events"], cases[i]["sales_path"])
        cases[i]["result"].update(cash=as_json(r["cash"]), drawn=as_json(r["drawn"]), broke=r["broke"])
        cases[i]["result"].update({k: r[k] for k in ("reacted", "min_cash", "min_cash_day", "min_room", "min_room_day", "sales_total")})
        self.assertEqual(self.call(cases, "--compare")[0], 0)
        cases[i]["result"]["cash"][day] += 0.01 * cases[i]["company"]["revenue_per_day"]
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn(f"case {i}: cash on day {day}:", text)
        self.assertIn(f"active on day {day}: ", text)
        self.assertIn(cases[i]["events"][0]["type"], text.split("active on day")[1])

    def test_compare_finds_a_different_break(self):
        cases = self.cases(40)
        i = next(i for i, c in enumerate(cases) if c["result"]["broke"] is None)
        cases[i]["result"]["broke"] = 100
        cases[i]["result"]["cash"][110:] = [None] * 255
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn(f"case {i}: cash on day 110", text)
        self.assertIn("broke 1", text)

    def test_every_field_is_looked_at(self):
        for field in ("broke", "reacted", "min_cash", "min_cash_day", "min_room", "min_room_day", "sales_total"):
            cases = self.cases(3)
            r = simulate(cases[1]["company"], cases[1]["events"], cases[1]["sales_path"])
            wrong = (r["min_room_day"] + 97) % (r["last_day"] + 1) if field.endswith("_day") else 1e7
            cases[1]["result"][field] = wrong
            code, text = self.call(cases, "--compare")
            self.assertEqual(code, 1, field)
            self.assertIn(f"case 1: {field}", text)

    def test_with_everything_on(self):
        cases = []
        for seed in range(30):
            company, events, path, opts = random_case(seed, hard=True, extras=True)
            opts = {"H": 365, "grace_days": opts["grace_days"], "keep_going": opts["keep_going"]}
            r = simulate(company, events, path, 365, opts)
            for key in ("ledger", "last_day", "room"):
                r.pop(key)
            cases.append(as_json({"company": company, "events": events, "salesPath": path, "opts": opts, "result": r}))
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 0, text)
        self.assertNotIn("not compared", text)
        i = next(i for i, c in enumerate(cases) if c["opts"]["keep_going"] and c["result"]["short_days"])
        for field in ("short_days", "deepest", "recovered"):
            wrong = copy.deepcopy(cases)
            wrong[i]["result"][field] = 12345678
            code, text = self.call(wrong, "--compare")
            self.assertEqual(code, 1)
            self.assertIn(f"case {i}: {field}", text)

    def test_files_of_before_with_a_size_in_the_cuts(self):
        c = base(cash=5000, revenue_per_day=0, payroll_month=0, rent_month=0, other_fixed_month=0, owner_month=0,
                 line={"limit": 20000, "drawn": 10000, "rate_year": 0.12})
        r = simulate(c, [event("credit_cut", 10)], ONES)
        case = as_json({"company": c, "events": [event("credit_cut", 10, size=0.3)], "sales_path": ONES, "opts": {},
                        "result": {k: r[k] for k in ("broke", "cash", "drawn")}})
        self.assertEqual(self.call([case], "--compare")[0], 1)
        self.assertEqual(self.call([case], "--whole-cuts", "--compare")[0], 0)

    def test_an_unknown_option_is_not_ignored(self):
        cases = self.cases(2)
        cases[1]["opts"]["graceDays"] = 3
        code, text = self.call(cases, "--compare")
        self.assertEqual(code, 1)
        self.assertIn("unknown options", text)

    def stress_case(self):
        company = bakery(cash=30000, payroll_month=39000)
        library = {"blows": [b for b in LIBRARY["blows"] if b["type"] in
                             ("customer_late", "customer_lost", "demand_fall", "cyberattack", "lawsuit", "currency")]}
        a = stress(company, CONTEXT, library, paths=60, seed=3)
        blows = [[dict({k: e[k] for k in ("type", "target", "day", "size", "duration")}, blow=e["index"]) for e in events]
                 for events in a["blows_by_path"]]
        return as_json({"company": company, "context": CONTEXT, "library": library,
                        "opts": {"seed": 3, "paths": 60, "H": 365, "grace_days": 10},
                        "stress": {"broke": a["broke"], "blows": blows, "extra": 1},
                        "why": why(company, CONTEXT, library, paths=60, seed=3),
                        "reverse": reverse(company, CONTEXT, library)})

    def test_compare_stress(self):
        case = self.stress_case()
        self.assertGreater(len(case["reverse"]["pairs"]), 1)
        self.assertGreater(len(case["why"]["causes"]), 1)
        code, text = self.call([case], "--compare-stress")
        self.assertEqual(code, 0, text)
        self.assertIn("missing in the file: stress: survival by day", text)      # what is not there is said
        self.assertIn("protect (1)", text)
        self.assertNotIn("error", text)

    def test_compare_stress_with_the_names_of_the_other_program(self):
        case = self.stress_case()
        company, library = case["company"], case["library"]
        a = as_json(stress(company, CONTEXT, library, paths=60, seed=3))
        case["library"] = [dict({k: v for k, v in b.items() if k not in ("rate", "travels_with")}, r=b["rate"],
                                travels_with={x["type"]: x["s"] for x in b.get("travels_with", [])})
                           for b in library["blows"]]
        case["stress"] = {
            "break_days": a["broke"], "blows": [[{k: e[k] for k in ("type", "target", "day", "size", "duration", "share")}
                                                 for e in events] for events in a["blows_by_path"]],
            "brokeByDay": a["broken_by_day"], "survival": [1 - x for x in a["broken_by_day"]], "bands": a["bands"],
            "medianBreakDay": a["median_break_day"],
            "blowShares": [a["blows_share"].get(n, 0) for n in range(max(a["blows_share"]) + 1)],
            "examples": [dict({k: v for k, v in x.items() if k != "sales_path"}, salesPath=x["sales_path"])
                         for x in a["examples"]]}
        w, r = case["why"], case["reverse"]
        case["why"] = {"examined": 60, "broken": w["analysed"], "shares": list(w["needs"].values()),
                       "causes": [{"blows": c["blows"], "count": c["paths"]} for c in w["causes"]]}
        renamed = lambda x: {"indices": [b["index"] for b in x["blows"]], "events": [
            {k: b[k] for k in ("type", "target", "day")} for b in x["blows"]], "broke": x["broke"],
            "min_room": x["min_room"], "chance": x["chance_per_year"]}
        case["reverse"] = {
            "without_blows": False, "baseline": r["without_blows"], "pairs": [renamed(x) for x in r["pairs"]],
            "triples": [renamed(x) for x in r["triples"]],
            "alone": [{"index": x["index"], "event": {"type": x["type"], "target": x["target"], "day": x["start"]},
                       "broke": x["broke"], "min_room": x["min_room"], "limit": x["limit"],
                       "chance": x["chance_per_year"]} for x in r["alone"]]}
        code, text = self.call([case], "--compare-stress")
        self.assertEqual(code, 0, text)
        self.assertIn("missing in the file: protect (1)", text)
        # Half a step of the bisection is told apart from a difference; two steps are a difference.
        one = next(x for x in case["reverse"]["alone"] if x["limit"])
        step = next(b["size"][2] for b in case["library"] if b["type"] == one["event"]["type"]) / 2 ** 24
        right = one["limit"]
        if step / 2 / right > 1e-6:
            one["limit"] = right + step / 2
            code, text = self.call([case], "--compare-stress")
            self.assertEqual(code, 0, text)
            self.assertIn("less than one step", text)
        one["limit"] = right + max(2 * step, 3e-6 * right)
        self.assertEqual(self.call([case], "--compare-stress")[0], 1)
        case["stress"]["bands"]["50"][200] += 1e6
        self.assertIn("50 %, position 200", self.call([case], "--compare-stress")[1])

    def test_compare_protections(self):
        change = lambda path, op, value: {"path": path, "op": op, "value": value}
        data = [
            {"id": "reserve", "levels": [{"cost": 3000, "one_off": 0, "changes": [change("company.cash", "add", 30000)]},
                                         {"cost": 6500, "one_off": 0, "changes": [change("company.cash", "set", 120000)]}]},
            {"id": "backups", "levels": [{"cost": 1500, "one_off": 1000, "changes": [
                change("context.systems_share", "set", 0.2), change("blows.cyberattack.r", "multiply", 0.3)]}]},
            {"id": "customer", "levels": [{"cost": 4000, "changes": [
                change("company.customers.big.share", "set", 0.2), change("company.insurance.credit_cover", "add", 0.8)]}]}]
        # The same, as functions: the reading of the data is checked against them.
        def customer(c):
            c["customers"][0]["share"] = 0.2
            c["insurance"]["credit_cover"] = 0.8
            return c
        functions = [
            {"id": "reserve", "levels": [{"cost": 3000, "company": add("cash", 30000)}, {"cost": 6500, "company": add("cash", 90000)}]},
            {"id": "backups", "levels": [{"cost": 1500, "one_off": 1000, "context": lambda x: dict(x, systems_share=0.2),
                                          "blows": rarer("cyberattack", 0.3)}]},
            {"id": "customer", "levels": [{"cost": 4000, "company": customer}]}]
        case = self.stress_case()
        args = (case["company"], case["context"], case["library"], functions)
        found = protect(*args, paths=60, seed=3, budget=12000)
        every = exact(*args, paths=60, seed=3, budget=12000)
        self.assertGreater(len(every["frontier"]), 1)
        case["opts"]["budget"] = 12000
        case.update(protections=data, protect=dict(found, best=found["frontier"][-1]), exact=every)
        code, text = self.call([case], "--compare-stress")
        self.assertEqual(code, 0, text)
        self.assertIn("protect: survival of its plans: ", text)
        self.assertIn("same plans in 1 of 1 cases", text)
        self.assertIn("exact: survival: ", text)
        best = protect(*args, paths=60, seed=3, budget=12000, search=False)
        code, text = self.call([dict(case, protect=best)], "--every-plan", "--compare-stress")
        self.assertEqual(code, 0, text)
        self.assertIn("best at each budget: 1 compared, 0 do not match", text)
        worse = copy.deepcopy(best)
        worse["frontier"].pop()
        self.assertEqual(self.call([dict(case, protect=worse)], "--every-plan", "--compare-stress")[0], 1)
        for change in (lambda c: c["exact"]["frontier"][1].update(survival=0.123),
                       lambda c: c["protect"]["frontier"][-1].update(plan=[0, 0, 0]),
                       lambda c: c["protect"]["frontier"][-1].update(survival=0.999),
                       lambda c: c["protections"][1]["levels"][0].update(surprise=1),
                       lambda c: c["protections"][1]["levels"][0]["changes"][0].update(path="company.nothing.here"),
                       lambda c: c["protections"][1]["levels"][0]["changes"][0].update(op="divide")):
            wrong = copy.deepcopy(case)
            change(wrong)
            self.assertEqual(self.call([wrong], "--compare-stress")[0], 1)

    def test_compare_stress_finds_each_difference(self):
        good = self.stress_case()
        p = next(p for p, x in enumerate(good["stress"]["blows"]) if x)

        def changed(change):
            case = copy.deepcopy(good)
            change(case)
            code, text = self.call([case], "--compare-stress")
            self.assertEqual(code, 1, text)
            return text
        self.assertIn(f"path {p}: other", changed(lambda c: c["stress"]["blows"][p][0].update(day=364)))
        self.assertIn("path 5: other 77", changed(lambda c: c["stress"]["broke"].__setitem__(5, 77)))
        self.assertIn("only here", changed(lambda c: c["reverse"]["pairs"].pop()))
        self.assertIn("reverse: alone, limit", changed(lambda c: c["reverse"]["alone"][0].update(limit=123.0)))
        self.assertIn("why: causes", changed(lambda c: c["why"]["causes"][0].update(paths=999)))

    def test_show(self):
        code, text = self.call({"company": base(), "events": [event("lawsuit", 100, size=10)]})
        self.assertEqual(code, 0)
        self.assertIn("364\t128500.000000", text)


if __name__ == "__main__":
    unittest.main()
