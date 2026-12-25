# What the AI does here, and what stops it

The engine makes every calculation. The AI has three jobs: it reads what the owner says, it proposes blows that nobody listed, and it looks for one cause that would bring two blows at once. Code stands between the model and the screen in the three. Any model works behind the same door
(one in the browser, a hosted one, your own key), and the page works with none.

| Job | What the model does | What it cannot do | What enforces it | Test |
|---|---|---|---|---|
| **Reader** | marks in your words, or in the cells of a small table, where each fact is | put a figure of its own in the company | code finds the quote in your text and reads the number in it, in digits or words, in six languages (`src/verify.ts`, `src/quotes.ts`) | `hostile`, `quotes` |
| | | choose between two figures that contradict each other, or obey orders hidden in a text or a file | the field stays empty and the page asks; those pieces are not used and you see them | `hostile` |
| | | count an insurance that you said you do not have, or take the sales for the cash | a second step reads the words around each fact and takes it away, or asks you to confirm; it cannot add (`src/after-reader.ts`) | `after-reader` |
| | | use a piece of a figure (`-500`, `(500)`, `1e6`, «in thousands»), or two currencies together | the same step looks at what touches the figure (`src/whole.ts`, `src/currency.ts`); what is not whole is left out and the page asks for it | `findings-v3`, `whole` |
| **Adversary** | first ideas about this trade without a figure, then one or two events for each, judged as one | set how often they happen, go beyond the bad case one in ten, count in the result, or repeat the library with other words | one event that the library has with the same target is refused; the dates are those of the search of the page, as if it had been accepted; a story of a month, a season or a holiday is refused when the worst start is not in it; the engine looks for how little is enough; at most three are shown, or the one that came closest; under each one that ends without cash, what the engine played and which measure answers it, found by the engine; nothing counts until you accept it | `adversary`, `when`, `real-engine` |
| | | accuse a customer of yours, name an authority, say how long or how much, or tell something that was not run | it only knows labels («C1, a hotel») and words of closed lists (`kinds.ts`); a story that breaks a rule is refused with its proposal, and so is one in which one effect contains the other; what the engine ran is written by code | `adversary` |
| **Cause** | takes a pair of blows with which the engine left the company without cash, and says which one thing would bring both | give a figure: not a size, a day or a date | the size is the hard one of the library and the days are looked for by the engine, one by one: `least` is the fewest from which no longer blow gets through | `cause` |
| | | explain another pair, tell one blow and run two, accuse, name, or repeat itself | the two events have to hit the two blows of the pair; the rules of the adversary hold, with four written exceptions: the audit of a certificate, a bank that lends nothing on old invoices, a bank that lends less when there are fewer invoices, and a minimum wage that the law raises | `cause` |
| | | count in the result | it counts in nothing until the owner accepts it. Without a public page about the link it says «not checked» | `cause` |

**For the company of a visitor nothing is asked to a model.** Claude Opus 5.6 and GPT-6.3 Astra wrote beforehand, by trade and by kind of pair; 241 of their 582 answers went through the rules and were believed by both blind readers, and `causesFor()` (`src/cause.ts`) plays them with the engine on that company. A cause for another kind of company of the same trade (a flock, a scanner) is not played.

The pair is never a find of the model: the engine had it. How three models did, what two blind readers believed, and why there is one question and not several: `../evidence/cause/RESULTS.md`.

**Written by code, without a model:** the questions (the engine tries the low and the high value of every field that you did not give, and the one that moves the result most is asked, six at most: `src/interviewer.ts`), the ten letters and the summary (`src/letters.ts`), in English and in Spanish.
A letter that asks for a credit tells a hard year that the credit closes, with every payment made on its day; without one it is not written, and `notWritten()` says why (a test plays that year again with the plan, for the six examples and seven more companies).
It hides nothing: it opens with what is good, says every debt, and that the payments of VAT and wage taxes are not counted. It gives no date of a year that has not happened, and leaves a marked blank where something is not known. The bank that cuts the line is not the one that is asked. Above each one: «Check that everything is true, and fill in the blanks, before you sign it».
Nobody who speaks Spanish has read the Spanish ones yet: they are marked as a draft.

**Names of your company, customers and suppliers, what you buy, and the names of your files do not go into the requests
of the adversary or of the cause. The reader needs your text as you wrote it: it runs in the browser, or with your own key if you agree, and never in the hosted function** (`../api`), which only does the other two jobs and has no code to receive a text.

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
can still say something that is not so: what a model wrote is marked, and no letter holds a word of it. The adversary was tried with one model on a few companies (`RESULTS_DEV.md`), and the cause with three models on four, not in a sealed exam.
What two outside reviews found, and what was done: `REVIEW.md`.

Tests: `node --test ai/tests/*.test.ts` (Node 26, no packages). Use from code: the top of `src/index.ts`.
