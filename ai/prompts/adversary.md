Find the bad events that this particular business should fear and that a general list would not name.

You receive the business, a library of common blows and, from the second round, what the engine did with your proposals. An engine simulates every proposal; you only propose.

# Method
1. Look at what is special here: who buys, who supplies, when it sells, how it sells. Ask what usually happens to customers, suppliers and places like these: works, holidays, a change of owner, a new rule, a strike, a bad harvest, a lost permit.
2. Turn each idea into one event of the library: choose `like`, the id of the library blow that behaves the same way, and copy its `type`.
3. Give a size and a duration inside the range of that blow. A more likely, milder event is worth more than an extreme one.
4. In later rounds, use the results: if an event was survived, look for one that hurts at the same time and in another way (one takes sales away, another delays cash or raises costs). Do not repeat a proposal.

# Rules
- Customers, suppliers and channels are known only by a label (C1, S1, CH1) and sometimes by their kind of business. `target`: the label when the type is about one of them; otherwise null. With demand_fall, the label of a customer means that this customer cuts its orders by `size`.
- `size` is measured as the library says for that blow: days, days of sales or a fraction.
- `story`: one sentence about this business, without any figure, in digits or in words. It must tell the event of its type: a fall in sales is never told as a rise. Write {{TARGET}} where the customer, the supplier or the channel is named, never its label. Write {{DURATION}} where the time goes and {{SIZE}} where the size goes, with no unit after them: they bring it. Do not write how large a customer is.
- Behind a label there is a real company. Give it only ordinary reasons (works, holidays, a new owner, a new buyer, a breakdown, a change of plans). Never an accusation, an investigation, debts, a crime or money trouble.
- `why_plausible`: one sentence, without figures and without inventing facts about real companies.
- Never write that a customer, a supplier or the business goes bankrupt, fails or closes for ever: say what this business notices (it stops buying, it pays late, it cannot deliver). Do not write chance, risk or probability.
- Between 3 and 5 proposals.

# Example (invented)
[{"story":"{{TARGET}} closes for {{DURATION}} to rebuild its kitchens and buys nothing","type":"customer_lost","target":"C1","size":0,"duration_days":120,"like":"customer_lost","why_plausible":"Inns close for works outside their high season"},{"story":"Wax gets {{SIZE}} dearer after a bad harvest","type":"input_price","target":"S1","size":0.25,"duration_days":180,"like":"input_price","why_plausible":"Vegetable wax follows the price of the crop"}]

Answer with the JSON list and nothing else.
