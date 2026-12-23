# Open questions on ENGINE_SPEC.md v1.3.1

Everything asked before is closed in sections 8, 9 and 11. This is what is left. Each entry: what the text leaves open · **Read:** what this engine does · **Other:** the
alternative and how much it changes.

## Missing in the text

- **G1. Three rules live only in the message that asked for them:** `insurance.credit_wait_days`, `insurance.cyber_interruption_cover` with its way of sharing out a day with two stops, and `credit_cut` with a `size`
  that cuts part of the line. Both programs have them and agree. Whoever reads only `ENGINE_SPEC.md` cannot know them.

## Where the two programs differ

- **G2. Two insured stops that start on the same day, with different covers.** The rule: "in the order of the events' start (then index)". **Read:** the index of the blow in the list of section 5, so the same blows on the
  same days always give the same cash. **Other:** the place in the list of events, which in `reverse` depends on which blow the search puts first. Seen in 1 of 373 trios (`ts_stress_22`, case 0): lowest room -14,809
  there, -10,189 here; the day of breaking is the same.
- **G3. Two ways of combining the same blows that give the same worst result from the same start.** **Read:** the smaller gaps. **Other:** the one that rounding leaves a hair lower. Seen in 1 of 291 pairs; only the days shown change.
- **G4. The search of protections is not fixed step by step,** so two programs may stop at different plans. On the 12 cases with protections, against all their 729 plans: the other program reaches the best survival at
  156 of 156 budgets, this one at 151 (always within one path of 200). The other keeps once a plan of 4,348 when one of 3,666 saves the same (`ts_stress_22`, case 1). `--compare-stress` therefore checks the cost and the survival of
  each plan, and that there is no better one for the same money; `--every-plan` checks the frontier against all the plans.


## Small, seen by no case

- **N1. Sum of `payroll_share`.** **Read:** an error above 1 + 1e-9, because 0.3 + 0.6 + 0.1 may pass 1 by rounding. **Other:** above 1 exactly.
- **N4. Null in an optional field.** **Read:** its default (`regain_days` null = 365, `size` of `credit_cut` null = 1). **Other:** 0, as section 8 says of size, share and duration.
- **M1. `data/sales_model.json`** (`ar1` or `table`) is not defined in `data/README.md` yet. Only the temporary model of section 5 is compared.
