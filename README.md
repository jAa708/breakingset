# BreakingSet

A stress test for any company. It looks for the smallest set of blows that would leave a company without cash, and for the cheapest way it can find to prevent it.

[Try it]({{DEMO_URL}}) · [Three-minute video]({{VIDEO_URL}}) · [Code]({{CODE_URL}})

![With two blows in one year, cash runs out on 29 July. With either of them alone, the company gets through.](web/shots/05_two_blows.png)

*An invented haulage company. It gets through each blow of the list alone, and not through these two in the same year.*

## Try it in ten seconds

1. Open [the page]({{DEMO_URL}}). An example company is already there.
2. Press **Run 10,000 years**.
3. Press **See the blows**, then **What would help**.

Nothing to install, no account. It runs in your browser in a few seconds and stores nothing about the company.

## The problem

Large banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) in 2015.

The tools I found for smaller companies test one bad event at a time, or ask the owner which ones to combine. This one searches for the combination.

## Two companies, two answers

Both are invented. For yours you can use words, a file or a form. What you do not know takes the typical figure of your trade, marked.

**A haulier.** 18 people, 10 trucks, €105,000 in the bank. It gets through 94 of 100 simulated years, between 86 and 96 when the blows come more or less often. In a year of normal sales it takes two blows to leave it without cash, and 30 pairs do. In the first of them sales fall 34% and fuel gets 26% dearer. Cash runs out on 29 July, up to €81,200 is missing, and it does not recover within the year.

- For €1,100 in the first year, a larger credit line leaves 9 of those 30 pairs.
- For €3,700, that line and longer terms with suppliers leave 7, the best it found up to that price.
- The catch: it is debt. Of the 226 years that come back with the larger line, 223 end owing the bank, €153,000 on average. The bank may say no, and it can cut the line later.

**A cleaning company.** 95 people, and it earns money. Its largest customer, a hospital group, pays 47 days late just when the bank cancels its credit line. It is short of up to £56,300 for 25 days, and then it recovers. First it needs a bridge of £62,000, from 1 March to 2 June, agreed before, and not a plan to pay every year. The page writes the letter that asks for it.

«Runs out of cash» means that it cannot pay its bills for ten days in a row. An owner could still put in money, renegotiate or sell.

## How right it is

I ran the page's own engine on 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance. 107 went bankrupt within a year. These are the figures of a second run, after correcting what the reviewers found. The first gave the same ones, rounded.

- **It ranks them better than two simple rules, and worse than a trained formula.** 0.77, against 0.71 for months of cash, 0.72 for the Altman score and 0.82 for a formula trained on past bankruptcies. 0.5 is a coin, 1 is perfect.
- **The number of blows says something.** Of the companies that ran out of cash with no blow, 4.5% went bankrupt. With one blow, 1.4%. With two or more, 0.2%. Sorting by months of cash alone gives 4.1, 1.3 and 0.6%.
- **It does not predict bankruptcy.** Of the companies already on course to run out of cash, 95.5% did not go bankrupt within the year. One average year ranks as well as the 10,000 random ones.
- **It was not tested on small private companies**, the ones it is for. Public accounts do not name customers or suppliers, so those blows could not be tried.
- **The simulated sales are a little kinder than reality.** 5.1% of the years fall more than 30%, against 6.2% in 3,390 real businesses never seen before.

More: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## How it was attacked before publishing

- **Two programs**, written apart from the same text, give the same cash, every day, in 3,600 of 3,600 random companies. Their searches were compared on 78 and agree.
- **Three AI readers who knew nothing of the project** left 133 findings on the first version. One saw that the test on bankruptcies had used another, simpler program. I ran it again with the real engine.
- **Two blind reviews of the code** by an AI of another family left 55 and 71 more. The worst of the second: the program cut wages knowing the rest of the year, hidden sheets of a spreadsheet reached the AI, and «more than three blows» was said of dates never tried. It came with 50 scripts: all failed then, and all pass now.

The reports are whole, with each answer: [evidence/reviews](evidence/reviews/README.md). No person has reviewed it yet.

## What the AI does, and what it may not do

The engine gives every result. The AI works with words, and the page works without it.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks where each fact is in your text, in six languages | Give a figure. Code reads the number in your words, or the field stays empty |
| Interviewer | Words a question | Choose it. The engine asks what moves your result most |
| Adversary | Proposes blows for your business that the list does not have | Set how often they come, pass the range of the list, or count unless you accept |
| Adviser | Writes the summary and a paragraph of each letter | Put in a figure of its own, an offer or a promise |

For the haulier it proposed this: «The premises cannot be used for 45 days and, at the same time, the supermarket buys 70% less for 2 months.» The reason: a structural defect in the refrigerated loading bay. The engine ran it. Alone, the company gets through. If the truck workshop fails too, cash runs out on 27 October: €28,000 short for 15 days, and then it recovers.

The public page has no model connected. For the examples it shows recorded answers of a large open model, says so, and the engine judges them live.

On a sealed exam of 60 invented businesses, with one open model, the reader got 92.5% of the facts right and 1.3% wrong. The same model asked directly got 80.6% and 11.5%. {{SMALL_READER}}A small model that I trained reads inside the browser, so nothing you write leaves the computer. It got 79.7% right and 4.2% wrong: a helper after the form.{{/SMALL_READER}} More: [docs/RESPONSIBLE_USE.md](docs/RESPONSIBLE_USE.md).

## How it is made

![The AI marks your words, proposes blows and writes. Code reads each number, runs the years and judges.](docs/how-it-is-made.svg)

`engine/` is the daily calculation in TypeScript and `engine-check/` the same rules in Python. `core/` joins the engine with `data/` and searches. `ai/` and `api/` hold the four jobs and an optional hosted model with a budget. `web/` is the page, with no packages. `evidence/` has every test and every review. `model/` is how a small reader for the browser was trained.

More: [the method](docs/METHOD.md) and [the sources](docs/SOURCES.md) of each figure. AI coding agents (Claude and Codex) wrote much of the code under my direction.

## Run it

You need Node 26, and Python 3.11 with numpy for the second engine.

```
node web/build.ts                                     # makes web/dist, ready for any static host
node web/serve.ts 8130                                # http://127.0.0.1:8130/
node core/tools/try.ts data/examples/transport.json   # the haulier, as text
python -X utf8 docs/run_tests.py                      # every test, into docs/tests.txt
node --test "evidence/reviews/repro/[0-9]*.mjs"       # the 50 scripts of the second blind review
```

## What already existed

Bank regulators call this a [reverse stress test](https://www.bis.org/basel_consolidated_guidelines/chapter/RMA/30.htm), and safety engineers look for [minimal cut sets](https://arxiv.org/abs/1506.03555). With AI agents I went through the public pages of the 15 closest tools. The nearest:

- [Risk Sovereignty](https://github.com/yxt2050-oss/risk-sovereignty-build-week) puts a company through one bad future chosen by hand and says which lifeline fails first.
- [reverse-stress-mas](https://github.com/Saimanisuper/reverse-stress-mas) searches for the smallest shock and the least costly repair, for banks.
- [Float](https://floatapp.com/blog/quarterly-what-if-set-cash-management) forecasts cash from your accounting program, and is better for the week by week.

I did not find another one for ordinary companies that searches both the smallest set of blows that leaves the company without cash and the cheapest set of protections that prevents it. The paid ones were not used, only read about.

## Limits

One year, not a forecast and not financial advice. Years like 2020 are off unless you switch them on. Three of the 15 blows have a frequency that is an assumption, and the page says which. Most prices of protections come from the United States and the United Kingdom.

## Licence

Code under the [MIT licence](LICENSE), © 2026 Juan David Sabogal. The figures in `data/` come from public sources and keep their terms. Fonts: [B612](web/fonts/OFL-B612.txt) and [Sofia Sans](web/fonts/OFL-SofiaSans.txt), SIL Open Font License.
