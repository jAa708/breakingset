# The reader on the development cases, 23-Dec-2026

Model: Qwen4 35B (Q5) on a home server, thinking off, temperature 0. It stands in for the hosted model. About 200 requests in all, one at a time.
**These figures are optimistic.** Prompts and rules were corrected while looking at these same cases. The sealed exam (60 other cases) is the one that counts: 596 of 644 right (92.5 %) and 4.0 % invented, against 80.6 % and
14.9 % for the direct way (`../evidence/reader-exam/RESULTS.md`). What follows is how the reader was tuned, not how good it is.

## Reading the words of an owner into a Draft
| Twelve cases of the exam's `dev` folder (six languages, four with a table, 125 facts) | right | wrong | missing | invented | contradictions noticed |
|---|---|---|---|---|---|
| Our reader, `grade.py` | **125 of 125 (100 %)** | 0 | 0 | **0 of 125** | 3 of 3 |
| The same model asked directly, `grade.py` | 104 of 125 (83 %) | 14 | 7 | 20 of 138 (14.5 %) | 1 of 3 |
| The same model asked directly, only figure and unit (`measure.ts`) | 111 of 125 (89 %) | 7 | 7 | 20 of 138 (14.5 %) | not measured |

| Six harder cases of our own (`ai/cases`, 57 facts, only figure and unit) | right | invented |
|---|---|---|
| Our reader | 57 of 57 | 0 of 57 |
| Directly | 55 of 57 | 7 of 64 |

- «Directly» = same model, same shape of JSON, units explained, asked to leave out what it does not know; no method, no example, no second look, nothing checked (`prompts/direct.md`).
- `grade.py` also wants a literal quote that covers the author's. Our code widens every quote to its clause, which helps there; that is why the second measure exists.
- Six of the 20 «invented» and six of the 7 «missing» of the direct way are two names written longer than the key («préstamo de la remodelación», «centro Sazabila»). Our rule that shortens names was
  written after seeing those two cases.
- What the direct way does and ours refuses: 60 % and 40 % for two ways of selling with no figure in the text; a payroll of «18» from «eighteen employees»; «sava lakh» read as 150,000 (it is 125,000);
  «paintis percent» read as 25 (it is 35); fifteen days read as fourteen; 31,000 of sales chosen in silence when the owner gave two figures and did not know which is right.
- Without the second look: 123 of 125 and still 0 invented. The second look costs 0.2 more requests per case (14 requests for 12 cases).
- Without AI: 0 facts read, 0 invented; the form and the typical values still give a whole Company.

## What the tests hold (`node --test ai/tests/*.test.ts`)
Whatever a model answers, each figure of the Draft is read by code in the owner's text (300 random answers among the tests). Orders hidden in the text or in a cell, in six languages, are shown to the person and not
obeyed. No paragraph that a model suggests can hold a digit, a number in words or a word that `CLAIMS.md` forbids.

## The other jobs, tried with the same model and the real engine
After the first reviews (`REVIEW.md`):
- **Paragraph for a letter** (23-Dec, the prompt and the rule of today): 24 requests for 18 paragraphs, nine kinds of letter and sector in English and in Spanish: 12 passed at the first try, 4 at the second, 2 never did. Refused on the way: «already», «paid back», «aprobada»,
  and sentences that begin without the kind of business. All that it said is in `recorded-paragraphs.json`.
- (before 23-Dec, with the old prompt and the old rule; the summary is no longer written by a model) **Adviser**: 32 texts in English, Spanish, Portuguese and German (the summary and the paragraph of seven letters): 23 accepted at the first try, 7 at the second, 2 replaced by the letter written by hand. In a letter everything but
  that paragraph is by hand. Refused on the way: «agreed», «paid», «committed», «cancelan», «desde».
  Earlier rounds found what a rule of figures does not see: a German summary said that the company «gets into money trouble in 71 of 100 years», the right figure with the opposite meaning, and a paragraph for an insurer spoke of
  «renewing our protection», which nobody had said. Both are refused now, by lists of words.

## The adversary, before and now (23-Dec-2026)
The six examples of the page with the same local model. Before: the version that the page showed until today, with every proposal it put on the screen. Now: ideas without figures first, events after, and code refuses what the library
already says. Each proposal answers three questions: is it **specific** of this company or its trade, is it **plausible** (the reason fits what happens, its size and its days), is it **new** (the library does not have it with the same target).

| | proposals | specific | plausible | new | the three |
|---|---|---|---|---|---|
| Before, second reader | 52 | 24 | 47 | 7 | **3** |
| Now on the screen, second reader | 12 | 12 | 12 | 11 | **11** |
| Now, all the judged ones, second reader | 41 | 40 | 38 | 39 | 36 |
| Before, by hand | 52 | 7 | 43 | 3 | **0** |
| Now on the screen, by hand | 12 | 11 | 11 | 12 | **10** |
| Now, all the judged ones, by hand | 41 | 39 | 37 | 41 | 35 |

- **Who read.** The second reader is the same local model in another role: it got both versions mixed, in random order, with the list of the library, and nobody told it that there were two. The count by hand is of the author of the rules, who
  knows which is which. They give the same three answers in 32 of the 52 old ones and in 36 of the 41 new ones. All the texts and both counts are in `adversary-count.json`.
- **What the count is made of.** The model was asked while the rules were still changing. The final rules read its recorded answers again, in their order. Three of the 41 have a smaller size than the one that the second reader saw. The seller and
  the laboratory had two rounds, the others up to four.
- **Of the 32 old stories of the model, 26 carried a figure or a duration**, and some did not fit («12 months» beside «47 days»). Now none can: the story is refused.
- **What the engine says now.** Four of the six examples have something to show that leaves the company without cash: the transport company, the restaurant, the seller and the bookshop, which runs out of cash with no blow at all, so there the
  count is how many days sooner. In the office cleaning and the laboratory none did it, and the closest one is shown with what was left. In one more round asked afterwards, the office cleaning had one; the last rule, not to run the same loss twice, takes it out.
- **What still goes wrong.** Two of the twelve on the screen fall by hand: shared kitchens that would end the cleaning of the offices (the reason does not hold), and roadworks that close the street of the bookshop (any shop has them).
  Outside the screen: a summer work placed in December, and a price that rises for a reason that does not fit.
- One round is two questions, and took 10 to 25 seconds with the local model; a search has up to four rounds.

## Known limits
- What the rules do not catch: a true figure put in the wrong field when its clause names no other field, or words with no figure that are not true («there is no written agreement»). The person sees every field with its quote, and the letters are drafts to read before sending.
- Months of a table are not added up, and a long list of invoices is not read: only a small table with labels.
- Ranges («30 to 45 days») are left for the person. Letters written by hand exist in English, Spanish, Portuguese, French and German; Hindi falls back on English.
- Repeat it: `node ai/run-exam.ts --cases <folder>/cases --out <folder>`, then `grade.py`. The answers of the model are kept in `ai/recorded`, so the same prompts ask for nothing.
