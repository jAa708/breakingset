# The two blind reviews: what was core's

The second one, of version 2, is below. This is the first.

## Version 1

A reader of another family of models read the code of version 1 and left 55 findings with their reproductions. These are the ones of `core/`. «There» = the same fault was still in version 2 when the review arrived; «gone» = the
redesign had already removed it, and the test proves it. Tests: `core/tests/version2.test.ts` unless another file is named.

| Id | In version 2 | What was done | Test |
|---|---|---|---|
| M01 | There. The search of plans skipped pairs looking only at the ends of months | The short cut now adds up day by day, and only serves to look for plans. What is published (triangle, marks, every plan shown) is searched whole, with the same rule, days and sizes; a mark that the whole search does not confirm is not shown | M01 and M23 |
| M02 | Gone: the engine 1.3 pays on the invoices that are really unpaid | - | M02, M07, M08; `engine.test.ts` |
| M06 | Same method. With exchanges tried on 49 companies (six examples with four levels of cash, 25 random ones) no cheaper mark appeared | One part changed for another is tried in every round, and the words say «the least money we found», never «the cheapest» | M06, M20, M21, M22 |
| M07 | Gone: two covers in the engine 1.3 | - | M02, M07, M08 |
| M08 | There | What goes back is what the customer owed at its real term less what the settlement already takes away: in all, what it owed | M02, M07, M08 |
| M09 | There | No sales is not a company to simulate: it stops with a sentence. A result that is not a number stops too | M09, M11, H14; `core.test.ts` |
| M11 (core) | There | An empty currency stops with a sentence. A currency without an exchange rate prices nothing: those protections are left out and say why | M09, M11, H14 |
| M15 | There | DISCOUNT and DISCOUNT_DAYS only with the discount; ADVANCE, ADVANCE_DAYS and RECOURSE only with invoice finance; the terms asked of a supplier, those of the plan | `round2.test.ts`, 4 |
| M20 | There | The plans close to the frontier are counted too, before choosing. The words speak of the plans compared | M06, M20, M21, M22 |
| M21 | There (`plans` mixed steps and marks) | `plans.slider`: more money, more years, always. The marks are apart and may give fewer years: neither counts on the bank | M06, M20, M21, M22; `core.test.ts` |
| M22 | There | Two counts: `got_through` is what the simulation gives with the whole plan; `credited` leaves out years saved by a protection that has nothing to do with them, and only the search uses it. Both equal running the 2,500 years one by one | `core.test.ts`, «a plan is run on every year» |
| M23 | There | `blows.how` says sizes, days and sets tried, and the words say «we found no set» and «in every pair we tried» | M01 and M23 |
| M24 | There | One count of pairs for the triangle, the first step and the plans: the cells that end without cash, the two together. `pairs_new` lists the ones that a plan adds | M24 and M25 |
| M25 | There | `changed` holds every year that ends otherwise, also when cash runs out on another day | M24 and M25 |
| M26 | There (unpaid invoices after a delay, a payment of an insurer that owes nothing, savings and bills worked out apart) | The story asks the settlement: what is owed that day with the delays that there are, the bills of that month with its rises and interest, the savings that are applied. A payment of zero is not told | M26 and R03 |
| M27 | Gone: the rate said and the rate applied are the same variable | - | A8 |
| M28 | Gone: no reserve is borrowed and none yields anything. `price_next` is the second year | - | A7; M28, H01, H02, H03 |
| M29 | Gone: the page's worker uses `portFromCore` | Every blow of the library on day 0, in the six examples, gives the same day in the port and in the page | `round2.test.ts`, 3 |
| H01 | There | The best level of each protection is run on the years that ran out, and whole when it is near the limit; `estimated` marks the others | M28, H01, H02, H03 |
| H02 | Gone: the bills of a day count the payments left | - | M28, H01, H02, H03 |
| H03 | There | The new small customers pay like the small ones there are | M28, H01, H02, H03 |
| H04 | There | A trait that cannot be worked out takes the usual value, and the note says how many months are missing | H04 and H05 |
| H05 | There | Three months in a row, each one under 80% | H04 and H05 |
| H14 | There | An amount over 10^15 stops with a sentence | M09, M11, H14 |
| R02 | There | Thresholds are rounded to the side that breaks, and the printed figure is tried again; if it does not break, it is not printed | R02 and R04 |
| R03 | There | «The currency falls and all it buys costs 30% more» | M26 and R03 |
| R04 | There, a matter of convention | Said in the contract: the first day by which half of those years had run out | R02 and R04 |

**Found on the way, with nobody's help but the tests:** the engine writes every year on the same arrays, so a year could be read after another one had been written over it. Fixed in `settle`, and said in the contract of `run`.

## Version 2, reviewed on 23-Dec-2026

A reader of another family of models read commit 8716635 blind and left 71 findings, 50 of them with a script. The decisions are in `CHANGES_V3.md` (D1 to D16). These are the 37 of `core/`, `engine/` and `data/`, and all of them were there. The 29 scripts among them pass without a change. Each row has its test in
`core/tests/version3.test.ts`, by the number of the finding, unless another file is named; run on the core of before, 32 of its first 33 tests fail (the other one keeps the page and the run without texts on the same dates).

| Finding | What was wrong | What was done |
|---|---|---|
| 1 (D1) | The size of the wage cut looked at the whole year: a customer lost on day 130 changed the cash of day 119 by €9,900 | The engine asks for the cut once, on the day of the reaction, and the core answers with the blows that have begun and the sales up to that month. The same rule for the day on which costs come back. Test: every blow and every pair of the library in the six examples, equal cash until the blow comes |
| 2 (D2) | The order in the list decided the accounts of two blows of one day | Every event carries its `blow_index`, also both halves of a blow made of two and what the core adds |
| 3, 29 (D3) | A customer that somebody replaces was not replaced as the second half of a blow, nor for the referee of the AI | One constructor, `eventOf`, for the search, the random years, the stories, the referee and what the AI proposes |
| 4, 5 (D4) | The reserve of the owners kept more than its target, and gave money back while nobody was being paid | A schedule payday by payday (`owner_keeps`), to the cent, only while the owners are paid. The price, the words and the books read the same list. It is said by month, not by week |
| 6 (D5) | The line of the chart went over cash plus unused credit | It is cut there |
| 7, 39, 40 (D5) | The result of a normal year stopped on the day on which it ran out, and a recovery was left out when there was something to repair | One run to the last day for the line, the hole, the recovery and the result |
| 8 (D5) | Two cuts of the credit line left a wrong limit on the screen | The limit of each day comes from the engine |
| 9, 70 (D5) | The second customer that leaves was charged a part of what was left; the sentence and its figure were two numbers | Customers are parts of their own and add up; what touches every sale multiplies; one number for both |
| 10, 49 (D5) | The last invoice and the claim of the insurer did not follow the late payments, nor what a closed platform keeps | Both are read from the invoices one by one, with the same delays as the books |
| 11 (D5) | «It buys a year» was written without trying it | The money is put in and the years are run: the sentence says what came out |
| 12 (D5) | «It is never without money» of a company two days short | The hole counts every day under zero. «Runs out» keeps its ten days in a row. `Hole.times`: how many stretches |
| 28 (D7) | The currency and the prices of an importer rose twice in one year | Two blows that cannot come together never do: one rule, `impossible`, for the triangle, the plans and the random years. The first one drawn stays |
| 30 (D8) | A second supplier made a short stop longer | No protection lengthens or enlarges a blow: tested on every level of the six examples |
| 31 (D5) | The costs that come back were the ones of a month without growth | The ones of that payday, and they are part of the ledger that decides whether the year gets through |
| 32 (D8) | «It changes nothing» of a protection that sank years | Judged on every year: saved, sunk and the difference. «Helps» and «harms» only over 2 x sqrt(saved + sunk) |
| 35 | Wages of 33%, 56% and 11% were refused: in binary they add up to a hair over one | The sum is allowed 1 + 1e-9, each part is not (`engine/tests/good_inputs.json`) |
| 36 (D10) | Sales could fall by 200% | Shares, cuts and falls stop at 100% in the core, and the engine refuses more |
| 37 (D10) | An edit of how often sales fall changed nothing | It is read off the sales. `per_year_from: 'sales'` tells the page to show it without an editor |
| 38 (D6) | Pairs that break on dates between the ones tried were said to get through | Each blow on 37 days: every 15 and every payday. Pairs on the calendar and then on the dates around their worst ones. What is not found is said as «on the dates tried» |
| 41 (D9) | «Weak sales» of a company that runs short with normal ones | `why.own`, and «this company runs short in a normal year» |
| 44 | Infinite days of bills | `cash_days` is null when there are no bills |
| 45 (D14) | Shares were shown as typed | They leave `complete()` adding up to one |
| 47 (D3) | An accepted proposal closed the first platform and not its own | The share is looked up by the platform that it names |
| 48 (D8) | A fee on invoices, and a credit line that lends on them, did not know that the rest of the plan had already moved them | Each measure is priced on the company that the others leave: the same price is searched, charged and shown. The bank goes last |
| 60, 61, 62 | A set without blows, 0 years or 10^50 of taxes went in | The first is the year without blows; the other two stop with a sentence |
| 63 (D3) | The cap on a blow made of two was lost after an edit | It is applied after the edits. Only an edit of that very blow goes over it, and its assumption says so |
| 64 | A proposal of a kind that the company does not have had no limit | It is held to the published case, and to what the company said of its computers, premises and people |
| 65 (D8) | Invoice finance for nothing when nobody qualified | Not offered. A price that is not a number stops the program |
| 69 | Seven tests of the engine needed files that are not in the repository | 1.2 MB of the old files travel in `engine/tests/pinned/`, copied and not calculated again |

**Found on the way**
- With the wage cut decided on the day, the count of years with a plan missed one year in two of 61 cases: a plan that brings the reaction forward can make that cut smaller. The bound now has that in it, and 653 counts are equal to running every year.
- Two starts that leave the same room were told apart by the last bit, and once that hid the size that breaks a company (found by the author of the Python engine; ENGINE_SPEC 13.8).
- «No protection of the list gets more years through» was said of a company that one of them helps, at more than the plans go up to. The ceiling, 2.5% of sales, is now said.
- The slider of the cleaning company had two steps that print as £27,000. Two steps that print the same price are one now: the one that gets more years through or, if they tie, the cheaper. The company as it is today and the first step of the advice always stay. A measure that is only in a step taken out is judged on its own (core-v2.3.1).
- The referee of the AI had a calendar of its own, so an idea could run out on one date in its sentence and on another when its year was played (the haulier: 27 September and 27 October). `port.judge()` now takes the idea in as if it had been accepted and asks the same functions as the triangle, `single` and `pairOf` of `sets.ts`. Tested on every recorded idea of the six examples.

**Left as it is, and said**
- The last step of the slider is the best we found up to that price, by a search on a sample, and there can be another one above it. With the reserve of the owners added, the haulier would get 46 more years of 10,000 through and the restaurant 36 (version 5), for more money kept apart. The rounded figure on the screen is the same.
- Sets of three: the dates around are tried only for the 20 sets that come closest, among the 12 blows that leave least money.
- The dates around a pair are not tried when, adding up what each blow takes alone on its worst dates, more than ten days of sales are left. In 105 companies that lost no pair.

## Version 4: a technical judge and three visitors, 23-Dec-2026

The decisions are in `CHANGES_V4.md` (E1 to E18). T, J, O and A are the numbers of the technical judge, the visiting judge, the owner and the accountant. Tests: `core/tests/version4.test.ts` and `ideas.test.ts`.

| Finding | What was wrong | What was done |
|---|---|---|
| T3 | The search missed four pairs of the haulier: 30 found, 34 on its own dates | Every pair on the 37 x 37 combinations of the dates, with its worst ones, for the company as it is, each step of the slider, the first step, the marks and the ideas of the AI. The first result comes as before, and the counts only when they are final. The four witnesses are a test |
| T2, J21, A12 | «30 to 9» hid that five of the nine were new, and «179 more» that 47 were lost | Each step says the pairs that stay, the ones that go and the new ones with their reason, and the years saved, lost and net |
| T10, A4 | One date, that of ten days in a row, when bills were missed before | Two dates in every story, the first one with what is missing |
| T10, A6, A15 | A year «recovered» because the owner, the machines and the tax went unpaid, and it was not said | `waits`: how much of each, since when, and whether it is still so on the last day. The tax counts as owed. The café of the judge runs out on 28 August when its owner has to be paid (`owner_needs`) |
| T8 | A customer of 30% that bought 70% less was played as a fall of 21% of everybody | Only its sales fall, on its own terms, with two events that the engine already had. And the words of what is played |
| T13, T14, T16 | «Three blows are enough» when each one is; «the likeliest»; a bridge asked of the bank that cuts the credit, with a tenth more that was not said | The three sentences |
| T9, J8, A21 | The plan is there from the first day | Said beside the gain, with its days, and when it would arrive after the first missed payment |
| T15 | The remedies of a business that does not pay for itself, only when no blow was needed | Always, when there are any |
| A2 | Ten trucks that end a year with €1,920,000 | A month sells at most 1.5 times its normal month. The richest year of the haulier ends with €496,000. Its effect is in SANITY.md, (g) |
| A5, A16 | «Once in 4 years» of the blow of one in 40; a figure picked for Western Europe called «measured» | Two frequencies, and the reason of the choice. The staff cost stays at 5 in 100 for Western Europe: its sources say 25 for 28 countries together |
| A7 | The summary of the owner named the first blow and not the first cause | `why.first_cause`, weak sales included |
| J20, O18, A14 | Good advice that sank more years than it saved, and «it harms» | Lists by what each measure does, and its price said as a price |
| O14 | Nothing about the largest customer and the premises | `plans.fears` |
| J17, O22 | 4 pairs in one place and 43 in another | One count, with its two parts in words |
| J7, A9, A31 | An account that did not add up | Six lines that do; the year is the month twelve times |

**Left as it is, and said**
- Sets of three are not tried on every combination: only among the 12 blows that leave least money, on 204 combinations of dates each, and around the worst ones for the 20 that come closest.
- The first payment missed is the first day that cash and credit do not reach. The model pays everything on that day all the same and goes under zero: it does not choose whom to leave unpaid.
- Tax that waits is counted as owed at the end; it is not paid when costs are whole again.
- A customer that buys less cannot leave, go bust or pay late in the same year: those pairs are marked as impossible, not as safe.

## Version 5: five readers more, 23-Dec-2026

The decisions are in `CHANGES_V5.md` (F1 to F35). T2 is the second technical judge, P2 the judge in a hurry, K, B and L the findings of the builder of AI products, the baker and the bank loan officer. Tests: `core/tests/version5.test.ts`. Nothing of this touches `engine/`, the 10,000 years without a plan or the count of blows: 200 companies of the bankruptcy test give the same to the last digit.

| Finding | What was wrong | What was done |
|---|---|---|
| T2 | A year «gets through» and still misses payments: 361 of the haulier's 9,471, and 76 of the 228 that the credit line saves | Two counts, always together. The stricter one is `min_cash >= 0`, the same tolerance as the engine |
| T2, L3 | The pair on the screen with the €1,100 line «got through» 11 days short, up to €19,554 | `outcome`, `still_short` and `ends`. A year that ends with nine tenths of the line owed only delays the problem |
| P2 | The plan counted from the first day although it takes 45 or 90 days | What misses its first payment before is out of every count. In the haulier and the cleaning company it is no year; less weight of the largest customer, that takes a year, saves none |
| T2 | `owner_needs` over nothing broke the search of plans | The reserve is a part of what is left after it. His three companies are a test, with nothing, two parts and all |
| T2 | «Six new pairs»: one of them already failed today, on days that were not tried | Before saying it, each one is looked for in the company of today: 31 days around each date of the plan, and every five days of the year. His five witnesses are a test |
| K3, B3 | Step 3 opened with a fine that was behind 3 in 100 of the bad years, or with a figure that nobody had given | It opens with the set behind more of the years that ran out, and says when it rests on a guess, and why a tenth becomes six |
| L2, L13 | «It differs because some invoices are paid in another month» | It was false: in a normal year customers owe the same at the end. A sum that adds up to the unit. While doing it we found that the line of sales counted 365.25 days |
| L9 | Tax still owed with money in the bank | The engine does not pay it first. When the money of the last day covers it, we say «pay it first» and not «still owed» |
| L10 | £45,900 that nobody could get from the figures shown | The missing step is a fact of the story: what comes in pays back the £60,000 of the line, days before the bank cancels it |
| B11, B19, K5, K7 | Guesses that mattered and were not in the list; «stays the same» when it did not | `guessesOf`, `whatChanged` |
| B10 | A second supplier that ruins 9,260 years, among what is «worth it» | What loses more than it saves is said to be so, whatever it does later |
| L17, L18, L26 | «Not enough» over «enough»; an average said as every month; payments left said as what is owed | The three sentences, with the worst and the best month |
| L23 | A park with a hole of weeks was offered a yearly plan first, terms that cost 80% of what they free, and invoice finance with 8% sold on credit | The years with its bridge go first. A measure that costs in a year more than half of the money it frees is not offered, nor invoice finance under a tenth of sales on credit |
| L30, B25, B34, L41 | Two prices for one thing, a country three times, «you already have it» | One price, that of the list; each country once; «check that you do» |

**Left as it is, and said**
- «Pairs found» is a count on 37 x 37 days. On every day of the year the judge finds 37 and not 34 in the haulier, and 15 and not 13 with the line. We say «that we found».
- The bridge of a normal year is counted as money that is there from the first day and is given back on the day on which that year has money again.
- A company that grows: its costs follow only half of what sells over 110% of the normal day (`grow_costs`), so a year of growth looks better than it will be if it needs the same people per sale.
- When money does not reach, the model does not choose who is left unpaid.
- «Behind» is counted in the first 600 years that ran out, as in step 2.
- Whether a customer already pays late (B8) is not asked: the line says that the figure comes from large British companies and that yours may be slower.
- The invented year of a story has no calendar year (F28): the dates of the core say the day and the month, and the page adds the year.
