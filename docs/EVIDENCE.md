# What was tested, what came out and how to repeat it

**What it is good for.** To see which events would leave a company without cash, when, and what a measure would change.

**What it is not.** It does not say whether a company will go bankrupt. To rank companies by danger, the Altman score does as much with less. No owner has tried it yet, and no person has reviewed it.

| Test | Question | Short answer |
|---|---|---|
| [1. Real bankruptcies](#1-real-bankruptcies) | Do companies that look weak here go bankrupt more often? | Yes. In small and medium companies, no clear difference with the Altman score. In the listed ones of the United States it does better than that score. A formula trained on past bankruptcies does better in both |
| [2. Two engines](#2-two-engines) | Does the program do what its rules say? | The same cash every day in 3,600 of 3,600 random companies |
| [3. The reader's exam](#3-the-readers-exam) | Does the AI read a company correctly? | The small model of the page got 513 of 644 facts right and missed 107. A large one, 596 and 40 |
| [4. The reviews](#4-the-reviews) | What did others find? | 563 findings of fifteen AI reviewers, and what was changed |
| [5. The simulated sales](#5-the-simulated-sales) | Do sales move like real ones? | A little kinder than reality |
| [6. One cause, two blows](#6-one-cause-two-blows) | Can a strong AI say what would bring two blows at once? | Sometimes. Of 582 causes asked for in 12 trades, 241 were believed by two blind AI readers, and those are the library that is played on your company |
| [7. Real companies](#7-real-companies) | What do the papers of companies that ran into insolvency say came before? | Of 26 events in twelve companies, the page plays 8, plays 7 only roughly and does not have 11 |

[tests.txt](tests.txt) is the record of the last run of every automatic test. `python -X utf8 docs/run_tests.py --page` writes it again.

## 1. Real bankruptcies

Two tests, each with its plan committed before looking: small companies first, because the page is for them. **Both are historical tests of order. They do not check dates, amounts, letters or advice.**

**How to read the tables.** Take one company that went bankrupt and one that did not. How often does each rule point at the right one? 0.5 is a coin and 1 is perfect. Months of cash and the Altman score need no training. The Altman score is the Z'' of 1995, the version for companies of any sector. The formula learned from other bankruptcies than the ones it is tried on. All of them read the same figures.

### Small and medium companies

**What was compared.** 5,818 companies of Poland, more than nine in ten of them small or medium, with accounts worked back from ratios. 403 of them were bankrupt a year later. It is a [public set](https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data) by S. Tomczak, with licence CC BY 4.0, that gives 64 ratios and not the accounts. Assets, sales, cash, results and debts were worked back from them. How the costs are split is typical of Poland and not theirs.

**How it was kept honest.** The [plan](../evidence/private-companies/PLAN.md) was sealed and committed at 13:30 of 23 December 2026, and at 13:34 with an amendment that changed the program to its last version, before any score existed. It was run once and joined to the outcomes once. The sentence for each possible result was written before, and a program chose this one:

> Between one that went bankrupt within a year and one that did not, it points at the right one 76 times in 100. That is more than counting how many months of bills it has in cash (61), but no advantage over counting for how many months cash lasts at the pace it is being lost (74) and the Altman score (77) could be shown. A formula trained on past bankruptcies gets 80.

| Rule | Result | 95% interval | This engine less that rule |
|---|---|---|---|
| Months of bills held in cash | 0.61 | 0.58 to 0.64 | +0.15, and the interval is above zero |
| Months that cash lasts at the pace it is lost | 0.74 | 0.71 to 0.77 | +0.02, no difference could be shown |
| Altman score | 0.77 | 0.74 to 0.79 | -0.01, no difference could be shown |
| **This engine, 10,000 random years** | **0.76** | 0.73 to 0.79 | |
| This engine, one average year | 0.73 | 0.70 to 0.77 | +0.03, and the interval is above zero |
| A formula trained on past bankruptcies | 0.80 | 0.77 to 0.83 | -0.04, and the interval is below zero |

**The number of blows.** 32.5% of the companies that needed none had gone bankrupt, 4.6% of those that needed one and 2.8% of those that needed two or more. These are shares of a set made with one bankrupt company in 14. In real life they are far fewer, and only the difference between groups means something. Months of cash, in groups of the same sizes, gives 33.7, 4.2 and 3.5%.

**The bad news.**

- There is no clear difference with the usual score, and no advantage over the simple rule of a finance director could be shown.
- Among the companies that get through an average year, the Altman score does better: 0.69 against 0.63. In small companies the program does not show that it sees more than «already running out of cash».
- The number of blows ranks worse than the share of years: 0.71. In small companies it should not be used to measure danger.
- The bankrupt companies are of 2000 to 2012 and the others of 2007 to 2013, so part of what every rule sees can be the years.
- The set has no names of customers or suppliers and no credit lines. **What the page is about was not tested**: which blows, which day, how much is missing and what to ask for.
- One table of the results was corrected after it was seen: the groups by months of cash, where ties had followed the order of the file. The ranking was not touched. The results say it.

### Listed companies

**What was compared.** 5,567 yearly accounts of 2,353 companies of the United States that file them with the regulator (SEC), outside finance, with 2 to 1,000 million dollars in assets. Most of them are listed on a stock exchange, and this page calls them listed for short. About one in ten is not, and trades over the counter: on the covers of 90 reports drawn at random, 80 named an exchange and 8 named none. They are the accounts of 2022, 2023 and 2024, as they were first published. 107 were followed by a bankruptcy filing within a year; in six of them, of a subsidiary only. A company can have up to three accounts, and the intervals are drawn by company.

**Three runs.** Nothing was fitted on bankruptcies. The [plan](../evidence/real-engine/REGISTRO.md) was sealed before any score was joined to an outcome. The order can be seen in the history of the repository. The plan is the commit of 07:01 of 23 December 2026, «Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome». The [first run](../evidence/real-engine/RESULTS_FIRST_RUN.md) gave 0.769. Then a blind review of the code found errors, and the [second run](../evidence/real-engine/RESULTS_SECOND_RUN.md) gave 0.768. Then the judges and the visitors found the last things to correct, and the third gave 0.764. Each one had its [own plan](../evidence/real-engine/THIRD_RUN.md) before. The second was a thousandth lower than the first, and that was not noise. Between the third and the other two no difference could be shown. The page shows the last one, and rounded it went from 0.77 to 0.76. The outcomes are the same, so the later runs are not new evidence. An earlier program had been tried on them too (see below).

| Rule | Result | 95% interval |
|---|---|---|
| Months that cash lasts at the pace it is lost | 0.71 | 0.67 to 0.75 |
| Altman score | 0.72 | 0.67 to 0.75 |
| **This engine, 10,000 random years** | **0.76** | 0.73 to 0.79 |
| This engine, one average year | 0.77 | 0.74 to 0.80 |
| A formula trained on past bankruptcies | 0.82 | 0.77 to 0.85 |

The lead over the two simple rules has intervals above zero. So has the lead of the trained formula over the engine. The lead over the Altman score needs the three years together: it is not seen in any single one.

**The number of blows.** How many blows does it take for each company to run out of cash, and how many of those companies went bankrupt within a year?

| Blows needed | Went bankrupt | 95% interval | Same sizes, by months of cash | 2017, 2018, 2019 and 2021 |
|---|---|---|---|---|
| None | 88 of 1,941 = 4.5% | 3.7% to 5.6% | 4.1% | 3.1% |
| One | 14 of 1,030 = 1.4% | 0.8% to 2.3% | 1.3% | 1.1% |
| Two or more | 5 of 2,596 = 0.2% | 0.1% to 0.5% | 0.6% | 0.3% |

Any rule that ranks well makes a slope like this one, so months of cash is beside it.

**The bad news.**

- The trained formula does better, and it finds more of the bankruptcies in the riskiest tenth: 45% against 22%.
- The share of simulated years is not a chance of bankruptcy. Where all the 10,000 years ran out, 4.3% went bankrupt.
- 95.5% of the companies already on course to run out of cash did not go bankrupt within a year. Listed companies raise money, cut costs or sell assets.
- Here the random years add nothing to the ranking. One average year does as well.
- One of the 107 needed exactly two blows. Public accounts do not name customers or suppliers, so the blows of a large customer or a key supplier could not be tried.

**Two closed cases, chosen by hand.** Tattooed Chef, frozen food, was in the riskiest tenth and filed for bankruptcy 48 days after its accounts were public, on 2 July 2023. The tables have 6 July, the day on which it told the regulator. InVivo Therapeutics, medical implants, was missed: it did not run out in any of the 10,000 years. Eight days after its accounts were public its decisive trial failed, and it filed eleven months later.

**The first program.** Before these tests there was another, with a simpler monthly program written for the accounts. It gave 0.78, and version 1 of the page showed that figure as its own. An AI reader in the role of an auditor pointed out that it was another program. Now the page shows the figure of its own engine, which is a little lower. The difference is too small to be shown with this test. The first test stays in [evidence/failures](../evidence/failures/resultados.md) as history.

**Repeat it.** Tables and limits: [Poland](../evidence/private-companies/RESULTS.md) and [listed companies](../evidence/real-engine/RESULTS.md), with their scripts beside them. The set of Poland is public and small. The accounts of the listed ones take about a gigabyte of public files of the United States regulator, which the first scripts of [evidence/failures](../evidence/failures/scripts) download. The scores of single companies are not published, because many of them are alive. What can be repeated at once is the check of how the figures become a company, and of the sentences:

```
cd evidence/private-companies/scripts
python -X utf8 -m unittest test_rebuild test_say
cd ../../real-engine/scripts
python -X utf8 -m unittest test_translate test_report
```

## 2. Two engines

**What was compared.** Two authors wrote a program from [ENGINE_SPEC.md](../ENGINE_SPEC.md), each without seeing the other's code. The one in TypeScript runs in the page. The one in Python only checks it. Both get the same companies and the same blows. The companies are random and new, made for this.

| Compared | How much | Result |
|---|---|---|
| One company and one year: cash, credit drawn and credit limit of every day | 3,600 companies | The same in all. The largest relative difference is 2e-13 |
| Companies with something at or past its limit | 12,000 | Both refuse the same ones |
| Random years: blows, day of running out, causes | 78 companies, 15,600 years | All the same |
| Search of what leaves the company without cash | 1,532 blows, 734 pairs, 1,599 sets of three | All the same, on the same dates |
| Plans: cost and years that get through | 92 plans of 18 companies | All the same |

To see that a mistake would be found, 95 rules of the Python program were broken on purpose, one at a time. Its tests noticed every one. The short comparison with the other program, alone, noticed 25 of the last 39.

**What it found after the reviews.** Two starting days that leave the same room were told apart by rounding. In one company the answer was «no size breaks it», when a delay of 178.5 days did. None of the five reviews had seen it. The rule is now 13.8 of [ENGINE_SPEC.md](../ENGINE_SPEC.md).

**What it does not prove.** That the rules describe your company well. It proves that both programs do what the rules say. And it cannot see a mistake in the rules, or in the rest of the program, where nearly all the findings of the second blind review were.

**Repeat it**, from the root. The full comparison is the seeds 211 to 216 with 600 companies each.

```
cd engine-check
python -X utf8 against.py --cases 600 --seed 211
```

## 3. The reader's exam

**What was compared.** 60 invented businesses told in messy words, in 12 sectors and six languages. 20 have a table, 15 contradict themselves and 15 leave out something important. An author from another family of models wrote them without seeing the reader's instructions. The files were [sealed](../ai-exam-SEAL.txt) before the reader was adjusted. The reader was then frozen, and the exam ran once. The first two rows use the same open model, Qwen4-35B-A3B, called Qwen4 35B in the page.

Two denominators: the 644 facts that the owners said, and the facts that each reader wrote. Of the 644, each one is right, has a wrong value or was missed. The small reader has 513, 24 and 107, the large one with the checks 596, 8 and 40, and the same one alone 519, 78 and 47. The table counts as wrong also what was written where the owner contradicts himself: 1, 0 and 3 more.

| | Right, of the 644 said | Missed, of the 644 | Wrong, of what it wrote | Not said by the owner, of what it wrote | Contradictions noticed |
|---|---|---|---|---|---|
| **The reader with a large model** (the model marks, code checks every quote and number) | 596 = 92.5% | 40 = 6.2% | 8 of 629 = 1.3% | 25 of 629 = 4.0% | 15 of 15 |
| The same model, asked directly for the same form | 519 = 80.6% | 47 = 7.3% | 81 of 705 = 11.5% | 105 of 705 = 14.9% | 8 of 15 |
| **The small reader of the browser**, another model | 513 = 79.7% | 107 = 16.6% | 25 of 596 = 4.2% | 58 of 596 = 9.7% | 11 of 15 |

| Facts right, by language | English | Spanish | German | Hindi | French | Portuguese |
|---|---|---|---|---|---|---|
| The reader | 96.8% | 95.9% | 88.2% | 87.5% | 87.3% | 85.1% |
| The same model alone | 81.3% | 80.3% | 81.6% | 76.4% | 72.7% | 88.1% |

**The small reader** is the one of the page. I trained it for this from an open model, Qwen3-0.6B. It runs inside the browser, so nothing you write leaves the computer. It weighs 309 MB and is downloaded only if you ask. It took the same exam once, by a plan committed before. The plan had fixed what each result would mean, and this one means a helper. «Use your company» opens on the short form, and the words have their own door beside it. The page always asks you for the trade and the total sales, which it often misses. By language: Spanish 86.9%, Portuguese 83.6%, French 81.8%, English 79.8%, Hindi 75.0% and German 67.1%. Short texts go worse. After the exam a step was added that lists every figure that it did not use, asks who buys and who sells instead of supposing it, and keeps the period that the sentence gives. On 815 amounts of texts kept aside it read the period of 799 right, asked for 16 and got none wrong.

**Added after the exam, and not measured by it.** An AI that tried the page as a judge wrote in one sentence the money in the bank and the size of the overdraft, and the reader took the first for credit already used. The model was not touched. The page now asks two things: the money in the bank, whenever the reader did not find it, and what a figure is, when the credit used is larger than its limit or no limit was read. A model of your own, connected by its address, does not pass through these questions.

**The bad news.** In Portuguese the model alone found more facts than the reader. Each language other than English and Spanish has only six businesses. The reader was tried with one large model. The exam covers one of the three jobs. The one cause has its own trial, in section 6. The adversary has tests on what it may not do, and no exam on how well it does it.

**Repeat it.** The first command checks the seal. The others grade the saved answers.

```
cd evidence/reader-exam
python -X utf8 exam/check.py
python -X utf8 exam/grade.py --out answers/ours
python -X utf8 exam/grade.py --out answers/direct
python -X utf8 exam/grade.py --out answers/browser
```

## 4. The reviews

All of them were made by AI. No person has reviewed the project yet.

Fifteen reviews left 563 findings: 133 of three readers, 55 and 71 of two blind reviews of the code, 16 and 21 of two judges, 109 of three visitors of the page, and then 21 and 17 of two other judges and 120 of three other visitors. The same fault can be in several.

**Three readers with no context** got version 1 and a role each. The stranger left 64 findings, the finance director 39 and the auditor 30. Three examples of what they changed:

- The auditor saw that the bankruptcy test belonged to another program. It was run again with the real one.
- The finance director worked out an importer by hand and found it €52,000 short in September, where the page saw €700,000 to spare. The program did not know stock that is paid months before it is sold. Now it does, and with the same assumptions it gives the same figure.
- The stranger would not borrow €360,000 «to keep it in a drawer». No plan does that now.

**Two blind reviews of the code**, by an AI of another family. The first, on version 1, left 55 findings, 32 of them serious. The second, on version 2, left 71, 50 of them serious. Each one was checked before changing anything and has its line in [core/REVIEW.md](../core/REVIEW.md), [ai/REVIEW.md](../ai/REVIEW.md), [web/REVIEW.md](../web/REVIEW.md) or [engine-check](../engine-check/README.md), with its test when there is one. Three of the second:

- When cash was short, the program cut wages knowing what would happen later in the year. A customer that left in May changed the cash of April. Now the cut is decided with what is known that day.
- Hidden sheets, rows and columns of a spreadsheet reached the AI. Now they are not read, the page counts them, and nothing goes to a model until you have seen the exact text.
- The page said that it would take «more than three blows», when it had not tried every date. Now every pair is tried on every combination of 37 days, and what is not found is said as such. The haulier went from 25 pairs to 34.

That review came with 50 scripts. All 50 failed on the version that it read. On this one 49 pass, and the other says that what it tested is no longer there:

```
node --test "evidence/reviews/repro/[0-9]*.mjs"
```

**Two judges with the rubric of the contest, and three visitors of the page.** The judges were AIs of the other family. One read what a judge sees in ten minutes and gave 73 of 100. The other ran everything and gave 66. Then an AI in the role of a judge used the page (63), and two more were the owner of a workshop on a phone and an accountant. Those figures are from before the corrections that they asked for. Three of the things they changed:

- The technical judge ran a wider search and found four pairs that the program had missed. It also saw that «30 pairs become 9» hid that some of the 9 had not been there before. Now the page says which stay, which go and which had not been found, and its four cases are a [test](../core/tests/version4.test.ts).
- It got a model to promise the machines of a company to a bank, inside a letter. Now no model writes in a letter.
- The accountant saw a haulier of ten trucks end a year with €1,920,000. Now no month sells more than 1.5 times its normal month.

**The same again, with five new ones.** Another judge in a hurry gave 63, another technical judge 70, and a judge who builds AI products 71. A baker wrote in Spanish, and a bank's loan officer worked out the sums by hand. Three of the things they changed:

- The loan officer found a letter that asked for €206,000 for a year in which, with them, the company still ran out. Now a letter for a credit line only tells a year that the money closes on every date tried and that came at least ten times in the 10,000. A [test](../ai/tests/letters.test.ts) plays that year again in four companies, and a [table](../ai/REVIEW.md) has the letter of each of the thirteen that were tried, or why there is none.
- The technical judge showed that 76 of the 228 years that the credit line saves still miss a payday. Now the two counts go together everywhere.
- The baker wrote that a café buys from her, and the page took the café for a supplier. Now it never supposes who buys and who sells.

**A last look.** Two more AIs, that had not written it, tried again the 29 gravest findings on page 5. 21 were gone and 8 were gone in part, and they found 4 new ones. The 4 new ones were corrected afterwards, and most of what was left of the 8. Two things stay. The small reader still reads some texts badly, and the page says so when it happens. And for the haulier the page shows no help without a debt.

**Version 6, on 25 December.** Three more AIs without context tried the page: one as an owner, one as a judge and one as an accountant. They are not among the fifteen nor in the 563, and their notes are not published. The judge's money in the bank had been read as credit already used, and now the page asks. The accountant found three faults that matter:

- Two bills sent to the same line: the second one erased the first. Now they add up. What cannot add up, such as two balances of one loan, is asked before anything runs.
- A letter told a bank as a fact a figure that nobody had given. Now it is a blank to fill, or it says «to be confirmed».
- A longer loan was offered without its interest. Now its whole cost is told. The rate comes out of the owner's figures, or it is one of ours and is called a guess.

The three are mended, and the last two have their tests, [letters](../ai/tests/letters.test.ts) and [loan](../ai/tests/loan.test.ts). The short form had room for one large customer, and now it takes two.

The reports are published whole in [evidence/reviews](../evidence/reviews/README.md), with tables that say where each answer is and what was not followed.

## 5. The simulated sales

How often does a business lose more than 30% of its sales in a year? This was checked on 3,390 places of Texas that serve drinks and that the library had never seen, in years it had never seen either.

| | Years down more than 30% |
|---|---|
| Real businesses | 6.2% |
| A formula with 12 numbers | 5.8% |
| Simulated years, with the limit that the page uses | 5.4% |
| Simulated years, without it | 5.1% |
| Assuming that next year repeats this one | 0% |

The page does not let a month sell more than 1.5 times its normal month. That limit was added after the exam, because of a year that nobody could believe and not because of these figures, and the exam was repeated with it. It brings the bad years closer to the real ones and makes the monthly error 3% larger.

The simulated years are a little kinder than reality, and the formula comes nearer on this measure. In the exam each business follows its 200 nearest stretches; the page uses 400. Real stretches were kept because over all the months they missed by less.

Seven in ten of the 35,914 stretches come from places of Texas with a permit for mixed drinks. They are mostly bars and restaurants, with some hotels and clubs, and their drinks are counted, not their food. The rest come from listed companies of Taiwan, car services of New York and liquor stores of Oregon. The study is in [evidence/sales](../evidence/sales/resultados.md), without names or addresses.

## 6. One cause, two blows

**What was asked.** The engine finds the pairs of blows that leave a company without cash. Which one thing would bring both? Three models got the same first question, once each, about four of the six examples: Claude Opus 5.6 and GPT-6.3 Astra, through my own plans, and the open Qwen4-35B-A3B on my computer, without thinking. The other two examples have no pair to ask about. The [plan](../evidence/cause/PLAN.md) was written before any model was asked, and what changed later is at its end with the hour.

**What was counted.** A cause counts if the engine finds that it is enough alone, from some number of days on, and if two blind AI readers believe it. They did not know who wrote it. They were asked if a thing like that happens in that trade, and if it would bring both blows for that long.

| Model, first question | Wrote | Refused by the rules | Played | Enough alone | And believed by both |
|---|---|---|---|---|---|
| Claude Opus 5.6 | 14 | 2 | 12 | 7 | **3** |
| GPT-6.3 Astra | 15 | 2 | 13 | 7 | **4** |
| Qwen4-35B-A3B | 16 | 12 | 4 | 2 | **0** |

Four companies and one answer to each question are too few to rank the models.

**Can the readers be trusted?** Their list also had four things that did happen to somebody, and eight that sound the same and are false. Both readers believed the four and none of the eight.

**Does it help to show the model what the engine said?** We saw no gain, so there is one question. It was tried on one company, with a second question to Claude and to GPT. The causes of that second question are not in the table above.

**What the page shows.** Five causes in three examples, recorded on 25 December 2026, each with its model and a public page about the link. For the haulier: its food safety certificate is suspended, and the supermarket and the fruit cooperative stop buying. From 114 days on, cash runs out on 27 October. It is partly documented. One food-safety scheme suspends a certificate for up to six months after a critical finding, but no haulier was found that it happened to. A public page shows that one thing can bring both blows. It does not prove the days of the engine.

**For the company of a visitor: a library, written beforehand.** Claude Opus 5.6 and GPT-6.3 Astra were asked by trade and by kind of pair, without any company in front, in the 12 trades of the page. The page fills in the names of your customers and suppliers, and the engine plays each cause now with your figures. It shows the ones that empty the cash alone.

| | Asked for | Left blank | Refused by the rules | Not believed by both | Believed by both, in the library |
|---|---|---|---|---|---|
| Claude Opus 5.6 | 291 | 47 | 5 | 126 | **113** |
| GPT-6.3 Astra | 291 | 70 | 7 | 86 | **128** |
| Both | 582 | 117 | 12 | 212 | **241** |

- **How many companies get something.** In 23 of 48 companies made by program, that nobody had looked at, the page finds at least one cause. In 10 more it finds only one that needs longer than the readers were asked about, and says so. The others get none, and the page says that too. They are not real companies, and of seven written by the reviewers of the project only 2 get one. It depends on the trade. In the 96 companies made by program, 1 of 8 gets one in retail and in professional services, and 7 of 8 in transport and in tourism.
- They were asked twice. After the first question few companies got a cause, because the kinds of pair with the bank had been left out. The second question had them, with a fourth exception to the rules: a bank that lends on invoices lends less when there are fewer. The other three are the audit of a certificate, a bank that lends nothing on old invoices, and a minimum wage that the law raises.
- The readers are the same two models, in new conversations, and they did not know who wrote what. 22 false causes were mixed in, four of them in both rounds, and neither model believed any. Of the 10 that did happen in the first round, Claude believed 10 and GPT 6. Of the 6 in the second, Claude 6 and GPT 5.
- So it is GPT that decides, and it is too hard: some good causes were lost. Claude alone believed 401 of the 453 that they read.
- 87 serve almost any company of their trade. The other 154 need one kind of company, such as a farm with hens, and are played only for one that says so. That is a match of words, and it can miss.
- 97 of the 241 have a public page about their link, and for 61 of them it is the same page, the one of the bank. The others say «not checked».
- No model looked at your company. That is why each cause ends in a question to you, with two buttons: it could happen here, or not here. It counts only with the first, and then as often as the rarer of its two blows comes by itself. That is an assumption, the page says so, and you can change it.

**The bad news.**

- The pair is of the engine, which had it before. What the model adds is a reason that somebody can check.
- The restaurant has no cause that both readers believed, and the page says so.
- The rule that lets a minimum wage through was decided after reading the answers. Without it Claude has 2 and GPT 3.
- The two readers are the same models that wrote most of the causes, and we wrote the eight false ones, that may be easy. Six invented companies.
- Nobody measured how often these causes come. They count in nothing until the owner says that they could happen there.

**Repeat it.** `node evidence/cause/count.ts` and `node evidence/cause/library/build.ts` make the tables from the answers, which are all [published](../evidence/cause/RESULTS.md).

## 7. Real companies

**Twelve that ran into insolvency**, ten closed and two reorganised: six small ones of the United Kingdom, and six of the United States drawn by lot. An AI read their public papers. What had they said in their last accounts, and what do their papers say came before the end? Ten have no name here, because some of these businesses go on under other owners.

- Four name several later events as the reason and two name one. In six, none was found in the papers that were read, and for four of those the papers of the court were not read.
- Of 26 events, the page plays 8, plays 7 only roughly and does not have 11.
- **What it lacks most is a lender that calls in its money or takes over: five of the twelve.** The list has that only roughly, for a credit line.
- The engine finds the six of the United States out of cash with no blow. It says the same of 1,853 of 5,460 reports of companies that did not fail.
- Twelve are not a sample, and none of them was tried in the page before it closed.

**A larger count, that is not ours.** 781 businesses that went bankrupt in the United States in 1994 were [asked why](https://web.archive.org/web/20121019084727id_/http://archive.sba.gov/ADVO/research/rs188tot.pdf), and 58% gave two or more reasons. They are their own reasons, only one in four could be reached, and it does not prove that one alone would have been survived.

**One well-known case beside each of the 15 blows.** Its [source](../evidence/real-cases/known.json) was opened again by an AI that had not written the sentence. It shows that the blow happens, and nothing about this page.

**One real haulier, from its published accounts.** We played KNP Logistics, closed in 2023. Whether a bad cyberattack alone leaves it without cash depends on how much of its credit was unused, about £6 to £8 million, and nobody published that. It shows what the page needs to be told, not that it would have warned anybody. So it is not in the page, and [its study](../evidence/real-cases/knp/RESULTS.md) is here.

More: [the results](../evidence/real-cases/RESULTS.md) and [how they were chosen](../evidence/real-cases/PLAN.md).
