# Blind review of the code of version 1

Translated from Spanish. The reviewer is an AI of another family of models (Codex). It got a copy of the program and its specifications, and nobody told it what was thought to be wrong. Every finding is here, in its words and in its order.
What was done with each one is in [README.md](README.md). Line numbers are those of version 1. The reviewer's 17 test scripts, named here in monospace, are not in this folder: they run on that version. «Seller», «textile» and the first transport company are examples of version 1.

**55 findings** · 32 kill · 18 hurt · 5 scratch.

**I would stop the publication until at least the guarantees of the protections, the fictitious payments, the entry of data and the notice of what is sent are corrected.** The agreement of the two daily engines leaves open errors in how their inputs are prepared and how the results are presented.

Code paths are relative to the root of the program. `nucleo` means the script of that name, and the same holds for each test name in monospace. I use Node 26.15.1 and Python 3.11.9. The base script loads examples, the library of sales, the focus and the history if they exist. Unless something else is said: seed 1, 10,000 years, days and indices from zero, money in the unit of the example. `@` marks a level. The diagnostic tests may call the reviewed code. The independent account at the end only reads data.

**Scope of the evidence.** The numerical results are local runs. «Static» marks a path read in the code without reproducing its final effect. `pagina` uses a minimal page and the real generator of the report. `conexiones` intercepts tasks of the page. `ia` and `bordes` use fictitious answers and identities. I did not measure how often a provider would answer that way. Each heading sets the severity of all the cases in its section.

## Kills

### M01 · The first step and the safety mark certify a plan that fails the same day

`core/src/sets.ts:114-121,129`, `core/src/model.ts:133-139`, `core/src/plans.ts:225-237` and `core/src/run.ts:237-253,310-316`. `nucleo`, output «false mark». Cash EUR 6,000, immediate sales of 1,000 a day, no ordinary expenses, total dependence on computers, an attack of 20 days that costs 20 days of sales, a claim of 5. With backups for 1,700, `first_step.plan = no_pair = 1`, `needed = 4` and «No pair of blows does either». Repeating rows 1 and 6 on day 0 with those same backups uses up the cash on day 0. There are 15 days left without operating and the initial charge is 1,000 × (20 × 0.125 + 5) = 7,500. It recovers before the monthly closing. In the control of 10,500, with damages of 6 and 5, without pruning one pair is tried and it breaks on day 0. With a threshold of 1,575 none is tried. The monthly balance does not bound the lowest point before it. **Smallest change**: switch off that pruning when validating marks and published plans, the initial situation included. Keep this case as a regression test.

### M02 · Insurance money appears when there are no invoices left

`core/src/model.ts:69-71,97-101`. `nucleo`, transport, cash 1,000,000, credit insurance 1. The supermarket leaves on day 0. Its invoices fall due on day 59 at the latest. Adding its insolvency on day 90 leaves the balance of day 239 the same and raises that of day 240 from 952,666.23 to 1,054,205.89. The unrounded difference is 101,539.656 for a loss of zero. The estimate rebuilds sales that were no longer made. **Smallest change**: work out the compensation on the live invoices that the insolvency erases, once and by customer.

### M03 · A denied insurance is taken as bought, and sales can be used as cash

`ai/src/verify.ts:258,434-441`, `ai/src/reader.ts:11` and `ai/src/draft-to-company.ts:285-293`. `ia`, «We have no credit insurance. Monthly sales are 50000. Cash is 1200.» The stand-in model quotes the denial word for word and assigns the sentence about sales to cash. The verifier keeps cash of 50,000 and the conversion grants 85% cover. `bordes`, «We have tested backups of our computers», becomes 80% cyber cover. A true quote can prove something else. **Smallest change**: demand that concept, unit and figure match, detect denial, and separate backups from a policy. Leave what is ambiguous unconfirmed and out of the calculation.

### M04 · The notice of what is sent leaves out names that the provider receives

`web/src/letters.js:29-37,58`, `core/src/facts.ts:24-26`, `ai/src/adviser.ts:28,63`, `web/src/own.js:116,131` and `ai/src/reader.ts:35`. `ia`, «simulated sends». When a letter is asked of the model, the body of `advise` includes `COMPANY=Demo Norte` and `CUSTOMER=Mercado Azul`, although the notice speaks of figures of the plan. In `read`, `Cierre privado.csv, Nómina` also travels in the attribute of the table, besides the cells. There is an action to connect and to send. The objection is what the notice includes. Only the local body was captured, with a stand-in for the transport. **Smallest change**: replace names with local identifiers, leave out file and sheet, and show the actual fields of each task before sending.

### M05 · The page receives the history of sales but calculates with the sector

`web/src/own.js:109,126,160`, `web/src/main.js:32,83,180` and `web/src/core-port.js:62,88,94`. `conexiones`, transport, month 12, nine months of 10,000 and then 200, 300, 100. It is stored in `app.history`. The tasks receive `history` undefined. With the options sent, 9,536 years get through; when the history is passed, 5,087 survive. That is 4,449 years of difference. **Smallest change**: form a single configuration with the history for the calculation, the quick view, the repetition and the export. Test the message that reaches each worker.

### M06 · «The cheapest» costs at least PLN 4,000 more

`core/src/plans.ts:174-232` and `core/src/run.ts:187-196,229`. `minimo`, `seller` with only the cash changed to 81,000. The declared plan costs 126,200 (text rounded to 126,000). Keeping reserve 4, backups 1 and contracts 1, and replacing variable costs 2 at 54,000 with second channel 1 at 50,000, gives 41,000 + 3,200 + 28,000 + 50,000 = 122,200. Both without a new line, with zero failures in 1 base + 132 singles + 2,200 pairs = 2,333 for each plan, also when what is foreign to each scenario is taken out. `precios seller/81000 seller/36000` serves to explore candidates with a short sample. The full counterexample is enough to rule out the announced minimum, without certifying which one is the optimum. **Smallest change**: say «the cheapest we found» and try exchanges before publishing. To guarantee a minimum, every cheaper candidate has to be ruled out with proof.

### M07 · A cyber policy raises the payment for closed premises

`core/src/model.ts:45-50,91-95`. `nucleo`, only `premises_stop` on day 0. Interruption 1 covers 50%. Adding cyber 3, which covers 100% of its own risk, raises the accumulated net effect of the closure on day 48 from 2,137.08225 to 2,646.01380. From each plan, its control without a closure is taken off. The excess of 508.93155 = 7,100 × 0.937 × 0.30 × 0.51 × 0.5 comes from using the larger cover. **Smallest change**: separate causes, waits and covered losses, and limit the sum to the real loss.

### M08 · Finance with recourse charges part of the invoice twice

`core/src/protections.ts:120-129` and `core/src/model.ts:98-101`. `nucleo`, flat transport, advance of 85%, the customer goes bust on day 0. Invoices of 60 × 2,130 = 127,800. 11 × 2,130 = 23,430 are cancelled in the shortened calendar and 108,630 more are charged by recourse on day 30. Total 132,060, an excess of 4,260. **Smallest change**: keep due date, live advance and remainder by invoice. With recourse, give back only the pending advance.

### M09 · Zero sales can save the company or abort the calculation

`core/src/library.ts:72,135-136`, `core/src/protections.ts:164-168` and `core/src/model.ts:82`. `nucleo`, transport with zero sales: the cost in days of the key person is `Infinity`. Without cash or a line it runs out on day 29 in the control, and it survives if it loses the person on day 0. The arithmetic leaves balances that cannot be compared. `extremos cero`, with plans included, ends with `Invalid other_variable_rate: Infinity`. **Smallest change**: keep absolute costs when the divisor is zero, switch off impossible offers and stop the result at any balance that is not finite.

### M10 · The form replaces explicit zeros with typical values

`web/src/own.js:58-63` and `ai/src/draft-to-company.ts:96-114`. `pagina`: monthly sales of 0 become 1,000 a day. Sales of 10,000 and purchases of 0% lose the answer and end at 21.6%. **Smallest change**: tell empty from zero in both layers. If positive activity is required, explain the condition before simulating.

### M11 · An empty currency gives free protections and the screen uses dollars

`core/src/protections.ts:41-42,99,139,152`, `web/src/format.js:11-18` and `web/src/own.js:119-127`. `pagina` shows dollars for the empty currency. `nucleo`, transport with an empty string or XYZ: backups 1 at 0 against 1,700 in EUR. Second supplier 1 goes from 11,000 to 1,800 when the minimum disappears. `extremos sin-moneda` takes the case to the plans. **Smallest change**: confirm the currency before budgeting, use the same one in the interface, and require a valid exchange rate or declare the price unavailable.

### M12 · The link changes the company and the result

`web/src/link.js:11-25,31,40,54`. `pagina` and `entrada` make a real round trip through `linkOf` and `companyFromLink`. In `seller`, `paid_by` of the channel is lost. It goes from needing 1 blow to 2 and from 9,923 to 9,926 years. With 60 customers with Arabic names, 12 are kept and it goes from 11 to 47 blows. Accepted proposals and data on purchases that are not in the selection are lost too. **Smallest change**: version the representation with every input that changes the calculation, and check equality after decoding. If the limit is passed, refuse the link with a notice.

### M13 · The report can declare protected a company that runs out of cash with no blow

`web/src/report.js:39,67`, `web/src/main.js:178,191-199,291` and `core/src/run.ts:310-316`. `pagina`, `bookshop` with a plan of 990. `needed=0`, it fails on day 269 without blows. Its empty lists are translated as no blow and no pair bringing it down. With 2,600, 12 singles are left and zero pairs are reported without explaining that they were discarded. When printing with only the years available, one reads «No protection of the list is worth its price here». **Smallest change**: tell pending, base run out and tests passed apart before looking at lengths. Wait for the whole result to print.

### M14 · A letter turns 60 days into 6,060 and admits invented commitments

`ai/src/number-rule.ts:49-69,75`, `ai/src/adviser.ts:47-82`, `api/src/check.ts:140-151` and `web/src/letters.js:45-49`. `ia` with `DAYS_NOW=60`. Two references to the field side by side end in «6060 days». «Two dollars» and a loan supposedly approved by the bank are also admitted. Both the filter of the service and the adviser accept the sentences. A literal 991 is refused. `ai/src/adversary.ts:98-103` accepts «Sales increase» for a fall of 0.30. **Smallest change**: control the limits of each substitution and validate the expanded numbers again. Generate direction, amounts and commitments with templates of authorised facts. Take out the universal certification of the letter while it admits free text.

### M15 · The prewritten letter offers a discount that the plan did not buy

`core/src/facts.ts:26,37`, `web/src/letters.js:9` and `ai/src/adviser.ts:158`. `ia`, `bookshop` plan 2 of 2,600. Invoice finance at 85% was bought, and the letter without a model offers the customer 2% for paying in 25 days. Even the level 1 discount of the catalogue is at 10 days (`bordes`). **Smallest change**: choose recipient and conditions by level, leaving out offers that are not in the plan.

### M16 · The reading of tables changes concept, sign and period

`web/src/files.js:122-142` and `web/src/own.js:121-125`. `pagina`, local reader. «Cost of sales,75000» before «Sales,100000» sets sales at 75,000. «Weekly sales,7000» gives 7,000 / 30.4375 = 229.98 a day instead of 1,000. «Purchases,40%» with sales of 10,000 gives 40 / 10,000 = 0.4% and a typical supplier is added. «Rent,-800» with sales of 120,000 ends in a typical 2,880. **Smallest change**: recognise compound labels first, keep percentage and period, and ask about accounting signs and duplicates before filling gaps.

### M17 · Partial or negative numbers are accepted as positive

`web/src/company.js:141-151`. `pagina`: `readNumber` returns 1 for `1e6`, 4,000 for `(4000)`, 100 for `−100` with the Unicode minus sign and `NaN` for `١٢٣٤`. The ASCII minus is kept. **Smallest change**: normalise digits and signs, validate the whole string and refuse formats that are not admitted, saying so.

### M18 · The interface lets a contradiction marked as blocking be simulated

`ai/src/draft-to-company.ts:140-155`, `web/src/own.js:154-179` and `web/src/main.js:115,180`. `conexiones`: two customers of 80% on sales of 10,000 produce `blocking: true` for adding up to 160%, but they become 50% each. The core runs and 93 of 100 get through. That the web path does not block was checked by reading, without pressing buttons. **Smallest change**: prevent running and exporting while a blocking contradiction is not settled.

### M19 · What is edited does not match the exposure that is simulated

`web/src/company.js:39-52,209` and `ai/src/draft-to-company.ts:311-317`. `pagina`: leaving a single customer and editing it to 20% keeps 0.2 on the card, but losing it takes away 100% of sales. With 0 it fails with `Invalid customer share total`. With no figure for dependence on computers it shows 0 and simulates 50% in the usual case and 100% in the bad one. **Smallest change**: represent the rest of the sales as an explicit group, check that the sum is positive and show the assumption in use when a figure is missing.

### M20 · The search keeps plans beaten by cheaper ones

`core/src/plans.ts:71-151`, `core/src/run.ts:180-184,198-208` and `core/src/types.ts:230`. `frontera transport restaurant` repeats 10,000 years and also applies the rule of attribution. In the restaurant, line 3 and reserve 2 cost 31,800 and get 9,930 through, against the point marked as efficient at 36,100 and 9,923. In transport, line 2 and reserve 4 for 20,320 get 9,921 through, against 9,891 of the option of 13,580 available for that budget. The selection by sample removes candidates before the full comparison. **Smallest change**: also evaluate neighbours of the points kept, take out the beaten ones again and limit the promise to the plans compared.

### M21 · Raising the budget loses 46 years

`web/src/protect.js:8-12,145` and `core/src/run.ts:191-192,229`. `pagina`, transport. `planFor` chooses 9,925 with 20,580 and 9,879 with 23,600, because it jumps by itself to `no_pair`. The mark avoids new credit by design. `ejemplos transport` also finds a plan with credit, of 13,580, with no pairs pending. The absolute text of the core erases that condition. **Smallest change**: keep the highest number of years that can be afforded and offer the mark «no new credit» apart, saying its cost and the loss of years before the change.

### M22 · The years that get through and those attributed to the plan are two different figures

`core/src/run.ts:291-307`, `core/src/types.ts:231-237` and `core/SANITY.md:57`. `ejemplos transport restaurant`. Transport gives 9,879 against 9,880 in the direct repetition. Restaurant, indices 5 and 7, gives 9,862 against 9,865 and 9,933 against 9,935. It is a deliberate exclusion, made by repeating only the relevant measures, documented further down. `through` and the text are offered as actual survival. **Smallest change**: keep the full outcome for cash, days and survival, and publish the conservative attribution apart. I found no years added twice in this difference.

### M23 · The two-blow mark goes beyond the dates that were checked

`core/src/sets.ts:61-70,124-126`, `core/src/run.ts:156,229` and `web/src/blows.js:49-50,75`. `planes restaurant` and `detalles`. The plan of MXN 86,300, reserve 3, interruption 2 and training 1, passes the grid. A fall of sales on day 15 and closed premises on day 195 use up the cash on day 269, 26 December. The search of pairs uses starts every 60 days and gaps of 0, 30, 60 and 90. Sets of three are also limited to a selection of up to 12. It is a limit of the test that «any two», «worst day» and «no set» hide. **Smallest change**: state the sizes, dates and selection examined beside the result, and say «we did not find».

### M24 · The triangle and the first step count different sets

`web/src/blows.js:16-25,68-71,107` and `web/src/main.js:249-255,359`. `planes transport seller textile` and `ejemplos seller textile`. The first step of `seller` for 940 leaves the pair [6,10] among zero original pairs. The text can say «one of 0». In textile, 14 are left against 3 original ones. In transport with a line of 190, `heldBy` disagrees in four cases. The pair [1,6] with both on day 0 survives when repeated and is treated as failed because it shares rows with another calendar. **Smallest change**: work out the exact selected set again and form the matrix with the union of initial and new pairs, telling additions and removals apart.

### M25 · The curves keep the day of failure from before the plan

`core/src/run.ts:303-307` and `web/src/scope.js:137-142,267-280`. `frontera transport`, line of 190. Among the years that still fail, 144 fail later and 14 earlier. Index 23 goes from day 329 to 209 and is missing in `changed`. The return condition only tells surviving from failing. **Smallest change**: update at least the day and the balance of every path that changes, keeping the counts of rescued and lost apart.

### M26 · The story announces unpaid invoices, payments and debts that differ from the settlement

`core/src/story.ts:15-19,61-73,89,92,111-117`. `nucleo`, transport. A delay on day 0 and insolvency on day 30 give 125,691.30 unpaid in the story, against 191,188.80 of the base, rebuilt by dividing the compensation by 0.8. A closure of 2 days with a wait of 3 announces a payment on day 48. With 30,000 drawn and a cut on day 0, 26,201.784 are claimed on day 60 despite a drawn balance of zero on day 59. `bordes`, payroll doubled: a cut on day 89 told as 22,700. The saving with the owner included is 99,000 × 0.2 + 26,000 × 0.3 + 4,950 = 32,550. The rebuilding of the monthly bill also leaves out surcharges and interest. **Smallest change**: feed the story with dated movements, debt and expenses of the same settlement, and leave out payments of zero.

### M27 · A lower rate is announced than the one applied

`core/src/protections.ts:73-74` and `core/src/run.ts:251`. `nucleo` and `ejemplos textile`. The first step of textile, INR 48,000, line 2, announces 9% a year. What is applied is `max(0.105, 0.09) = 0.105`. **Smallest change**: pass the resulting rate to both descriptions, and make the final limit and the increase clear.

### M28 · The price of the reserve discounts a yield that the cash never receives

`core/src/protections.ts:62-64`, `core/src/facts.ts:19`, `core/src/types.ts:229` and `data/protections.json:108`. `detalles`, transport without blows. Final difference of cash 225,352.008, equal to the principal less 12 instalments. The price nets another 2,295.205 = 0.0064 × 358,625.754 that do not come in. The price does follow the formula of the catalogue. Besides, `entrada` pays off the 36 instalments. The net amounts of years 2 and 3 are 11,641.69 and 2,760.15. The label «each following year» stretches the 12,000 of the second year to the third, whose rounded amount would be 2,800. **Smallest change**: account for the yield on the reserve that is really deposited, or take the supposed credit out of the price and state how it is treated. Label `price_next` as the cost of the second year.

### M29 · The judge of proposals contradicts the engine of the page

`web/src/ai.worker.js:10,35` and `ai/src/engine-adapter.ts:81-89`. `ia` compares each event on day 0. For the closing of the marketplace of `seller` and the failure of the brand of `textile`, the AI adapter returns `broke=null` and `portFromCore` returns 149 and 89. It changes which blow is held to be lethal. **Smallest change**: use the port of the core with the same context, sales and rules that the user will see.

### M30 · Repeating the search can replace an accepted blow without permission

`web/src/main.js:117-151`, `web/src/core-port.js:62`, `web/src/adversary.js:25,35,55-57` and `ai/src/adversary.ts:257`. `bordes` reproduces the merging of lists and `conexiones` prints the path. An approved proposal of a fall of 0.6 and another of 0.8 both get `ai_p1`. The new one inherits the acceptance. Besides, in transport with cash of 400,000 there were 10 sets of three and 3 blows were needed. Proposing 0.8 without accepting it finds a single one. Filtering it out after the search makes the sets of three disappear, and 4 is inferred. **Smallest change**: a stable identity by content, and a new acceptance when it changes. Search the suggestions apart, without pruning the confirmed set.

### M31 · The spoken text and the partial count overstate what was observed

`web/src/scope.js:158-161,398`, `web/src/main.js:353-355` and `core/src/run.ts:106`. `pagina`, laboratory, 9,978 survivors, reading 99 and accessible description 100 of 100. `detalles` works out the first batch of transport, 5 failures in 200. The formula of the label gives 5 / 200 × 10,000 = 250 observed failures. I tested the arithmetic and not how long that window lasts. **Smallest change**: a single rounding and, while it works, count over the total already simulated or mark the extrapolation.

### M32 · Two fixed lessons contradict the example that they go with

`web/src/result.js:40`, `data/examples/textile.json:9` and `data/examples/laboratory.json:9`. `detalles` and `ejemplos textile laboratory`. The textile company uses up its line at the second payroll, day 59, but it runs out of cash at the third, day 89. The laboratory says that nothing is worth its price and offers 78,000 to go from 9,978 to 9,999 years. The economic judgement is a matter of opinion; the measured change is hidden by the rounding. **Smallest change**: generate the dates and the exact gain from the result, and present the judgement of cost as such.

## Hurts

### H01 · Single protections inherit an estimate from the sample

`core/src/plans.ts:76-113`, `core/src/run.ts:215-219` and `core/src/types.ts:248`. `ejemplos transport`. Line 2 gives 9,655 in `got_through_alone` and 9,669 in the identical plan evaluated whole. Line 3 gives 9,710 and 9,720. The page uses the verdict to discard options (`web/src/protect.js:110`). I did not find a reversed verdict in these two cases. **Smallest change**: reuse the full counts that exist, mark the others as estimates and check the discards close to the cut.

### H02 · A debt already paid off inflates the reserve

`core/src/protections.ts:37,55-60` and `web/src/company.js:11,220`. `bordes`, an instalment of 6,500 and zero months left. The first reserve is 66,412.18. Without the finished debt it is 64,276.65. The excess is 10 × 6,500 / 30.4375 = 2,135.52 before rounding both ends. **Smallest change**: add only the instalments in force when working out expenses and days of cash.

### H03 · Limiting the large customer changes the terms of the others

`core/src/protections.ts:90,206-210` and `data/protections.json:302`. `bordes`, transport with `customer_cap@1`. The small ones go from 25 to 26 days, because they are averaged with the terms of the large one, limited to 30, and the whole group is rounded. The catalogue says that the new ones pay like the others. **Smallest change**: keep the 25 days when share is added to the existing group, or separate the cohorts.

### H04 · Recent missing months collapse the neighbours of sales

`core/src/sales.ts:49-59,67-75`. `nucleo`, nine months of 100 and three nulls. It passes the minimum of six known. The mean of the empty stretch gives a distance that is not finite, and when indices are turned into integers the same neighbour is repeated. There is a single different initial multiplier in 100 draws while 400 stretches are announced. **Smallest change**: validate each trait, replace those that cannot be estimated with the reference mean and warn about the missing figure.

### H05 · The recession link is switched on by a single bad month

`core/src/sales.ts:117` and `data/README.md:23`. `nucleo`, [1, 1, 0.3] followed by nine normal months switches `slump` on at day 92. The mean is 2.3 / 3 < 0.8, but only one month is under 80%. **Smallest change**: demand three months under 0.8 or, if it was calibrated with the average, correct the description and document the rule with which it was measured.

### H06 · The number of staff read by the reader is lost

`web/src/own.js:148` and `ai/src/draft-to-company.ts:321`. `conexiones`, «We have 42 employees». The reader and the full conversion return 42. With the three fields that the page keeps, `context.people` is undefined. `core/src/protections.ts:43` may use 8. **Smallest change**: include `people` in the information that travels to the conversion.

### H07 · The protection of the chosen case is worked out for another case and lost

`web/src/main.js:83,139,180`, `web/src/core-port.js:62` and `core/src/run.ts:231,264-276`. `conexiones`, `detalles` and `ejemplos transport`. The interface chooses the pair with index 4 because of the focus of the example. The worker does not receive that focus. `for_main` offers 20,000 for the first default case, against 3,700 for the pair of the card. The search for uses in the web finds zero consumers of `for_main`. The effect in the interface was checked by reading. **Smallest change**: pass the focus and show the result only for the set it belongs to, working it out again when the set changes.

### H08 · Proposals change probability between two representations

`ai/src/engine-adapter.ts:81`, `ai/src/adversary.ts:53,83,172` and `core/src/port.ts:49`. `ia`, a fall in demand. `rate` already holds the yearly probability of 0.253. The proposal works out 1 − exp(−0.253) = 0.223532, and the converted blow goes back to 0.253. **Smallest change**: copy the probability without converting it again, or tell rate from probability in the contract.

### H09 · The interview says that no data is missing when it fails or reaches the limit

`web/src/own.js:170,179` and `ai/src/interviewer.ts:48`. `detalles`, static. Both an exception of the question and reaching `MAX_QUESTIONS` give `null`, and the page concludes that no answer would move two years in a hundred. I did not force a real failure. **Smallest change**: return the reason for stopping, keep that sentence for the calculation of sensitivity and allow a retry after an error.

### H10 · The shared limit does not guarantee the highest spending

`api/src/limits.ts:36,87-92`. `ia` with stores in memory and a total of 1 returns `ok, limit-total, ok` if the third request loses the store. Two simultaneous increments of the stand-in KV return [1,1] and leave 1. That KV is approximate is documented; its effect is that the global limit can fall short in its count. **Smallest change**: reserve the global quota atomically and suspend paid calls if the reservation cannot be confirmed. Keep the provider's limit as a second barrier.

### H11 · The published cost assumes a narrower setup

`api/src/handler.ts:30,96,99-101` and `api/README.md:27`. `ia` prints USD 19 using the rates of the README itself. With 8,000 reasoning tokens allowed and 1,500 for reading, 9,500 × 5,000 × 0.40 / 1,000,000 = 19 only in output, if all of it is used and billed. It is a setup scenario, without a real bill. The length of the returned text is validated after reading the whole JSON. **Smallest change**: make the ceiling depend on model and parameters, budget inputs and outputs before calling, and limit the bytes of the answer while it is read.

### H12 · The second reading admits a free message from the caller

`api/src/check.ts:63-66` and `ai/src/jobs.ts:29-33`. `ia` sends the local handler a test table and a second reading of free text. The last user message keeps that text and the stand-in receives one call, HTTP 200. The first input is validated as a table or framed text. The second only has a limit of length. I did not check that a real model follows foreign instructions, or that it reveals information. **Smallest change**: admit only structured doubts and rebuild the review message on the server.

### H13 · The fragment of the address is expanded before its size is checked

`web/src/link.js:7,19-21`. `bordes` prints true for the order of the operations and `detalles` shows the lines. Static. A compressed fragment that passes the limit when expanded becomes a buffer and text before it is refused. I did not cause memory to run out. **Smallest change**: count bytes while decompressing and cancel when the limit is passed, before building text or JSON.

### H14 · A finite input figure overflows every curve

`core/src/run.ts:42,51,66,80,91`. `extremos grande limite`, cash of 10⁴⁰. The 10,000 × 92 = 920,000 samples of `money` are not finite when stored in single precision. With cash and sales of 10¹² the count stays at zero. It affects the direct call to the core. The link has another limit. **Smallest change**: validate compatible magnitudes before simulating, and check the result after the conversion.

### H15 · The fallback without the library is still presented as real sales

`web/src/core-port.js:50`, `core/src/sales.ts:121-133`, `web/src/result.js:47`, `web/src/proof.js:23-25` and `data/README.md:31`. `detalles` shows that the load can fail, and the text assures that each year follows real sales. `entrada` confirms that without the library they are generated by a formula. Besides, the 5.1% against 6.2% belongs to the test with 200 neighbours, and the product uses 400. I did not measure that percentage with 400. **Smallest change**: make the sentence depend on `sales_from` and label the comparison with the version and the size of the test.

### H16 · The page leaves part of the sources and assumptions out of reach

`web/src/blows.js:33-39,54-55,153-155`. `detalles` and `ejemplos laboratory`, static for the navigation. In the laboratory there is no selected set. The panel of origin and editing is only added with `set`. The list of singles shows up to 10 and the lethal singles up to 5, without unfolding the rest that way. **Smallest change**: offer the whole catalogue, with its source and its editing, even when there is no lethal set.

### H17 · Setting up the local AI does not switch that option on

`web/config.js:4-6`, `web/src/doors.js:20-26` and `web/index.html:67`. `conexiones` and `detalles`, static. `BROWSER_AI` is empty and has no consumer in the controls reviewed. There is only a hosted function if it is set up, one's own model and a mode without AI. An empty `CODE_URL` also removes the link to the code in this build. The final setup for publication is unknown. **Smallest change**: connect the local option when it is available and check the public link when building. Describe only the modes that are delivered.

### H18 · Activation can erase caches of other projects of the same origin

`web/build.ts:77-81`, read lines 77 to 81 of the file. Static. The filter that deletes includes any key that starts with `site-` other than the current one, for example `site-otro` in a shared origin. I did not run the activation. **Smallest change**: use a prefix of the application and its path, also when resources are recovered without a connection.

## Scratches

### R01 · The quoted row shifts when blanks are removed

`web/src/files.js:38` and `ai/src/tables.ts:24-30`. `pagina`, with a heading, an empty row and sales in B3, returns B2. **Smallest change**: keep the physical row number when filtering, and quote it.

### R02 · The threshold is rounded to the side that survives

`core/src/run.ts:163-169`. `conexiones`, transport. The threshold of the fall is 0.40231456. The text says «from 40%», but a fall of exactly 0.40 on day 0 gives `ran_out=-1`. I found no use of `breaks_at_text` in the views reviewed. **Smallest change**: round to the side that breaks and check the value that is shown.

### R03 · The effect on all purchases is called a rise of imports

`core/src/library.ts:158` and `core/src/story.ts:40,84`. `detalles` and `entrada`, `seller`. The headline says imports 6% dearer and the story applies 6% to purchases. The 6% is the rounding of 38.398% × 0.15 ≈ 5.76% on all purchases. **Smallest change**: label the weighted percentage as an effect on total purchases.

### R04 · The median is the lower middle day

`core/src/run.ts:90`. `nucleo`, transport with cash of 10,000 and 26 years. Failures [179,269]. It returns 179, against (179 + 269) / 2 = 224. **Doubtful**, because the first day with half of the failures is also a valid convention. **Smallest change**: state the convention or average the two in the middle.

### R05 · The seal of the exam fails because of line ends

`evidence/reader-exam/exam/check.py:219-220` and `exam/SEAL.txt` of that exam. From `evidence/reader-exam`, `python -B -X utf8 exam/check.py` gives 120 mismatches. `sello.py` gets 0/120 matches with these bytes, 120/120 when normalised to LF in memory and 0/120 with CRLF. **Smallest change**: fix LF for the sealed files in `.gitattributes` and keep the check of exact bytes. There is no further sign of a change of content in this test.

## Three independent checks

One script extracts the result to be contrasted. Another, `cuenta.py`, rebuilds the three results with the standard library of Python, without importing functions of the project or of `engine-check`. Only at the end does it read the output of the first. The common inputs are `data/examples/transport.json`, `data/blows.json`, `data/protections.json`, `data/sales/library.json` and `data/sales/sectors.json`. It is a check of one example with those rules and data. It does not show that the frequencies are real probabilities.

### 1. The transport pair matches day by day

I used the pair of the focus of the card, index 4 in the ordered sets. Fuel +25.525% on day 0 for 3,650 days, and the supermarket with 73 days of further delay from day 30 for 365. Each one alone ends the year. Together they break it on day **89**, 31 March, and the tenth negative day confirms it on day **98**.

- Each sale is 7,100 × factor of the month / seasonal mean. Collections are split 30% at 60 days, 14% at 30 and 56% at 25. I preloaded invoices from before the start. The delay also moves the pending ones.
- Fuel is paid at 15 days for 26.6% of the sale, multiplied by 1.25525 from the blow on. The workshop goes at 30 days for 10.4%, and the immediate variable cost is 12%. Every 30 days 49,500 + 9,300 + 26,000 + 4,950 + 6,500 = 96,250 fall due, plus interest on what is drawn.
- Final cash = previous cash + collections − suppliers − variable costs − monthly + movement of the line. Day 0, 86,500 + 7,302.35 − 2,705.81 − 798.324 = 90,298.216. Day 89, 53,137.663045 + 5,103.196 − 3,180.029877 − 892.896 − 96,250 + 30,000 = −12,082.066832. Day 98, −2,390.110927.
- I compared the 99 days before rounding. The largest absolute difference of cash is EUR 2.9832 × 10⁻¹⁰, rounded up, and zero in what is drawn. The table uses a decimal point and six decimals so that it can be checked against the output.

<details>
<summary>Daily ledger of days 0 to 98, in EUR</summary>

```text
day collections suppliers variable monthly line_flow cash drawn
0 7302.350000 2705.810000 798.324000 0.000000 0.000000 90298.216000 0.000000
1 7302.350000 2705.810000 798.324000 0.000000 0.000000 94096.432000 0.000000
2 7302.350000 2705.810000 798.324000 0.000000 0.000000 97894.648000 0.000000
3 7302.350000 2705.810000 798.324000 0.000000 0.000000 101692.864000 0.000000
4 7302.350000 2705.810000 798.324000 0.000000 0.000000 105491.080000 0.000000
5 7302.350000 2705.810000 798.324000 0.000000 0.000000 109289.296000 0.000000
6 7302.350000 2705.810000 798.324000 0.000000 0.000000 113087.512000 0.000000
7 7302.350000 2705.810000 798.324000 0.000000 0.000000 116885.728000 0.000000
8 7302.350000 2705.810000 798.324000 0.000000 0.000000 120683.944000 0.000000
9 7302.350000 2705.810000 798.324000 0.000000 0.000000 124482.160000 0.000000
10 7302.350000 2705.810000 798.324000 0.000000 0.000000 128280.376000 0.000000
11 7302.350000 2705.810000 798.324000 0.000000 0.000000 132078.592000 0.000000
12 7302.350000 2705.810000 798.324000 0.000000 0.000000 135876.808000 0.000000
13 7302.350000 2705.810000 798.324000 0.000000 0.000000 139675.024000 0.000000
14 7302.350000 2705.810000 798.324000 0.000000 0.000000 143473.240000 0.000000
15 7302.350000 2981.865246 798.324000 0.000000 0.000000 146995.400754 0.000000
16 7302.350000 2981.865246 798.324000 0.000000 0.000000 150517.561509 0.000000
17 7302.350000 2981.865246 798.324000 0.000000 0.000000 154039.722263 0.000000
18 7302.350000 2981.865246 798.324000 0.000000 0.000000 157561.883018 0.000000
19 7302.350000 2981.865246 798.324000 0.000000 0.000000 161084.043772 0.000000
20 7302.350000 2981.865246 798.324000 0.000000 0.000000 164606.204527 0.000000
21 7302.350000 2981.865246 798.324000 0.000000 0.000000 168128.365281 0.000000
22 7302.350000 2981.865246 798.324000 0.000000 0.000000 171650.526036 0.000000
23 7302.350000 2981.865246 798.324000 0.000000 0.000000 175172.686790 0.000000
24 7302.350000 2981.865246 798.324000 0.000000 0.000000 178694.847544 0.000000
25 6932.582000 2981.865246 798.324000 0.000000 0.000000 181847.240299 0.000000
26 6932.582000 2981.865246 798.324000 0.000000 0.000000 184999.633053 0.000000
27 6932.582000 2981.865246 798.324000 0.000000 0.000000 188152.025808 0.000000
28 6932.582000 2981.865246 798.324000 0.000000 0.000000 191304.418562 0.000000
29 6932.582000 2981.865246 798.324000 96250.000000 0.000000 98206.811317 0.000000
30 4656.890000 2913.194046 798.324000 0.000000 0.000000 99152.183271 0.000000
31 4656.890000 2913.194046 802.584000 0.000000 0.000000 100093.295226 0.000000
32 4656.890000 2913.194046 802.584000 0.000000 0.000000 101034.407180 0.000000
33 4656.890000 2913.194046 802.584000 0.000000 0.000000 101975.519135 0.000000
34 4656.890000 2913.194046 802.584000 0.000000 0.000000 102916.631089 0.000000
35 4656.890000 2913.194046 802.584000 0.000000 0.000000 103857.743043 0.000000
36 4656.890000 2913.194046 802.584000 0.000000 0.000000 104798.854998 0.000000
37 4656.890000 2913.194046 802.584000 0.000000 0.000000 105739.966952 0.000000
38 4656.890000 2913.194046 802.584000 0.000000 0.000000 106681.078907 0.000000
39 4656.890000 2913.194046 802.584000 0.000000 0.000000 107622.190861 0.000000
40 4656.890000 2913.194046 802.584000 0.000000 0.000000 108563.302816 0.000000
41 4656.890000 2913.194046 802.584000 0.000000 0.000000 109504.414770 0.000000
42 4656.890000 2913.194046 802.584000 0.000000 0.000000 110445.526725 0.000000
43 4656.890000 2913.194046 802.584000 0.000000 0.000000 111386.638679 0.000000
44 4656.890000 2913.194046 802.584000 0.000000 0.000000 112327.750633 0.000000
45 4656.890000 2913.194046 802.584000 0.000000 0.000000 113268.862588 0.000000
46 4656.890000 2925.047371 802.584000 0.000000 0.000000 114198.121217 0.000000
47 4656.890000 2925.047371 802.584000 0.000000 0.000000 115127.379845 0.000000
48 4656.890000 2925.047371 802.584000 0.000000 0.000000 116056.638474 0.000000
49 4656.890000 2925.047371 802.584000 0.000000 0.000000 116985.897103 0.000000
50 4656.890000 2925.047371 802.584000 0.000000 0.000000 117915.155731 0.000000
51 4656.890000 2925.047371 802.584000 0.000000 0.000000 118844.414360 0.000000
52 4656.890000 2925.047371 802.584000 0.000000 0.000000 119773.672989 0.000000
53 4656.890000 2925.047371 802.584000 0.000000 0.000000 120702.931618 0.000000
54 4656.890000 2925.047371 802.584000 0.000000 0.000000 121632.190246 0.000000
55 4656.890000 2925.047371 802.584000 0.000000 0.000000 122561.448875 0.000000
56 4676.770000 2925.047371 802.584000 0.000000 0.000000 123510.587504 0.000000
57 4676.770000 2925.047371 802.584000 0.000000 0.000000 124459.726132 0.000000
58 4676.770000 2925.047371 802.584000 0.000000 0.000000 125408.864761 0.000000
59 4676.770000 2925.047371 802.584000 96250.000000 0.000000 30108.003390 0.000000
60 4676.770000 2925.047371 802.584000 0.000000 0.000000 31057.142018 0.000000
61 4681.740000 2928.739371 892.896000 0.000000 0.000000 31917.246647 0.000000
62 4681.740000 2928.739371 892.896000 0.000000 0.000000 32777.351276 0.000000
63 4681.740000 2928.739371 892.896000 0.000000 0.000000 33637.455905 0.000000
64 4681.740000 2928.739371 892.896000 0.000000 0.000000 34497.560533 0.000000
65 4681.740000 2928.739371 892.896000 0.000000 0.000000 35357.665162 0.000000
66 4681.740000 2928.739371 892.896000 0.000000 0.000000 36217.769791 0.000000
67 4681.740000 2928.739371 892.896000 0.000000 0.000000 37077.874419 0.000000
68 4681.740000 2928.739371 892.896000 0.000000 0.000000 37937.979048 0.000000
69 4681.740000 2928.739371 892.896000 0.000000 0.000000 38798.083677 0.000000
70 4681.740000 2928.739371 892.896000 0.000000 0.000000 39658.188305 0.000000
71 4681.740000 2928.739371 892.896000 0.000000 0.000000 40518.292934 0.000000
72 4681.740000 2928.739371 892.896000 0.000000 0.000000 41378.397563 0.000000
73 4681.740000 2928.739371 892.896000 0.000000 0.000000 42238.502192 0.000000
74 4681.740000 2928.739371 892.896000 0.000000 0.000000 43098.606820 0.000000
75 4681.740000 2928.739371 892.896000 0.000000 0.000000 43958.711449 0.000000
76 4681.740000 3180.029877 892.896000 0.000000 0.000000 44567.525572 0.000000
77 4681.740000 3180.029877 892.896000 0.000000 0.000000 45176.339695 0.000000
78 4681.740000 3180.029877 892.896000 0.000000 0.000000 45785.153817 0.000000
79 4681.740000 3180.029877 892.896000 0.000000 0.000000 46393.967940 0.000000
80 4681.740000 3180.029877 892.896000 0.000000 0.000000 47002.782063 0.000000
81 4681.740000 3180.029877 892.896000 0.000000 0.000000 47611.596186 0.000000
82 4681.740000 3180.029877 892.896000 0.000000 0.000000 48220.410309 0.000000
83 4681.740000 3180.029877 892.896000 0.000000 0.000000 48829.224431 0.000000
84 4681.740000 3180.029877 892.896000 0.000000 0.000000 49438.038554 0.000000
85 4681.740000 3180.029877 892.896000 0.000000 0.000000 50046.852677 0.000000
86 5103.196000 3180.029877 892.896000 0.000000 0.000000 51077.122800 0.000000
87 5103.196000 3180.029877 892.896000 0.000000 0.000000 52107.392923 0.000000
88 5103.196000 3180.029877 892.896000 0.000000 0.000000 53137.663045 0.000000
89 5103.196000 3180.029877 892.896000 96250.000000 30000.000000 -12082.066832 30000.000000
90 5103.196000 3180.029877 892.896000 0.000000 0.000000 -11051.796709 30000.000000
91 5208.560000 3258.300277 892.896000 0.000000 0.000000 -9994.432986 30000.000000
92 5208.560000 3258.300277 863.928000 0.000000 0.000000 -8908.101263 30000.000000
93 5208.560000 3258.300277 863.928000 0.000000 0.000000 -7821.769541 30000.000000
94 5208.560000 3258.300277 863.928000 0.000000 0.000000 -6735.437818 30000.000000
95 5208.560000 3258.300277 863.928000 0.000000 0.000000 -5649.106095 30000.000000
96 5208.560000 3258.300277 863.928000 0.000000 0.000000 -4562.774372 30000.000000
97 5208.560000 3258.300277 863.928000 0.000000 0.000000 -3476.442649 30000.000000
98 5208.560000 3258.300277 863.928000 0.000000 0.000000 -2390.110927 30000.000000
```

</details>

### 2. The first price of the mark matches

Reserve 4 plus credit insurance 1. The calculations use the full values before rounding.

1. Surplus of the control = final cash − final drawn − 86,500 = 166,784.493. Daily expenses G = 7,100 × (0.266 + 0.104 + 0.12) + 96,250 / 30.4375 = 6,641.217659.
2. Monthly rate r = 0.072 / 12. Factor of the instalment a = r / (1 − (1 + r)⁻³⁶). Days = the smaller of 60 and the whole part of 166,784.493 / (12 × 1.25 × a × G) = 54.
3. Principal X = 54 × G = 358,625.753593. Instalment = X × a = 11,106.145467. Each month the interest r × balance is added and the instalment is taken off. The twelve interests add up to 22,203.230009. Taking off 0.0064 × X = 2,295.204823 leaves 19,908.025186. Rounded up to two significant figures, 20,000.
4. Premium = the larger of 3,000 × 0.90397 / 0.7551 and 0.0035 × 7,100 × 365 × 0.30 = 3,591.458085. Rounded, 3,600. **20,000 + 3,600 = EUR 23,600**, the same as the program. The borrowed principal goes apart. See M28 for the movement of cash and the later cost.

### 3. The count matches only if the rule of attribution is applied

For each index from 0 to 9,999 I worked out again the mixing of 32-bit integers and the streams of chance of `ENGINE_SPEC.md`, section 4. I built the 400 neighbours by distance over three traits, with ties by position, and decoded 12 multipliers for each year. I generated dates, sizes, duration and links in order of time with Python's inverse normal. I rebuilt invoices, payments, cuts, the line and the run of ten negative days. I repeated each path without a plan, and with loan, instalment and a premium of 3,600 / 12.

| Concept | Own account | Program |
|---|---:|---:|
| Base | 9,536 | 9,536 |
| Years recovered with the whole plan | 344 | 343 credited |
| Years lost | 0 | 0 |
| Direct survival | 9,536 + 344 = 9,880 | 9,879 published |
| After taking out measures foreign to the blow, to credit the rescue | 9,536 + 343 = 9,879 | 9,879 |

The only direct mismatch is index 1,778. Without a plan it fails on day 119. In its calendar there is a credit cut on day 138, fuel on day 160 and a delay of the cooperative on day 199. There is no insured insolvency. With the premium costs are cut on day 179 and it survives. With the reserve alone they are cut on day 209 and it fails that same day. The rule of `core/SANITY.md:57` takes that rescue off. After applying it, the 10,000 indicators match one by one.

## What I checked and found right

I ran builds and tests that write files in a working copy, deleted later. The test scripts read the original. The commands were those of the project: `node --test` over engine, core, ai and api, `node web/build.ts`, `node api/build.ts`, the tests of `engine-check`, the comparisons for seeds 7, 8 and 9, and `core/tools/cross_export.ts` with `core/tests/cross_check.py`.

- The first command of Node, with isolation by processes, gave `spawn EPERM`. In the allowed mode without isolation 501/501 passed, none skipped, in 177.241 s. Python passed 106/106 in 25.668 s. Total tests of those suites 501 + 106 = 607. Both builds ended well. The web one reported 2.65 MB, with 1,561 kB in the largest file, the one of sales. The comparisons, the seal and the reproductions are reported apart.
- The daily comparisons gave 3 × 500 = 1,500 companies without differences above 10⁻⁶. Relative maxima by seed 8.365 × 10⁻¹⁵, 1.959 × 10⁻¹⁴ and 1.606 × 10⁻¹⁴. In stress, 3 × 6 × 200 = 3,600 paths without disagreement on the outcome. In seed 9 a threshold of delay was 2.5000011920928955 against 2.500004768371582, a difference of 0.0000035763, below the step of 0.0000072. The comparison of the core agreed in the six examples, with five ties reviewed and a gap of zero.
- `ejemplos.ts` repeats the plans of the six cards. Base results of transport, textile, seller, laboratory, bookshop and restaurant, in that order: 9,536, 9,632, 9,923, 9,978, 1,902 and 9,700 of 10,000. In the 9 + 9 + 6 + 2 + 5 + 9 = 40 records, controls included, the only differences of direct survival were the three plans of M22. They are 1 + 3 + 2 = 6 different indicators.
- I told the optimiser of `engine` from the one of `core`. `engine/tests/protect.test.ts:240-266` compares 30 × 13 = 390 budgets and admits an approximation. `engine/tests/results.md:35` records 386 hits and four losses of 1 / 64 = 1.5625 percentage points, seeds 2 and 12. It is a documented limit of that test, independent of M06 and M20.
- `extremos.ts 1 60 negativo cero grande limite sin-moneda sin-caja`. With Arabic names and equal shares it finished with 1 and with 60 customers. In local runs, one customer gave the first batch in 92 ms and a total of 3,189 ms. With 60 I measured 173 ms and 9,762 ms, and about 137 MiB of sampled resident memory. With other load at the same time the total reached 11,615 ms. Negative cash is refused. Zero sales and overflowed figures are detailed above. The sampling includes the Node process and may miss peaks.
- `pagina` recognises 1,234.56 and 1.234,56 as 1,234.56, and sales of 100,000 with purchases of 40,000 separated by a semicolon give 40%. `entrada` tests labels embedded in the name of a table and in a cell. A single whole closing remains and the handler refuses that sample. `#c=!` throws a decoding error that `web/src/main.js:437` catches. I saw no text being executed in these tests.
- `ia` refuses an input of 130,000 characters with HTTP 413 and zero calls to the model. The controls of `api/tests/api.test.ts:49-54,83-114` check a fictitious credential in the outgoing request, the selection of tasks and the refusal of foreign parameters. I saw no return of the key in the cases that were run. The controls of quotes, foreign figures and permissions of the provider passed with the other suites.
- From `evidence/reader-exam` I graded the saved answers again with `exam/grade.py --out answers/ours` and `--out answers/direct`. Right 596/644 = 92.5% against 519/644 = 80.6%. Wrong 8/629 = 1.3% against 81/705 = 11.5%. Invented 25/629 = 4.0% against 105/705 = 14.9%. Contradictions 15/15 against 8/15. The grading does not remove the fault of the seal, R05.
- I contrasted the summary with `evidence/failures/resultados.md:15-30`. The areas under the curve reported are 0.779 for the simulation, 0.710 for months of cash at the current burn, 0.715 for Altman and 0.816 for the regression. `conexiones` puts the groups of failures together again, (89 + 14 + 1 + 3) / (1,984 + 1,010 + 393 + 2,180) = 107 / 5,567 = 1.92%. The comparison of rankings does not validate the percentage of years as an individual probability.

## What I did not reach

- I used no browser, desktop applications, printer or deployment. Not checked: how it looks, real navigation, right-to-left layout, assistive technology, final print, real cache, telephones and the joint memory of the workers. The times of Node do not allow me to promise that it runs smoothly on those devices.
- No outside services, real keys or spending. I did not check delivery to a provider, obedience to embedded instructions, access between visitors, actual exhaustion of quota or memory, or outside prices. The tests of messages, quota and limits are local. I found no sign of a leak between users in them.
- I did not repeat the collection of the original data, the empirical calibration or the tests of live models. I reviewed the material and the local results. I made no exhaustive proof of optima, continuous calendars or the safety of every combination. The three independent accounts are for transport and the seed given.
