"""Section 10 of the text and the three additions of the third round, each worked out by hand.

base(): sells 1,000 a day (A 400, B 600), pays 400 to suppliers and 100 of other variable cost, 12,000 every 30 days, and
closes at 138,500 (tests/hand.md). A sale of 1 up to day 334 is worth 0.5 of cash inside the year."""
import copy
import unittest

from tests.helpers import base, event, idle, random_case, run
from engine_check.fast import Fast
from engine_check.simulate import InputError, simulate

JANUARY = [7] + [1] * 11            # mean 1.5: 31 days (0..30) of 4,666.67 and 334 of 666.67


class Hand(unittest.TestCase):
    def close(self, a, b, places=6):
        self.assertAlmostEqual(a, b, places=places)

    def both(self, company, *events, path=None, opts=None):
        """The line-by-line engine, after checking that the fast one says the same."""
        r = run(company, *events, path=path, opts=opts)
        f = Fast(company, 365, opts).run(list(events), path or [1.0] * 12)
        for key in ("broke", "reacted"):
            self.assertEqual(r[key], f[key])
        for t in range(r["last_day"] + 1):
            self.close(r["cash"][t], f["cash"][t])
        return r

    def closing(self, r, expected):
        self.assertIsNone(r["broke"])
        self.close(r["cash"][364], expected)


class Stock(Hand):
    def company(self, stock, paid=30, **changes):
        c = base(season=JANUARY, **changes)
        c["suppliers"][0].update(stock_days=stock, paid_in_days=paid)
        return c

    def test_buys_before_it_sells(self):
        # S1 is 0.3 of sales: 1,400 a day for January and 200 for the rest. With 31 days of stock and 30 to pay:
        # day k = 0..29 pays what was bought on k - 30 for day k + 1, January: 30 x 1,400 = 42,000. Without stock, 6,000.
        with_stock, without = self.both(self.company(31)), self.both(self.company(0))
        self.close(with_stock["cash"][29] - without["cash"][29], -36000)
        # Days 30..60: with stock, purchases of days 0..30 for February, 31 x 200; without, January, 31 x 1,400.
        self.close(with_stock["cash"][60] - without["cash"][60], (6000 + 43400) - (42000 + 6200))
        # Day 364 pays the purchase of day 334, for day 365: January again, 1,400 against 200.
        self.close((with_stock["cash"][364] - with_stock["cash"][363]) - (without["cash"][364] - without["cash"][363]), -1200)

    def test_paid_the_day_it_buys(self):
        # Nothing owed before day 0. Day 0 buys for day 31: 200 and not 1,400. Day 334 buys for day 365: 1,400.
        with_stock, without = self.both(self.company(31, paid=0)), self.both(self.company(0, paid=0))
        self.close(with_stock["cash"][0] - without["cash"][0], 1200)
        self.close(with_stock["cash"][333] - without["cash"][333], 31 * 1200)
        self.close(with_stock["cash"][334] - without["cash"][334], 30 * 1200)
        self.close(with_stock["cash"][364], without["cash"][364])        # a whole year buys the same

    def test_the_day_of_the_purchase_decides(self):
        # No season: what it buys today is what it sells today, so the stock changes nothing, whatever happens.
        events = [event("demand_fall", 100, size=0.5, duration=10), event("customer_lost", 200, "A", size=0.25),
                  event("input_price", 150, "S1", size=0.2, duration=50), event("supplier_fails", 260, "S1", duration=20)]
        c = base()
        c["suppliers"][0]["stock_days"] = 100
        a, b = self.both(c, *events, path=[1.2] * 6 + [0.7] * 6), self.both(base(), *events, path=[1.2] * 6 + [0.7] * 6)
        for t in range(365):
            self.close(a["cash"][t], b["cash"][t])

    def test_a_fall_stops_the_purchases_of_that_day(self):
        # Demand at 0 on days 300..309, 31 days of stock, paid the same day. Those days it does not buy for days
        # 331..340 (666.67 a day): 10 x 200 not paid to S1, 10 x 66.67 to S2 (30 days later), 10 x 66.67 of other
        # variable, and 6,666.67 not collected.
        fall = event("demand_fall", 300, size=1, duration=10)
        c = self.company(31, paid=0)
        r, normal = self.both(c, fall), self.both(c)
        self.close(r["cash"][309] - normal["cash"][309], 2000 + 666.6666667, 5)
        self.close(r["cash"][364] - normal["cash"][364], 2000 + 2 * 666.6666667 - 6666.6666667, 5)

    def test_limits(self):
        for bad in (366, -1, 2.5):
            with self.assertRaises(InputError):
                run(self.company(bad))
        run(self.company(365))


class Importer(Hand):
    """Sells 60 % between September and December and pays its goods 100 days before the sale (130 of stock, 30 to pay)."""

    def company(self, **changes):
        c = base(cash=400000, season=[0.6] * 8 + [1.8] * 4, payroll_month=0, rent_month=0, other_fixed_month=0,
                 owner_month=9000, other_variable_rate=0)
        c["suppliers"] = [dict(c["suppliers"][0], id="goods", cost_rate=0.55, paid_in_days=30, stock_days=130)]
        c["customers"][0]["pays_in_days"], c["customers"][1]["pays_in_days"] = 45, 0
        c.update(copy.deepcopy(changes))
        return c

    @staticmethod
    def apart(cash, drawn=0.0):
        """Written apart: follows each day of SALE, not each day of purchase. The goods of the sale of day s cost 550 x season
        and are paid on day s - 100. A pays 45 days after the sale and B on the day. No function of the engine is used."""
        def sold(s):
            day = s % 365
            return 1000 * (0.6 if day < 243.5 else 1.8)      # 8 months of 30.4375 days = 243.5
        out = []
        for t in range(365):
            goods = sum(0.55 * sold(s) for s in range(100, t + 101))
            from_a = sum(0.4 * sold(s) for s in range(-45, t - 44))
            from_b = sum(0.6 * sold(s) for s in range(0, t + 1))
            out.append(cash + from_a + from_b - goods - 9000 * ((t + 1) // 30))
        return out

    def test_share_of_the_season(self):
        # Days 244..364 at 1.8 and 0..243 at 0.6: 121 x 1.8 + 244 x 0.6 = 364.2, and 217.8 / 364.2 = 59.8 %.
        self.close(self.both(self.company())["sales_total"], 364200)

    def test_against_the_calculation_apart(self):
        r, apart = self.both(self.company()), self.apart(400000)
        for t in range(365):
            self.close(r["cash"][t], apart[t])
        # It is the goods of the autumn, paid from May on (day 144 = 244 - 100), that empty the cash before September.
        lowest = min(range(365), key=lambda t: apart[t])
        self.assertEqual(r["min_cash_day"], lowest)
        self.assertTrue(230 <= lowest < 275, lowest)

    def test_the_line_pays_the_goods(self):
        # Same company with little cash and a free line: cash less what is drawn is the calculation apart.
        r = self.both(self.company(cash=20000, line={"limit": 200000, "drawn": 0, "rate_year": 0}))
        apart = self.apart(20000)
        self.assertIsNone(r["broke"])
        self.assertGreater(max(r["drawn"]), 10000)
        for t in range(365):
            self.close(r["cash"][t] - r["drawn"][t], apart[t])

    def test_without_the_stock_it_looks_safe(self):
        # The same company as version 1.2 saw it, paying 30 days after the sale: its lowest cash is 393,700. With the goods
        # paid 100 days before, 349,480: the hole is 7 times deeper (6,300 against 50,520 under the opening 400,000).
        c = self.company()
        c["suppliers"][0]["stock_days"] = 0
        self.close(self.both(c)["min_cash"], 393700)
        self.close(self.both(self.company())["min_cash"], 349480)
        self.close(min(self.apart(400000)), 349480)


class InAdvance(Hand):
    def company(self, days, **changes):
        c = base(**changes)
        c["customers"][0]["pays_in_days"] = -days
        return c

    def test_no_season(self):
        # A pays 400 every day, for 60 days later. The same +500 a day.
        self.closing(self.both(self.company(60)), 138500)

    def test_season(self):
        # 31 days ahead. Day 0: A pays for day 31, 0.4 x 666.67; B pays December, 0.6 x 666.67; suppliers 0.4 x 666.67;
        # other variable 0.1 x 4,666.67 (the sale of the day is January's).
        r = self.both(self.company(31, season=JANUARY))
        self.close(r["cash"][0], 100000 + (0.4 + 0.6 - 0.4) * 2000 / 3 - 0.1 * 14000 / 3)
        # Day 334: A pays for day 365, January: 0.4 x 4,666.67. B 400, suppliers 266.67, other variable 66.67.
        self.close(r["cash"][334] - r["cash"][333], 0.4 * 14000 / 3 + (0.6 - 0.4 - 0.1) * 2000 / 3)
        self.close(r["sales_total"], 1000 * (31 * 7 + 334) / 1.5)

    def test_lost(self):
        # Lost on day 200: nothing is owed, so nothing is erased and no insurance. 165 x 400 = 66,000 not collected (all
        # inside the year); suppliers save 0.4 x 54,000 and other variable 0.1 x 66,000.
        c = self.company(60)
        c["insurance"]["credit_cover"] = 0.8
        r = self.both(c, event("customer_lost", 200, "A", size=0.25))
        self.closing(r, 138500 - 66000 + 21600 + 6600)
        self.assertEqual(r["ledger"]["erased"], 0)

    def test_late_does_nothing(self):
        self.assertEqual(self.both(self.company(60), event("customer_late", 100, "A", size=90, duration=90))["cash"],
                         self.both(self.company(60))["cash"])

    def test_falls_and_stops_of_today(self):
        # The demand and the operation of the day it pays count, not those of the day of the sale: 10 days at half and at
        # 0.8 of operation, 0.4: not collected from A 10 x 400 x 0.6 = 2,400 at once.
        r = self.both(self.company(60), event("demand_fall", 100, size=0.5, duration=10),
                      event("channel_closed", 100, "web", duration=10, share=0.2))
        normal = self.both(self.company(60))
        self.close(r["cash"][109] - normal["cash"][109], -2400 + 600)      # and 0.1 x 6,000 of other variable
        self.closing(r, 138500 - 6000 * 0.5)

    def test_limits(self):
        run(self.company(180))
        for bad in (181, 0.5, 1000):
            with self.assertRaises(InputError):
                run(self.company(bad))


class WagesAndReplacement(Hand):
    LOST = event("customer_lost", 200, "A", size=0.25)       # closes at 109,700 (test_simulate, test_customer_lost)

    def company(self, share=0.5, **can_cut):
        c = base()
        c["customers"][0]["payroll_share"] = share
        c["can_cut"].update(can_cut)
        return c

    def test_wages(self):
        # Half of the 6,000 goes with A from day 260: payments of days 269, 299, 329 and 359.
        self.closing(self.both(self.company(), self.LOST), 109700 + 4 * 3000)
        # The notice ends on the day of the payment: counts. One day later: not.
        self.closing(self.both(self.company(notice_days=69), self.LOST), 109700 + 4 * 3000)
        self.closing(self.both(self.company(notice_days=70), self.LOST), 109700 + 3 * 3000)

    def test_wages_and_management(self):
        # No sales, 30,000 of cash. Day 59 leaves 6,000: it reacts on day 74 and pays 3,000 of severance (half of all the
        # payroll, nothing for A's). Day 89: 6,000 x 0.5 (cut) x 0.5 (A lost on day 0, notice 60) + 2,000 + 600.
        c = self.company(payroll=0.5, other=0.4, lag_days=15)
        c.update(revenue_per_day=0, cash=30000)
        r = self.both(c, event("customer_lost", 0, "A"))
        self.assertEqual(r["reacted"], 74)
        self.close(r["cash"][74], 3000)
        self.close(r["cash"][89], 3000 - 1500 - 2000 - 600)

    def test_limits(self):
        c = self.company(0.6)
        c["customers"][1]["payroll_share"] = 0.4
        run(c)
        c["customers"][1]["payroll_share"] = 0.41
        with self.assertRaises(InputError):
            run(c)
        with self.assertRaises(InputError):
            run(self.company(1.2))

    def test_replaced(self):
        # Lost on day 100 owing nothing lost (size 0); from day 200 its place sells half, 200 a day.
        # Not sold: 100 x 400 + 165 x 200 = 73,000. Not collected: 100 x 400 + 135 x 200 = 67,000. Suppliers save
        # 26,800 and other variable 7,300: 138,500 - 67,000 + 34,100 = 105,600.
        lost = dict(event("customer_lost", 100, "A"), regain=0.5, regain_days=100)
        r = self.both(base(), lost)
        self.closing(r, 105600)
        self.close(r["sales_total"], 292000)
        self.close(r["cash"][199] - self.both(base(), event("customer_lost", 100, "A"))["cash"][199], 0)
        # Half of its wages comes back too: day 179 saves 3,000 and days 209, 239, .., 359 (6) save 1,500.
        self.closing(self.both(self.company(), lost), 105600 + 3000 + 6 * 1500)

    def test_replaced_by_default_after_a_year(self):
        lost = dict(event("customer_lost", 100, "A"), regain=1)
        r = simulate(base(), [lost], [1.0] * 17, 500)
        never = simulate(base(), [event("customer_lost", 100, "A")], [1.0] * 17, 500)
        self.close(r["cash"][464] - never["cash"][464], 0)
        self.close(r["cash"][465] - never["cash"][465], -40)      # sells again on day 100 + 365; first the 0.1 of cost
        self.close(r["cash"][495] - never["cash"][495], -31 * 40 + 400 - 160)

    def test_replaced_in_advance(self):
        # A pays in advance: its replacement does too. 100 x 400 + 165 x 200 not collected, all inside the year.
        c = base()
        c["customers"][0]["pays_in_days"] = -30
        lost = dict(event("customer_lost", 100, "A"), regain=0.5, regain_days=100)
        self.closing(self.both(c, lost), 138500 - 73000 + 26800 + 7300)

    def test_regain_goes_from_0_to_1(self):
        with self.assertRaises(InputError):
            run(base(), dict(event("customer_lost", 100, "A"), regain=1.5))


class Growth(Hand):
    def test_costs_grow_with_sales(self):
        # Month 5 (days 153..182, with the payment of day 179) sells 1.3: 30 x 300 x 0.5 = +4,500. Payroll and other
        # fixed, 7,000, grow 0.5 x (1.3 - 1.1) = 10 %: -700.
        path = [1.0] * 5 + [1.3] + [1.0] * 6
        self.closing(self.both(base(), path=path), 143000)
        self.closing(self.both(base(grow_costs=0.5), path=path), 142300)
        # Up to 1.1, nothing: 30 x 100 x 0.5. And never less than 1 when sales fall.
        self.closing(self.both(base(grow_costs=0.5), path=[1.0] * 5 + [1.1] + [1.0] * 6), 140000)
        self.closing(self.both(base(grow_costs=0.5), path=[1.0] * 5 + [0.5] + [1.0] * 6), 138500 - 7500)
        with self.assertRaises(InputError):
            run(base(grow_costs=1.01))


class TaxesAndDates(Hand):
    def test_tax(self):
        self.closing(self.both(base(tax_month=1000)), 126500)

    def test_tax_belongs_to_the_fixed_costs_and_stops(self):
        # No sales: 13,000 a month. It reacts under 30 x 13,000 / 30.4375 = 12,813 (11,827 without the tax in it).
        # 38,400: day 59 leaves 12,400 -> reacts on day 74, pays 3,000. Day 89: 3,000 + 2,000 + 600, no owner, no tax.
        c = base(revenue_per_day=0, cash=38400, tax_month=1000, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 15})
        r = self.both(c)
        self.assertEqual(r["reacted"], 74)
        self.close(r["cash"][89], 12400 - 3000 - 5600)

    def test_scheduled(self):
        # Two on the same day add up; the last day counts; day 365 does not.
        c = base(scheduled=[{"day": 100, "amount": 5000}, {"day": 100, "amount": 1000}, {"day": 364, "amount": 500},
                            {"day": 365, "amount": 9999}])
        r = self.both(c)
        self.closing(r, 132000)
        self.close(r["cash"][100] - run(base())["cash"][100], -6000)
        with self.assertRaises(InputError):
            run(base(scheduled=[{"day": -1, "amount": 5}]))


class Hole(Hand):
    """+100 a day from 10,000, nothing else."""

    def purse(self, *events, **opts):
        c = base(cash=10000, other_variable_rate=0, payroll_month=0, rent_month=0, other_fixed_month=0, owner_month=0)
        for x in c["customers"]:
            x["pays_in_days"] = 0
        c["suppliers"] = [dict(c["suppliers"][0], cost_rate=0.9, paid_in_days=0)]
        return self.both(c, *events, opts=dict(opts, keep_going=True))

    def test_it_recovers(self):
        # 15,000 on day 0: -4,900, and -100 on day 48. Broke on day 0, 49 days short, recovered on day 49.
        r = self.purse(event("lawsuit", 0, size=15))
        self.assertEqual((r["broke"], r["short_days"], r["recovered"], r["last_day"]), (0, 49, 49, 364))
        self.close(r["deepest"], -4900)
        self.close(r["cash"][364], 31500)
        self.close(r["sales_total"], 365000)

    def test_never_short(self):
        r = self.purse()
        self.assertEqual((r["broke"], r["short_days"], r["deepest"], r["recovered"]), (None, 0, 0, 0))

    def test_ends_under_0(self):
        r = self.purse(event("lawsuit", 0, size=60))         # 46,500 in the year against 60,000
        self.assertEqual((r["broke"], r["short_days"], r["recovered"]), (0, 365, None))
        self.close(r["deepest"], -49900)

    def test_the_first_break_and_the_last_recovery(self):
        # Two holes: 15,000 on day 0 (49 days) and 30,000 on day 100: 5,100 + 100 x 100 .. day 100 has 20,100 - 45,000.
        # 10,000 + 100 x 350 = 45,000: day 349 is the first at 0. Short on 0..48 and 100..348.
        r = self.purse(event("lawsuit", 0, size=15), event("cyberattack", 100, size=30))
        self.assertEqual((r["broke"], r["short_days"], r["recovered"]), (0, 49 + 249, 349))
        self.close(r["deepest"], 10000 + 101 * 100 - 45000)

    def test_short_without_breaking(self):
        r = self.purse(event("lawsuit", 0, size=10.5))       # -400, -300, -200, -100, 0
        self.assertEqual((r["broke"], r["short_days"], r["recovered"]), (None, 4, 4))

    def test_the_same_until_the_break(self):
        for seed in range(60):
            company, events, path = random_case(seed, hard=True)
            a, b = simulate(company, events, path), simulate(company, events, path, 365, {"keep_going": True})
            self.assertEqual(a["broke"], b["broke"])
            n = a["last_day"] + 1
            self.assertEqual(a["cash"][:n], b["cash"][:n])
            self.assertFalse(any(x != x for x in b["cash"]))


class Additions(Hand):
    def test_credit_wait_days(self):
        # Lost on day 200 with 3,000 erased and cover 0.8: 2,400 on day 230 and not on day 290.
        c = base()
        c["insurance"].update(credit_cover=0.8, credit_wait_days=30)
        lost = event("customer_lost", 200, "A", size=0.25)
        r, without = self.both(c, lost), self.both(base(), lost)
        self.close(r["cash"][229] - without["cash"][229], 0)
        self.close(r["cash"][230] - without["cash"][230], 2400)
        c["insurance"]["credit_wait_days"] = 0               # the same day
        self.close(self.both(c, lost)["cash"][200] - without["cash"][200], 2400)

    def two(self, first, second, a_day=100, b_day=105):
        c = base()
        c["insurance"].update(interruption_cover=1, cyber_interruption_cover=0.5, interruption_wait_days=3)
        return self.both(c, event(first, a_day, duration=10, share=0.6), event(second, b_day, duration=10, share=0.5))

    def test_two_covers(self):
        # Premises 60 % on 100..109 (paid from 103) and attack 50 % on 105..114 (from 108): the losses cost 4,750.
        # Premises: 103, 104: 600; 105..107, with the attack still waiting, 300; 108, 109: first, 600. 3,300 x 0.5 = 1,650.
        # Attack: 108, 109: what it adds, 400 x 0.5 = 200; 110..114: 500. 2,900 x 0.5 (margin) x 0.5 (cover) = 725.
        self.closing(self.two("premises_stop", "cyberattack"), 138500 - 4750 + 1650 + 725)
        # The other way round: attack 3,300 x 0.5 x 0.5 = 825 and premises 2,900 x 0.5 = 1,450.
        self.closing(self.two("cyberattack", "premises_stop"), 138500 - 4750 + 825 + 1450)

    def test_two_covers_on_the_same_day(self):
        # Same start, 10 days at 0.2 of sales: -4,000. Paid 7 days: the first of the list 600, the second 200 more.
        self.closing(self.two("premises_stop", "cyberattack", 100, 100), 134500 + 7 * (600 * 0.5 + 200 * 0.25))
        self.closing(self.two("cyberattack", "premises_stop", 100, 100), 134500 + 7 * (600 * 0.25 + 200 * 0.5))

    def test_equal_covers_are_the_old_rule(self):
        # 3,100 in test_simulate, test_one_starts_before_the_other_ends. A hair of difference goes by the new way.
        for cyber in (1, 1 - 1e-12):                         # a cover above 1 is an error since version 1.4 (13.5)
            c = base()
            c["insurance"].update(interruption_cover=1, cyber_interruption_cover=cyber, interruption_wait_days=3)
            r = self.both(c, event("cyberattack", 100, duration=10, share=0.6), event("cyberattack", 105, duration=10, share=0.5))
            self.closing(r, 138500 - 4750 + 3100)

    LINE = {"limit": 20000, "drawn": 10000, "rate_year": 0.12}

    def test_part_of_the_line(self):
        # Cut of 75 % on day 10: 5,000 remain, but 10,000 are drawn, so the limit is 10,000 until day 69. On day 70 the
        # 5,000 above are paid: 6,000 - 2 x 100 - 5,000 = 800. Then 50 of interest, 10 times: 300 at the end.
        r = self.both(idle(cash=6000, line=self.LINE), event("credit_cut", 10, size=0.75))
        self.close(r["cash"][69], 5800)
        self.assertEqual((r["drawn"][69], r["drawn"][70]), (10000, 5000))
        self.close(r["cash"][70], 800)
        self.closing(r, 300)
        self.close(r["min_room"], 300)                       # limit and drawn, 5,000 each

    def test_a_cut_that_does_not_reach_what_is_drawn(self):
        # 20 % on day 10: 16,000 remain at once, nothing to pay on day 70. Room 5,000 + 6,000, less the interest.
        r = self.both(idle(line=self.LINE), event("credit_cut", 10, size=0.2))
        self.closing(r, 5000 - 1200)
        self.close(r["min_room"], 3800 + 6000)
        self.assertEqual(self.both(idle(line=self.LINE), event("credit_cut", 10, size=0))["cash"], run(idle(line=self.LINE))["cash"])

    def test_no_size_is_the_whole_line(self):
        whole = self.both(idle(line=self.LINE), event("credit_cut", 10, size=1))
        missing = event("credit_cut", 10)
        self.assertNotIn("size", missing)
        self.assertEqual(self.both(idle(line=self.LINE), missing)["broke"], whole["broke"])
        self.assertEqual(whole["broke"], 70)
        # Written as null it is 0, a cut that takes nothing, since version 1.4 (13.7).
        nothing = self.both(idle(line=self.LINE), dict(missing, size=None))
        self.assertEqual(nothing["cash"], self.both(idle(line=self.LINE))["cash"])

    def test_two_cuts(self):
        # Half on day 10 (10,000 remain) and half of that on day 40 (5,000 remain, 10,000 drawn: the limit stays at 10,000).
        # Day 70: 10,000 drawn, nothing above 10,000. Day 100: 5,000 are paid. 6,000 - 3 x 100 - 5,000 = 700.
        r = self.both(idle(cash=6000, line=self.LINE), event("credit_cut", 10, size=0.5), event("credit_cut", 40, size=0.5))
        self.close(r["cash"][99], 5700)
        self.close(r["cash"][100], 700)

    def test_a_later_cut_is_not_undone(self):
        # Section 11. Nothing drawn. 20 % on day 10: 16,000 remain. 50 % on day 40: 8,000. On day 70 the first one falls due: the
        # limit stays at 8,000 and does not go back to 16,000. A cost of 20,000 on day 80 breaks: 5,000 + 8,000 < 20,000.
        c = idle(line={"limit": 20000, "drawn": 0, "rate_year": 0}, scheduled=[{"day": 80, "amount": 20000}])
        r = self.both(c, event("credit_cut", 10, size=0.2), event("credit_cut", 40, size=0.5))
        self.assertEqual((r["drawn"][80], r["broke"]), (8000, 80))
        self.close(r["cash"][80], -7000)

    def with_wages(self):
        c = base()
        c["customers"][0]["payroll_share"] = 0.5             # 3,000 a month
        return c

    def test_two_losses_wages_do_not_come_back(self):
        # Section 11. Lost on day 100 and again on day 200, never replaced: the wages left on day 160 and stay gone, 7
        # payments (179, 209, .., 359) x 3,000. What A owes is reduced each time: 12,000 x 0.5 on day 100, then nothing.
        one = self.both(base(), event("customer_lost", 100, "A", size=0.5))
        two = self.both(self.with_wages(), event("customer_lost", 100, "A", size=0.5), event("customer_lost", 200, "A", size=0.5))
        self.close(two["cash"][364] - one["cash"][364], 21000)
        self.close(two["ledger"]["erased"], 6000)

    def test_two_losses_the_latest_decides_the_sales(self):
        # Replaced by 0.5 after 50 days, and the second time by 0.25 after 20. A sells 200 a day on days 150..199, nothing on
        # 200..219 and 100 a day from 220: 50 x 400 + 50 x 200 + 20 x 400 + 145 x 300 = 81,500 not sold.
        first = dict(event("customer_lost", 100, "A"), regain=0.5, regain_days=50)
        second = dict(event("customer_lost", 200, "A"), regain=0.25, regain_days=20)
        r = self.both(base(), first, second)
        self.close(r["sales_total"], 365000 - 81500)
        # Wages: gone from day 160 (notice of the first), when half of the place is already back: 1,500 on day 179.
        # From day 200 the place is empty: 3,000 on day 209. From day 220 a quarter is back: 2,250 on days 239, .., 359 (5).
        w = self.both(self.with_wages(), first, second)
        self.close(w["cash"][364] - r["cash"][364], 1500 + 3000 + 5 * 2250)

    def test_two_losses_the_first_one_no_longer_brings_anything_back(self):
        # The first would be replaced on day 250, but on day 200 it is lost again and that time for good: 265 x 400.
        first = dict(event("customer_lost", 100, "A"), regain=1, regain_days=150)
        r = self.both(self.with_wages(), first, event("customer_lost", 200, "A"))
        self.close(r["sales_total"], 365000 - 265 * 400)
        self.close(r["cash"][364] - self.both(base(), event("customer_lost", 100, "A"))["cash"][364], 21000)

    def test_two_losses_owed_twice(self):
        # B, 600 a day and 30 days: 18,000 owed on day 100, half erased. On day 110 it still owes days 110..129: 20 x 600
        # x 0.5 = 6,000, half again: 3,000.
        r = self.both(base(), event("customer_lost", 100, "B", size=0.5), event("customer_lost", 110, "B", size=0.5))
        self.close(r["ledger"]["erased"], 9000 + 3000)


class EverythingOn(Hand):
    def test_money_is_conserved(self):
        broke = 0
        for seed in range(300):
            company, events, path, opts = random_case(seed, hard=seed % 2 == 0, extras=True)
            r = simulate(company, events, path, 365, opts)
            broke += r["broke"] is not None
            k = r["ledger"]
            paid = k["suppliers"] + k["other_variable"] + k["monthly"] + k["one_off"]
            scale = max(company["revenue_per_day"], paid)
            closing = company["cash"] + k["collected"] + k["insurance"] - paid + k["drawn"] - k["repaid"]
            self.assertLess(abs(closing - r["cash"][r["last_day"]]) / scale, 1e-9)
            # Sold on account: collected later, erased or still owed. Bought: paid or still to pay.
            self.assertLess(abs(k["opening_receivables"] + k["sold_on_account"] - (k["collected"] - k["in_advance"])
                                - k["erased"] - k["owed_at_end"]) / scale, 1e-9)
            self.assertLess(abs(k["opening_payables"] + k["bought"] - k["suppliers"] - k["payable_at_end"]) / scale, 1e-9)
            self.assertLess(abs(company["line"]["drawn"] + k["drawn"] - k["repaid"] - r["drawn"][r["last_day"]]) / scale, 1e-9)
        self.assertTrue(60 < broke < 240, broke)

    def test_a_longer_horizon_does_not_change_the_past(self):
        for seed in range(150):
            company, events, path, opts = random_case(seed, extras=True)
            events = [e for e in events if e["day"] < 365]
            company["scheduled"] = [x for x in company["scheduled"] if x["day"] < 365]
            a = simulate(company, events, path, 365, opts)
            b = simulate(company, events, path + [1.0] * 6, 500, opts)
            for t in range(a["last_day"] + 1):
                self.assertEqual(a["cash"][t], b["cash"][t])


if __name__ == "__main__":
    unittest.main()
