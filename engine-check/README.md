# engine-check

Second version of the stress engine, in Python, written only from `../ENGINE_SPEC.md` (v1.3.1) without seeing the
TypeScript one. If both give the same cash every day, the engine does what the text says. `engine_check/simulate.py` follows
section 3 step by step in plain Python; it is meant to be read next to the text, not to be fast.

```
python -X utf8 cli.py case.json                 one company and its events: cash and drawn, day by day
python -X utf8 cli.py --compare FILE            cases of the other engine, one company and one future each
python -X utf8 cli.py --compare-stress FILE     many paths, why, reverse, protect and exact of the other engine
                                                (--whole-cuts for files of v1.2 or before, whose credit cuts had a size that did nothing)
python -X utf8 -m unittest discover -s tests -t .
```
Run from this folder. Python 3.11 and numpy. Exit code 0 = everything matches. The exact shape of both files is at the top of
`engine_check/compare.py`; `case.json` is `{company, events, sales_path?, H?, opts?: {grace_days, keep_going}}`.

| file | section |
|---|---|
| `simulate.py` | 1, 2, 3, line by line: the reference, and what `--compare` runs |
| `fast.py` | the same, 9 times faster, for everything with many paths; `tests/test_fast.py` checks that both agree |
| `rng.py`, `blows.py` | 4, 5 |
| `stress.py` `why.py` `reverse.py` `protect.py` | 6 |
| `compare.py` | reads the files of the other program |

`tests/test_v13.py` works out by hand each point of section 10 and follows an importer day of sale by day of sale, apart from the engine.
`QUESTIONS.md`: what the text still leaves open, and which rules the comparison does not reach. `tests/hand.md`: the hand
calculation. The companies and the library of the tests are invented.

Measured: one year 2.3 ms line by line and 0.26 ms fast; 500 cases of `--compare` 3 s; 10,000 paths 7.5 s; `reverse` 3.4 s.
