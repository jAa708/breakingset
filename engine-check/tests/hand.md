# Hand calculation (section 7, test 2)

Company of `tests/helpers.py`, `base()`. No events, no season, sales path all ones, H = 365.

| per day | |
|---|---|
| sales | 1,000 (customer A 40 %, customer B 60 %; both pay in 30 days) |
| suppliers | 1,000 x (0.30 + 0.10) = 400, both paid in 30 days |
| other variable | 1,000 x 0.10 = 100, paid the same day |

Same terms on both sides and no season, so from day 0 each day brings 1,000 and takes 400 + 100: **+500 a day**.

Payments fall on days 29, 59, .., 359: **12 of them**, each 6,000 + 2,000 + 1,000 + 3,000 = 12,000.

Closing cash = 100,000 + 365 x 500 - 12 x 12,000 = 100,000 + 182,500 - 144,000 = **138,500**.

Lowest cash = day 0, 100,500. Management does not react: 30 x 12,000 / 30.4375 = 11,827.5 is never reached.
