# What the AI does here, and what stops it

The engine makes every calculation. The AI has three jobs: it reads, it proposes blows and it suggests a paragraph. Code stands between the model and the screen in the three. Any model works behind the same door
(one in the browser, a hosted one, your own key), and the page works with none.

| Job | What the model does | What it cannot do | What enforces it | Test |
|---|---|---|---|---|
| **Reader** | marks in your words, or in the cells of a small table, where each fact is | put a figure of its own in the company | code finds the quote in your text and reads the number in it, in digits or words, in six languages (`src/verify.ts`, `src/quotes.ts`) | `hostile`, `quotes` |
| | | choose between two figures that contradict each other, or obey orders hidden in a text or a file | the field stays empty and the page asks; those pieces are not used and you see them | `hostile` |
| | | count an insurance that you said you do not have, or take the sales for the cash | a second step reads the words around each fact and takes it away, or asks you to confirm; it cannot add (`src/after-reader.ts`) | `after-reader` |
| | | use a piece of a figure (`-500`, `(500)`, `1e6`, «in thousands»), or two currencies together | the same step looks at what touches the figure (`src/whole.ts`, `src/currency.ts`); what is not whole is left out and the page asks for it | `findings-v3`, `whole` |
| **Adversary** | first ideas about this trade without a figure, then one or two events for each, judged as one | set how often they happen, go beyond the bad case one in ten, count in the result, or repeat the library with other words | one event that the library has with the same target is refused; the dates are those of the search of the page, as if it had been accepted; a story of a month, a season or a holiday is refused when the worst start is not in it; the engine looks for how little is enough; at most three are shown, or the one that came closest; under each one that ends without cash, what the engine played and which measure answers it, found by the engine; nothing counts until you accept it | `adversary`, `when`, `real-engine` |
| | | accuse a customer of yours, name an authority, say how long or how much, or tell something that was not run | it only knows labels («C1, a hotel») and words of closed lists (`kinds.ts`); a story that breaks a rule is refused with its proposal; what the engine ran is written by code | `adversary` |
| **Suggests a paragraph** | one or two sentences for a letter that is already whole without them, in English or Spanish | put them in the letter; know anything of your company | it is shown apart and goes in only when you press the button; the model gets the kind of letter, the language and the sector, and no fact (`src/adviser.ts`) | `adviser` |
| | | promise, pledge, guarantee, admit, set a date or speak as a contract | a list of what a sentence may be (it describes this kind of business, gives the reason, or asks) and of words that no sentence may hold (`src/paragraph.ts`); 80 sentences written before the rule: no bad one of 40 goes through, 4 good ones of 40 are lost | `adviser` |
| | | predict, or call the result a probability | the words that `CLAIMS.md` forbids (`src/claims.ts`) | `adviser` |

**Written by code, without a model:** the questions (the engine tries the low and the high value of every field that you did not give, and the one that moves the result most is asked, six at most: `src/interviewer.ts`), the ten letters and the summary (`src/letters.ts`), in English and in Spanish.
A letter says only what is so: the credit line of today, money, dates and the reason with its figures; it tells a hole of the normal year as one; it never gives a bank a count of simulated years; and the bank that cuts the line is not the one that is asked. Above each one: «Check that everything is true before you sign it».
Nobody who speaks Spanish has read the Spanish ones yet: they are marked as a draft.

A text of a model that breaks a rule is asked for once more, and then there is none. **Names of your company, customers and suppliers, what you buy, and the names of your files do not go into the requests of
the other two jobs; the reader needs your text as you wrote it, and sends it only if you agree.** The hosted function (`../api`) does these three jobs and nothing else.

Every number of a company says where it comes from: your words, a cell, a typical value with its source, or your own edit. Tax paid, taxes still owed, days of stock, wages that go with a customer, the used part of
the credit line and machines bought are **not** filled by the reader: the questions and the form ask for them, and what nobody says is filled by `core/`, which says so.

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
can still say something that is not so: what a model wrote is marked and stays out of the letters until you add it. The other two jobs were tried with one model on a few companies (`RESULTS_DEV.md`), not in a sealed exam.
What two outside reviews found, and what was done: `REVIEW.md`.

Tests: `node --test ai/tests/*.test.ts` (Node 26, no packages). Use from code: the top of `src/index.ts`.
