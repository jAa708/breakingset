# Plan of the sealed exam for the reader that runs in the browser

Written on 23-Dec-2026, before the run. The exam: 60 invented businesses by an author of another family of models (`evidence/reader-exam/exam`, hashes in `ai-exam-SEAL.txt`). It is run **once**.

## What is examined
What a visitor gets, not the model alone: the words and the table → the small model in Chrome → `browserModel()` → `ai.read()` (the frozen checks and the step after them) → the form that the page shows.

| Piece | Which one |
|---|---|
| Model and runtime | version `66f02efa1ad2`, 15 files, 308,849,921 bytes. The SHA-256 of each opened file is in `model/src/manifest.js`; the SHA-256 of that manifest, with the line endings of the repository (LF), is `d13114953dd11cc3200475b41e8f03ba66fb7565627d8407e4627f33c9a119ad` |
| Code of the reader | `model/src` at the commit that contains this plan |
| Code of the checks | `ai/src` at tag `ai-v3`, commit `820c78dd7440c8c7c68e88ccee3713942543d8d9`, served from a clean copy of that tag (`git archive`), because other people are working in the same folder |
| Browser | the installed Chrome, without window, on the NVIDIA card of the computer where it was made. On the 12 development cases the integrated Intel graphics gave the same answers, word for word |

Nothing is chosen at random: the model always takes its first option.

## How it is run
```
git archive ai-v3 | tar -x -C COPY; delete COPY/evidence and COPY/model; copy model/ of this plan's commit to COPY/model
node model/measure/site.mjs --files FILES --code COPY --port 8942
python model/measure/path.py --cases evidence/reader-exam/exam/cases --out OUT --log LOG
python model/measure/grade_exam.py --split sealed --out OUT --json evidence/reader-exam/browser.json
python evidence/reader-exam/exam/grade.py --split sealed --out OUT
```
- `path.py` opens the cases, never the key, and prints only how many were read and the seconds. `grade_exam.py` prints totals only. Nobody reads cases, answers or log before the result is written down.
- Only a technical failure allows a second try: a case that the model did not answer (`by` is not `browser`) because the card was lost or Chrome closed. Then those cases only, with the same files, and it is said how many.
- Nothing of the reader is changed because of the result. Whatever is changed later for another reason, this exam no longer measures it.

## Two figures, fixed now
1. **The whole form**, as `grade.py` counts it.
2. **The form without the sector**, with the same functions: the sector is taken out of the answer and of the key. The page does not use the sector of this model, it asks for it, because on the development cases it was right in 5 of 12. All the wrong fields
   there were sectors. This second figure describes what the page takes from the model; it was decided after seeing the development cases and before opening the exam, and it is always shown beside the first.

## What is published, whatever comes out
**The row.** The table of the exam has two rows today: the reader with the 35B model, and that same model asked directly. A third one goes beside them: «The reader that runs in your browser (0.6B), with the step after it». It carries the **first** figure, the
whole form, because the other two rows count the sector too. The second figure goes in the line under the table, with the reason. The small model alone, without the checks of `ai/`, is not graded: nobody would see that.

In `evidence/reader-exam/RESULTS.md`, in `model/RESULTS.md` and on the evidence page: both figures with their intervals, wrong, not said, contradictions, and the result by language, beside the row of the 35B model that is already there. Also the seconds, and any case read twice.

## What the page says
The rule looks at the second figure.

| Result | The page |
|---|---|
| Over 85 % right **and** under 5 % wrong | Offers it first, as «Read on this computer», with: «In a sealed exam of 60 invented businesses it filled in X of every 100 facts correctly and got Y wrong, without counting your trade, which it asks you. Check each one: your words are beside it.» |
| 70 to 85 % right, or 5 % wrong or more | Offers it after the form, as a helper: «It fills in part of the form and makes mistakes (X right and Y wrong of every 100 in our exam). Check every line before going on.» |
| Under 70 % right, or over 15 % wrong | Does not offer it. The code and the result stay in the repository as an experiment that was not good enough |

If the whole form and the form without the sector fall in different rows, the page says it: «It does not know your trade: that one you choose.»

## What is known before
- On the 12 development cases (their author is the same as that of the exam), with the pieces of the table above: whole form 89.6 % right [82.0, 95.6], 5.9 % wrong; without the sector 94.7 % [88.4, 99.2], none wrong. **The exam will probably come out lower**: the second round of training and the
  trimming of names in `ai/` were made looking at those 12 cases.
- The person who built this reader has seen the development cases, the names and sizes of the sealed files, and the published totals of the 35B model. Not a sealed case, a key or an answer.
- The step `ai/src/after-reader.ts` was written after the exam of the 35B model, by an author who declares not to have looked at the cases.
