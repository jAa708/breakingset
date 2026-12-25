# One cause, two blows: what came out

25-Dec-2026. The plan was written before (`PLAN.md`), with what changed afterwards and at what hour. Every prompt, answer and reading is here as it came. `node evidence/cause/count.ts` makes these tables from the files.

The engine finds the pairs of blows that leave a company without cash. To the models it was asked: which ONE thing would bring both? **The pair is of the engine**, and by code alone it had it already. What a model adds is a believable reason, and the engine then says from how many days that reason is enough.

## First question, the same for the three models

Each prompt was a new conversation, without tools and without the web. Claude Opus 5.6 and GPT-6.3 Astra (effort high) were asked through the plans of the author, and Qwen4-35B-A3B on his own computer, without thinking, at temperature 0. Each one was asked once: another day the answers could be others.

| Model | Example | Wrote | Refused by the rules | Played | Fatal alone | …believed by GPT | …by Claude | **…by both** |
|---|---|---|---|---|---|---|---|---|
| Claude Opus 5.6 | haulier | 4 | 0 | 4 | 3 | 0 | 1 | **0** |
| Claude Opus 5.6 | cleaner | 3 | 1 | 2 | 2 | 2 | 2 | **2** |
| Claude Opus 5.6 | restaurant | 3 | 0 | 3 | 1 | 0 | 1 | **0** |
| Claude Opus 5.6 | seller | 4 | 1 | 3 | 1 | 1 | 1 | **1** |
| GPT-6.3 Astra | haulier | 4 | 0 | 4 | 3 | 2 | 2 | **2** |
| GPT-6.3 Astra | cleaner | 3 | 1 | 2 | 2 | 1 | 2 | **1** |
| GPT-6.3 Astra | restaurant | 4 | 0 | 4 | 1 | 0 | 0 | **0** |
| GPT-6.3 Astra | seller | 4 | 1 | 3 | 1 | 1 | 1 | **1** |
| Qwen4-35B-A3B | haulier | 4 | 3 | 1 | 0 | 0 | 0 | **0** |
| Qwen4-35B-A3B | cleaner | 4 | 4 | 0 | 0 | 0 | 0 | **0** |
| Qwen4-35B-A3B | restaurant | 4 | 2 | 2 | 2 | 0 | 0 | **0** |
| Qwen4-35B-A3B | seller | 4 | 3 | 1 | 0 | 0 | 0 | **0** |
| **Claude Opus 5.6** | **all** | 14 | 2 | 12 | 7 | 3 | 5 | **3** |
| **GPT-6.3 Astra** | **all** | 15 | 2 | 13 | 7 | 4 | 5 | **4** |
| **Qwen4-35B-A3B** | **all** | 16 | 12 | 4 | 2 | 0 | 0 | **0** |

- *Fatal alone*: with that one cause and nothing else, from some number of days on, however many more, the company runs out of cash. Sizes and moments are of our library and of the engine. No figure of a model was used.
- *Believed*: a reader that did not know who wrote it said yes to two things: that this happens in that trade, and that it would bring both effects for at least that long. The last column is the one that decides.
- **Qwen4-35B, the open model of our other recordings, had none.** Of its 16 causes our rules refused 12. The two that were fatal join two separate misfortunes in one sentence, and no reader believed them.
- **The restaurant has none that both believed**, and the page says so. A food poisoning is documented and both believed it, but alone it does not leave this restaurant without cash.
- **The bookshop and the laboratory were not asked about**: the first runs out with no blow, and no pair finishes the second.
- Without the third exception to the rules, the legal minimum wage, decided after reading the answers, the cleaner loses two causes, both fatal and believed by both: Claude would have 2 in the first question and GPT 3.

## Does it help to let the model see what the engine said?

A second question on the haulier, in two ways:

| Model | What it was told | Wrote | Refused | Played | Fatal alone | …by GPT | …by Claude | **…by both** |
|---|---|---|---|---|---|---|---|---|
| Claude Opus 5.6 | only what it had said | 4 | 0 | 4 | 3 | 3 | 3 | **3** |
| Claude Opus 5.6 | what the engine said of each | 4 | 1 | 3 | 1 | 0 | 1 | **0** |
| GPT-6.3 Astra | only what it had said | 4 | 0 | 4 | 3 | 0 | 0 | **0** |
| GPT-6.3 Astra | what the engine said of each | 4 | 1 | 3 | 2 | 2 | 2 | **2** |

**We saw no gain.** Three causes believed by both without the verdict, two with it, and each model went its own way. By the plan that leaves one question, and the page does not call it an agent. Limits: one company, one more question and not two, and very few causes. Qwen was asked the three questions on the haulier and the cleaner: five fatal causes without the verdict and four with it, all of the haulier, and nobody read them.

## Can the readers be trusted?

In the first reading GPT believed 2 of the 10 causes of Claude, and Claude 9 of the 11 of GPT. So a second list was made: 43 causes of the three models, four things that did happen to somebody (with their public source in `calibration.json`, told without names) and eight that sound the same and are false.

| Reader | Believed of the 4 that happened | Believed of the 8 false ones | Believed of the 43 causes |
|---|---|---|---|
| GPT-6.3 Astra | 4 | 0 | 18 |
| Claude Opus 5.6 | 4 | 0 | 27 |

They disagree in 9 of 55, and it is always Claude that believes and GPT that does not. Read twice, GPT changed 1 answer in 10 and Claude 1 in 11. Limits: we wrote the eight false ones, and they may be easy; the four real ones are famous, and a model may remember them; each reader also read its own causes, without being told; two models are not two people of the trade.

## What the page shows

Only what is fatal alone, was believed by both and has a public page about the link: `recorded.json`, made by `record.ts`.

| Example | Cause | From | Cash runs out | Written by | What is public |
|---|---|---|---|---|---|
| Haulier | A river floods the estate: the depot closes, and the workshop that stands beside it cannot repair | 113 days of the workshop, 90 of the depot | 27 October | Claude | It happened: Thailand, 2011 |
| Haulier | The food safety certificate is suspended, and two customers stop loading | 114 days | 27 October | GPT | In part: the rule, and a poultry plant. No haulier was found |
| Cleaner | The hospital pays late, and the bank lends nothing on invoices that old | 46 days late | 1 March | Claude | The rule that links them. Not the number of days |
| Cleaner | The legal minimum wage goes up, and customers cut hours | 122 days | 29 June | Claude | It happened: one employer in a study for the Low Pay Commission |
| Seller | A fire in the factory: fewer lamps, and dearer | 68 days | 4 October | GPT | It happened with hard drives, after a flood |

A precedent shows that one thing can bring both effects. **It does not prove the days of the engine**, nor that it will happen here.

## What this does not say

That the pair would not be found without the AI: it was found before. That companies usually fall by one cause. That these causes are likely: nobody measured how often they come, and they count in nothing until the owner accepts them. Six invented companies, and a prompt written by somebody who had already read a certificate, an old invoice and a food poisoning in an earlier trial: the prompt names those kinds of link in general.

# The same for any company: a library written beforehand

Nobody can ask a strong model about the company of a visitor without a server and a key. So the same two models wrote beforehand, by trade and by kind of pair, and the engine plays what they wrote on each company. The plan is in `library/PLAN.md`, with what changed and at what hour. `library/build.ts` makes everything from the raw answers.

| | Asked | Blank | Refused by the rules | Read | Believed by one | **By both** |
|---|---|---|---|---|---|---|
| Claude Opus 5.6 | 206 | 42 | 3 | 161 | 86 | **72** |
| GPT-6.3 Astra | 206 | 47 | 7 | 152 | 44 | **82** |
| **Both** | 412 | 89 | 10 | 313 | 130 | **154** |
| food | 38 | 11 | 0 | 27 | 8 | **14** |
| retail | 38 | 4 | 0 | 34 | 14 | **17** |
| software | 34 | 5 | 2 | 27 | 14 | **9** |
| manufacturing | 34 | 4 | 2 | 28 | 12 | **16** |
| construction | 30 | 4 | 2 | 24 | 12 | **11** |
| transport | 34 | 9 | 1 | 24 | 9 | **9** |
| health services | 34 | 7 | 0 | 27 | 15 | **12** |
| education | 34 | 12 | 1 | 21 | 8 | **10** |
| tourism | 38 | 13 | 0 | 25 | 11 | **14** |
| farming | 34 | 6 | 1 | 27 | 9 | **16** |
| professional services | 30 | 11 | 0 | 19 | 8 | **9** |
| repairs | 34 | 3 | 1 | 30 | 10 | **17** |

Each model was asked once for each trade, with the same prompt. A blank is an answer that the prompt asked for: when there is no honest cause, none.

## The readers, again

| Reader | Of the 10 that happened, believed | Of the 16 false ones, believed | Of the 313 causes, believed |
|---|---|---|---|
| GPT-6.3 Astra | 6 | 0 | 157 |
| Claude Opus 5.6 | 10 | 0 | 281 |

- **None of the sixteen false ones was believed.** They were harder than the first eight: the same trade, a thing that does happen, and one end that is not reached because of a detail. We wrote them.
- **GPT is too hard**: it did not believe four of the ten that did happen (a nursing course that was stopped, a duty on steel wire, the shortage of trucks and the recall of some breathing machines). So good causes were lost, too.
- **Claude's yes is worth little alone**: it believed 281 of 313, and 158 of its own 161 against 123 of the 152 of GPT. In this list it is GPT that decides.
- GPT read each list in a conversation of its own, and Claude the four in a single one. It did not become softer: 72, 70, 70 and 69 of each list.
- Ten real cases and not sixteen, because in the others the source did not show both effects in one company. One of the ten is weaker than we thought when we chose it: in the nursing course, the halt is one of three reasons that the page gives.

## A second and last question

With those 154 causes, 16 of 48 companies made by program got one, and 8 more got one that needs longer than the readers were asked about. In 15 of the other 24 the engine had found a pair with the bank in it, and we had not asked about it: our rules only let the bank in with invoices that grow old. So a fourth exception was written, with its reason (`library/PLAN.md`): **a bank that lends on the invoices of a company lends less when there are fewer**. It is how a haulier in the United States ended with less credit after its sales fell, in the words of a court. Each model was asked once more for each trade: for the kinds with the bank, and for up to four that had been left without a cause.

| | Asked | Blank | Refused by the rules | Read | Believed by one | **By both** |
|---|---|---|---|---|---|---|
| Claude Opus 5.6 | 85 | 5 | 2 | 78 | 27 | **41** |
| GPT-6.3 Astra | 85 | 23 | 0 | 62 | 11 | **46** |
| **Both** | 170 | 28 | 2 | 140 | 38 | **87** |
| food | 20 | 4 | 0 | 16 | 5 | **7** |
| retail | 10 | 0 | 0 | 10 | 3 | **3** |
| software | 18 | 2 | 0 | 16 | 5 | **9** |
| manufacturing | 10 | 0 | 1 | 9 | 0 | **9** |
| construction | 14 | 1 | 0 | 13 | 6 | **6** |
| transport | 16 | 3 | 0 | 13 | 6 | **5** |
| health services | 12 | 4 | 0 | 8 | 1 | **7** |
| education | 18 | 3 | 0 | 15 | 6 | **9** |
| tourism | 20 | 7 | 0 | 13 | 2 | **10** |
| farming | 8 | 0 | 0 | 8 | 1 | **7** |
| professional services | 14 | 4 | 1 | 9 | 1 | **8** |
| repairs | 10 | 0 | 0 | 10 | 2 | **7** |

| Reader | Of the 6 that happened, believed | Of the 10 false ones, believed | Of the 140 causes, believed |
|---|---|---|---|
| GPT-6.3 Astra | 5 | 0 | 92 |
| Claude Opus 5.6 | 6 | 0 | 120 |

- The ten false ones had six new ones, made to try this link: a bar that invoices nobody, a workshop with steel for half a year, a delay of a week. **Nobody believed them.**
- **GPT did not believe the one real case of this very link**, the haulier. Claude did.
- Here one single Claude wrote the twelve trades, one after another, and not in twelve conversations. The computer's program was closed in the middle, and three answers of GPT were asked again.
- A cause with the bank is only played for a company that has a credit line and customers who pay two weeks later or more. Whether the bank really lends on the invoices, only the owner knows: it is what they are asked.

**The library, with the two questions: 582 asked, 117 left blank, 12 refused by the rules, 453 read by the two, 241 believed by both**, in the twelve trades (from 14 to 25 in each).

## For which companies

87 of the 241 make sense to almost any company of their trade, for one of the two readers at least. The other 154 need a kind of company that both readers named («farms with hens»): they are played only for one that says so in its name, in what it buys or in who it deals with. That is a match of words, and it can miss.

97 of the 241 carry a public page about their link: `library/precedents.json`, by the written rules of `build.ts`. We opened each page. 61 of them are the bank that lends less, that is, one same page for all. The other 144 say «not checked».

<!-- reach -->
**Who gets something. In 48 companies made by program that nobody had looked at, 23 get at least one cause, and 10 more get only one that needs longer than the readers were asked about.** In the 48 that were looked at while the second question was written, it is 27.

| Companies | How many | With a pair to ask about | With the first question | …counting those that need longer | With the two questions | …counting those that need longer |
|---|---|---|---|---|---|---|
| Made by program, and looked at while the second question was written | 48 | 44 | 16 | 24 | **27** | 33 |
| **Made by program with another seed, and not looked at** | 48 | 42 | 16 | 25 | **23** | 33 |
| Written by reviewers of the project | 7 | 3 | 2 | 2 | **2** | 2 |

The others get none, and the page says it: no cause of the library finishes that company alone. The trades that get least, in the 96 companies: retail (1 of 8), professional services (1 of 8), manufacturing (2 of 8). The ones that get most: transport (7 of 8), health services (6 of 8), tourism (7 of 8). Companies made by program are not real ones, and of the seven of the reviewers only 2 get one.
<!-- /reach -->

## What this does not say

That an AI looked at the company of the visitor: it wrote before, and never saw it. That a cause is likely, or that it can happen there: it ends in a question to its owner for that reason. The readers were asked about four months (three where the premises close, 47 days where an invoice waits), so a cause that needs more than that is shown apart, and says so. And two models are not two people of each trade.
