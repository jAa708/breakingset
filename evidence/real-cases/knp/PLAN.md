# Plan: one real closed haulier, played from its own published accounts

Written on 25-Dec-2026, before the company was played even once. `SEAL.txt` holds the hash of this file and of `company.json`, made before the first run.

**The company.** KNP Logistics Group Limited, United Kingdom, number 07672659, haulage and storage. In administration since 25 September 2023, in liquidation since September 2025. It is played as a group (parent and subsidiaries), as its accounts show it. No person is named here, and no company that trades today.

**The question.** Can this page play a real company from its published accounts, with what its administrators named, at the sizes of our library? It is not whether the page would have warned anybody.

## 1. What is published

All from the public register of companies (`find-and-update.company-information.service.gov.uk/company/07672659/filing-history`). Printed page number of each paper. Labels are as printed; sentences are told in our words, and the page is given so that anybody can read the original.

- **[A]** Group accounts for the year ended 31 May 2022, filed 15 November 2022: `/MzM1ODUxNDIzNWFkaXF6a2N4/document?format=pdf`
- **[P]** Administrators' proposals, 13 November 2023, filed 16 November 2023: `/MzM5OTc5OTUxMWFkaXF6a2N4/document?format=pdf`

| Figure, 31 May 2022 | £ | Where |
|---|---:|---|
| Turnover (United Kingdom 87,777,904; overseas 6,718,918) | 94,496,822 | [A] p. 21, 32 |
| Operating profit; other operating income | 1,595,472; 122,506 | [A] p. 21 |
| Profit before taxation | 1,000,287 | [A] p. 21 |
| Wages, social security and pensions | 32,738,384 | [A] p. 32 |
| Average number of employees | 715 people | [A] p. 32 |
| Cash at bank and in hand (a year before: 2,409,735) | 541,111 | [A] p. 23 |
| Trade debtors; provision for doubtful debts | 19,914,950; 100,000 | [A] p. 39 |
| Trade creditors | 11,343,984 | [A] p. 40 |
| VAT; social security and other taxes, owed | 1,623,898; 836,488 | [A] p. 40 |
| Other loans, the invoice finance (a year before: 8,403,745) | 9,505,982 | [A] p. 40 |
| Bank loans: within one year or on demand; 1-2 years; 2-5 years | 2,075,155; 1,252,089; 4,385,419 | [A] p. 40 |
| Hire purchase: net; to pay within one year; in all | 2,345,465; 788,243; 2,563,695 | [A] p. 41 |
| Operating leases that cannot be cancelled, within one year | 4,816,330 | [A] p. 41 |
| Depreciation: owned; on hire purchase. Goodwill. Loss on disposals | 570,041; 407,977. 205,974. 4,685 | [A] p. 33 |
| Interest: bank; bank loans; hire purchase | 409,346; 123,998; 61,844 | [A] p. 33 |
| Tax paid in the year; dividends | none; none | [A] p. 27, 4 |
| Emissions of its diesel, in kg of CO2e | 25,001,510.70 | [A] p. 4 |

**What the administrators say** ([P] p. 2 and 3, in our words). A large warehouse taken in Luton in March 2023 cost money and lost money at first; the market got softer and costs rose; trading got worse in early 2023 and the group already had a payment plan with the tax office. On 13 June 2023 a ransomware attack hit financial and operating systems. On 7 July £2.2 million of VAT fell due, with £1 million still owed under the plan: "Payment was not made due to ongoing cash constraints". The tax office withdrew the plan. A buyer stepped back because the group could not produce solid figures after the attack. At the end it owed its main lender £10,015k on invoices and £6,416k in loans ([P] p. 12).

**This goes against us, and it is said first.**
1. It was short of cash **before** the attack.
2. **Nobody says that its bank cut its credit.** What was withdrawn was the plan of the tax office, and what never came was new money. Neither is one of our fifteen blows. A press report from its co-owner says that a bank would lend only with records that the attack had destroyed (claimsjournal.com, 6 December 2024).
3. The last accounts are of a year before the attack. Luton and the losses of 2023 are in no published accounts. So the company that we play is healthier than the one that was attacked.

## 2. What is missing and how it is filled

Only with a rule of this project or a public average, never by eye. Low and high are the values of section 5.

| Missing | Taken | Rule | Low | High |
|---|---|---|---|---|
| **Limit of the invoice finance** | 9,505,982, what was used: no room left | what the page does when an owner gives only what is used (`ai/src/draft-to-company.ts`) | the same | 15,851,960 and 17,833,455: 80 and 90 % of its invoices, British Business Bank, «Invoice finance» |
| **Payments of the bank loans** | 183,263 a month | what the accounts say falls due in a year, and its interest | 92,215: the pace at which the loans really went down until 25 September 2023, from [P] | the same |
| Part of the bills that moves with sales | 77.6 % | `data/sectors.json`, transport: all of the inputs, half of the other costs | 55.2 % | 91.0 % |
| Days until customers pay | 65 | trade debtors against sales with 20 % VAT in the United Kingdom | 57 | 77 |
| Days until it pays suppliers | 59 | trade creditors against bills with VAT | 33 | 70 |
| Fuel | 13.3 % of sales | emissions / 2.51233 kg a litre (government factors, 2021) x 126.0 pence without VAT (government weekly prices, June 2021 to May 2022) | | |
| Sales that stop without computers | the library: half; all in the bad case | `data/blows.json` | 25 % | 100 % |
| Taxes owed | 0 | the sales are without VAT and the engine does not simulate VAT: to charge the debt and not the VAT inside the invoices would count one side only | 0 | 2,460,386 on day 20 |
| Interest of the invoice finance | 4.57 % | bank interest against the average of the two years | | 8.75 %: plus the rise of the Bank Rate to June 2023 |
| Machines bought | 570,041 a year | wear of what it owns; what is on hire purchase is paid there | 0 | 1,108,893: what it bought, without the land and what was financed |
| Tax on profits | 0 | it paid none | | 25 % of the profit, as the page fills it |
| Cuts when cash is short | 20 % of wages, 30 % of other bills, 30 days | the page's own | 0 and 0 | 40 and 50 % |
| Cyber insurance | nothing arrives in time | [P] p. 3: only limited costs were repaid | | £1 million after 45 days: the press gives that policy |
| Large customers | none named | the accounts do not say who buys. So the blows of customers cannot be tried | | |
| Cash | 541,111, published | | 10 % less | 10 % more; 2,409,735, a year before |

**Two readings, both reported, fixed now.** *Strict*: the column «Taken». *Kind*: the same with the two bold rows at the value that helps the company: a limit of 15,851,960 and loan payments of 92,215.

By hand, before playing: a normal year in the strict reading earns £2.78 million before interest and wear and pays £0.60 million of interest, £2.80 million of debt and £0.57 million of machines. It loses about £1.2 million of cash, and it has £0.54 million. **So I expect the strict reading to run out with no blow.** The kind reading is close to even and has £6.3 million of room.

## 3. The blows, their sizes and dates

Day 0 is 1 June 2023, with the last published accounts as if they were of that day.

| Blow of the library | Day | Usual case | Bad case, the one that the page plays |
|---|---|---|---|
| Cyberattack | 13 June 2023, day 12: the real date | 0.876 days of sales, 20 days, half of the sales | 6.0955 days of sales, 45 days, all of the sales |
| The bank cuts the credit: **the nearest one in our list, not what happened** | 7 July 2023, day 36: when the VAT was not paid | half of the line, due 60 days later | the whole line, due 60 days later |

Sizes are those of the library and are not touched. Apart, and called «after the fact»: the attack with the £3.2 million of the tax office due on day 36, which is what the administrators do say. It is not one of our blows.

## 4. What will be said for each result

- **Out of cash with no blow:** «Played from its last published accounts, it runs out of cash with no blow at all. So this case does not show what the blows did.» Beside it, that the same happened to 1,853 of 5,460 yearly reports of companies that did not fail.
- **Out with one:** «It gets through a normal year and not through the attack alone (or the credit cut alone).» Never «two blows brought it down».
- **Out only with the two:** «It gets through each one alone and not both.» With the sentence that nobody says that its bank cut its credit.
- **It does not break:** «The page plays it and it gets through. The company closed. The page did not see it.»
- **In all of them:** that it is told afterwards, that sizes are of the library, that the accounts are a year old. Never that the page would have warned anybody.

**When it may be shown on the page as a played case:** the two readings give the same of the four results, and at most one row of section 2 changes it inside its range. If not, what is shown is a sentence: which figure decides, and that nobody published it.

## 5. What is played

1. Each reading: no blow; each blow alone; both; at the bad and at the usual size, on the real dates.
2. Each reading as the page does it: 10,000 years, the fifteen blows alone on their worst date, the pairs, the help.
3. Each row of section 2 at its low and high value, one at a time, in both readings: the four plays, at both sizes.
4. In the kind reading, from how much room in the credit each result changes.

Nothing is added after seeing the results. If something is, it is said with the word «after».
