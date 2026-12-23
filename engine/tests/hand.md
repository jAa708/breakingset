# Hand calculations for the daily ledger

All inputs are invented in `hand.test.ts` and `protect.test.ts`. The rules come from ENGINE_SPEC.md v1.1 §§1–3, 7 and 8.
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
