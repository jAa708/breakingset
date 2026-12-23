# What was tested, what came out and how to repeat it

| Test | Question | Short answer |
|---|---|---|
| [1. Real bankruptcies](#1-real-bankruptcies) | Do companies that look weak here go bankrupt more often? | Yes. Better than two simple rules, worse than a formula trained on past bankruptcies |
| [2. Two engines](#2-two-engines) | Does the program do what its rules say? | The same cash every day in 3,000 of 3,000 random companies |
| [3. The reader's exam](#3-the-readers-exam) | Does the AI read a company correctly? | 92.5% of the facts right, 1.3% wrong. The same model alone: 80.6% and 11.5% |
| [4. The reviews](#4-the-reviews) | What did others find? | 133 findings of three AI readers and 55 of a blind review of the code |
| [5. The simulated sales](#5-the-simulated-sales) | Do sales move like real ones? | A little kinder than reality |

[tests.txt](tests.txt) is the record of the last run of every automatic test. `python -X utf8 docs/run_tests.py --page` writes it again.

## 1. Real bankruptcies

**What was compared.** The program that visitors use was run on 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets. They are the accounts of 2022, 2023 and 2024, as they were first published. 107 were followed by a bankruptcy filing within a year; in six of them, of a subsidiary only.

**How it was kept honest.** Nothing was fitted on bankruptcies. The [plan](../evidence/real-engine/REGISTRO.md) was sealed before any score was joined to an outcome, and it was run once. The order can be seen in the history of the repository. The plan is the commit of 07:01 of 23 December 2026, «Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome». The results are the commit of 08:20. It is a second look at the same outcomes, because an earlier program had been tried on them (see below).

**Ranking.** Take one company that went bankrupt and one that did not. How often does each rule point at the right one? 0.5 is a coin and 1 is perfect.

| Rule | Result | 95% interval |
|---|---|---|
| Months of cash | 0.71 | 0.67 to 0.75 |
| Altman score | 0.72 | 0.67 to 0.75 |
| **This engine, 10,000 random years** | **0.77** | 0.74 to 0.80 |
| This engine, one average year | 0.77 | 0.74 to 0.80 |
| A formula trained on past bankruptcies | 0.82 | 0.77 to 0.85 |

The lead over the two simple rules has intervals above zero. So has the lead of the trained formula over the engine. The lead over the Altman score needs the three years together: it is not seen in any single one.

**Number of blows.** How many blows does it take for each company to run out of cash, and how many of those companies went bankrupt within a year?

| Blows needed | Went bankrupt | 95% interval | Same sizes, by months of cash | 2017, 2018, 2019 and 2021 |
|---|---|---|---|---|
| None | 88 of 1,940 = 4.5% | 3.7% to 5.6% | 4.1% | 3.1% |
| One | 14 of 1,026 = 1.4% | 0.8% to 2.3% | 1.3% | 1.1% |
| Two or more | 5 of 2,601 = 0.2% | 0.1% to 0.4% | 0.6% | 0.3% |

Any rule that ranks well makes a slope like this one, so months of cash is beside it.

**The bad news.**

- The trained formula does better, and it finds more of the bankruptcies in the riskiest tenth: 45% against 22%.
- The share of simulated years is not a chance of bankruptcy. Where all the 10,000 years ran out, 4.3% went bankrupt.
- 95.5% of the companies already on course to run out of cash did not go bankrupt within a year. Listed companies raise money, cut costs or sell assets.
- The random years add nothing to the ranking. One average year gives the same.
- One of the 107 needed exactly two blows. Public accounts do not name customers or suppliers, so the blows of a large customer or a key supplier could not be tried.
- Small private companies, for whom the page is made, are not in this test.

**Two closed cases, chosen by hand.** Tattooed Chef, frozen food, was in the riskiest tenth and filed for bankruptcy 52 days after its accounts were public. InVivo Therapeutics, medical implants, was missed: it ran out in 28 of 10,000 years. Eight days after its accounts were public its decisive trial failed, and it filed eleven months later.

**The first program.** Before this test there was another, with a simpler monthly program written for the accounts. It gave 0.78, and version 1 of the page showed that figure as its own. An AI reader in the role of an auditor pointed out that it was another program. Now the page shows the figure of its own engine, which is a little lower. The first test stays in [evidence/failures](../evidence/failures/resultados.md) as history.

**Repeat it.** Tables and limits: [RESULTS.md](../evidence/real-engine/RESULTS.md). The scripts 01 to 06 are in [evidence/real-engine/scripts](../evidence/real-engine/scripts). They need about a gigabyte of public files of the United States regulator, which the first scripts of [evidence/failures](../evidence/failures/scripts) download. The score of each company is not published, because most of them are alive. What can be repeated at once is the check of how accounts become a company:

```
cd evidence/real-engine/scripts
python -X utf8 -m unittest test_translate
```

## 2. Two engines

**What was compared.** Two authors wrote a program from [ENGINE_SPEC.md](../ENGINE_SPEC.md), each without seeing the other's code. The one in TypeScript runs in the page. The one in Python only checks it. Both get the same random companies and the same blows.

| Seed, 500 random companies each | Ran out of cash | Largest relative difference | Over one in a million |
|---|---|---|---|
| 7 | 256 | 8e-15 | 0 |
| 8 | 259 | 2e-14 | 0 |
| 9 | 251 | 2e-14 | 0 |
| 11 | 295 | 5e-14 | 0 |
| 12 | 293 | 9e-14 | 0 |
| 13 | 295 | 4e-14 | 0 |

Searches are compared too: the years, the causes, the smallest sets and the plans of 12 random companies, and the years of the six examples as the page runs them. They agree. What the rules still leave open is in [QUESTIONS.md](../engine-check/QUESTIONS.md).

To see that the comparison can find a mistake, 56 rules of the Python program were broken on purpose, one at a time. The comparison noticed all 56.

**What it does not prove.** That the rules describe your company well. It proves that the program follows them.

**Repeat it**, from the root, with the seeds of the table in place of 7.

```
node engine/cli.ts --random 500 7
cd engine-check
python -X utf8 cli.py --compare ../engine/tests/cross/ts_7.json
```

## 3. The reader's exam

**What was compared.** 60 invented businesses told in messy words, in 12 sectors and six languages. 20 have a table, 15 contradict themselves and 15 leave out something important. An author from another family of models wrote them without seeing the reader's instructions. The files were [sealed](../ai-exam-SEAL.txt) before the reader was adjusted. The reader was then frozen, and the exam ran once. Both rows use the same open model, Qwen4 35B.

| | Right | Wrong | Present, but not said by the owner | Contradictions noticed |
|---|---|---|---|---|
| **The reader** (the model marks, code checks every quote and number) | 596 of 644 = 92.5% | 8 of 629 = 1.3% | 25 of 629 = 4.0% | 15 of 15 |
| The same model, asked directly for the same form | 519 of 644 = 80.6% | 81 of 705 = 11.5% | 105 of 705 = 14.9% | 8 of 15 |

| Facts right, by language | English | Spanish | German | Hindi | French | Portuguese |
|---|---|---|---|---|---|---|
| The reader | 96.8% | 95.9% | 88.2% | 87.5% | 87.3% | 85.1% |
| The same model alone | 81.3% | 80.3% | 81.6% | 76.4% | 72.7% | 88.1% |

**The bad news.** In Portuguese the model alone found more facts than the reader. Each language other than English and Spanish has only six businesses. The exam covers one model and one of the four jobs. The other three have tests on what they may not do, and no exam on how well they do it.

**Repeat it.** The first command checks the seal. The other two grade the saved answers.

```
cd evidence/reader-exam
python -X utf8 exam/check.py
python -X utf8 exam/grade.py --out answers/ours
python -X utf8 exam/grade.py --out answers/direct
```

## 4. The reviews

All of them were made by AI. No person has read the project in these roles yet.

**Three readers with no context** got version 1 and a role each. The stranger left 64 findings, the finance director 39 and the auditor 30. Three examples of what they changed:

- The auditor saw that the bankruptcy test belonged to another program. It was run again with the real one.
- The finance director worked out an importer by hand and found it €52,000 short in September, where the page saw €700,000 to spare. The program did not know stock that is paid months before it is sold. Now it does, and with the same assumptions it gives the same figure.
- The stranger would not borrow €360,000 «to keep it in a drawer». No plan does that now.

**A blind review of the code**, by an AI of another family, left 55 findings, 32 of them serious. Each one was checked before changing anything and has its line in [core/REVIEW.md](../core/REVIEW.md), [ai/REVIEW.md](../ai/REVIEW.md) or [web/REVIEW.md](../web/REVIEW.md), with the test that covers it when there is one.

The four reports are published whole in [evidence/reviews](../evidence/reviews/README.md), with a table that says where each answer is and what was not followed.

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
