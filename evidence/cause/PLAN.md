# One cause, two blows: the plan, written before any model was asked

25-Dec-2026, 02:31. The engine finds pairs of blows that leave a company without cash. The question to a model is: which ONE thing would bring both? This file says what will be counted. It is not changed after the first answer; what had to change is written at the end, with the hour.

**What is not in question.** The pair is of the engine. By code alone, 14 of 66 combinations of two kinds of blow, at the hardest size of the library, already finish the haulier. What a model may add is one believable reason for two of them.

## First proof: does it help to let the model see the verdict? (haulier and cleaner)
The same model, the same prompt (`ai/prompts/cause.md`), the same pairs. Temperature 0. Each question asks for four causes at most.

| Arm | Questions | What each question after the first one is told |
|---|---|---|
| **one** | 1 | |
| **again** | 3 | the causes already said, and that four more are wanted |
| **turns** | 3 | the same, and what the engine said of each: from how many days it is fatal, or how much was left |

The first question is the same in the three, so it is asked once. **again** is there because three questions give more causes than one whatever they are told: what the engine adds is **turns** against **again**, and not against **one**.

**Count.** Of each arm, the causes that are (a) accepted by the rules of `ai/src/cause.ts`, (b) fatal alone for the engine, inside the range of the library, and (c) believed by a blind reader. An arm wins if it has more of them in the two companies together. With a tie, the arm with fewer questions wins.
**Decision.** If **turns** does not have more than **again**, there are no turns on the page and the word «agent» is not used.

## The table: six examples
One question (or turns, if they win) to each model. Models: Qwen4-35B-A3B, open, on our own computer, and at least one stronger. The bookshop runs out of cash with no blow and nothing finishes the laboratory with one or two: the engine gives no pair, nothing is asked, and they are in the table as that.

**The blind reader** is a model of another family than the one that wrote the cause. It gets the business in one paragraph, the cause in one sentence with its names, what it does and **the fewest days that are fatal**, mixed with others and without saying which model or arm wrote it, nor that the engine found it fatal. It answers two questions with yes or no, and one line why:
1. Does a thing like this really happen to businesses of this trade?
2. Would that one thing bring BOTH effects, for about that long?
Believed = yes to both. Causes that are not fatal are read too, so that the reader does not see only the good ones.

**Stop rule.** If at 04:30 no strong model has a cause that is fatal alone and believed in at least two of the examples, this goes no further.

**Published whatever it says:** asked, refused by the rules (with the reason), got through, fatal, believed, for every model and example, and all the answers as they came.

## Limits, known before
Six invented companies. The prompt was written by somebody who had read three causes of an earlier trial (a certificate for the haulier, old invoices for the cleaner, a bad meal for the restaurant): the prompt names those kinds of link in general, so a model that finds them is not finding them alone. One reader is one opinion. The days that a cause lasts are what the reader can least judge.

## What changed after the first answers, and when
- **02:40, after Qwen's first answers and before anybody read the strong models'.** Three rules made some pairs of the engine impossible to accept, and they were lifted for this job alone: extra wages needed a stopped supplier beside them; a general fall could not go with a customer that leaves; and orders that «move to another carrier» were not read as orders that stop. The exception of the old invoices now covers how the invoice grew old (its approval, its payment system).
- **02:43, after the first answers of the two strong models.** Four faults of ours, none of the models: (1) «C1 and C2 stop ordering» was read as saying nothing of C1, and Claude's certificate was refused for it; (2) the size of each blow was still the model's: now it is the hard one of the library, the one with which the engine found the pair, and the moment of the second blow is of the code too (with the first; if the company gets through that, one month later, or two); (3) the cleaner's question said «a large customer leaves» where the engine had found one that goes bust without paying: that pair was false, so it went out and the cleaner was asked again to the three models. The old question and its answers are kept in `before/`; (4) the fewest days were looked for as if longer were always worse, and it is not (the restaurant ran out with 111 days and not with 130): now every length is played, and `least` is the fewest from which no longer one gets through.
- The three questions of Qwen of before are not counted: the plan's comparison is done again with these rules.
- A cause that is not fatal is shown to the blind reader with a length of 110 days, so that it does not give itself away.
- **02:50, after the first answers of the two strong models.** A third exception to the rules of the adversary, decided by the coordinator of the project: a minimum wage that the law raises, only when the pair has the wages in it (not a wage agreement, not a strike). Both models had proposed it for the cleaner, and the rule of common causes refused it. As it was decided after reading them, the table gives the two counts: with the rule as it was, and with the exception.
- **02:53, after the first blind reading** (`blind/first`). The two readers are not the same ruler: GPT believed 2 of the 10 causes of Claude, and Claude 9 of the 11 of GPT. So the table does not use that reading. Both read one list (`blind/all/list.txt`), without knowing who wrote what: every cause that was played, their own too, mixed with four things that did happen to somebody (with a public source, told without names) and eight that sound the same and are false, because the cause does not reach one of the two ends. A reader that says no to what happened is too hard, and one that says yes to what is false is too soft. In this list the length is written as «at least», which is what `least` means; in the first one it said «about».
- **02:53.** The turns were judged after the second question of the haulier and not after the third, nor on the cleaner: they were losing with both strong models. With Qwen the three questions were asked on both companies.
