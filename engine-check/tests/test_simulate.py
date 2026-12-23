import math
import unittest

from tests.helpers import ONES, base, event, idle, random_case, run
from engine_check.simulate import InputError, simulate


class Close(unittest.TestCase):
    def close(self, a, b, places=6):
        self.assertAlmostEqual(a, b, places=places)

    def closing(self, r, expected):
        self.assertIsNone(r["broke"])
        self.close(r["cash"][364], expected)


class HandCalculation(Close):
    def test_no_events(self):                              # tests/hand.md
        r = run(base())
        self.closing(r, 138500)
        self.close(r["cash"][0], 100500)
        self.close(r["cash"][28], 100000 + 29 * 500)
        self.close(r["cash"][29], 100000 + 30 * 500 - 12000)
        self.close(r["sales_total"], 365000)
        self.close(r["min_cash"], 100500)
        self.assertEqual((r["min_cash_day"], r["reacted"]), (0, None))

    def test_terms_before_day_0(self):
        # Customers pay in 60 days, suppliers in 30: with no season the books are already full on day 0, nothing changes.
        c = base()
        for x in c["customers"]:
            x["pays_in_days"] = 60
        self.closing(run(c), 138500)

    def test_terms_of_0_days(self):
        # Everything collected and paid the same day: the same +500 a day.
        c = base()
        for x in c["customers"]:
            x["pays_in_days"] = 0
        for x in c["suppliers"]:
            x["paid_in_days"] = 0
        self.assertEqual([round(v, 6) for v in run(c)["cash"]], [round(v, 6) for v in run(base())["cash"]])

    def test_season(self):
        # January 7 and the other months 1: mean 18 / 12 = 1.5, so January sells 7/1.5 and the rest 1/1.5 of 1,000.
        # January = days with floor(d / 30.4375) = 0, that is 0..30: 31 days.
        c = base(season=[7] + [1] * 11)
        r = run(c)
        self.close(r["sales_total"], 1000 * (31 * 7 + 334 * 1) / 1.5)
        # Day 0 collects what was sold on day -30 (day 335 of the year, December): 666.67, not January.
        # It pays suppliers 0.4 x 666.67 and other variable 0.1 x 4,666.67.
        self.close(r["cash"][0], 100000 + 0.6 * 1000 / 1.5 - 0.1 * 7000 / 1.5)

    def test_start_day_wraps(self):
        # Starting on day 364 the first day is December and the second is January.
        c = base(start_day=364, season=[2] + [1] * 11)
        for x in c["customers"] + c["suppliers"]:
            x["pays_in_days" if "pays_in_days" in x else "paid_in_days"] = 0
        r = run(c)
        mean = 13 / 12
        self.close(r["cash"][0], 100000 + 500 / mean)
        self.close(r["cash"][1], 100000 + 500 / mean + 1000 / mean)

    def test_shares_are_normalised(self):
        c = base()
        c["customers"][0]["share"], c["customers"][1]["share"] = 4, 6
        self.closing(run(c), 138500)

    def test_sales_path(self):
        # Month 11 = days 335..364 (30 days) sells double: only the other variable cost (100 a day) is seen, since the
        # extra sales are collected and paid from day 365.
        r = run(base(), path=[1.0] * 11 + [2.0])
        self.closing(r, 138500 - 30 * 100)
        self.close(r["sales_total"], 365000 + 30000)

    def test_loan(self):
        # 3 payments of 500 on days 29, 59 and 89 and no more. The balance is not used.
        r = run(base(loans=[{"id": "l", "balance": 99999, "payment_month": 500, "months_left": 3}]))
        self.closing(r, 138500 - 1500)
        self.close(r["cash"][88], run(base())["cash"][88] - 1000)
        self.close(r["cash"][89], run(base())["cash"][89] - 1500)


class OneBlow(Close):
    """Losing 1 of sales costs, inside the year, 1 - 0.4 - 0.1 = 0.5 of cash if it was sold up to day 334
    (collected and paid to suppliers 30 days later), and saves 0.1 if it was sold after."""

    def test_customer_lost(self):
        # A owes 30 days x 400 = 12,000 on day 200; a quarter, 3,000, is never paid.
        # Not sold on days 200..364: 165 x 400 = 66,000. Not collected: days 200..334, 135 x 400 = 54,000.
        # Suppliers save 0.4 x 54,000 = 21,600; other variable saves 0.1 x 66,000 = 6,600.
        # 138,500 - 3,000 - 54,000 + 21,600 + 6,600 = 109,700.
        lost = event("customer_lost", 200, "A", size=0.25, duration=1)
        r = run(base(), lost)
        self.closing(r, 109700)
        self.close(r["sales_total"], 299000)
        # Credit cover 0.8: 0.8 x 3,000 = 2,400 on day 290.
        c = base()
        c["insurance"]["credit_cover"] = 0.8
        covered = run(c, lost)
        self.closing(covered, 109700 + 2400)
        self.close(covered["cash"][289] - r["cash"][289], 0)
        self.close(covered["cash"][290] - r["cash"][290], 2400)

    def test_erased_includes_what_was_due_after_the_end(self):
        # A pays in 120 days and leaves on day 270 owing 120 x 400 = 48,000, of which 10,000 were due after day 364.
        # Credit cover 0.8 of the 48,000: 38,400 on day 360 (S5).
        c = base()
        c["customers"][0]["pays_in_days"] = 120
        lost = event("customer_lost", 270, "A", size=1)
        without = run(c, lost)
        c["insurance"]["credit_cover"] = 0.8
        r = run(c, lost)
        self.close(r["ledger"]["erased"], 48000)
        self.close(r["cash"][359] - without["cash"][359], 0)
        self.close(r["cash"][360] - without["cash"][360], 38400)

    def test_customer_lost_on_day_0(self):
        # What was sold before day 0 is also owed: 12,000. All of it erased.
        r = run(base(), event("customer_lost", 0, "A", size=1))
        self.close(r["ledger"]["erased"], 12000)
        self.close(r["cash"][0], 100000 + 600 - 400 - 60)     # B pays 600; suppliers 400; other variable 0.1 x 600

    def test_customer_late(self):
        # On day 100 A owes days 100..129; they become 120..149. Sales of days 100..109 go from 130..139 to 150..159.
        # Money of A by day: 100..119 nothing, 120..139 400, 140..159 800, then 400 again.
        late = event("customer_late", 100, "A", size=20, duration=10)
        r, normal = run(base(), late), run(base())
        behind = [r["cash"][t] - normal["cash"][t] for t in range(365)]
        self.close(behind[99], 0)
        self.close(behind[100], -400)
        self.close(behind[119], -8000)
        self.close(behind[139], -8000)
        self.close(behind[149], -4000)
        self.close(behind[159], 0)
        self.closing(r, 138500)

    def test_customer_late_past_the_end(self):
        # On day 350, 20 days late: what was due on 350..364 (15 x 400) falls after the end.
        self.closing(run(base(), event("customer_late", 350, "A", size=20, duration=100)), 138500 - 6000)

    def test_customer_late_rounds_half_up(self):
        # 2.5 days are 3 (Math.round), not 2 (Python's round): on day 102 A still pays nothing.
        r, normal = run(base(), event("customer_late", 100, "A", size=2.5)), run(base())
        self.close(r["cash"][102] - normal["cash"][102], -1200)

    def test_demand_fall(self):
        # 10 days at half: 5,000 not sold, x 0.5 = -2,500.
        self.closing(run(base(), event("demand_fall", 100, size=0.5, duration=10)), 136000)

    def test_supplier_fails(self):
        # Until day 100 + max(20, 40) = 140. Stops from day 110 (buffer 10): 30 days x 500 = 15,000 not sold, -7,500.
        # S1 costs 15 % more on what is sold on days 100..139: (10 x 1,000 + 30 x 500) x 0.3 x 0.15 = 1,125.
        r = run(base(), event("supplier_fails", 100, "S1", duration=20))
        self.closing(r, 138500 - 7500 - 1125)
        self.close(r["sales_total"], 350000)

    def test_supplier_fails_longer_than_replace(self):
        # Duration 60 > 40: stops days 110..159, 50 x 500 = 25,000 -> -12,500; (10,000 + 25,000) x 0.045 = 1,575.
        self.closing(run(base(), event("supplier_fails", 100, "S1", duration=60)), 138500 - 12500 - 1575)

    def test_input_price(self):
        # 50 days x 1,000 x 0.3 x 0.2 = 3,000 for S1; x 0.4 = 4,000 for all.
        self.closing(run(base(), event("input_price", 100, "S1", size=0.2, duration=50)), 135500)
        self.closing(run(base(), event("input_price", 100, None, size=0.2, duration=50)), 134500)

    def test_cyberattack(self):
        # 10 days x 600 = 6,000 not sold -> -3,000; one-off cost 5 x 1,000. Total -8,000.
        attack = event("cyberattack", 100, size=5, duration=10, share=0.6)
        self.closing(run(base(), attack), 130500)
        # Cyber cover 0.5 of 5,000 on day 145.
        c = base()
        c["insurance"]["cyber_cover"] = 0.5
        r = run(c, attack)
        self.closing(r, 133000)
        self.close(r["cash"][145] - run(base(), attack)["cash"][145], 2500)
        self.close(r["cash"][144] - run(base(), attack)["cash"][144], 0)
        # Interruption cover 0.8, wait 3: days 103..109, 7 x 600 x (1 - 0.1 - 0.4) x 0.8 = 1,680, on days 148..154.
        c = base()
        c["insurance"].update(interruption_cover=0.8, interruption_wait_days=3)
        r = run(c, attack)
        self.closing(r, 130500 + 1680)
        self.close(r["cash"][147] - run(base(), attack)["cash"][147], 0)
        self.close(r["cash"][148] - run(base(), attack)["cash"][148], 240)

    def test_key_person(self):
        # 30 days x 100 = 3,000 not sold -> -1,500; one-off 2 x 1,000.
        self.closing(run(base(), event("key_person", 100, size=2, duration=30, share=0.1)), 135000)

    def test_credit_cut(self):
        # Sells nothing; 10,000 drawn at 12 %: 100 of interest on days 29 and 59. On day 70 the 10,000 are due.
        # 5,000 - 200 - 10,000 = -5,200 with no line left: broke on day 70, simulation stops on day 79.
        c = idle(line={"limit": 20000, "drawn": 10000, "rate_year": 0.12})
        r = run(c, event("credit_cut", 10))
        self.close(r["cash"][69], 4800)
        self.close(r["cash"][70], -5200)
        self.assertEqual(r["broke"], 70)
        self.close(r["cash"][79], -5200)
        self.assertTrue(math.isnan(r["cash"][80]))
        self.assertEqual((r["drawn"][69], r["drawn"][70]), (10000, 0))

    def test_credit_cut_freezes_the_limit(self):
        # Cash 50: the interest of day 29 leaves -50. With the line open it draws 50; with it cut it cannot.
        c = idle(cash=50, line={"limit": 20000, "drawn": 10000, "rate_year": 0.12})
        self.close(run(c)["drawn"][29], 10050)
        r = run(c, event("credit_cut", 10))
        self.close(r["cash"][29], -50)
        self.assertEqual(r["broke"], 29)

    def test_rates_up(self):
        # 10,000 drawn; active days 20..79: 15 % on days 29 and 59 (125 each), 12 % the other ten (100 each).
        c = idle(line={"limit": 10000, "drawn": 10000, "rate_year": 0.12})
        self.closing(run(c, event("rates_up", 20, size=0.03, duration=60)), 5000 - 2 * 125 - 10 * 100)

    def test_premises_stop(self):
        # 10 days with nothing sold: -5,000; one-off 3,000. Cover 1 after 2 days: 8 x 1,000 x 0.5 = 4,000.
        stop = event("premises_stop", 100, size=3, duration=10, share=1)
        self.closing(run(base(), stop), 130500)
        c = base()
        c["insurance"].update(interruption_cover=1, interruption_wait_days=2)
        self.closing(run(c, stop), 134500)

    def test_lawsuit(self):
        self.closing(run(base(), event("lawsuit", 100, size=10)), 128500)

    def test_channel_closed(self):
        # Days 300..364 at 80 %: 65 x 200 = 13,000 not sold. Days 300..334 not collected: -7,000, suppliers +2,800;
        # other variable +1,300. Total -2,900.
        self.closing(run(base(), event("channel_closed", 300, "web", duration=100, share=0.2)), 135600)

    def test_staff_cost(self):
        # Active on days 100..199: payrolls of days 119, 149 and 179, +600 each.
        self.closing(run(base(), event("staff_cost", 100, size=0.1, duration=100)), 136700)

    def test_currency(self):
        # 50 days x 1,000 x 0.4 x 0.1 = 2,000.
        self.closing(run(base(), event("currency", 100, size=0.1, duration=50)), 136500)


class Together(Close):
    def test_same_kind_multiplies(self):
        # 0.5 x 0.8 = 0.4: 600 a day not sold, 10 days, x 0.5 = -3,000.
        self.closing(run(base(), event("demand_fall", 100, size=0.5, duration=10),
                         event("demand_fall", 100, size=0.2, duration=10)), 135500)

    def test_two_on_the_same_day(self):
        # 10,000 of lawsuit and 8,000 of cyberattack (above); the order of the list does not matter.
        a, b = event("lawsuit", 100, size=10), event("cyberattack", 100, size=5, duration=10, share=0.6)
        self.closing(run(base(), a, b), 120500)
        self.assertEqual(run(base(), a, b)["cash"], run(base(), b, a)["cash"])

    def test_late_and_lost_on_the_same_day(self):
        # 12,000 owed, half erased, the other half 20 days later, in either order: days 220..249, 200 each.
        a = event("customer_late", 200, "A", size=20, duration=5)
        b = event("customer_lost", 200, "A", size=0.5)
        r, other = run(base(), a, b), run(base(), b, a)
        for day in range(365):
            self.close(r["cash"][day], other["cash"][day])
        only_lost = run(base(), event("customer_lost", 200, "A", size=1))
        self.close(r["cash"][219] - only_lost["cash"][219], 0)
        self.close(r["cash"][249] - only_lost["cash"][249], 6000)

    def test_one_starts_before_the_other_ends(self):
        # Attack A 60 % on days 100..109 and B 50 % on days 105..114: 5 days at 0.4, 5 at 0.2, 5 at 0.5.
        # Not sold: 3,000 + 4,000 + 2,500 = 9,500 -> -4,750. No one-off costs.
        a = event("cyberattack", 100, duration=10, share=0.6)
        b = event("cyberattack", 105, duration=10, share=0.5)
        self.closing(run(base(), a, b), 138500 - 4750)
        # Cover 1, wait 3: A counts on 103..109, B on 108..114.
        # 103,104: 600 each. 105..107: only A is past its wait: 1,000 x 0.5 (B) x 0.6 = 300 each. 108,109: 800 each.
        # 110..114: 500 each. 1,200 + 900 + 1,600 + 2,500 = 6,200 x margin 0.5 = 3,100.
        c = base()
        c["insurance"].update(interruption_cover=1, interruption_wait_days=3)
        self.closing(run(c, a, b), 138500 - 4750 + 3100)

    def test_two_delays_add_up(self):
        # Late 20 days from day 100 and 10 more from day 110. A sale of day 115 is due on 115 + 30 + 20 + 10 = 175; one
        # of day 105 was due on 155 and moves to 165. So on day 110 what is due on 110.. also moves 10 more.
        a = event("customer_late", 100, "A", size=20, duration=30)
        b = event("customer_late", 110, "A", size=10, duration=30)
        r, normal = run(base(), a, b), run(base())
        behind = [r["cash"][t] - normal["cash"][t] for t in range(365)]
        # Nothing from A on days 100..129 (due 100 -> 120 -> 130): 30 x 400 behind on day 129.
        self.close(behind[99], 0)
        self.close(behind[129], -12000)
        # Sales of days 130..139 have only the second delay (active until 139): due 170..179.
        # Sales of days 140 on are normal again (due 170 on). Everything is recovered at the end.
        self.closing(r, 138500)

    def test_late_customer_then_lost(self):
        # Late 20 days on day 190, lost on day 200 with everything erased. On day 200 A owes what was due on 190..219
        # (now 210..239), 12,000, plus sales of days 190..199, 4,000: 16,000 erased.
        r = run(base(), event("customer_late", 190, "A", size=20, duration=30),
                event("customer_lost", 200, "A", size=1))
        self.close(r["ledger"]["erased"], 16000)


class Edges(Close):
    def test_customer_with_all_the_sales(self):
        # The only customer leaves on day 100: from then on nothing is sold; 30 days of suppliers (400) still due.
        # Day 129: owed 30,000 collected, 12,000 paid, payment of 12,000 on day 119 -> then only fixed costs.
        c = base(customers=[{"id": "A", "name": "A", "share": 1, "pays_in_days": 30, "crowd": False}])
        r = run(c, event("customer_lost", 100, "A", size=0))
        self.close(r["sales_total"], 100000)
        self.close(r["cash"][99], 100000 + 100 * 500 - 3 * 12000)
        self.close(r["cash"][129], 114000 + 30 * 600 - 12000)
        # 120,000 on day 129, less 12,000 on days 149, 179, .. : day 329 is the 7th -> 36,000; 359 -> 24,000.
        self.close(r["cash"][364], 24000)

    def test_line_at_its_limit(self):
        # Rent 1,000 a month and 500 in cash, line 700. Day 29: -500, draws 500. Day 59: -1,000 - 5 of interest, only
        # 200 left: cash -805 and drawn 700. Broke on day 59.
        c = idle(cash=500, rent_month=1000, line={"limit": 700, "drawn": 0, "rate_year": 0.12})
        r = run(c)
        self.close(r["cash"][29], 0)
        self.close(r["drawn"][29], 500)
        self.close(r["cash"][59], -805)
        self.close(r["drawn"][59], 700)
        self.assertEqual(r["broke"], 59)

    def test_line_is_repaid(self):
        # +500 a day over the opening cash goes to the line: 1,200 drawn are gone in 3 days.
        r = run(base(line={"limit": 5000, "drawn": 1200, "rate_year": 0.12}))
        self.assertEqual([round(x, 6) for x in r["drawn"][:4]], [700, 200, 0, 0])
        self.assertEqual([round(x, 6) for x in r["cash"][:4]], [100000, 100000, 100300, 100800])

    def test_drawn_above_the_limit(self):
        # 1,000 drawn with a limit of 600 (S9): nothing more can be drawn, and nothing is taken back.
        c = idle(cash=5, rent_month=10, line={"limit": 600, "drawn": 1000, "rate_year": 0})
        r = run(c)
        self.close(r["cash"][29], -5)
        self.close(r["drawn"][29], 1000)

    def test_blow_on_the_last_day(self):
        self.closing(run(base(), event("lawsuit", 364, size=10)), 128500)
        self.closing(run(base(), event("lawsuit", 365, size=10)), 138500)
        # Nothing to collect in time, only the other variable cost of one day is saved: 0.1 x 400.
        self.closing(run(base(), event("customer_lost", 364, "A", size=0)), 138540)
        # Broke needs 10 days: a hole on the last day is not a break (S12).
        r = run(base(), event("lawsuit", 364, size=1000))
        self.assertIsNone(r["broke"])
        self.close(r["min_cash"], 138500 - 1000000)
        self.assertEqual(r["min_cash_day"], 364)

    def test_ten_days_in_a_row(self):
        # Zero terms, +500 a day, cash 0. A cost of 4,700 on day 0 leaves -4,200, .., -200 on day 8 and +300 on day 9:
        # 9 days short, survives. A cost of 5,200 leaves -200 on day 9: broke on day 0. And with grace 9 the first breaks.
        c = base(cash=0, payroll_month=0, rent_month=0, other_fixed_month=0, owner_month=0)
        self.close(run(c, event("lawsuit", 0, size=4.7))["cash"][8], -200)
        self.assertIsNone(run(c, event("lawsuit", 0, size=4.7))["broke"])
        self.assertEqual(run(c, event("lawsuit", 0, size=5.2))["broke"], 0)
        self.assertEqual(run(c, event("lawsuit", 0, size=4.7), opts={"grace_days": 9})["broke"], 0)

    def test_management_reacts(self):
        # Only fixed costs, 12,000 a month, 30,000 in cash. Day 59: 6,000 < 11,827.5 -> reacts on day 59 + 15 = 74,
        # and pays 0.5 x 6,000. Day 89: 3,000 + 2,000 + 600 + 0 = 5,600. 3,000 - 5,600 = -2,600: broke on day 89.
        c = base(revenue_per_day=0, cash=30000, can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 15})
        r = run(c)
        self.close(r["cash"][59], 6000)
        self.close(r["cash"][73], 6000)
        self.close(r["cash"][74], 3000)
        self.close(r["cash"][89], -2600)
        self.assertEqual((r["reacted"], r["broke"]), (74, 89))
        # With no lag it reacts the day after.
        c["can_cut"]["lag_days"] = 0
        self.assertEqual(run(c)["reacted"], 60)
        # Cuts that arrive exactly on a payment day apply to that payment: 59 + 30 = 89.
        c["can_cut"]["lag_days"] = 30
        self.close(run(c)["cash"][89], 6000 - 3000 - 5600)

    def test_management_reacts_under_half_of_the_opening_room(self):
        # Same costs. Opening room 10,000 + 12,000 - 2,000 = 20,000; half, 10,000, is less than 11,827.5.
        # Day 29: 10,000 - 12,000 - 20 of interest = -2,020, drawn from the line: room 0 + 12,000 - 4,020 = 7,980.
        # It reacts on day 29 + 15 = 44. With a line of 17,000 the half is 12,500, the 11,827.5 rule: room 12,980, not yet.
        c = base(revenue_per_day=0, cash=10000, line={"limit": 12000, "drawn": 2000, "rate_year": 0.12},
                 can_cut={"payroll": 0.5, "other": 0.4, "lag_days": 15})
        r = run(c)
        self.close(r["drawn"][29], 4020)
        self.close(r["min_room"] if r["broke"] is None else r["cash"][29] + 12000 - r["drawn"][29], 7980)
        self.assertEqual(r["reacted"], 44)
        c["line"]["limit"] = 17000
        self.assertEqual(run(c)["reacted"], 59 + 15)
        # Under it, not on it: of 2,000 in cash, a cost of 1,000 on day 0 leaves exactly the half; 1,001 leaves less.
        c = base(revenue_per_day=0, cash=2000, can_cut={"payroll": 0, "other": 0, "lag_days": 5})
        self.assertIsNone(run(c, H=29, opts={"protection_one_off": 1000})["reacted"])
        self.assertEqual(run(c, H=29, opts={"protection_one_off": 1001})["reacted"], 5)

    def test_room(self):
        # The line cut of the test above: 15,000 until day 9, 5,000 from day 10 (the limit falls to what is drawn),
        # less the interest, and -5,200 on day 70.
        c = idle(line={"limit": 20000, "drawn": 10000, "rate_year": 0.12})
        r = run(c, event("credit_cut", 10))
        self.close(r["min_room"], -5200)
        self.assertEqual(r["min_room_day"], 70)
        r = run(c)                                           # 12 interests of 100, the last on day 359
        self.close(r["min_room"], 13800)
        self.assertEqual((r["min_room_day"], r["min_cash_day"]), (359, 359))
        r = run(base())
        self.assertEqual((r["min_room"], r["min_room_day"]), (100500, 0))

    def test_one_off_cost_of_day_0(self):
        # P1: paid on day 0 like any other one-off cost; the opening cash is still 100,000.
        r = run(base(), opts={"protection_one_off": 3000})
        self.close(r["cash"][0], 97500)
        self.closing(r, 135500)

    def test_duration_0(self):
        # S4: what happens on the day still happens. 5,000 of the attack and no lost sales; 8,000 of A 20 days later.
        self.closing(run(base(), event("cyberattack", 100, size=5, duration=0, share=0.6)), 133500)
        r, normal = run(base(), event("customer_late", 100, "A", size=20, duration=0)), run(base())
        self.close(r["cash"][119] - normal["cash"][119], -8000)

    def test_frozen_limit(self):
        # S10: 1,200 drawn when the line is cut on day 0; it is repaid in 3 days (+500 a day) and on day 10 a cost of
        # 200,000 can only draw 1,200 again, not 5,000 and not 0.
        c = base(line={"limit": 5000, "drawn": 1200, "rate_year": 0.12})
        r = run(c, event("credit_cut", 0), event("lawsuit", 10, size=200))
        self.close(r["drawn"][9], 0)
        self.close(r["drawn"][10], 1200)

    def test_supplier_buffer_longer_than_the_failure(self):
        # Buffer 50 > 40: never stops; only the dearer cost, 40 x 1,000 x 0.045 = 1,800.
        c = base()
        c["suppliers"][0]["buffer_days"] = 50
        self.closing(run(c, event("supplier_fails", 100, "S1", duration=20)), 138500 - 1800)

    def test_factor_never_under_0(self):
        # Everything stops, no negative sales: 10 days x 1,000 x 0.5. Above 1 it is an error since version 1.4 (13.5).
        self.closing(run(base(), event("premises_stop", 100, duration=10, share=1)), 133500)
        self.closing(run(base(), event("demand_fall", 100, size=1, duration=10)), 133500)
        for bad in (event("premises_stop", 100, duration=10, share=1.7), event("demand_fall", 100, size=3, duration=10)):
            with self.assertRaises(InputError):
                run(base(), bad)

    def test_bad_input_is_an_error(self):
        for change in ({"cash": -1}, {"revenue_per_day": float("nan")}, {"payroll_month": float("inf")},
                       {"season": [0] * 12}, {"season": [1] * 11}, {"rent_month": "7"}):
            with self.assertRaises(InputError):
                run(base(**change))
        c = base()
        c["customers"][0]["share"] = c["customers"][1]["share"] = 0
        with self.assertRaises(InputError):
            run(c)
        for bad in (event("customer_lost", 5, "nobody"), event("nothing", 5), event("lawsuit", -3),
                    event("lawsuit", 5, size=float("nan")), event("lawsuit", 5.5)):
            with self.assertRaises(InputError):
                run(base(), bad)
        with self.assertRaises(InputError):
            run(base(), path=[1.0] * 11)
        with self.assertRaises(InputError):
            run(base(), opts={"graceDays": 10})
        null = {"type": "lawsuit", "target": None, "day": 3, "size": None, "duration": None, "share": None}
        self.closing(run(base(), null), 138500)              # null = 0

    def test_inputs_are_not_changed(self):
        c, e = base(), event("supplier_fails", 5, "S1")
        before = (repr(c), repr(e))
        run(c, e)
        self.assertEqual((repr(c), repr(e)), before)


class RandomCompanies(Close):
    """300 random companies with up to 8 events of any type."""
    CASES = range(300)

    def test_money_is_conserved(self):
        broke = 0
        for seed in self.CASES:
            company, events, path = random_case(seed)
            r = simulate(company, events, path)
            broke += r["broke"] is not None
            k = r["ledger"]
            paid = k["suppliers"] + k["other_variable"] + k["monthly"] + k["one_off"]
            closing = company["cash"] + k["collected"] + k["insurance"] - paid + k["drawn"] - k["repaid"]
            scale = max(company["revenue_per_day"], paid)
            self.assertLess(abs(closing - r["cash"][r["last_day"]]) / scale, 1e-9)
            # What was sold is collected, erased or still owed.
            self.assertLess(abs(k["opening_receivables"] + r["sales_total"] - k["collected"] - k["erased"]
                                - k["owed_at_end"]) / scale, 1e-9)
            # The line: what it had, plus drawn, less repaid.
            self.assertLess(abs(company["line"]["drawn"] + k["drawn"] - k["repaid"]
                                - r["drawn"][r["last_day"]]) / scale, 1e-9)
        self.assertTrue(30 < broke < 270, broke)           # the sample has both kinds

    def test_a_longer_horizon_does_not_change_the_past(self):
        for seed in self.CASES:
            company, events, path = random_case(seed)
            events = [e for e in events if e["day"] < 365]
            a = simulate(company, events, path, 365)
            b = simulate(company, events, path + [1.0] * 6, 500)
            for t in range(a["last_day"] + 1):
                self.assertEqual(a["cash"][t], b["cash"][t])

    def test_the_order_of_the_list_does_not_matter(self):
        for seed in self.CASES:
            company, events, path = random_case(seed)
            a = simulate(company, events, path)
            b = simulate(company, events[::-1], path)
            self.assertEqual(a["broke"], b["broke"])
            for t in range(a["last_day"] + 1):
                self.assertLess(abs(a["cash"][t] - b["cash"][t]) / company["revenue_per_day"], 1e-7)

    def test_more_cash_never_breaks_earlier_if_management_has_nothing_to_cut(self):
        # With something to cut it is false: see the next test and QUESTIONS.md, S14.
        for seed in self.CASES:
            company, events, path = random_case(seed)
            company["owner_month"] = 0
            company["can_cut"].update(payroll=0, other=0)
            days = []
            for factor in (1.0, 1.02, 1.3, 3.0):
                richer = dict(company, cash=company["cash"] * factor)
                r = simulate(richer, events, path)
                days.append(math.inf if r["broke"] is None else r["broke"])
            self.assertEqual(days, sorted(days), seed)

    def test_more_cash_can_break_earlier_because_management_reacts_later(self):
        # S14. Rent 9,000 and owner 3,000 a month, no sales. It reacts under 30 x 12,000 / 30.4375 = 11,827.5 (half of
        # the opening room is more). With 23,700, day 29 leaves 11,700: it reacts on day 30, the owner takes nothing on
        # day 59 (2,700 left) and it breaks on day 89. With 23,900, day 29 leaves 11,900: it does not react, pays
        # 12,000 on day 59 and breaks that day.
        c = base(revenue_per_day=0, payroll_month=0, other_fixed_month=0, rent_month=9000, owner_month=3000,
                 can_cut={"payroll": 0, "other": 0, "lag_days": 0})
        poorer, richer = run(dict(c, cash=23700)), run(dict(c, cash=23900))
        self.assertEqual((poorer["reacted"], poorer["broke"]), (30, 89))
        self.assertEqual(richer["broke"], 59)


if __name__ == "__main__":
    unittest.main()
