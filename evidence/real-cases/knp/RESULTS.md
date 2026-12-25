# One real closed haulier, played from its published accounts

KNP Logistics Group, United Kingdom, closed since September 2023. Sales of £94.5 million, 715 people, £541,111 in the bank: two days of bills. Its last published accounts, of 31 May 2022. What is published and what is assumed: [PLAN.md](PLAN.md), sealed before the first run. Addresses: [sources.txt](sources.txt).

**Against us, first**
- **On its real date, a cyberattack of the usual size does not leave it without cash in either reading.** That is 20 days with half of the sales. With no credit left it misses paydays; with £6.3 million left it pays every bill.
- **The answer hangs on a figure that nobody published: how much of its credit was unused.** In the bad case, 45 days with no sales, it runs out with less than £6.3 to £7.6 million unused, and not with more. If its lender advanced 80 to 90 % of its invoices, as is usual, it had £6.3 to £8.3 million.
- **Its administrators name things that the page does not have:** trouble before the attack, a payment plan withdrawn by the tax office, a buyer who left. Nobody says that its bank cut its credit.

## What came out

Day 0 is 1 June 2023. *Strict*: no unused credit, loans paid as the accounts say. *Kind*: £6.3 million unused, loans paid at their real pace. «Out» is ten days in a row without money.

| | Strict, bad case | Kind, bad case | Strict, usual case | Kind, usual case |
|---|---|---|---|---|
| No blow | misses one payday | gets through | misses one payday | gets through |
| Attack, 13 June | **out, 29 August** | short 23 days, up to £1.1m | misses paydays | gets through |
| Credit cut, 7 July (nobody says it happened) | **out, 5 September** | **out, 5 September** | **out, 5 September** | misses paydays |
| Both | **out, 29 August** | **out, 29 August** | **out, 29 August** | **out, 29 August** |

The page pays wages every 30 days: a date close to the real one proves nothing.

- **10,000 years.** Strict: it gets through 58 of 100, and in 18 it misses no payday. Kind: 88 and 85.
- **Worst date, as the page searches.** One blow in its bad case is enough in both readings: sales fall, attack or credit cut. Besides, at least 31 pairs in the strict one and 24 in the kind one.
- **Help.** What saves most years is to be paid sooner, by discount or invoice finance: from 58 to 88, and from 88 to 93. It already used invoice finance, so that advice is worth little here.
- **Sensitivity, 24 changes one at a time.** In the bad case, «one blow is enough» changes with one: charging the £2.5 million of taxes that it owed empties the strict reading with no blow. In the usual case, seven changes move the strict reading and five the kind one.
- **After the fact.** With the £3.2 million that the tax office asked for on 7 July, the strict reading runs out that day without any attack. The kind one needs the attack in its bad case too.
- **Checks.** A ledger written apart gives the same first missed payday, to the pound. The plan expected the strict reading to run out with no blow, and it was wrong: costs are cut first.

## Can it be shown?

**Not as a played case.** By the letter of the plan the bad case could: both readings say «one is enough». After seeing it, I advise against it. The only blow that finishes it in both readings on the real dates is the credit cut, and nobody says that it happened.

**The sentence that can be said:** «We played one real haulier, closed in 2023, from its last published accounts. Whether a bad cyberattack alone leaves it without cash depends on how much of its credit was unused, about £6 to £8 million, and nobody published that. It shows what the page needs to be told, not that it would have warned anybody.»

**Not tried:** its customers, which the accounts do not name; the new warehouse of 2023, in no published accounts; and that credit on invoices shrinks when nothing is invoiced, which the engine ignores in favour of the company.

## To repeat it, from the root of the repository

```
python -X utf8 evidence/real-cases/knp/build_company.py                  # published figures -> company.json
node evidence/real-cases/knp/play.ts > evidence/real-cases/knp/out.txt   # --quick leaves out the 10,000 years
node evidence/real-cases/knp/after.ts                                    # the unused credit that decides: added after the results
python -X utf8 evidence/real-cases/knp/ledger.py                         # the ledger written apart
```
