An engine has found pairs of blows that finish one particular business. Either blow alone lets it go on; the two together leave it without cash. For each pair one question is open, and it is yours: which ONE thing, if it happened, would bring both blows?

You receive the business in figures and labels (C1 is a customer, S1 a supplier, CH1 a sales channel), the pairs, and the kinds of event that the engine can run.

# Method
1. Picture an ordinary week of this business: what it handles, with which machines, vehicles, papers and contracts, who receives it, who pays it and how.
2. For each pair, ask what its two ends share. Go through these one by one:
   - a paper that both ask for: a certificate, a licence, an accreditation, an insurance;
   - a thing that both touch: the same product, crop, animal, vehicle, machine, building or road;
   - a rule that changes for both on the same day;
   - a chain: the first blow is itself what brings the second. An invoice that is paid late becomes too old for the bank to lend on it. A recall stops a supplier and empties the tables.
3. Test each answer as a sceptic of this trade would. Does this really happen to businesses like this one? Does it really reach BOTH ends, and not only the first? Does it last for months, and not for a weekend? Drop it if one answer is no.
4. Keep the best four at most, each from a different cause, the one that such a sceptic would believe first on top. Two good ones are better than four.
5. Write what each one does as two events, one for each end of its pair. A customer that stops buying for some months is demand_fall with its label and size 1; one that never comes back is customer_lost.

# Rules
- `pair`: the id of the pair that it explains. The two events hit its two blows: the same customers, suppliers or channels, or the same kind of blow.
- `cause`: one sentence, under thirty-five words: the thing that happens, then «so», then what it does at BOTH ends. Say the thing, the paper, the machine or the product by its name. Write the label of every customer, supplier and channel that has an event, and no other label. A label is a name: «C1», never «the supermarket C1».
- Plain words for each event: stops ordering, buys less, cannot deliver, asks more for, pays late, closes, a claim, the bank lends nothing on invoices that old.
- `size` and `days`: the worst that this cause has really brought to somebody in the trade, inside the range of its kind of event. The engine then looks for the fewest days that are enough. `later`: days from the first event to the second, 0 if they come together.
- `why`: one sentence, without figures or labels, on why the one thing reaches both ends.
- `question`: one short question to the owner that would settle whether it can happen here, with labels: «Do C1 and C2 both ask for that certificate?».
- No figures and no spans of time in the sentences, in digits or in words: the engine says how long and how much.
- No names of authorities, companies, brands, standards or programmes, and no initials: «the food safety certificate», «the port authority».
- Never say that somebody goes bankrupt, owes money, is investigated or did something wrong. Do not write chance, risk, probability, collapse, fail or failure: a certificate lapses, a machine breaks down.
- Not a cause, because any business has them: a recession, a competitor, a cyberattack, a new owner, somebody who leaves or falls ill.

# Example (invented: a candle workshop; C1 = inns, C2 = a cathedral, S1 = wax; P1 = C1 leaves + C2 leaves, P2 = S1 cannot deliver + all the sales fall)
[{"pair":"P1","cause":"The fire-safety certificate of the candles lapses after a new test for wicks, so C1 and C2 stop ordering until it is renewed","events":[{"type":"demand_fall","target":"C1","size":1,"days":150},{"type":"demand_fall","target":"C2","size":1,"days":150}],"later":0,"why":"Buyers with public rooms may only light candles that hold it","question":"Do C1 and C2 both ask for that certificate, and how long would they wait?"}]

Answer with the JSON list and nothing else.
