# Open questions on ENGINE_SPEC.md v1.4

Everything asked before is closed in sections 8, 9, 11, 12 and 13 (13.8 closed the last one about the search: two schedules equally bad). This is what is left. Each entry: what the text leaves open · **Read:** what this engine does · **Other:** the
alternative and how much it changes.

## Where the two programs differ

- **G4. The search of protections is not fixed step by step,** so two programs may stop at different plans. On the 12 cases with protections, against all their 729 plans: the other program reaches the best survival at
  156 of 156 budgets, this one at 151 (always within one path of 200). `--compare-stress` therefore checks the cost and the survival of each plan, and that there is no better one for the same money; `--every-plan` checks the
  frontier against all the plans.
- **G5. An option whose name nobody knows** (`graceDays`). **Read:** an error. **Other:** ignored. The text does not say. No figure changes, but a mistyped name goes unseen there.
- **G6. The message of some refusals.** With `can_cut` missing or `loans` that is not a list, both refuse, but the other with a message of the language («Cannot read properties of undefined»), not one that names the field.

## Missing in the text

- **T1. Names of the options with what the protections cost:** `protection_yearly` (a twelfth with each monthly payment) and `protection_one_off` (day 0). Both programs use them and `bad_inputs.json` needs the first.
- **T2. Where the context goes in `simulate`.** A closed channel has to be one of the context (13.7), but the context is not an argument of `simulate` in section 3. The other takes it as `opts.context`; here `check_channels` does it apart.
- **T3. `limit` of `reverse` when the customer pays in advance.** V3: null when size has no effect. `customer_late` does nothing to that customer (10.2): null in both programs. In `customer_lost` its size (the part of what is owed that is never paid)
  has no effect either, because nothing is owed, but the loss itself has. **Read, in both:** as for any other customer: 0 if losing it breaks the company, null if not. To the letter it would always be null.
- **T4. There is no upper limit for the days** (`pays_in_days`, `paid_in_days`, waits): 1e9 passes the checks, and this program would then need the memory for that many days.

## Small, seen by no case

- **M1. `data/sales_model.json`** (`ar1` or `table`) is not defined in `data/README.md`. Only the temporary model of section 5 is compared.
