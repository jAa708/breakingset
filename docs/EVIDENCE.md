# What was tested, what came out and how to repeat it

| Test | Question | Short answer |
|---|---|---|
| [1. Real bankruptcies](#1-real-bankruptcies) | Do companies that look weak here go bankrupt more often? | Yes. Better than two simple rules, worse than a formula trained on past bankruptcies |
| [2. Two engines](#2-two-engines) | Does the program do what its rules say? | The same cash every day in 3,600 of 3,600 random companies |
| [3. The reader's exam](#3-the-readers-exam) | Does the AI read a company correctly? | 92.5% of the facts right, 1.3% wrong. The same model alone: 80.6% and 11.5%.{{SMALL_READER}} The small one of the browser: 79.7% and 4.2%{{/SMALL_READER}} |
| [4. The reviews](#4-the-reviews) | What did others find? | 133 findings of three AI readers, and 55 and 71 of two blind reviews of the code |
| [5. The simulated sales](#5-the-simulated-sales) | Do sales move like real ones? | A little kinder than reality |

[tests.txt](tests.txt) is the record of the last run of every automatic test. `python -X utf8 docs/run_tests.py --page` writes it again.

## 1. Real bankruptcies

**What was compared.** The program that visitors use was run on 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets. They are the accounts of 2022, 2023 and 2024, as they were first published. 107 were followed by a bankruptcy filing within a year; in six of them, of a subsidiary only.

**How it was kept honest.** Nothing was fitted on bankruptcies. The [plan](../evidence/real-engine/REGISTRO.md) was sealed before any score was joined to an outcome, and it was run once. The order can be seen in the history of the repository. The plan is the commit of 07:01 of 23 December 2026, «Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome». The results are the commit of 08:20.

**Two runs.** Later that day a blind review of the code found errors in the program. They were corrected and the test was run once more, word for word, with a [second plan](../evidence/real-engine/SECOND_RUN.md) committed at 10:38, before looking. The corrected program ranks a thousandth lower: 0.768 against 0.769. No sentence of this page changes, and the tables below are those of the second run. The [first one](../evidence/real-engine/RESULTS_FIRST_RUN.md) stays as it was published. The outcomes are the same, so the second run is not new evidence. It is the third look at them, because an earlier program had been tried on them too (see below).

**Ranking.** Take one company that went bankrupt and one that did not. How often does each rule point at the right one? 0.5 is a coin and 1 is perfect.

| Rule | Result | 95% interval |
|---|---|---|
| Months of cash | 0.71 | 0.67 to 0.75 |
| Altman score | 0.72 | 0.67 to 0.75 |
| **This engine, 10,000 random years** | **0.77** | 0.74 to 0.79 |
| This engine, one average year | 0.77 | 0.74 to 0.80 |
| A formula trained on past bankruptcies | 0.82 | 0.77 to 0.85 |

The lead over the two simple rules has intervals above zero. So has the lead of the trained formula over the engine. The lead over the Altman score needs the three years together: it is not seen in any single one.

**Number of blows.** How many blows does it take for each company to run out of cash, and how many of those companies went bankrupt within a year?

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
- The random years add nothing to the ranking. One average year gives the same.
- One of the 107 needed exactly two blows. Public accounts do not name customers or suppliers, so the blows of a large customer or a key supplier could not be tried.
- Small private companies, for whom the page is made, are not in this test.

**Two closed cases, chosen by hand.** Tattooed Chef, frozen food, was in the riskiest tenth and filed for bankruptcy 52 days after its accounts were public. InVivo Therapeutics, medical implants, was missed: it ran out in 28 of 10,000 years. Eight days after its accounts were public its decisive trial failed, and it filed eleven months later.

**The first program.** Before this test there was another, with a simpler monthly program written for the accounts. It gave 0.78, and version 1 of the page showed that figure as its own. An AI reader in the role of an auditor pointed out that it was another program. Now the page shows the figure of its own engine, which is a little lower. The difference is too small to be shown with this test. The first test stays in [evidence/failures](../evidence/failures/resultados.md) as history.

**Repeat it.** Tables and limits: [RESULTS.md](../evidence/real-engine/RESULTS.md). The scripts 01 to 07 are in [evidence/real-engine/scripts](../evidence/real-engine/scripts). They need about a gigabyte of public files of the United States regulator, which the first scripts of [evidence/failures](../evidence/failures/scripts) download. The score of each company is not published, because most of them are alive. What can be repeated at once is the check of how accounts become a company:

```
cd evidence/real-engine/scripts
python -X utf8 -m unittest test_translate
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

**What was compared.** 60 invented businesses told in messy words, in 12 sectors and six languages. 20 have a table, 15 contradict themselves and 15 leave out something important. An author from another family of models wrote them without seeing the reader's instructions. The files were [sealed](../ai-exam-SEAL.txt) before the reader was adjusted. The reader was then frozen, and the exam ran once. The first two rows use the same open model, Qwen4 35B.

| | Right | Wrong | Present, but not said by the owner | Contradictions noticed |
|---|---|---|---|---|
| **The reader** (the model marks, code checks every quote and number) | 596 of 644 = 92.5% | 8 of 629 = 1.3% | 25 of 629 = 4.0% | 15 of 15 |
| The same model, asked directly for the same form | 519 of 644 = 80.6% | 81 of 705 = 11.5% | 105 of 705 = 14.9% | 8 of 15 |
{{SMALL_READER}}| The small reader of the browser, another model | 513 of 644 = 79.7% | 25 of 596 = 4.2% | 58 of 596 = 9.7% | 11 of 15 |
{{/SMALL_READER}}
| Facts right, by language | English | Spanish | German | Hindi | French | Portuguese |
|---|---|---|---|---|---|---|
| The reader | 96.8% | 95.9% | 88.2% | 87.5% | 87.3% | 85.1% |
| The same model alone | 81.3% | 80.3% | 81.6% | 76.4% | 72.7% | 88.1% |

{{SMALL_READER}}**The small reader.** I trained a model of 0.6B that runs inside the browser, so that nothing you write leaves the computer. It weighs 309 MB and is downloaded only if you ask. It took the same exam once, by a plan committed before. The plan had fixed what each result would mean, and this one means a helper: the page offers it after the form, and asks you for the trade and the total sales, which it often misses. It is weakest in German, with 67.1% right.
{{/SMALL_READER}}
**The bad news.** In Portuguese the model alone found more facts than the reader. Each language other than English and Spanish has only six businesses. The reader was tried with one large model. The exam covers one of the four jobs. The other three have tests on what they may not do, and no exam on how well they do it.

**Repeat it.** The first command checks the seal. The others grade the saved answers.

```
cd evidence/reader-exam
python -X utf8 exam/check.py
python -X utf8 exam/grade.py --out answers/ours
python -X utf8 exam/grade.py --out answers/direct
{{SMALL_READER}}python -X utf8 exam/grade.py --out answers/browser
{{/SMALL_READER}}```

## 4. The reviews

All of them were made by AI. No person has reviewed the project yet.

**Three readers with no context** got version 1 and a role each. The stranger left 64 findings, the finance director 39 and the auditor 30. Three examples of what they changed:

- The auditor saw that the bankruptcy test belonged to another program. It was run again with the real one.
- The finance director worked out an importer by hand and found it €52,000 short in September, where the page saw €700,000 to spare. The program did not know stock that is paid months before it is sold. Now it does, and with the same assumptions it gives the same figure.
- The stranger would not borrow €360,000 «to keep it in a drawer». No plan does that now.

**Two blind reviews of the code**, by an AI of another family. The first, on version 1, left 55 findings, 32 of them serious. The second, on version 2, left 71, 50 of them serious. Each one was checked before changing anything and has its line in [core/REVIEW.md](../core/REVIEW.md), [ai/REVIEW.md](../ai/REVIEW.md), [web/REVIEW.md](../web/REVIEW.md) or [engine-check](../engine-check/README.md), with its test when there is one. Three of the second:

- When cash was short, the program cut wages knowing what would happen later in the year. A customer that left in May changed the cash of April. Now the cut is decided with what is known that day.
- Hidden sheets, rows and columns of a spreadsheet reached the AI. Now they are not read, the page counts them, and nothing goes to a model until you have seen the exact text.
- The page said that it would take «more than three blows», when it had not tried every date. Now the search looks around the worst days, and what it does not find is «none found on the dates tried». The haulier went from 25 pairs to 30.

That review came with 50 scripts. They failed on the version that it read and they pass on this one:

```
node --test "evidence/reviews/repro/[0-9]*.mjs"
```

The five reports are published whole in [evidence/reviews](../evidence/reviews/README.md), with a table that says where each answer is and what was not followed.

## 5. The simulated sales

How often does a business lose more than 30% of its sales in a year? This was checked on 3,390 bars and restaurants of Texas that the library had never seen, in years it had never seen either.

| | Years down more than 30% |
|---|---|
| Real businesses | 6.2% |
| A formula with 12 numbers | 5.8% |
| Simulated years | 5.1% |
| Assuming that next year repeats this one | 0% |

The simulated years are a little kinder than reality, and the formula comes nearer on this measure. Real stretches were kept because over all the months they missed by less.

Seven in ten of the 35,914 stretches come from bars and restaurants of Texas, and count their drinks, not their food. The rest come from listed companies of Taiwan, car services of New York and liquor stores of Oregon. The study is in [evidence/sales](../evidence/sales/resultados.md), without names or addresses.
