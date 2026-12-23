"""Section 13 of the text, each point worked out by hand, and findings 58 and 59 of the second blind review.

base() closes at 138,500 with 12,000 of payments every 30 days, 3,000 of them for the owners (tests/hand.md). poor() sells
nothing: its cash only goes down, by 12,000 on each payday, and management reacts when it is under 11,827 (30 x 12,000 / 30.4375)
or under half of the cash of the first day, whichever is lower."""
import contextlib
import copy
import io
import itertools
import json
import math
import os
import random
import shutil
import tempfile
import unittest

import against
import cli
from tests.helpers import CONTEXT, LIBRARY, ONES, add_v14, bakery, base, event, idle, random_case, run
from engine_check.blows import build_blows, check_context, path_events
from engine_check.compare import compare_stress, load, refusal
from engine_check.fast import Fast
from engine_check.reverse import bad_event, reverse, worst
from engine_check.simulate import InputError, simulate

HERE = os.path.dirname(os.path.abspath(__file__))
COMMON = os.path.join(HERE, "..", "..", "engine", "tests")


def poor(cash, **changes):
    c = base(revenue_per_day=0, cash=cash, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 15})
    c.update(copy.deepcopy(changes))
    return c


class Hand(unittest.TestCase):
    def close(self, a, b, places=6):
        self.assertAlmostEqual(a, b, places=places)

    def both(self, company, *events, path=None, opts=None, H=365):
        """The line-by-line engine, after checking that the fast one says the same."""
        r = run(company, *events, path=path, opts=opts, H=H)
        f = Fast(company, H, opts).run(list(events), path or ONES)
        for key in ("broke", "reacted", "payroll_cut"):
            self.assertEqual(r[key], f[key])
        for key in ("cash", "drawn", "limit"):
            for t in range(H):
                if t <= r["last_day"]:
                    self.close(r[key][t], f[key][t])
                else:
                    self.assertTrue(math.isnan(r[key][t]) and math.isnan(f[key][t]))
        return r


class OwnerKeeps(Hand):
    def test_payday_by_payday(self):
        # 1,000 on day 29, all the 3,000 on day 59 and 500 on day 89; from then on the owners take their 3,000 again.
        kept, normal = self.both(base(owner_keeps=[1000, 3000, 500])), self.both(base())
        gain = [a - b for a, b in zip(kept["cash"], normal["cash"])]
        for day, more in ((28, 0), (29, 1000), (58, 1000), (59, 4000), (88, 4000), (89, 4500), (364, 4500)):
            self.close(gain[day], more)
        self.close(kept["cash"][364], 143000)

    def test_the_last_payday_of_the_year(self):
        # Payday 11 is day 359. In a longer year, payday 12 (day 389) has no amount: nothing is kept.
        c = base(owner_keeps=[0] * 11 + [3000])
        kept, normal = self.both(c), self.both(base())
        self.close(kept["cash"][358] - normal["cash"][358], 0)
        self.close(kept["cash"][359] - normal["cash"][359], 3000)
        path = [1.0] * 15
        kept, normal = self.both(c, path=path, H=450), self.both(base(), path=path, H=450)
        self.close(kept["cash"][449] - normal["cash"][449], 3000)

    def test_nothing_is_the_default(self):
        for nothing in ([], None, [0, 0]):
            self.assertEqual(self.both(base(owner_keeps=nothing))["cash"], run(base())["cash"])

    def test_nothing_is_kept_from_the_day_management_reacts(self):
        # 36,000: 27,000 on day 29, 18,000 on day 59 and 9,000 on day 89 (the owners keep it all). Under 11,827: the cuts start
        # on day 104, with 3,000 of severance: 6,000. Day 119: 3,000 of wages, 2,000 of rent and 600. The owners take nothing and
        # their amount is not added to the cash either: 400.
        r = self.both(poor(36000, owner_keeps=[3000] * 12))
        self.assertEqual(r["reacted"], 104)
        self.close(r["cash"][89], 9000)
        self.close(r["cash"][104], 6000)
        self.close(r["cash"][119], 400)

    def test_on_the_very_day_of_the_reaction(self):
        # With 30 days of lag the cuts start on day 119, a payday: 9,000 - 3,000 of severance - 5,600.
        r = self.both(poor(36000, owner_keeps=[3000] * 12, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 30}))
        self.assertEqual(r["reacted"], 119)
        self.close(r["cash"][119], 400)

    def test_the_threshold_keeps_the_whole_owner_month(self):
        # 13.6. The threshold is 11,827 and not 8,870 (30 x 9,000 / 30.4375): 9,000 on day 89 is under the first only.
        self.assertEqual(self.both(poor(36000, owner_keeps=[3000] * 12))["reacted"], 104)
        self.assertEqual(self.both(poor(36000, owner_month=0))["reacted"], 134)      # with no owners at all, day 119: 0

    def test_limits(self):
        run(base(owner_keeps=[3000] * 12))
        for bad in ([3000] * 13, [3000.01], [-1], [0, None], ["5"], [True], [float("nan")], [float("inf")], 1000, {"0": 5}):
            with self.assertRaises(InputError, msg=bad):
                run(base(owner_keeps=bad))


class CutOfTheDay(Hand):
    """poor(30000): 18,000 on day 29 and 6,000 on day 59, so the cuts start on day 74."""

    def asked(self, company, answer, H=365):
        days = []
        r = run(company, H=H, opts={"payroll_cut_on": lambda t: days.append(t) or answer(t)})
        self.both(company, H=H, opts={"payroll_cut_on": answer})
        return r, days

    def test_decided_on_the_day(self):
        # 74 / 200 = 0.37: severance 2,220 and not the 3,000 of can_cut; day 89 pays 6,000 x 0.63, 2,000 and 600.
        r, days = self.asked(poor(30000), lambda t: t / 200)
        self.assertEqual((days, r["reacted"], r["payroll_cut"]), ([74], 74, 0.37))
        self.close(r["cash"][73], 6000)
        self.close(r["cash"][74], 3780)
        self.close(r["cash"][89], 3780 - 3780 - 2600)

    def test_the_day_it_starts_is_a_payday(self):
        # Lag of 30 days: day 89 pays the severance, 1,500, and wages already cut, 4,500.
        c = poor(30000, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 30})
        r, days = self.asked(c, lambda t: 0.25)
        self.assertEqual(days, [89])
        self.close(r["cash"][89], 6000 - 1500 - 4500 - 2600)

    def test_the_same_accounts_with_that_cut_fixed(self):
        for seed in range(120):
            company, events, path = random_case(seed, hard=True)
            a = simulate(company, events, path, 365, {"payroll_cut_on": lambda t: (t % 100) / 100, "keep_going": True})
            if a["reacted"] is None:
                continue
            self.assertEqual(a["payroll_cut"], (a["reacted"] % 100) / 100)
            company["can_cut"]["payroll"] = a["payroll_cut"]
            b = simulate(company, events, path, 365, {"keep_going": True})
            self.assertEqual((a["cash"], a["drawn"], a["payroll_cut"]), (b["cash"], b["drawn"], b["payroll_cut"]))

    def test_without_it_the_one_of_the_company(self):
        self.assertEqual(self.both(poor(30000))["payroll_cut"], 0.5)
        none = self.both(poor(30000, can_cut={"payroll": 0, "other": 0, "lag_days": 15}))
        self.assertEqual((none["payroll_cut"], none["reacted"]), (0, 74))        # it reacted, with nothing to cut
        self.assertEqual(self.both(poor(30000), opts={"payroll_cut_on": None})["payroll_cut"], 0.5)

    def test_not_asked_if_the_day_does_not_come(self):
        r, days = self.asked(base(), lambda t: 0.3)                              # it never reacts
        self.assertEqual((days, r["reacted"], r["payroll_cut"]), ([], None, None))
        r, days = self.asked(poor(30000), lambda t: 0.3, H=74)                   # the year ends the day before
        self.assertEqual((days, r["reacted"], r["payroll_cut"]), ([], None, None))
        c = poor(30000, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 60})  # broken on day 89, stopped on day 98
        r, days = self.asked(c, lambda t: 0.3)
        self.assertEqual((r["broke"], days, r["payroll_cut"]), (89, [], None))

    def test_limits(self):
        for good in (0, 1):
            self.assertEqual(self.asked(poor(30000), lambda t: good)[0]["payroll_cut"], good)
        for bad in (1.0000001, -0.1, float("nan"), None, "0.5", True):
            for engine in (lambda opts: run(poor(30000), opts=opts), lambda opts: Fast(poor(30000), 365, opts).run([], ONES)):
                with self.assertRaises(InputError, msg=bad):
                    engine({"payroll_cut_on": lambda t: bad})
        with self.assertRaises(InputError):
            run(base(), opts={"payroll_cut_on": 0.5})


class DailyLimit(Hand):
    LINE = {"limit": 20000, "drawn": 10000, "rate_year": 0}

    def test_a_cut(self):
        # 75 % on day 10: frozen at the 10,000 that are drawn from that same day, and 5,000 from day 70.
        r = self.both(idle(cash=6000, line=self.LINE), event("credit_cut", 10, size=0.75))
        self.assertEqual(r["limit"], [20000] * 10 + [10000] * 60 + [5000] * 295)
        self.assertEqual(self.both(idle(line=self.LINE))["limit"], [20000] * 365)

    def test_it_is_the_one_of_the_room(self):
        for seed in range(80):
            company, events, path, opts = random_case(seed, hard=True, extras=True)
            r = simulate(company, events, path, 365, opts)
            for t in range(365):
                if t <= r["last_day"]:
                    self.assertEqual(r["cash"][t] + r["limit"][t] - r["drawn"][t], r["room"][t])
                else:
                    self.assertTrue(math.isnan(r["limit"][t]))


class SameDay(Hand):
    def stops(self, *indices, order=(0, 1), a_day=100, b_day=100):
        """Premises 60 % (all covered) and attack 50 % (half covered), 10 days, 3 of wait: 4,000 less of cash. Per paid day, the
        first takes the whole of its share and the second what is left: 600 and 200, or 500 and 300; half of it is margin."""
        c = base()
        c["insurance"].update(interruption_cover=1, cyber_interruption_cover=0.5, interruption_wait_days=3)
        events = [event("premises_stop", a_day, duration=10, share=0.6), event("cyberattack", b_day, duration=10, share=0.5)]
        for e, index in zip(events, indices):
            if index is not None:
                e["blow_index"] = index
        return self.both(c, *[events[i] for i in order])["cash"][364]

    PREMISES = 134500 + 7 * (600 * 0.5 + 200 * 0.5 * 0.5)
    ATTACK = 134500 + 7 * (500 * 0.5 * 0.5 + 300 * 0.5)

    def test_insured_stops(self):
        # Finding 58: the index decides, however the list comes.
        for order in ((0, 1), (1, 0)):
            self.close(self.stops(0, 1, order=order), self.PREMISES)
            self.close(self.stops(7, 3, order=order), self.ATTACK)

    def test_without_index_the_place(self):
        for nothing in ((), (None, None), (4, 4)):           # and with the same index too: two halves of one blow
            self.close(self.stops(*nothing), self.PREMISES)
            self.close(self.stops(*nothing, order=(1, 0)), self.ATTACK)
        # Only one has it: the other counts with its place in the list, 0 or 1.
        self.close(self.stops(None, 0, order=(1, 0)), self.ATTACK)
        self.close(self.stops(None, 0, order=(0, 1)), self.PREMISES)             # 0 and 0: the place again
        self.close(self.stops(1, None, order=(0, 1)), self.PREMISES)             # 1 and 1
        self.close(self.stops(2, None, order=(0, 1)), self.ATTACK)               # 2 and 1

    def test_the_day_goes_before_the_index(self):
        # The attack starts a day before and has the highest index: it goes first all the same.
        early = self.stops(0, 9, a_day=101)
        self.close(early, self.stops(a_day=101))
        self.close(early, self.stops(0, 9, a_day=101, order=(1, 0)))
        # A is lost for good on day 100 (index 9) and again on day 200 (index 0), replaced at once: the latest is the one of
        # day 200, so it does not sell for 100 days.
        gone = dict(event("customer_lost", 100, "A"), blow_index=9)
        back = dict(event("customer_lost", 200, "A"), regain=1, regain_days=0, blow_index=0)
        for events in ((gone, back), (back, gone)):
            self.close(self.both(base(), *events)["sales_total"], 365000 - 100 * 400)

    LINE = {"limit": 20000, "drawn": 10000, "rate_year": 0}

    def test_two_credit_cuts(self):
        # Nothing but 6,000 of cash and 10,000 drawn. First 75 %: 5,000 remain and the limit is frozen at 10,000; then 20 %
        # of that: 8,000. Day 70: the 5,000 above 5,000 are paid and 1,000 are left.
        # First 20 %: 16,000 remain; then 75 %: 4,000. Day 70: 6,000 are paid and nothing is left.
        big, small = event("credit_cut", 10, size=0.75), event("credit_cut", 10, size=0.2)
        for first, second, cash, limit in ((big, small, 1000, 5000), (small, big, 0, 4000)):
            first, second = dict(first, blow_index=2), dict(second, blow_index=5)
            for events in ((first, second), (second, first)):
                r = self.both(idle(cash=6000, line=self.LINE), *events)
                self.assertEqual((r["cash"][69], r["cash"][70], r["limit"][69], r["limit"][70]), (6000, cash, 10000, limit))

    def test_two_losses_of_a_customer(self):
        # A, 400 a day. The latest decides (section 11): with regain 1 at once it keeps buying; for good, 265 days less.
        back, gone = dict(event("customer_lost", 100, "A"), regain=1, regain_days=0), event("customer_lost", 100, "A")
        for first, second, sales in ((gone, back, 365000), (back, gone, 365000 - 265 * 400)):
            first, second = dict(first, blow_index=0), dict(second, blow_index=1)
            for events in ((first, second), (second, first)):
                self.close(self.both(base(), *events)["sales_total"], sales)

    def test_the_order_of_the_list_never_changes_anything(self):
        """To the last bit: every order of up to five events that fall on the same day, with their indices."""
        moved = 0
        for seed in range(40):
            company, events, path = random_case(seed, hard=seed % 2 == 1)
            rng = random.Random(seed)
            events, _, _ = add_v14(rng, company, events[:2], everything=True)
            day = max((e["day"] for e in events), key=[e["day"] for e in events].count)
            events = [e for e in events if e["day"] == day][:5]
            for i, e in enumerate(events):
                e["blow_index"] = 10 * i
            orders = list(itertools.permutations(events))
            fast = Fast(company)
            expected, quick = simulate(company, events, path), fast.run(events, path)
            for order in rng.sample(orders, min(len(orders), 12)):
                self.assertEqual(repr(simulate(company, list(order), path)), repr(expected))
                self.assertEqual(repr(fast.run(list(order), path)), repr(quick))
            turned = simulate(company, [dict(e, blow_index=99 - e["blow_index"]) for e in events], path)
            moved += any(abs(a - b) > 1e-6 * company["revenue_per_day"] for a, b in zip(turned["cash"], expected["cash"]))
        self.assertGreater(moved, 10)                        # and the index itself does matter in these

    def test_the_blows_carry_their_index(self):
        blows = build_blows(bakery(), CONTEXT, LIBRARY)
        self.assertEqual([bad_event(b, 5)["blow_index"] for b in blows], list(range(len(blows))))
        for p in range(200):
            for e in path_events(blows, 1, p):
                self.assertEqual((blows[e["blow_index"]]["type"], blows[e["blow_index"]]["target"]), (e["type"], e["target"]))

    def test_limits(self):
        lawsuit = event("lawsuit", 5, size=1)
        self.assertEqual(run(base(), dict(lawsuit, blow_index=None))["cash"], run(base(), lawsuit)["cash"])
        for bad in (-1, 0.5, "1", True, float("inf")):
            with self.assertRaises(InputError, msg=bad):
                run(base(), dict(lawsuit, blow_index=bad))


class LimitOfWhoPaysInAdvance(Hand):
    def test_a_delay_has_no_size_there(self):
        # Found by the comparison. A company that breaks with no blow breaks with size 0 too: limit 0 (V3). But if A pays in
        # advance a delay does nothing to it, whatever its size: null.
        library = {"blows": [{"type": "customer_late", "rate": 0.3, "size": [25, 70, 180], "duration": [60, 180]}]}
        for days, limit in ((30, 0), (0, 0), (-30, None)):
            c = base(cash=1000, payroll_month=60000)
            c["customers"][0]["pays_in_days"] = days
            alone = reverse(c, {}, library)["alone"]
            self.assertEqual([(a["target"], a["limit"]) for a in alone], [("A", limit), ("B", 0)])
            self.assertIsNotNone(alone[0]["broke"])


class EqualRooms(Hand):
    """13.8. ties.json: three companies in which the comparison found something that the text left open."""

    @staticmethod
    def tries(*rooms, broke=None):
        return [(30 * i, None, {"broke": broke, "min_room": room}) for i, room in enumerate(rooms)]

    def test_the_fixed_cases(self):
        # 1. The rooms of starts 0 to 120 are the same but for 4e-12, and only from day 0 or 30 does a longer delay break it:
        # from day 90 the answer was «no size breaks it», and it is 178.5 days. 2. The same with starts 0 and 30.
        # 3. The worst start is day 0 and there not even the largest fall breaks it; from day 30, one of 66 % does.
        for case in load(os.path.join(HERE, "ties.json")):
            opts = {k: case["opts"][k] for k in ("grace_days", "keep_going")}
            alone = reverse(case["company"], {}, case["library"], opts=opts)["alone"]
            found = next(a for a in alone if a["target"] == case["target"])
            self.assertEqual(found["start"], case["start"], case["name"])
            self.close(found["limit"], case["limit"], 4)
        blow, = build_blows(case["company"], {}, case["library"])
        breaks = lambda day, size: simulate(case["company"], [bad_event(blow, day, size)], ONES, 365, opts)["broke"] is not None
        self.assertFalse(breaks(0, 0.75))
        self.assertTrue(breaks(30, found["limit"]) and not breaks(30, found["limit"] - 1e-6))

    def test_how_much_lower(self):
        # A room of 100,000 with sales of 1,000 a day: 0.0001. A room of 0: what counts is the sales, 0.000001.
        for first, step, revenue in ((100000, 1e-4, 1000), (-100000, 1e-4, 1000), (0, 1e-6, 1000), (5, 1e-6, 1000)):
            self.assertEqual(worst(self.tries(first, first - 0.9 * step), revenue)[0], 0)
            self.assertEqual(worst(self.tries(first, first - 1.1 * step), revenue)[0], 30)
        # Always against the best so far, not against the one before: the second stays out and the third goes in.
        self.assertEqual(worst(self.tries(0, -0.9e-6, -1.8e-6), 1000)[0], 60)
        self.assertEqual(worst(self.tries(0, -1.8e-6, -2.7e-6), 1000)[0], 30)

    def test_the_day_goes_before_the_room(self):
        early, late = self.tries(-1, broke=80), self.tries(-500, broke=90)
        for order in (early + late, late + early):
            self.assertEqual(worst(order, 1)[2]["broke"], 80)
        self.assertEqual(worst(self.tries(-900) + early, 1)[2]["broke"], 80)     # breaking goes before not breaking

    def test_the_order_of_trial(self):
        # What comes in goes out the same day, 1,500 of cash, a bill of 1,000 on day 89 and two costs of 300 that leave 200 one
        # by one. Together: 100 short on day 89, whenever they came before: from day 0 with gaps of 0, 30 and 60 days, and both
        # on day 60. The first tried stays: day 0 and no gap.
        kinds = ("lawsuit", "key_person")
        blows = [{"type": kind, "rate": 0.1, "size": [0.3] * 3, "duration": [1, 1], "share": 0} for kind in kinds]
        c = base(cash=1500, other_variable_rate=0, payroll_month=0, rent_month=0, other_fixed_month=0, owner_month=0,
                 suppliers=[dict(base()["suppliers"][0], cost_rate=1, paid_in_days=0)], scheduled=[{"day": 89, "amount": 1000}])
        for x in c["customers"]:
            x["pays_in_days"] = 0
        pair, = reverse(c, {}, {"blows": blows})["pairs"]
        self.assertEqual((pair["broke"], pair["min_room"]), (89, -100))
        self.assertEqual([(b["type"], b["day"]) for b in pair["blows"]], [("lawsuit", 0), ("key_person", 0)])


JUST_OVER = 1.0000000000000002


class Checks(Hand):
    """13.5 to 13.7. Each limit is tried on it, which passes, and one step over it, which does not."""

    def refused(self, company, *events, **more):
        with self.assertRaises(InputError):
            run(company, *events, **more)
        with self.assertRaises(InputError):
            Fast(company, 365, more.get("opts")).run(list(events), ONES)

    def test_two_loans_and_a_cover_of_2(self):               # finding 59
        loan = {"id": "z", "balance": 1, "payment_month": 1, "months_left": 1}
        run(base(loans=[loan, dict(loan, id="y")]))
        self.refused(base(loans=[loan, loan]))
        c = base()
        c["insurance"]["credit_cover"] = 2
        self.refused(c)

    PARTS = [("insurance", "credit_cover"), ("insurance", "interruption_cover"), ("insurance", "cyber_cover"),
             ("insurance", "cyber_interruption_cover"), ("can_cut", "payroll"), ("can_cut", "other"), ("grow_costs",),
             ("customers", 0, "payroll_share"), ("suppliers", 0, "stops_share")]
    AMOUNTS = [("revenue_per_day",), ("cash",), ("payroll_month",), ("rent_month",), ("other_fixed_month",), ("owner_month",),
               ("tax_month",), ("line", "limit"), ("line", "drawn"), ("loans", 0, "balance"), ("loans", 0, "payment_month"),
               ("scheduled", 0, "amount")]

    def changed(self, way, value):
        c = base(loans=[{"id": "l", "balance": 1, "payment_month": 1, "months_left": 1}], scheduled=[{"day": 5, "amount": 1}])
        place = c
        for step in way[:-1]:
            place = place[step]
        place[way[-1]] = value
        return c

    def test_parts(self):
        for way in self.PARTS:
            for good in (0, 1):
                run(self.changed(way, good))
            for bad in (JUST_OVER, 2, -1e-9, float("nan"), "1", True):
                self.refused(self.changed(way, bad))

    def test_amounts(self):
        for way in self.AMOUNTS:
            run(self.changed(way, 1e15))
            for bad in (1e15 * JUST_OVER, float("inf"), -1, 10 ** 400, "1"):
                self.refused(self.changed(way, bad))
        for name in ("protection_one_off", "protection_yearly"):
            run(base(), opts={name: 1e15})
            self.refused(base(), opts={name: 1.1e15})

    def test_a_weight_is_not_a_part(self):
        c = base()                                           # A and B weigh 40 and 60, or 0.4 and 0.6
        c["customers"][0]["share"], c["customers"][1]["share"] = 40, 60
        self.close(run(c)["cash"][364], 138500)

    def test_the_sum_of_the_wages_has_room_for_rounding(self):
        c = base(customers=[dict(base()["customers"][0], id=i, share=1, payroll_share=p)
                            for i, p in (("a", 0.3), ("b", 0.6), ("c", 0.1))])
        self.assertGreater(0.3 + 0.6 + 0.1 + 1e-10, 1)
        c["customers"][2]["payroll_share"] += 5e-10
        run(c)
        c["customers"][2]["payroll_share"] += 1e-9
        self.refused(c)

    def test_parts_of_the_events(self):
        for kind, target in (("demand_fall", None), ("credit_cut", None), ("customer_lost", "A")):
            run(base(), event(kind, 100, target, size=1))
            self.refused(base(), event(kind, 100, target, size=JUST_OVER))
        for kind, target in (("cyberattack", None), ("lawsuit", None), ("channel_closed", "web"), ("supplier_fails", "S1")):
            run(base(), event(kind, 100, target, size=0, share=1))
            self.refused(base(), event(kind, 100, target, size=0, share=JUST_OVER))
        for free in (event("input_price", 100, "S1", size=3), event("staff_cost", 100, size=3), event("rates_up", 100, size=3),
                     event("currency", 100, size=3), event("customer_late", 100, "A", size=500)):
            run(base(), free)                                # 13.6: not limited to 1

    def test_charges(self):
        # 1,000 of sales a day: 1e12 days of sales is 1e15.
        for kind in ("cyberattack", "key_person", "premises_stop", "lawsuit"):
            run(base(), event(kind, 100, size=1e12))
            self.refused(base(), event(kind, 100, size=1.001e12))

    def test_after_the_end_it_is_checked_all_the_same(self):
        self.assertEqual(run(base(), event("lawsuit", 365, size=5))["cash"], run(base())["cash"])
        self.refused(base(), event("demand_fall", 365, size=3))
        self.refused(base(), event("customer_lost", 9999, "nobody"))

    def test_ids(self):
        for group in ("customers", "suppliers"):
            for bad in ("", None, 7, True):
                self.refused(self.changed((group, 0, "id"), bad))
            run(self.changed((group, 0, "id"), " "))         # 13.6: text that is not empty
            c = base()
            c[group][1]["id"] = c[group][0]["id"]
            self.refused(c)
        c = base()                                           # the same id in two lists is not repeated
        c["suppliers"][0]["id"] = "A"
        run(c)

    def test_context(self):
        for name in ("systems_share", "key_person_share", "premises_share"):
            check_context({name: 1})
            check_context({name: None})
            for bad in (JUST_OVER, -0.1, "1"):
                with self.assertRaises(InputError):
                    check_context({name: bad})
        web = {"id": "web", "share": 1}
        check_context({"channels": [web, dict(web, id="shop")]})
        check_context({"channels": None})
        for bad in ([web, web], [dict(web, id="")], [dict(web, share=1.1)], [{"id": "web"}], "web"):
            with self.assertRaises(InputError):
                check_context({"channels": bad})

    def test_start_day(self):
        run(base(start_day=364))
        self.refused(base(start_day=365))

    def test_what_is_missing(self):
        for name in [k for k in base() if k not in ("name", "sector", "currency")]:
            c = base()
            del c[name]
            self.refused(c)
        for group, name in (("line", "drawn"), ("can_cut", "other"), ("insurance", "cyber_cover")):
            c = base()
            del c[group][name]
            self.refused(c)

    def test_what_an_event_carries(self):                    # 13.7
        full = event("lawsuit", 5, size=1)
        for name in full:
            self.refused(base(), {k: v for k, v in full.items() if k != name})
        self.assertEqual(run(base(), dict(full, size=None, duration=None, share=None))["cash"], run(base())["cash"])
        cut = event("credit_cut", 5)                         # the only one that may come with no size: the whole line
        self.assertNotIn("size", cut)
        line = {"limit": 20000, "drawn": 0, "rate_year": 0}
        self.assertEqual(self.both(idle(line=line), cut)["limit"][5:], [0] * 360)
        self.assertEqual(self.both(idle(line=line), dict(cut, size=None))["limit"], [20000] * 365)       # null is 0
        for name in ("duration", "share", "target", "day"):
            self.refused(base(), {k: v for k, v in cut.items() if k != name})

    def test_targets(self):
        self.refused(base(), event("rates_up", 5, "A", size=0.1))                # a blow that takes none
        self.refused(base(), event("lawsuit", 5, "S1", size=1))
        for bad in (None, "", 5, "nobody"):
            self.refused(base(), event("customer_late", 5, bad, size=1))
            self.refused(base(), event("supplier_fails", 5, bad))
        for bad in (None, "", 5):
            self.refused(base(), event("channel_closed", 5, bad))
        run(base(), event("input_price", 5, None, size=0.1))
        self.refused(base(), event("input_price", 5, "A", size=0.1))

    def test_a_closed_channel_of_the_context(self):
        case = {"company": base(), "events": [event("channel_closed", 5, "web", share=0.1)],
                "context": {"channels": [{"id": "web", "share": 0.2}]}}
        self.assertIsNone(refusal(case))
        case["context"]["channels"][0]["id"] = "shop"
        self.assertIn("unknown channel", refusal(case))


class CommonFiles(unittest.TestCase):
    """The two lists that both programs read."""

    def test_bad_inputs(self):
        cases = load(os.path.join(COMMON, "bad_inputs.json"))
        self.assertGreaterEqual(len(cases), 40)
        for case in cases:
            why = refusal(case)
            self.assertIsNotNone(why, case["name"])
            self.assertNotIn("unknown options", why, case["name"])               # refused for what it says, not by accident

    def test_good_inputs(self):
        cases = load(os.path.join(COMMON, "good_inputs.json"))
        self.assertTrue(cases)
        for case in cases:
            self.assertIsNone(refusal(case), case["name"])


@unittest.skipUnless(shutil.which("node"), "needs node")
class BothEngines(unittest.TestCase):
    """A small part of against.py, with the real other engine: new companies, and companies with one odd field."""

    def test_new_companies_and_odd_ones(self):
        text = io.StringIO()
        with contextlib.redirect_stdout(text):
            code = against.main(["--cases", "45", "--odd", "300", "--seed", "77"])
        self.assertEqual(code, 0, text.getvalue())

    def test_the_search_with_equal_rooms(self):              # 13.8, and a company of the usual ones
        text = io.StringIO()
        with tempfile.TemporaryDirectory() as folder, contextlib.redirect_stdout(text):
            some = against.whole_case(7700013)
            few = ("customer_lost", "demand_fall", "cyberattack", "premises_stop", "lawsuit")
            some["library"] = [x for x in some["library"] if x["type"] in few]
            _, both = against.other_engine(load(os.path.join(HERE, "ties.json")) + [some], folder, "ties")
            code = compare_stress(both)
        self.assertIn("reverse: triples: ", text.getvalue())
        self.assertEqual(code, 0, text.getvalue())
        self.assertNotIn("same worst result", text.getvalue())


class Comparison(unittest.TestCase):
    """The other engine is played by this one: does the comparison see each thing of version 1.4?"""

    def case(self):
        company, table = poor(30000, owner_keeps=[500]), [t / 1000 for t in range(365)]
        asked = []
        r = run(company, opts={"payroll_cut_on": lambda t: asked.append(t) or table[t]})
        result = {k: [None if x != x else x for x in v] if isinstance(v, list) else v
                  for k, v in r.items() if k not in ("ledger", "last_day", "room")}
        return {"company": company, "events": [], "sales_path": ONES, "opts": {}, "payroll_cut_by_day": table,
                "result": dict(result, payroll_cut_asked=asked)}

    def call(self, content, *flags):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "cases.json")
            with open(path, "w", encoding="utf-8") as f:
                json.dump(content, f, allow_nan=False)
            text = io.StringIO()
            with contextlib.redirect_stdout(text):
                code = cli.main([*flags, path])
        return code, text.getvalue()

    def test_it_sees_each_difference(self):
        code, text = self.call([self.case()], "--compare")
        self.assertEqual(code, 0, text)
        self.assertNotIn("not compared", text)
        for change, seen in ((lambda r: r["limit"].__setitem__(50, 1000), "limit on day 50"),
                             (lambda r: r.update(payroll_cut=0.9), "payroll_cut"),
                             (lambda r: r.update(payroll_cut_asked=[73]), "payroll_cut_asked"),
                             (lambda r: r.update(payroll_cut_asked=[74, 74]), "payroll_cut_asked")):
            case = self.case()
            change(case["result"])
            code, text = self.call([case], "--compare")
            self.assertEqual(code, 1)
            self.assertIn(seen, text)

    def test_the_lists_of_inputs(self):
        good, bad = {"name": "g", "company": base()}, {"name": "b", "company": base(cash=-1)}
        self.assertEqual(self.call([bad], "--bad-inputs")[0], 0)
        self.assertEqual(self.call([good], "--good-inputs")[0], 0)
        code, text = self.call([bad, good], "--bad-inputs")
        self.assertEqual(code, 1)
        self.assertIn("1 g: accepted", text)
        code, text = self.call([bad, good], "--good-inputs")
        self.assertEqual(code, 1)
        self.assertIn("0 b: refused: cash", text)
        self.assertEqual(self.call([], "--bad-inputs")[0], 1)                    # an empty list proves nothing


if __name__ == "__main__":
    unittest.main()
