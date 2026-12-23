# Results

Every number here is written by `measure/report.py` from the answer files; nothing is typed by hand.

<!-- tables -->
### The 200 kept aside

| Reader | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |
|---|---|---|---|---|---|
| Qwen4 35B, same instructions (server) | 80.6% [78.0%, 83.2%] | 5.6% [4.3%, 7.0%] | 3.7% | 32/41 | 3.3 s |

200 texts, 2789 fields.

The same answers with the strict parser, which refuses any layout but the one asked:

| Reader | Right | Invented |
|---|---|---|
| Qwen4 35B, same instructions (server) | 49.2% [45.2%, 53.2%] | 5.0% [3.4%, 6.7%] |

Right, by group:

| Group | Texts | Qwen4 35B |
|---|---|---|
| German | 25 | 70.9% (invented 8.1%) |
| English | 50 | 81.2% (invented 3.5%) |
| Spanish | 35 | 83.3% (invented 3.6%) |
| French | 25 | 87.2% (invented 5.3%) |
| Hinglish | 20 | 76.6% (invented 8.1%) |
| Hindi | 20 | 76.1% (invented 9.5%) |
| Portuguese | 25 | 86.1% (invented 5.4%) |
| plain | 66 | 80.2% (invented 5.9%) |
| disordered | 60 | 82.0% (invented 5.4%) |
| contradiction | 46 | 79.6% (invented 5.7%) |
| missing | 28 | 80.4% (invented 5.1%) |
| with table | 62 | 73.7% (invented 6.0%) |

### The 12 development cases of the exam (another author)

| Reader | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |
|---|---|---|---|---|---|
| Qwen4 35B, same instructions (server) | 90.4% [81.7%, 97.7%] | 4.2% [0.0%, 9.6%] | 0.0% | 3/3 | 2.2 s |

12 texts, 125 fields.

The same answers with the strict parser, which refuses any layout but the one asked:

| Reader | Right | Invented |
|---|---|---|
| Qwen4 35B, same instructions (server) | 57.6% [38.5%, 76.0%] | 0.0% [0.0%, 0.0%] |

<!-- /tables -->

## How to read these tables

- **The parser was loosened after looking at answers of the 35B model on the 200 kept aside.** Its first score was far too low, and it was a fault of the measurement: most of the
  refused lines were layout (`**sector** | farming`, `55%` in the place of the unit, «(not stated)»). The tolerant parser forgives layout only: a quote or a name still has to be in the
  text letter by letter, and the rule is the same for every model. The second small table gives the same answers with the strict parser, so the size of the change can be seen. On the target
  lines of the training examples both parsers give the same.
- The 35B answers the same instructions as the small model, without an example and without forced output. It was not tuned for this format and the small one was trained on it, so its
  figure is a floor for what a large model can do, not a measure of which model reads better.
- The 200 kept aside share the program that draws the facts with the training set, so they are easier than texts by a stranger. The development cases of the exam
  have another author, but they are 12: the interval is wide.
