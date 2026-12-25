# Findings of the reviews that touch `ai/` and `api/`, 23-Dec-2026

Each one was run before changing anything, with the reviewer's own scripts, on this folder or on the reviewer's copy where the example had changed since (the table says which), and has a test now. The frozen reader was not touched.

| Id | Reproduced | What was done | Test |
|---|---|---|---|
| M03 insurance that was denied counts; sales taken for cash | yes: cover of 85 % and cash of 50,000 | `src/after-reader.ts`, a step after the reader: denied, planned or without a policy → out; a figure whose clause names another field → out; a minus sign → out; an old figure → marked. It can only take away or mark, and the page asks. Backups are no longer a policy | `after-reader`, `build-company` |
| M04 names in what is sent (our part) | yes: `COMPANY`, `CUSTOMER` and the name of the file and sheet | the adviser never sends names or words of the owner; letters send no fact at all; the adversary knows labels, the country, and words of closed lists for what each one is, sells and where from (`kinds.ts`); a file travels as `table.csv`. `whatIsSent()` gives the page the exact list. The function refuses names even if somebody sends them | `adviser`, `adversary`, `build-company`, `api` |
| M14 60 days become 6,060; invented commitments; a rise told for a fall | yes, the three | two facts side by side, or anything glued to one, are refused, and the text is read again with the figures in; «two dollars», «within a month» count as figures; in letters the request, figures and offers are only by hand and the model writes one marked paragraph; a story that says the opposite of its event is refused with its proposal, and what the engine ran is written by code | `adviser`, `adversary`, `api` |
| M15 a discount that the plan does not have (our part) | yes, on the reviewer's copy (plan 2 of the bookshop) | the offer needs `DISCOUNT` and `DISCOUNT_DAYS` together; new letter `invoice_finance` for the levels where a finance company advances the invoices. Still open in core: give `DISCOUNT_DAYS` = 10 only with level 1, and no `DISCOUNT` with the others | `adviser` |
| M29 two referees | yes, on the reviewer's copy (seller 149, knitwear 89) and here (`currency_move`) | the adapter is `core.portFromCore` and nothing else; its own way of running a blow is gone | `real-engine`, blow by blow in the six examples |
| H06 the number of people gets lost (our part) | yes | it travels with the evidence, which the page does hand over; `forBuild(reading)` gives everything at once | `build-company` |
| H08 two chances for one proposal | yes: 0.2235 and 0.253 | the chance of core is copied, not converted | `adversary` |
| H10 the shared limit can be passed | yes: `ok, limit, ok`, and two at once counted as one | the count is reserved in one object of Cloudflare, or in Redis, one at a time; if it cannot be confirmed there is no call; memory only if the owner writes `COUNT_IN_MEMORY=1`. Workers KV is out | `api` |
| H11 the published cost assumed a narrower setup | yes: 19 dollars with 8,000 tokens of thinking | the owner writes the prices and a budget; the highest cost of each request is reserved before it is made and the rest comes back after; without prices the function stays off. The answer is cut while it is read | `api` |
| H12 free text in the second look | yes | it travels as codes, places and pieces that stand in the input; the function writes the message again, letter by letter the one of the reader | `api` |
| R05 the seal of the exam fails because of line ends | yes: 120 of 120 files in a copy with other line ends | `.gitattributes` keeps the bytes of `evidence/reader-exam/` as they are; the seal and the files did not change | `evidence/reader-exam/exam/check.py`, in a fresh clone |
| A15 sizes of the adversary | — | cut at the case one in ten, a claim at 30 days of sales; `RANGE_NOTE` beside each proposal | `adversary`, `real-engine` |
| C4 no orders to buy; letter to the insurer | — | the letters ask; the insurer gets each customer with its yearly sales and days, the amount, the sales, and the questions a buyer should ask | `adviser` |
| C6, A1 new inputs | — | six new questions in six languages: tax paid, taxes owed, stock, wages that go with a customer, used part of the line, machines; wages «with social security and taxes» | `build-company`, `real-engine` |

**What the step of M03 does to the exam** (recorded answers of the sealed exam, no new requests, graded once): reader alone 596 of 644 right, 25 not said, the published figure, repeated file by file; with the step 595 and 23. It acted twice in 60 cases: one insurance that nobody had said (two fields), and one figure that was right and that the page will ask for again.

**Not tried:** the function on the real platforms, and with a model of Google. **Known:** the step looks for words; a denial written in an unusual way can pass, and then the person sees it with its quote before running.

## The second blind review (23-Dec-2026)
Another family of models read the published code and left 71 findings; these are the ones of `ai/` and `api/`. Each test of `tests/findings-v3.test.ts` (here and in `api/`) was also run on the code of before, and there it fails.

| Finding | What was done | Found beside it, and in the tests |
|---|---|---|
| 13 negative answers become positive; 14 a piece of an answer is taken for all of it | an answer is read whole or asked again, with the reason in words (`say`): signs, parentheses, exponents, powers, and scales of the other five languages | `500-`, `im Minus`, `en rojo`; «30-45 days» and «20 or 30 %» (one of two figures); `0.4` for a share; `1.250k`; «no idea», which was a zero; `50 T€`, `5 mill`, `5th`, `50kg` |
| 15 a sign on the other side of the currency; 46 the first digit of `1e6` | a step after the reader looks at what touches each figure (`src/whole.ts`) and turns it into a question with a box (`Check.ask`) | `10⁶`, read as 106, and a footnote mark, read as one more digit; headings such as `Sales (£000)`; a year read as money; a signed figure among two to choose from; a figure that the reader refused for its sign and that nobody asked for. `Hotel Sol (12,000)`, which was refused, is accepted now |
| 16 two currencies added up | each figure carries the currency beside it; with two, the page asks which one is of the company, and then for the others in it | signs of several countries (`$` agrees with `COP`, not with `EUR`), words, columns of a table, and the answers of the person |
| 17 sales of zero are guessed | the sales stay in zero and there is nothing to run until there is a figure | the same when it is an answer |
| 19 a total of purchases plus the typical ones | a row that is everything bought («Purchases», «Wareneinsatz», «Costo de ventas»), or `Draft.purchases`, takes the place of the typical figure | «the others» also closes the list; purchases said as a share |
| 18 durations in words pass the guard | «two» is a figure; an article, «another», «a few» and the ordinals are, when they measure time (`hiddenCounts`) | the six languages; «month-long», «einmonatig», «quincena» |
| 33 a discount to who already pays in time; 34 the step of another plan | the letter names nobody and offers nothing when the customer already pays within those days; a first step that speaks of a discount is left out when the plan has none | customers and suppliers paid in advance, whose minus was lost |
| 47 the accepted blow stops other sales than the judged one | the share is worked out once, for its target, and travels with the event | computers, premises and the key person had the same fault |
| 51 to 56 the counts of the hosted function | all or nothing; a count that contradicts itself gives nothing back; what is not a number is «not sure»; the totals do not go out of date (`COUNT_ROUND` starts them again); what was spent beyond the estimate is added | a term that Redis did not confirm; an instant with twenty visitors |
| 57 a name inside a figure | no fact goes with a letter any more: the function has no place for one | the reasons of the second attempt also had room for a name |
| (rehearsal of 23-Dec) the sentence says 27 September and the year of the page ends on 27 October | the referee has no calendar of its own: `judge()` of core searches each idea as if it had been accepted, alone, beside each blow, and for how little of it is enough | a test replays the recorded ideas of the six examples and compares each date with the set that the page plays |
| the story names another time of the year than the date beside it | a month, a season or a holiday in the story (`when.ts`, six languages, both halves of the world) has to hold the worst start; if not, the idea is refused as «wrong-date» and the next round is told | «just before December» are the weeks before it; without a country, a season can be of either half |
| «cannot deliver for 7 days» beside a year with 90 | the sentence says the days that are played: never fewer than this company needs to replace that supplier | found while the dates were compared |

## After the technical judge and three visitors (CHANGES_V4.md, E10 and E11)

| Id | Reproduced | What was done | Test |
|---|---|---|---|
| T5 a pledge of the model inside a letter to a bank | yes: «We pledge our equipment as collateral and shall repay the full balance on demand.» had no objection | the letter is only ours; the paragraph goes apart until the person adds it; `src/paragraph.ts` says what it may do. The old filter let 25 bad sentences of 40 through and refused 9 good ones of 40; the new one, none and 4. The sentences were written before the rule, half of them were opened only when it was finished, and the same person wrote both | `adviser` |
| T7 the question was not worded by an AI | yes: the page always passed `noAI()` | it is not a job of the AI any more: the engine chooses, code words. The code, the prompt and the job of the hosted function are out | `interviewer`, `api` |
| (decision) the AI suggests a paragraph and nothing else | | the summary that a model could write is out, with its checks, and with the only facts of the company that left for a letter | `adviser`, `api` |
| A3 «it is not something that we expect», of a hole of the normal year; A7, O15 «X of 100» to a bank | yes | the letters are written again from the result: `src/letters.ts`, `src/words.ts` | `letters` |
| J10, O15, A30 «the rest of the plan» with one measure; the line of today is not said | yes | out; «Today we have a credit line of £25,000. We would like to ask about raising it to £84,300», and what would still be owed | `letters` |
| A22 the bank that cuts the line is asked for the bridge; the letter that frightens a customer | yes | «To another bank», also with that reason out of the letter for the line; a warning above the letters to a customer and to a supplier, that no longer say that the company would run short | `letters` |
| A7, O35 the first cause of the summary; the plan without its debt; «day 269» | yes: the largest was not first | the largest first, weak sales included; dates; what is borrowed and its interest beside the price | `letters` |
| J11, J12, A29 languages mixed, Hindi in English, «€81,200» in Spanish | yes | English and Spanish, whole, with the names of blows, protections and advice; amounts as the currency is written; the other four are out. A test reads every letter of the six examples in both languages and finds no word of the other | `letters` |
| (read by the director) «que the supermarket se vaya» in Spanish | yes | the names and purchases of the six examples are said in Spanish (`words.ts`); those of a visitor go as they were written, between «», without their English article. The test looks for every English word of those names | `letters` |
| (read by the director) «£483 missing» beside a request for £79,300 more | yes | a first shortfall under a tenth of the worst one gives no amount: only since when, and the worst day; a recovery in the last days of the year is said as one | `letters` |
| A30 «Dear Your suppliers,» | yes | a description is not greeted by name («Timber yard» is one too) | `letters` |
| T «is the AI needed?»: an idea ended in a scare | | under each idea that ends without cash, what the engine played and which measure answers it (`answer` of core) | `adversary`, `when` |
| one customer that bought less was played as a fall of all the sales | yes | it goes with that customer and its own percentage; core keeps its days of payment | `adversary`, `real-engine` |

## After a bank loan officer, a baker and three judges (CHANGES_V5.md)

| Id | Reproduced | What was done | Test |
|---|---|---|---|
| F1, K13 the paragraph of the AI | yes | out: code, prompt, sentences, recordings, and its job in the hosted function. The rows above that speak of it are history | `api` |
| F14, L1 the letter justifies €206,000 with a year in which, with them, it runs out all the same | yes | the year of the letter is `plan.closes` of core, that misses no payment with the plan; without one there is no letter, and it is said why | `letters`: that year is played again with the plan, for the six examples and the six companies of the judges |
| F15, L4, L6, L7 debts that were not said, VAT, only bad figures | yes | opens with sales, profit or loss, cash and the years that it gets through by both counts; every debt; what is not counted; two warnings above | `letters` |
| F16, L11, L27 dates of an invented year | yes | «for about 4 months», «this has not happened»; the hole of the normal year says «about the end of February» | `letters`: no letter holds a date |
| F17, L8, K32 letter and page tell two years | yes | the one of the page when the plan closes it; if not, a line above says which one and why | `letters` |
| F18, L29, L39, B2, B12 | yes | marked blanks; the purchases of a line that stands for several suppliers are one; nobody gets two letters | `letters` |
| F19, B7 | | the letter to the largest customer that pays in more than 35 days, and `onMonday()` for each fear | `letters` |
| F20, L9, L33 | yes | the tax that waited is in no letter; the summary says to pay it first; «tax included» | `letters` |
| F25, K12 one effect contains the other | yes: «the premises cannot be used» and «the guests buy less» in the same days | refused as «contained»; a fall that goes on after the business opens is not | `adversary` |
| L2, L28 and the others of the page or of the core | | not of this side | |

### Which year each letter to a bank names, and what is left on its worst day (24-Dec, 10,000 years, the options of the page)

Each year was played again with the money of its letter, by another door of core (`oneSet`), for every step of the slider. «Missing today»: on the worst day, without the plan, with costs already cut and the tax inside.

| Company | The letter asks for | The year that it names | Missing today | With the money, on the worst day |
|---|---|---|---|---|
| Haulier | credit line of EUR 88,500 (today 30,000); step 1: credit line | fuel dearer + the truck workshop fails | 23,263 | **34,934** left, 0 days short |
| Haulier | credit line of EUR 147,000 (today 30,000); step 2: credit line | fuel dearer + the truck workshop fails | 23,263 | **59,477** left, 0 days short |
| Haulier | credit line of EUR 206,000 (today 30,000); step 3: credit line | fuel dearer + the truck workshop fails | 23,263 | **86,480** left, 0 days short |
| Haulier | credit line of EUR 206,000 (today 30,000); step 4: credit line, supplier terms | fuel dearer + the truck workshop fails | 23,263 | **80,332** left, 0 days short |
| Haulier | credit line of EUR 206,000 (today 30,000); step 5: credit line, supplier terms, second person | sales fall + fuel dearer (the one of the page) | 81,182 | **5,418** left, 0 days short |
| Cleaning company | bridge of GBP 70,000, to another bank | the hospital pays late + the bank cuts the line | 63,088 | **6,912** left with the same cuts, 0 days short also when it waits to cut |
| Cleaning company | credit line of GBP 186,400, step 1 | **not written** | | no year that it closes with every payment covered |
| Cleaning company | credit line of GBP 239,300 (today 160,000); step 2: credit line | sales fall + the hospital pays late | 61,345 | **17,753** left, 0 days short |
| Restaurant | bridge of MXN 870,000 | the premises close | 785,079 | **84,921** left with the same cuts; if it had the money and waited to cut, 49,991 short for 4 days |
| Lamp seller | bridge of PLN 21,000 | the currency falls | 18,507 | **2,493** left with the same cuts, 0 days short also when it waits to cut |
| Bookshop | no letter to a bank | | | loses money in a normal year and no plan holds a credit line; the hole does not close, so there is no bridge |
| Laboratory | no letter to a bank | | | nothing leaves it without cash |
| Canada (software) | credit line of CAD 33,300, step 1 | **not written** | | no year that it closes with every payment covered |
| Canada (software) | credit line of CAD 66,600 (today 0); step 2: credit line | sales fall + a cyberattack | 22,922 | **23,161** left, 0 days short |
| Canada (software) | credit line of CAD 99,800 (today 0); step 3: credit line | sales fall + a cyberattack | 22,922 | **35,791** left, 0 days short |
| Canada (software) | credit line of CAD 99,800 (today 0); step 4: credit line, second person | a key person is missing + a claim | 56,347 | **38,884** left, 0 days short |
| Canada (software) | credit line of CAD 99,800 (today 0); step 5: reserve, credit line, second person, liability insurance | a key person is missing + a claim | 56,347 | **62,997** left, 0 days short |
| Japan (café) | no letter to a bank | | | loses money in a normal year and no plan holds a credit line; the hole does not close, so there is no bridge |
| Mexico (packaging) | bridge of MXN 690,000 | the board supplier fails | 625,858 | **64,142** left with the same cuts; if it had the money and waited to cut, 93,294 short for 10 days |
| Mexico (packaging) | credit line of MXN 1,368,000 (today 600,000); step 1: credit line | ink dearer + the currency falls | 302,963 | **53,035** left, 0 days short |
| Mexico (packaging) | credit line of MXN 1,750,000 (today 600,000); step 2: credit line | the board supplier fails (the one of the page) | 625,858 | **175,073** left, 0 days short |
| Mexico (packaging) | credit line of MXN 1,750,000 (today 600,000); step 3: credit line, insurance of days closed | the board supplier fails (the one of the page) | 625,858 | **158,868** left, 0 days short |
| Mexico (packaging) | credit line of MXN 1,750,000 (today 600,000); step 4: credit line, insurance of days closed, fixed prices | the board supplier fails (the one of the page) | 625,858 | **125,257** left, 0 days short |
| Mexico (packaging) | credit line of MXN 1,750,000 (today 600,000); step 5: credit line, insurance of days closed, fixed prices | the board supplier fails (the one of the page) | 625,858 | **77,241** left, 0 days short |
| Mexico (bakery) | no letter to a bank | | | no plan holds a credit line, and its year does not recover |
| Portugal (inn) | bridge of EUR 14,000 | its normal year | 12,000 | **2,000** left with the same cuts, 0 days short also when it waits to cut |
| Portugal (inn) | credit line of EUR 15,100, step 1 | **not written** | | its normal year is already short: the letter is the one of the bridge |
| Portugal (inn) | credit line of EUR 9,410, step 2 | **not written** | | its normal year is already short: the letter is the one of the bridge |
| Portugal (inn) | credit line of EUR 9,410, step 3 | **not written** | | its normal year is already short: the letter is the one of the bridge |
| Portugal (inn) | credit line of EUR 2,690, step 4 | **not written** | | its normal year is already short: the letter is the one of the bridge |
| Portugal (inn) | credit line of EUR 2,690, step 5 | **not written** | | its normal year is already short: the letter is the one of the bridge |
| Canada (studio) | credit line of CAD 62,100 (today 20,000); step 1: credit line, supplier terms | the cloud provider dearer + a cyberattack | 18,904 | **22,237** left, 0 days short |
| Canada (studio) | credit line of CAD 83,100 (today 20,000); step 2: credit line, supplier terms | sales fall | 50,063 | **189** left, 0 days short |
| Canada (studio) | credit line of CAD 83,100 (today 20,000); step 3: credit line, supplier terms, second person | sales fall | 50,063 | **1,800** left, 0 days short |
| Canada (studio) | credit line of CAD 83,100 (today 20,000); step 4: credit line, second supplier, supplier terms, second person, liability insurance | a key person is missing | 141,345 | **20,451** left, 0 days short |

The 19 letters for a credit line miss no payment in their year. The amount of a bridge covers every day of its year with the cuts of that year. In two companies, one that had the money and waited to cut would need more, so those letters say that the amount counts on cutting costs as early.
In four of the five steps of the haulier the line asked for is far larger than what its year misses: the year is the most frequent one that the plan closes, not the one that needs the whole line.

**The exam, scored again on the recorded answers, without one request:** the reader alone 596 of 644 right, 8 wrong, 25 not said, 15 of 15 contradictions, with no file different. With the step after it 595, 8 and 23, and the sixty files are the same as before these corrections: none of the new rules acted in
its sixty cases, so the exam says nothing about them. `draft-to-company.ts` changed only for 19; the exam does not go through it.

**Known:** a dash between a label and the cash («Cash - 500») is asked about unless other lines use the same dash. One end of a range («30 to 45 days») is still used, and the page says it and asks.
