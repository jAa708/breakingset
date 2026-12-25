# Version 2: what changes after the first three readers

A stranger, a finance director and an auditor read version 1 without knowing the project (64, 39 and 30 findings; reports in `evidence/reviews/`: `stranger.md`, `finance-director.md` and `auditor.md`, read the three). This file decides.
Order: engine (`ENGINE_SPEC.md` 1.3) → core and data → test on real bankruptcies with the real engine → page, texts.

## A. Core and data
A1 **Ask what was missing.** New inputs, each with a typical value and its source, or the honest default: income tax (typical: the statutory rates published by the OECD, applied to the profit of a normal year; paid monthly),
   taxes already collected and still owed (sales tax, wages; default 0 and the note «if your cash includes tax you still owe, put it here»: a scheduled payment on day 20), days of stock by supplier (typical by sector, from the
   same tax statistics), part of the wages that goes with each large customer, limit and used part of the credit line (two fields), machines and vehicles bought in a year, wages «with social security and taxes».
A2 **Costs follow sales** on the way up: `grow_costs = 0.5`. A lost customer is replaced by a dial; default nothing in twelve months, and the text says so.
A3 **The hole.** For every breaking set: how much was missing at worst, how many days, whether it recovers. A set that recovers is told as «short of €25,000 for 22 days, then it recovers»; the strong red is only for the ones that do not.
   The first remedy offered for a passing hole is the amount and the days of that hole (a bridge), not a yearly plan.
A4 **How often a pair happens** is counted in the 10,000 years («both came in 315 of 10,000 years; 29 of them ran out»), never multiplied and printed beside a story with both blows at their worst size.
A5 **Late payment**: the chance and the size must measure the same thing: 4.25 % of large payers slowed by 15 days or more in a year (measured), with the size of those; the 28 % that «call it a problem» is only quoted.
   Check the other 14 blows for the same fault and write the result.
A6 **Claims** are paid about 300 days after they arrive (the source says 318). `credit_cut` cuts half in the typical case and all in the bad one, marked as assumption where it is.
A7 **Reserve = own savings.** The plan sets aside an amount each week until it is full, and during that time the company has only what it has saved; nothing borrowed to keep in an account. What it costs is the money that cannot be used
   (say it as «kept apart», not as a price) and the plan shows the weeks. Cap: 30 days of bills. No borrowed reserve anywhere.
A8 **Credit line**: «agreed in advance», never «committed»; at most the lower of 80 % of what customers owe on a normal day and 10 % of yearly sales; price between 0.2 and 1 % a year of the limit, typical in the middle, plus interest on what is used at
   the company's own rate (asked; if missing, 9 % with the note «put yours»); never offered as first step to a company that already uses most of its line. Years that get through with debt say how much they owe.
A9 Longer supplier terms cost nothing inside the usual term of the trade. Trade credit insurance for one customer: note «usual price when all customers are insured; for one, ask». The first item of `limits` of each protection goes with it.
A10 What does not pay back within a year (a second supplier, less weight of the largest customer) is not «not worth it»: it is «does not show in twelve months; still sound for other reasons» with its reason.
A11 A company that runs out with no blow: the answer starts with the monthly gap and four remedies outside the library (a longer loan, the owner's money, prices, dearest fixed cost), each with the amount that closes the gap, and «speak to
   your accountant this week: in many countries directors have duties at this point».
A12 The large figure carries its range: years got through with the low and the high chances of the library («95, between 88 and 97»). «With normal sales it takes 2 blows» is the exact meaning of the other figure, and `why` puts «weak sales, no blow» first.
A13 A switch for a common crisis like 2020 in the results, off, with the sentence «years like 2020 are not among them».
A14 The first example: no country whose law passes fuel on to customers (Spain does); choose the pair with the best story after all the above, believable for a person of the trade. Every example must survive the question «does this profit match these
   accounts?»: cash, profit, tax, machines and what the owner takes must be coherent. A cleaning or staffing company (wages that go with the customer) and an importer with stock must be among the six.
A15 The adversary's proposals are cut at the one-in-ten size of the library, a claim never above one month of sales, and each says «size and days proposed by the AI, inside the range of the library».
A16 Plans and pairs again with everything on; `SANITY.md` again, with the finance director's own companies (told in `evidence/reviews/finance-director.md`) among the checks and her expectations beside the results.

## B. Evidence
B1 The program tested against the 107 bankruptcies was a simpler monthly one. **Run the page's own engine and core on the same 5,567 yearly accounts**, with the translation from public accounts to a company written before looking, no parameter fitted, and
   publish both results, whatever they are. The page then shows the real engine; the other one goes to the evidence page.
B2 Add «one average year, no chance» to the ruler, and months of cash as a thin mark on the bars. Join «two» and «more than two». Say that the count of blows was planned as a description and chosen for the front after seeing it.
B3 Population complete: 5,567 yearly accounts of 2,353 listed companies of the United States, outside finance, with 2 to 1,000 million dollars in assets. Six of the 107 were filings of a main subsidiary: say it.
B4 Sales: 35,914 stretches lived by real businesses (seven in ten, bars and restaurants of Texas: their drinks; the rest, listed firms of Taiwan, car services of New York, liquor stores of Oregon). Exam: 3,390 businesses never seen. Show the 12-number
   formula too (5.8 %) beside 5.1 and 6.2 %, and «a little kinder than reality». Publish the research in `evidence/sales/`, without names.
B5 The exam of the reader is on the page, with its errors. No internal notes in published text. `notas.md` and `casos.json` linked. «Caught» only for the riskiest tenth: rename the two cases.
B6 The two engines agree on «the cash of every day»; the search for plans was checked on six companies: say exactly that.

## C. Page and texts
C1 Read every finding of the three reports, fix all (scratches too) or write in `web/DECISIONS.md` why not.
C2 The two large figures never contradict the panel beside them (A12). «Simulated» is in the sentence of the 95. Title: «How many of 10,000 simulated years would this company get through?»
C3 The grey years are drawn with the plan too. Nothing jumps without a label (a line that starts on day 30 says so).
C4 No order to buy: «ask about». «Gets through any two of these blows», never «safe». «A list to discuss with your bank, broker or accountant.» The report is headed «for you and your accountant».
C5 With no history of sales: «borrowed from other companies» and a box to paste twelve months of sales right there; it is what most improves the answer.
C6 The interviewer asks the new inputs of A1 when they move the result.
