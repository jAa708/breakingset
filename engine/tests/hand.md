# Hand calculations for the daily ledger

The examples use invented inputs from `hand.test.ts`, `protect.test.ts` and `v13.test.ts`.
The original ledger follows ENGINE_SPEC.md §§1–3, 7 and 8, with plan costs under §9.
Day 0 is the first simulated day. Each case starts with 1,000 cash, sales of 100 a day to
one customer, immediate settlement, flat season and demand, and no other flows unless
specified. Arrays show consecutive closing balances from day 0.

## Normal year

The customer and supplier both settle after seven days. Opening invoices replace the first
seven days of collections and payments. Each day brings 100, pays 20 to the supplier and
10 in other variable expenses, and adds 70 to cash. Each 30th day costs
300 + 20 + 10 + 10 = 340 for payroll, rent, other fixed costs and owner withdrawals.
Only the first month has a loan payment of 60. The stated balance of 20 does not cap it.

- Day 0 closes at 1,000 + 70 = 1,070.
- Day 29 closes at 1,000 + 30 × 70 − 340 − 60 = 2,700.
- Day 59 closes at 2,700 + 30 × 70 − 340 = 4,460.
- Day 364 closes at 1,000 + 365 × 70 − 12 × 340 − 60 = **22,410**. Sales total 365 × 100 = 36,500.

## Cash conservation over 46 days

Start with 100 cash and an undrawn line of 500 at 12% a year. Both payment terms are one day.
Daily operating cash is 100 − 20 − 10 = 70. The test reconciles both cash and debt every day.

| Days | Adjustment to operating cash | Closing cash and debt |
| --- | --- | --- |
| 0 | Cyber charge 3 × 100 = 300. Draw 130. | 0 and 130 |
| 1–4 | Keep cash up to the opening 100. Repay 0, 40, 70, 20. | 150 and 0 |
| 5–27 | Add 23 × 70. | 1,760 and 0 |
| 28 | Lawsuit costs 20 × 100 = 2,000. Draw 170. | 0 and 170 |
| 29 | Rent 100 plus interest 170 × 0.12 / 12 = 1.70. Draw 31.70. | 0 and 201.70 |
| 30–34 | Repay 0, 40, 70, 70, 21.70. | 148.30 and 0 |
| 35–45 | Add 11 × 70 and recover 50% of 300 on day 45. | 1,068.30 and 0 |

Total advances and repayments each equal 130 + 170 + 31.70 = 331.70.
Final cash is 100 + 46 × 70 − 300 − 2,000 − 101.70 + 150 + 331.70 − 331.70 = **1,068.30**.

## Each type of blow

| Blow | Calculation | Expected cash |
| --- | --- | --- |
| customer_lost | Two-day terms. Collect 100 on day 0. On day 1 lose 25% of two outstanding invoices, collect 75 each on days 1 and 2 and stop selling. On day 91 recover 50% of the erased 50. | [1100, 1175, 1250, 1250], then 1275 on day 91 |
| customer_late | Two-day terms. On day 1 round 1.5 to 2 extra days. Shift dues 1 and 2 to 3 and 4. Sales on days 1 and 2 arrive on 5 and 6 alongside the next two normal collections. | [1100, 1100, 1100, 1200, 1300, 1500, 1700] |
| demand_fall | Multiply 100 by 1, 0.8, 0.8 × 0.5, 0.5, max(0, 1 − 1.2), 1. | [1100, 1180, 1220, 1270, 1270, 1370] |
| supplier_fails | Two-day failure, three-day replacement, one-day buffer. Pay 20% × 1.15 = 23% on sales of 100, 50, 50, then 20% on 100. | [1077, 1115.5, 1154, 1234] |
| input_price | Pay after one day. Pay 20 + 10 initially, then 20 × 1.5 + 10, then (20 + 10) × 2, then 30. | [1070, 1130, 1170, 1240] |
| cyberattack | Collect 50 each of two days, pay 200 once, then collect 43 × 100 through day 44. Recover 75% × 200 on day 45 alongside sales. | 850, 900, 5200, 5450 on days 0, 1, 44, 45 |
| key_person | Two days at 75% of sales. Pay 3 × 100 once. | [775, 850, 950] |
| credit_cut | Start with 150 cash, zero sales and 120 drawn. Freeze the 500 limit at 120. A 170 loan payment on day 29 leaves −20. Grace of 70 days permits observing repayment of 120 on day 60. | −20 through day 59 from day 29, −140 on days 60 and 61 |
| rates_up | Zero sales and 1200 drawn. Interest is 1200 × (0.12 + 0.06 + 0.03) / 12 = 21 on day 29 and 1200 × 0.12 / 12 = 12 on day 59. | 979, then 967 |
| premises_stop | Two days with zero sales and a single charge of 100. | [900, 900, 1000] |
| lawsuit | Charge 4 × 100 on day 0 only. Another case starts after the three-day horizon. | [700, 800, 900] |
| channel_closed | Collect 60% of 100 twice, then 100. No charge. | [1060, 1120, 1220] |
| staff_cost | Add 30 × 100 each month. Pay 200 × 1.5 on day 29 and 200 on day 59. | 3700, then 6500 |
| currency | Day 0 costs (20 + 10) × 1.5 × 2 = 90. Day 1 costs 30. | [1010, 1080] |

## Timing and overlap

- **Interruption insurance.** A 10% key-person loss leaves 90 available. A cyberattack halves sales on days 0–4 and a premises stop halves them on days 1–3. Each has a one-day wait. Eligible losses are 0, 90 × 0.5 × 0.5 = 22.5, twice 90 × (1 − 0.5²) = 67.5, then 90 × 0.5 = 45. On days 45–49 add 80% of each loss times the margin 1 − 0.2 − 0.1 = 0.7 to the normal 70.
- **Credit insurance.** Delay all 900 opening invoices and the day-0 sale beyond day 91. Write off all 901 on day 1. On day 91 receive 901 × 100 × 0.5 = 45,050, leaving 46,050.
- **Overlapping delays.** A two-day delay covers days 0–2. A further three days on days 1–2 also moves the day-0 invoice. The first three sales arrive on days 5–7. Ordinary collection resumes on day 3. The daily receipts are 0, 0, 0, 100, 100, 200, 200, 200.
- **Calendar.** Season weights 3, ten 2s and 1 average 2. The day before the start is day 364, so day 0 nets (100 − 20) × 1/2 = 40. Days 1–31 settle sales at (100 − 20) × 3/2 × 2 = 240 each. Day 31 closes at 1,040 + 31 × 240 = 8,480. Day 32 adds 80 × 2/2 × 1 = 80.
- **Management.** Sales and variable payments cancel. Start with 550. The threshold is min(30 × 450 / 30.4375, 550 / 2) = 275. A charge of 300 leaves 250 on day 0. On day 2 pay 25% of 200 in severance. On day 29 pay 150 + 50 + 50 + 0 = 250. Cash goes from 200 to −50. The first minimum and the start of failure are both day 29.
- **Room.** Cash 100 and unused credit 300 give an opening room of 400. With rent 500 the threshold is 200. Paying 200 on day 0 leaves cash 0 and debt 100, so room equals 200. Equality does not trigger cuts. A further 100 on day 2 first brings room to 100. The cuts start on day 3. With rent 50 the threshold is about 49.28 and neither payment triggers cuts.
- **Over-limit debt and a frozen line.** With zero cash, debt 75 and limit 50, a charge of 100 leaves −100. Available drawing is max(0, min(100, 50 − 75)) = 0 and room is −125. In the separate frozen-line test, debt 100 sets the limit to 100. Collections of 100 immediately repay it. Day 1 brings another 100 and a charge of 300 against 100 opening cash. Redrawing 100 leaves both cash and room at zero.
- **Two failures of one supplier.** The failure intervals are [0, 3) and [1, 5). The one-day buffer delays each sales loss. Sales are 100, 50, 25, 50, 50, 100, totaling 375. Multiply each by 1 − 0.2 × 1.15ⁿ to get net cash, with n equal to 1, 2, 2, 1, 1, 0. A three-day buffer alone covers the first failure entirely and cash closes at 1,000 + 3 × 77 + 80 = 1,311.
- **Margin floor.** With 90% other variable costs and a 20% supplier cost, interruption recovery is 100 × max(0, 1 − 0.9 − 0.2) = 0. The first day has no sales. The next 45 each cost 10 net, leaving 550.
- **Null inputs.** A two-day delay of duration zero moves the opening invoice due today to day 2. The 200 charge still falls on day 0. Daily receipts of 0, 100, 200 give closes of 800, 900, 1,100.
- **Absolute tolerance.** A first charge of 10⁻⁹ leaves cash exactly on the boundary. Another 10⁻¹⁰ on day 1 starts the shortfall. A two-day grace confirms failure on day 2, before a three-day lag expires.
- **Grace.** Start at zero, collect 1 per day and pay 2.5 on day 0 and 5 on day 3. Cash is −1.5, −0.5, 0.5, −3.5, −2.5, −1.5. Three consecutive negative closes confirm failure on day 5, dated day 3. The next close is undefined.

## When protection helps

Under a fixed policy with zero net operating cash, subtract 100 on day 0, recover
100 × cyber coverage on day 45 and subtract 200 on day 46. The test increases opening
cash from 0 to 400 in steps of 25 and free coverage from 0 to 1 in steps of 0.25.
Each increase leaves failure unchanged or delays it. With opening cash 200, only full
coverage prevents failure on day 46.

The management trigger in §3 prevents a general guarantee. With zero net operating cash, no line,
owner withdrawals of 100 and one loan payment of 10, the fixed-cost cap is 30 × 100 / 30.4375 ≈ 98.56.
A charge of 50 leaves 40 from an opening 90, below 90 / 2 = 45. Cuts start on day 1.
The day-29 close is 40 − 10 = 30. Starting at 105 leaves 55, above 105 / 2 = 52.5.
Cuts wait until day 30, leaving 55 − 100 − 10 = −55 on day 29.
Failure is confirmed on day 38 and dated day 29.

With an opening 300 and annual protection costing 240, paying 180 up front leaves
120. That is below min(30 × 250 / 30.4375, 150), so the owner and all other fixed
payments stop on day 1. Each 30th day still costs 240 / 12 = 20. Days 29 and 59
close at 100 and 80. In the separate search test the first-year price is 120 + 15
= 135. A 225 reserve less a 200 lawsuit and the 15 initial payment leaves 10, exactly
enough for the day-29 fee of 10. Day 59 closes at −10.

## New cash flows in v1.3

These examples use the invented inputs in `v13.test.ts` and the rules in ENGINE_SPEC.md §§10–11.
The opening defaults at the top of this file still apply.

### 10.1 Stock

Start on day 363 of the year. December weighs 0.5 and January 1.5 after normalization.
Two equal buyers share demand of 2. One disappears on day 0. A 50% demand loss and a 50%
operating stop affect that day only. Sales are 100 × 0.5 × 0.5 × 2 × 0.5 × 0.5 = 12.50,
then 50, 150 and 150, totaling 362.50.

The supplier charges 20%, orders three days early and allows two days to pay. Opening bills
use year days 363 + 3 − 2 = 364 and 365, which wraps to 0. They cost 10 and 30.
The day-0 order uses January's season and a doubled input price, so day 2 costs
100 × 1.5 × 2 × 0.5 × 0.5 × 0.5 × 0.2 × 2 = 15. Day 3 costs
100 × 1.5 × 2 × 0.5 × 0.2 = 30. Closing cash is **1,002.50, 1,022.50, 1,157.50, 1,277.50**.

### 10.2 Prepayments

Start on day 30. Today weighs 0 and tomorrow weighs 2. The buyer prepays one day early
and stock arrives one day early. The path factor is 2. Two half losses on day 0 give
100 × 2 × 2 × 0.5 × 0.5 = 100 of receipts despite zero sales. A delay of 12 days has
no effect. Losing the buyer on day 2 leaves nothing to insure. A quarter returns on day 3.
Receipts are 100, 400, 0, 100, 100. Paying 20% of each leaves **1,080, 1,400, 1,400,
1,480, 1,560**. Recorded sales sum to 0 + 400 + 0 + 100 + 100 = 600.

With a flat season, 180 days of prepayment and 365 days of stock, today's path still
governs both flows. At 2 through day 30 and 0.5 on day 31, sales total
31 × 200 + 50 = 6,250. Cash rises from 1,000 to 5,960 and then 6,000.

### 10.3 Notice and payroll

With zero sales, two buyers lost on days 0 and 1 carry 50% and 25% of payroll.
Paying 650 on day 0 leaves 350, below 30 × 400 / 30.4375 ≈ 394.25.
Management cuts 25% on day 1 and pays 400 × 0.25 = 100 once, leaving 250.
Notice lasts 29 days. Day 29 costs 400 × 0.75 × 0.5 = 150 and day 59 costs
400 × 0.75 × 0.25 = 75. Cash closes at **100 and 25**.
With the default 60-day notice, no initial payment and no management payroll cut,
pay 400, 400 and 100 on days 29, 59 and 89. The closes are 600, 200 and 100.

### 10.4 Replacements

The lost buyer pays half of two outstanding invoices of 100, leaving 1,100 on day 1.
With zero notice, day 29 costs 200 × (1 − 0.6) = 80. Half the sales return on day 30.
Two-day terms put the first receipt on day 32. Day 59 costs 200 × (1 − 0.6 × 0.5) = 140.
Sales total 30 × 50 = 1,500. Cash closes at **1,020 + 28 × 50 − 140 = 2,280**.
In a separate case, the default replacement delay puts the first 25 on day 365.

#### Repeated losses under §11

- **After notice.** A buyer carrying all wages returns halfway on day 0, is lost again
  on day 59 and returns at 25% on day 79. The first notice expires on day 30. With
  no sales, wages on days 29, 59 and 89 cost 200, 0 and 200 × 0.25 = 50.
  The balances are **800, 800 and 750**.
- **Before notice.** The losses on days 0 and 10 are supplied in reverse order.
  The second cancels the full return planned for day 20. On day 29 the first notice
  expires and wages cost 400 × 0.5 = 200. From day 40 the new buyer brings in 25 a day.
  Day 59 closes at 800 + 20 × 25 − 400 × (0.5 + 0.5 × 0.25) = **1,050**.
- **Same day.** Each opening invoice of 100 pays 100 × 0.5 × 0.75 = 37.50.
  The two losses erase 100 and then 25 in total. The day-2 insurance payment is
  (100 + 25) × 0.5 = 62.50. Half the sales return on day 1, collected from day 3.
  The four closes are **1,037.50, 1,075, 1,137.50 and 1,187.50**. Reversing the
  losses restores sales on day 0, so total sales change from 3 × 50 to 4 × 100.
- **Prepayment.** A buyer pays 100 on day 0. Losing it on day 1 leaves that cash
  intact. Pay 200 on day 2, collect 50 daily from day 3 and pay 100 more on day 5.
  Closes are **100, 100, −100, −50, 0, −50, 0**. The final recovery is on day 6.

### 10.5 Growth

Sales are zero. The path alone sets the multiplier. At 1.1, 2.1 and 0.5 the factors
are 1, 1 + 0.5 × (2.1 − 1.1) = 1.5, and 1. The middle payroll also doubles.
Pay 100 + 100 + 10 + 20 = 230, then (200 + 100) × 1.5 + 10 + 20 = 480,
then 230 again. Cash closes at **770, 290, 60**.

### 10.6 Tax and scheduled payments

With no sales, the two payments on day 0 leave 1,000 − 150 − 250 = 600.
Tax of 200 on day 29 leaves 400. Paying 210 on day 57 leaves 190,
below min(30 × 200 / 30.4375, 500) ≈ 197.13. The two-day lag ends on day 59,
so that month's tax is zero. The 999 due on day 60 falls outside the horizon.
Final cash is **190**.

### 10.7 Continuing after failure

Start at zero and collect 1 per day. Pay 3 on day 0 and 5 on day 3.
Closing cash is **−2, −1, 0, −4, −3, −2, −1, 0, 1**. Grace of two days confirms
the day-0 failure on day 1. Six days are short, the low is −4 on day 3 and the
last recovery is day 7. Ending on day 6 gives no recovery. With the default grace
and only the first three days observed, there is no failure and recovery is day 2.
Starting again at zero with no revenue, two payments of 10⁻⁹ and 10⁻¹⁰ leave
−10⁻⁹ and −1.1 × 10⁻⁹. Only the second crosses the strict shortfall threshold.

One buyer pays 600 × 0.31 = 186 each day. Another pays two invoices of
b = 600 × 0.69 on day 1 because the first was delayed. The closing balance after
paying 1,200 is 186 + (186 + (b + b) − 1,200) = −2⁻⁴³ in binary64. That is above
the shortfall threshold but still below zero on the last day. No day counts as
short and there is no final nonnegative stretch.

## Importer paying 100 days early

Under §1, September begins at ceil(8 × 30.4375) = 244. Assign the first 244 days
sales of 363 each and the remaining 121 sales of 1,098 each. The twelve weights
average (8 × 363 + 4 × 1,098) / 12 = 608, also the daily revenue input. Thus the
two blocks bring in 88,572 and 132,858. September–December accounts for
132,858 / 221,430 = **60%**. The supplier receives 75% of the sale 100 days earlier.
The following four constant flows give all 365 closes independently of the engine's
calendar and invoicing code.

| Days | Count | Receipts less purchases per day | Cash at end |
| --- | ---: | ---: | ---: |
| 0–143 | 144 | 363 − 0.75 × 363 = 90.75 | 1,000 + 144 × 90.75 = 14,068 |
| 144–243 | 100 | 363 − 0.75 × 1,098 = −460.50 | −31,982 |
| 244–264 | 21 | 1,098 − 0.75 × 1,098 = 274.50 | −26,217.50 |
| 265–364 | 100 | 1,098 − 0.75 × 363 = 825.75 | 56,357.50 |

Failure starts on day 144 + floor(14,068 / 460.50) = **174**. Cash stays negative
until day 264 + ceil(26,217.50 / 825.75) = **296**. This gives 296 − 174 = 122 short days.

## Insurance and the credit line

- **Credit.** On day 1 half of four invoices of 100 is erased, including the one due
  after day 3. The insurer pays 4 × 100 × 0.5 × 0.75 = 150. With a two-day wait,
  closes are 1,100, 1,150, 1,200, 1,400. With no wait they are 1,100, 1,300, 1,350, 1,400.
- **Claim rounding.** Two buyers with two days of credit each owe 2 × 0.5 = 1 on day 0.
  Losing both gives two insurance payments of 0.03 on day 46. The cyberattack on day 1
  exhausts the opening 10,000,000 and returns that amount on day 46. The original ledger
  books this known refund first. In binary64 the balance after the scheduled bill is
  (10,000,000 + 0.03 + 0.03) − (10,000,000 + 0.06) = −2⁻²⁹, just below −10⁻⁹.
  One day of grace puts the failure on day 46. Grouping the small payments first gives zero.
- **Interruptions.** A key-person stop leaves 80 of sales. A cyberattack removes 25% and
  a premises stop removes 50%. The base margin is 75%. The first day of each stop is
  excluded by the wait. When only the cyberattack has passed it, the site still halves
  the base. Recovery is 80 × 0.5 × 0.25 × 0.4 × 0.75 = 3. Once both qualify, cyber
  first gives (20 × 0.4 + 30 × 0.8) × 0.75 = 24. With the site first the amount is
  (40 × 0.8 + 10 × 0.4) × 0.75 = 27. A zero second cover leaves 6 or 24 respectively.
  Add each recovery to the ordinary 75 after 45 days.
- **Simultaneous starts (§12).** In `v13.test.ts`, cyber index 9 precedes site index 13
  even when the site comes first in the trial. Both orders pay 24. Moving the site
  to index 0 gives 27, as does starting the site a day earlier. Direct events without
  indices use their input positions.
- **Triple replay (§12).** In `reverse.test.ts`, opening cash is 100. The first 31 days
  bring in 20 each before interruptions. The rest through day 45 have zero sales.
  The cyberattack at index 0 takes 25% and the premises stop at index 1 halves the rest.
  The lawsuit costs 5 × 10 = 50. Only cyber losses have cover. Day 45 receives
  20 × 0.25 = 5 for day 0 and pays 300. The minimum is
  **100 + 31 × 20 × 0.75 × 0.5 − 50 + 5 − 300 = −12.50**.
- **Credit cut.** Start with 100 cash, no sales and 800 drawn against 1,000.
  A half cut on day 2 freezes the limit at 800 through day 61. On day 62 repay
  800 − 500 = 300, leaving −200 and debt 500. A full cut, also the default when
  size is omitted, leaves −700 and no debt.
  With only 100 drawn, a half cut immediately permits another 400. A charge of 600
  leaves 100 − 600 + 400 = −100. A zero cut allows the whole shortfall to be drawn.
- **Debt above the limit.** With 1,200 drawn against 1,000, even a cut of zero
  (including an explicit null under S3) freezes 1,200 through day 61. On day 62
  repay 1,200 − 1,000 = 200, leaving 100 − 200 = −100 and debt 1,000.
- **Overlapping cuts.** With 800 drawn, a second half cut on day 3 targets
  800 × 0.5 = 400. The two maturities call 300 and 100 on consecutive days.
  With 100 drawn, the targets instead become 500 and 250. The first maturity keeps
  the lower cap. Paying 500 on day 62 leaves 100 − 500 + (250 − 100) = −250.

## Equal survival at different prices

In `cross/ts_stress_22.json`, case 1, the reserve, credit line and screening at
level 2 cost 1,891 + 1,540 + 917 = 4,348. The alternative uses reserve level 1,
line level 2 and backup level 1. Backup costs 891 a year plus 290 up front.
The first-year total is 945 + 1,540 + 1,181 = 3,666. Both plans keep 196 of 200 paths alive in
`cross.test.ts`. The saving at 196 / 200 = 98% survival is **4,348 − 3,666 = 682**.

## Daily reconciliation with all v1.3 features

The 91-day case starts with 1,000 cash and a 2,000 undrawn line. Daily sales before
shocks are 120 × 1.5 = 180. Buyer A accounts for 120 and prepays ten days ahead.
Buyer B accounts for 60 on two-day terms, is lost on day 0 and returns at half
volume on day 30. On day 1 two half stops reduce A's sales to 30. Season doubles
on day 92, so A's receipts and advance purchases double from day 82.

| Flow | Calculation | Total |
| --- | --- | ---: |
| Sales | 29 × 120 + 30 + 61 × 150 | 12,660 |
| Collections | A pays 90 × 120 + 30 + 9 × 120. B pays 59 × 30 from day 32. | 13,680 |
| Other variable | 0.25 × 12,660 | 3,165 |
| Stock | 0.25 × (12,660 + 9 × 150) | 3,502.50 |
| Credit insurance on day 3 | 0.5 × 2 opening invoices × 120 / 3 | 40 |
| Insurance on day 46 | 0.5 × 240 cyber charge + 0.5 margin × (60 × 0.8 + 30 × 0.4) | 150 |

Growth is 1 + 0.5 × (1.5 − 1.1) = 1.2. Notice expires on day 29. That day costs
400 × 0.5 × 1.2 in wages, 100 × 1.2 in other fixed charges, 20 rent, 10 owner,
50 tax, 50 loan and 120 / 12 in protection, totaling 500. The scheduled 4,000
forces a draw of 1,965. Room is 35, below the trigger of 30 × 580 / 30.4375.
On day 30 the line freezes at 1,965, management pays 400 × 0.25 = 100 and drops
owner and tax payments. The next two month ends each cost
400 × 0.75 × 0.75 × 1.2 + 100 × 0.5 × 1.2 + 20 + 10 = 360 before interest.
Only day 59 bears interest of 800 × 0.12 / 12 = 8.

Including the initial 20 for protection, the cyber charge and both scheduled payments,
the extra payments are 20 + 240 + 4,500 + 100 + 368 + 4,660 = 9,888. Total payments
before principal are 3,165 + 3,502.50 + 9,888 = 16,555.50.

Cash above the opening 1,000 repays 40 on day 45, 225 on day 46 and 12 × 75 through
day 58. It repays another 7 on day 63, 10 × 75 through day 73 and 43 on day 74.
Those repayments total 1,965. Day 89 draws 1,843. On day 90 the half cut matures,
calling 1,843 − 1,000 = 843. Advances total 3,808 and repayments total 2,808.
The last cash balance is **1,000 + 13,680 + 190 − 16,555.50 + 3,808 − 2,808 = −685.50**.
Only days 30, 31 and 90 are short at −55, −10 and −685.50. Two days of grace date
failure to day 30. The last deficit prevents recovery.
