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
| 57 a name inside a figure | each fact has the shape of its name, and the function writes it again from its parts | the reasons of the second attempt also had room for a name |

**The exam, scored again on the recorded answers, without one request:** the reader alone 596 of 644 right, 8 wrong, 25 not said, 15 of 15 contradictions, with no file different. With the step after it 595, 8 and 23, and the sixty files are the same as before these corrections: none of the new rules acted in
its sixty cases, so the exam says nothing about them. `draft-to-company.ts` changed only for 19; the exam does not go through it.

**Known:** a dash between a label and the cash («Cash - 500») is asked about unless other lines use the same dash. One end of a range («30 to 45 days») is still used, and the page says it and asks.
