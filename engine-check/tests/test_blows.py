import json
import math
import os
import unittest
from statistics import NormalDist

from tests.helpers import CONTEXT, LIBRARY, bakery, base
from engine_check.blows import (build_blows, duration_at, first_day, path_events, quantile, sales_path, size_at,
                                with_context)
from engine_check.rng import mix, u, z
from engine_check.simulate import InputError

HERE = os.path.dirname(os.path.abspath(__file__))
PROJECT = os.path.dirname(os.path.dirname(HERE))
# Where the other program may leave its values (section 7, test 5).
UNIFORM = [os.path.join(PROJECT, "tests", "uniform.json"), os.path.join(PROJECT, "engine", "tests", "uniform.json"),
           os.path.join(HERE, "uniform.json")]


class Uniform(unittest.TestCase):
    def test_mix_is_the_published_finaliser(self):
        # `mix` is the finaliser of MurmurHash3. The hash of an empty text is mix(seed): published values.
        self.assertEqual(mix(0), 0)
        self.assertEqual(mix(1), 0x514E28B7)
        self.assertEqual(mix(0xFFFFFFFF), 0x81F16F39)

    def test_values_of_the_other_program(self):
        path = next((p for p in UNIFORM if os.path.exists(p)), None)
        if path is None:
            self.skipTest("tests/uniform.json of the TypeScript program does not exist yet")
        with open(path, encoding="utf-8") as f:
            values = json.load(f)
        self.assertGreaterEqual(len(values), 200)            # R2: over several seeds, paths and streams
        for name in ("seed", "path", "stream"):
            self.assertGreater(len({item[name] for item in values}), 1)
        for item in values:
            self.assertEqual(u(item["seed"], item["path"], item["stream"], item["k"]), item["u"], item)

    def test_our_values_are_written(self):
        with open(os.path.join(HERE, "uniform_python.json"), encoding="utf-8") as f:
            values = json.load(f)
        self.assertEqual(len(values), 200)
        for item in values:
            self.assertEqual(u(item["seed"], item["path"], item["stream"], item["k"]), item["u"])

    def test_even_and_not_tied_to_its_neighbours(self):
        n = 20000
        values = [u(1, p, 1, 3) for p in range(n)]
        tenths = [0] * 10
        for v in values:
            tenths[int(v * 10)] += 1
        self.assertLess(max(abs(x - n / 10) for x in tenths), 5 * math.sqrt(n * 0.09))
        for other in ([u(1, p + 1, 1, 3) for p in range(n)], [u(1, p, 2, 3) for p in range(n)],
                      [u(1, p, 1, 4) for p in range(n)], [u(2, p, 1, 3) for p in range(n)]):
            product = sum((a - 0.5) * (b - 0.5) for a, b in zip(values, other)) / n * 12
            self.assertLess(abs(product), 5 / math.sqrt(n))

    def test_inverse_normal(self):
        exact = NormalDist()
        for p in [1e-9, 1e-4, 0.02, 0.0243, 0.1, 0.3, 0.5001, 0.77, 0.9, 0.97, 0.9758, 0.9999, 1 - 1e-9]:
            self.assertLess(abs(z(p) - exact.inv_cdf(p)), 1.2e-9 * max(1, abs(exact.inv_cdf(p))) * 1.1)
        self.assertEqual(z(0.5), 0)


class Blows(unittest.TestCase):
    def test_list(self):
        blows = build_blows(bakery(), CONTEXT, LIBRARY)
        who = [(b["type"], b["target"]) for b in blows]
        # Two customers (the third is a crowd) and two suppliers (the second enters by its cost, 0.07).
        self.assertEqual(who[:8], [("customer_lost", "big"), ("customer_lost", "mid"), ("customer_late", "big"),
                                   ("customer_late", "mid"), ("demand_fall", None), ("supplier_fails", "flour"),
                                   ("supplier_fails", "box"), ("input_price", "flour")])
        # The channel with 5 % of the sales does not enter.
        self.assertEqual([w[1] for w in who if w[0] == "channel_closed"], ["shop", "web"])
        self.assertEqual([b["index"] for b in blows], list(range(len(blows))))
        share = {b["type"]: b["share"] for b in blows}
        self.assertEqual((share["cyberattack"], share["key_person"], share["premises_stop"]), (0.5, 0.15, 0.7))
        # Without context, the typical value of the library.
        share = {b["type"]: b["share"] for b in build_blows(bakery(), {}, LIBRARY)}
        self.assertEqual((share["cyberattack"], share["key_person"], share["premises_stop"]), (0.5, 0.1, 0.8))

    def test_thresholds(self):
        c = base()
        c["customers"] = [{"id": "x", "name": "x", "share": 0.95, "pays_in_days": 0, "crowd": True},
                          {"id": "y", "name": "y", "share": 0.05, "pays_in_days": 0, "crowd": False}]
        c["suppliers"] = [dict(c["suppliers"][0], id="a", cost_rate=0.01, stops_share=0.1),
                          dict(c["suppliers"][0], id="b", cost_rate=0.04, stops_share=0.09)]
        who = [b["target"] for b in build_blows(c, {}, LIBRARY)
               if b["type"] in ("customer_lost", "supplier_fails")]
        self.assertEqual(who, ["y", "a"])

    def test_context_names(self):
        # B2: an unknown name is an error, not a silent typical value.
        with self.assertRaises(InputError):
            build_blows(bakery(), {"system_share": 0.5}, LIBRARY)

    def test_another_context_keeps_the_list(self):
        blows = build_blows(bakery(), CONTEXT, LIBRARY)
        channels = [{"id": "shop", "name": "", "share": 0.05}, {"id": "web", "name": "", "share": 0.8}]
        other = with_context(blows, {"systems_share": 0.1, "channels": channels})
        self.assertEqual([b["index"] for b in other], [b["index"] for b in blows])
        share = {(b["type"], b["target"]): b["share"] for b in other}
        self.assertEqual(share["cyberattack", None], 0.1)
        self.assertEqual(share["premises_stop", None], 0.8)  # missing: typical value
        self.assertEqual((share["channel_closed", "shop"], share["channel_closed", "web"]), (0.05, 0.8))
        with self.assertRaises(InputError):                  # section 9: a channel that is no longer there
            with_context(blows, {"channels": channels[:1]})
        with self.assertRaises(InputError):                  # or one that was not there
            with_context(blows, {"channels": channels + [{"id": "new", "name": "", "share": 0.1}]}, ["shop", "web", "fair"])

    def test_a_library_with_replacement_and_cuts(self):
        library = {"blows": [
            {"type": "customer_lost", "rate": 50, "size": [0.1, 0.2, 1], "duration": [1, 1], "regain": 0.4, "regain_days": 90},
            {"type": "credit_cut", "rate": 50, "duration": [1, 1]}]}
        for e in path_events(build_blows(base(), {}, library), 1, 0):
            if e["type"] == "customer_lost":
                self.assertEqual((e["regain"], e["regain_days"]), (0.4, 90))
            else:
                self.assertEqual(e["size"], 1)               # no size in the library: the whole line
                self.assertNotIn("regain", e)

    def test_quantile(self):
        # z = 0 is the median; z = 1.28155 the case one in ten; far away, the maximum.
        self.assertAlmostEqual(quantile(10, 40, 100, 0), 10)
        self.assertAlmostEqual(quantile(10, 40, 100, 1.2815515655446004), 40)
        self.assertAlmostEqual(quantile(10, 40, 100, 9), 100)
        # One step down: 10 x (1 / 4) = 2.5.
        self.assertAlmostEqual(quantile(10, 40, 100, -1.2815515655446004), 2.5)
        blow = {"duration": [1, 4], "size": [1, 2, 3]}
        self.assertEqual(duration_at(blow, -5), 1)           # at least one day
        self.assertAlmostEqual(size_at(blow, 0), 1)

    def test_first_day(self):
        # -ln(1 - u) = 1 when u = 1 - 1/e; with rate 2 a year, half a year: floor(182.5).
        self.assertEqual(first_day(1 - math.exp(-1), 2), 182)
        self.assertEqual(first_day(0.5, 0), math.inf)

    def test_frequency(self):
        # The share of years with a blow is 1 - exp(-r), without pulls.
        library = {"blows": [{"type": "lawsuit", "rate": 0.5, "size": [1, 2, 3], "duration": [1, 1]}]}
        blows = build_blows(base(), {}, library)
        n = 20000
        got = sum(len(path_events(blows, 1, p)) for p in range(n)) / n
        self.assertLess(abs(got - (1 - math.exp(-0.5))), 5 * math.sqrt(0.24 / n))

    def pair_library(self, s, rate_b=1e-9):
        return {"blows": [
            {"type": "demand_fall", "rate": 1.0, "size": [0.1, 0.2, 1], "duration": [10, 20],
             "travels_with": [{"type": "lawsuit", "s": s}]},
            {"type": "lawsuit", "rate": rate_b, "size": [1, 2, 3], "duration": [1, 1]}]}

    def test_travel_together(self):
        # `lawsuit` almost never happens alone; with s = 1 it follows every demand_fall, 1 to 90 days later.
        blows = build_blows(base(), {}, self.pair_library(1.0))
        seen = set()
        for p in range(3000):
            events = path_events(blows, 1, p)
            days = {e["type"]: e["day"] for e in events}
            if "demand_fall" in days and days["demand_fall"] < 365 - 90:
                gap = days["lawsuit"] - days["demand_fall"]
                seen.add(gap)
                self.assertEqual(gap, 1 + math.floor(90 * u(1, p, 5, 0 * 4096 + 1)))
            elif "demand_fall" not in days:
                self.assertEqual(days, {})
        self.assertEqual((min(seen), max(seen)), (1, 90))

    def test_pull_only_brings_it_closer(self):
        near = build_blows(base(), {}, self.pair_library(1.0, rate_b=3.0))
        none = build_blows(base(), {}, self.pair_library(0.0, rate_b=3.0))
        for p in range(500):
            a = {e["type"]: e["day"] for e in path_events(near, 1, p)}
            b = {e["type"]: e["day"] for e in path_events(none, 1, p)}
            self.assertEqual(a.get("demand_fall"), b.get("demand_fall"))
            self.assertLessEqual(a.get("lawsuit", 999), b.get("lawsuit", 999))
            if b.get("lawsuit", 999) <= b.get("demand_fall", 999):
                self.assertEqual(a, b)                       # it had already come: nothing to pull

    def test_customers_pull_only_themselves(self):
        library = {"blows": [
            {"type": "customer_late", "rate": 1.0, "size": [10, 20, 30], "duration": [10, 20],
             "travels_with": [{"type": "customer_lost", "s": 1.0}]},
            {"type": "customer_lost", "rate": 1e-9, "size": [1, 1, 1], "duration": [1, 1]}]}
        blows = build_blows(base(), {}, library)             # late A, late B, lost A, lost B
        for p in range(500):
            events = path_events(blows, 1, p)
            late = {e["target"]: e["day"] for e in events if e["type"] == "customer_late"}
            for e in events:
                if e["type"] == "customer_lost":
                    self.assertIn(e["target"], late)
                    self.assertLess(late[e["target"]], e["day"])

    def test_sales_path(self):
        # By hand: s0 = 0.1 z0 0.6; s1 = 0.75 s0 + 0.1 z1 0.66; exp(s - 0.005).
        z0, z1 = z(u(1, 4, 6, 0)), z(u(1, 4, 6, 1))
        path = sales_path(1, 4)
        self.assertEqual(len(path), 12)
        self.assertAlmostEqual(path[0], math.exp(0.06 * z0 - 0.005), places=12)
        self.assertAlmostEqual(path[1], math.exp(0.75 * 0.06 * z0 + 0.066 * z1 - 0.005), places=12)


if __name__ == "__main__":
    unittest.main()
