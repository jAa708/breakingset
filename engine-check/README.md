# engine-check: the second engine

**What it is.** The stress test works out how a company's cash moves on each day of thousands of possible years. This folder holds a second program, in
Python, that works out the same thing.

**Why two programs.** Nobody can check a simulation by looking at it: a mistake gives a number as neat as the right one. So one text says exactly what
the engine must do (`../ENGINE_SPEC.md`), and two authors wrote it apart, one in TypeScript (`../engine/`, the one the page uses) and one in Python, without reading each
other's code. Two people seldom make the same mistake in the same place. Each time the numbers differed, the text was read again to see which program was right, or the text was made clearer.

**The result.**

| compared (23-Dec-2026) | how much | result |
|---|---|---|
| one company, one future, every day | 3,000 cases | all the same; the largest difference is under one part in ten million million |
| random years: blows, day of breaking, bands, causes | 30 companies, 6,000 years | all the same |
| search of what breaks the company | 305 blows, 291 pairs, 373 trios | all the same on the final files. One pair has two calendars that are equally bad, and each program shows a different one (`QUESTIONS.md`, G3). The trio that differed before (G2) no longer does |
| protections: cost and survival of each plan | 81 plans | all the same; no better plan for the same money among all the possible ones |

The first version of the text had rules that could be read in two ways, and one that was false; the comparison and the questions of this program closed them. This program was corrected in four places after seeing the numbers of the
other: two credit cuts that overlap, ties between starts, trios that a pair already explains, and ties between protections. To see that the comparison can find a mistake, 56 rules of this engine were broken on purpose, one at a time: the
files noticed all 56.

What this does not prove: that the text describes real companies well. It only says that the program does what the text says.

**Run it** from this folder (Python 3.11 and numpy). Exit code 0 means that everything matches.

```
python -X utf8 cli.py --compare ../engine/tests/cross/ts_7.json                  500 companies, day by day
python -X utf8 cli.py --compare-stress ../engine/tests/cross/ts_stress_7.json    many years, causes, worst cases, protections
python -X utf8 -m unittest discover -s tests -t .                                its own tests, with the sums done by hand
python -X utf8 cli.py case.json                                                  one company: {company, events}
```

**Where to look.** `engine_check/simulate.py` follows the text line by line and is meant to be read next to it. `fast.py` gives the same numbers about 7 times sooner. `compare.py` says at the top
what the files hold. `tests/hand.md` and `tests/test_v13.py` have the calculations by hand. `QUESTIONS.md` has what the text still leaves open. All the companies here are invented.
