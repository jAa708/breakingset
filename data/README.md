# Data

Everything the page shows comes from here or from the person. Public sources only; each figure carries its own.

| File | What it is | Made by |
|---|---|---|
| `blows.json` | 15 blows in the units of the engine: yearly chance (low, typical, high, and the rule that chooses), size, length, links, sources, and one line for each conversion and each assumption | `core/tools/build_blows.py` from the research |
| `protections.json` | 15 protections with 3 or 4 levels, how each one changes the company, how its price is worked out, Monday action, whom to talk to, what it was measured on (`proxy`), and exchange rates (BIS) for prices printed in dollars or pounds | `core/tools/build_protections.py` |
| `sales/library.json` | 35,914 stretches of 24 months of sales that real businesses lived, and 4,430 that start in March 2020. No name, address or number of any business | the research, copied as it came |
| `sales/sectors.json` | how much the sales of one company move, by sector, for companies that give no history | the research, joined by hand |
| `examples/` | six invented companies, in the order of the tabs. `about.chosen` says which figures are not the typical ones of their sector | `core/tools/build_examples.ts` |
| `sectors.json` | typical costs and days by sector | the AI side |

## Decisions that change the numbers

**Counting twice**
1. *Falls of sales.* The random years follow real stretches, which already hold the falls. So `sales_fall` is never added to them (`in_years: false`), and links that lead to it are off. It is a normal blow in the
   search of what breaks the company, where sales are flat. Its chance and size there are read off the 1,000 stretches most like the company; the figures of the source are the fallback (Polish firms: 23.8% of
   years fall 10% or more; the whole library: 24.0%).
2. *Customers that leave.* They are drawn on top of the stretches. 70% of these are bars and restaurants, which have no large customers. The part that comes from listed companies does hold lost customers, so a
   seller to firms is judged a little harshly.
3. *A customer that goes bust* was half of the source's «pays late or never». It is a blow of its own, and its chance is taken out of «a customer leaves».
4. *Links out of a fall of sales.* A fall of one company pulls only the bank (measured link of recessions, 0.327), when three months in a row stay under 80% of normal. The link with customers going bust belongs to a
   common crisis: outside it, 98% of the movement of real sales is private.
5. *A common crisis* is apart: its own library (2020), its own chance (one year in 19, one case only) and a switch, off unless asked.
6. *Platforms.* The money held by a closed platform is part of that blow, not a second one.
7. *Claims.* Unpaid or bad goods, the most common legal problems of the UK survey, are not counted as claims.

**One chance per company, or per customer?** Sources count companies with a problem, the engine draws customer by customer. With n customers on credit each gets 1 - (1 - p)^(1/n). The same for key suppliers.

**Real sales.** The exam in `CLAIMS.md` (5.1% of simulated years down more than 30%, 6.2% in reality) used the 200 nearest stretches. The product uses 400, for more variety: in the first round of the research that lost
0.3% more, with the same share of bad years (3.6% against 3.7% real).

**Protections that a company cannot use** are left out with a reason (`left_out`, `verdict: cannot-be-used`), never shown at zero.
