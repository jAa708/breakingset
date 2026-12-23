# The sentences of the page say what the intervals say, also when the result is bad.   python -X utf8 -m unittest test_report -v
import unittest
from importlib import import_module
R = import_module("06_report")
A = dict(b=.77, months_of_cash=.71, altman=.72, regression=.82, a=.77); NO = "no difference could be shown"
def X(m, z, r): return dict(months_of_cash=dict(read=m), altman=dict(read=z), regression=dict(read=r))


class Sentences(unittest.TestCase):
    def test_the_first_result(self):
        self.assertIn("better than counting months of cash (0.77 against 0.71) and better than the Altman score (0.72); a formula trained on past bankruptcies ranks them better (0.82)", R.ruler_sentence(A, X("higher", "higher", "lower")))

    def test_a_lead_that_is_lost_is_not_said(self):
        s = R.ruler_sentence(A, X("higher", NO, "lower")); self.assertIn("better than counting months of cash (0.71)", s); self.assertIn("no difference could be shown against the Altman score (0.72)", s); self.assertNotIn("better than the Altman", s)
        s = R.ruler_sentence(A, X("lower", NO, "lower")); self.assertIn("worse than counting months of cash (0.71) and a formula trained on past bankruptcies (0.82)", s); self.assertNotIn("better", s)

    def test_chance(self):
        self.assertIn("do not rank companies better", R.chance_sentence(A, dict(read=NO))); self.assertIn("rank companies better", R.chance_sentence(A, dict(read="higher"))); self.assertIn("worse than one average year", R.chance_sentence(A, dict(read="lower")))

    def test_the_missed_case_has_to_be_a_miss(self):
        self.assertIn("more than two blows", R.missed_sentence(dict(blows_needed="more than two"))); self.assertIn("take two blows", R.missed_sentence(dict(blows_needed=2)))
        with self.assertRaises(AssertionError): R.missed_sentence(dict(blows_needed=0))


if __name__ == "__main__":
    unittest.main()
