# BreakingSet

A stress test for any company. It looks for the smallest set of blows that would leave a company without cash, and for the cheapest help it can find. A prototype, for owners and their accountants.

[Try it](https://jaa708.github.io/breakingset/) · [Video, under three minutes]({{VIDEO_URL}}) · [Code](https://github.com/jAa708/breakingset)

![With two blows in one year, cash runs out. With either of them alone, the company gets through.](web/shots/05_two_blows.png)

*An invented haulage company.*

## Try it in three clicks

1. Open [the page](https://jaa708.github.io/breakingset/).
2. Press **Run 10,000 years**.
3. Press **See the blows**, then **What would help**.

No account. It runs on your device and stores nothing about the company. A shared link or a printed report carries its figures.

## The problem

The largest banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) in 2015.

## Two invented companies, two answers

**A haulier.** 10 trucks, €105,000 in the bank. It gets through 95 of 100 simulated years, never ten days in a row without money, and in 91 it misses no payday. With steady sales no single blow is enough if costs are cut in time, and at least 34 pairs are. In the one that I chose, sales fall 34% and fuel gets dearer. On 29 June it cannot pay all its bills, and by 26 December €81,200 is missing.

- **What to ask for:** €176,000 more credit: it goes from 95 to 97 years of 100. It costs about €1,100 a year to have it, and about €13,000 of interest if it is used. 226 of the 228 years that it saves end owing €153,000 on average.
- **What it does not do:** 76 of those 228 still miss a payday, and 47 other years are lost. Counted as if agreed today; it takes about 45 days.

**A cleaning company.** It earns money. Its largest customer pays 47 days late, and two weeks later the bank cancels its credit line. Up to £63,100 is missing until 2 June. What it needs first is a bridge of about £70,000, agreed before, with another bank. The page writes the letter, in English or Spanish.

**This advice has not been tried on real companies.**

## How right it is

Of a company that went bankrupt within a year and one that did not, how many times in 100 does each rule point at the right one? A coin gets 50.

| | Mostly small or medium: 5,818 companies of Poland | United States: 5,567 yearly reports of 2,353 companies that file their accounts with the regulator (SEC) |
|---|---|---|
| **This engine** | **76** | **76** |
| Altman score (Z'', the version of 1995 for any sector) | 77 | 72 |
| Months that cash lasts at the pace it is lost | 74 | 71 |
| A formula trained on past bankruptcies | 80 | 82 |

- **It is a historical test of order.** It does not check dates, amounts, letters or advice. Most of those of the United States are listed, and about one in ten trades over the counter.
- **In small companies there is no clear difference** with the Altman score or with months of cash. Their accounts were worked back from ratios. Among the ones that get through an ordinary year, Altman does better: 69 against 63. In the United States the page does better than both. The plans were sealed before looking.
- **Neither set names customers or suppliers**, and few reports show a credit line. What the page says of them has not been tried.
- **It does not predict bankruptcy.** Of the companies of the United States already on course to run out of cash, 95.5% did not go bankrupt within the year.
- **No owner has tried it yet**, and no person has reviewed it.

More: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## Real companies

An AI read the public papers of [twelve real companies](evidence/real-cases/RESULTS.md) that ran into insolvency. Of the 26 events after their last accounts, the page plays 8, plays 7 only roughly and does not have 11. **What it lacks most is a lender that calls in its money or takes over: five of the twelve.** None was tried in the page beforehand.

Each of the 15 blows has [one well-known case](evidence/real-cases/known.json) beside it, with its source.

## How it was attacked before publishing

- **Two programs**, written from the same text by two AI agents, give the same cash, every day, in 3,600 of 3,600 random companies.
- **Fifteen AI reviewers, in new conversations,** left 563 findings.
- **One of them,** in the role of a bank's loan officer, found a letter that asked for €206,000 for a year in which, even with that money, the company still ran out. Now [a test](ai/tests/letters.test.ts) plays the year of the letter again.

More: [evidence/reviews](evidence/reviews/README.md).

## What the AI does, and what it may not do

The engine gives every result and chooses each question, and the letters are fixed texts. The AI has three jobs, and the page works without it.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks in your words, in six languages, where each fact is. Code reads the number | Be used before you check each line. It never supposes who buys and who sells: it asks |
| One cause | Says which one thing would bring two blows of a pair that the engine found | Give a day or a figure: the engine finds from how many days it is enough. Or count unless you accept |
| Adversary | Proposes blows for one business that the list does not have | Set how often they come, or count unless you accept |

**A small open model, Qwen3-0.6B, that I trained reads inside the browser**, so your words never leave the computer. It is 309 MB, downloaded only if you ask. Where it cannot run, a recorded reading is shown.

A sealed exam: 60 invented businesses in six languages, with 644 facts.

| | Right | Wrong value | Missed | Also wrote, not said by the owner |
|---|---|---|---|---|
| **The small model of the page** | 513 (79.7%) | 24 | 107 | 58 |
| A large open model, with my checks | 596 (92.5%) | 8 | 40 | 25 |
| The same large model, asked directly | 519 (80.6%) | 78 | 47 | 105 |

**One cause, two blows.** Claude Opus 5.6 and GPT-6.3 Astra, asked through my own plans, say which one thing would bring both. For the haulier, its food safety certificate is suspended, and the supermarket and the fruit cooperative stop buying. By the engine, 114 days empty the cash. The answer is recorded, and only partly documented.

**For your own company there is a library**, written beforehand by the same two models and played now on your company by the engine. In 23 of 48 companies made by program, that nobody had looked at, it finds at least one cause. It depends on the trade: 1 of 8 in retail, 7 of 8 in transport. Of 582 asked for, in 12 trades, they left 117 blank, my rules refused 12, 212 were not believed by both models when they read them blind, and 241 went in. Neither believed any of the 22 false ones mixed in, and neither saw your company. [All the answers](evidence/cause/RESULTS.md).

**The adversary** is Qwen4-35B-A3B. Its ideas are recorded too.

[More](docs/RESPONSIBLE_USE.md).

## How it is made

![How a company comes in, what the engine does and where the AI works.](docs/how-it-is-made.svg)

`engine/` calculates, `engine-check/` is the second program, `core/` searches, `ai/` holds the three jobs, `api/` an optional hosted model, `web/` the page and `model/` the training.

More: [the method](docs/METHOD.md) and [the sources](docs/SOURCES.md) of each figure. AI coding agents (Claude and Codex) wrote much of the code under my direction.

## Run it

You need Node 26, and Python 3.11 with numpy and pandas.

```
node web/build.ts                                     # makes web/dist
node web/serve.ts 8130                                # http://127.0.0.1:8130/
node core/tools/try.ts data/examples/transport.json   # the haulier
python -X utf8 docs/run_tests.py                      # tests: 25 minutes
python -X utf8 docs/run_tests.py --page               # and the page, with Playwright and Chrome: an hour
node --test "evidence/reviews/repro/[0-9]*.mjs"       # the 50 scripts of a blind review
```

The published page is `CODE_URL=https://github.com/jAa708/breakingset SITE_URL=https://jaa708.github.io/breakingset/ node web/build.ts`.

## What already existed

Bank regulators call this a [reverse stress test](https://www.bis.org/basel_consolidated_guidelines/chapter/RMA/30.htm), and safety engineers look for [minimal cut sets](https://arxiv.org/abs/1506.03555). The closest tools, from their public pages:

| Tool | For whom | How the blows are chosen | Does it look for the remedy? |
|---|---|---|---|
| [Risk Sovereignty](https://github.com/yxt2050-oss/risk-sovereignty-build-week) | companies and households | by hand, from presets or your history, all in one bad future | gives advice in stages |
| [Whito](https://whito.co.uk/tools/business-resilience-assessment/) | businesses in the United Kingdom | five, one at a time | no |
| [reverse-stress-mas](https://github.com/Saimanisuper/reverse-stress-mas) | banks | searched: the smallest shock | searches the least costly repair |
| **BreakingSet** | companies | searched: single blows, pairs and sets of three | searches by price, among 15 protections |

I did not find another one for ordinary companies that does both searches.

## Limits

One year, not a forecast and not financial advice. It is a search and not a proof: other dates could break a company that gets through. How much sales go up and down comes from real firms, seven in ten of them places in Texas that serve drinks, mostly bars and restaurants. Three of the 15 blows have a frequency that is an assumption, and most prices come from the United States and the United Kingdom. Growth, the quarterly payment of VAT and a lender that calls in its loan are not simulated.

## Licence

Code under the [MIT licence](LICENSE), © 2026 Juan David Sabogal. The figures in `data/` come from public sources and keep their terms. The companies of Poland are the set of [S. Tomczak](https://archive.ics.uci.edu/dataset/365/polish+companies+bankruptcy+data), CC BY 4.0. The small model starts from Qwen3-0.6B (Apache-2.0) and runs with transformers.js (Apache-2.0) and ONNX Runtime Web (MIT): [their licences](model/src/lib/LICENSES.txt). Fonts: [B612](web/fonts/OFL-B612.txt) and [Sofia Sans](web/fonts/OFL-SofiaSans.txt), SIL Open Font License.
