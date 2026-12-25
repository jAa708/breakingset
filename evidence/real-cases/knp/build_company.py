"""Published figures of KNP Logistics Group (accounts to 31 May 2022) -> company.json, by the rules of PLAN.md. Nothing is typed twice."""
import json, pathlib
HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[2]
P = dict(  # published, pounds; pages in PLAN.md
    sales=94_496_822, uk=87_777_904, overseas=6_718_918, operating=1_595_472, other_income=122_506, staff=32_738_384, people=715, cash=541_111, debtors=19_914_950, provision=100_000,
    creditors=11_343_984, vat=1_623_898, wage_tax=836_488, discounting=9_505_982, discounting_before=8_403_745, loans=(2_075_155, 1_252_089, 4_385_419), hp_net=2_345_465, hp_year=788_243, hp_all=2_563_695,
    leases_year=4_816_330, dep_own=570_041, dep_hp=407_977, goodwill=205_974, disposals=4_685, int_bank=409_346, int_loans=123_998, diesel_kg=25_001_510.70,
    loans_at_end=3_778_000 + 2_638_000, days_between=482)  # the last two: administrators, 25 September 2023
FUEL = dict(kg_litre=2.51233, pounds_litre=1.259875)  # government factors 2021; mean of 52 weeks of pump prices without VAT
T = json.loads((ROOT / 'data/sectors.json').read_text(encoding='utf8'))['sectors']['transport']

def variable(part):
    i, o = T['inputs']['typical'], T['other']['typical']
    return (i + part * o) / (i + o)

outside = P['sales'] + P['other_income'] - P['operating'] - P['staff'] - P['dep_own'] - P['dep_hp'] - P['goodwill'] - P['disposals'] - P['other_income']
rest = outside - P['leases_year']
fuel = P['diesel_kg'] / FUEL['kg_litre'] * FUEL['pounds_litre'] / P['sales']
rate = P['int_bank'] / ((P['discounting'] + P['discounting_before']) / 2)
bank = sum(P['loans'])
pace = (bank - P['loans_at_end']) / (P['days_between'] / 30.4375)
receivable = P['debtors'] / (P['uk'] * 1.2 + P['overseas']) * 365
payable = P['creditors'] / (outside * 1.2) * 365

def costs(part):
    v = variable(part) * rest
    return dict(others=round(v / P['sales'] - fuel, 4), fixed=round((rest - v) / 12))

base = costs(T['other_variable_part']['typical'])
loan_strict = dict(payment_month=round((P['loans'][0] + P['int_loans']) / 12), months_left=round(bank * 12 / P['loans'][0]))
loan_kind = dict(payment_month=round(pace + P['int_loans'] / 12), months_left=round(bank / pace))
company = dict(
    name='KNP Logistics Group (closed)', sector='transport', currency='GBP', start_day=151, revenue_per_day=round(P['sales'] / 365, 2), season=T['season']['typical'], cash=P['cash'],
    customers=[dict(id='all', name='All its customers', share=1, pays_in_days=round(receivable), crowd=True)],
    suppliers=[dict(id='fuel', name='The fuel company', cost_rate=round(fuel, 4), paid_in_days=round(payable), stops_share=0, buffer_days=0, stock_days=0, replace_days=5),
               dict(id='others', name='Other hauliers and workshops', cost_rate=base['others'], paid_in_days=round(payable), stops_share=0, buffer_days=0, stock_days=0, replace_days=30)],
    other_variable_rate=0, payroll_month=round(P['staff'] / 12), rent_month=round(P['leases_year'] / 12), other_fixed_month=base['fixed'], owner_month=0, tax_month=0,
    loans=[dict(id='bank', balance=bank, **loan_strict), dict(id='hire_purchase', payment_month=round(P['hp_year'] / 12), months_left=round(P['hp_all'] / (P['hp_year'] / 12)), balance=P['hp_net'])],
    line=dict(limit=P['discounting'], drawn=P['discounting'], rate_year=round(rate, 4)), can_cut=dict(payroll=0.2, other=0.3, lag_days=30),
    insurance=dict(credit_cover=0, interruption_cover=0, interruption_wait_days=3, cyber_cover=0))
context = dict(people=P['people'], country='GB', equipment_year=P['dep_own'], taxes_owed=0, buys=dict(fuel='diesel', others='haulage by others, repairs and spare parts'), in_place=['cyber_cover'])
net = P['debtors'] - P['provision']
doc = dict(
    invented=False,
    about=dict(tab='A real one, closed', line='715 people, haulage and storage', place='Kettering, United Kingdom', people=P['people'],
        shows='See RESULTS.md. Not one of the examples of the page.',
        note='A real group, closed since September 2023, as in its last published accounts, of 31 May 2022. Told afterwards. Which figures are published and which are assumed: evidence/real-cases/knp/PLAN.md.',
        chosen=['Limit of the credit: not published. Taken: what was used.', 'Payments of the bank loans: what the accounts say falls due within a year.', 'The part of its bills that moves with sales is that of the sector.', 'Its customers are not named in the accounts.']),
    company=company, context=context,
    kind=dict(note='The kind reading of PLAN.md: only these two change.', limit=round(net * 0.8), loan=loan_kind),
    other=dict(limit_90=round(net * 0.9), costs_low=costs(0), costs_high=costs(T['other_variable_part']['high']), taxes_owed=P['vat'] + P['wage_tax'],
        rate_high=round(rate + 0.045 - (0.1 * 198 + 0.25 * 49 + 0.5 * 42 + 0.75 * 49 + 1.0 * 27) / 365 / 100, 4), equipment_high=8_376_376 - 5_918_510 - 1_348_973, cash_before=2_409_735))
(HERE / 'company.json').write_text(json.dumps(doc, indent=1, ensure_ascii=False) + '\n', encoding='utf8')
print(json.dumps(dict(outside=outside, fuel=round(fuel, 4), rate=round(rate, 4), receivable=round(receivable, 1), payable=round(payable, 1), variable=round(variable(.5), 4), pace=round(pace), kind=doc['kind'], other=doc['other'], loans=company['loans'], suppliers=company['suppliers'],
    fixed=company['other_fixed_month'], rent=company['rent_month'], payroll=company['payroll_month'],
    before_debt=round(P['sales'] - outside - P['staff'])), indent=1))
