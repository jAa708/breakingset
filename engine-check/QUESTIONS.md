# Open questions on ENGINE_SPEC.md v1.3.1

Sections 8, 9 and 11 closed the earlier questions and the code follows them. Only what is still open is here, all of it small. Each entry: what the text leaves open ·
**Read:** what this engine does · **Other:** the alternative and how much it changes. "Base" is the company of `tests/hand.md`.

## Simulation

- **W1. Wages that had come back, when the replacement is lost too.** Lost on day 100, half replaced on day 150, lost again on day 200, notice of 60 days. **Read:** the text word by word: the notice of the first loss has passed and the latest loss
  has brought nothing back, so all the wages are gone on day 200, with no new notice. **Other:** the half that had come back waits for its own notice, until day 260: Base with half of the wages in A,
  1,500 more to pay on day 209 and again on day 239.
- **W2. Two losses of the same customer on the same day.** **Read:** the later in the list is the latest. **Other:** the earlier.
- **N1. Sum of `payroll_share`.** **Read:** an error above 1 + 1e-9, because 0.3 + 0.6 + 0.1 may pass 1 by rounding. **Other:** above 1 exactly.
- **N2. `recovered` and `short_days`.** **Read:** "0 or more" is `cash >= -1e-9`, the same line that counts a short day. They are returned only with `keep_going`. **Other:** cash exactly 0 or more.
- **N4. Null in an optional field.** **Read:** its default (`regain_days` null = 365, `size` of `credit_cut` null = 1). **Other:** 0, as section 8 says of size, share and duration.

## Results and protections

- **P7. Several protections that are free and each save some path.** Gain per money is infinite for all, a tie. **Read:** the tie rule of section 11 (cheaper, fewer, order of the list). **Other:** the one that saves more paths first. The
  search ends in the same place in the tests.
- **P8. Raising the level of a protection already taken** counts as an addition in the greedy part.
- **N6. Names in the library for the replacement.** **Read:** `regain` and `regain_days` in the entry of `customer_lost`.
- **M1.** `data/sales_model.json` (`ar1` or `table`): `data/README.md` does not define it yet. Only the temporary model of section 5 is here.

## What the comparison has not reached yet

`protect` and `exact`; pairs between two suppliers (B7); the choice of 12 blows for the triples; a context with missing names (B2); `stress`, `why` and `reverse` with the fields of section 10. The files `ts_stress_21` and `ts_stress_22` are meant for this.
