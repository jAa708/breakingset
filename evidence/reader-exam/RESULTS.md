# Sealed exam of the reader

60 invented businesses, written by an author of another family of models who did not see our prompts: 12 sectors, 6 languages, 20 with a table, 15 with a contradiction, 15 with something
important missing. The hashes of cases and answers were committed on 23-Dec-2026 at 03:50 (`ai-exam-SEAL.txt`), the reader was frozen at 05:16 (tag `reader-frozen-v1`), and the exam was run once, at 05:16.
The same open model (Qwen4 35B, running locally) was used in the first two rows. The third is another model, trained by us, that runs inside the page. Graded by `exam/grade.py`; intervals of 95 % by resampling cases.

| | Right | Wrong | Not said by the owner (invented) | Contradictions noticed |
|---|---|---|---|---|
| **Our reader** (the model marks, code checks every quote and number) | **596 of 644 · 92.5 %** [89.1, 95.7] | 8 of 629 · 1.3 % [0.5, 2.2] | 25 of 629 · 4.0 % [1.6, 6.7] | 15 of 15 |
| The same model asked directly for the same form | 519 of 644 · 80.6 % [75.8, 85.4] | 81 of 705 · 11.5 % [8.0, 15.0] | 105 of 705 · 14.9 % [11.1, 19.1] | 8 of 15 |
| The reader that runs in your browser (0.6B), with the step after it | 513 of 644 · 79.7 % [74.4, 84.6] | 25 of 596 · 4.2 % [2.6, 6.1] | 58 of 596 · 9.7 % [6.3, 13.6] | 11 of 15 |

**The third row** was run once, on 23-Dec-2026 from 10:33 to 10:36, by a plan committed before it (`model/EXAM_PLAN.md`, tag `browser-reader-v1`): the 60 cases read by the small model in Chrome and passed through the same checks and the step after them, which is
what a visitor gets. No case was read twice. Without the sector, which the page asks because this model often misses it: 469 of 584 right (80.3 % [75.0, 85.3]), 10 of 537 wrong (1.9 % [0.7, 3.4]) and 58 of 537 not
said (10.8 % [7.0, 15.2]). The plan had fixed what each result would mean: this one is «from 70 to 85 % right», so the page offers it after the form, as a helper, and not first.
By language, right, whole form: Spanish 86.9 %, Portuguese 83.6 %, French 81.8 %, English 79.8 %, Hindi and Hinglish 75.0 %, German 67.1 %.

**The first row** is the reader without the last step of the page, which only takes out what it doubts and asks for it. With that step, on the same saved answers, without calling the model again: 595 of 644 right (92.4 %), 8 wrong and 23 not
said. It was written after the exam, so the first row stays as the result.

By language, right, first row: English 96.8 %, Spanish 95.9 %, German 88.2 %, Hindi and Hinglish 87.5 %, French 87.3 %, Portuguese 85.1 %. The weakest is Portuguese, which also has the most fields that the owner
did not say (10 of 69). Each language other than English and Spanish has only six cases: read those figures as rough.

What the 58 «not said» of the third row are: 32 are the right fact under a name cut in another way, and the rest are figures in the wrong place. Total sales are missing or wrong in 13 of 55 cases, so the page asks to confirm them. More: `model/RESULTS.md`.

What the 25 «not said» of the first row are: a field whose words are in the text but that the key does not have there (for example an extra line in a list). A figure that is nowhere in the text cannot pass the check.

Before the exam, on the 12 practice cases, the first reader had 125 of 125 and the one in the browser 112 of 125. Those figures are not used anywhere: both were tuned on them.

Repeat it: `python -X utf8 exam/check.py` (seal) and `python -X utf8 exam/grade.py --out answers/ours` (or `answers/direct`, `answers/browser`) from this folder. The second figure of the third row: `python -X utf8 ../../model/measure/grade_exam.py --split sealed --out answers/browser`.
