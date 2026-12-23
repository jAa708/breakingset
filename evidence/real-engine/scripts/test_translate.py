# python -X utf8 -m unittest test_translate -v      (from this folder; the last class needs node 26)
import json, math, os, subprocess, tempfile, unittest
from translate import DEBT_RATE, JOB, TOKEN, TYPICAL, US_TAX, sector_of, translate

NAN = float("nan")
# An invented wholesaler: round numbers that can be followed by hand
SHOP = dict(adsh="invented-1", sic=5099, period=20221231, TA=20e6, rev=36.5e6, cogs=25.55e6, opex=8e6, costs=NAN, OI=2.95e6, NC=1e6, ocf=2.55e6, tax=0.6e6, capex=0.7e6, C0=3e6, ca=14e6, cl=9e6, ar=4e6, inv=3.5e6, ap=3e6,
            D1=1.2e6, DL=5e6, loc=NAN, locn=NAN, int_paid=0.5e6, int_exp=0.55e6, tax_paid=0.4e6, div=0.24e6)
LAB = dict(SHOP, TA=60e6, adsh="invented-2", sic=2834, rev=NAN, cogs=NAN, opex=30e6, OI=-30e6, costs=30e6, NC=4e6, ocf=-24e6, tax=NAN, tax_paid=NAN, capex=1e6, C0=50e6, ar=NAN, inv=NAN, ap=2e6, D1=0.0, DL=0.0, int_paid=NAN, int_exp=NAN, div=NAN)
def but(a, **k): return dict(a, **k)


class Fields(unittest.TestCase):
    def test_a_wholesaler_by_hand(self):
        c, x, n = translate(SHOP)
        # money of running it: half of 2.95 + 1 = 3.95, half of 2.55 + 0.5 + 0.4 = 3.45 -> 3.70; costs 36.5 - 3.7 = 32.8
        self.assertAlmostEqual(n["running"], 32.8e6)
        self.assertEqual((c["sector"], c["revenue_per_day"], c["cash"]), ("retail", 100000, 3e6))
        s = c["suppliers"][0]
        self.assertAlmostEqual(s["cost_rate"], 0.7)
        rest = 32.8e6 - 25.55e6; w = 0.087 + 0.012 + 0.019 + 0.081
        self.assertAlmostEqual(c["payroll_month"], rest * 0.099 / w / 12); self.assertAlmostEqual(c["rent_month"], rest * 0.019 / w / 12)
        self.assertAlmostEqual(c["other_variable_rate"], 0.25 * rest * 0.081 / w / 36.5e6)      # a quarter of the other costs, never above a quarter of the typical ones
        self.assertAlmostEqual(c["other_fixed_month"], 0.75 * rest * 0.081 / w / 12)
        self.assertEqual(c["customers"], [dict(id="all", name="All customers", share=1, pays_in_days=40, crowd=True)])
        self.assertEqual(s["stock_days"], 50)                                                       # 365 x 3.5 / 25.55
        self.assertEqual(s["paid_in_days"], round(365 * 3e6 / (25.55e6 + rest * (0.019 + 0.081) / w)))
        self.assertEqual(c["loans"][0], dict(id="due", balance=1.2e6, payment_month=1e5, months_left=12))
        self.assertAlmostEqual(c["loans"][1]["payment_month"], 0.5e6 / 12); self.assertEqual(c["loans"][1]["balance"], 5e6)
        self.assertAlmostEqual(c["tax_month"], 0.4e6 / 12); self.assertAlmostEqual(c["owner_month"], 2e4); self.assertEqual(x["equipment_year"], 0.7e6)
        self.assertEqual(x["people"], round(rest * 0.099 / w / JOB)); self.assertEqual(c["line"], dict(limit=0, drawn=0, rate_year=0.5e6 / 6.2e6)); self.assertEqual(c["start_day"], 0)
        self.assertAlmostEqual(n["change"], 3.7e6 - 0.5e6 - 0.4e6 - 1.2e6 - 0.7e6 - 0.24e6)

    def test_a_laboratory_without_sales(self):
        c, x, n = translate(LAB)
        self.assertEqual(c["revenue_per_day"], 1); self.assertEqual(c["suppliers"], []); self.assertEqual(c["loans"], []); self.assertEqual(c["other_variable_rate"], 0)
        self.assertAlmostEqual(n["running"], 0.5 * 26e6 + 0.5 * 24e6 + TOKEN)
        self.assertAlmostEqual(12 * (c["payroll_month"] + c["rent_month"] + c["other_fixed_month"]), 25e6 + TOKEN, places=3)
        self.assertAlmostEqual(n["change"], -25e6 - 1e6, places=3); self.assertEqual(c["tax_month"], 0)

    def test_interest(self):
        self.assertAlmostEqual(translate(but(SHOP, int_paid=NAN))[2]["interest_year"], 0.55e6)      # charged when what was paid is not there
        n = translate(but(SHOP, int_paid=NAN, int_exp=NAN))[2]
        self.assertAlmostEqual(n["interest_year"], DEBT_RATE * 6.2e6); self.assertEqual(n["interest"], "typical")
        self.assertEqual(translate(LAB)[2]["interest_year"], 0)
        self.assertEqual(translate(but(SHOP, int_paid=500e6))[2]["interest_year"], 0.55e6)          # a mistake of units

    def test_tax(self):
        self.assertAlmostEqual(translate(but(SHOP, tax_paid=NAN))[2]["tax_year"], 0.6e6)
        self.assertAlmostEqual(translate(but(SHOP, tax_paid=NAN, tax=9e6))[2]["tax_year"], US_TAX * 2.45e6)   # a charge above the rate is not cash
        self.assertAlmostEqual(translate(but(SHOP, tax_paid=NAN, tax=NAN))[2]["tax_year"], US_TAX * 2.45e6)
        self.assertEqual(translate(but(SHOP, tax_paid=-1e5))[2]["tax_year"], 0)
        self.assertAlmostEqual(translate(but(SHOP, tax_paid=400e6))[2]["tax_year"], US_TAX * 2.45e6)
        self.assertEqual(translate(but(SHOP, OI=-1e6, ocf=-1e6))[2]["tax_year"], 0)

    def test_dividends_above_what_the_year_left(self):
        self.assertAlmostEqual(translate(but(SHOP, div=30e6))[2]["dividends_year"], 3.7e6 - 0.5e6 - 0.4e6)

    def test_a_drawn_line_is_not_paid_back_in_the_year(self):
        c, _, n = translate(but(SHOP, loc=1e6))
        self.assertEqual((c["line"]["limit"], c["line"]["drawn"]), (1e6, 1e6)); self.assertAlmostEqual(c["loans"][0]["balance"], 0.2e6)
        self.assertAlmostEqual(c["line"]["rate_year"] * 1e6 + 12 * c["loans"][1]["payment_month"], 0.5e6)
        self.assertEqual(translate(but(SHOP, loc=9e6))[0]["line"]["drawn"], 1.2e6)                  # never more than the debt that is seen

    def test_missing_cost_of_sales_receivables_and_payables(self):
        c, _, n = translate(but(SHOP, cogs=NAN, ar=NAN, ap=NAN))
        t = TYPICAL["retail"]; whole = sum(t[k]["typical"] for k in ("inputs", "payroll", "owner", "rent", "other"))
        self.assertAlmostEqual(c["suppliers"][0]["cost_rate"], t["inputs"]["typical"] / whole * 32.8 / 36.5)
        self.assertEqual((c["customers"][0]["pays_in_days"], c["suppliers"][0]["paid_in_days"]), (11, 12))
        self.assertEqual(translate(but(SHOP, ar=NAN, ca=6.5e6))[0]["customers"][0]["pays_in_days"], 0)       # no room for them in the balance sheet

    def test_cuts(self):
        c, _, n = translate(but(SHOP, rev=1e6, OI=-30e6, ocf=-29e6, ar=3e6, inv=2e6))
        self.assertEqual(c["customers"][0]["pays_in_days"], 365); self.assertEqual(c["suppliers"][0]["cost_rate"], 1); self.assertTrue(n["goods_cut"] and n["collect_cut"] and n["stock_cut"])
        self.assertEqual(c["other_variable_rate"], 0)                                               # nothing is left to move with sales

    def test_a_payment_in_advance_does_not_hide_the_costs(self):
        c, _, n = translate(but(SHOP, ocf=80e6))
        self.assertAlmostEqual(n["running"], 36.5e6 - 3.95e6); self.assertEqual(n["running_from"], "income statement")

    def test_sales_that_only_show_in_the_costs(self):
        n = translate(but(SHOP, rev=NAN, costs=33.55e6))[2]
        self.assertAlmostEqual(n["sales_year"], 36.5e6); self.assertEqual(n["sales"], "from costs")
        self.assertAlmostEqual(translate(but(SHOP, rev=NAN))[2]["sales_year"], 36.5e6)               # cost of sales and other costs

    def test_a_result_without_sales_or_costs(self):
        c, _, n = translate(but(SHOP, rev=NAN, cogs=NAN, opex=NAN))
        self.assertAlmostEqual(n["sales_year"], 3.7e6); self.assertTrue(n["no_costs"]); self.assertEqual((c["suppliers"], c["payroll_month"]), ([], 0))

    def test_purchases_of_machines_written_with_a_minus(self):
        self.assertEqual(translate(but(SHOP, capex=-0.7e6))[1]["equipment_year"], 0.7e6)

    def test_every_industry_has_a_sector(self):
        self.assertTrue(all(sector_of(s) in TYPICAL for s in range(100, 10000)))
        self.assertEqual([sector_of(s) for s in (5812, 5411, 7372, 7389, 2834, 4213, 8062, 1623, 7011)], ["food", "retail", "software", "professional services", "manufacturing", "transport", "health services", "construction", "tourism"])


class Engine(unittest.TestCase):
    """The average year of the engine ends with the money that the accounts say by hand, when nobody reacts."""
    def test_change_of_cash(self):
        rows = [SHOP, but(SHOP, adsh="3", loc=1e6), but(LAB, C0=60e6), but(SHOP, adsh="4", rev=1e6, cogs=3e6, OI=-9e6, ocf=-8e6, C0=80e6), but(SHOP, adsh="5", cogs=NAN, ar=NAN, ap=NAN, D1=9e6, cl=9e6, C0=30e6)]
        made = [translate(r) for r in rows]
        for c, _, _ in made: c["can_cut"]["lag_days"] = 9999
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "c.json")
            with open(p, "w") as f: json.dump([dict(company=c, context=x) for c, x, _ in made], f)
            here = os.path.dirname(os.path.abspath(__file__))
            got = json.loads(subprocess.run(["node", os.path.join(here, "average.ts"), p], capture_output=True, text=True, check=True).stdout)
        for (c, x, n), g in zip(made, got):
            saved = c["line"]["drawn"] * c["line"]["rate_year"]                                      # a company that earns money pays its line back and saves that interest
            off = g["change"] - n["change"]; self.assertGreater(off, -1e-6 * n["yearly_costs"], c["name"]); self.assertLess(off, 1e-6 * n["yearly_costs"] + saved, c["name"]); self.assertIsNone(g["reacted"])


if __name__ == "__main__":
    unittest.main()
