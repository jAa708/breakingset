# python -X utf8 -m unittest test_say -v        Every case has its sentence before there is a result
import unittest
from say import case, sentence
UP, DOWN, NO = "higher", "lower", "no difference could be shown"
def P(burn, costs, altman, reg=DOWN, lo=.66): return dict(companies=5818, rules=dict(b=dict(auc=.70, interval=[lo, .74]), months_burn=dict(auc=.62), months_costs=dict(auc=.65), altman=dict(auc=.68), regression=dict(auc=.80)), against=dict(b=dict(months_burn=dict(read=burn), months_costs=dict(read=costs), altman=dict(read=altman), regression=dict(read=reg))))


class Say(unittest.TestCase):
    def test_cases(self):
        self.assertEqual([case(P(*x)) for x in ((UP, UP, UP), (UP, NO, UP), (NO, NO, NO), (UP, DOWN, UP), (DOWN, DOWN, DOWN))], ["well", "some", "equal", "badly", "badly"]); self.assertEqual(case(P(UP, UP, UP, lo=.49)), "chance")

    def test_every_sentence_says_where_the_accounts_come_from(self):
        for x in ((UP, UP, UP), (UP, NO, UP), (NO, NO, NO), (UP, DOWN, UP)): s = sentence(P(*x))[1]; self.assertIn("accounts worked back from ratios", s); self.assertIn("5,818", s); self.assertNotIn("{", s)

    def test_the_rule_that_is_not_beaten_is_named(self):
        s = sentence(P(UP, NO, UP))[1]; self.assertIn("more than counting for how many months cash lasts at the pace it is being lost (62) and the Altman score (68)", s); self.assertIn("no advantage over counting how many months of bills it has in cash (65) could be shown", s)
        s = sentence(P(UP, DOWN, UP))[1]; self.assertIn("Counting how many months of bills it has in cash (65) does better", s); self.assertNotIn("more than", s.split("ratios.")[1])

    def test_the_best_form_of_months_of_cash_is_the_one_shown(self): self.assertIn("months of cash gets 65", sentence(P(UP, UP, UP))[1])
    def test_the_formula_and_the_split(self):
        self.assertIn("A formula trained on past bankruptcies gets 80", sentence(P(UP, UP, UP))[1]); self.assertNotIn("formula", sentence(P(UP, UP, UP, reg=NO))[1]); self.assertIn("split in another way", sentence(P(UP, UP, UP), .03)[1])


if __name__ == "__main__": unittest.main()
