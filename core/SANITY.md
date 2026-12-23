# Do the results make sense?

Written by `node core/tools/sanity.ts`: every figure below is computed there. 3,000 random years for each company unless it says otherwise, 10,000 in (e) and (f). «Runs out» = cannot pay its bills for ten days in a row.

## In short
1. **The typical company of a sector gets through.** It runs out in 3.6% of the years (small), 2.7% (medium) and 2.6% (large), on average over twelve sectors. Nothing was tuned to reach it.
2. **A mixed population runs out in 10.2% of the years.** 76% with the usual margin, 24% losing 3% of their sales, and cash from almost none to twice the usual. In reality 9.2% of companies of the European Union close in a year for any reason, and 0.5% of those of England and Wales become insolvent. It should be above insolvencies: owners put in money, delay taxes or sell, and none of that is here. That the first two figures are close is a coincidence: they do not measure the same thing.
3. **7 of the 12 typical companies need only one blow, and that is not a contradiction.** «One blow» is the case one in ten of that blow, on its worst day. It is rare. The random years draw it at its real pace.
4. **What moves the result most is the company, not our assumptions**: cash, margin and the yearly chance of the blows. The links between blows that are assumptions move it by 0.7 points at most in the six examples.
5. **A reviewer in the role of a finance director (an AI, not a person) brought three companies and worked one out by hand, apart from this program.** With the same assumptions the program finds the same figure, to the euro (section e).

## (a) Typical companies

Every figure is the typical one of `data/sectors.json`: no loans, no credit line, liability insurance in place, tax at the average rate of the OECD (the euro has many countries), and as much spent on machines as the sector wears out. Sellers to firms (software, factories, builders, carriers, professionals, farms) have a customer of 28% of sales and another of 12%, the middle case of the source. Sales a year: 0.4, 3 and 20 million euros.

| Sector | Margin before tax and machines | Days of cash | Runs out: small | medium | large | Medium, cash of the lowest quarter | Medium, losing 3% of sales | Medium, sales alone, no blow | Blows needed | Enough on its own, at its bad case |
|---|---|---|---|---|---|---|---|---|---|---|
| food | 6.5% | 16 | 5.9% | 2.6% | 2.6% | 5.2% | 7.3% | 0.5% | 1 | Cyberattack, Premises closed |
| retail | 3.1% | 19 | 5.2% | 4.8% | 4.7% | 10.5% | 20.2% | 0.2% | 1 | Main supplier dearer, Other suppliers dearer, Key person leaves |
| software | 5.9% | 33 | 3.3% | 3.0% | 2.9% | 7.3% | 6.2% | 1.6% | 2 | - |
| manufacturing | 10.9% | 28 | 1.4% | 1.4% | 1.3% | 2.6% | 6.9% | 1.1% | 2 | - |
| construction | 7.9% | 20 | 2.8% | 2.1% | 2.0% | 8.2% | 14.9% | 0.8% | 2 | - |
| transport | 7.6% | 27 | 3.6% | 3.4% | 3.4% | 6.6% | 9.6% | 2.5% | 2 | - |
| health services | 12.3% | 30 | 0.8% | 0.5% | 0.5% | 1.4% | 1.2% | 0.0% | 1 | Cyberattack, Premises closed |
| education | 9.7% | 27 | 1.2% | 0.9% | 0.8% | 2.5% | 3.2% | 0.2% | 1 | Cyberattack, Premises closed |
| tourism | 20.1% | 27 | 4.7% | 3.6% | 3.6% | 12.3% | 17.5% | 2.6% | 1 | Cyberattack, Premises closed |
| farming | 11.3% | 27 | 7.3% | 5.7% | 5.6% | 67.9% | 83.2% | 2.8% | 1 | Largest customer goes bust, Largest customer pays late, Cyberattack, Key person leaves, Premises closed |
| professional services | 12.6% | 33 | 1.4% | 1.3% | 1.3% | 2.4% | 4.3% | 1.0% | 2 | - |
| repairs | 8.1% | 18 | 5.3% | 3.1% | 2.9% | 6.5% | 7.8% | 1.4% | 1 | Cyberattack, Premises closed |

A population of companies of one million, twelve sectors together (1,200 years each):

| Cash | Share of companies | Usual margin (76%) | Losing 3% of sales (24%) |
|---|---|---|---|
| two days (14% say they have no reserves, ONS) | 14% | 22.5% | 57.3% |
| low of the sector | 23% | 11.5% | 26.5% |
| typical of the sector | 38% | 2.7% | 15.4% |
| high of the sector | 25% | 0.7% | 2.0% |

All together: **10.2%**; only the profitable ones: 7.0%. The 76% is the share of UK small employers that made a profit in 2025 (Longitudinal Small Business Survey). The loss of 3% and how cash is spread are ours.

**What stands out**

- *The hardest at medium size*: farming (5.7%), retail (4.8%), tourism (3.6%). *The easiest*: professional services (1.3%), education (0.9%), health services (0.5%).
- *Losing 3% of sales hurts most* farming (83.2%) and retail (20.2%). In version 1 those companies looked better: they cut a fifth of their wages without any work missing. Now wages are only cut as far as there is less work.
- *Farms* pay for seed, feed and fertilizer about five months before they sell (151 days of stock in the source). With the cash of the lowest quarter a normal year already comes down to nothing before the harvest, and one weak month is enough. Real farms use a seasonal loan, and in this table nobody has a credit line.
- *With the cash of the lowest quarter* the twelve run out in 11.1% of the years on average, against 2.7% with the usual cash.
- *Sales alone, without a blow*, run a medium company out in 1.2% of the years on average: real stretches of sales hold long slumps.
- *In dollars small companies run out in 3.7% of the years, against 3.6% in euros*: the bad case of a claim is 160,000 dollars in the United States and 20,643 pounds in the United Kingdom, each from its own source. It weighs less than in version 1, because a claim is paid about 300 days after it arrives.

## (b) More of what helps, never worse

Years that get through, six examples.

| Company | Half the cash | As it is | Cash x 1.5 | Cash x 2 | Suppliers wait 15 days more | The same, without the cash of those days | Largest customer weighs half |
|---|---|---|---|---|---|---|---|
| Refrigerated transport | 91.1% | 94.0% | 95.8% | 96.4% | 96.1% | 94.7% | 95.1% |
| Office cleaning | 92.6% | 94.6% | 95.0% | 95.6% | 94.5% | 94.6% | 94.8% |
| Restaurant | 92.5% | 97.1% | 98.1% | 98.8% | 97.7% | 95.9% | 97.1% |
| Lamp importer | 91.7% | 99.3% | 99.7% | 99.8% | 99.5% | 99.4% | 99.3% |
| Bookshop | 1.1% | 10.7% | 27.6% | 47.3% | 30.1% | 14.4% | 11.4% |
| Water laboratory | 99.0% | 99.6% | 99.9% | 100.0% | 99.6% | 99.6% | 99.6% |

- Cash always helps.
- **Longer terms help mostly through the cash that they leave once.** With the longer terms already in the books and no extra cash (the column before the last) the company moves by 3.7 points at most, up or down: the bills change month, and when sales fall those of better months are still due. That is why the protection adds those days of purchases once, on day 0, and never every year.
- A smaller largest customer helps where there is one, and changes nothing where there is none.

## (c) How much the assumptions weigh

Years that get through.

| Company | As shown | Only measured links | No links | Low chances | High chances | Common crisis one year in 19 | A year like 2020 | Sales of the sector -5% | Simple formula for sales | Five other seeds, 10,000 years |
|---|---|---|---|---|---|---|---|---|---|---|
| Refrigerated transport | 94.0% | 94.6% | 95.1% | 95.6% | 86.6% | 93.7% | 88.2% | 93.1% | 98.9% | 94.2% to 94.7% |
| Office cleaning | 94.6% | 94.8% | 95.8% | 95.0% | 92.2% | 93.9% | 87.1% | 91.8% | 99.7% | 94.7% to 95.2% |
| Restaurant | 97.1% | 97.1% | 97.1% | 99.0% | 92.8% | 93.6% | 36.0% | 95.8% | 98.6% | 96.6% to 97.0% |
| Lamp importer | 99.3% | 99.3% | 99.3% | 99.7% | 98.9% | 99.2% | 99.1% | 99.3% | 99.3% | 99.3% to 99.4% |
| Bookshop | 10.7% | 10.8% | 10.8% | 13.7% | 5.1% | 10.8% | 13.4% | 4.3% | 7.2% | 10.0% to 10.5% |
| Water laboratory | 99.6% | 99.6% | 99.6% | 99.6% | 99.6% | 99.6% | 99.4% | 99.6% | 100.0% | 99.5% to 99.6% |

- **Links between blows weigh little**: 1.2 points at most. Leaving out the ones that are assumptions moves the result by 0.7 points at most.
- **Chances weigh more**: up to 9.0 points between low and high. These are other kinds of company and other places, all blows at once: they are the edges, not an error band. That range goes beside the large figure.
- **A year like 2020** takes 61.0 points from «Restaurant» and 7.5 points from «Office cleaning». It is one crisis in 19 years of data and it says little about how often. The switch is off unless asked, and the page says that years like 2020 are not among them.
- **Another seed** moves the result by 0.6 points at most with 10,000 years: the figure can be shown as a whole number, and the last digit may change.

## (d) Which protections win

30 companies: the six examples and 24 typical ones with the cash of the lowest quarter. Price as a share of yearly sales.

| Protection | In some plan | In the first step | In the plan «no two blows» | Price there (middle case) | Does not show in a year | Cannot be used |
|---|---|---|---|---|---|---|
| credit_line | 26 | 24 | 0 | - | 0 | 3 |
| supplier_terms | 22 | 12 | 2 | 0.87% | 0 | 0 |
| cyber_cover | 18 | 1 | 4 | 0.26% | 0 | 1 |
| business_interruption | 15 | 6 | 2 | 0.53% | 0 | 2 |
| cash_reserve | 12 | 1 | 1 | 0.00% | 0 | 0 |
| cross_training | 11 | 0 | 2 | 0.37% | 0 | 0 |
| faster_collection | 9 | 1 | 2 | 1.00% | 0 | 7 |
| variable_costs | 7 | 1 | 0 | - | 0 | 0 |
| price_contracts | 5 | 2 | 1 | 0.45% | 0 | 0 |
| customer_cap | 2 | 0 | 1 | 1.13% | 12 | 16 |
| second_supplier | 2 | 0 | 1 | 0.37% | 27 | 1 |
| liability_insurance | 2 | 1 | 0 | - | 0 | 27 |
| second_channel | 1 | 0 | 1 | 1.61% | 0 | 29 |
| credit_insurance | 0 | 0 | 0 | - | 0 | 14 |
| spare_equipment | 0 | 0 | 0 | - | 0 | 30 |

- **26 of the 30 get a first step; 25 have no plan against every pair** of blows that does not count on a new credit line, 1 do not need one, and for 4 one was found, at 3.0% of yearly sales in the middle case. Version 1 found one for almost everybody by borrowing a reserve and leaving it in an account: that advice is gone.
- **The reserve is savings now, and it shows**: it is in some plan of 12 companies. In its first months it protects little. That is true of real reserves too.
- **The credit line is in some plan of 26 companies.** It is cheap to hold and it is debt: in 26 companies some of the years that come back end owing the bank, and the plan says how many and how much. No mark counts on it: three in four credit lines of small US firms last a year or less (New York Fed).
- **A second supplier and less weight of the largest customer** do not pay back within twelve months, and the page says that they are still sound, with the reason. It does not say «not worth it».

## (e) The companies of a reviewer in the role of a finance director

The reviewer is an AI that read version 1 without knowing the project, asked to do it as a finance director would. Its three companies are invented. What it expected is from its report on version 1; what could not be typed then (staff that leaves with the contract, goods paid before the sale) can be typed now.

| Company | The reviewer expected | Version 2 |
|---|---|---|
| Office cleaning, 150 people, €4.2 million | 98 of 100, one pair: the hospital pays late and the bank closes the line | With the sales of the typical professional firm: 95, between 94 and 95; 7 pairs. With its own steady months of sales: 99, also with the low and with the high chances; 3 pairs. Staff gets 10% dearer and, 150 days later, the bank cancels the credit line: cash runs out on 27 October, 299 days after the first blow. It does not recover within the year: up to €122,000 is missing. |
| The same, wages that stay when a customer leaves | 90 of 100 in version 1, «where I laugh» | With its own steady sales: 98, between 88 and 99; 21 pairs |
| Electrical installer, 40 people, €260,000 of its line used | 83 of 100, Builder A going bust is enough, the bank behind half of the bad years; never tell it to borrow | 89, between 76 and 91. Enough on their own: Builder A goes bust, Bank cuts credit. The bank is behind 40% of the bad years. No plan borrows: «It already uses 52% of the line it has: a bank would hardly give more now.» |
| Toy importer, goods paid 100 days ahead, €700,000 in cash | Its worst month is September, before the season | Gets through a normal year; lowest point €136,000 on day 269, at the end of September. Of 100 random years: 79, between 79 and 82 |
| The same with €400,000 in cash | €52,000 short at the end of September, by hand | With the assumptions of that calculation €51,962 short on day 269: the same figure. With taxes, machines and the freight paid ahead too: Short of €145,000 at worst, for 48 days in all. Then it recovers, from 29 October. |

- The cleaning company comes out harsher than expected until it types its own sales: contracts move less than the stretches of its sector, and the library has no cleaning company. The page asks for twelve months of sales, and it is worth it.
- The expected pair no longer breaks the cleaning company because a late customer is now 47 days late in the bad case, as measured, and not 73. The other half of it, the bank, is still in it.
- With its own steady sales it has 3 pairs and not the one expected: since version 3 each pair is also looked for on the days around its worst ones.
- Version 1 said that the importer was fine, because goods were paid as they were sold.

## (f) Would an experienced person laugh at any plan? Does the main story hold for somebody of the trade?

All the advice that the six examples give, as the page prints it. It was read line by line with those two questions.

**Refrigerated transport.** Of 100 years it gets through 94, between 86 and 96. With normal sales it takes two blows to leave it without cash.

- Story: Sales fall 34% and the fuel company gets 26% dearer: cash runs out on 29 July, 209 days after the first blow. It does not recover within the year: up to €81,200 is missing. The two came in 466 of 10,000 years, of any size; 122 of those ran out.
- Remedy of the story: The least money we found with which this year never goes without cash: more days to pay suppliers and fixed prices. €24,600 in the first year.
- First step: Where to start: a credit line of €206,000 in all. €1,100 in the first year. The pairs of blows that leave it without cash go from 30 to 9. Many banks would offer less, most ask the owners to sign for it, and they can cut it. 223 of the 226 years that come back end owing the bank, €153,000 on average.

**Office cleaning.** Of 100 years it gets through 95, between 93 and 95. With normal sales it takes two blows to leave it without cash.

- Story: The hospital group pays 47 days late and the bank cancels the credit line: cash runs out on 1 March, 59 days after the first blow. Short of £56,300 at worst, for 25 days in all. Then it recovers, from 2 June. The two came in 111 of 10,000 years, of any size; 18 of those ran out.
- First remedy: A bridge of £62,000 from 1 March to 2 June: 93 days. Agree it before, with the bank, with a large supplier or with the customer that owes you.
- Remedy of the story: The least money we found with which this year never goes without cash: getting paid sooner. £27,000 in the first year.
- First step: Where to start: agree a bridge of £62,000 before you need it, for 93 days, from 1 March to 2 June. In this year the hole closes by itself after that. Ask what it costs to have it agreed. The yearly plan comes after: getting paid sooner. £27,000 in the first year, 32% of what it earns before tax in a normal year. The pairs of blows that leave it without cash go from 9 to 2.

**Restaurant.** Of 100 years it gets through 97, between 93 and 99. With normal sales, one blow is enough to leave it without cash.

- Story: The premises close for 90 days: cash runs out on 30 April, 29 days after it starts. Short of $785,000 at worst, for 149 days in all. Then it recovers, from 6 October. The blow came in 423 of 10,000 years, of any size; 151 of those ran out.
- First remedy: A bridge of $870,000 from 30 April to 6 October: 159 days. Agree it before, with the bank, with a large supplier or with the customer that owes you. It counts on cutting costs on 30 May all the same.
- Remedy of the story: Nothing of the list closes this hole on its own. Insurance for the days closed makes it smaller: from $785,000 to $279,000. $37,000 in the first year. The rest needs a bridge of $310,000 from 30 April to 4 July.

**Lamp importer.** Of 100 years it gets through 99, also with the low and with the high chances. With normal sales, one blow is enough to leave it without cash.

- Story: The currency falls and all it buys costs 30% more: cash runs out on 27 September, 89 days after it starts. Short of PLN 18,500 at worst, for 15 days in all. Then it recovers, from 30 October. The blow came in 1,718 of 10,000 years, of any size; 46 of those ran out.
- First remedy: A bridge of PLN 21,000 from 27 September to 30 October: 33 days. Agree it before, with the bank, with a large supplier or with the customer that owes you. It counts on cutting costs on 17 October all the same.
- Remedy of the story: The least money we found with which this year never goes without cash: more days to pay suppliers. PLN 7,700 in the first year.
- First step: Where to start: more days to pay suppliers. PLN 7,700 in the first year. Today one blow is enough to leave it without cash; with this, none is. The pairs of blows that leave it without cash go from 21 to 14.

**Bookshop.** Of 100 years it gets through 10, between 5 and 13. With normal sales it runs out of cash without any blow.

- Story: If nothing changes, cash runs out on 17 September.
- Spreading the loan over more months helps, but it is not enough by itself: the payments are $3,900 a month and $7,600 is missing.
- Putting in $91,200 now, $7,600 for each month of a year. It buys a year and does not close the gap: cash would run out in about 19 months.
- Prices 11% higher, if you sell the same.
- The rent $7,600 a month lower: 93% of the $8,200 you pay. Too much for one cost alone: spread it.

**Water laboratory.** Of 100 years it gets through 99, also with the low and with the high chances. With normal sales, we found no set of up to three blows that leaves it without cash, on the dates tried.

- Story: If nothing changes, it gets through the year and ends with more money than it started.

**What made us laugh, and was changed before this version**

- *Fire a quarter of the cleaners while cleaning the same offices.* Wages are cut only as far as work is missing; the owner, the machines and the taxes wait first.
- *End a bad year half a million richer.* Costs stayed cut for ever. They go back to normal when the money does.
- *Pay the soap supplier a month later to close a hole of £58,000.* It «worked» because the hole went from eleven days to nine. The remedy of a story now has to leave not one day without money.
- *Ask the bank for a larger line in the story in which the bank cancels the line.* That first step is not offered there.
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

## (g) Before and after the second blind review (version 3)

The same six examples, 10,000 years. «Before» is commit 8716635. The reasons were measured by taking one correction away at a time.

| Company | Years that get through | Blows needed | Pairs that end without cash | Smallest set: day and missing money | Bridge | Steps of the slider: money in the first year and years |
|---|---|---|---|---|---|---|
| Refrigerated transport, before | 9,447 | 2 | 25 | 29 July, €81,200 | - | €0: 9,447; €710: 9,586; €2,400: 9,621; €3,700: 9,681; €7,800: 9,705; €32,500: 9,748 |
| Refrigerated transport, now | 9,442 | 2 | 30 | 29 July, €81,200 | - | €0: 9,442; €360: 9,574; €710: 9,586; €1,100: 9,621; €3,700: 9,682 |
| Office cleaning, before | 9,514 | 2 | 7 | 1 March, £56,300 | £62,000, 93 days | £0: 9,514; £27,000: 9,659; £27,500: 9,701 |
| Office cleaning, now | 9,480 | 2 | 9 | 1 March, £56,300 | £62,000, 93 days | £0: 9,480; £160: 9,488; £480: 9,534; £27,000: 9,639 |
| Restaurant, before | 9,687 | 1 | 24 | 30 April, $785,000 | $870,000, 159 days | $0: 9,687; $4,800: 9,748; $26,300: 9,768 |
| Restaurant, now | 9,672 | 1 | 25 | 30 April, $785,000 | $870,000, 159 days | $0: 9,672; $4,800: 9,746; $48,300: 9,780 |
| Lamp importer, before | 9,903 | 1 | 20 | 27 September, PLN 18,500 | PLN 21,000, 33 days | PLN 0: 9,903; PLN 7,700: 9,926; PLN 36,800: 9,966; PLN 92,800: 9,990 |
| Lamp importer, now | 9,933 | 1 | 21 | 27 September, PLN 18,500 | PLN 21,000, 33 days | PLN 0: 9,933; PLN 7,700: 9,951; PLN 29,100: 9,970 |
| Bookshop, before | 1,022 | 0 | 65 | 17 September | - | $0: 1,022; $2,600: 1,537; $5,790: 1,737; $7,400: 1,968; $13,600: 2,445; $19,700: 2,664 |
| Bookshop, now | 1,019 | 0 | 65 | 17 September | - | $0: 1,019; $2,600: 1,536; $5,790: 1,736; $7,400: 1,967; $13,600: 2,445; $19,800: 2,717 |
| Water laboratory, before | 9,952 | none found | 0 | - | - | $0: 9,952 |
| Water laboratory, now | 9,952 | none found | 0 | - | - | $0: 9,952 |

- **Refrigerated transport.** Five more pairs: all of them on the dates around the worst ones (finding 38); on the old dates there are still 25. Five years fewer: three because costs that come back are part of the ledger now (31), the rest from the wage cut (1). The step of €32,500 is gone: the bank no longer lends on invoices that a discount already turned into money, and that plan gives 9,687 now (48). The one of €7,800 still gives 9,705; the search leaves it out because it adds about 20 years of 10,000, its limit for another step.
- **Office cleaning.** Of the 34 years fewer, 28 are the wage cut, decided with what is known that day and not with the rest of the year (1), and four the costs that come back (31). The two new pairs come from the finer dates (38). The discount and the credit line no longer count the same invoices twice (48). The slider had one more step, of £26,960, that printed the same price as the one of £27,000 and got 87 fewer years through: two steps that print the same price are one now.
- **Restaurant.** Fifteen years fewer: ten because costs that come back are part of the ledger (31), five from the wage cut (1). One new pair from the finer dates (38).
- **Lamp importer.** Thirty more years, all of them because the currency and the prices of the same factory no longer rise twice in one year (28). One new pair from the finer dates (38).
- **Bookshop.** Three years fewer: costs that come back (31). The result of its normal year was the one of the day on which it ran out; now it is the one of the last day, 7,500 dollars worse (40).
- **Water laboratory.** Nothing moves.

The smallest set of each company, its day and its missing money are the same as before: that part of each story does not change. The counts of pairs and the steps of the slider do.

## What this cannot check

- The simulated share is not a probability of closing (CLAIMS.md): in the test with listed companies, where the simulation said 98%, 4.8% went bankrupt.
- The year is 365 days. Taxes are paid in twelve parts, not when each country wants them. Sales tax only counts as what is owed on the first day.
- Dates: every blow alone starts on 37 days of the year; pairs on six days and 0, 30, 60 or 90 days apart, and then on the days around their worst ones. Other days could break a company that gets through these.
- The plans are found by a search on a sample of the years, and counted whole afterwards. A step of the slider is the best we found up to that price, and there can be a better one: with the reserve of the owners added to the last step, the haulier would get 42 more years of 10,000 through and the restaurant 30. The rounded figure is the same.
- The typical figures are averages of US tax returns and EU turnover: they are not a real company, and firms that close or do not file are missing from them.
- Speed: the slowest of these 30 companies took 6.9 s with 2,000 years, on a busy computer.
