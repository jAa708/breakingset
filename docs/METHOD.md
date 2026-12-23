# How the engine and the search work

For a curious engineer. The full rules, with every rounding decision, are in [ENGINE_SPEC.md](../ENGINE_SPEC.md).

## 1. A company is a calendar of payments

The model of a company is short: sales and their season, customers and suppliers with their days to pay, days of stock, wages, rent, tax, machines, loans, a credit line, and cash. The engine walks 365 days and settles each one in the same order. It applies the blows that start that day. It works out demand and sales. It writes each sale down for the day on which it will be paid, and each purchase for the day on which it is due. Every 30 days it pays wages, rent, tax, loans and the owner. If cash goes under zero it draws on the credit line.

The owner reacts, once. When little room is left, the owner cuts part of the costs, buys no machines and takes no salary. The cuts take effect some weeks later, and letting people go costs money that day. Wages are cut only as far as there is less work, with what is known on the day of the decision. A blow that comes later cannot change that cut. When the money is back, so are the costs.

The company **runs out of cash** when it cannot pay its bills for ten days in a row. The engine then goes on to the end of the year. It says how much is missing at worst, for how many days, and whether the company recovers.

A company that earns money can run out of cash, because the money arrives after the wages are due. A yearly average cannot show that. A daily calendar can.

## 2. A blow changes the calendar

There are 15 blows. A customer that leaves stops buying, and in some trades part of the wages goes with it. A customer that pays late moves its invoices some weeks on. A dearer input raises a cost, and part of the rise is passed on. A closed building stops part of the sales. Each blow has a frequency, a size and a length, each with its source or marked as an assumption ([SOURCES.md](SOURCES.md)). Each has a middle case and a bad one, the one seen one time in ten.

Blows aim at names. A company with two large customers has one «pays late» for each. The haulier of the README faces 17 blows.

## 3. Ten thousand years with luck

The first question is how the company does over many possible years.

- **Sales** follow stretches of real life. A library holds 35,914 stretches of two years that real businesses lived. The engine takes the 400 whose sales moved most like those of this company, and each simulated year follows one of them. If you paste twelve months of sales or more, your own months choose the stretches.
- **Blows** arrive at random, at their yearly pace. Some pull others: a customer that leaves makes it likelier that the bank reviews the credit line.
- **Falls of sales are not counted twice.** The real stretches already hold them, so the blow «sales fall» is switched off here and used only in section 4.
- **The range** beside the result comes from running the years again with the low and with the high frequency of every blow.

There is no random generator with a memory. Each random number is a function of four things: seed, year, purpose and position. Any year of the ten thousand therefore has the same bad luck with a plan and without it, and the only difference between two results is the plan.

## 4. The smallest set of blows it can find, with no luck

The second question is how much it takes to leave the company without cash. Here nothing is random. Sales are normal all year, and every blow comes in its bad case.

1. Each blow alone, starting on 37 different days: every 15 days and every payday.
2. Every pair, in both orders, on six starting days and with 0, 30, 60 or 90 days between the two. That makes 40 different calendars for each pair.
3. If a pair gets through but comes close, both blows move to the days around the worst ones, until nothing gets worse.
4. If no pair is enough, sets of three among the 12 blows that leave the least room. The days around the worst ones are tried for the 20 sets that come closest.

For the haulier that is 629 years for the single blows and 7,975 for the pairs. 30 pairs leave it without cash. An earlier version stopped after the 40 calendars and found 25. The other five break only on days between those, and a blind reviewer showed it.

The two questions can give answers that look different. In the example two blows are needed with normal sales, yet 54 of every 100 random years that ran out needed no blow. Weak sales were enough.

A set found this way is minimal: take one blow away and the company gets through on those days. Safety engineers call it a minimal cut set, and bank regulators call the question a reverse stress test. It is a search and not a proof. Other days could give other results, so what the page does not find it calls «none found on the dates tried».

## 5. What would help

There are 15 protections with three or four levels each. A protection changes the company or the blows and has a price, which is paid inside the simulation. One that the company cannot use is left out, with the reason. One that does not pay back in twelve months, such as a second supplier, says so.

**First, the hole.** If the company recovers by itself, the first answer is a bridge: how much, from which day to which day. A plan to pay every year comes after, if at all.

**For the slider.** The search adds, step by step, the level that brings back most years for each unit of money. Then it tries to take things away or to change one for another. It works on a sample of up to 400 years that ran out and 150 that nearly did. Every plan shown is then run on all the years. Each step of the slider is the best it found up to that price, and there can be a better plan.

**For any two blows.** The search looks for the least money that stops every set known so far. Then it searches the company with that plan again, whole. What still leaves it without cash joins the list, and it starts again. For the haulier it found no plan of this kind, and the page says how many pairs the closest one leaves.

Some rules keep the answer honest. The reasons are in [core/SANITY.md](../core/SANITY.md).

- A reserve is the company's own savings. It fills on each payday with part of what the owners take, and nothing is borrowed to keep in an account.
- A credit line has a ceiling, and the years that come back owing the bank are counted apart.
- The plan for any two blows does not count on new bank credit, because the bank can withdraw it.
- Each measure is priced on the company that the rest of the plan leaves. A bank does not lend on invoices that a discount has already turned into money.
- A protection on its own is judged on every year: how many it saves, how many it sinks and the difference. Some do harm, because they cost money in years when nothing happens. The page lists those apart.
- The search gives no credit for a year saved by a protection that has nothing to do with its blows. Otherwise a cost could save a year by accident, because the owner would react sooner.

**How good the search is.** The page says «the least money we found», because it does not try every plan. The engine has a search of the same kind that was compared with trying all 729 plans of 12 random companies, and it found the same ones. For the search of the page, one case is known where it falls short: with a reserve of the owners added to the last step, the haulier would get 42 more years of 10,000 through. The figure on the screen would be the same, 97 of 100.

## 6. What is not in the model

- An owner who puts in money, renegotiates a debt or sells a truck.
- Lost customers are not replaced within the year, unless you move that switch.
- After a closure, sales return in one day. In reality they come back slowly.
- A common crisis like that of 2020 is a switch, off unless you ask for it.
- Small customers who never pay, extra pays in some months, and the conditions that a bank writes in a loan.

## 7. How it was checked

Two programs were written from the same text by authors who did not see each other's code. Hand calculations cover each blow, tests check that money is conserved, and 95 rules of the second program were broken on purpose, one at a time, to see that a mistake would be noticed. Two blind reviews of the code left 126 findings, and each one has its answer. The results are in [EVIDENCE.md](EVIDENCE.md).
