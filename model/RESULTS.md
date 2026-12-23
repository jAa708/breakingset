# Results

The tables are written by `measure/report.py` from the answer files. The text below them is written by hand.

## The sealed exam: the figure that counts

60 invented businesses by an author who did not see this reader, read once in Chrome through the whole path of the page, by a plan written before (`EXAM_PLAN.md`). No case was read twice.

| | Right [95 %] | Wrong | Not said by the owner | Contradictions noticed |
|---|---|---|---|---|
| **Whole form** | **513 of 644 · 79.7 %** [74.4, 84.6] | 25 of 596 · 4.2 % | 58 of 596 · 9.7 % | 11 of 15 |
| Without the sector, which the page asks | 469 of 584 · 80.3 % [75.0, 85.3] | 10 of 537 · 1.9 % | 58 of 537 · 10.8 % | 11 of 15 |

It is lower than everything measured before (89.6 % on the 12 development cases, 91.8 % on the 200 kept aside), as the plan said it would be: those texts helped to build the reader or came from our own generator. **Do not quote the figures below as how
good the reader is.** By the plan, this result means that the page offers it after the form, as a helper. Beside the 35B model with the same checks (92.5 % right, 1.3 % wrong, 4.0 % not said): `../evidence/reader-exam/RESULTS.md`.

**Changed after the exam (23-Dec-2026).** The download only: a pause could be missed, and one of the two files in course could go on alone and spoil the half file of the next attempt (`src/files.js`, and three lines of `src/reader-worker.js` that start it). Also one line of `src/reader.js`, so that the address of the files can be a folder of the same site. The exam was
run with the version before, at tag `browser-reader-v1`. The model, its instructions, the copy rule and the reading of numbers are the same files; the 12 development cases, run again with the exam's `ai/`, give the same answers letter by letter (12 of 12).
The sentences for the page (`src/texts.js`) were also written after it.

### What kind of mistakes they were (looked at after the result was written; `measure/mistakes.py`)
- **Total sales** are missing or wrong in 13 of the 55 cases that give them; in 4 the figure went to another field (cash, wages, fixed costs, a loan). It is the figure on which everything else depends: always ask to confirm it.
- **Names**: 32 of the 58 fields «not said» are the right fact with the name cut in another way («The Agave Hook Association» for «Agave Hook Association»), and the same 12 entries count again as missing. The figure is right.
- **What is a loan**: a rent, a maintenance fee, a customer and the sales themselves were each taken once for a loan. Twice a supplier was put among the customers.
- **Sector**: right in 44 of 60. **«It is the only supplier»**: left out 6 times. **Contradictions**: in 4 of 15 it gave a figure, or none, instead of asking.
- German was the weakest language (67 % right) and Spanish the best (87 %), with only six cases in each language other than English and Spanish.

## Measured while it was built

<!-- tables -->
### The 200 kept aside

| Reader | Texts | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |
|---|---|---|---|---|---|---|
| Base without training, 4 bits, in Chrome | 40 | 4.2% [3.2%, 5.2%] | 0.0% [0.0%, 0.0%] | 59.0% | 0/9 | 7.9 s |
| **Trained, 4 bits, in Chrome**, with the copy rule | 200 | 91.8% [90.3%, 93.2%] | 3.7% [2.5%, 4.9%] | 2.1% | 36/41 | 3.5 s |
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
| **Trained, 4 bits, in Chrome**, with the copy rule | 12 | 84.8% [73.4%, 93.5%] | 5.0% [0.0%, 11.7%] | 5.9% | 1/3 | 2.5 s |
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

Headless Chrome 159 on Windows 11, 23-Dec-2026, with the computer shared with other work. «Load» is with the files already on the computer.

| Graphics | Texts | Readings | Load | Median | Best | Worst | Tokens a second |
|---|---|---|---|---|---|---|---|
| Intel UHD, integrated: what Chrome gives a visitor on this laptop | three texts of 86 to 96 words | 6 | 4.9 s | 9.2 s | 8.4 s | 10.6 s | 20.0 |
| Intel UHD, integrated | the 12 development cases | 12 | 5.1 s | 7.2 s | 4.8 s | 10.3 s | 20.1 |
| NVIDIA RTX 5070 Laptop, asked for with a flag | the 12 development cases | 36 | 5.8 s | 2.8 s | 1.3 s | 4.8 s | 43.2 |
| NVIDIA RTX 5070 Laptop, asked for with a flag | the 200 kept aside | 200 | 6.0 s | 3.5 s | 0.9 s | 20.9 s | 48.8 |

Same answers on both cards? 12 texts in both; word for word the same: 12 (100%); lines of the first that are in the second: 136/136 (100.0%); lines in the second: 136.

Memory of the whole browser on the integrated card (private bytes of its processes, `measure/memory.py`): page open, nothing loaded 253 MB; ready 1767 MB; most so far 1775 MB; after one reading 1920 MB; most so far 1929 MB; after freeing 668 MB.

### The whole path, on the 12 development cases

What a visitor gets: small model → `browserModel()` → `ai.read()` at tag `ai-v3` → the form.

```
whole form                         right 112/125 89.6% [82.0%, 95.6%] | wrong 7/119 5.9% | not said 0/119 0.0% [0.0%, 0.0%] | contradictions 1/3
without the sector (it is asked)   right 107/113 94.7% [88.4%, 99.2%] | wrong 0/107 0.0% | not said 0/107 0.0% [0.0%, 0.0%] | contradictions 1/3
```
Against the small model alone it is better in 2 cases, worse in none and the same in 10 (`measure/path_vs_alone.py`): the checks of `ai/` cut names to their own words («centro Sazabila» to «Sazabila»). That cutting was made looking at these same cases.

### What is downloaded

308.8 MB in 15 files, once, when the person asks, and kept by the browser; the largest is 52.4 MB. Before packing it was 392 MB: out went the tokens of scripts that we do not read, position tables longer than any text of ours, and what compression saves. Besides, 0.6 MB of code in `src/lib`.

| File | Download | Open |
|---|---|---|
| `config.json.gz` | 0.0 MB | 0.0 MB |
| `generation_config.json.gz` | 0.0 MB | 0.0 MB |
| `tokenizer.json.gz` | 1.2 MB | 3.3 MB |
| `tokenizer_config.json.gz` | 0.0 MB | 0.0 MB |
| `onnx-model_q4f16.onnx.gz` | 0.0 MB | 0.4 MB |
| `onnx-model_q4f16.onnx_data.gz` | 0.7 MB | 1.2 MB |
| `onnx-model_q4f16.onnx_data_1.gz` | 52.4 MB | 53.6 MB |
| `onnx-model_q4f16.onnx_data_2.gz` | 35.6 MB | 39.3 MB |
| `onnx-model_q4f16.onnx_data_3.gz` | 37.9 MB | 40.0 MB |
| `onnx-model_q4f16.onnx_data_4.gz` | 37.9 MB | 40.0 MB |
| `onnx-model_q4f16.onnx_data_5.gz` | 37.8 MB | 39.8 MB |
| `onnx-model_q4f16.onnx_data_6.gz` | 36.4 MB | 38.4 MB |
| `onnx-model_q4f16.onnx_data_7.gz` | 37.9 MB | 40.0 MB |
| `onnx-model_q4f16.onnx_data_8.gz` | 24.2 MB | 25.5 MB |
| `ort.wasm.gz` | 6.6 MB | 26.9 MB |

<!-- /tables -->

## How to read these tables

- **None of these tables is the figure to quote**: that one is the sealed exam, above. The 200 kept aside share with the training set the program that draws the facts, so they are the easier test. The 12 development cases of the exam have another author and
  were the better guess of what a stranger would see, but they are few and the work was guided by them.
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

## What it got wrong while it was built
- **Sector**, when the owner does not name the trade: in the browser it was right in 5 of the 12 development cases (7 before the export to 4 bits). The page asks for it, with nothing chosen beforehand.
- **Who is who**: a customer taken for a supplier, or the other way round, when the sentence is unusual («we are tied to…», «owes us…»). The figure and the quote are right, the place is not.
- **Hindi and Hinglish** are clearly weaker than the other languages, with several times the inventions of English.
- **Corrections** said in words it has not seen: it may give both figures, and then the page asks, which is the safe side.

## Losing the graphics card
In one run the graphics card was lost after six readings and the other 44 failed: a lost card cannot be used again by the same worker. The cause was not found; memory was watched in the next run and
did not grow, and other programs were using the card that morning. `src/reader.js` now starts a new one, loads from the browser's copy and repeats
the reading once. `measure/test_lost.py` kills the graphics process of our own browser and checks that the same answer comes back.

## How to repeat it
`READER_WORK` is the folder with weights, examples and answers, and `READER_FILES` the one with the packed files. `node measure/site.mjs`, then `measure/browser.py` (answers inside Chrome), `measure/path.py` (the whole path), `measure/score.py`
(score of one file), `measure/report.py` (the tables of this page). Tests: `node measure/test_numbers.mjs`, `node measure/test_copy.mjs SET`, `python data/test_say.py 4000`, `python measure/test_files.py --files FILES` (first visit, cuts, second visit),
`node measure/test_pause.mjs` and `python measure/test_pause_live.py --files FILES` (a pause at the worst moments), `python measure/test_pages.py --page DIST --reader FOLDER` (the whole visit on a copy of GitHub Pages with both repositories), `node measure/test_texts.mjs` (the figures in the sentences, and the recordings played again), `python measure/test_refuse.py` (where it cannot run), `python measure/test_lost.py` (the graphics card goes away).
