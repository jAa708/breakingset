# engine-check: the second engine

**What it is.** The stress test works out how a company's cash moves on each day of thousands of possible years. This folder holds a second program, in
Python, that works out the same thing.

**Why two programs.** Nobody can check a simulation by looking at it: a mistake gives a number as neat as the right one. So one text says exactly what
the engine must do (`../ENGINE_SPEC.md`), and two authors wrote it apart, one in TypeScript (`../engine/`, the one the page uses) and one in Python, without reading each
other's code. Two people seldom make the same mistake in the same place. Each time the numbers differed, the text was read again to see which program was right, or the text was made clearer.

**The result**, version 1.4 of the text, engine 1.4.1 (23-Dec-2026). Every company is new, made for this and never used before.

| compared | how much | result |
|---|---|---|
| one company, one future, every day: cash, credit drawn, credit limit | 3,600 companies; 1,216 have at once all that version 1.4 adds | all the same; the largest difference is two parts in ten million million |
| companies with one or two fields at or past their limit | 12,000, and the 81 of `../engine/tests/bad_inputs.json` and `good_inputs.json` | both refuse the same ones and give the same accounts for the rest |
| random years: blows, bands, day of breaking, causes | 78 companies, 15,600 years | all the same |
| search of what breaks the company | 1,532 blows, 734 pairs, 1,599 trios | all the same, with the same dates |
| protections: cost and survival of each plan | 92 plans of 18 companies | all the same; neither program knows a better plan for the same money |

With the defaults, version 1.4 of this program gives what version 1.3.2 gave, to the last bit, in 6,000 companies.

**What the comparison is worth.** An agreement about things that never happen proves nothing, so `against.py` counts it: in those 3,600 companies, what the owners keep changes the cash of 1,662, the order of
the blows of one day that of 1,095, the wage cut decided on the day that of 825 and the credit cuts that of 783. And to see that a mistake would be found, rules of this engine were broken on purpose, one at a time: 56 before and 39 of
version 1.4. The tests with the sums done by hand noticed every one; a short run against the other engine alone, 25 of the last 39.

**What it found this time.** Two things that this program did wrong and the other well: it accepted a target on a blow that takes none, and gave a size to the delay of a customer that pays in advance. One the other way: of two starts
equally bad, rounding chose, and in one company the answer was «no size breaks it» when 178.5 days did. And one that the text did not say: what to do with an event that comes without its size. A blind reviewer had found two more here
before (the order of two insured stops of one day, and loans and covers that were not checked). The comparison could not have seen them: until then every company it made was a good one, and no event said its place. Now it makes both.

What this does not prove: that the text describes real companies well. It only says that the program does what the text says.

**Run it** from this folder (Python 3.11 and numpy; `against.py` also needs Node 26). Exit code 0 means that everything matches.

```
python -X utf8 against.py --cases 600 --seed 211                                 new companies in both engines, day by day
python -X utf8 against.py --odd 2000 --seed 311                                  companies with something at or past its limit
python -X utf8 against.py --whole 6 --seed 421                                   random years, causes and worst cases (some minutes)
python -X utf8 -m unittest discover -s tests -t .                                its own tests, with the sums done by hand
python -X utf8 cli.py --bad-inputs ../engine/tests/bad_inputs.json               the companies that both have to refuse
python -X utf8 cli.py --compare ../engine/tests/cross/ts_7.json                  a file of 500 companies written by the other engine
python -X utf8 cli.py --compare-stress ../engine/tests/cross/ts_stress_7.json    the same with years, causes, worst cases and protections
python -X utf8 cli.py case.json                                                  one company: {company, events}
```

The rows of the table are seeds 211 to 216, 311 to 316 and 401, 403, 411, 412, 413, 415, 421 to 424; the protections, and 18 of the 78 companies, come from the generator of the other engine (`node engine/cli.ts --random-stress 6 31`, 32 and 33).
The saved file `ts_stress_22.json` was written by version 1.3.2: against it, two limits and the dates of one pair change, and it is rule 13.8 that changes them.

**Where to look.** `engine_check/simulate.py` follows the text line by line and is meant to be read next to it. `fast.py` gives the same numbers about 7 times sooner. `compare.py` says at the top
what the files hold. `against.py` makes the companies and `other_engine.mjs` runs them in the other engine, through what it exports. `tests/hand.md`, `tests/test_v13.py` and `tests/test_v14.py` have the calculations by hand.
`QUESTIONS.md` has what the text still leaves open. All the companies here are invented.
