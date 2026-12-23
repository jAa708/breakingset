# Do the results make sense?

Written by `node core/tools/sanity.ts`: every figure below is computed there. 3,000 random years for each company unless it says otherwise. «Runs out» = cannot pay its bills for ten days in a row.

## In short
1. **The typical company of a sector gets through.** It runs out in 3.0% of the years (small), 1.8% (medium) and 1.7% (large), on average over twelve sectors. Nothing was tuned to reach it.
2. **A mixed population runs out in 5.6% of the years.** 76% with the usual margin, 24% losing 3% of their sales, and cash from almost none to twice the usual. In reality 9.2% of companies of the European Union close in a year for any reason, and 0.5% of those of England and Wales become insolvent. It is the right order, and it should be above insolvencies: owners put in money, stop paying themselves for longer, delay taxes or sell, and none of that is here.
3. **Most typical companies need one blow (7 of 12), and that is not a contradiction.** «One blow» is the case one in ten of that blow, on its worst day. It is rare. The random years draw it at its real pace.
4. **What moves the result most is the company, not our assumptions**: cash, margin and the yearly chance of the blows. The links between blows that are assumptions move it by 0.4 points at most in the six examples.

## (a) Typical companies

Every figure is the typical one of `data/sectors.json`: no loans, no credit line. Sellers to firms (software, factories, builders, carriers, professionals, farms) have a customer of 28% of sales and another of 12%, the middle case of the source. Sales a year: 0.4, 3 and 20 million euros.

| Sector | Margin | Days of cash | Runs out: small | medium | large | Medium, cash of the lowest quarter | Medium, losing 3% of sales | Medium, sales alone, no blow | Blows needed | Enough on its own, at its bad case |
|---|---|---|---|---|---|---|---|---|---|---|
| food | 6.5% | 16 | 5.7% | 2.5% | 2.2% | 3.7% | 5.5% | 0.5% | 1 | Cyberattack, Premises closed |
| retail | 3.1% | 19 | 3.0% | 1.9% | 1.6% | 4.9% | 9.4% | 0.0% | 1 | Key person leaves |
| software | 5.9% | 33 | 3.0% | 2.4% | 2.2% | 6.1% | 5.9% | 1.4% | 2 | - |
| manufacturing | 10.9% | 28 | 0.9% | 0.5% | 0.4% | 1.4% | 5.9% | 0.0% | 2 | - |
| construction | 7.9% | 20 | 3.0% | 1.8% | 1.7% | 5.8% | 14.6% | 0.8% | 2 | - |
| transport | 7.6% | 27 | 3.5% | 2.8% | 2.7% | 5.2% | 8.5% | 2.2% | 2 | - |
| health services | 12.3% | 30 | 1.1% | 0.3% | 0.3% | 0.7% | 1.2% | 0.0% | 1 | Premises closed |
| education | 9.7% | 27 | 1.4% | 0.6% | 0.5% | 2.2% | 2.6% | 0.0% | 1 | Cyberattack, Premises closed |
| tourism | 20.1% | 27 | 4.0% | 2.9% | 2.8% | 4.4% | 8.8% | 2.2% | 1 | Cyberattack, Premises closed |
| farming | 11.3% | 27 | 2.5% | 1.5% | 1.5% | 3.4% | 7.6% | 0.9% | 1 | Key person leaves, Premises closed |
| professional services | 12.6% | 33 | 2.0% | 1.2% | 1.2% | 2.2% | 4.4% | 1.0% | 2 | - |
| repairs | 8.1% | 18 | 5.4% | 3.0% | 2.7% | 4.6% | 6.4% | 1.5% | 1 | Cyberattack, Premises closed |

A population of companies of one million, twelve sectors together (1,200 years each):

| Cash | Share of companies | Usual margin (76%) | Losing 3% of sales (24%) |
|---|---|---|---|
| two days (14% say they have no reserves, ONS) | 14% | 10.5% | 37.2% |
| low of the sector | 23% | 4.2% | 16.8% |
| typical of the sector | 38% | 2.1% | 7.4% |
| high of the sector | 25% | 0.8% | 1.9% |

All together: **5.6%**; only the profitable ones: 3.4%. The 76% is the share of UK small employers that made a profit in 2025 (Longitudinal Small Business Survey). The loss of 3% and how cash is spread are ours.

**Strange numbers, explained**

- *Shops have the thinnest margin (3.1%) and still get through.* 77 of every 100 they sell are purchases, which stop when sales stop: their fixed costs are small. It shows when something else is wrong: with little cash they run out in 4.9% of the years, and losing money in 9.4%.
- *Builders suffer most from losing money* (14.6%). Their sales move the most, and late payment is more frequent there. Their margin of 7.9% is what holds them.
- *Whoever needs its premises needs one blow* (food, health services, education, tourism, farming, repairs). Ninety days closed are more than their cash. The chance is 4.4% a year and only one closure in ten lasts that long.
- *A cyberattack is enough on its own for 4 of them.* Its bad case stops every sale for 45 days, and that share is an assumption: no source gives it. A person who says «a fifth of my sales stop without computers» gets another answer.
- *Small ones run out more, probably less than in reality.* A claim costs the same to everybody, and a small company depends more on one person. In kitchens the sales of small ones also move more, and that is measured: 5.7% against 2.2%. For the other sectors the library does not know it, so size should weigh more than it does here.
- *In dollars small companies run out more* (4.0% against 3.0% in euros): the bad case of a claim is 160,000 dollars in the United States and 20,643 pounds in the United Kingdom, each from its own source.
- *A company that loses 3% of its sales gets through most years.* Costs are cut (a fifth of the payroll, three tenths of the other costs) and the owner stops being paid: that is more than 3% of sales. With little to cut, the examples show the opposite (the bookshop).

**What was looked for and corrected before this table** (with a reason each, never to make it look better)

- *Counting twice.* The real sales already hold the falls, so `sales_fall` is not drawn in the random years. The links that lead to it are off there too. A customer that leaves is drawn on top: the libraries are mostly bars and restaurants, which have no large customers.
- *Claims.* A first version drew every «legal problem» of the UK survey (38% a year) and claims came out as the first cause of trouble. The most common of those problems are unpaid or bad goods, which are other blows here, and fewer than half had a cost. The yearly chance went back to 10.5%, the source's typical, with the sizes of the UK survey.
- *Closed premises.* The source's «share of yearly sales lost» is the value of all the losses, damage included. Reading it as lost sales meant 252 days closed in the bad case. The length of closures of the same surveys is used: 90 days. Repairs are taken as insured, and the page must say so.
- *Borrowed money.* A reserve on credit and a credit line of any size won every search, because a year ends before the debt is paid. Now a loan has to fit in the surplus of a normal year and a line in a tenth of yearly sales, a company that loses money gets neither, and every plan says how much it borrows and what it still owes at the end.
- *Winning by costing money.* A second trained person «cured» a customer that pays late: its price left less room, the owner of the simulation noticed earlier and cut costs sooner. Now a year, or a set of blows, only counts for the protections that answer one of its blows or bring cash.
- *Price rises.* World prices reach an invoice by half (assumption) and 47% is passed on to customers (Federal Reserve Bank of Atlanta).

## (b) More of what helps, never worse

Years that get through, six examples.

| Company | Half the cash | As it is | Cash x 1.5 | Cash x 2 | Suppliers wait 15 days more | The same, without the cash of those days | Largest customer weighs half |
|---|---|---|---|---|---|---|---|
| Refrigerated transport | 92.0% | 95.3% | 96.4% | 96.9% | 96.3% | 94.8% | 95.8% |
| Restaurant | 94.7% | 97.0% | 98.1% | 98.7% | 97.7% | 96.3% | 97.0% |
| Bookshop | 5.4% | 19.3% | 39.5% | 60.9% | 36.3% | 18.1% | 19.8% |
| Water laboratory | 99.2% | 99.8% | 100.0% | 100.0% | 99.8% | 99.7% | 99.8% |
| Knitwear factory | 94.4% | 96.3% | 97.5% | 98.0% | 97.9% | 95.9% | 98.3% |
| Online lamp seller | 97.4% | 99.1% | 99.7% | 99.8% | 99.5% | 98.6% | 99.1% |

- Cash always helps. One known exception, too small to be seen here: a company with more room cuts costs later, and in a few years that costs it more (decision S14 of the engine).
- **Longer terms help only through the cash that they leave once.** With the longer terms already in the books and no extra cash (the column before the last) the company is the same within a tenth of a point, or worse: when sales fall, the bills of better months are still due. That is why the protection adds those days of purchases once, on day 0, and never every year.
- A smaller largest customer helps where there is one, and changes nothing where there is none.

## (c) How much the assumptions weigh

Years that get through.

| Company | As shown | Only measured links | No links | Low chances | High chances | Common crisis one year in 19 | A year like 2020 | Sales of the sector -5% | Simple formula for sales | Five other seeds, 10,000 years |
|---|---|---|---|---|---|---|---|---|---|---|
| Refrigerated transport | 95.3% | 95.6% | 95.8% | 96.5% | 87.8% | 95.1% | 90.6% | 93.6% | 99.1% | 95.0% to 95.4% |
| Restaurant | 97.0% | 97.0% | 97.0% | 98.9% | 91.7% | 94.0% | 45.0% | 95.3% | 98.3% | 96.8% to 97.2% |
| Bookshop | 19.3% | 19.6% | 19.6% | 25.8% | 9.2% | 19.5% | 20.8% | 8.9% | 18.2% | 18.8% to 19.2% |
| Water laboratory | 99.8% | 99.9% | 100.0% | 99.9% | 99.6% | 99.8% | 99.6% | 99.6% | 100.0% | 99.8% to 99.8% |
| Knitwear factory | 96.3% | 96.8% | 97.0% | 97.8% | 91.6% | 95.9% | 90.9% | 95.7% | 97.6% | 96.0% to 96.8% |
| Online lamp seller | 99.1% | 99.2% | 99.2% | 99.8% | 97.4% | 99.1% | 98.8% | 98.8% | 99.3% | 99.0% to 99.3% |

- **Links between blows weigh little**: 0.7 points at most. 17 of the 27 of the source are assumptions; leaving those out moves the result by 0.4 points at most.
- **Chances weigh more**: from 0.2 points to 16.6 points between low and high. These are other kinds of company and other places, all blows at once: they are the edges, not an error band. The page lets the person change each one.
- **A year like 2020** leaves the restaurant with 45% of its years: its crisis library is the bars and restaurants of Texas. The factory and the carrier lose 5.5 points at most. The bookshop changes little, because outside places that receive people the library is listed firms of Taiwan, and as many sold more as less: for a bookshop that is probably too kind. The switch is off unless asked, because one crisis in 19 years of data says little about how often they come.
- **The simple formula is kinder** in 5 of the six: it has no long slumps. Real stretches do, and companies that live near the edge notice.
- **Another seed** moves the result by 0.8 points at most with 10,000 years: the figure can be shown as a whole number, and the last digit may change.

## (d) Which protections win

30 companies: the six examples and 24 typical ones with the cash of the lowest quarter. Price as a share of yearly sales.

| Protection | In some plan of the slider | In the first plan | In the plan «no two blows» | Price there (middle case) |
|---|---|---|---|---|
| cash_reserve | 29 | 1 | 24 | 0.77% |
| credit_line | 28 | 28 | 0 | - |
| cross_training | 22 | 0 | 18 | 0.30% |
| liability_insurance | 21 | 2 | 0 | - |
| business_interruption | 15 | 0 | 12 | 0.25% |
| cyber_cover | 13 | 0 | 11 | 0.05% |
| variable_costs | 11 | 0 | 3 | 1.73% |
| credit_insurance | 5 | 0 | 5 | 0.12% |
| supplier_terms | 3 | 0 | 1 | 0.78% |
| faster_collection | 3 | 1 | 2 | 1.00% |
| price_contracts | 1 | 0 | 1 | 1.17% |
| customer_cap | 0 | 0 | 0 | - |
| second_supplier | 0 | 0 | 0 | - |
| spare_equipment | 0 | 0 | 0 | - |
| second_channel | 0 | 0 | 0 | - |

- **The credit line comes first almost always, and a finance person would say the same**: it is the cheapest money there is, if the bank says yes before it is needed. It is modelled as debt at 9% that has to be paid back, up to a tenth of yearly sales, only for companies that do not lose money, and the bank can close it (the blow is switched on, and it is pulled by a lost customer, a late one, and three weak months). Each plan says how much is still owed at the end (`owes_after`).
- **The mark «no two blows» does not count on the bank**: three in four credit lines of small US firms last a year or less (New York Fed). 24 companies have such a plan, at 1.03% of yearly sales in the middle case; 1 did not need it, and for 5 none was found.
- **The reserve wins next because a year is short.** Borrowed over three years, two thirds are still owed when the year ends. Without a limit it won everything: 90 days of bills for a truck company that earns 5,000 a month. Now its payments must fit 1.25 times in the surplus of a normal year. If the owner has the money, it is cheaper than shown.
- **Insurance wins only where its blow is the one that breaks the company** (closed premises in kitchens, a large customer on credit), nearly always beside a small reserve, because its money arrives weeks or months later.
- **A trained second person is in 18 of the 24 plans «no two blows»**, because it is cheap (0.30% of sales) and the person's bad case, a third of the sales of a small company for a year, joins any other blow. How much it saves (30, 50 or 80%) has no source: the page must say it wherever this protection appears. A finance person would find it sensible, and would ask the same.
- **Cyber cover and general liability come in as small change**: they cost little (cyber, 0.05% of sales) and give little. The first level of cyber is only backups and two-step login.
- **Longer terms and variable costs are dear money**: 2% of purchases for 15 days, or a quarter more for flexible staff. The first is in the slider of 3 companies; the second in 11, nearly always in the last and dearest plan.
- **Never in a plan: the cap on the largest customer, the second supplier, the second channel and the spare machine.** The cap costs 6.9% of the sales to be replaced, twice in the first year; a second supplier costs 10,000 dollars and 6.5% more on what is moved, against a stop that stock and cash usually cover; only one of these companies sells through a platform, and a reserve is cheaper there than paying a second commission; none gave the price of its machine. They answer one blow each, and cash answers all. They are still good advice for reasons outside this year: with a customer of 36% of sales, a thinner margin and little cash, the cap does come in (seen while choosing the figures of the first example).

## What this cannot check

- The simulated share is not a probability of closing (CLAIMS.md): in the test with listed companies, where the simulation said 98%, 4.8% went bankrupt.
- The year is 365 days. A plan that lives on borrowed money looks better in one year than in three.
- The typical figures are averages of US tax returns and EU turnover: they are not a real company, and firms that close or do not file are missing from them.
- Speed: the slowest of these 30 companies took 1.9 s with 2,000 years, on a busy computer.
