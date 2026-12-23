# Engine specification, v1.3.2

Two programs are written from this text by two different authors who do not see each other's code: `engine/` (TypeScript, runs in
the browser) and `engine-check/` (Python). They must agree on every cash balance to 1e-6 relative. If a rule here is ambiguous, stop and
write the ambiguity in `QUESTIONS.md` with the reading you took; do not guess in silence.

All money is in the company's own currency. Days are integers from 0 to H-1. Default H = 365. All arithmetic is IEEE double.

## 1. Company

```ts
interface Company {
  name: string; sector: string; currency: string;
  start_day: number;              // 0..364, day of the year on which the simulation starts
  revenue_per_day: number;        // average over a year
  season: number[];               // 12 multipliers, mean 1 (the engine divides by their mean)
  cash: number;                   // today
  customers: { id: string; name: string; share: number; pays_in_days: number; crowd: boolean }[]; // shares add up to 1; crowd = many small ones
  suppliers: { id: string; name: string; cost_rate: number; paid_in_days: number; stops_share: number; buffer_days: number; replace_days: number }[];
                                  // cost_rate = cost as a share of sales; stops_share = share of sales that stops without it
  other_variable_rate: number;    // cost as a share of sales, paid the same day
  payroll_month: number; rent_month: number; other_fixed_month: number; owner_month: number;
  loans: { id: string; balance: number; payment_month: number; months_left: number }[];
  line: { limit: number; drawn: number; rate_year: number };
  can_cut: { payroll: number; other: number; lag_days: number };   // share that management can cut and how long it takes
  insurance: { credit_cover: number; interruption_cover: number; interruption_wait_days: number; cyber_cover: number };  // covers 0..1
}
```

Shares are normalised by the engine (divided by their sum). Negative or non finite inputs are an error, thrown before the simulation.

`month(t) = floor(((start_day + t) mod 365) / 30.4375)`, capped at 11. `season_t = season[month(t)] / mean(season)`.

## 2. Events

An event is one blow with everything decided: `{ type, target, day, size, duration, share }`. `target` is a customer, supplier or channel id or `null`.
It is active on day t when `day <= t < day + duration`. Types and effects:

| type | effect while active |
|---|---|
| `customer_lost` | the target's sales are 0 from `day` until the end (duration is ignored). A part `size` of what it still owes on that day (receivables due on `day` or later that were sold before `day`) is never paid |
| `customer_late` | what is sold to the target, and what it owes on `day`, arrives `round(size)` days later. Only sales made while active are delayed; everything owed on `day` is moved once |
| `demand_fall` | sales of all customers are multiplied by `1 - size` |
| `supplier_fails` | from `day + buffer_days` of the target and until `day + max(duration, replace_days)`, all sales are multiplied by `1 - stops_share`; from `day` and until the same end, its cost rate is multiplied by 1.15 |
| `input_price` | the cost rate of the target (or of all suppliers when `target` is null) is multiplied by `1 + size` |
| `cyberattack` | sales multiplied by `1 - share`; on `day` a one-off cost `size * revenue_per_day` is paid |
| `key_person` | sales multiplied by `1 - share`; on `day` a one-off cost `size * revenue_per_day` |
| `credit_cut` | from `day` the line's limit becomes what is drawn at the start of that day; on `day + 60` the drawn balance is due and the limit becomes 0 |
| `rates_up` | the yearly rate of the line grows by `size` (0.03 = three points) |
| `premises_stop` | sales multiplied by `1 - share`; on `day` a one-off cost `size * revenue_per_day` |
| `lawsuit` | on `day` a one-off cost `size * revenue_per_day` |
| `channel_closed` | sales multiplied by `1 - share` |
| `staff_cost` | payroll multiplied by `1 + size` |
| `currency` | the cost rate of all suppliers multiplied by `1 + size` |

Several active effects of the same kind multiply. Factors never go under 0. An event with `day >= H` does nothing.

## 3. One company, one future: `simulate(company, events, salesPath, H, opts)`

`salesPath` is an array of monthly multipliers (length >= ceil(H / 30.4375)); on day t the multiplier is `salesPath[floor(t / 30.4375)]`.

**Before day 0** the books are those of a normal month:
- for each customer, for k = 0 .. pays_in_days - 1: `inflow[k] += revenue_per_day * share * season_(k - pays_in_days)` (season of the day the sale was made; the day of the year wraps);
- for each supplier, for k = 0 .. paid_in_days - 1: `outflow[k] += revenue_per_day * cost_rate * season_(k - paid_in_days)`.
Receivables are kept by customer and by due day, so that `customer_lost` and `customer_late` can touch them.

**Each day t, in this order:**
1. Events that start today: move or erase receivables (`customer_lost`, `customer_late`), register one-off costs, credit rules.
2. `demand = salesPath * season_t * product(1 - size of active demand_fall)`; `ops = product(1 - share)` of the active stops, supplier stops included.
3. For each customer still buying: `sale = revenue_per_day * share * demand * ops`. It is due on `t + pays_in_days + extra days of an active customer_late`. A sale due after H - 1 is dropped from cash but counts as sales.
4. Suppliers: `cost = total sales today * cost_rate * its multipliers`, due on `t + paid_in_days`. Other variable costs: `total sales today * other_variable_rate`, paid today.
5. If `(t + 1) mod 30 = 0`, monthly payments: payroll x its multipliers x (1 - cut), rent, other fixed x (1 - cut), owner (0 once management reacts), each loan's payment while `months_left` > 0 (then one month less; the balance is not used), and the interest of the line: `drawn_at_start_of_day * (rate_year + sum of active rates_up) / 12`.
6. `cash += collected today - suppliers due today - other variable - monthly - one-off costs + insurance received today`.
7. Credit due from `credit_cut`: on `day + 60`, `cash -= drawn; drawn = 0; limit = 0`.
8. Line: if `cash < 0`, draw `min(-cash, limit - drawn)`. Else if `drawn > 0` and `cash > opening cash`, repay `min(drawn, cash - opening cash)`. (opening cash = `company.cash`)
9. Management reacts once: let `fixed_day = (payroll_month + rent_month + other_fixed_month + owner_month) / 30.4375` (base values, without multipliers). Let `opening_room = company.cash + line.limit - line.drawn` and `react_below = min(30 * fixed_day, 0.5 * opening_room)`. If it has not reacted and `cash + limit - drawn < react_below`, it reacts on day `t + lag_days` (at least t + 1): from that day on the cuts of `can_cut` apply and the owner takes nothing, and that same day a one-off cost of `payroll_month * can_cut.payroll` is paid (one month of what was cut).
10. Trouble: if `cash < -1e-9` then `short += 1`, else `short = 0`. When `short` reaches `grace_days` (default 10), the company broke on day `t - grace_days + 1`: stop. The cash of the remaining days is not defined (`NaN`).

**Insurance** (only if its cover > 0): credit: 90 days after a `customer_lost`, receive `credit_cover * erased receivables`. Interruption: for each day with `ops < 1` caused by `premises_stop` or `cyberattack`, after `interruption_wait_days` from the start of that event, receive 45 days later `interruption_cover * lost sales * (1 - other_variable_rate - sum of cost rates)`, where lost sales are those the two kinds of event took away that day. Cyber: 45 days after a `cyberattack`, `cyber_cover * its one-off cost`.

Returns `{ broke: number | null, min_cash, min_cash_day, min_room, min_room_day` (room = `cash + limit - drawn` at the end of the day)`, cash: Float64Array(H), drawn: Float64Array(H), sales_total, reacted: number | null }`.

## 4. Randomness without order

No generator with state. A uniform number is a pure function of who asks for it, so that two what-ifs meet exactly the same bad luck:

```
mix(h):  h ^= h >>> 16;  h = imul(h, 0x85ebca6b);  h ^= h >>> 13;  h = imul(h, 0xc2b2ae35);  h ^= h >>> 16;  return h >>> 0
u(seed, path, stream, k):
  h = mix(seed ^ 0x9e3779b9)
  h = mix(imul(h ^ path,   0x9e3779b1))
  h = mix(imul(h ^ stream, 0x85ebca77))
  h = mix(imul(h ^ k,      0xc2b2ae3d))
  return (h + 0.5) / 4294967296
```
(`imul` = 32-bit multiplication; every operand taken as unsigned 32-bit.) `z(u)` = inverse normal by Acklam's rational approximation with one step of Halley refinement off (publish the coefficients in the code; both programs use the standard ones).

## 5. Blows of a company

`library` = `data/blows.json`. For each entry and each target it applies to, one blow with: yearly rate `r`, size `(median, bad, max)`, duration `(median, bad)`, `share` rule, `travels_with`.
- `customer_lost` and `customer_late`: one per customer that is not a crowd and has share >= 0.05.
- `supplier_fails`, `input_price`: one per supplier with cost_rate >= 0.05 or stops_share >= 0.1. The rest: one per company. `channel_closed`: one per channel given in `company_context.channels` with share >= 0.1.
- `share` for `cyberattack`, `key_person`, `premises_stop` comes from `company_context` (share of sales that depends on systems, on the key person, on the premises), with the library's typical value when missing.
- `quantile(median, bad, max, z) = min(max, median * exp(z * ln(bad / median) / 1.2815515655446004))`; `bad` is the case one in ten. Durations are rounded and at least 1.

**Path p:** for blow b (index in the list): `T_b = floor(-ln(1 - u(seed,p,1,b)) / r_b * 365)`; happens if `T_b < H`. Size with `u(seed,p,2,b)`, duration with `u(seed,p,3,b)`.
Blows that travel together: process the blows that happen in order of `(T, index)`, each once; when `a` is processed, for every pair `(a, b, s)` in the library with `b` not yet processed and `T_b > T_a`: if `u(seed,p,4, a*64 + b) < s` then `T_b = min(T_b, T_a + 1 + floor(90 * u(seed,p,5, a*64 + b)))`. Re-sort those not processed. (A pair given by type applies to every target of that type; for customers only to the same target.)

**Sales path:** `salesPath[m]` from the sales model of `data/sales_model.json`; until it exists, `exp(s_m)` with `s_0 = sd * z(u(seed,p,6,0)) * 0.6`, `s_m = 0.75 * s_(m-1) + sd * z(u(seed,p,6,m)) * 0.66`, minus `sd^2 / 2`, with `sd = 0.10`.

## 6. Results

- `stress(company, context, {paths: 10000, seed: 1})`: share that broke by day (survival curve), bands of cash at 5, 25, 50, 75 and 95 % by day among all paths (a broken path counts as 0 from the day it broke), median day of breaking among those that broke, 60 example paths, share of paths with each number of blows.
- `why(company, ...)`: for every path that broke (at most 600, the first ones), remove events one by one, latest first, and keep the removal if it still breaks; what remains is a smallest cause. Return the share that needs 0 (sales alone), 1, 2 and 3 or more blows, and the causes ranked.
- `reverse(company, context)`: no randomness; salesPath all ones. Every blow at its bad size and bad duration. `alone`: each blow at start days 0, 30, 60, .., 330 -> the worst start and the day it breaks, or survives with the lowest cash. `limit`: the smallest size that breaks it at its worst start (bisection, 24 steps, up to `max`; null if none). `pairs`: every pair that survives alone, second blow 0, 30, 60 or 90 days after the first and in both orders, first at start days 0, 60, .., 300. `triples`: only among the 12 blows with the lowest cash alone, none of whose pairs breaks. Every lethal set is minimal by construction. Its chance per year: product of the single chances `1 - exp(-r)` corrected by `travels_with`: for the pair (a, b): `pa*pb + pa*s_ab*(1-pb) + pb*s_ba*(1-pa)` capped at `min(pa, pb)`.
- `protect(company, context, protections, {paths: 2000, target?, budget?})`: a protection level is a function that changes the company, the context or the blows and has a yearly cost. Same luck for every plan (section 4). Returns the frontier cost - survival: for increasing budgets the best plan found by greedy addition plus swaps and removals until nothing improves. `exact(...)` enumerates all plans when there are at most 4096, and exists to check the search.

## 7. Tests that must exist in both programs
1. Money is conserved: opening cash + everything collected - everything paid + drawn - repaid = closing cash.
2. No events, no season, same terms: closing cash equals the hand calculation in `tests/hand.md`.
3. One test per blow with the effect worked out by hand.
4. A protection never lowers survival when it is free. More cash never makes it break earlier.
5. `u` : the first 20 values for seed 1 are written in `tests/uniform.json` by the TypeScript program and read by the Python one.

## 8. Decisions of v1.1 (they win over the text above)
Taken on 23-Dec after the questions of the first author. Codes are those of `engine-check/QUESTIONS.md`.

**Company.** S1 days before day 0 wrap: day -1 is day 364. S2 thresholds are applied after normalising once, sums from left to right. S3 also an error: days or months that are not
integers, repeated ids, shares or season that add up to 0, `salesPath` too short, unknown event type or target. `null` size, share or duration in an event = 0. S9 `drawn` above
`limit` is accepted; a draw is `max(0, min(-cash, limit - drawn))`.

**Events.** S4 with duration 0, what happens «on `day`» still happens. S5 erased receivables include what was due after H - 1 (needed for the credit insurance). S6 rounding is half up.
S7 two active delays on the same customer add up. S8 the end of `supplier_fails` is the first normal day, `max(duration, replace_days)` replaces the duration; if `buffer_days` is not shorter,
sales never stop; two failures multiply. S10 the frozen limit does not go down when the line is repaid.

**Simulation.** S12 short of cash at the end with fewer than `grace_days` days left is not broken. S13 `reacted` is the day the cuts start, null if never reached. S15 first paid day is `day + wait`;
sales taken away = sales of that day without the insured events already past their wait, all else equal, minus the real ones; margin with base cost rates; a negative margin pays 0. S16 `cash` and
`drawn` are at the end of the day, after the line; they are `NaN` only after the stop (day `broke + grace_days - 1` is the last with value). S17 `-1e-9` is absolute. S18 the cross-check divides
by the larger of the two balances and one day of sales. S14 more cash may, in rare cases, break a company earlier because management reacts later: the test of section 7.4 is required
only when there is nothing to cut.

**Uniform numbers.** R1 no refinement in Acklam. R2 `tests/uniform.json` is a list of `{seed, path, stream, k, u}`: 200 of them, over several seeds, paths and streams.

**Blows.** B2 the context is `{ channels: [{id, name, share}], systems_share, key_person_share, premises_share }`; an unknown name is an error, a missing one takes the library's typical value.
B3 pair streams use `a * 4096 + b`. B4 median 0 gives 0, rate 0 never happens. B5 a blow that was not going to happen this year can be pulled in. B6 `exp(s_m - sd^2 / 2)`, outside the recursion.
B7 only customer with customer needs the same target.

**Results.** T1 paths start at 0. T2 percentiles interpolate between neighbours; the median day is the mean of the two in the middle. T3 the number of blows counts all those of the year. Y1 `why` repeats
the pass until nothing can be removed; on the same day the highest index goes first; a cause is the set of (type, target). V1 the worst start is the earliest day of breaking, then the lowest room, then the
earliest start. V2 where the text says «lowest cash» in `reverse`, use the lowest **room**. V3 `limit` is null when size has no effect, 0 if it breaks with size 0. V4 in triples each of the three goes first at
0, 60, .., 300 and the other two come 0, 30, 60 or 90 days after the first. V5 chance of a triple: `pa pb pc` times `P(xy) / (px py)` for each pair, capped by the smallest pair. V6 a company that breaks with no blow has
no pairs or triples and says so in `without_blows`.

**Protections.** P1 the company pays: yearly cost / 12 with each monthly payment, together with the rent, and management cannot cut it; a one-off cost is paid on day 0. P2 every blow keeps the index
it has with no protection; a protection never removes a blow, it sets its rate to 0 or changes its size. P3 budgets: 0 to `budget` (or the price of everything) in 12 equal steps; only plans that no cheaper one
equals are returned. P4 order: company and context, then blows. P5 greedy by gain of survival per money, then swaps, removals and additions **two at a time**, until nothing improves.

## 9. Decisions of v1.2
- `limit`: if the blow breaks the company at its bad size, bisect between 0 and the bad size; if not, but it breaks at `max`, between the bad size and `max`; else null. 24 steps, keep the upper end.
- Protections: `fixed_day` and `opening_room` never include them. The one-off cost is an outflow of day 0, it does not change `company.cash`. The budget looks at the **first-year cost** = one-off + yearly.
  The list of blows is made once with the company as it is today: a customer that a protection takes under 5 % keeps its blow with the new share. An improvement is at least one more path that survives.
- Unknown channel id in the context: error. Ties in the choice of the 12 blows: lowest index.
- `data/sales_model.json`: `{ kind: 'ar1' | 'table', ... }`, defined in `data/README.md` when it exists; both programs read the same file.

## 10. What v1.3 adds (after a finance director read v1.2)
Every new field is optional and its default gives exactly the results of v1.2. They win over the text above.

**10.1 Stock.** `suppliers[].stock_days` (integer 0..365, default 0): goods are bought that many days before they are sold. On day t the purchases of that supplier are
`revenue_per_day * buying_t * cost_rate * multipliers`, with `buying_t = season_(t + stock_days) * salesPath * product(1 - demand falls) * ops * (sum of the shares that still buy that day)`, due on `t + paid_in_days`.
With `stock_days = 0` it is the rule of step 4. Before day 0: `outflow[k] += revenue_per_day * cost_rate * season_(k - paid_in_days + stock_days)`. The season wraps around the year.

**10.2 Customers that pay in advance.** `customers[].pays_in_days` may be negative, down to -180 (`a = -pays_in_days`). On day t the company collects `revenue_per_day * share * season_(t + a) * salesPath * demand falls * ops`
(only while the customer buys), the same day. Nothing is owed by that customer and there are no books before day 0 for it. Sales of the day count as always. `customer_late` does nothing to it.

**10.3 Wages that go with a customer.** `customers[].payroll_share` (0..1, default 0; the sum may not pass 1) and `can_cut.notice_days` (default 60). When a customer is lost on day d, from day `d + notice_days` the monthly
payroll is multiplied by `1 - sum(payroll_share of the lost customers whose notice has passed)`. It multiplies with the cut of management. No severance.

**10.4 A lost customer that is replaced.** The event `customer_lost` accepts `regain` (0..1, default 0) and `regain_days` (default 365): from `day + regain_days` that customer's place sells `regain` times its share, with the same
terms, and the same part of its wages comes back.

**10.5 Costs that grow with sales.** `grow_costs` (0..1, default 0): at each monthly payment, payroll and other fixed costs are multiplied by `1 + grow_costs * max(0, g - 1.1)`, with `g = salesPath` of the month of day t.

**10.6 Taxes and known payments.** `tax_month` (default 0) is paid with each monthly payment, belongs to `fixed_day`, and stops from the day management reacts. `scheduled: { day, amount }[]` (default empty): paid on that day, like
a one-off cost; several on one day add up; those with `day >= H` are ignored.

**10.7 The hole.** `opts.keep_going` (default false): the simulation does not stop when it breaks. It returns the same `broke`, and besides `short_days` (days with `cash < -1e-9`), `deepest` (the lowest cash, 0 if never under) and
`recovered` (first day from which cash stays at 0 or more until the end; null if it ends under 0; 0 if it was never short). `cash` has a value every day.

**Tests besides those of section 7:** defaults give v1.2 to the last bit on the 1,500 cases; one hand calculation for each of 10.1 to 10.7; an importer that sells 60 % between September and December and pays its goods 100
days before (checked against a calculation written apart); money is conserved with everything on.

## 11. Decisions of v1.3.1
- **The same customer lost twice.** Sales follow the latest loss (its `regain` and `regain_days` replace the earlier ones). Wages that have left do not come back because of a new loss: from day `d + notice_days` of any
  loss they are gone, and they return only with a `regain` of the latest loss. What is owed is reduced by each loss, one after another.
- **Two credit cuts that overlap:** the first one falling due never raises the limit again.
- **Refunds** to customers that paid in advance do not exist. A negative amount in `scheduled` is an error. `recovered` as in 10.7. Unknown channel id: error (section 9). Ties between plans: the cheaper, then the one with
  fewer protections, then the order of the list.
- Input of the comparison of whole results: `{ company, context, library, protections, opts, stress, why, reverse, protect }`.

## 12. What was agreed by message and belongs in the text (v1.3.2)
- `insurance.credit_wait_days` (default 90): day on which the credit insurance pays, counted from the loss.
- `insurance.cyber_interruption_cover` (default: equal to `interruption_cover`): cover for the sales taken away by a cyberattack; `interruption_cover` is then for `premises_stop`. When both kinds are past their wait on the same
  day, the sales taken away are attributed in the order of the events' start and, on the same day, of the **index of the blow** in the list, never of the order in which a search tries them. Each one is the extra loss over the previous ones.
- `credit_cut` with `size` = part of the limit that is cut (default 1): from `day` the limit becomes `limit * (1 - size)`, or what is drawn at the start of that day if that is higher, until `day + 60`; on `day + 60` what is drawn
  above `limit * (1 - size)` is paid and the limit becomes `limit * (1 - size)`.
- `options.salesPath(p, out)`: fills the monthly multipliers of year p. The page uses it with `data/sales/`; the simple formula of section 5 stays as the default of the engine.
- Two plans that save the same: the cheaper one, always.


## 13. What v1.4 adds (after the second blind review)
The defaults give v1.3.2 to the last bit, except where v1.3.2 failed an error check that it should have passed or passed one that it should have failed.
- **13.1 `owner_keeps`** (list of amounts, default empty): on payday k (day `30 * k + 29`, k from 0) the owners take `max(0, owner_month - (owner_keeps[k] ?? 0))` instead of `owner_month`. It only counts while they are paid: from the day
  management reacts they take nothing and nothing is kept. Each amount is finite, 0 or more, and at most `owner_month`; at most 12 amounts.
- **13.2 The wage cut decided on the day.** `opts.payroll_cut_on(t)` (optional function, 0..1): it is called once, on the day `reacted`, before that day's one-off cost of the cut, and what it returns takes the place of `can_cut.payroll` in that
  simulation. Without it, `can_cut.payroll`. The result carries `payroll_cut`, the part that was applied (null if management did not react). The Python program takes the same option; the comparison may also pass a fixed `can_cut.payroll` equal to
  the `payroll_cut` of the other, which has to give the same accounts.
- **13.3 `limit`**: the result carries, for every day, the credit limit at the end of the day, next to `drawn`.
- **13.4 `blow_index`** of an event (integer, optional; default: its place in the list) decides every order of events of the same day in which the order changes the result, not only the attribution of claims: events are applied by `day`, then by
  `blow_index`, then by their place in the list. The order of the list alone never changes a result when the indices are given.
- **13.5 Checks.** `customers[].share` is a weight, as in section 1: finite, 0 or more, with a sum over 0, and it is divided by the sum; it is not limited to 1. The limit `1 + 1e-9` is for the sum of `payroll_share`. 0..1 exactly: `payroll_share`,
  `stops_share`, `grow_costs`, `regain`, `can_cut.payroll`, `can_cut.other`. `demand_fall`, `credit_cut`, `customer_lost` and every `share` of an event: 0..1. Amounts of money, scheduled or not: finite and at most `1e15`; a charge of an
  event, `size * revenue_per_day`, the same. `credit_cover`, `cyber_cover`, `interruption_cover`, `cyber_interruption_cover`: 0..1. Ids of customers, suppliers, channels and loans: unique, not empty. Both programs refuse the same companies:
  a common file of at least 40 bad inputs, `engine/tests/bad_inputs.json`, that both read.
- **13.6 Readings that were asked.** Not limited to 1: `cost_rate`, `other_variable_rate`, `rate_year` and the size of the events not named in 13.5. An event with `day >= H` does nothing and is checked all the same. `blow_index`: integer, 0 or more;
  absent or null = its place; ties by place. Ids are text that is not empty, unique inside each list. `start_day`: integer 0..364. `null` in an optional field is its default; inside `owner_keeps` it is an error. `payroll_cut_on` that returns
  something outside 0..1 is an error. The threshold of the reaction keeps the whole `owner_month`, whatever `owner_keeps` says. The limit of 1e15 is for every amount of the company, protections included. The same customer lost twice on one
  day: the latest is the last by (`day`, `blow_index`, place).
- **13.7 What an event has to carry.** The six names of section 2 are always written: `type`, `target`, `day`, `size`, `duration`, `share`. A missing one is an error, because an event is «with everything decided» and a forgotten size must not
  pass as zero. The only exception is `size` in `credit_cut`, which is 1 when it is missing. Written as `null`: `size`, `duration` and `share` are 0 and `target` is nobody. `regain`, `regain_days` and `blow_index` are optional, and there
  missing and null are the same. A target on a blow that takes none, `channel_closed` without the id of a channel, or an id that is not in the company: error.
- **13.8 Equal rooms in a search.** The starts and the gaps are tried in the order of the text (earliest start first, then the smallest gaps). A schedule takes the place of the best one so far only if the room it leaves is lower by more than
  `1e-9 * max(|room of the best one|, revenue_per_day)`. So two that differ by rounding are the same and the first one tried stays: the answer does not depend on the last bit. It holds for one blow, for pairs and for sets of three, in the engine and in the core.
  With the same start and gaps, the blow of the lowest index goes first before the others do; in sets of three the gap of the lower index of the other two comes before that of the higher. Days already tried are not tried again.
  `limit`: when the largest size does not break it on the worst start, the other starts are tried in the same order, and the limit is worked out on the first one where it does. It is null only when no start breaks.
