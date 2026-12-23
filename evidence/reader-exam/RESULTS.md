# Sealed exam of the reader

60 invented businesses, written by an author of another family of models who did not see our prompts: 12 sectors, 6 languages, 20 with a table, 15 with a contradiction, 15 with something
important missing. The hashes of cases and answers were committed on 23-Dec-2026 at 03:50 (`ai-exam-SEAL.txt`), the reader was frozen at 05:16 (tag `reader-frozen-v1`), and the exam was run once, at 05:16.
The same open model (Qwen4 35B, running locally) was used in both rows. Graded by `exam/grade.py`; intervals of 95 % by resampling cases.

| | Right | Wrong | Not said by the owner (invented) | Contradictions noticed |
|---|---|---|---|---|
| **Our reader** (the model marks, code checks every quote and number) | **596 of 644 · 92.5 %** [89.1, 95.7] | 8 of 629 · 1.3 % [0.5, 2.2] | 25 of 629 · 4.0 % [1.6, 6.7] | 15 of 15 |
| The same model asked directly for the same form | 519 of 644 · 80.6 % [75.8, 85.4] | 81 of 705 · 11.5 % [8.0, 15.0] | 105 of 705 · 14.9 % [11.1, 19.1] | 8 of 15 |

The page adds one more step after the reader, which only takes out what it doubts and asks for it. Applied to the same saved answers, without calling the model again: 595 of 644 right (92.4 %), 8 wrong and 23 not
said. It was written after the exam, so the row above stays as the result.

By language, right: English 96.8 %, Spanish 95.9 %, German 88.2 %, Hindi and Hinglish 87.5 %, French 87.3 %, Portuguese 85.1 %. The weakest is Portuguese, which also has the most fields that the owner
did not say (10 of 69). Each language other than English and Spanish has only six cases: read those figures as rough.

What the 25 «not said» are: a field whose words are in the text but that the key does not have there (for example an extra line in a list). A figure that is nowhere in the text cannot pass the check.

Before the exam, on the 12 practice cases, the reader had 125 of 125. That figure is not used anywhere: it was tuned on them.

Repeat it: `python -X utf8 exam/check.py` (seal) and `python -X utf8 exam/grade.py --out answers/ours` from this folder.
