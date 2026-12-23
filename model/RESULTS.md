# Results

The tables are written by `measure/report.py` from the answer files. The text below them is written by hand.

<!-- tables -->
### The 200 kept aside

| Reader | Texts | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |
|---|---|---|---|---|---|---|
| Base without training, 4 bits, in Chrome | 40 | 4.2% [3.2%, 5.2%] | 0.0% [0.0%, 0.0%] | 59.0% | 0/9 | 7.9 s |
| **Trained, 4 bits, in Chrome**, with the copy rule | 200 | 91.8% [90.3%, 93.2%] | 3.7% [2.5%, 4.9%] | 2.1% | 36/41 | 3.8 s |
| Qwen4 35B, same instructions (server) | 200 | 81.3% [78.7%, 83.7%] | 5.4% [4.1%, 6.7%] | 3.6% | 32/41 | 3.3 s |

200 texts, 2789 fields. The most any reader could reach here is 99.4% (the target lines scored against their own keys).

The same answers with the strict parser, which refuses any layout but the one asked:

| Reader | Right | Invented |
|---|---|---|
| Base without training, 4 bits, in Chrome | 3.5% [2.5%, 4.6%] | 0.0% [0.0%, 0.0%] |
| **Trained, 4 bits, in Chrome**, with the copy rule | 91.8% [90.3%, 93.2%] | 3.7% [2.5%, 4.9%] |
| Qwen4 35B, same instructions (server) | 49.4% [45.4%, 53.5%] | 4.7% [3.2%, 6.3%] |

Right, by group:

| Group | Texts | Trained (with the copy rule) | Qwen4 35B |
|---|---|---|---|
| German | 25 | 88.4% (invented 5.3%) | 70.9% (invented 8.1%) |
| English | 50 | 96.4% (invented 1.2%) | 82.9% (invented 3.4%) |
| Spanish | 35 | 92.9% (invented 1.7%) | 83.5% (invented 3.6%) |
| French | 25 | 91.2% (invented 4.7%) | 88.3% (invented 4.7%) |
| Hinglish | 20 | 85.9% (invented 8.3%) | 76.6% (invented 8.1%) |
| Hindi | 20 | 86.3% (invented 8.2%) | 76.1% (invented 8.8%) |
| Portuguese | 25 | 94.9% (invented 1.5%) | 86.4% (invented 5.4%) |
| plain | 66 | 91.0% (invented 5.0%) | 81.7% (invented 5.8%) |
| disordered | 60 | 90.5% (invented 3.1%) | 82.2% (invented 5.1%) |
| contradiction | 46 | 92.8% (invented 2.9%) | 79.9% (invented 5.4%) |
| missing | 28 | 95.2% (invented 3.2%) | 80.4% (invented 5.1%) |
| with table | 62 | 90.4% (invented 5.0%) | 75.0% (invented 5.9%) |

### The 12 development cases of the exam (another author)

| Reader | Texts | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |
|---|---|---|---|---|---|---|
| Base without training, same instructions (transformers, half precision) | 12 | 13.6% [8.7%, 18.8%] | 34.7% [0.0%, 56.5%] | 30.6% | 0/3 | — |
| Trained (transformers, half precision) | 12 | 86.4% [75.9%, 94.9%] | 8.1% [0.0%, 19.8%] | 4.1% | 1/3 | — |
| **Trained, 4 bits, in Chrome**, with the copy rule | 12 | 84.8% [73.4%, 93.5%] | 5.0% [0.0%, 11.7%] | 5.9% | 1/3 | 3.4 s |
| Qwen4 35B, same instructions (server) | 12 | 90.4% [81.7%, 97.7%] | 4.2% [0.0%, 9.6%] | 0.0% | 3/3 | 2.2 s |

12 texts, 125 fields. The most any reader could reach here is 100 % in principle; the reading code alone was checked on these keys with `ceiling.py`.

The same answers with the strict parser, which refuses any layout but the one asked:

| Reader | Right | Invented |
|---|---|---|
| Base without training, same instructions (transformers, half precision) | 0.0% [0.0%, 0.0%] | 0.0% [0.0%, 0.0%] |
| Trained (transformers, half precision) | 86.4% [75.9%, 94.9%] | 8.1% [0.0%, 19.8%] |
| **Trained, 4 bits, in Chrome**, with the copy rule | 84.8% [73.4%, 93.5%] | 5.0% [0.0%, 11.7%] |
| Qwen4 35B, same instructions (server) | 57.6% [38.5%, 76.0%] | 0.0% [0.0%, 0.0%] |

### Does the exported file say the same as the trained model?

50 validation texts, without the copy rule on either side. 50 texts in both; word for word the same: 35 (70%); lines of the first that are in the second: 808/832 (97.1%); lines in the second: 829.

| | Right | Invented |
|---|---|---|
| Trained, half precision, transformers | 98.0% [96.8%, 99.0%] | 0.3% [0.0%, 0.9%] |
| Exported, 4 bits, Chrome | 95.4% [92.8%, 97.7%] | 2.2% [0.8%, 3.8%] |

### Time in the browser

Headless Chrome 159 on an NVIDIA RTX 5070 Laptop (8 GB), 23-Dec-2026 in the morning, with the computer shared with other work. No other graphics card was tried.

| Set | Readings | Load, files already on this computer | Median | Best | Worst | Tokens a second |
|---|---|---|---|---|---|---|
| development cases, three times | 36 | 5.0 s | 2.9 s | 1.6 s | 4.7 s | 37.5 |
| the 200 kept aside | 200 | 3.5 s | 3.8 s | 1.1 s | 15.5 s | 44.3 |

In the 200 the copy rule changed 6 tokens.

### What has to be hosted

392 MB in all, no file over 90 MB. Model 365 MB, programs that run it 28 MB. The browser keeps them after the first visit.

| File | Size |
|---|---|
| `reader/config.json` | 0.0 MB |
| `reader/generation_config.json` | 0.0 MB |
| `reader/LICENSE.txt` | 0.0 MB |
| `reader/NOTICE.txt` | 0.0 MB |
| `reader/onnx/model_q4f16.onnx` | 0.4 MB |
| `reader/onnx/model_q4f16.onnx_data` | 10.6 MB |
| `reader/onnx/model_q4f16.onnx_data_1` | 77.8 MB |
| `reader/onnx/model_q4f16.onnx_data_2` | 84.9 MB |
| `reader/onnx/model_q4f16.onnx_data_3` | 84.3 MB |
| `reader/onnx/model_q4f16.onnx_data_4` | 84.9 MB |
| `reader/onnx/model_q4f16.onnx_data_5` | 12.7 MB |
| `reader/tokenizer.json` | 9.1 MB |
| `reader/tokenizer_config.json` | 0.0 MB |
| `lib/ort-wasm-simd-threaded.asyncify.mjs` | 0.1 MB |
| `lib/ort-wasm-simd-threaded.asyncify.wasm` | 26.9 MB |
| `lib/transformers.min.js` | 0.6 MB |

<!-- /tables -->

## How to read these tables

- **Which figure to quote.** The 200 kept aside share with the training set the program that draws the facts, so they are the easier test. The 12 development cases of the exam have another author and
  are the better guess of what a stranger will see, but they are few and the interval is wide. The sealed exam was not opened: it is the one that decides.
- **What the second round of training did.** It was made to fix two faults seen in the development cases: the sector when the trade is only hinted at, and corrections said in unusual ways. On a separate
  validation set of 120 texts from our own generator it helped; on the development cases neither of the two improved, and the total moved less than its interval. The second version was
  kept because the validation set had been chosen beforehand to decide. The development cases guided the work, so they are no longer a clean test.
- **The parser was loosened after looking at answers of the 35B model on the 200 kept aside, and of the untrained base on the development cases.** Their first scores were far too low, and it was a
  fault of the measurement: most of the refused lines were layout (`**sector** | farming`, `currency: INR`, `55%` in the place of the unit, «(not stated)»). The tolerant parser forgives
  layout only: a quote or a name still has to be in the text letter by letter, and the rule is the same for every model. The second small table gives the same answers with the strict
  parser, so the size of the change can be seen. On the target lines of the training examples both parsers give the same.
- **The small model against the 35B is not a contest of who reads better.** The small one was trained on this format and on this generator; the 35B saw the instructions for the first time, without an
  example. Its figure is a floor for a large model.
- «Wrong» and «invented» also count right readings with another name: «el préstamo de la remodelación» where the key says «remodelación» costs three fields as missing and three as invented.
- `chrome_base` was measured on 40 of the 200 (every fifth), because the untrained model often writes until it is stopped.

## What it gets wrong
- **Sector**, when the owner does not name the trade. The page should show it as a choice to confirm, not as a fact.
- **Who is who**: a customer taken for a supplier, or the other way round, when the sentence is unusual («we are tied to…», «owes us…»). The figure and the quote are right, the place is not.
- **Hindi and Hinglish** are clearly weaker than the other languages, with several times the inventions of English.
- **Corrections** said in words it has not seen: it may give both figures, and then the page asks, which is the safe side.

## Losing the graphics card
In one run the graphics card was lost after six readings and the other 44 failed: a lost card cannot be used again by the same worker. The cause was not found; memory was watched in the next run and
did not grow, and other programs were using the card that morning. `src/reader.js` now starts a new one, loads from the browser's copy and repeats
the reading once. `measure/test_lost.py` kills the graphics process of our own browser and checks that the same answer comes back.

## How to repeat it
`python demo/serve.py`, then `measure/browser.py` (answers inside Chrome), `measure/score.py` (score of one file), `measure/report.py` (this page). Tests: `node measure/test_numbers.mjs`,
`node measure/test_copy.mjs SET`, `python data/test_say.py 4000`, `python measure/test_lost.py`. The answers of every model are kept in `WORKSHOP/modelo/measure`.
