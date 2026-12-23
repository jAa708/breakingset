# How the engine and the search work

For a curious engineer. The full rules, with every rounding decision, are in [ENGINE_SPEC.md](../ENGINE_SPEC.md).

## 1. A company is a calendar of payments

The model of a company is short: sales per day and their season, customers with the days each one takes to pay, suppliers with the days they wait, wages, rent, loans, a credit line, and cash. The engine walks 365 days and settles each one in the same order. It applies the blows that start that day. It works out demand and sales. It writes each sale down for the day on which it will be paid, and each purchase for the day on which it is due. Every 30 days it pays wages, rent, loans and the owner. If cash goes under zero it draws on the credit line.

The owner reacts, once. When little room is left, the owner decides to cut part of the wages and other costs and to stop taking a salary. The cuts take effect some weeks later, and letting people go costs money that day.

The company **runs out of cash** when it cannot pay its bills for ten days in a row. The chart shows «money left»: cash plus unused credit, after setting aside this month's bills so far.

A company that earns money can run out of cash this way, because the money arrives after the wages are due. A yearly average cannot show that. A daily calendar can.

## 2. A blow changes the calendar

There are 15 blows. A customer that leaves stops buying, and the sales already made are still paid. A customer that pays late moves its invoices some weeks on. A dearer input raises a cost, and part of it is passed on. A closed building stops part of the sales for some weeks. Each blow has a frequency, a size and a length, each with its source or marked as an assumption ([SOURCES.md](SOURCES.md)). Each has a middle case and a bad case. The bad case is the one seen one time in ten.

Blows aim at names. A company with two large customers has one «pays late» for each. The truck company of the README faces 17 blows.

## 3. Ten thousand years with luck

The first question is how the company does over many possible years.

- **Sales** follow stretches of real life. A library holds 35,914 stretches of two years that real businesses lived. The engine takes the 400 whose sales moved most like those of this company, and each simulated year follows one of them. If you give twelve months of sales or more, your own months choose the stretches.
- **Blows** arrive at random, at their yearly pace. Some pull others: a customer that leaves makes it likelier that the bank reviews the credit line.
- **Falls of sales are not counted twice.** The real stretches already hold them, so the blow «sales fall» is switched off here and used only in section 4.

There is no random generator with a memory. Each random number is a function of four things: seed, year, purpose and position. Any year of the ten thousand therefore has the same bad luck with a protection and without it. The only difference between two results is the protection, and one more year that gets through means something even when the gain is small.

## 4. The breaking set, with no luck

The second question is how much it takes to bring the company down. Here nothing is random. Sales are normal all year, and every blow comes in its bad case. That is why the two answers can look different: in the example two blows are needed with normal sales, yet more than half of the random years that ran out needed no blow, only weak sales.

1. Each blow alone, starting on 12 different days of the year.
2. If the company survives a blow alone, that blow goes on to the pairs. Every pair is tried in both orders, on six starting days and with 0, 30, 60 or 90 days between the two. That makes 40 different calendars for each pair.
3. If no pair is enough, sets of three are tried among the 12 blows that leave the least room.

For the truck company that is 204 years for the single blows and 5,440 for its 136 pairs. 27 pairs break it.

A breaking set is minimal: take one blow away and the company gets through. Safety engineers call this a minimal cut set, and bank regulators call the question a reverse stress test. «Smallest» is true for the calendars tried. A pair that breaks the company only at some other distance in time would be missed.

The page first shows a pair chosen for the example. For your own company it shows the pair most likely to meet in one year.

## 5. The cheapest protection

There are 15 protections with three or four levels each. A protection changes the company or the blows and has a price. The price is paid inside the simulation, month by month. A protection that the company cannot use is left out, with the reason.

**For the slider.** The search adds, step by step, the level that brings back most years for each unit of money, and then tries to take things away. It works on a sample of up to 400 years that ran out and 150 that nearly did. Every plan shown is then run on all the years that it can change.

**For any two blows.** The search looks for the cheapest plan that stops every breaking set known so far. It then looks for any blow or pair that still breaks the company with that plan. What it finds joins the list, and it starts again until nothing breaks it.

Three rules keep the answer honest. The reasons, and what went wrong without them, are in [core/SANITY.md](../core/SANITY.md).

- Borrowed money has limits. A year ends before a loan is paid back, so a loan of any size won every search. Now its payments must fit in what a normal year leaves, and the page says how much is borrowed and still owed.
- The plan for any two blows does not count on new bank credit, because the bank can withdraw it.
- A plan gets credit only for years that hold a blow it answers, unless it brings cash. Otherwise a cost could save a year by accident, because the owner would react sooner.

**How good the search is.** Neither search tries every plan. The engine has a search of the same kind, and that one was compared with trying every plan in 30 small invented problems: it matched the best in 386 of 390 budgets, and the largest miss was 1 year of 64. The two searches that the page uses were written later, for the real data, and have not been put through that comparison.

## 6. What is not in the model

- Taxes are not a separate payment. They count only if you put them among the other bills.
- Goods bought long before they are sold. Purchases follow the sales of the same day.
- Lost customers are not won back within the year.
- After a closure, sales return in one day. In reality they come back slowly.
- An owner who puts in money, renegotiates a debt or sells a truck.
- A common crisis like that of 2020 is not in the ten thousand years.

## 7. How it was checked

- The rules were written first. Two programs were then written from that text by authors who did not see each other's code. On 1,500 random companies the daily cash is equal, with a largest difference of 2e-14 ([EVIDENCE.md](EVIDENCE.md)).
- Hand calculations cover each blow, and tests check that money is conserved.
- Free protections never lower the result, and more cash never does in the cases tested. There is one known exception, written in the specification: with more cash the owner reacts later, and in rare cases that costs more.
