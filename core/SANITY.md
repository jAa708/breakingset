# Do the results make sense?

Written by `node core/tools/sanity.ts`: every figure below is computed there. 3,000 random years for each company unless it says otherwise, 10,000 in (e) and (f). «Runs out» = cannot pay its bills for ten days in a row.

## In short
1. **The typical company of a sector gets through.** It runs out in 3.4% of the years (small), 2.5% (medium) and 2.5% (large), on average over twelve sectors. Nothing was tuned to reach it.
2. **A mixed population runs out in 10.1% of the years.** 76% with the usual margin, 24% losing 3% of their sales, and cash from almost none to twice the usual. In reality 9.2% of companies of the European Union close in a year for any reason, and 0.5% of those of England and Wales become insolvent. It should be above insolvencies: owners put in money, delay taxes or sell, and none of that is here. That the first two figures are close is a coincidence: they do not measure the same thing.
3. **7 of the 12 typical companies need only one blow, and that is not a contradiction.** «One blow» is the case one in ten of that blow, on its worst day. It is rare. The random years draw it at its real pace.
4. **What moves the result most is the company, not our assumptions**: cash, margin and the yearly chance of the blows. The links between blows that are assumptions move it by 0.6 points at most in the six examples.
5. **A reviewer in the role of a finance director (an AI, not a person) brought three companies and worked one out by hand, apart from this program.** With the same assumptions the program finds the same figure, to the euro (section e).

## (a) Typical companies

Every figure is the typical one of `data/sectors.json`: no loans, no credit line, liability insurance in place, tax at the average rate of the OECD (the euro has many countries), and as much spent on machines as the sector wears out. Sellers to firms (software, factories, builders, carriers, professionals, farms) have a customer of 28% of sales and another of 12%, the middle case of the source. Sales a year: 0.4, 3 and 20 million euros.

| Sector | Margin before tax and machines | Days of cash | Runs out: small | medium | large | Medium, cash of the lowest quarter | Medium, losing 3% of sales | Medium, sales alone, no blow | Blows needed | Enough on its own, at its bad case |
|---|---|---|---|---|---|---|---|---|---|---|
| food | 6.5% | 16 | 5.9% | 2.6% | 2.6% | 5.2% | 7.3% | 0.5% | 1 | Cyberattack, Premises closed |
| retail | 3.1% | 19 | 5.2% | 4.8% | 4.7% | 10.5% | 20.2% | 0.2% | 1 | Main supplier dearer, Other suppliers dearer, Key person leaves |
| software | 5.9% | 33 | 3.0% | 2.7% | 2.6% | 6.9% | 6.0% | 1.4% | 2 | - |
| manufacturing | 10.9% | 28 | 0.9% | 0.9% | 0.8% | 2.1% | 6.4% | 0.6% | 2 | - |
| construction | 7.9% | 20 | 2.6% | 2.1% | 2.0% | 7.7% | 14.6% | 0.8% | 2 | - |
| transport | 7.6% | 27 | 3.3% | 3.1% | 3.1% | 6.2% | 9.2% | 2.2% | 2 | - |
| health services | 12.3% | 30 | 0.8% | 0.5% | 0.5% | 1.4% | 1.2% | 0.0% | 1 | Cyberattack, Premises closed |
| education | 9.7% | 27 | 1.2% | 0.9% | 0.8% | 2.5% | 3.2% | 0.2% | 1 | Cyberattack, Premises closed |
| tourism | 20.1% | 27 | 4.7% | 3.6% | 3.6% | 12.3% | 17.7% | 2.6% | 1 | Cyberattack, Premises closed |
| farming | 11.3% | 27 | 6.6% | 5.0% | 4.9% | 67.7% | 82.9% | 2.2% | 1 | Largest customer goes bust, Largest customer pays late, Cyberattack, Key person leaves, Premises closed |
| professional services | 12.6% | 33 | 1.4% | 1.3% | 1.3% | 2.4% | 4.3% | 1.0% | 2 | - |
| repairs | 8.1% | 18 | 5.3% | 3.1% | 2.9% | 6.5% | 7.8% | 1.4% | 1 | Cyberattack, Premises closed |

A population of companies of one million, twelve sectors together (1,200 years each):

| Cash | Share of companies | Usual margin (76%) | Losing 3% of sales (24%) |
|---|---|---|---|
| two days (14% say they have no reserves, ONS) | 14% | 22.1% | 56.5% |
| low of the sector | 23% | 11.3% | 26.0% |
| typical of the sector | 38% | 2.6% | 15.2% |
| high of the sector | 25% | 0.7% | 2.0% |

All together: **10.1%**; only the profitable ones: 6.9%. The 76% is the share of UK small employers that made a profit in 2025 (Longitudinal Small Business Survey). The loss of 3% and how cash is spread are ours.

**What stands out**

- *The hardest at medium size*: farming (5.0%), retail (4.8%), tourism (3.6%). *The easiest*: manufacturing (0.9%), education (0.9%), health services (0.5%).
- *Losing 3% of sales hurts most* farming (82.9%) and retail (20.2%). In version 1 those companies looked better: they cut a fifth of their wages without any work missing. Now wages are only cut as far as there is less work.
- *Farms* pay for seed, feed and fertilizer about five months before they sell (151 days of stock in the source). With the cash of the lowest quarter a normal year already comes down to nothing before the harvest, and one weak month is enough. Real farms use a seasonal loan, and in this table nobody has a credit line.
- *With the cash of the lowest quarter* the twelve run out in 10.9% of the years on average, against 2.5% with the usual cash.
- *Sales alone, without a blow*, run a medium company out in 1.1% of the years on average: real stretches of sales hold long slumps.
- *In dollars small companies run out in 3.5% of the years, against 3.4% in euros*: the bad case of a claim is 160,000 dollars in the United States and 20,643 pounds in the United Kingdom, each from its own source. It weighs less than in version 1, because a claim is paid about 300 days after it arrives.

## (b) More of what helps, never worse

Years that get through, six examples.

| Company | Half the cash | As it is | Cash x 1.5 | Cash x 2 | Suppliers wait 15 days more | The same, without the cash of those days | Largest customer weighs half |
|---|---|---|---|---|---|---|---|
| Refrigerated transport | 91.7% | 94.3% | 96.1% | 96.7% | 96.1% | 94.7% | 95.4% |
| Office cleaning | 92.6% | 94.6% | 95.0% | 95.6% | 94.5% | 94.6% | 94.8% |
| Restaurant | 92.5% | 97.1% | 98.1% | 98.8% | 97.7% | 95.9% | 97.1% |
| Lamp importer | 92.3% | 99.3% | 99.7% | 99.8% | 99.5% | 99.4% | 99.3% |
| Bookshop | 1.1% | 10.4% | 27.5% | 47.2% | 29.9% | 14.1% | 11.1% |
| Water laboratory | 99.0% | 99.6% | 99.9% | 100.0% | 99.6% | 99.6% | 99.6% |

- Cash always helps.
- **Longer terms help mostly through the cash that they leave once.** With the longer terms already in the books and no extra cash (the column before the last) the company moves by 3.7 points at most, up or down: the bills change month, and when sales fall those of better months are still due. That is why the protection adds those days of purchases once, on day 0, and never every year.
- A smaller largest customer helps where there is one, and changes nothing where there is none.

## (c) How much the assumptions weigh

Years that get through.

| Company | As shown | Only measured links | No links | Low chances | High chances | Common crisis one year in 19 | A year like 2020 | Sales of the sector -5% | Simple formula for sales | Five other seeds, 10,000 years |
|---|---|---|---|---|---|---|---|---|---|---|
| Refrigerated transport | 94.3% | 94.9% | 95.4% | 95.9% | 87.0% | 94.0% | 88.6% | 93.5% | 98.9% | 94.4% to 94.9% |
| Office cleaning | 94.6% | 94.8% | 95.8% | 95.0% | 92.2% | 93.9% | 87.1% | 91.9% | 99.7% | 94.7% to 95.2% |
| Restaurant | 97.1% | 97.1% | 97.1% | 99.0% | 92.7% | 93.6% | 36.0% | 95.8% | 98.6% | 96.6% to 97.0% |
| Lamp importer | 99.3% | 99.4% | 99.4% | 99.7% | 98.9% | 99.3% | 99.1% | 99.3% | 99.3% | 99.3% to 99.4% |
| Bookshop | 10.4% | 10.6% | 10.6% | 13.4% | 4.9% | 10.5% | 13.1% | 4.1% | 7.2% | 9.7% to 10.3% |
| Water laboratory | 99.6% | 99.6% | 99.6% | 99.6% | 99.6% | 99.6% | 99.4% | 99.6% | 100.0% | 99.5% to 99.6% |

- **Links between blows weigh little**: 1.2 points at most. Leaving out the ones that are assumptions moves the result by 0.6 points at most.
- **Chances weigh more**: up to 8.8 points between low and high. These are other kinds of company and other places, all blows at once: they are the edges, not an error band. That range goes beside the large figure.
- **A year like 2020** takes 61.1 points from «Restaurant» and 7.5 points from «Office cleaning». It is one crisis in 19 years of data and it says little about how often. The switch is off unless asked, and the page says that years like 2020 are not among them.
- **Another seed** moves the result by 0.6 points at most with 10,000 years: the figure can be shown as a whole number, and the last digit may change.

## (d) Which protections win

30 companies: the six examples and 24 typical ones with the cash of the lowest quarter. Price as a share of yearly sales.

| Protection | In some plan | In the first step | In the plan «no two blows» | Price there (middle case) | Does not show in a year | Cannot be used |
|---|---|---|---|---|---|---|
| credit_line | 26 | 23 | 0 | - | 0 | 3 |
| supplier_terms | 22 | 12 | 2 | 0.87% | 0 | 0 |
| cyber_cover | 17 | 0 | 3 | 0.10% | 0 | 1 |
| business_interruption | 14 | 6 | 1 | 0.19% | 0 | 2 |
| cash_reserve | 12 | 2 | 1 | 0.00% | 0 | 0 |
| cross_training | 9 | 0 | 2 | 0.06% | 1 | 0 |
| faster_collection | 8 | 0 | 2 | 1.50% | 0 | 7 |
| price_contracts | 3 | 0 | 1 | 0.90% | 0 | 0 |
| variable_costs | 2 | 0 | 1 | 1.27% | 0 | 0 |
| liability_insurance | 2 | 0 | 0 | - | 0 | 27 |
| customer_cap | 1 | 0 | 1 | 1.13% | 0 | 16 |
| second_supplier | 1 | 0 | 0 | - | 15 | 1 |
| credit_insurance | 1 | 0 | 0 | - | 0 | 14 |
| second_channel | 1 | 0 | 1 | 1.61% | 0 | 29 |
| spare_equipment | 0 | 0 | 0 | - | 0 | 30 |

- **24 of the 30 get a first step; 26 have no plan against every pair** of blows that does not count on a new credit line, 1 do not need one, and for 3 one was found, at 3.6% of yearly sales in the middle case. Version 1 found one for almost everybody by borrowing a reserve and leaving it in an account: that advice is gone.
- **The reserve is savings now, and it shows**: it is in some plan of 12 companies. In its first months it protects little. That is true of real reserves too.
- **The credit line is in some plan of 26 companies.** It is cheap to hold and it is debt: in 26 companies some of the years that come back end owing the bank, and the plan says how many and how much. No mark counts on it: three in four credit lines of small US firms last a year or less (New York Fed).
- **A second supplier and less weight of the largest customer** do not pay back within twelve months, and the page says that they are still sound, with the reason. It does not say «not worth it».

## (e) The companies of a reviewer in the role of a finance director

The reviewer is an AI that read version 1 without knowing the project, asked to do it as a finance director would. Its three companies are invented. What it expected is from its report on version 1; what could not be typed then (staff that leaves with the contract, goods paid before the sale) can be typed now.

| Company | The reviewer expected | Version 2 |
|---|---|---|
| Office cleaning, 150 people, €4.2 million | 98 of 100, one pair: the hospital pays late and the bank closes the line | With the sales of the typical professional firm: 95, between 94 and 95; 9 pairs. With its own steady months of sales: 99, also with the low and with the high chances; 3 pairs. Sales fall 20% and, 90 days later, the bank cancels the credit line. The first payday that it cannot pay in full: 30 April, €46,300 short. Ten days in a row without money start that day. The worst day: 1 May, €93,700 short. It has money again from 29 December. Costs have been cut since 1 May and on the last day of the year they still are: the owner has not been paid €48,000 and €24,200 of tax is still owed. |
| The same, wages that stay when a customer leaves | 90 of 100 in version 1, «where I laugh» | With its own steady sales: 98, between 88 and 99; 23 pairs |
| Electrical installer, 40 people, €260,000 of its line used | 83 of 100, Builder A going bust is enough, the bank behind half of the bad years; never tell it to borrow | 89, between 76 and 92. Enough on their own: Builder A goes bust, Bank cuts credit. The bank is behind 43% of the bad years. No plan borrows: «It already uses 52% of the line it has: a bank would hardly give more now.» |
| Toy importer, goods paid 100 days ahead, €700,000 in cash | Its worst month is September, before the season | Gets through a normal year; lowest point €136,000 on day 269, at the end of September. Of 100 random years: 79, between 79 and 82 |
| The same with €400,000 in cash | €52,000 short at the end of September, by hand | With the assumptions of that calculation €51,962 short on day 269: the same figure. With taxes, machines and the freight paid ahead too: Short of €145,000 at worst: from 5 September to 29 October, with 48 days under zero. Costs have been cut since 27 September and on the last day of the year they still are: the owner has not been paid €28,000 and machines for €13,300 were not bought. €16,800 of tax waited too, and the €626,000 in the bank on the last day covers it: pay it first, before the owner. |

- The cleaning company comes out harsher than expected until it types its own sales: contracts move less than the stretches of its sector, and the library has no cleaning company. The page asks for twelve months of sales, and it is worth it.
- The expected pair no longer breaks the cleaning company because a late customer is now 47 days late in the bad case, as measured, and not 73. The other half of it, the bank, is still in it.
- With its own steady sales it has 3 pairs and not the one expected: each pair is looked for on every combination of the dates.
- Version 1 said that the importer was fine, because goods were paid as they were sold.

## (f) Would an experienced person laugh at any plan? Does the main story hold for somebody of the trade?

All the advice that the six examples give, as the page prints it. It was read line by line with those two questions.

**Refrigerated transport.** Of 100 years it gets through 95, between 87 and 96. With steady sales, no single blow is enough, if costs are cut in time: it takes 2.

- Story: Sales fall 34% and the fuel company gets 26% dearer. The first payday that it cannot pay in full: 29 June, €9,450 short. Ten days in a row without money: from 29 July. The worst day: 26 December, €81,200 short. It does not recover within the year. Costs have been cut since 30 May and on the last day of the year they still are: the owner has not been paid €39,600, machines for €96,700 were not bought and €7,830 of tax is still owed. The two came in 466 of 10,000 years, of any size; 122 of those ran out.
- Remedy of the story: The least money we found with which this year never goes without cash: more days to pay suppliers and fixed prices. €24,600 in the first year.
- First step: Where to start: a credit line of €206,000 in all. Prices of the United States: ask yours. Ask for €176,000 more credit, €206,000 in all. €1,100 a year to have it ready, plus interest on what you use. In 226 of the 228 years that it saves you end owing €153,000 on average, about €13,000 of interest a year. Many banks would offer less, most ask the owners to sign for it, and they can cut it. 228 saved, 47 lost: 181 more. Some are lost because it has a price, and because with more money at hand costs are cut later. Every payment is covered in 9,444 years, against 9,110 years today. Of the 228 years saved, 76 still miss a payment on some day. It takes about 45 days to have it: none of the years that it saves runs short before. Pairs of blows that we found to leave it without cash: before 34. With this, 13: 7 of the same and 6 that we had not found before. One of these 6 already fails today, on other start days: sales fall with bank cuts credit. In 5 the bank cuts the credit: with a larger line there is more for the bank to cut. Counted as if it were agreed today.

**Office cleaning.** Of 100 years it gets through 95, between 93 and 95. With steady sales, no single blow is enough, if costs are cut in time: it takes 2.

- Story: The hospital group pays 47 days late and, 15 days later, the bank cancels the credit line. The first payday that it cannot pay in full: 30 January, £45,900 short. Ten days in a row without money start that day. The worst day: 1 March, £63,100 short. It has money again from 2 June. Costs have been cut since 1 March and on the last day of the year they still are: the owner has not been paid £65,500 and machines for £20,200 were not bought. £19,100 of tax waited too, and the £132,000 in the bank on the last day covers it: pay it first, before the owner. The two came in 111 of 10,000 years, of any size; 18 of those ran out.
- First remedy: A bridge of £70,000 from 30 January to 2 June, 123 days: an estimate of the money and of the days, with the same cuts and before fees and interest. It is the £63,100 missing on the worst day and a tenth more. Agree it before, with another bank, because in this year yours cuts the credit; with a large supplier; or with the customer that owes you. It counts on cutting costs on 1 March all the same.
- Remedy of the story: The least money we found with which this year never goes without cash: getting paid sooner. £27,000 in the first year.
- First step: Where to start: agree a bridge before you need it. A bridge of £70,000 from 30 January to 2 June, 123 days: an estimate of the money and of the days, with the same cuts and before fees and interest. It is the £63,100 missing on the worst day and a tenth more. Agree it before, with another bank, because in this year yours cuts the credit; with a large supplier; or with the customer that owes you. It counts on cutting costs on 1 March all the same. Ask what it costs to have it agreed. The yearly plan comes after: getting paid sooner. £27,000 in the first year. That is 32% of what it earns before tax in a normal year. 181 saved, 22 lost: 159 more. Some are lost because it has a price, and because with more money at hand costs are cut later. Every payment is covered in 9,397 years, against 8,924 years today. Of the 181 years saved, 121 still miss a payment on some day. It takes about 14 days to have it: none of the years that it saves runs short before. Pairs of blows that we found to leave it without cash: before 9. With this, 2: 2 of the same. Counted as if it were agreed today.

**Restaurant.** Of 100 years it gets through 97, between 93 and 99. With steady sales, one blow is enough: premises closed.

- Story: The premises close for 90 days. The first payday that it cannot pay in full: 30 April, $90,900 short. Ten days in a row without money start that day. The worst day: 1 July, $785,000 short. It has money again from 6 October. Costs were cut on 30 May and were whole again on 24 February: the owner has not been paid $212,000 and machines for $139,000 were not bought. $103,000 of tax waited too, and the $409,000 in the bank on the last day covers it: pay it first, before the owner. The blow came in 423 of 10,000 years, of any size; 151 of those ran out.
- First remedy: A bridge of $870,000 from 30 April to 6 October, 159 days: an estimate of the money and of the days, with the same cuts and before fees and interest. It is the $785,000 missing on the worst day and a tenth more. Agree it before, with the bank or with a large supplier. It counts on cutting costs on 30 May all the same.
- Remedy of the story: Nothing of the list closes this hole on its own. Insurance for the days closed makes it smaller: from $785,000 to $279,000. $37,000 in the first year. The rest needs a bridge of $310,000 from 30 April to 4 July.

**Lamp importer.** Of 100 years it gets through 99, also with the low and with the high chances. With steady sales, one blow is enough: currency falls.

- Story: The currency falls and all it buys costs 30% more. The first payday that it cannot pay in full: 27 September, PLN 16,200 short. Ten days in a row without money start that day. The worst day: 27 October, PLN 18,500 short. It has money again from 30 October. Costs have been cut since 17 October and on the last day of the year they still are: the owner has not been paid PLN 94,500 and machines for PLN 37,100 were not bought. PLN 40,900 of tax waited too, and the PLN 190,000 in the bank on the last day covers it: pay it first, before the owner. The blow came in 1,718 of 10,000 years, of any size; 45 of those ran out.
- First remedy: A bridge of PLN 21,000 from 27 September to 30 October, 33 days: an estimate of the money and of the days, with the same cuts and before fees and interest. It is the PLN 18,500 missing on the worst day and a tenth more. Agree it before, with the bank or with a large supplier. It counts on cutting costs on 17 October all the same.
- Remedy of the story: The least money we found with which this year never goes without cash: more days to pay suppliers. PLN 7,700 in the first year.
- First step: Where to start: more days to pay suppliers and liability insurance. PLN 8,800 in the first year. Prices of the Netherlands and the United States: ask yours. 22 saved, 2 lost: 20 more. Some are lost because it has a price, and because with more money at hand costs are cut later. Every payment is covered in 9,924 years, against 9,891 years today. Of the 22 years saved, 11 still miss a payment on some day. It takes about 30 days to have it: none of the years that it saves runs short before. Today one blow is enough alone; with this, it is not. Pairs of blows that we found to leave it without cash: before 22. With this, 15: 15 of the same. Counted as if it were agreed today.

**Bookshop.** Of 100 years it gets through 10, between 5 and 13. With steady sales it runs out of cash without any blow.

- Story: If nothing changes, money runs short this year. The first payday that it cannot pay in full: 19 July, $60 short. Ten days in a row without money: from 17 September. The worst day: 16 December, $23,600 short. It does not recover within the year. Costs have been cut since 20 April and on the last day of the year they still are: the owner has not been paid $20,500 and machines for $5,460 were not bought. The business does not pay for itself.
- Paying only the interest for a time, $437 a month instead of $3,900, does not close the $7,600 that is missing on average each month. Cash runs out all the same. A longer loan costs more interest.
- Putting in $91,200 now, $7,600 for each month of a year. It buys a year and does not close the gap: cash would run out in about 19 months.
- Prices 11% higher, if you sell the same.
- The rent $7,600 a month lower: 93% of the $8,200 you pay. Too much for one cost alone: spread it.

**Water laboratory.** Of 100 years it gets through 99, also with the low and with the high chances. With steady sales, we found no set of up to three blows that leaves it without cash, on the dates tried.

- Story: If nothing changes, it gets through the year. In the bank: $2,200,000 → $3,210,000.

**What made us laugh, and was changed before this version**

- *Fire a quarter of the cleaners while cleaning the same offices.* Wages are cut only as far as work is missing; the owner, the machines and the taxes wait first.
- *End a bad year half a million richer.* Costs stayed cut for ever. They go back to normal when the money does.
- *Pay the soap supplier a month later to close a hole of £58,000.* It «worked» because the hole went from eleven days to nine. The remedy of a story now has to leave not one day without money.
- *Ask the bank for a larger line in the story in which the bank cancels the line.* That first step is not offered there, and its bridge is asked of another bank, a supplier or the customer.
- *A cleaning contractor or a haulier that is told to buy liability insurance.* They have it. The examples say so.
- *Start by paying £27,000 a year for a hole of 25 days.* When the first step takes more than a tenth of the profit and the story recovers by itself, the bridge goes first.
- *Fuel «€14,700 dearer a month» for a haulier that has lost a third of its trips.* The story counts the fuel of the trips that are left.
- *A reserve of €359,000 borrowed and left in an account.* Reserves are savings, month by month.
- *The currency and the factory both dearer, on the same boxes.* What is imported gets dearer once.

**What a person of the trade could still object to**

- Discounts are dear: 2% for paying in ten days costs the cleaning company £27,000 a year, 32% of its profit. It is the published usual one; a smaller one agreed with the hospital alone would be cheaper. That is why its first step is the bridge, and the discount comes after.
- When the bank cancels a line it often turns it into a loan. Here it is claimed after 60 days, all of it above the new limit. It is the harsh version and the blow says so.
- The bad case of the hospital is measured on large UK payers, averages over all their suppliers. For one supplier the delay can be longer.
- The haulier has no clause on fuel: it puts almost half of a rise into its prices from the first day. Many have the clause, some customers refuse it, and some countries order it by law. Its story and its example say so.
- A dismissal costs one month of pay (in many countries more), on one day.

## (g) Before and after the last five readers (version 5)

10,000 years. «Before» is core 2.4 (tag core-v2.4). In each step of the slider: money in the first year, years that get through, saved and lost, days to have it, and pairs found. «Now» adds the years that arrive late, which are not counted, and the stricter count: years in which every payment is covered on its day. The table of the version before, with the limit on sales, is in that tag.

| Company | Get through | Every payment covered | What a normal year leaves | Opens with | Steps of the slider |
|---|---|---|---|---|---|
| Refrigerated transport, before | 9,471 | not said | €11,800 | Sales fall + Fuel company dearer | €0: 9,471, 34 pairs; €360: 9,605 (+152 -18, 45 days), 22 pairs; €710: 9,618 (+199 -52, 45 days), 17 pairs; €1,100: 9,652 (+228 -47, 45 days), 13 pairs; €3,700: 9,682 (+249 -38, 45 days), 12 pairs; €7,800: 9,705 (+269 -35, 90 days), 11 pairs |
| Refrigerated transport, now | 9,471 | 9,110 | €10,600 | Sales fall + Fuel company dearer. It is behind 34 of the 529 years that ran out. | €0: 9,471, 9,110 with every payment covered, 34 pairs; €360: 9,605 (+152 -18, 45 days, 0 late), 9,383 with every payment covered, 99 of the saved short on some day, 22 pairs; €710: 9,618 (+199 -52, 45 days, 0 late), 9,404 with every payment covered, 87 of the saved short on some day, 17 pairs; €1,100: 9,652 (+228 -47, 45 days, 0 late), 9,444 with every payment covered, 76 of the saved short on some day, 13 pairs; €3,700: 9,682 (+249 -38, 45 days, 0 late), 9,485 with every payment covered, 90 of the saved short on some day, 12 pairs; €7,800: 9,705 (+269 -35, 90 days, 0 late), 9,536 with every payment covered, 87 of the saved short on some day, 11 pairs |
| Office cleaning, before | 9,480 | not said | £65,200 | Hospital group pays late + Bank cuts credit | £0: 9,480, 9 pairs; £160: 9,488 (+53 -45, 45 days), 9 pairs; £480: 9,534 (+104 -50, 45 days), 5 pairs; £27,000: 9,639 (+181 -22, 14 days), 2 pairs |
| Office cleaning, now | 9,480 | 8,924 | £62,800 | Hospital group pays late + Bank cuts credit. It is behind 6 of the 520 years that ran out. | £0: 9,480, 8,924 with every payment covered, 9 pairs; £160: 9,488 (+53 -45, 45 days, 0 late), 9,070 with every payment covered, 52 of the saved short on some day, 9 pairs; £480: 9,534 (+104 -50, 45 days, 0 late), 9,232 with every payment covered, 68 of the saved short on some day, 5 pairs; £27,000: 9,639 (+181 -22, 14 days, 0 late), 9,397 with every payment covered, 121 of the saved short on some day, 2 pairs |
| Restaurant, before | 9,672 | not said | $328,000 | Premises closed | $0: 9,672, 25 pairs; $4,800: 9,746 (+95 -21, 30 days), 21 pairs; $48,300: 9,781 (+124 -15, 90 days), 22 pairs |
| Restaurant, now | 9,672 | 9,224 | $321,000 | Premises closed. It is behind 146 of the 328 years that ran out: more than any other of the same size that we found. | $0: 9,672, 9,224 with every payment covered, 25 pairs; $4,800: 9,746 (+95 -21, 30 days, 0 late), 9,474 with every payment covered, 86 of the saved short on some day, 21 pairs; $48,000: 9,767 (+112 -17, 30 days, 0 late), 9,434 with every payment covered, 83 of the saved short on some day, 23 pairs |
| Lamp importer, before | 9,935 | not said | PLN 236,000 | Currency falls | PLN 0: 9,935, 22 pairs; PLN 8,800: 9,955 (+22 -2, 30 days), 15 pairs; PLN 30,200: 9,971 (+37 -1, 90 days), 14 pairs |
| Lamp importer, now | 9,935 | 9,891 | PLN 232,000 | Currency falls. It is behind 42 of the 65 years that ran out: more than any other of the same size that we found. | PLN 0: 9,935, 9,891 with every payment covered, 22 pairs; PLN 8,800: 9,955 (+22 -2, 30 days, 0 late), 9,924 with every payment covered, 11 of the saved short on some day, 15 pairs; PLN 118,000: 9,975 (+40 -0, 30 days, 0 late), 9,964 with every payment covered, 9 of the saved short on some day, 7 pairs |
| Bookshop, before | 993 | not said | -$90,600 | - | $0: 993, 65 pairs; $2,600: 1,504 (+526 -15, 14 days), 65 pairs; $5,790: 1,701 (+714 -6, 30 days), 65 pairs; $11,000: 1,952 (+962 -3, 30 days), 65 pairs; $13,600: 2,432 (+1443 -4, 30 days), 65 pairs; $19,800: 2,688 (+1697 -2, 30 days), 65 pairs |
| Bookshop, now | 993 | 437 | -$91,100 | - | $0: 993, 437 with every payment covered, 65 pairs; $2,600: 1,504 (+526 -15, 14 days, 0 late), 751 with every payment covered, 517 of the saved short on some day, 65 pairs; $5,790: 1,700 (+713 -6, 30 days, 1 late), 887 with every payment covered, 649 of the saved short on some day, 65 pairs; $11,000: 1,951 (+961 -3, 30 days, 1 late), 1,085 with every payment covered, 755 of the saved short on some day, 65 pairs; $13,600: 2,431 (+1442 -4, 30 days, 1 late), 1,385 with every payment covered, 990 of the saved short on some day, 65 pairs; $19,800: 2,687 (+1696 -2, 30 days, 1 late), 1,538 with every payment covered, 1096 of the saved short on some day, 65 pairs |
| Water laboratory, before | 9,952 | not said | $1,020,000 | - | $0: 9,952, 0 pairs |
| Water laboratory, now | 9,952 | 9,949 | $1,010,000 | - | $0: 9,952, 9,949 with every payment covered, 0 pairs |

- **Refrigerated transport.** No year moves, and none arrives late: its first missed payment is on day 89 at the earliest, and its plans take 45 or 90 days. What is new is the other half of each figure: of the years that a step saves, about a third or more still miss a payment on some day.
- **Office cleaning.** No year moves, and none arrives late. Most of the years that its steps save still miss a payment on some day.
- **Restaurant.** The last step changes: the one before takes 90 days to have, and four of the years that it saved run short sooner. With those out it gets 9,777 years through, and the step that we find now, a little cheaper and in place in 30 days, 9,767.
- **Lamp importer.** The last step changes for the same reason: the one before was fixed prices, that take 90 days to have, and 15 of the years that it saved run short sooner.
- **Bookshop.** One year arrives late in four of its steps.
- **Water laboratory.** Nothing moves.
- **What a normal year leaves** changes in every one because the line of sales counted 365.25 days and the year has 365. The simulation always had 365.
- **The years without a plan and the count of blows** are the same in 200 companies of the bankruptcy test, to the last digit of what `runPlain` gives (fingerprint f0ec0705 before and after), so evidence/real-engine and evidence/private-companies do not change.

**The limit on sales (1.5 times the normal month).** In the library 5.6% of the months are over it: 4.5% in bars and restaurants of Texas, 8.3% in listed companies of Taiwan, 12.2% in car services of New York, 0.5% in liquor shops of Oregon. It is rare and it does happen: 4.45% of the real months of the exam are over it too. It is an assumption about what a company can make, not a finding. The exam of evidence/sales, repeated with it on the same 6,000 futures: years down over 30%, 5.4% (5.1% without the limit, 6.2% real); level of the average year 0.984 (1.027 without, 0.996 real); years 20% over normal, 8.6% (11.8% without, 9.4% real). What gets worse: the loss, 11.75 (11.41 without), and the band of 95%, that holds 89.9% of the months (93.4% without).

## What this cannot check

- The simulated share is not a probability of closing (CLAIMS.md): in the test with listed companies, where the simulation said 98%, 4.8% went bankrupt.
- The year is 365 days. Taxes are paid in twelve parts, not when each country wants them. Sales tax only counts as what is owed on the first day.
- Dates: every blow alone starts on 37 days of the year, and every pair on the 1,369 combinations of them. Sets of three, only among the 12 blows that leave least money, on a calendar of 204 combinations, and around the worst ones for the 20 that come closest. Other days could break a company that gets through these.
- The plans are found by a search on a sample of the years, and counted whole afterwards. A step of the slider is the best we found up to that price, and there can be a better one: with the reserve of the owners added to the last step, the haulier would get 46 more years of 10,000 through and the restaurant 36, for more money kept apart. For the haulier it is 9,751 instead of 9,705: 98 of 100 instead of 97.
- The typical figures are averages of US tax returns and EU turnover: they are not a real company, and firms that close or do not file are missing from them.
- Speed: the slowest of these 30 companies took 59.3 s with 2,000 years, on a busy computer.
