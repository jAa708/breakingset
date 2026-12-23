# BreakingSet

A stress test for any company. It finds the smallest set of blows that would leave a company without cash, and the cheapest set of protections that prevents it.

[Try it]({{DEMO_URL}}) · [Three-minute video]({{VIDEO_URL}}) · [Code]({{CODE_URL}})

![The year in which two blows arrive together. The money left falls to zero on 31 March. Two dashed lines show the same year with only one of the blows: in both, the company gets through.](web/shots/05_two_blows.png)

*An invented truck company. It gets through every blow alone. When fuel gets 26% dearer and, a month later, its largest customer starts to pay 73 days late, cash lasts 89 days.*

## Try it in ten seconds

1. Open [the page]({{DEMO_URL}}). An example company is already there.
2. Press **Run 10,000 years**.
3. Press **What brings it down**, then **The cheapest protection**.

There is nothing to install and no account. The calculation runs in your browser and takes a few seconds. The page stores nothing about the company.

## The problem

Large banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room for a bad year. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) (measured in 2015).

The tools I found for smaller companies test one bad event at a time, or ask the owner to choose which events to combine. The owner has to guess the combination that matters. This one searches for it.

## One company, from start to end

**What goes in.** Costa Fría Transport has 18 people and 10 trucks, and sells €7,100 a day. A supermarket buys 30% of that and pays after 60 days. There is €86,500 in the bank and €30,000 of unused credit. For your own company you can use a form, a file, or your own words. What you do not know takes the typical figure of your sector and is marked as typical.

**What it does.** It lives the next 365 days ten thousand times and pays every bill on its day. Sales follow stretches that real businesses lived. Blows fall as often as surveys and statistics say, or, where there are none, by an assumption that is marked. Then it leaves luck out: it tries every blow alone and every pair, on their worst days, at a size seen one time in ten. If no pair is enough, it tries sets of three. Last, it tries protections on the same ten thousand years, with the same bad luck.

**What comes out.**

- Of 10,000 simulated years, the company gets through 9,536. Of those that run out of cash, 53 in every 100 needed no blow: weak sales were enough.
- With normal sales, no blow brings it down alone. 27 pairs do. The pair in the picture ends the cash on 31 March.
- **A first step** costs €580 in the first year: €229,000 more of credit, agreed with the bank before it is needed. 25 of the 27 pairs stop being enough, and 9,720 years get through. The catch is that it is a loan. What is used is paid back at 9% a year, the bank has to say yes, and it can change its mind.
- **To get through any two of these blows** without new credit from the bank, the cheapest plan it found costs €23,600 in the first year: a cash reserve and insurance for unpaid invoices. The catch is larger here. The reserve is €359,000 of borrowed money, paid back at €11,100 a month for three years, and that is not in the price.

«Runs out of cash» means that the company cannot pay its bills for ten days in a row. In real life an owner could still put in money, renegotiate or sell.

## How right it is

| The good | The bad |
|---|---|
| I gave a monthly version of the method the public accounts of 2,353 listed companies of the United States, outside finance, and nothing that came later. It ranked those that went bankrupt within a year better than months of cash and better than the Altman score: 0.78 against 0.71 and 0.72, where 0.5 is a coin and 1 is perfect. | A model trained on past bankruptcies does better: 0.82. |
| The number of blows says something real. Of the companies that needed no blow to run out of cash, 4.5% went bankrupt within a year. With one blow, 1.4%. With two, 0.25%. With more than two, 0.14%. | It does not predict bankruptcy. Of the companies already on course to run out, 95.5% did not go bankrupt within the year. Two blows and more than two cannot be told apart: there are too few cases. |
| Two programs written separately from the same text give the same cash, day by day, on 1,500 of 1,500 random companies. | The random blows did not improve the ranking (0.779 with them, 0.778 without). They answer another question: what would happen if. |
| Of the simulated years, 5.1% lose more than 30% of sales. In real bars and restaurants never seen before it was 6.2%. | The test on bankruptcies uses listed companies, yearly accounts and blow sizes that I assumed. It was not checked on small private companies, whose accounts are not public. |

It also missed one that I show on the page. InVivo Therapeutics looked safe and went bankrupt eleven months later. Tables, intervals and how to repeat each test: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## What the AI does, and what it may not do

The AI works with words, and code puts every number that you read. The one thing it proposes with a number is how hard and how long a new blow hits, and code keeps that inside the range of the listed blow it resembles.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks where each fact is in your text, in six languages | Give a figure. Code finds the quote and reads the number in it, or the field stays empty |
| Interviewer | Words one question | Choose it. The engine asks for the figure that moves your result most |
| Adversary | Proposes blows for your particular business | Say how often it happens, or count it in your result. The engine judges it, and it counts only if you accept it |
| Adviser | Writes the summary and the letters | Write a figure. It leaves a hole and code fills it |

On a sealed exam of 60 invented businesses, with one open model (Qwen4 35B), the reader got 92.5% of the facts right and 1.3% wrong. The same model, asked directly, got 80.6% right and 11.5% wrong. The page works without any AI: the form, the calculation and letters written by hand are always there. More in [docs/RESPONSIBLE_USE.md](docs/RESPONSIBLE_USE.md).

## How it is made

![Your words go to the reader, which is AI. Code checks each quote and reads each number. The engine runs in the browser with public data. The adversary and the adviser are AI too: they propose and write, the engine judges and code puts the figures.](docs/how-it-is-made.svg)

| Folder | What is in it |
|---|---|
| `engine/` | The daily calculation, in TypeScript. Rules in [ENGINE_SPEC.md](ENGINE_SPEC.md) |
| `engine-check/` | The same rules written again in Python, by another author who did not see the first |
| `core/` | Joins the engine with the data and searches for breaking sets and plans |
| `data/` | 15 blows, 15 protections, typical figures of 12 sectors, real sales. Every source: [docs/SOURCES.md](docs/SOURCES.md) |
| `ai/`, `api/` | The four jobs, and a small function that can offer a hosted model with daily limits |
| `web/` | The page, with plain modules and no packages |
| `evidence/` | The test against real bankruptcies, the study of real sales and the sealed exam |
| `model/` | Work on a small reader that would run in the browser. It is not connected yet |

How the engine and the search work, in two pages: [docs/METHOD.md](docs/METHOD.md). AI coding agents (Claude and Codex) wrote much of the code under my direction. [docs/EVIDENCE.md](docs/EVIDENCE.md) says how it was checked.

## Run it

You need Node 26. The second engine needs Python 3.11 and numpy. There are no packages to install for the page.

```
node web/build.ts                                      # makes web/dist, ready for any static host
node web/serve.ts 8130                                 # http://127.0.0.1:8130/
node core/tools/try.ts data/examples/transport.json    # the example above, as text
```

One command runs every test and writes the result in [docs/tests.txt](docs/tests.txt):

```
python -X utf8 docs/run_tests.py
```

Or one by one:

```
node engine/cli.ts --random 500 7                      # and with 8 and 9: the 1,500 random companies
node engine/cli.ts --random-stress 6 7                 # and with 8 and 9
node --test engine/tests/*.test.ts                     # 94 tests; two of them read the files above
node --test core/tests/*.test.ts                       # 28
node --test ai/tests/*.test.ts                         # 359
node --test api/tests/*.test.ts                        # 18
cd engine-check
python -X utf8 -m unittest discover -s tests -t .      # 106
python -X utf8 cli.py --compare ../engine/tests/cross/ts_7.json
```

## What already existed

The idea is old and good. Bank regulators call it a [reverse stress test](https://www.bis.org/basel_consolidated_guidelines/chapter/RMA/30.htm), and the British reporting regulator [encourages all companies to consider it](https://media.frc.org.uk/documents/Going_Concern_and_Viability_Statements.pdf). Safety engineers look for [minimal cut sets](https://arxiv.org/abs/1506.03555), which is the same search. On 23 December 2026, with AI agents, I went through the public pages of the 15 closest tools. These are the nearest:

- [Risk Sovereignty](https://github.com/yxt2050-oss/risk-sovereignty-build-week) puts a company through one bad future chosen by hand and says which of its lifelines fails first. It also keeps the AI away from the numbers.
- [reverse-stress-mas](https://github.com/Saimanisuper/reverse-stress-mas) searches for the smallest shock that breaks a bank and for the least costly repair. It is for banks.
- [Ergodic Insurance Limits](https://github.com/AlexFiliakov/Ergodic-Insurance-Limits) simulates thousands of lives of a manufacturer and finds the insurance that suits it best. Insurance is the only protection it chooses.
- [Whito](https://whito.co.uk/tools/business-resilience-assessment/) tries five blows, one at a time, and is free.
- [Float](https://floatapp.com/blog/quarterly-what-if-set-cash-management) forecasts cash from your accounting program, with scenarios. It is the better choice for following your cash week by week.

I did not find another one for ordinary companies that searches both for the smallest set of blows that breaks the company and for the cheapest set of protections that prevents it. The paid tools were not used, only their pages, so one may exist.

## Limits

- It is a simulation of one year. It is not a forecast and not financial advice, and it does not rate companies that exist.
- «Cheapest» means among these 15 protections, at prices of the United States and the United Kingdom, and by a search that does not try every plan.
- Three of the 15 blows have a frequency that is an assumption, and 16 of the 26 links between blows are assumptions too. The page says which. You can change how often a blow happens and how hard it hits.
- Taxes and goods bought long before they are sold are not separate payments yet. A company with large ones looks better here than it is.
- Years like 2020 are not among the ten thousand.
- 70% of the real sales come from bars and restaurants in Texas, and count their drinks, not their food.

## Licence

The code is under the [MIT licence](docs/LICENSE.txt), © 2026 Juan David Sabogal. The figures in `data/` come from public sources, linked one by one, and each keeps the terms of its source. The fonts, B612 and Sofia Sans, are under the SIL Open Font License ([B612](web/fonts/OFL-B612.txt), [Sofia Sans](web/fonts/OFL-SofiaSans.txt)). The example companies are invented.
