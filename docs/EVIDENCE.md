# What was tested, what came out and how to repeat it

Three tests. The rules of each one were written before its answer was known, and the results are shown as they came out.

| Test | Question | Short answer |
|---|---|---|
| [1. Real bankruptcies](#1-real-bankruptcies) | Do companies that look weak here really go bankrupt more often? | Yes. Better than two simple rules, worse than a model trained on past bankruptcies |
| [2. Two engines](#2-two-engines) | Does the program do what its rules say? | 1,500 of 1,500 random companies give the same daily cash |
| [3. The reader's exam](#3-the-readers-exam) | Does the AI read a company correctly? | 92.5% of the facts right, 1.3% wrong. The same model alone: 80.6% and 11.5% |

A shorter check on the simulated sales is [at the end](#the-simulated-sales).

## 1. Real bankruptcies

**What was compared.** 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets. 107 of them went bankrupt within twelve months of publishing. The settings were fixed on the accounts of 2017, 2018, 2019 and 2021. The test ran once, on those of 2022, 2023 and 2024. Only figures that were already public were used, with one exception. The history by quarters, which says how much a company's sales move, takes the last figure filed for each quarter, and some were corrected later.

**What was tested is not the daily engine of the page.** Yearly accounts do not say who the customers are or when they pay. The test therefore uses a monthly version of the method, written for what those accounts do say: cash, monthly loss, debt that falls due, and trend. It has seven blows, and their sizes and frequencies are assumptions. The code is [motor.py](../evidence/failures/scripts/motor.py).

**Ranking.** Take one company that went bankrupt and one that did not. How often does each rule point at the right one? 0.5 is a coin and 1 is perfect.

| Rule | Result | 95% interval |
|---|---|---|
| Months of cash at the current loss | 0.71 | 0.67 to 0.75 |
| Altman score | 0.72 | 0.67 to 0.75 |
| The same figures in one average year, with no chance at all | 0.76 | 0.73 to 0.80 |
| **This method** | **0.78** | 0.75 to 0.81 |
| This method without random blows | 0.78 | 0.75 to 0.81 |
| A regression trained on past bankruptcies | 0.82 | 0.77 to 0.85 |

The advantage over the two simple rules is 0.07 and 0.06, and both intervals stay above zero. Most of it is there with one average year: what works is putting cash, monthly loss, debt and trend in one account. Among companies with sales of one million dollars or more the figures are 0.82 for this method, 0.74 for months of cash and 0.75 for the Altman score.

**Number of blows.** For each company, how many severe blows does it take to run out of cash, and how many of those companies went bankrupt within a year?

| Blows needed | 2022 to 2024 | 95% interval | 2017 to 2021 |
|---|---|---|---|
| None: already on course to run out | 89 of 1,984 = 4.5% | 3.7% to 5.5% | 3.2% |
| One | 14 of 1,010 = 1.4% | 0.8% to 2.3% | 1.1% |
| Two together | 1 of 393 = 0.25% | 0.04% to 1.4% | 0.36% |
| More than two | 3 of 2,180 = 0.14% | 0.05% to 0.4% | 0.23% |

This table was planned as a description. I moved it to the front after seeing it, so read it as a lead that two periods support, and not as the main result.

**The bad news.**

- The regression does better, and it finds more of the bankruptcies in the riskiest tenth: 45% against 25%.
- The share of simulated years says nothing about how likely a bankruptcy is. Among the companies where the simulation said 98%, 4.8% went bankrupt.
- 95.5% of the companies already on course to run out of cash did not go bankrupt within a year. Listed companies raise money, cut costs or sell assets.
- Two blows and more than two cannot be told apart. There are one and three bankruptcies in those groups.
- Random blows added nothing to the ranking: 0.779 with them and 0.778 without.
- Of the 107 bankruptcies, one was a company that needed two blows together. Public accounts do not name the largest customer, so that part of the idea cannot be checked with them.
- Small private companies, for whom the page is made, are not in this test.

**Two closed cases.** Tattooed Chef, frozen food, was on course to run out of cash with no blow at all, and ranked as riskier than 88% of the companies. It filed for bankruptcy 52 days after its accounts were public. InVivo Therapeutics, medical implants, looked safe: none of its simulated years ran out. Eight days after its accounts were public its decisive clinical trial failed, and it filed eleven months later. These cases were chosen by hand after the test. They illustrate and prove nothing.

**Repeat it.** All the tables are in [resultados.md](../evidence/failures/resultados.md) and the rules, written before any result, in [notas.md](../evidence/failures/notas.md). The scripts 01 to 12 in [evidence/failures/scripts](../evidence/failures/scripts) go in order. The first ones download about a gigabyte of public files from the United States regulator, so the data is not in the repository. Three more notes. The notes carry the time at which each rule was written, but the first commit of this folder is later than the test, so git does not prove the order. The table of scores by company is not published, because it holds companies that are alive. And the test refuses to run twice; this repeats it once the result is saved:

```
cd evidence/failures/scripts
python -X utf8 08_prueba.py --repetir-solo-lectura
python -X utf8 09_golpes.py
```

These two were run again on 23 December 2026 from the saved data, and they gave the same figures.

## 2. Two engines

**What was compared.** The rules were written first, in [ENGINE_SPEC.md](../ENGINE_SPEC.md). Two authors, each without seeing the other's code, wrote a program from that text: one in TypeScript, which is the one that runs in the page, and one in Python. Both get the same random companies and the same blows, and must give the same cash on every day.

| Random companies | Ran out of cash | Largest relative difference | Differences over one in a million |
|---|---|---|---|
| 500, seed 7 | 256 | 8e-15 | 0 |
| 500, seed 8 | 259 | 2e-14 | 0 |
| 500, seed 9 | 251 | 2e-14 | 0 |

The searches are compared too, on 18 more companies with 200 years each: which years run out, why, and which single blows, pairs and sets of three break the company. They agree.

**What it does not prove.** That the rules describe your company well. It proves that the program follows them.

**Repeat it**, from the root. Then the same with 8 and 9 in place of 7.

```
node engine/cli.ts --random 500 7
node engine/cli.ts --random-stress 6 7
cd engine-check
python -X utf8 cli.py --compare ../engine/tests/cross/ts_7.json
python -X utf8 cli.py --compare-stress ../engine/tests/cross/ts_stress_7.json
```

## 3. The reader's exam

**What was compared.** 60 invented businesses told in messy words, in 12 sectors and six languages. 20 have a table, 15 contradict themselves and 15 leave out something important. An author from another family of models wrote them without seeing the reader's instructions. The files were sealed with their hashes ([ai-exam-SEAL.txt](../ai-exam-SEAL.txt)) before the reader was adjusted. The reader was then frozen, and the exam ran once. Both rows use the same open model, Qwen4 35B.

| | Right | Wrong | Present, but not said by the owner | Contradictions noticed |
|---|---|---|---|---|
| **The reader** (the model marks, code checks every quote and number) | 596 of 644 = 92.5% | 8 of 629 = 1.3% | 25 of 629 = 4.0% | 15 of 15 |
| The same model, asked directly for the same form | 519 of 644 = 80.6% | 81 of 705 = 11.5% | 105 of 705 = 14.9% | 8 of 15 |

By language:

| Facts right | English | Spanish | German | Hindi | French | Portuguese |
|---|---|---|---|---|---|---|
| The reader | 96.8% | 95.9% | 88.2% | 87.5% | 87.3% | 85.1% |
| The same model alone | 81.3% | 80.3% | 81.6% | 76.4% | 72.7% | 88.1% |

**The bad news.** In Portuguese the model alone found more facts than the reader. Each language other than English and Spanish has only six businesses, so those columns are rough. The exam covers one model and one of the four jobs. The adversary, the adviser and the interviewer have tests on what they may not do, and no exam on how well they do it.

**Repeat it.** The first command checks the seal. The other two grade the saved answers. On Windows, clone with `git clone -c core.autocrlf=false`: Git changes the ends of the lines otherwise, and then the seal does not match.

```
cd evidence/reader-exam
python -X utf8 exam/check.py
python -X utf8 exam/grade.py --out answers/ours
python -X utf8 exam/grade.py --out answers/direct
```

## The simulated sales

How often does a business lose more than 30% of its sales in a year? This was checked on 3,390 bars and restaurants of Texas that the library had never seen, in years it had never seen either. Their figure counts drinks and cover charge, not food.

| | Years down more than 30% |
|---|---|
| Real businesses | 6.2% |
| Simulated years | 5.1% |
| A formula with 12 numbers | 5.8% |
| Assuming that next year repeats this one | 0% |

The simulated years are a little kinder than reality, and the formula comes nearer on this measure. Real stretches were kept because over all the months they missed by less. This is not a forecast. The library that the page uses adds listed companies of Taiwan, car services of New York and liquor stores of Oregon, and takes the 400 nearest stretches where this check took 200 ([data/README.md](../data/README.md)). The study is in [evidence/sales](../evidence/sales/resultados.md). Its source files are not, because they hold addresses and names of businesses.
