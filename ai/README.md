# What the AI does here, and what stops it

The engine makes every calculation. The AI reads, asks, attacks and explains, and code stands between the model and the screen in the four jobs. Any model works behind the same door
(one in the browser, a hosted one, your own key), and the page works with none.

| Job | What the model does | What it cannot do | What enforces it | Test |
|---|---|---|---|---|
| **Reader** | marks in your words, or in the cells of a small table, where each fact is | put a figure of its own in the company | code finds the quote in your text and reads the number in it, in digits or words, in six languages; a quote that is not there is thrown away (`src/verify.ts`, `src/quotes.ts`) | `hostile.test.ts` (300 random answers among them), `quotes.test.ts` |
| | | choose between two figures that contradict each other | without a word of yours that settles it, the field stays empty and the page asks | `hostile.test.ts` |
| | | obey orders hidden in a text or a file | those pieces are not used, and you see them | `hostile.test.ts`, ten orders in six languages |
| **Interviewer** | words one question | choose what to ask | the engine runs the low and the high value of every field that you did not give; it asks the one that moves the result most, six at most | `interviewer.test.ts` |
| **Adversary** | proposes blows that the library does not list | say how likely they are, or count in the result | size and days are cut to the range of a library blow, the frequency is that of the blow, the engine decides, and nothing counts until you accept it | `adversary.test.ts` |
| | | accuse a customer of yours, who may be a real company | a list of words; the sentence is then written by code | `adversary.test.ts` |
| **Adviser** | writes the summary and six letters | write a figure, in digits or in words | it writes `{{S1}}` and code puts the figure; a text with any other number is refused, asked for once more, and then replaced by one written by hand | `adviser.test.ts`, over 50 hostile texts |
| | | use a true figure to say the opposite | the words beside the years, the price and the days are checked (`src/meaning.ts`) | `adviser.test.ts` |
| | | promise, predict, or call the result a probability | the words that `CLAIMS.md` forbids, in six languages (`src/claims.ts`) | `adviser.test.ts` |

Every number of a company says where it comes from: your words, a cell, a typical value with its source, or your own edit (`company.test.ts`). Nothing goes to a model outside this computer
without your consent, and the hosted function cannot be used for anything but these jobs (`providers.test.ts`, `../api`).

## How right the reader is
A sealed exam: 60 invented businesses, 6 languages, written by an author of another family of models who did not see our prompts. The reader was frozen first and the exam was run once.

| | Right | Wrong | Not said by the owner (invented) | Contradictions noticed |
|---|---|---|---|---|
| **Our reader** (the model marks, code checks every quote and number) | **596 of 644 · 92.5 %** [89.1, 95.7] | 8 of 629 · 1.3 % [0.5, 2.2] | 25 of 629 · 4.0 % [1.6, 6.7] | 15 of 15 |
| The same model asked directly for the same form | 519 of 644 · 80.6 % [75.8, 85.4] | 81 of 705 · 11.5 % [8.0, 15.0] | 105 of 705 · 14.9 % [11.1, 19.1] | 8 of 15 |

The weakest language is Portuguese (85.1 %). What the 25 are, and how to repeat it: `../evidence/reader-exam/RESULTS.md`.

## What it still gets wrong
A figure that you did write can land in the wrong field: that is why each field shows its quote. A sentence without figures can still say something that is not so: letters are drafts, read them before
sending. The lists of words catch what they hold and no more. The other three jobs were tried with one model on a few companies (`RESULTS_DEV.md`), not in a sealed exam.

Tests: `node --test ai/tests/*.test.ts` (Node 26, no packages). Use from code: the top of `src/index.ts`.
