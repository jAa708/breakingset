# Open questions on ENGINE_SPEC.md v1.1

Section 8 closed the questions on version 1.0 and the code follows it. Only what is still open is here. Each entry: what the text leaves open ·
**Read:** what this engine does · **Other:** the alternative and how much it changes.

## Seen in the comparison with the other program

- **V7. Where does the bisection of `limit` start?** The text says 24 steps "up to `max`". **Read:** always between 0 and `max`. **Other:** between 0 and
  the bad size when the bad size already breaks it. This is what the numbers of the other program show: all its 43 limits above 0 come out bit by bit that way,
  29 of 43 with this reading. The difference is under one step (`max / 2^24`): 2.5000012 against 2.5000048 days in the largest. `--compare-stress` lists
  it apart and does not count it. No effect on what a person reads; one line in the text would close it.

## Protections (nothing of the other program to compare with yet)

- **P1b. Does the yearly cost of a protection count in the fixed costs of step 9?** **Read:** yes, it is added to the rent, so `30 * fixed_day` grows. **Other:**
  "base values", without it. 19,500 a year move the threshold by 1,602 (30 x 1,625 / 30.4375); a company may react on another day.
- **P1c. Does the one-off cost change the opening cash?** **Read:** no: it is one more one-off cost of day 0; `opening_room` and the cash above which the line is
  repaid are those of before paying. **Other:** `company.cash` less the cost: with 1,000, half of it (500) less in `react_below`, and the line
  starts to be repaid with 1,000 less in cash.
- **P6. What is compared with the budget when a protection has both costs?** **Read:** the first year, yearly + one-off. **Other:** only the yearly cost: a plan of
  1,500 a year + 1,000 once would fit in a budget of 2,000.
- **P2b. Customer whose share falls under 5 % (or rises over it) because of a protection.** **Read:** the list of blows is the one with no protection: the
  first keeps its blows, the second gets none. A channel that disappears from the context keeps its blow with share 0. **Other:** new blows at
  the end of the list.
- **P5b. When does a change "improve"?** **Read:** more survival, or the same survival for less money. In the greedy part, a protection that is free and adds survival goes first,
  and raising the level of one already taken also counts as an addition. **Other:** only more survival: the frontier may keep money that buys nothing.

## Small

- **S3b.** The target of `channel_closed` cannot be checked in `simulate`: channels are in the context, not in the company. **Read:** any name is accepted. **Other:** an
  error needs the context as one more argument.
- **V8.** Which 12 blows go to the triples when several tie in room. **Read:** the lowest index first.
- **B1.** Format of `data/blows.json`. **Read:** the one in the files of the other program (`r`, `travels_with` as a table), and `rate` or a list too. **Of
  `data/sales_model.json` nothing is known yet:** the temporary model of section 5 is the only one here.

## What the comparison does not reach

Breaking this engine on purpose, one rule at a time (40 changes), shows which rules the files of the other program can see. Some are seen by few cases:
insurance with a negative margin (S15) by 3 of 1,500, short of cash at the end (S12) by 4 of the 500 of `ts_7.json`. Not seen at all:

- a pair between two suppliers (B7): the companies of `ts_stress_*.json` have one supplier at most;
- the choice of 12 blows for the triples: those companies have 5 or 6 blows;
- a context with missing names (B2), and `protect` and `exact`, which are not in the files.
