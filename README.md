# BreakingSet

A stress test for any company. It looks for the smallest set of blows that would leave a company without cash, and for the cheapest help it can find. It is a prototype, for owners and their accountants.

[Try it]({{DEMO_URL}}) · [Video, under three minutes]({{VIDEO_URL}}) · [Code]({{CODE_URL}})

![With two blows in one year, cash runs out. With either of them alone, the company gets through.](web/shots/05_two_blows.png)

*An invented haulage company.*

## Try it in ten seconds

1. Open [the page]({{DEMO_URL}}). An example company is already there.
2. Press **Run 10,000 years**.
3. Press **See the blows**, then **What would help**.

Nothing to install, no account. It runs on your device and stores nothing about the company. A shared link or a printed report carries its figures.

## The problem

Large banks go through a simulated crisis every year. In 2026 the Federal Reserve tested [32 of them against 708 billion dollars of losses](https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf). A small company has less room. In the United States, half of small businesses held [27 days of cash or less](https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days) in 2015.

## Two companies, two answers

Both are invented. For yours, use words, a file or a form. What you do not know takes a typical figure, marked.

**A haulier.** 18 people, 10 trucks, €105,000 in the bank. It gets through 95 of 100 simulated years, between 87 and 96 when blows are more or less frequent. About half of the others need no blow: weak sales are enough. With steady sales no single blow is enough, and at least 34 pairs are. In the first, sales fall 34% and fuel gets dearer. On 29 June it cannot pay all its bills. From 29 July it is ten days in a row without money, which is what the page calls running out of cash. By 26 December €81,200 is missing.

- **What to ask for:** €176,000 more credit. It costs about €1,100 a year to have it ready, at prices of the United States, and in the years it saves the company usually ends owing €153,000.
- **What it does:** it saves 228 years and loses 47. Of the 34 pairs 7 stay, and 6 new ones come with the larger line, because the bank can cut it.
- **When:** it is counted as if agreed today. It takes about 45 days.

**A cleaning company.** 95 people, and it earns money. Its largest customer, a hospital group, pays 47 days late, and two weeks later the bank cancels its credit line. From 30 January it cannot pay, up to £63,100 is missing, and it has money again from 2 June. Costs stay cut to the end of the year: the owner is not paid and £19,100 of tax is still owed. What it needs first is a bridge of £70,000 for 123 days, agreed before, with another bank. The page writes the letter, in English or Spanish.

In real life an owner could also put in money, renegotiate or sell.

## How right it is

Of a company that went bankrupt within a year and one that did not, how many times in 100 does each rule point at the right one? A coin gets 50.

| | Mostly small or medium: 5,818 of Poland | Listed: 2,353 of the United States |
|---|---|---|
| **This engine** | **76** | **76** |
| Altman score | 77 | 72 |
| Months that cash lasts at the pace it is lost | 74 | 71 |
| A formula trained on past bankruptcies | 80 | 82 |

- **In small companies it is a draw.** No advantage over the Altman score, or over months of cash, could be shown. Their accounts were worked back from ratios. On listed ones it does better than both. The plans were sealed before looking.
- **The page also says what a score does not:** which blows, which day, how much is missing and what to ask for. No test has checked that part. Neither set names customers or suppliers.
- **It does not predict bankruptcy.** Of the listed companies already on course to run out of cash, 95.5% did not go bankrupt within the year.
- **The simulated sales are a little kinder than reality.** 5.4% of the years fall more than 30%, against 6.2% in 3,390 real businesses never seen.
- **No owner has tried it yet**, and no person has reviewed it.

More: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## How it was attacked before publishing

- **Two programs**, written apart from the same text, give the same cash, every day, in 3,600 of 3,600 random companies. Their searches were compared on 78 and agree.
- **Ten AI reviewers who knew nothing of the project** left 405 findings. Three of them scored it as judges of the contest: 73, 66 and 63 of 100, before the last corrections.
- **The worst one.** The program cut wages knowing the rest of the year: a customer lost in May changed the cash of April. Now it is decided with what is known that day, and [a test](core/tests/version3.test.ts) checks every blow and every pair of the six examples.

The whole reports, with each answer: [evidence/reviews](evidence/reviews/README.md).

## What the AI does, and what it may not do

The engine gives every result, chooses each question and writes the letters. The AI has three jobs, and the page works without it.

| Job | It does | It may not |
|---|---|---|
| Reader | Marks in your words, in six languages, where each fact is | Give a figure. Code reads the number in your words, or the field stays empty |
| Adversary | Proposes blows for your business that the list does not have | Set how often they come, pass the range of the list, or count unless you accept |
| Paragraph | Suggests one paragraph for a letter that is already whole | Put it in the letter, know anything of your company, or promise |

For the haulier it proposed this, one linked idea with two effects: «The premises cannot be used for 45 days and, at the same time, the supermarket buys 70% less for 2 months.» The reason: a structural defect in the refrigerated loading bay. Alone, the company gets through. If fuel gets dearer too, cash runs out on 27 September. What answers it is a credit line of €88,500 in all.

**What the public page uses.** No large model is connected. {{SMALL_READER}}Your words are read by a small model that I trained and that runs inside the browser, so they never leave the computer. {{/SMALL_READER}}The examples show ideas of a large open model, marked as recorded, and the engine judges them live.

A sealed exam: 60 invented businesses with 644 facts.

| | Right | Missed | Wrong, of what it wrote | Not said by the owner |
|---|---|---|---|---|
| Large open model, with my checks | 596 (92.5%) | 40 | 8 of 629 | 25 of 629 |
| The same model, asked directly | 519 (80.6%) | 47 | 81 of 705 | 105 of 705 |
{{SMALL_READER}}| Small model, in the browser | 513 (79.7%) | 107 | 25 of 596 | 58 of 596 |
{{/SMALL_READER}}
More: [docs/RESPONSIBLE_USE.md](docs/RESPONSIBLE_USE.md).

## How it is made

![A form goes straight to the company. Words go through the AI, and code reads each number. Code runs the years and judges what the AI proposes.](docs/how-it-is-made.svg)

`engine/` is the daily calculation in TypeScript and `engine-check/` the same rules in Python. `core/` joins the engine with `data/` and searches. `ai/` and `api/` hold the three jobs and an optional hosted model with a budget. `web/` is the page. `model/` is how a small reader for the browser was trained.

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

One year, not a forecast and not financial advice. It is a search and not a proof: other dates could break a company that gets through. How much sales go up and down comes from real firms, seven in ten of them bars and restaurants of Texas. Three of the 15 blows have a frequency that is an assumption, and most prices come from the United States and the United Kingdom. The quarterly payment of VAT is not simulated.

## Licence

Code under the [MIT licence](LICENSE), © 2026 Juan David Sabogal. The figures in `data/` come from public sources and keep their terms. Fonts: [B612](web/fonts/OFL-B612.txt) and [Sofia Sans](web/fonts/OFL-SofiaSans.txt), SIL Open Font License.
