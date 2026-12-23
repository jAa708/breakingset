# engine-check

Second version of the stress engine, in Python, written only from `../ENGINE_SPEC.md` (sections 1 to 6) without seeing the
TypeScript one. If both give the same cash every day, the engine does what the text says. `engine_check/simulate.py` follows
section 3 step by step in plain Python; it is meant to be read next to the text, not to be fast.

```
python -X utf8 cli.py case.json                one company and its events: cash and drawn, day by day
python -X utf8 cli.py --compare cases.json     cases written by the other engine; exit code 0 if they all agree
python -X utf8 -m unittest discover -s tests -t .
```
Run from this folder. Python 3.11 and numpy.

- `case.json`: `{company, events, sales_path?, H?, opts?: {grace_days}}`
- `cases.json`: list of `{company, events, sales_path, opts, result: {broke, min_cash, min_cash_day, cash[], drawn[], sales_total, reacted}}`.
  H is taken from `H`, `opts.H` or the length of `cash`. `null` counts as NaN, and a Float64Array written as an object is accepted.

| file | section |
|---|---|
| `simulate.py` | 1, 2, 3 |
| `rng.py` | 4 |
| `blows.py` | 5 (format assumed for the library and the context: top of the file) |
| `stress.py` `why.py` `reverse.py` `protect.py` | 6 |

`QUESTIONS.md`: everything the text leaves open, the reading taken and what the other one would change. Read its first block before
comparing. `tests/hand.md`: the hand calculation. The companies and the library of the tests are invented.

Measured: one year 2 to 4 ms, 300 paths 1 to 1.5 s, `reverse` with triples 44 s. So 10,000 paths should take under a minute.
