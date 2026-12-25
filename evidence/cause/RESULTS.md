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
