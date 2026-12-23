# What the AI does here, and what stops it

The engine makes every calculation. The AI reads, asks, attacks and explains, and code stands between the model and the screen in the four jobs. Any model works behind the same door
(one in the browser, a hosted one, your own key), and the page works with none.

| Job | What the model does | What it cannot do | What enforces it | Test |
|---|---|---|---|---|
| **Reader** | marks in your words, or in the cells of a small table, where each fact is | put a figure of its own in the company | code finds the quote in your text and reads the number in it, in digits or words, in six languages (`src/verify.ts`, `src/quotes.ts`) | `hostile`, `quotes` |
| | | choose between two figures that contradict each other, or obey orders hidden in a text or a file | the field stays empty and the page asks; those pieces are not used and you see them | `hostile` |
| | | count an insurance that you said you do not have, or take the sales for the cash | a second step reads the words around each fact and takes it away, or asks you to confirm; it cannot add (`src/after-reader.ts`) | `after-reader` |
| **Interviewer** | words one question | choose what to ask | the engine tries the low and the high value of every field that you did not give; it asks the one that moves the result most, six at most | `interviewer`, `build-company` |
| **Adversary** | proposes blows that the library does not list | set how often they happen, go beyond the bad case one in ten, or count in the result | size, days and frequency are those of a library blow, a claim is a month of sales at most, the engine of the page decides, and nothing counts until you accept it | `adversary`, `real-engine` |
| | | accuse a customer of yours, or tell a fall as a rise | it only knows labels («C1, a hotel»); lists of words; what the engine ran is always written by code beside its story | `adversary` |
| **Adviser** | writes the summary, and one marked paragraph in each letter | write a figure, an offer or a commitment in a letter | the request, the figures and the offers of the seven letters are written by hand; the paragraph may hold no figure, no name and no promise (`src/letters.ts`, `src/adviser.ts`) | `adviser` |
| | | in the summary, put a figure of its own or use a true one to say the opposite | it writes `{{S1}}` and code puts the figure, reads the text again with the figures in, and checks the words beside them (`src/number-rule.ts`, `src/meaning.ts`) | `adviser` |
| | | promise, predict, or call the result a probability | the words that `CLAIMS.md` forbids, in six languages (`src/claims.ts`) | `adviser` |

A text that breaks a rule is asked for once more and then replaced by one written by hand. **Names of your company, customers and suppliers, what you buy, and the names of your files do not go into the requests of
the adversary, the adviser or the interviewer; the reader needs your text as you wrote it, and sends it only if you agree.** The hosted function (`../api`) does these four jobs and nothing else.

Every number of a company says where it comes from: your words, a cell, a typical value with its source, or your own edit. Tax paid, taxes still owed, days of stock, wages that go with a customer, the used part of
the credit line and machines bought are **not** filled by the reader: the interviewer and the form ask for them, and what nobody says is filled by `core/`, which says so.

## How right the reader is
A sealed exam: 60 invented businesses, 6 languages, written by an author of another family of models who did not see our prompts. The reader was frozen first and the exam was run once.

| | Right | Wrong | Not said by the owner (invented) | Contradictions noticed |
|---|---|---|---|---|
| **Our reader** (the model marks, code checks every quote and number) | **596 of 644 · 92.5 %** [89.1, 95.7] | 8 of 629 · 1.3 % [0.5, 2.2] | 25 of 629 · 4.0 % [1.6, 6.7] | 15 of 15 |
| The same model asked directly for the same form | 519 of 644 · 80.6 % [75.8, 85.4] | 81 of 705 · 11.5 % [8.0, 15.0] | 105 of 705 · 14.9 % [11.1, 19.1] | 8 of 15 |

This is the reader alone, as it was frozen. The step after it was written later, after a review, without looking at the cases. Graded once on the same recorded answers it gives 595 of 644 (92.4 %) right, 8 of 626 wrong and
23 of 626 (3.7 %) not said, with 15 of 15 contradictions. It acted twice in the 60 cases: it took away an insurance that nobody had said (two fields) and one figure that was right. The weakest language is Portuguese (85.1 %). More: `../evidence/reader-exam/RESULTS.md`.

## What it does not guarantee
The checks are rules and lists of words. They stop what they know; they do not certify a text. A figure that you did write can still land in the wrong field, so each field shows its quote. A sentence without figures
can still say something that is not so: what a model wrote is marked, and letters are drafts to read before sending. The other three jobs were tried with one model on a few companies (`RESULTS_DEV.md`), not in a sealed exam.
What two outside reviews found, and what was done: `REVIEW.md`.

Tests: `node --test ai/tests/*.test.ts` (Node 26, no packages). Use from code: the top of `src/index.ts`.
