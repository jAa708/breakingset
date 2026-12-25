# How the engine and the search work

For a curious engineer. The full rules, with every rounding decision, are in [ENGINE_SPEC.md](../ENGINE_SPEC.md).

## 1. A company is a calendar of payments

The model of a company is short: sales and their season, customers and suppliers with their days to pay, days of stock, wages, rent, tax, machines, loans, a credit line, and cash. The engine walks 365 days and settles each one in the same order. It applies the blows that start that day. It works out demand and sales. It writes each sale down for the day on which it will be paid, and each purchase for the day on which it is due. Every 30 days it pays wages, rent, tax, loans and the owner. If cash goes under zero it draws on the credit line.

The owner reacts, once. When little room is left, the owner cuts part of the costs, buys no machines and takes no salary. The cuts take effect some weeks later, and letting people go costs money that day. Wages are cut only as far as there is less work, with what is known on the day of the decision. A blow that comes later cannot change that cut. When the money is back, so are the costs.

Two dates are told. The first is the first payday that cannot be paid in full, with what is missing. The second is the first of ten days in a row without money, and that is what the page calls **running out of cash**. So there are two counts, always together: the years that do not run out, and the years in which no payday is missed. The engine then goes on to the end of the year. It says how much is missing at worst, for how many days, and whether the company recovers. A recovery has a price and it is told as well: since when the owner is not paid, which machines were not bought and how much tax is still owed.

A company that earns money can run out of cash, because the money arrives after the wages are due. A yearly average cannot show that. A daily calendar can.

## 2. A blow changes the calendar

There are 15 blows. A customer that leaves stops buying, and in some trades part of the wages goes with it. A customer that pays late moves its invoices some weeks on. A dearer input raises a cost, and part of the rise is passed on. A closed building stops part of the sales. Each blow has a frequency, a size and a length, each with its source or marked as an assumption ([SOURCES.md](SOURCES.md)). Each has a middle case and a bad one, the one seen one time in ten.

Blows aim at names. A company with two large customers has one «pays late» for each. The haulier of the README faces 17 blows.

## 3. Ten thousand years with luck

The first question is how the company does over many possible years.

- **Sales** follow stretches of real life. A library holds 35,914 stretches of two years that real businesses lived. The engine takes the 400 whose sales moved most like those of this company, and each simulated year follows one of them. What is taken from them is how much sales go up and down, not what was sold. No month sells more than 1.5 times its normal month, because a company cannot sell much more than it can make. That limit is an assumption. If you paste twelve months of sales or more, your own months choose the stretches.
- **Blows** arrive at random, at their yearly pace. Some pull others: a customer that leaves makes it likelier that the bank reviews the credit line.
- **Two blows that cannot come together never do.**
- **Falls of sales are not counted twice.** The real stretches already hold them, so the blow «sales fall» is switched off here and used only in section 4.
- **The range** beside the result comes from running the years again with the low and with the high frequency of every blow.

There is no random generator with a memory. Each random number is a function of four things: seed, year, purpose and position. Any year of the ten thousand therefore has the same bad luck with a plan and without it, and the only difference between two results is the plan.

## 4. The smallest set of blows it can find, with no luck

The second question is how much it takes to leave the company without cash. Here nothing is random. Sales are normal all year, and every blow comes in its bad case.

1. Each blow alone, starting on 37 different days: every 15 days and every payday. Costs are cut when cash runs short, and that is part of getting through.
2. Every pair, on every combination of those days, whichever comes first: 1,369 calendars for each pair.
3. If no pair is enough, sets of three among the 12 blows that leave the least room, on 204 calendars each. The days around the worst ones are tried for the 20 sets that come closest.

For the haulier that is 629 years for the single blows and 183,446 for the pairs. 34 pairs leave it without cash, so the page says «at least 34». The search was not always so wide. It began with 40 calendars for each pair and found 25. A blind reviewer showed that days between those also counted, and it found 30. A technical judge ran every combination and found the other four. On every day of the year, and not only on those 37, there are at least 37 pairs.

The two questions can give answers that look different. In the example it takes two blows with steady sales, yet 51 of every 100 random years that ran out needed no blow. Weak sales were enough.

A set found this way is minimal: take one blow away and the company gets through on those days. Safety engineers call it a minimal cut set, and bank regulators call the question a reverse stress test. It is a search and not a proof. Other days could give other results, so of a pair that gets through the page says «no failure was found on the dates tried».

**One cause for two blows.** A pair looks like bad luck twice. So a strong model gets up to 12 of the pairs that the engine found, with labels in the place of names, and is asked which one thing would bring both blows. It answers with a sentence and no figure that is used. Code refuses an answer that explains another pair, accuses somebody or tells one blow and plays two. Then the engine plays the cause with both blows at the hard size of the library. It tries one length after another and gives the fewest days from which no longer one gets through. The pair was found before the model was asked. For the examples the page shows five recorded causes. For any other company it has a library of 241, written beforehand by trade and by kind of pair. The engine plays the ones that fit the pairs of that company, with its own figures, and shows the ones that empty the cash alone. A cause counts in the ten thousand years only if the owner says that it could happen there. Then it comes as often as the rarer of its two blows by itself: an assumption, said beside it, that can be changed. [How three models did](EVIDENCE.md#6-one-cause-two-blows).

## 5. What would help

There are 15 protections with three levels each. A protection changes the company or the blows and has a price, which is paid inside the simulation. One that the company cannot use is left out, with the reason. One that does not pay back in twelve months, such as a second supplier, says so.

**First, the hole.** If the company recovers by itself, the first answer is a bridge: how much, from which day to which day. A plan to pay every year comes after, if at all.

**For the slider.** The search adds, step by step, the level that brings back most years for each unit of money. Then it tries to take things away or to change one for another. It works on a sample of up to 400 years that ran out and 150 that nearly did. Every plan shown is then run on all the years, and each step looks at every pair again. Each step of the slider is the best it found up to that price, and there can be a better plan. What it seeks is years that get through, for the price of the first year. Pairs are counted and not sought.

**For any two blows.** The search looks for the least money that stops every set known so far. Then it searches the company with that plan again, whole. What still leaves it without cash joins the list, and it starts again. For the haulier it found no plan of this kind without a new credit line, and the page says so.

Some rules keep the answer honest. The reasons are in [core/SANITY.md](../core/SANITY.md).

- A reserve is the company's own savings. It fills on each payday with part of what the owners take, and nothing is borrowed to keep in an account.
- A longer loan is told with its interest to the end. The rate is the one inside the figures of the owner. When the balance was not given it is 6% a year, and it is called our guess.
- A credit line has a ceiling. The headline is the money that is asked for. Under it go the fee, the interest, and how many of the years that it saves end owing, and how much on average.
- A plan can also lose years, because it has a price and because with more money at hand costs are cut later. For each step the page gives the years saved, the years lost and the difference, and how many of the saved ones still miss a payday.
- With a plan, pairs can appear that had not been found before. A larger credit line has some, because there is more for the bank to cut. For each step the page says which stay, which go and which had not been found. «New» is not said: one of them already failed without the plan, on days that the first search does not try.
- The plan counts as if it were agreed today. The page says so beside the figure, with the days that it takes, and warns when it would come after the first payday missed. A year that runs short before the plan can be in place is not counted as saved.
- A year with a plan that ends with the credit used up is not «gets through»: the page says that it delays the problem.
- The plan for any two blows does not count on new bank credit, because the bank can withdraw it.
- Each measure is priced on the company that the rest of the plan leaves. A bank does not lend on invoices that a discount has already turned into money.
- A protection on its own is judged on every year: how many it saves, how many it sinks and the difference. Some lose more years than they save, because they cost money in years when nothing happens. The page lists those apart and says not to cancel a cover that the law, a contract or a bank requires.
- The search gives no credit for a year saved by a protection that has nothing to do with its blows. Otherwise a cost could save a year by accident, because the owner would react sooner.

**How good the search is.** The page says «the least money we found», because it does not try every plan. The engine has a search of the same kind that was compared with trying all 729 plans of 12 random companies, and it found the same ones. For the search of the page, one case is known where it falls short: with a reserve of the owners added to the last step, the haulier would get 46 more years of 10,000 through, and the page would print 98 of 100 and not 97.

## 6. What is not in the model

- A lender that calls in its loan, or takes over the company. The list has only a bank that cuts a credit line. Among [twelve real companies](EVIDENCE.md#7-real-companies) it is what is lacking most.
- Suppliers that ask to be paid first, a landlord that ends the lease, and a product called back.
- An owner who puts in money, renegotiates a debt or sells a truck.
- Lost customers are not replaced within the year, unless you move that switch.
- After a closure, sales return in one day. In reality they come back slowly.
- A common crisis like that of 2020 is a switch, off unless you ask for it.
- Growth. Twelve months of sales are read as a season. If they rise all year, the page says so and does not run until you answer that it is your season, because it would not count the money that growth ties up.
- The quarterly payment of VAT and of the taxes on wages. Sales are asked without VAT.
- Small customers who never pay, extra pays in some months, and the conditions that a bank writes in a loan.
- The interest of a loan, when you do not give its balance. The whole payment does leave the cash on its day. What is not taken out is the interest, as a cost, from what the company earns in the year.

## 7. How it was checked

Two programs were written from the same text by authors who did not see each other's code. Hand calculations cover each blow, tests check that money is conserved, and 95 rules of the second program were broken on purpose, one at a time, to see that a mistake would be noticed. Two blind reviews of the code left 126 findings and a technical judge ran a wider search than the program. Each point has its answer. The results are in [EVIDENCE.md](EVIDENCE.md).
