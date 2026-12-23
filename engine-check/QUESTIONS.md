# Open questions on ENGINE_SPEC.md v1.3

Sections 8 and 9 closed the earlier questions and the code follows them. Only what is still open is here. Each entry: what the text leaves open ·
**Read:** what this engine does · **Other:** the alternative and how much it changes. "Base" is the company of `tests/hand.md`.

## To decide: the two engines differ here

- **C2. Two losses of the same customer.** It can happen in the product: `customer_loss` and `customer_fails` of `data/blows.json` both take the same customers away.
  **Read:** each loss acts by itself, with its own notice and its own replacement, and they multiply (section 2: effects of the same kind multiply).
  **Other**, what the numbers of the other program show: the latest loss replaces the earlier ones, for sales and for wages. It explains every difference: 128 of the
  1,500 cases of `ts_11`, `ts_12` and `ts_13` differ, all with two losses of one customer, and with that reading 1,500 of 1,500 match.
  - Without replacement the sales are the same (0). Wages are not: Base with half of the wages in A, lost on day 100 and again on day 200. The wages that left on day 160 come
    back on day 200, until the notice of the second loss ends on day 260: payments of days 209 and 239, 6,000 more to pay, for a customer that was already gone.
  - With replacement by half after 50 days each time: here its place sells 100 a day from day 250 (half of the half); in the other, 200.
  - One way to close it: "sales follow the latest loss; wages that have left do not come back because of a new loss".

## Changed after seeing the numbers of the other program

- **C1. Two cuts of the line that overlap.** The text: on `day + 60` "the limit becomes `limit * (1 - size)`". Read word by word, the first cut undoes the second: 20 % on day 10 (16,000 remain of 20,000) and 50 % on day 40 (8,000) would put the
  limit back to 16,000 on day 70. **Read:** the limit never goes up on that day (8,000). It was the literal one until the comparison: 45 of the 314 cases with two cuts, and without two losses, differed; now none.

- **D1, closed.** The first files 7, 8 and 9 had credit cuts with a random `size` that v1.2 ignored. The old rule is size 1, and the files made again by the other program say so. On them, as
  written, this engine is identical to its own v1.2 to the last bit in 1,500 of 1,500 cases, line by line and fast. `--whole-cuts` is for files older than that.

## Section 10, small

- **N1. Sum of `payroll_share`.** **Read:** an error above 1 + 1e-9, because 0.3 + 0.6 + 0.1 may pass 1 by rounding. **Other:** above 1 exactly.
- **N2. `recovered` and `short_days`.** **Read:** "0 or more" is `cash >= -1e-9`, the same line that counts a short day. They are returned only with `keep_going`; `min_cash`, `min_room`,
  `sales_total` and `reacted` then look at all the days, also after the break. **Other:** cash exactly 0 or more.
- **N3. A negative amount in `scheduled`** (a payment to receive, such as a tax refund). **Read:** an error, like any negative input. **Other:** money that comes in.
- **N4. Null in an optional field.** **Read:** its default (`regain_days` null = 365, `size` of `credit_cut` null = 1). **Other:** 0, as section 8 says of size, share and duration.
- **N5. A customer that pays in advance and is lost.** **Read:** what it paid for later days is not given back, and those days still count as not sold. **Other:** a refund: Base, A paying 60 days ahead and
  lost on day 200, 24,000 more to pay.
- **N6. Names in the library for the replacement.** **Read:** `regain` and `regain_days` in the entry of `customer_lost`.

## Results and protections

- **U1. "Unknown channel id in the context: error".** `simulate` does not see the context, so it accepts any name in `channel_closed`. **Read:** the error comes when a protection gives a context that has lost a
  channel of the list, or has a new one. **Other:** a lost channel keeps its blow with share 0.
- **P5b. Two plans with the same survival.** An improvement needs one more path; **Read:** between two candidates that improve the same, the cheaper; a plan is never changed only to save money, and the frontier leaves out the
  dearer one. In the greedy part, raising a level already taken counts as an addition.
- **V3b.** `credit_cut` now has a size, so its `limit` is looked for: the smallest part of the line whose cut breaks the company.
- **M1.** `data/sales_model.json` (`ar1` or `table`): `data/README.md` does not define it yet. Only the temporary model of section 5 is here.

## What the comparison does not reach

`protect` and `exact` (not in the files), pairs between two suppliers (B7), the choice of 12 blows for the triples (those companies have 5 or 6), a context with missing names (B2), and `stress`, `why` and `reverse` with the
fields of section 10: the files `ts_stress_*` do not have them.
