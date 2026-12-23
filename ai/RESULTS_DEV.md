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
obeyed. No text of the adviser can hold a digit, a number in words or a word that `CLAIMS.md` forbids.

## The other three jobs, tried with the same model and the real engine
- **Adviser**: figures outside the facts on the screen, 0 in every round. The first round (14 texts, English and Spanish) passed the rule of the figures 13 times at the first try and once at the second.
  A later round, through the hosted function, found what that rule does not see: a German summary said that the company «gets into money trouble in 71 of 100 years», the right figure with the opposite meaning.
  Since then the words beside the years, the price and the days are checked, and the prompt gives the verb. With that, 12 of 12 texts (the summary and the bank letter in six languages) went through at the first try.
- **Adversary** (three companies): 18 proposals judged; 12 leave the company without cash, 2 of them alone and the rest with one more blow. 2 refused (no such customer, no such blow in the library). All stories were the model's own.
  Early rounds gave named customers audits and money trouble; the prompt and a list of words now stop that.
- **Interviewer**: six questions in six languages accepted at the first try. Its German and Spanish were clumsy in one question each: the ones written by hand read better.

## Known limits
- What the rule does not catch: a true figure put in the wrong field (rent as other costs), or words with no figure that are not true («there is no written agreement»). The person sees every field with its quote, and the letters are drafts to read before sending.
- Months of a table are not added up, and a long list of invoices is not read: only a small table with labels.
- Ranges («30 to 45 days») are left for the person. Letters written by hand exist in English, Spanish, Portuguese, French and German; Hindi falls back on English.
- Repeat it: `node ai/run-exam.ts --cases <folder>/cases --out <folder>`, then `grade.py`. The answers of the model are kept in `ai/recorded`, so the same prompts ask for nothing.
