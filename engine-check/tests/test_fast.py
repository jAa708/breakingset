"""fast.py against the line-by-line simulate.py."""
import math
import random
import unittest

from tests.helpers import base, event, random_case
from engine_check.fast import Fast
from engine_check.simulate import InputError, simulate

EXACT = ("broke", "min_cash_day", "min_room_day", "reacted", "last_day")
AMOUNTS = ("min_cash", "min_room", "sales_total")


class SameNumbers(unittest.TestCase):
    def same(self, company, events, path, H, opts, note):
        a, b = simulate(company, events, path, H, opts), Fast(company, H, opts).run(events, path)
        floor = company["revenue_per_day"] or 1.0
        for key in EXACT:
            if a[key] != b[key]:                             # the same lowest value on two days, told apart by rounding
                self.assertIn(key, ("min_cash_day", "min_room_day"), (note, key, a[key], b[key]))
        for key in AMOUNTS:
            self.assertLess(abs(a[key] - b[key]) / max(abs(a[key]), floor), 1e-9, (note, key))
        for key in ("cash", "drawn"):
            for t, (x, y) in enumerate(zip(a[key], b[key])):
                if math.isnan(x) or math.isnan(y):
                    self.assertTrue(math.isnan(x) and math.isnan(y), (note, key, t))
                else:
                    self.assertLess(abs(x - y) / max(abs(x), floor), 1e-9, (note, key, t, x, y))
        return a

    def test_random_companies(self):
        seen = {"broke": 0, "reacted": 0, "whole": 0}
        for seed in range(500):
            company, events, path = random_case(seed, hard=seed % 2 == 1)
            rng = random.Random(seed + 10 ** 6)
            H = rng.choice([365, 365, 365, 200, 61, 30])
            opts = {"grace_days": rng.choice([10, 10, 1, 5, 30]), "protection_one_off": rng.choice([0, 0, 700.5])}
            if rng.random() < 0.1:
                company["line"]["drawn"] = company["line"]["limit"] * 1.5        # S9
            r = self.same(company, events, path, H, opts, seed)
            seen["broke"] += r["broke"] is not None
            seen["reacted"] += r["reacted"] is not None
            seen["whole"] += r["broke"] is None
        self.assertTrue(min(seen.values()) > 80, seen)

    def test_random_companies_with_everything_on(self):
        for seed in range(500):
            company, events, path, opts = random_case(seed, hard=seed % 2 == 1, extras=True)
            self.same(company, events, path, random.Random(seed).choice([365, 365, 250, 40]), opts, seed)

    def test_two_events_on_one_customer(self):
        events = [event("customer_late", 100, "A", size=20, duration=30), event("customer_late", 110, "A", 10, 30),
                  event("customer_lost", 125, "A", size=0.4), event("customer_late", 125, "A", 33, 5),
                  event("customer_lost", 140, "A", size=0.5), event("customer_late", 0, "B", 400, 5)]
        company = base()
        company["insurance"]["credit_cover"] = 0.9
        for order in (events, events[::-1]):
            self.same(company, order, [1.0] * 12, 365, {}, "one customer")

    def test_same_errors(self):
        for bad in ([event("lawsuit", -3)], [event("customer_lost", 5, "nobody")]):
            with self.assertRaises(InputError):
                Fast(base()).run(bad, [1.0] * 12)
        with self.assertRaises(InputError):
            Fast(base()).run([], [1.0] * 11)
        with self.assertRaises(InputError):
            Fast(base(), 365, {"grace": 3})


if __name__ == "__main__":
    unittest.main()
