# BreakingSet

A stress test for any company. It looks for the smallest set of blows that would leave a company without cash, and for the cheapest help it can find. It is a prototype, for owners and their accountants.

[Try it](https://jaa708.github.io/breakingset/) · [Video, under three minutes]({{VIDEO_URL}}) · [Code](https://github.com/jAa708/breakingset)

![With two blows in one year, cash runs out. With either of them alone, the company gets through.](web/shots/05_two_blows.png)

*An invented haulage company.*

## Try it in three clicks

1. Open [the page](https://jaa708.github.io/breakingset/).
2. Press **Run 10,000 years**.
3. Press **See the blows**, then **What would help**.

Nothing to install, no account. It runs on your device and stores nothing about the company. A shared link or a printed report carries its figures.

## The problem

Large banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) in 2015.

## Two companies, two answers

Both are invented. In yours, what you do not know takes a typical figure, marked.

**A haulier.** 18 people, 10 trucks, €105,000 in the bank. It gets through 95 of 100 simulated years, and in 91 it misses no payday. About half of the others need no blow: weak sales are enough. With steady sales no single blow is enough if costs are cut in time, and at least 34 pairs are. In the one that opens, sales fall 34% and fuel gets dearer. On 29 June it cannot pay all its bills. From 29 July it is ten days in a row without money, which is what the page calls running out of cash. By 26 December €81,200 is missing.

- **What to ask for:** €176,000 more credit. It costs about €1,100 a year to have it, at prices of the United States, and about €13,000 of interest if it is used. 226 of the 228 years that it saves end owing €153,000 on average.
- **What it does not do:** 76 of those 228 still miss a payday, and 47 other years are lost. Of the 34 pairs 7 stay, and 6 appear that had not been found before.
- **When:** counted as if agreed today. It takes about 45 days.

**A cleaning company.** 95 people, and it earns money. Its largest customer, a hospital group, pays 47 days late, and two weeks later the bank cancels its credit line. From 30 January it cannot pay, up to £63,100 is missing, and it has money again from 2 June. From March the owner is not paid. What it needs first is a bridge of about £70,000 for 123 days, agreed before, with another bank. The page writes the letter, in English or Spanish.

**This advice has not been tried on real companies.** An owner could also put in money, renegotiate or sell.

## How right it is

Of a company that went bankrupt within a year and one that did not, how many times in 100 does each rule point at the right one? A coin gets 50.

| | Mostly small or medium: 5,818 companies of Poland | Listed: 5,567 yearly reports of 2,353 companies of the United States |
|---|---|---|
| **This engine** | **76** | **76** |
| Altman score | 77 | 72 |
| Months that cash lasts at the pace it is lost | 74 | 71 |
| A formula trained on past bankruptcies | 80 | 82 |

- **It is a historical test of order.** It does not check dates, amounts, letters or advice.
- **In small companies there is no clear difference** with the Altman score or with months of cash. Their accounts were worked back from ratios. Among the ones that get through an ordinary year, Altman does better: 69 against 63. On listed ones the page does better than both. The plans were sealed before looking.
- **Neither set names customers or suppliers**, and few reports show a credit line. What the page says of them has not been tried.
- **It does not predict bankruptcy.** Of the listed companies already on course to run out of cash, 95.5% did not go bankrupt within the year.
- **No owner has tried it yet**, and no person has reviewed it.

More: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## How it was attacked before publishing

- **Two programs**, written apart from the same text, give the same cash, every day, in 3,600 of 3,600 random companies. Their searches were compared on 78 and agree.
- **Fifteen AI reviewers who knew nothing of the project** left 563 findings. Six of them scored it as judges of the contest, from 63 to 73 of 100, each one before its corrections.
- **One of them.** An AI in the role of a bank's loan officer found a letter that asked for €206,000 for a year in which, with them, the company still ran out. Now a letter can only tell a year that the money closes, and [a test](ai/tests/letters.test.ts) plays that year again.

More: [evidence/reviews](evidence/reviews/README.md).

## What the AI does, and what it may not do

The engine gives every result and chooses each question, and the letters are fixed texts with its figures. The AI has two jobs, and the page works without it.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks in your words, in six languages, where each fact is. Code reads the number | Be used before you check each line. It never supposes who buys and who sells: it asks |
| Adversary | Proposes blows for one business that the list does not have, with a size and days inside its range | Set how often they come, or count unless you accept |

**A small open model, Qwen3-0.6B, that I trained for this reads inside the browser**, so your words never leave the computer. It is 309 MB, downloaded only if you ask. Where it cannot run, a recorded reading is shown, as such.

A sealed exam: 60 invented businesses in six languages, with 644 facts.

| | Right | Missed | Wrong, of what it wrote | Not said by the owner |
|---|---|---|---|---|
| **The small model of the page** | 513 (79.7%) | 107 | 25 of 596 | 58 of 596 |
| A large open model, with my checks | 596 (92.5%) | 40 | 8 of 629 | 25 of 629 |
| The same large model, asked directly | 519 (80.6%) | 47 | 81 of 705 | 105 of 705 |

**The adversary is a large open model, and it does not run in the page.** Its ideas for the six examples are recorded, and the engine plays them live. For the haulier it proposed one linked idea with two effects: «The premises cannot be used for 45 days and, at the same time, the supermarket buys 70% less for 2 months.» The reason: a structural defect in the refrigerated loading bay. Alone, the company gets through. If fuel gets dearer too, cash runs out on 27 September. A credit line of €88,500 in all avoids that, and up to €4,610 is still missing on some days.

More: [docs/RESPONSIBLE_USE.md](docs/RESPONSIBLE_USE.md).

## How it is made

![How a company comes in, what the engine does and where the AI works.](docs/how-it-is-made.svg)

`engine/` is the daily calculation in TypeScript and `engine-check/` the same rules in Python. `core/` joins the engine with `data/` and searches. `ai/` and `api/` hold the two jobs and an optional hosted model with a budget. `web/` is the page. `model/` is how the small model was trained.

More: [the method](docs/METHOD.md) and [the sources](docs/SOURCES.md) of each figure. AI coding agents (Claude and Codex) wrote much of the code under my direction.

## Run it

You need Node 26, and Python 3.11 with numpy for the second engine.

```
node web/build.ts                                     # makes web/dist
node web/serve.ts 8130                                # http://127.0.0.1:8130/
node core/tools/try.ts data/examples/transport.json   # the haulier, as text
python -X utf8 docs/run_tests.py                      # every test, into docs/tests.txt
node --test "evidence/reviews/repro/[0-9]*.mjs"       # the 50 scripts of the second blind review
```

## What already existed

Bank regulators call this a [reverse stress test](https://www.bis.org/basel_consolidated_guidelines/chapter/RMA/30.htm), and safety engineers look for [minimal cut sets](https://arxiv.org/abs/1506.03555). The closest tools, from their public pages:

| Tool | For whom | How the blows are chosen | Does it look for the remedy? |
|---|---|---|---|
| [Risk Sovereignty](https://github.com/yxt2050-oss/risk-sovereignty-build-week) | companies and households | by hand, all in one bad future | gives advice in stages |
| [Whito](https://whito.co.uk/tools/business-resilience-assessment/) | small companies | five, one at a time | no |
| [reverse-stress-mas](https://github.com/Saimanisuper/reverse-stress-mas) | banks | searched: the smallest shock | searches the least costly repair |
| **BreakingSet** | companies | searched: single blows, pairs and sets of three | searches by price, among 15 protections |

I did not find another one for ordinary companies that does both searches.

## Limits

One year, not a forecast and not financial advice. It is a search and not a proof: other dates could break a company that gets through. How much sales go up and down comes from real firms, seven in ten of them bars and restaurants of Texas. Three of the 15 blows have a frequency that is an assumption, and most prices come from the United States and the United Kingdom. Growth and the quarterly payment of VAT are not simulated.

## Licence

Code under the [MIT licence](LICENSE), © 2026 Juan David Sabogal. The figures in `data/` come from public sources and keep their terms. Fonts: [B612](web/fonts/OFL-B612.txt) and [Sofia Sans](web/fonts/OFL-SofiaSans.txt), SIL Open Font License.
