"""Writes data/blows.json from the research file choques.json. Every change of unit is a line of `conversions`.
Run from anywhere: python -X utf8 core/tools/build_blows.py <folder of the research>"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
if len(sys.argv) < 2: sys.exit("Say where the folder of the research is")
RESEARCH = sys.argv[1]
src = {b["id"]: b for b in json.load(open(f"{RESEARCH}/choques/choques.json", encoding="utf8"))}
calc2 = json.load(open(f"{RESEARCH}/choques/calculos2.json", encoding="utf8")); calc4 = json.load(open(f"{RESEARCH}/choques/calculos4.json", encoding="utf8"))
prot = {p["id"]: p for p in json.load(open(f"{RESEARCH}/protecciones/protecciones.json", encoding="utf8"))}

def source(s):
    what, printed, number = s["what_it_measures"], s.get("figure_as_printed"), s["number"]
    if printed == "> 5% bad debts": printed = f"{number * 100:.0f} %"  # the printed words name the group, not the figure
    if not printed:  # no figure is printed in the source: it was calculated from its file
        percent = "(%)" in what or what.startswith("net %"); share = what.startswith(("share", "chance")) and number < 1
        what = what.replace(" (%)", "")
        printed = (f"{number * 100:.1f} %" if share else f"{number:g} %" if percent else f"{number:,g}") + ", own calculation from the file"
    return {"publisher": s["publisher"], "url": s["url"], "year": s["year"], "geography": s["geography"], "says": f"{what}: {printed}"}
def from_protection(pid, slug):
    s = next(x for x in prot[pid]["sources"] if x["slug"] == slug)
    return {"publisher": s["publisher"], "url": s["url"], "year": s["year"], "geography": s["geography"], "says": s["figure"]}
PASS_ON = from_protection("price_contracts", "atl_pass"); TURNOVER = from_protection("cross_training", "eg_turnover")
UK_PAYERS = {"publisher": "UK government, Payment practices reporting (own calculation)", "url": "https://check-payment-practices.service.gov.uk/export", "year": "2017-2026", "geography": "United Kingdom",
             "says": f"{calc2['uk_payment_practices']['one_year_change_in_days']['share_slower_15_days']*100:.2f} % of large payers took 15 days or more longer than a year before, {calc2['uk_payment_practices']['one_year_change_in_days']['n']:,} comparisons; between 3.23 % (2024) and 6.34 % (2020). Those took 22 days more in the middle case, 47 in one of ten, 133 in one of a hundred. Half were still that slow half a year later, 42 % a year later"}
r4 = lambda x: round(x, 5)
fails = calc4["one_customer_fails"]["rate_now"]; fails_crisis = calc4["one_customer_fails"]["rate_2008_09"]

# Which of low, typical and high applies. The first rule that fits wins; none = typical. Fields: sector, size, region.
GOODS = ["food", "retail", "manufacturing", "construction", "transport", "farming", "repairs"]
OFFICE = ["software", "professional services"]

def entry(bid, engine, same, **k):
    s = src[k.pop("research", bid)]
    e = {"id": bid, "engine": engine, "name": k.pop("name", s["name"]), "short": k.pop("short"), "sentence": k.pop("sentence", s["plain"]), "hits": s["hits"]}
    e["aims_at"] = k.pop("aims_at"); e["applies"] = k.pop("applies"); e["in_years"] = k.pop("in_years", True)
    e["per_year"] = k.pop("per_year"); e["per_year"]["basis"] = k.pop("rate_basis", s["per_year_basis"])
    e["passed_on"] = k.pop("passed_on", 0); e["wait_days"] = k.pop("wait_days", 0); e["size"] = k.pop("size"); e["duration"] = k.pop("duration"); e["share"] = k.pop("share", None)
    e["links"] = [{"id": t["id"], "s": t["strength"], "kind": t["kind"], "source": t["source"], "in_years": True} for t in k.pop("links", s["travels_with"])]
    e["same_measure"] = same; e["confidence"] = k.pop("confidence"); e["conversions"] = k.pop("conversions"); e["assumptions"] = k.pop("assumptions")
    e["sources"] = [source(x) for x in s["sources"] if k.get("only") is None or any(w in x["publisher"] for w in k["only"])] + k.pop("more_sources", [])
    k.pop("only", None)
    e["real_case"] = {a: b for a, b in (s.get("real_case") or {}).items() if a != "saved_copy"} or None; assert not k, k
    return e
def link(to, s, kind, source_, in_years=True): return {"id": to, "strength": s, "kind": kind, "source": source_}

B = []
SAME = {'customer_loss': 'Yes: how often a relationship ends, and what is lost is that customer.', 'customer_fails': 'Yes: how often a company becomes insolvent, and what is lost is what it owes and its orders.', 'sales_fall': 'Yes: both are read off the same real stretches of sales.', 'supplier_fails': 'In part. Both are ours, and they were made to agree: one year in ten, lasting 54 days on average, means that at any moment 1.5 % of companies have a key supplier stopped. 2.4 % of UK businesses say in a given month that they cannot get something they need, essential or not.', 'input_price': 'Yes: the size is that of the rises of 25 % or more that are counted.', 'cyberattack': 'Not quite. The chance counts every business hit by ransomware; the cost and the days are of the cases that reached an insurer or a negotiator, which are the worse ones. It is harsher than the average attack.', 'key_person': 'Not quite. The chance is ours, for any absence or departure; the bad case was measured on young firms whose founder died. Kept because nothing measures both, and lowered for larger companies.', 'credit_cut': 'As far as the source allows: the chance is of any obstacle with the bank, and the size goes from half of the line to all of it (assumption).', 'rates_up': 'Yes: the size is that of the rises of one point or more that are counted.', 'premises_stop': 'Yes: closures after a disaster, and how long those closures lasted, from the same yearly survey.', 'lawsuit': 'Yes. The size is of the problems that had a cost in a UK survey; in that same survey between 6 % and 15 % of small firms had one of the kinds counted here with a cost. 10.5 %, the US figure for claims by staff, is in the middle. In dollars both are from the same US guide.', 'platform_closed': 'No source measures either. Both are ours.', 'staff_cost_jump': 'Yes: the size is that of the rises of 7 % or more that are counted.', 'currency_move': 'Yes: the size is that of the falls of 10 % or more that are counted.', 'late_payment': 'Yes: chance, size and length come from the same records of large UK payers.'}
c = src["customer_loss"]
B.append(entry("customer_loss", "customer_lost", SAME["customer_loss"], short="{who} leaves", sentence="{who} stops buying from you.", name="A large customer leaves",
    aims_at="each customer with a name and 5 % of sales or more", applies="has customers of 5 % of sales or more, one by one",
    per_year={**{k: r4(v - fails) for k, v in c["per_year"].items()}, "per": "each customer", "choose": []},
    size={"median": 0, "bad": 0, "max": 1, "unit": "share of what it owes that is never paid"}, duration={"median": 365, "bad": 365},
    links=[t for t in c["travels_with"] if t["id"] == "credit_cut"], confidence={"per_year": "survey", "size": "survey", "duration": "assumption"},
    conversions=[f"yearly chance = the source's {c['per_year']['typical']} minus {fails}, the customers that fail, which are a blow of their own here",
                 "size: the source's «share of yearly sales» is not used. What is lost is the share of that customer in this company; its open invoices are still paid (size 0)",
                 "nobody takes its place within the year, unless you move that dial: the source found no time to win the sales back"],
    assumptions=["The chance of ending is the same every year of the relationship.", "The lost sales are not replaced in twelve months."]))
B.append(entry("customer_fails", "customer_lost", SAME["customer_fails"], research="late_payment", short="{who} goes bust", sentence="{who} goes bust: it stops buying and never pays what it owes.", name="A large customer goes bust",
    aims_at="each customer with a name and 5 % of sales or more that buys on credit", applies="has customers of 5 % of sales or more that pay later",
    per_year={"low": fails, "typical": fails, "high": fails_crisis, "per": "each customer", "choose": []}, rate_basis="Share of companies of England and Wales that enter insolvency in a year: now, and in 2008-09 (high).",
    size={"median": 1, "bad": 1, "max": 1, "unit": "share of what it owes that is never paid"}, duration={"median": 365, "bad": 365},
    links=[link("credit_cut", 0.1, "assumption", "assumption: the line gets used up and is reviewed")], confidence={"per_year": "measured", "size": "assumption", "duration": "measured"}, only=["Insolvency"],
    conversions=["taken out of the «or never» half of the source's late payment, because its effect on cash is another one"], assumptions=["Nothing of what it owes is recovered within the year.", "A customer of yours fails as often as any company of England and Wales."]))
c = src["late_payment"]
B.append(entry("late_payment", "customer_late", SAME["late_payment"], short="{who} pays late", sentence="{who} takes weeks longer to pay.", name="A large customer pays late",
    aims_at="each customer with a name and 5 % of sales or more that buys on credit", applies="has customers of 5 % of sales or more that pay later",
    per_year={"low": 0.0323, "typical": calc2["uk_payment_practices"]["one_year_change_in_days"]["share_slower_15_days"], "high": 0.0634, "per": "each customer", "choose": []},
    rate_basis="Share of large UK payers that in a year became 15 days or more slower: all years (typical), the best one since 2019 (2024, low) and the worst (2020, high).",
    size={"median": 22, "bad": 47, "max": 133, "unit": "days late"}, duration=dict(c["duration_days"]), links=c["travels_with"],
    confidence={"per_year": "measured", "size": "measured", "duration": "measured"}, more_sources=[UK_PAYERS], only=["Longitudinal"],
    conversions=["chance, size and length from the same records: payers that slowed by 15 days or more. Half were still slow half a year later (180 days in the middle case) and 42 % a year later (365 in the bad one)",
                 "28 % of UK employers «call late payment a problem»: it is quoted, not used. It counts opinions about any invoice, not a customer that changes"],
    assumptions=["Your customers behave like large UK companies, which have to publish how they pay. Small and foreign ones may be worse.", "The records are averages over all the suppliers of each payer: for one of them the delay can be longer."]))
c = src["sales_fall"]
B.append(entry("sales_fall", "demand_fall", SAME["sales_fall"], short="Sales fall", aims_at="the company", applies="always", in_years=False,
    per_year={**c["per_year"], "per": "the company", "choose": [{"size": ["micro", "small"], "use": "high", "why": "smallest quarter of the sample"}, {"size": ["large"], "use": "low", "why": "largest quarter of the sample"}]},
    size={"median": 0.2232, "bad": 0.5002, "max": 0.9, "unit": "share of sales"}, duration={"median": 365, "bad": 365},
    confidence={"per_year": "measured", "size": "measured", "duration": "measured"},
    conversions=["not drawn in the random years: those already follow stretches lived by real businesses, falls included. It is a normal blow in the search of what breaks the company",
                 "when the library of real sales is loaded, chance and size come from the 1,000 stretches most like this company (a fall of 10 % or more of a whole year); the figures here are the fallback",
                 "duration 365: the size is the fall of a whole year"],
    assumptions=["The fall is spread evenly over the year."]))
c = src["supplier_fails"]
B.append(entry("supplier_fails", "supplier_fails", SAME["supplier_fails"], short="{who} fails", sentence="{who} stops delivering and you cannot replace it quickly.",
    aims_at="each supplier without which a tenth of sales or more would stop", applies="depends on a supplier for a tenth of its sales or more",
    per_year={**c["per_year"], "per": "the company, split between its key suppliers", "choose": [{"sector": OFFICE + ["health services", "education"], "use": "low", "why": "they buy services, easier to replace"}]},
    size={"median": 0, "bad": 0, "max": 0, "unit": "none"}, duration=dict(c["duration_days"]), confidence={"per_year": "assumption", "size": "assumption", "duration": "assumption"},
    conversions=["yearly chance of the company split between its key suppliers: 1 - (1 - p)^(1/n) each", "size: not the source's guess but the share of sales that this company says would stop without that supplier, after its stock runs out", "the engine adds 15 % to the cost of what that supplier sold until it is back or replaced (ENGINE_SPEC)"],
    assumptions=["The typical chance, one year in ten, is ours, between two published figures.", "How long it lasts has no source."]))
c = src["input_price"]; INVOICE, KEPT = 0.5, 1 - 0.473; f = INVOICE * KEPT
B.append(entry("input_price", "input_price", SAME["input_price"], short="{who} dearer", sentence="What you buy from {who} suddenly costs much more.", name="A main input gets dearer",
    aims_at="each supplier that weighs 5 % of sales or more", applies="has a supplier that weighs 5 % of its sales or more",
    per_year={**c["per_year"], "per": "each supplier", "choose": [{"sector": GOODS, "use": "typical", "why": "goods and materials follow the commodity series"}, {"sector": OFFICE + ["health services", "education", "tourism"], "use": "low", "why": "mostly services and energy under contract"}]},
    size={"median": r4(c["size"]["median"] * f), "bad": r4(c["size"]["bad_1_in_10"] * f), "max": r4(c["size"]["max"] * f), "unit": "price rise"}, duration=dict(c["duration_days"]),
    passed_on=0.473, confidence={"per_year": "measured", "size": "assumption", "duration": "measured"}, more_sources=[PASS_ON],
    conversions=[f"size = world price rise x {INVOICE} (part that reaches the invoice, assumption) x {KEPT:.3f} (part not passed on to customers: firms expect to pass on 47.3 % of a 25 % rise). Middle case 45 % becomes {c['size']['median']*f:.0%}, bad case 97 % becomes {c['size']['bad_1_in_10']*f:.0%}",
                 "durations of 1,110 and 3,650 days: longer than the year, so it lasts until the end"],
    assumptions=["Half of a rise in world prices reaches your invoice.", "You pass part of it on from the first day, as US firms expect to."]))
c = src["cyberattack"]; m = c["size_more"][0]
B.append(entry("cyberattack", "cyberattack", SAME["cyberattack"], short="Cyberattack", aims_at="the company", applies="always",
    per_year={**c["per_year"], "per": "the company", "choose": [{"size": ["micro"], "use": "low", "why": "1 % of all businesses, most of them very small, in 2025/26"}, {"size": ["large"], "use": "high", "why": "7 % of large businesses"}]},
    size={"median": r4(m["median"] * 365), "bad": r4(m["bad_1_in_10"] * 365), "max": r4(m["max"] * 365), "unit": "days of sales"}, duration=dict(c["duration_days"]),
    share={"typical": 0.5, "bad": 1.0, "context": "systems_share", "kind": "assumption"}, confidence={"per_year": "survey", "size": "assumption", "duration": "survey"},
    conversions=["one-off cost: share of yearly sales x 365 = days of sales, paid on the first day", "share of sales that stops: what this company says; if it says nothing, half (all of it in the bad case)"],
    assumptions=["No source gives the share of sales lost while the computers are down.", "Costs are averages of insured incidents in larger firms."]))
c = src["key_person"]
B.append(entry("key_person", "key_person", SAME["key_person"], short="Key person leaves", aims_at="the company", applies="always",
    per_year={**c["per_year"], "per": "the company", "choose": []},
    size={"median": 0.235, "bad": 0.396, "max": 2.13, "unit": "years of that person's pay"}, duration=dict(c["duration_days"]),
    share={"typical": 0.1, "bad": 0.6, "context": "key_person_share", "kind": "assumption", "by_size": {"micro": [0.1, 0.6], "small": [0.1, 0.3], "medium": [0.05, 0.15], "large": [0.02, 0.05], "unknown": [0.1, 0.3]}},
    confidence={"per_year": "assumption", "size": "survey", "duration": "assumption"}, more_sources=[TURNOVER],
    conversions=["the source's «share of yearly sales» is the share of sales that goes with the person, for as long as the blow lasts", "one-off cost of replacing the person: 23.5 % of a year of pay in the middle case, 39.6 % in the bad one (that figure is the mean of the same review), turned into days of sales with this company's payroll: pay = 1.5 times the average pay (assumption)",
                 "the bad share, 60 %, was measured on young firms whose founder died; it is kept for fewer than ten people and lowered for larger ones (assumption)"],
    assumptions=["The yearly chance, 8 %, is ours, between the death rate of people aged 45 to 54 and the rate at which any worker quits.", "How much a larger company depends on one person."]))
c = src["credit_cut"]
B.append(entry("credit_cut", "credit_cut", SAME["credit_cut"], short="Bank cuts credit", sentence="The bank cuts your credit line; what you owe above the new limit is due in 60 days.", aims_at="the company", applies="has a credit line",
    per_year={**c["per_year"], "per": "the company", "choose": []},
    size={"median": 0.5, "bad": 1.0, "max": 1.0, "unit": "part of the limit that is cut"}, duration={"median": 365, "bad": 365}, confidence={"per_year": "survey", "size": "assumption", "duration": "assumption"},
    conversions=["half of the line in the middle case, all of it in the case one in ten: 38 % of the US applicants that did not get all they asked for got nothing", "in the random years, three months in a row under 80 % of normal sales pull it with the measured link of recessions (0.327)"],
    assumptions=["Half of the line in the middle case is ours.", "What is owed above the new limit is claimed after 60 days. Banks often turn it into a loan instead; that is not simulated.", "Conditions on the accounts (covenants) are not simulated."]))
c = src["rates_up"]
B.append(entry("rates_up", "rates_up", SAME["rates_up"], short="Rates go up", aims_at="the company", applies="has a credit line",
    per_year={**c["per_year"], "per": "the company", "choose": [{"region": ["advanced"], "use": "low", "why": "rich economies"}, {"region": ["emerging"], "use": "high", "why": "the others"}]},
    size={"median": r4(c["size"]["median"] / 100), "bad": r4(c["size"]["bad_1_in_10"] / 100), "max": r4(c["size"]["max"] / 100), "unit": "points of interest"}, duration=dict(c["duration_days"]),
    confidence={"per_year": "measured", "size": "measured", "duration": "measured"}, conversions=["points divided by 100", "it moves the credit line only: loans keep the payment you gave"], assumptions=["Your loans have a fixed payment."]))
c = src["premises_stop"]; SHUT = 0.63
B.append(entry("premises_stop", "premises_stop", SAME["premises_stop"], short="Premises closed", aims_at="the company", applies="needs its premises for a tenth of its sales or more",
    per_year={"low": c["per_year"]["low"], "typical": r4(c["per_year"]["typical"] * SHUT), "high": r4(c["per_year"]["high"] * SHUT), "per": "the company", "choose": [{"sector": OFFICE, "use": "low", "why": "work can go on elsewhere: fires alone"}]},
    rate_basis="Low: fires alone in business premises of England. Typical and high: share of US small firms with losses from a natural disaster in 12 months (7 % in 2019, 14 % in 2021) x the 63 % of them that had to close.",
    size={"median": 0, "bad": 0, "max": 0, "unit": "days stopped"}, duration={"median": 30, "bad": 90},
    share={"typical": 1.0, "bad": 1.0, "context": "premises_share", "kind": "assumption", "by_sector": {"software": 0.1, "professional services": 0.2, "construction": 0.3, "transport": 0.5, "education": 0.8, "farming": 0.8, "repairs": 0.9, "health services": 0.9}},
    confidence={"per_year": "survey", "size": "assumption", "duration": "survey"},
    conversions=["yearly chance = losses from a disaster x 0.63, the share that closed", "length: 90 % of closures were over within three months, so 90 days is the case one in ten",
                 "the source's «share of yearly sales» (21 % and 69 %) is not used as lost sales: the question asked owners for the value of all their losses, damage included"],
    assumptions=["Repairs are paid by the property insurance, so only the lost sales are simulated: a company without it is worse off than shown.", "30 days as the middle case.", "Share of sales that needs the premises, by sector, when you do not say it."]))
c = src["lawsuit"]; L = calc4["legal_loss_lognormal"]
B.append(entry("lawsuit", "lawsuit", SAME["lawsuit"], short="Claim or fine", sentence="Someone sues you, or an authority fines you, and you have to pay.", aims_at="the company", applies="always", per_year={"low": 0.0585, "typical": c["per_year"]["typical"], "high": 0.1485, "per": "the company", "choose": []},
    rate_basis="Typical: 10.5 % of US companies get a claim from their staff in a year. Low and high, from the UK survey that gives the sizes: 13 % to 33 % of small firms had a problem about staff, tax, premises or rules (the four kinds overlap), and 45 % of the problems had a cost.",
    wait_days=300, size={"median": L["median"], "bad": L["p90"], "max": 1.0, "unit": "pounds of 2013", "currency": "GBP", "max_unit": "share of yearly sales", "without_currency": {"median": 0.0025, "bad": 0.041}, "in_dollars": {"bad": 160000}}, duration={"median": 1, "bad": 1},
    confidence={"per_year": "survey", "size": "survey", "duration": "survey"},
    conversions=["yearly chance: the source's 10.5 %, claims by staff in the United States. The 38 % of UK firms with a legal problem is not used as typical: the most common ones are about buying and selling (unpaid or bad goods), which are other blows here, and only 45 % had a cost. Staff, tax, premises and regulation add up to 33 %, x 45 % = 15 %",
                 "size, from the UK survey: median loss per problem 1,235 pounds and mean 13,812; one in ten is over 20,643 if losses are lognormal (own calculation). Changed to the company's currency and to days of sales",
                 "paid 300 days after it arrives: US claims took 318 days on average. Most of those that arrive in the year are paid in the next one; if you already have one on the table, put it in the payments that you know",
                 "size for companies in dollars: the bad case is 160,000 dollars, the average of US small-firm claims that ended in a payment"],
    assumptions=["A claim costs the same to a larger company, and the same at the exchange rate in countries with lower prices.", "Lawyers are paid with the claim, not along the way.", "When the currency is not known: 0.25 % and 4.1 % of yearly sales, the same amounts for sales of half a million pounds."]))
c = src["platform_closed"]
B.append(entry("platform_closed", "channel_closed", SAME["platform_closed"], short="{who} closed", sentence="{who} closes your account: those sales stop and it holds what it owes you.", aims_at="each platform with a tenth of sales or more", applies="sells a tenth or more through a platform",
    per_year={**c["per_year"], "per": "each platform", "choose": []}, size={"median": 0, "bad": 0, "max": 0, "unit": "none"}, duration=dict(c["duration_days"]), links=[],
    confidence={"per_year": "assumption", "size": "assumption", "duration": "assumption"},
    conversions=["the engine stops all the sales of that platform (the source's middle case is 75 % of them)", "the link with late payment becomes part of the blow: what the platform owes on that day arrives when the account opens again"],
    assumptions=["No source gives a yearly chance for sellers: 2.7 % is the share of small business bank accounts closed by UK banks in a year.", "The length is ours, from «several weeks or months»."]))
c = src["staff_cost_jump"]; k = 1 - 0.511
B.append(entry("staff_cost_jump", "staff_cost", SAME["staff_cost_jump"], short="Staff cost jumps", aims_at="the company", applies="always",
    per_year={**c["per_year"], "per": "the company", "choose": [{"region": ["advanced"], "use": "low", "why": "Western Europe"}, {"region": ["emerging"], "use": "typical", "why": "all 28 countries. The high figure belongs to years of high inflation, when selling prices rise too and the engine does not raise them"}]},
    size={"median": r4(c["size"]["median"] * k), "bad": r4(c["size"]["bad_1_in_10"] * k), "max": r4(c["size"]["max"] * k), "unit": "cost rise"}, duration=dict(c["duration_days"]),
    passed_on=0.511, confidence={"per_year": "measured", "size": "assumption", "duration": "measured"}, more_sources=[PASS_ON],
    conversions=[f"size x {k:.3f}: firms expect to pass on 51.1 % of a 10 % cost rise. 10.3 % becomes {c['size']['median']*k:.1%}, 20.4 % becomes {c['size']['bad_1_in_10']*k:.1%}", "lasts until the end of the year"],
    assumptions=["Staff cost is passed on like any other cost."]))
c = src["currency_move"]; up = lambda x: x / (1 - x)
B.append(entry("currency_move", "currency", SAME["currency_move"], short="Currency falls", sentence="Your money buys less abroad and what you import gets dearer.", aims_at="the company", applies="buys in another currency",
    per_year={**c["per_year"], "per": "the company", "choose": [{"region": ["advanced"], "use": "low", "why": "ten advanced currencies"}, {"region": ["emerging"], "use": "high", "why": "floating currencies of the rest"}]},
    size={"median": r4(up(c["size"]["median"]) * KEPT), "bad": r4(up(c["size"]["bad_1_in_10"]) * KEPT), "max": r4(up(0.9) * KEPT), "unit": "price rise", "times": "imports_share"}, duration=dict(c["duration_days"]),
    passed_on=0.473, confidence={"per_year": "measured", "size": "measured", "duration": "measured"}, more_sources=[PASS_ON],
    conversions=[f"a loss of value x makes foreign prices rise x / (1 - x): 16 % becomes {up(c['size']['median']):.0%}, 42 % becomes {up(c['size']['bad_1_in_10']):.0%}; then x {KEPT:.3f}, the part not passed on; then x the share of purchases paid abroad", "the largest loss is cut at 90 %"],
    assumptions=["Only applied when you say you buy abroad. Exporters gain with this blow and that is not simulated."]))

# Links: P(B given A) = p + s (1 - p), as in the engine. Which ones the random years use.
ids = [b["id"] for b in B]
for b in B:
    if b["id"] == "sales_fall":
        b["links"] = [link_ for link_ in b["links"]]
        for l in b["links"]:
            if l["id"] == "late_payment": l["id"] = "customer_fails"; l["source"] += ". The figure is about customers that fail, so it points there"
    out = []
    for l in b["links"]:
        if l["id"] == "sales_fall": l["in_years"] = False; l["why_not"] = "the real sales paths already hold the falls, whatever caused them"
        if b["id"] == "sales_fall": l["in_years"] = l["id"] == "credit_cut"; l.setdefault("why_not", "") if l["in_years"] else l.update(why_not="only in a common crisis: outside it, falls are private (98 % of the movement of real sales)")
        if b["id"] == "customer_fails" and l["id"] == "supplier_fails": continue
        assert l["id"] in ids, l; out.append(l)
    b["links"] = out
for b in B:
    for l in b["links"]:
        if not l.get("why_not"): l.pop("why_not", None)

out = {"version": "2026-12-23b", "reads": "One entry per blow, in the units of ENGINE_SPEC section 2, ready for core/src/library.ts. low / typical / high are kinds of company or places, not an error band; `choose` says which one applies. bad = the case one in ten. Links: P(B given A) = p + s (1 - p).",
       "order": ids, "crisis": {"per_year": 0.053, "kind": "assumption", "how": "one year like 2020 in the 19 years of the sales data (2007 to 2026). One case says little: switch, off unless asked", "links": {"credit_cut": 0.327, "customer_fails": 0.121},
       "source": {"publisher": "Texas Comptroller and three other official files (see data/sales)", "url": "https://data.texas.gov/resource/naix-2893", "year": "2007-2026", "geography": "United States, Taiwan", "says": "monthly sales of businesses from March 2020 on"}},
       "blows": B}
open(f"{ROOT}/data/blows.json", "w", encoding="utf8").write(re.sub(r"(\d) %", r"\1%", json.dumps(out, ensure_ascii=False, indent=1)))
print(len(B), "blows;", sum(len(b["links"]) for b in B), "links;", sum(l["kind"] == "measured" for b in B for l in b["links"]), "measured")
for b in B: print(f"{b['id']:16} {b['engine']:15} {b['per_year']['low']:.4f} {b['per_year']['typical']:.4f} {b['per_year']['high']:.4f}  {b['size']['median']} {b['size']['bad']} {b['size']['max']} [{b['size']['unit']}]  {b['duration']}  {b['share'] and (b['share']['typical'], b['share']['bad'])}")
