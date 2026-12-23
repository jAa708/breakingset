# python -X utf8 -m unittest test_rebuild -v
import json, os, subprocess, tempfile, unittest
import numpy as np, pandas as pd
from link import link
from rebuild import SPLITS, accounts, company
from rulers import rulers


def set_of(**k):
    """The ratios of an invented company, worked out from its accounts as the set defines them."""
    a = dict(TA=20000.0, STL=6000.0, LTL=2000.0, S=36500.0, INV=3000.0, REC=4000.0, CASH=900.0, PREPAID=100.0, OP=1500.0, GP=1300.0, NP=1000.0, DEP=700.0, PREV=33000.0); a.update(k); ca = a["INV"] + a["REC"] + a["CASH"] + a["PREPAID"]; tl = a["STL"] + a["LTL"]; eq = a["TA"] - tl; cost = a["S"] - a["OP"]
    d = {f"X{i}": np.nan for i in range(1, 65)}; d.update(X1=a["NP"] / a["TA"], X2=tl / a["TA"], X3=(ca - a["STL"]) / a["TA"], X4=ca / a["STL"], X10=eq / a["TA"], X18=a["GP"] / a["TA"], X20=a["INV"] * 365 / a["S"], X21=a["S"] / a["PREV"], X22=a["OP"] / a["TA"], X25=(eq - 5000) / a["TA"], X26=(a["NP"] + a["DEP"]) / tl,
        X29=np.log10(a["TA"]), X30=(tl - a["CASH"]) / a["S"], X36=a["S"] / a["TA"], X38=(eq + a["LTL"]) / a["TA"], X40=(a["CASH"] + a["PREPAID"]) / a["STL"], X44=a["REC"] * 365 / a["S"], X51=a["STL"] / a["TA"], X52=a["STL"] / cost, X55=ca - a["STL"], X63=a["S"] / a["STL"], X64=a["S"] / (a["TA"] - ca)); return a, d


class Rebuild(unittest.TestCase):
    def test_the_accounts_come_back(self):
        a, d = set_of(); b = accounts(pd.DataFrame([d])).iloc[0]
        for k in ("TA", "STL", "LTL", "S", "INV", "REC", "CASH", "OP", "GP", "NP", "DEP"): self.assertAlmostEqual(b[k], a[k], places=5, msg=k)

    def test_the_company_by_hand(self):
        a, d = set_of(); c, x, n = company(accounts(pd.DataFrame([d])).iloc[0].to_dict()); running = 36500 - 1500 - 700; p = SPLITS["poland"]
        self.assertAlmostEqual(c["revenue_per_day"], 100000); self.assertAlmostEqual(c["cash"], 900000); self.assertAlmostEqual(12 * c["payroll_month"], running * p["wages"] * 1000, places=3); self.assertAlmostEqual(c["suppliers"][0]["cost_rate"], running * p["goods"] / 36500)
        self.assertEqual(c["customers"][0]["pays_in_days"], 40); self.assertEqual(c["suppliers"][0]["stock_days"], round(365 * 3000 / (running * p["goods"]))); self.assertEqual(c["suppliers"][0]["paid_in_days"], round(365 * 6000 / (running * (1 - p["wages"]))))
        self.assertAlmostEqual(12 * c["loans"][0]["payment_month"], 200000, places=4); self.assertAlmostEqual(12 * c["tax_month"], 300000, places=4); self.assertAlmostEqual(x["equipment_year"], 700000, places=3)
        self.assertAlmostEqual(n["change"], 1000 * 1000, places=2)                    # the result after tax, because depreciation is spent in machines

    def test_what_cannot_be_rebuilt_is_left_out(self):
        self.assertEqual(company({**accounts(pd.DataFrame([set_of()[1]])).iloc[0].to_dict(), "S": 0.0})[2]["out"], "no sales")
        d = set_of()[1]; d["X30"] = 1.0; self.assertIn("cash", company(accounts(pd.DataFrame([d])).iloc[0].to_dict())[2]["out"]); d["X30"] = np.nan; self.assertIn("missing CASH", company(accounts(pd.DataFrame([d])).iloc[0].to_dict())[2]["out"])

    def test_every_split_adds_up(self):
        for p in SPLITS.values(): self.assertAlmostEqual(p["goods"] + p["wages"] + p["rent"] + p["other"], 1)

    def test_link(self):
        early = pd.DataFrame(dict(S=[100.0, 200.0, 300.0, 200.001], GROWTH=1.0)); late = pd.DataFrame(dict(S=[110.0, 210.0, 330.0], GROWTH=[1.1, 1.05, 1.1])); l = link(late, early); self.assertEqual((l[0], l[2]), (0, 2)); self.assertEqual(l[1], 1)      # the order decides between two that fit

    def test_rulers_point_to_danger(self):
        o, _ = rulers(accounts(pd.DataFrame([set_of()[1], set_of(CASH=50.0, OP=-900.0, GP=-1100.0, NP=-1100.0)[1]]))); self.assertTrue((o.iloc[1] > o.iloc[0]).all())


class Engine(unittest.TestCase):
    def test_the_average_year_ends_as_the_accounts_say(self):
        made = [company(accounts(pd.DataFrame([set_of(**k)[1]])).iloc[0].to_dict(), split=s) for k in ({}, dict(CASH=6000.0, TA=30000.0, OP=-500.0, GP=-800.0, NP=-800.0)) for s in SPLITS]
        with tempfile.TemporaryDirectory() as t:
            p = os.path.join(t, "c.json"); open(p, "w").write(json.dumps([dict(company=c, context=x) for c, x, _ in made])); g = json.loads(subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "average.ts"), p], capture_output=True, text=True, check=True).stdout)
        for (c, x, n), r in zip(made, g): self.assertAlmostEqual(r["unmoved"] / n["change"], 1, places=9)


if __name__ == "__main__": unittest.main()
