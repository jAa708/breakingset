# BreakingSet

A stress test for any company. It finds the smallest set of blows that would leave a company without cash, and searches for the cheapest way to prevent it.

[Try it]({{DEMO_URL}}) · [Three-minute video]({{VIDEO_URL}}) · [Code]({{CODE_URL}})

![Two blows in one year: the money left falls to zero on 29 July and €81,200 is missing by December. With only one of them, the company gets through.](web/shots/05_two_blows.png)

*An invented haulage company. It gets through every blow of the list alone. When sales fall by a third and fuel gets dearer in the same year, its cash runs out on 29 July.*

## Try it in ten seconds

1. Open [the page]({{DEMO_URL}}). An example company is already there.
2. Press **Run 10,000 years**.
3. Press **See the blows**, then **What would help**.

There is nothing to install and no account. The calculation runs in your browser and takes a few seconds. The page stores nothing about the company.

## The problem

Large banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) in 2015.

The tools I found for smaller companies test one bad event at a time, or ask the owner which ones to combine. This one searches for the combination.

## Two companies, two answers

Both are invented. For your own you can use your words, a file or a form. What you do not know takes the typical figure of your sector and is marked.

**A haulier.** 18 people, 10 trucks, €105,000 in the bank. It gets through 94 of 100 simulated years, between 87 and 96 when the blows come more or less often. In a year of normal sales it takes two blows to leave it without cash, and 25 pairs do. In the first of them sales fall 34% and fuel gets 26% dearer. Cash runs out on 29 July, up to €81,200 is missing, and it does not recover within the year.

- For €710 in the first year, a larger credit line leaves 7 of those 25 pairs.
- For €2,400, an even larger line and a second person trained for the key job leave 5.
- The catch: it is debt. Of the 221 years that come back with the second plan, 218 end owing the bank, €153,000 on average. The bank may say no, and it can cut the line later.

**A cleaning company.** 95 people, and it earns money. Its largest customer, a hospital group, pays 47 days late just when the bank cancels its credit line. It is short of up to £56,300 for 25 days, and then it recovers. What it needs first is not a plan to pay every year. It is a bridge of £62,000, from 1 March to 2 June, agreed before.

«Runs out of cash» means that it cannot pay its bills for ten days in a row. An owner could still put in money, renegotiate or sell.

## How right it is

I ran the page's own engine on 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance. 107 went bankrupt within a year.

- **It ranks them better than two simple rules, and worse than a trained formula.** 0.77, against 0.71 for months of cash, 0.72 for the Altman score and 0.82 for a formula trained on past bankruptcies. 0.5 is a coin, 1 is perfect.
- **The number of blows says something.** Of the companies that ran out of cash with no blow, 4.5% went bankrupt. With one blow, 1.4%. With two or more, 0.2%. Sorting by months of cash alone gives 4.1, 1.3 and 0.6%.
- **It does not predict bankruptcy.** Of the companies already on course to run out of cash, 95.5% did not go bankrupt within the year. One average year ranks as well as the 10,000 random ones, which answer another question: what would happen if.
- **It was not tested on small private companies**, the ones it is for. Public accounts do not name customers or suppliers, so those blows could not be tried.
- **The simulated sales are a little kinder than reality.** 5.1% of the years fall more than 30%, against 6.2% in 3,390 real businesses never seen before.

Tables, intervals and commands: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## How it was attacked before publishing

- **Two engines.** Two programs written apart from the same text give the same cash, every day, in 3,000 of 3,000 random companies.
- **Three AI readers who knew nothing of the project**, in the roles of a stranger, a finance director and an auditor, left 133 findings on the first version. The auditor saw that the test on bankruptcies had used another, simpler program. I ran it again with the real engine, once, with the plan committed before.
- **A blind review of the code** by an AI of another family left 55 more. Each one was checked before changing anything.

The four reports are whole, with where each answer is: [evidence/reviews](evidence/reviews/README.md). No person has reviewed it in those roles yet.

## What the AI does, and what it may not do

The engine gives every result. The AI works with words, and the page works without it.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks where each fact is in your text, in six languages | Give a figure. Code reads the number in your words, or the field stays empty |
| Interviewer | Words a question | Choose it. The engine asks what moves your result most |
| Adversary | Proposes blows for your business that the list does not have | Set how often they come, pass the range of the list, or count unless you accept |
| Adviser | Writes the summary and a paragraph of each letter | Put in a figure of its own, an offer or a promise |

For the haulier it proposed this: a new rule on refrigerant gases stops the truck workshop servicing the cooling units until its technicians are certified, and sales fall at the same time. The engine ran it, and the cash ends on 29 June.

On a sealed exam of 60 invented businesses, with one open model, the reader got 92.5% of the facts right and 1.3% wrong. The same model asked directly got 80.6% and 11.5%. More: [docs/RESPONSIBLE_USE.md](docs/RESPONSIBLE_USE.md).

## How it is made

![The AI marks your words, proposes blows and writes. Code reads each number, runs the years and judges.](docs/how-it-is-made.svg)

`engine/` is the daily calculation in TypeScript and `engine-check/` the same rules in Python. `core/` joins the engine with `data/` and searches. `ai/` and `api/` hold the four jobs and an optional hosted model with a budget. `web/` is the page, with no packages. `evidence/` has every test and every review. `model/` is work on a small reader for the browser, not connected yet.

[docs/METHOD.md](docs/METHOD.md) explains the engine and the search, and [docs/SOURCES.md](docs/SOURCES.md) lists where each figure comes from. AI coding agents (Claude and Codex) wrote much of the code under my direction.

## Run it

You need Node 26, and Python 3.11 with numpy for the second engine.

```
node web/build.ts                                     # makes web/dist, ready for any static host
node web/serve.ts 8130                                # http://127.0.0.1:8130/
node core/tools/try.ts data/examples/transport.json   # the haulier, as text
python -X utf8 docs/run_tests.py                      # every test; writes docs/tests.txt
```

## What already existed

Bank regulators call this a [reverse stress test](https://www.bis.org/basel_consolidated_guidelines/chapter/RMA/30.htm), and safety engineers look for [minimal cut sets](https://arxiv.org/abs/1506.03555). With AI agents I went through the public pages of the 15 closest tools. The nearest:

- [Risk Sovereignty](https://github.com/yxt2050-oss/risk-sovereignty-build-week) puts a company through one bad future chosen by hand and says which lifeline fails first.
- [reverse-stress-mas](https://github.com/Saimanisuper/reverse-stress-mas) searches for the smallest shock and the least costly repair, for banks.
- [Ergodic Insurance Limits](https://github.com/AlexFiliakov/Ergodic-Insurance-Limits) simulates thousands of lives of a manufacturer to choose its insurance.
- [Float](https://floatapp.com/blog/quarterly-what-if-set-cash-management) forecasts cash from your accounting program. It is better for following your cash week by week.

I did not find another one for ordinary companies that searches both the smallest set of blows that leaves the company without cash and the cheapest set of protections that prevents it. The paid ones were not used, only read about.

## Limits

One year, not a forecast and not financial advice. Years like 2020 are off unless you switch them on. Three of the 15 blows have a frequency that is an assumption, and the page says which. Most prices of protections come from the United States and the United Kingdom.

## Licence

Code under the [MIT licence](LICENSE), © 2026 Juan David Sabogal. The figures in `data/` come from public sources and keep their terms. Fonts: [B612](web/fonts/OFL-B612.txt) and [Sofia Sans](web/fonts/OFL-SofiaSans.txt), SIL Open Font License.
