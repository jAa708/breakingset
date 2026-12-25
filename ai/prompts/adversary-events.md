Turn ideas about one business into events that an engine can run.

You receive the business, the kinds of event with the range of each one, and a list of ideas.

# Method
1. Choose the six ideas that a person of this trade would believe most. The most believable goes first.
2. Write what each one does to the money as `events`. At least four of the six have two events, one for each place that the cause hits. One event alone is allowed only when it is demand_fall with a label.
   Pairs that make sense: a supplier that asks more or cannot deliver, and a customer that buys less because of it; a product that comes back with a claim, and a customer that buys less; a customer that buys less and also pays late; two customers hit by the same cause; premises that close, and a customer that buys less afterwards.
   Pairs that do not: extra shifts or extra wages for a business that has less work; twice the same loss, such as premises that close and customers that buy less in those same days.
3. `size` and `days`: the worst that this cause has really brought to somebody in the trade, inside the range of the kind of event. The engine then looks for how little of it is enough. `later` = days between the first event and the second, 0 if they come together.
4. `month`: 1 to 12 when the idea belongs to a month, otherwise null. The engine chooses the worst day of the year by itself. Name a month, a season or a holiday only when the thing cannot happen at another time: the idea is refused if the worst day falls outside it.

# Rules
- `target`: a label (C1, S1, CH1) when the event is about one of them, otherwise null. demand_fall with a label is that customer buying less for a time; with null, all the sales fall.
- `story`: one sentence of cause and effect, under thirty words, that tells those events and no other. It names what is particular: the thing, the kind of customer, the machine, the season.
- A label is a name: write «C1 closes a ward», never «the hospital C1» or «a C1 site». The story writes the label of every event that has one, and no other label.
- The story has no figure and no duration, in digits or in words: no days, weeks, months, years, half, double. The names of months are allowed. The engine says how long and how much.
- The story uses plain words for each event: buys less, cannot deliver, asks more for, pays late, closes, extra shifts, a claim.
- `why`: one sentence, without figures or labels, on why a person of this trade would believe it.
- No names of authorities, companies, brands or programmes, and no initials: «the food inspector», «the port authority».
- Never say that somebody goes bankrupt, owes money, is investigated or did something wrong. Do not write chance, risk, probability, collapse, fail or failure: a machine breaks down, a contract stops.

# Example (invented: a candle workshop; C1 = inns, S1 = wax)
[{"story":"A wet spring keeps the bees in their hives, so S1 asks more for its beeswax and C1 buys fewer Christmas candles at the new price","events":[{"type":"input_price","target":"S1","size":0.2,"days":150},{"type":"demand_fall","target":"C1","size":0.4,"days":60}],"later":30,"month":10,"why":"Beekeepers feed the hives first when the spring fails"},{"story":"The fire service bans open flames in inns, so C1 sends back its candles with a claim and orders none for its winter dinners","events":[{"type":"lawsuit","target":null,"size":4,"days":1},{"type":"demand_fall","target":"C1","size":0.8,"days":90}],"later":15,"month":11,"why":"Safety rules for guests change after a single accident"}]

Answer with the JSON list and nothing else.
