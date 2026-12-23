# What the core asks of the engine

`core/` does not change `engine/`. Where the engine has no word for something, the core works it out before calling it, with a test. If both engines (`engine/` and `engine-check/`) learn it, that code goes away.

**Taken over by the engine 1.3, and gone from the core:** the days until credit insurance pays, separate covers for premises and for computers, a cut of part of the credit line, a customer that is replaced, stock, wages that go with a customer, taxes,
scheduled payments, costs that grow, and going on after running out. **By the engine 1.4:** what the owners leave in the company payday by payday (`owner_keeps`), the wage cut decided on the day of the reaction (`payroll_cut_on`), the credit limit of each day, and the
order of the blows of one day.

| # | Request | What the core does meanwhile | Where |
|---|---|---|---|
| 1 | **Wages are cut only as far as there is less work.** The engine 1.4 asks for the part to cut on the day of the reaction and does not say how large it is | the core works it out: work that is missing with the blows that have begun and the sales up to that month | `model.ts`, `cutOn` |
| 2 | **Costs go back to normal when the money is back.** After a reaction they stay cut until the end of the year, and a bad year ends richer than a good one | on a payday with the money it started with, and enough for a month of whole costs, the year is run again with the savings paid back from the next payday on; if it falls under the threshold again, they are cut again. It decides whether the year gets through | `model.ts`, `run` |
| 3 | A claim that is paid later than it arrives | the event is moved: day + 300 | `model.ts`, `translate` |
| 4 | Invoice finance with recourse: when the customer goes bust, what it advanced goes back | one more payment, 30 days later: what the customer owed at its real term less what the engine already takes away | `model.ts`, `translate` |
| 5 | A closed platform that holds the money it owes | a second event: that customer pays late, once | `model.ts`, `translate` |
| 6 | Links from blow to blow (by row), not only from type to type: «leaves» and «goes bust» are the same type | own draw with the engine's random numbers; equal to `drawPath` on 3,600 years when links go by type | `draw.ts` |
| 7 | `reverse` without triples when a single blow or a pair already breaks the company | own search, equal to `reverse` on 14 random companies | `sets.ts` |
| 8 | A slow recovery after the premises close | the closure alone; said in `blows.json` | `data/blows.json` |

Points 1 and 2 use only what the engine has: each year of `core/tests/cross_check.py` goes to both engines exactly as it was sent, wage cut and returning costs included, and both give the same balance every day.

**The page and the sizes of `share`.** The engine has one share per blow. The core sends the typical one in the random years and the bad one (one in ten) in the search of what breaks the company.
