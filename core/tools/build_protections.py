"""Writes data/protections.json from the research file protecciones.json plus the 15th (liability insurance), and the exchange rates used for
prices printed in dollars, pounds or euros. The arithmetic of each level lives in core/src/protections.ts; its numbers live here.
python -X utf8 core/tools/build_protections.py <folder of the research>"""
import json, os, re, sys, zipfile
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
if len(sys.argv) < 2: sys.exit("Say where the folder of the research is")
RESEARCH = sys.argv[1]
P = {p["id"]: p for p in json.load(open(f"{RESEARCH}/protecciones/protecciones.json", encoding="utf8"))}

# ---- exchange rates: last monthly average of each currency, units per dollar
FX = f"{ROOT}/core/tools/fx.json"
if not os.path.exists(FX):
    z = zipfile.ZipFile(f"{RESEARCH}/choques/fuentes/bis_xru.zip"); parts = []
    for ch in pd.read_csv(z.open(z.namelist()[0]), usecols=lambda c: c.split(":")[0] in ("FREQ", "CURRENCY", "COLLECTION", "TIME_PERIOD", "OBS_VALUE"), dtype=str, chunksize=400000):
        ch.columns = [c.split(":")[0] for c in ch.columns]; parts.append(ch[ch.FREQ.str.startswith("M") & ch.COLLECTION.str.startswith("A") & (ch.TIME_PERIOD >= "2026-01")])
    x = pd.concat(parts); x["cur"] = x.CURRENCY.str[:3]; x["v"] = pd.to_numeric(x.OBS_VALUE, errors="coerce"); x = x.dropna(subset=["v"]).sort_values("TIME_PERIOD")
    json.dump({c: [float(f"{r.v:.5g}"), r.TIME_PERIOD] for c, r in x.groupby("cur").last().iterrows()}, open(FX, "w"), indent=0)
fx = json.load(open(FX))

def lv(name, what, **k): return {"name": name, "what": what, **k}
usd = lambda a: {"amount": a, "currency": "USD"}
gbp = lambda a: {"amount": a, "currency": "GBP"}

SPEC = {
 "cash_reserve": dict(needs="always", days_ready=30, reads=["company.cash", "company.loans"], blows="all: it buys days and repairs none",
  cannot="In a normal year it does not earn enough to pay back a loan for a reserve.",
  how="Never more than a loan whose payments the surplus of a normal year covers 1.25 times: without that limit, borrowed money would win every search, because one year is too short to see it paid back. A loan of {days} days of bills over 36 months at 7.2 % (median variable rate of new small-business term loans), kept in an account that pays 0.64 %. cash += amount; a loan with its monthly payment is added. Price = interest paid minus interest earned; the money itself is not a price, but it has to be paid back out of every month.",
  numbers={"loan_rate": 0.072, "deposit_rate": 0.0064, "months": 36, "covers": 1.25, "least_days": 5}, levels=[lv("10 days", "10 days of bills in a separate account", days=10), lv("20 days", "20 days of bills in a separate account", days=20), lv("35 days", "35 days of bills in a separate account", days=35), lv("60 days", "60 days of bills in a separate account", days=60)],
  assumptions=["The money is borrowed over three years. If it is yours, it costs less and nothing has to be paid back.", "36 months, and the 1.25 times that lenders usually ask for: ours, no source opened."]),
 "credit_line": dict(needs="always", days_ready=30, reads=["company.line.limit", "company.line.rate_year"], blows="most of them, as debt",
  how="The limit goes up to a share of yearly sales, counting the credit it already has. What is drawn pays 9 % a year (prime + 1.75) and is paid back when there is cash. The bank may close it: the blow «credit cut» is switched on with the same chance as for any line, and it is pulled by a lost customer, a late one, the key person and, in the random years, three months of sales under 80 %.",
  numbers={"fee": 0.0025, "fee_min": usd(200), "fee_max": usd(750), "rate": 0.09}, levels=[lv("3 % of yearly sales", "Credit of 3 % of yearly sales in all, agreed now", share=0.03), lv("6 % of yearly sales", "Credit of 6 % of yearly sales in all, agreed now", share=0.06), lv("10 % of yearly sales", "Credit of 10 % of yearly sales in all, agreed now", share=0.10)], cannot="Its credit line already reaches a tenth of yearly sales, or it loses money in a normal year: we assume a bank says no.",
  assumptions=["The bank says yes, if the company does not lose money in a normal year.", "A tenth of yearly sales is the most we assume a bank gives: no source found.", "Price shown: the yearly fee. Interest is paid only on what is used, and the simulation does charge it.", "The plan marked «no two blows» does not count on this line: three in four credit lines of small US firms last a year or less, and the bank keeps the last word (New York Fed, Staff Report 942)."]),
 "customer_cap": dict(needs="a customer with a name above the ceiling", cannot="No customer weighs enough: there is nothing to cap.", days_ready=365, reads=["company.customers.share"], blows=["customer_loss", "customer_fails", "late_payment"],
  how="Customers above the ceiling come down to it and the difference goes to small new customers that pay like the others. Price = 6.9 % of the sales to be won from others, once and then every year.", numbers={"marketing": 0.069},
  levels=[lv("Ceiling of 40 %", "No customer above 40 % of sales", ceiling=0.40), lv("Ceiling of 30 %", "No customer above 30 % of sales", ceiling=0.30), lv("Ceiling of 20 %", "No customer above 20 % of sales", ceiling=0.20)], assumptions=["The new customers are found, and pay like the small ones you have."]),
 "second_supplier": dict(needs="a supplier without which a tenth of sales or more would stop", cannot="No supplier can stop a tenth of the sales.", days_ready=56, reads=["company.suppliers.stops_share", "company.suppliers.replace_days"], blows=["supplier_fails"],
  how="Part of the purchases of the most critical supplier moves to an approved second one: the sales that stop go down by that part, and the days to replace it, and the days the stop lasts, by 56 (the 4 to 12 weeks an approval takes, already spent), never under 14. Price: approving it once, 10,000 dollars (2,000 when a year of those purchases is under 100,000), and 6.5 % more on what is moved.",
  numbers={"approve": usd(10000), "approve_small": usd(2000), "small_under": usd(100000), "premium": 0.065, "days_saved": 56, "days_least": 14}, levels=[lv("10 % of the purchases", "A second supplier with 10 % of the purchases", moved=0.10), lv("30 % of the purchases", "A second supplier with 30 % of the purchases", moved=0.30), lv("50 % of the purchases", "A second supplier with half of the purchases", moved=0.50)],
  assumptions=["It takes 14 days for the second supplier to raise its volume."]),
 "supplier_terms": dict(needs="buys on credit or could", days_ready=30, reads=["company.suppliers.paid_in_days", "company.cash"], blows="those that eat cash slowly",
  how="paid_in_days += days, and the cash of those days is added once, on day 0: it is not a yearly gain. When purchases shrink the gain goes back, because the older and larger bills still fall due. Price: 2 % of the purchases for 15 days (the early discount given up), 6.5 % for 30 (middle of 5 % to 8 %), and the part that corresponds for 7.",
  numbers={}, levels=[lv("7 days more", "Pay suppliers 7 days later", days=7, price=round(0.02 * 7 / 15, 4)), lv("15 days more", "Pay suppliers 15 days later", days=15, price=0.02), lv("30 days more", "Pay suppliers 30 days later", days=30, price=0.065)],
  assumptions=["Every supplier says yes, and keeps it when things go badly. They often go back to payment in advance when they hear bad news."]),
 "faster_collection": dict(needs="customers that pay later than 12 days", cannot="Customers pay almost at once: there is nothing to speed up.", days_ready=14, reads=["company.customers.pays_in_days", "company.cash"], blows=["late_payment", "customer_loss"],
  how="Days to collect go down and that cash is added once. Discount: half of the invoices are paid in 10 days for 2 %. Invoice finance: 85 % arrives in 2 days for 1.625 % of the invoice plus interest of 9.5 % a year on what is advanced; with recourse, what was advanced on a customer that goes bust is given back 30 days later; without recourse, 1.25 % more and the advance is kept.",
  numbers={"discount": 0.02, "discount_days": 10, "discount_part": 0.5, "advance": 0.85, "advance_days": 2, "fee": 0.01625, "interest": 0.095, "no_recourse": 0.0125, "recourse_days": 30},
  levels=[lv("2 % discount for paying in 10 days", "2 % off for invoices paid in 10 days; half of them take it", kind="discount"), lv("Invoice finance", "A finance company advances 85 % of each invoice of your large customers", kind="finance"), lv("Invoice finance without recourse", "The same, and it keeps the loss if the customer goes bust", kind="finance_no_recourse")],
  assumptions=["Half of the invoices take the discount: no source gives the share.", "The advance is given back 30 days after a customer goes bust."]),
 "credit_insurance": dict(needs="large customers that buy on credit", cannot="No large customer buys on credit: there is nothing to insure.", days_ready=30, reads=["events"], blows=["customer_fails"],
  how="When a customer goes bust, the insurer pays the insured part of what it owed 150 days later (90 before claiming + 60 to pay). Price: 0.35 % of the insured sales, never under 3,000 pounds.", numbers={"rate": 0.0035, "min": gbp(3000), "wait_days": 150},
  levels=[lv("Largest customer, 80 %", "80 % of what your largest customer owes", cover=0.80, who="largest"), lv("Large customers, 90 %", "90 % of what your large customers owe", cover=0.90, who="named"), lv("Large customers, 95 %", "95 % of what your large customers owe, at the highest published price", cover=0.95, who="named", rate=0.01)],
  assumptions=["The wait is that of the US export agency; private insurers may differ."]),
 "business_interruption": dict(needs="needs its premises for a tenth of its sales or more", cannot="It can sell without its premises.", days_ready=7, reads=["company.insurance.interruption_cover", "company.insurance.interruption_wait_days"], blows=["premises_stop"],
  how="From the fourth day closed the insurer pays the insured part of the margin lost, 45 days after each day (ENGINE_SPEC, assumption). It does not pay for a cyberattack. Price: 0.63 % of the yearly margin insured, never under 480 dollars.", numbers={"rate": 0.0063, "min": usd(480), "wait_days": 3},
  levels=[lv("Half of the income", "Half of the income lost while closed", cover=0.5), lv("80 % of the income", "80 % of the income lost while closed", cover=0.8), lv("All the income", "All the income lost while closed, after three days", cover=1.0)],
  assumptions=["The money arrives 45 days after each day closed: no source gives this time."]),
 "cyber_cover": dict(needs="always", days_ready=30, reads=["blows.cyberattack.size", "blows.cyberattack.duration", "company.insurance.cyber_cover", "company.insurance.interruption_cover"], blows=["cyberattack"],
  how="Backups that survive: recovery cost x 0.125 (375,000 against 3 million dollars) and days stopped x 0.73 (54 % against 74 % of firms still down after a week). The policy pays the recovery cost and, at the top level, the income lost after three days, all 45 days later. Price: 99 dollars per computer and year (one per person) plus 0.064 % or 0.2 % of sales, never under 400 dollars.",
  numbers={"computer": usd(99), "cost_x": 0.125, "days_x": 0.73, "min": usd(400), "wait_days": 3}, levels=[lv("Backups and two-step login", "Backups an attacker cannot reach, tried out, and two-step login", rate=0, cover=0, income=0), lv("Backups and basic cover", "The same, and a policy that pays the recovery", rate=0.00064, cover=1, income=0), lv("Backups and full cover", "The same, and the policy also pays the income lost", rate=0.002, cover=1, income=1)],
  assumptions=["The days shrink as much as the share of firms still down after a week.", "One computer per person; eight when you do not say how many people work there."]),
 "price_contracts": dict(needs="buys goods or materials", days_ready=90, reads=["blows.input_price.size", "blows.currency_move.size"], blows=["input_price", "currency_move"],
  how="The part of the purchases with a fixed price does not feel the rise. Price: 2.5 % of the value fixed.", numbers={"premium": 0.025}, levels=[lv("30 % of purchases", "Fixed price for 12 months on 30 % of what you buy", fixed=0.3), lv("60 % of purchases", "Fixed price for 12 months on 60 % of what you buy", fixed=0.6), lv("90 % of purchases", "Fixed price for 12 months on 90 % of what you buy", fixed=0.9)],
  assumptions=["The supplier keeps its word at a loss.", "An index clause in your own sales contracts costs nothing and does the same; it is not offered because your customers have to accept it."]),
 "variable_costs": dict(needs="has staff or other fixed costs", days_ready=90, reads=["company.payroll_month", "company.other_fixed_month", "company.other_variable_rate"], blows=["sales_fall", "customer_loss"],
  how="Part of the payroll and of the other fixed costs becomes a cost that follows sales, 25 % dearer. Price = that 25 %.", numbers={"premium": 0.25}, levels=[lv("10 % of fixed costs", "10 % of staff and other fixed costs paid by use", moved=0.10), lv("20 % of fixed costs", "20 % of staff and other fixed costs paid by use", moved=0.20), lv("40 % of fixed costs", "40 % of staff and other fixed costs paid by use", moved=0.40)],
  assumptions=["The change itself costs nothing: ending contracts or jobs depends on national law."]),
 "cross_training": dict(needs="always", days_ready=90, reads=["blows.key_person.share"], blows=["key_person"],
  how="The share of sales that goes with the key person shrinks. Price: hours of two people (20, 40 or 120 each) plus a course of 1,965 dollars, and a yearly refresh.", numbers={"course": usd(1965)},
  levels=[lv("20 hours", "A second person trained for 20 hours", less=0.3, once=0.0192, yearly=0.0066, course=0), lv("40 hours and a course", "A second person trained for 40 hours and a course", less=0.5, once=0.0385, yearly=0.0132, course=1), lv("120 hours and a course", "A second person trained for 120 hours and a course", less=0.8, once=0.1154, yearly=0.0167, course=1)],
  assumptions=["How much a trained second person saves (30, 50 or 80 %) has no source.", "The key person earns 1.5 times the average pay."]),
 "spare_equipment": dict(needs="the price of its critical machine", cannot="Tell us what the machine that would stop you costs, and it can be priced.", days_ready=30, reads=["blows.premises_stop.r"], blows=["premises_stop"],
  how="A third of the closures is taken as the machine's own failure (assumption: the published chance is about disasters). A contract avoids 18.5 % or 52.7 % of those; a second machine, all of them. Price: 5 % or 8.3 % of the machine a year, or a second one.", numbers={"part": 1 / 3},
  levels=[lv("Serviced in house", "Someone of yours services it on a calendar", yearly=0.05, once=0, less=0.185), lv("Service contract", "An independent workshop with a written response time", yearly=0.083, once=0, less=0.527), lv("A second machine", "A second machine, ready, in another place", yearly=0, once=1.0, less=1.0)],
  assumptions=["A third of closures come from the machine itself: ours. No source tells how often a small company's machine stops it."]),
 "second_channel": dict(needs="sells a tenth or more through a platform", cannot="It does not depend on a platform.", days_ready=180, reads=["blows.platform_closed.share", "company.customers.share"], blows=["platform_closed"],
  how="Part of the platform's sales moves to a second channel: that part goes on when the account closes, and is not frozen. Price: 11.5 % of what is moved (middle of marketplace commissions), never under 480 dollars.", numbers={"commission": 0.115, "min": usd(480)},
  levels=[lv("10 % of the platform's sales", "10 % of the platform's sales through a second channel", moved=0.10), lv("20 % of the platform's sales", "20 % of the platform's sales through a second channel", moved=0.20), lv("Half of the platform's sales", "Half of the platform's sales through a second channel", moved=0.50)],
  assumptions=["What moves saves the commission of the first platform, but those customers have to be won again: both are taken as equal, so the price is one commission."]),
}
LIABILITY = {
 "id": "liability_insurance", "name": "General liability insurance", "plain": "If your work, your product or your premises hurt someone or damage their property, the insurer pays the claim and the lawyer.",
 "monday_action": "Ask your insurance broker what your policy pays if a customer is hurt or a product fails, and what it leaves out; get one quote with a higher limit.", "talk_to": "Your insurance broker", "confidence": "low",
 "proxy": "One seller's average price in the United States, for all kinds of small firms.",
 "limits": ["It does not pay claims by your own staff, fines, broken contracts or professional mistakes."],
 "sources": [{"publisher": "Insureon", "url": "https://www.insureon.com/small-business-insurance/general-liability/cost", "year": 2026, "geography": "United States", "figure": "45 dollars a month on average; 250 to over 3,000 a year"}]}
SPEC["liability_insurance"] = dict(needs="always", days_ready=7, reads=["blows.lawsuit.r"], blows=["lawsuit"],
  how="The chance of a claim that you pay goes down by the part of claims it answers. The bad case stays possible: the policy does not cover every kind.", numbers={},
  levels=[lv("Basic policy", "The cheapest published policy", price=usd(250), answers=0.3), lv("Average policy", "The average published policy", price=usd(540), answers=0.5), lv("High limits", "A policy with high limits", price=usd(3000), answers=0.7)],
  assumptions=["Which part of the claims it answers (30, 50 or 70 %) is ours: the published chance is about claims by staff, which this policy does not pay."])
P["liability_insurance"] = LIABILITY

WAITS = {"credit_insurance": "The money arrives about 150 days after the customer stops paying.", "business_interruption": "It pays from the fourth day closed, and the money arrives weeks later.", "cyber_cover": "The money of the policy arrives weeks after the attack.",
         "customer_cap": "It takes about a year to change the mix of customers.", "second_channel": "It takes about half a year to make the second channel sell."}
out = []
for pid, s in SPEC.items():
    p = P[pid]
    out.append({"id": pid, "name": p["name"], "plain": p["plain"], "monday": p["monday_action"], "talk_to": p["talk_to"], "needs": s["needs"], "cannot": s.get("cannot"), "ready_in": s["days_ready"], "waits": WAITS.get(pid), "answers": s["blows"],
                "changes": s["reads"], "how": s["how"], "numbers": s["numbers"], "levels": s["levels"], "confidence": p["confidence"], "proxy": p.get("proxy"), "assumptions": s["assumptions"], "limits": p.get("limits", []),
                "sources": [{"publisher": x["publisher"], "url": x["url"], "year": x["year"], "geography": x["geography"], "says": x["figure"]} for x in p["sources"]]})
KEEP = "USD EUR GBP CHF JPY CAD AUD NZD SEK NOK DKK ISK SGD HKD KRW TWD ILS COP MXN BRL ARS CLP PEN UYU BOB PYG CRC GTQ DOP INR PKR BDT LKR IDR MYR PHP THB VND CNY TRY ZAR KES NGN GHS EGP MAD TND PLN CZK HUF RON BGN RSD UAH AED SAR QAR KWD".split()
ADV = "USD EUR GBP CHF JPY CAD AUD NZD SEK NOK DKK ISK SGD HKD KRW TWD ILS".split()
missing = [c for c in KEEP if c not in fx]; print("not in the file:", missing)
data = {"version": "2026-12-23", "reads": "Levels go from less to more. Price of the first year = what is paid once + what is paid every year. The simulation charges the once on day 0 and the yearly in twelve parts with the rent. `cannot` = why it is left out for a company that cannot use it. `proxy` = the price was measured on something else.",
        "money": {"per_dollar": {c: fx[c][0] for c in KEEP if c in fx}, "source": {"publisher": "Bank for International Settlements, US dollar exchange rates, monthly average", "url": "https://data.bis.org/static/bulk/WS_XRU_csv_flat.zip", "year": "2026", "geography": "world", "says": "last month published for each currency, most of them November 2026"}, "note": "Only used for prices that the source prints as an amount. They are prices of the United States or the United Kingdom: ask for a local quote."},
        "advanced_currencies": ADV, "protections": out}
open(f"{ROOT}/data/protections.json", "w", encoding="utf8").write(re.sub(r"(\d) %", r"\1%", json.dumps(data, ensure_ascii=False, indent=1)))
print(len(out), "protections,", sum(len(p["levels"]) for p in out), "levels")
