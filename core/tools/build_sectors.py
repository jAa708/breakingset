"""Adds to data/sectors.json what version 2 asks: what a company buys in machines each year, taxes, wages on top of the pay, usual payment terms. What was there is not touched.
python -X utf8 core/tools/build_sectors.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); P = f"{ROOT}/data/sectors.json"
d = json.load(open(P, encoding="utf8"))
d["version"] = "2026-12-23b"
d["sources"].update({
 "tax_rates": {"title": "Corporate Tax Rates around the World, 2025, table of statutory rates", "publisher": "Tax Foundation, from the OECD corporate income tax statutory rates, PwC and Bloomberg Tax", "url": "https://taxfoundation.org/data/all/global/corporate-tax-rates-by-country-2025/", "year": 2025, "geography": "world", "covers": "top statutory rates, national and local together", "opened": "2026-12-23"},
 "eurostat_wages": {"title": "EU hourly labour costs ranged from €12 to €57 in 2025", "publisher": "Eurostat", "url": "https://ec.europa.eu/eurostat/product?code=ddn-20260331-2", "year": 2025, "geography": "European Union", "covers": "share of non-wage costs in labour costs", "opened": "2026-12-23"},
 "bls_ecec": {"title": "Employer Costs for Employee Compensation, September 2026", "publisher": "US Bureau of Labor Statistics", "url": "https://www.bls.gov/news.release/ecec.nr0.htm", "year": 2026, "geography": "United States", "covers": "private industry", "opened": "2026-12-23"},
 "eu_late": {"title": "Directive 2011/7/EU on combating late payment, article 3", "publisher": "European Union (legislation.gov.uk copy)", "url": "https://www.legislation.gov.uk/eudr/2011/7/article/3", "year": 2011, "geography": "European Union", "covers": "30 days when the contract sets no date; 60 at most unless agreed", "opened": "2026-12-23"},
})
# Depreciation / business receipts, Table 6.1 (S corporations, 2023), same columns as the rest of each sector.
DEP = {"food": (0.0194, "Food services and drinking places"), "retail": (0.0082, "Retail trade"), "software": (0.0092, "Professional, scientific, and technical services"), "manufacturing": (0.0208, "Manufacturing"), "construction": (0.0158, "Construction"), "transport": (0.0559, "Truck transportation"),
       "health services": (0.0131, "Offices of health practitioners and outpatient care centers"), "education": (0.0236, "Educational services"), "tourism": (0.0839, "Accommodation"), "farming": (0.0626, "Agricultural production"), "professional services": (0.0092, "Professional, scientific, and technical services"), "repairs": (0.0222, "Other services")}
for k, (v, name) in DEP.items():
    d["sectors"][k]["equipment"] = {"typical": round(v, 3), "low": round(v * 0.4, 3), "high": round(v * 1.8, 3), "source": "irs61", "how": f"depreciation, «{name}», business receipts = 100 %: what a company that keeps its size buys in machines and vehicles in a year is about what they wear out", "range": "assumption"}
    d["sectors"][k]["wages_with_customer"] = {"typical": 0, "low": 0, "high": 0.9, "assumption": True, "how": "part of the wages that ends when a large customer leaves. Counted as zero until the owner says it: it makes losing a customer look harder than it may be, above all in cleaning, security and staffing"}
RATES = {"AE": 9, "AR": 35, "AT": 23, "AU": 30, "BD": 27.5, "BE": 25, "BG": 10, "BO": 25, "BR": 34, "CA": 25.98, "CH": 19.61, "CL": 27, "CN": 25, "CO": 35, "CR": 30, "CY": 12.5, "CZ": 21, "DE": 30.06, "DK": 22, "DO": 27, "EC": 25, "EE": 22, "EG": 22.5, "ES": 25, "FI": 20, "FR": 36.13, "GB": 25, "GH": 25, "GR": 22,
         "GT": 25, "HK": 16.5, "HR": 18, "HU": 9, "ID": 22, "IE": 12.5, "IL": 23, "IN": 30, "IS": 20, "IT": 27.81, "JP": 29.74, "KE": 30, "KR": 26.4, "LK": 30, "LT": 16, "LU": 23.87, "LV": 20, "MA": 34, "MT": 35, "MX": 30, "MY": 24, "NG": 30, "NL": 25.8, "NO": 22, "NZ": 28, "PA": 25, "PE": 29.5, "PH": 25, "PK": 29, "PL": 19,
         "PT": 30.5, "PY": 10, "QA": 10, "RO": 16, "RS": 15, "SA": 20, "SE": 20.6, "SG": 17, "SI": 22, "SK": 24, "SV": 30, "TH": 20, "TN": 20, "TR": 25, "TW": 20, "UA": 18, "US": 25.57, "UY": 25, "VN": 20, "ZA": 27}
d["outside"] = {
 "tax_rate": {"typical": 0.242, "source": "tax_rates", "how": "average of the statutory rates of the OECD countries, 2025. Applied to the profit of a normal year, paid in twelve parts", "by_country": {k: round(v / 100, 4) for k, v in RATES.items()}, "note": "Many countries charge small companies less, and some small companies pay through their owners. If you know what you paid last year, put it."},
 "wages_on_top": {"typical": 0.33, "source": "eurostat_wages", "how": "non-wage costs were 24.8 % of labour costs in the European Union in 2025: 33 % on top of the pay. France 32.3 %, Sweden 31.7 %, Slovakia 28.6 %, Malta 5.8 %, Lithuania 5.5 %, Romania 4.8 % of labour costs", "also": {"source": "bls_ecec", "value": 0.10, "how": "legally required benefits, 7.2 % of compensation, against wages, 70 %: 10 % on top of the pay; with all benefits, 43 %"}, "note": "Wages in the company are the full cost: pay, social security and wage taxes. This turns what people are paid into that cost."},
 "usual_terms": {"days": 30, "source": "eu_late", "how": "30 days when the contract sets no date; 60 at most unless both agree"},
 "grow_costs": {"typical": 0.5, "low": 0, "high": 1, "assumption": True, "how": "when sales are more than a tenth over normal, wages and other fixed costs follow half of the rest of the rise"},
 "notice_days": {"typical": 60, "assumption": True, "how": "days from losing a customer until the wages that go with it stop"},
}
d["reads"] = d["reads"].split(" · Version 2")[0] + " · Version 2: `equipment` by sector, and `outside`: taxes, wages on top of the pay, usual terms."
open(P, "w", encoding="utf8").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(len(DEP), "sectors,", len(RATES), "countries")
