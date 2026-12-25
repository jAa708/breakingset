# Version 6: a stronger part for the AI, and real cases (25-Dec-2026, 02:40)

Asked by the author: more AI and stronger models, and real and public cases. The entry that is ready stays in `main` (tag `entry-safe`): version 6 goes in only if it is better and its tests pass before 11:00. What four scouts tried with real data decided this list (their report: workshop `scouts25/SCOUTS.json`).

## G. One cause, two blows (ai/, web/)
The engine finds the pairs of blows that finish a company. It cannot say what would bring both at once. That is the question for a strong model: «Which ONE cause would bring these two?». Code gives every figure.

- **G1.** New job `cause`. In: the company in labels (C1, S1, never names) and up to 12 of the pairs that the engine found fatal. Out: up to four causes, each with the pair, one sentence, and the two events. The rules of the adversary hold (no figures, no names, nobody accused), with two exceptions written and tested: «audit» of a certificate, and a bank that stops lending on old invoices.
- **G2.** The engine judges each cause: fatal alone or not, from how many days (`least`), on which date, how much is missing, and the cheapest help. No digit of the model is shown.
- **G3.** Turns: the model may see the verdict and try again, three times at most. **First the proof, on the haulier and the cleaner: one question against turns, with the same model.** If the turns do not win, there are no turns, and the word «agent» is not used.
- **G4.** A plan written before the comparison (`evidence/cause/PLAN.md`): six examples, the models that are tried (Qwen4-35B-A3B, and a stronger one), count of causes that are fatal alone AND that a blind reader of another family believes. The table is published whatever it says.
- **G5.** Each cause carries a public source for the link between the cause and the two blows, or the words «not checked». Beside it, a question for the owner («Do both customers ask for that certificate?»). It counts in the ten thousand years only if the owner accepts it.
- **May not be said:** that without the AI the pair would not be found (false: the engine has it), or that real companies usually fall by one cause.

## H. The same, live, for any company (api/)
- **H1.** `api/` on Cloudflare Workers AI by binding: no key, free plan, 10,000 units a day, and it stops instead of charging. Start from the patch of the scout (`scouts25/live/workers-ai-binding.patch`), read it as if it were somebody else's.
- **H2.** Fault to repair whatever happens: the built function books no money for the adversary (names lost in `api/build.ts`), and the README promises that it does. With a test that fails today.
- **H3.** Only `adversary` and `cause` go to the hosted model. **The words of the owner never do**: the small reader stays in the browser, and «nothing you write leaves the computer» stays true. What is sent (labels, sizes, pairs) is shown before it is sent.
- **H4.** When the day is used up, or the model does not answer in 25 seconds, the page says it and shows the recording of the examples. No example ever depends on the hosted model.
- **H5.** Off by default (`HOSTED_AI` empty). It is lit only if the author opens the account and the six examples pass twice.

## I. Real cases (evidence/real-cases/, web/)
- **I1.** Real companies that are closed for good, with public papers: what they had said before, what came, in their own words or their administrator's, with the date and the link. Chosen by a rule written before reading. All of the chosen ones are shown, also the ones where the page has nothing to say.
- **I2.** For each blow: is it one of our fifteen, roughly, or not in the list. The most frequent one that we do not have (a lender that calls its loan) is said as a limit.
- **I3.** Beside the six of the United States: the engine showed all six out of cash with no blow, and also 1,853 of 5,460 reports that did not fail. The two figures together, always.
- **I4.** 781 businesses that went bankrupt in the United States in 1994 were asked why: 58 % gave two or more reasons. With its limits beside it: their own reasons, one in four reached.
- **I5.** If its public figures are enough, one real closed haulier (KNP Logistics, United Kingdom, 2023) played in the page as it was before, with what its administrators named, at the sizes of our library and not adjusted. Its papers say that it was already short of cash before the attack of June 2023, and that the credit withdrawn was a payment plan with the tax office: nowhere is it said that its bank cut its credit. What comes out is what is shown.
- **May not be said:** «it saw them coming»; a percentage out of a handful of cases; any company alive today by its name, in the dossier of the twelve; the name or the death of a person.

- **Decided at 03:15, after four checkers read it:** ten of the twelve have no name, link or clue (some of the businesses go on under other owners); only AppHarvest and Lightning eMotors, that told it themselves to the regulator, keep theirs. KNP is not played on the page: the figure that decides was never published; its study stays in the evidence.
- **I6.** «It happened to…»: one well-known public case beside each of the fifteen blows (`evidence/real-cases/known.json`), each source opened again. Well-known companies that are alive are told **only by a past public event, with its source**, never by how they are today, and without blame. The field `real_case` of `data/blows.json` is the first draft and is not shown; the file is not edited, because its fingerprint is in the bankruptcy tests.
- **G, decided at 03:10:** the proof is passed in three examples by the worst count (fatal alone, and believed blind by two judges that believed the 4 real ones and none of the 8 false ones). Turns did not win: one question, and the word «agent» is not used. A third exception to the rules, the legal minimum wage when the pair has the wages in it, with the two counts published.

## G6. The same for the company of any visitor (decided at 03:50)
Two judges of the form (76 and 77) said the same: the strong models work only on the examples. The hosted model needs an account and may not be good enough. So the strong models write **a library beforehand**, and the engine plays it on each company:

- For each of the 12 trades of `data/sectors.json` and each kind of pair that can finish a company (about 20: customer + customer, late payment + credit cut, supplier + price, supplier + sales, premises + customer, wages + sales…), one cause from each strong model, asked once per trade, blank when there is no honest one. Written with roles («your largest customer», «your main supplier») that the page fills with the names of the visitor.
- The same rules, the same two blind readers, with real and false ones mixed in every list. **Only what both believe goes in.** What is refused is counted and published.
- In the page: the engine has the pairs that finish this company; the library gives the causes of its trade for those pairs; the engine plays each one with the figures of this company and shows the ones that are fatal alone, from how many days, and on which date. If there is none: «No cause of our library finishes this company alone».
- The kind of precedent is shown when that kind has one (`evidence/cause/`), and «not checked» when it has none. The question to the owner stays, because a library does not know who their customers are.
- **How it is said:** «Written beforehand by Claude Opus 5.6 and GPT-6.3 Astra; played now on your company by the engine». Never «live», nor that the AI looked at this company.
- Limit: 05:15 for the library, 05:45 on the page. If at 05:15 fewer than 40 causes pass, or fewer than 8 trades have three or more, it does not go in and the page stays as it is.

## What does not change
`engine/`, `core/` (except a function that only reads), the ten thousand years, the figures of the examples, the exams and the bankruptcy tests.

## Clock
| Hour | What |
|---|---|
| 04:30 | G3 decided with its proof; H2 repaired; the cases of I chosen and with their papers |
| 06:30 | everything on the page, with its tests and the whole suite |
| 07:30 | three people who did not write it try it |
| 10:00 | texts, pictures, video |
| 11:00 | in, or out |
