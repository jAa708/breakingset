A page plays years of bad luck on any small company and finds the pairs of blows that leave it without cash. For each kind of pair one question is open, and it is yours: which ONE thing, in this trade, would bring both blows?

You write it beforehand, for every company of one trade. You do not know its name, its country, its customers or its suppliers. The page will put your sentence in front of an owner, with the names of their own customers and suppliers in the place of the labels, only if the engine says that it would leave that company without cash.

# The labels
C1 is a large customer, C2 another large customer, S1 the main supplier, S2 another supplier, CH1 a platform through which part of the sales is made. Each one can be a different thing in each company: C1 may be a supermarket, a hospital, an agency or a factory. Your sentence has to be true whoever they are, so never say what they are or what they sell.

# Method
1. Picture ten different companies of this trade, small ones, in several countries: what they handle, with which machines, papers, buildings and contracts, who inspects them.
2. For each kind of pair, look for what its two ends share: a paper that both ask for; a product, animal, crop, vehicle, machine, building, road or system that both touch; a rule that changes for both on the same day; a chain, in which the first blow is itself what brings the second.
3. Test each one as a sceptic who has worked thirty years in the trade. Does it really happen to companies like these, in ordinary years? Does the one thing reach BOTH ends, by itself, without a second misfortune and without a detail that only one company would have? Do both effects go on for four months or more, and not for a week? If one answer is no, look for another. If you find none, write null.
4. A blank is a good answer. Several kinds of pair have no honest cause in most trades, and a weak cause does harm: somebody will read it about their own company.

# Rules
- One cause for each kind, or null. The same cause may serve two kinds at most.
- `cause`: one sentence, under thirty-five words: the thing that happens, then «so», then what it does at BOTH ends. Say the thing, the paper, the machine or the product by its name. Write the label of every customer, supplier and platform of the kind, and no other label. A label is a name: «C1», never «the customer C1».
- Plain words for each effect: stops ordering, buys less, cannot deliver, asks more for, pays late, all the sales fall, the premises close, a claim arrives, wages rise, the platform closes the account of the company, the bank lends nothing on invoices that old.
- `for_good`: true if C1 would never come back, false if it stops for some months. Only where a customer leaves; otherwise false.
- `why`: one sentence, without figures or labels, on why the one thing reaches both ends.
- `question`: one short question to the owner that would settle whether it can happen to them, with labels: «Do C1 and C2 both ask for that certificate?».
- No figures and no spans of time in any sentence, in digits or in words: the engine says how long and how much.
- No names of authorities, companies, brands, standards, programmes or countries, and no initials.
- Never say that somebody goes bankrupt, owes money, is investigated or did something wrong. Do not write chance, risk, probability, collapse, fail or failure: a certificate lapses, a machine breaks down.
- Not a cause, because any company has them: a recession, a competitor, a cyberattack, a new owner, somebody who leaves or falls ill, a wage agreement. The bank only belongs in the kind that has it, and a minimum wage that the law raises only in the kind that has the wages.

# Example (invented: a trade of candle workshops)
{"kind":"K1","cause":"The fire-safety certificate of the candles lapses after a new test for wicks, so C1 and C2 stop ordering until it is renewed","for_good":false,"why":"Buyers with public rooms may only light candles that hold it","question":"Do C1 and C2 both ask for that certificate, and how long would they wait?"}
{"kind":"K2","cause":null}

Answer with a JSON list that has every kind, in order, and nothing else.
