# Real cases: the plan, as it can be published (25-Dec-2026)

The plan with the names, the list and the draw is kept by the author. This text says the same without them. **Ten of the twelve companies have no name here**, because some of these businesses go on under other owners.

## What was known before the rule was written (02:27)
Not everything was new. An earlier search had already looked at the papers of the six companies of the United States and of seven small ones. Three of those seven are here. Of the other four, two gave one single reason, Covid; they were left out by the limits below, which were written after that first look. That raises the share of companies that name several reasons. Only three of the twelve come from a list that nobody had read.

## Which companies
**United States: six, and all six count.** They were drawn by lot, before their names were seen, from the companies of our test that went into bankruptcy or receivership within a year of their report. Left out before the draw: the smallest and the largest by sales, drug makers and laboratories, one without customers, and those that this project already told. They are not all the failures. The list and the draw are kept by the author. No replacements.

**Small companies: six, of the United Kingdom.** First the seven of the earlier search, in the order of its report. Then a list of companies in liquidation of the public register, in the order in which a program found them. A company goes in if it meets four limits:
- a. the company is closed, looked up on the day;
- b. there is a public report, as text or as a scan that can be read;
- c. fewer than 250 people, by its papers;
- d. there is a public paper from before the fall, with words and not only figures.

A company is never left out for the reason that it gives, or because it gives none.

## What is written of each
- **Event**: something with a time in the papers, after the closing date of the last accounts and before the administrator, the receiver or the petition. Two are acts of the company itself, a recall and an interest payment that it did not make: they count because they moved cash or debt.
- **State**: losses, thin margins, large debts. Not an event. It is told apart.
- **Already told**: what the last accounts already said is not a later event.
- **Reason**: only what the company, its administrators or the court give as a reason, in the papers that we read. If there are none, it says «no reason in the papers that we read». Steps of one same chain count as one reason.
- **In our list**: `ours` (one of the fifteen of `data/blows.json`), `roughly` (the nearest, and why it is not the same), `not` (with its own name).
- What somebody alleges is written as alleged, with what the other side says. No name of a person.

## Quotations
Two at most for each company with a name, 15 words at most, letter by letter. `check_quotes.py` looks for each one in the paper. The papers are not in this folder: only the words, the address and the SHA-256. The companies without a name have no quotations here, because a sentence without its paper cannot be checked by who reads it.

## Changes after reading
- «After the last accounts» is counted from their closing date, not from the day of the signature.
- Two more answers for the reason: only states, and only events that its last report had already told.
- After three AI readers checked the first version against the papers (03:00): nine names came out; one event that the accounts had already told came out (26 events, not 27); four others changed their place in our list; two steps of one contract count as one reason; and «no reason found» became «no reason in the papers that we read», because the court's papers were not read.
- After a fourth AI reader checked that correction (03:12): one more name came out, so two are left; some descriptions lost their year or a detail that led to a company; and two sentences that said more than their paper were cut.
