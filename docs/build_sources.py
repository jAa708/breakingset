"""Writes docs/SOURCES.md from data/*.json, so that the document and the program cannot say different things.

    python -X utf8 docs/build_sources.py            writes the file
    python -X utf8 docs/build_sources.py --check    says if the file is the one that the data gives (exit 1 if not)

Standard library only. The two tables marked «by hand» at the end of this file are the only text that does not come from data/.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'SOURCES.md'
KIND = {'measured': 'measured', 'survey': 'from surveys', 'assumption': '**assumption**'}


def read(name):
    return json.loads((ROOT / 'data' / name).read_text(encoding='utf8'))


def cell(text):
    return ' '.join(str(text).replace('|', '/').split())


def years(p):
    """0.0986 -> «9.9 of 100 years»"""
    return f'{p * 100:.2g} of 100 years' if p < .1 else f'{int(p * 100 + .5)} of 100 years'


# Said beside the source, and not in data/: what happens with a link.
NOTES = {'ec.europa.eu/eurostat/statistics-explained': 'Eurostat has this page closed until 4 January 2027'}


def table(sources):
    rows = ['| Source | Year | Place | What it says |', '|---|---|---|---|']
    for s in sources:
        rows.append(f'| [{cell(s["publisher"])}]({s["url"]}) | {cell(s.get("year") or "not stated")} | {cell(s.get("geography") or "not stated")} | {cell(s.get("says") or s.get("title") or "")}{"".join(f" ({n})" for u, n in NOTES.items() if u in s["url"])} |')
    return rows


def assumptions(items):
    if not items:
        return ['No assumption of ours beside the sources below.', '']
    return ['Assumptions of ours:', *[f'- {cell(a)}' for a in items], '']


def blows(data):
    names = {b['id']: b['name'] for b in data['blows']}
    every = data['blows']
    count = lambda kind: sum(b['confidence']['per_year'] == kind for b in every)
    out = [f'## The {len(every)} blows', '',
           f'How often each one happens is measured in official series for {count("measured")}, comes from surveys for {count("survey")} and is an assumption for {count("assumption")}. '
           'Low, typical and high are kinds of company or places. They are not a margin of error. The page lets the person change each one.', '',
           '| Blow | Typical chance in a year | For | How often | How hard | How long |', '|---|---|---|---|---|---|']
    for b in every:
        c = b['confidence']
        out.append(f'| {cell(b["name"])} | {years(b["per_year"]["typical"])} | {cell(b["per_year"].get("per") or b["aims_at"])} | {KIND[c["per_year"]]} | {KIND[c["size"]]} | {KIND[c["duration"]]} |')
    out.append('')
    for b in every:
        y = b['per_year']
        out += [f'### {b["name"]}', '', f'Low {years(y["low"])}, typical {years(y["typical"])}, high {years(y["high"])}. {cell(y.get("basis") or "")}', '', *assumptions(b['assumptions']), *table(b['sources']), '']
    links = [(b, l) for b in every for l in b['links']]
    kinds = [l['kind'] for _, l in links]
    out += ['### Blows that pull other blows', '',
            f'{len(links)} links. {kinds.count("measured")} are measured, {kinds.count("survey")} comes from a survey and {kinds.count("assumption")} are assumptions. '
            'The strength is the extra chance of the second blow once the first has happened: 0 is no link, 1 is certain. Two things that come together are not always cause and effect.', '',
            '| When this happens | this becomes likelier | Strength | Kind |', '|---|---|---|---|']
    out += [f'| {cell(names[b["id"]])} | {cell(names[l["id"]])} | {l["s"]} | {KIND[l["kind"]]} |' for b, l in links]
    crisis = data['crisis']
    out += ['', f'A common crisis like the one of 2020 is a switch of the page, off unless you ask for it. Its pace, {years(crisis["per_year"])}, is an {crisis["kind"]}: {cell(crisis["how"])}.', '']
    return out


def protections(data):
    every = data['protections']
    out = [f'## The {len(every)} protections', '',
           'How each one works in the calculation, what its price rests on and what we assume. Confidence is ours: high means several sources that agree, low means that the price was measured on something else.', '']
    for p in every:
        out += [f'### {p["name"]}', '', f'{cell(p["plain"])} Levels: {"; ".join(cell(l["name"]) for l in p["levels"])}. Confidence: {p["confidence"]}.', '']
        if p.get('proxy'):
            out += [f'Measured on something else: {cell(p["proxy"])}', '']
        out += [*assumptions(p['assumptions']), *table(p['sources']), '']
    s = data['money']['source']
    out += [f'Prices printed in dollars or pounds are turned into other currencies with the rates of [{cell(s["publisher"])}]({s["url"]}), {s["year"]}. They are prices of the United States or the United Kingdom: ask for a local quote.', '']
    return out


def sectors(data, noise):
    named = data['sectors']
    guessed = [v['label'] for v in named.values() if any(x.get('assumption') for x in v.values() if isinstance(x, dict))]
    out = [f'## Typical figures of {len(named)} sectors', '',
           'Used only for what the person does not say. They are always shown as typical and can always be changed. ' + cell(data['limits']), '',
           f'Sectors with at least one figure that has no source and is marked as an assumption in `data/sectors.json`: {len(guessed)} of {len(named)}. The span that the questions try around each figure is an assumption in most of them.', '',
           '| Source | Year | Place | What it covers |', '|---|---|---|---|']
    for s in data['sources'].values():
        out.append(f'| [{cell(s["publisher"])}: {cell(s["title"])}]({s.get("browse") or s["url"]}) | {s["year"]} | {cell(s["geography"])} | {cell(s["covers"])} |')
    out += ['', 'How much the sales of one company move from one year to the next, by sector:', '', '| Sector | Kind | From |', '|---|---|---|']
    out += [f'| {k} | {KIND[v["kind"]]} | {cell(v["how"])} |' for k, v in noise['sectors'].items()]
    return out + ['']


def sales(lib):
    thousands = lambda n: f'{n:,}'
    return ['## Sales of real businesses', '',
            f'`data/sales/library.json` holds {thousands(lib["normal"]["n"])} stretches of 24 months of sales, and {thousands(lib["crisis"]["n"])} more that start in {lib["crisis_month_1"]}. It holds no name, address or number of any business.', '',
            '| Source | Place | What it is |', '|---|---|---|', *[f'| [{n}]({u}) | {g} | {w} |' for n, u, g, w in SALES], '']


# By hand: the four official files behind the library of sales.
SALES = [
    ('Texas Comptroller, mixed beverage receipts', 'https://data.texas.gov/resource/naix-2893', 'Texas', 'Monthly receipts of each place with a permit for mixed drinks: mostly bars and restaurants, also hotels and clubs. Liquor, wine, beer and cover charge; food is not in them'),
    ('Taiwan stock exchanges, monthly revenue', 'https://mopsov.twse.com.tw/nas/t21/', 'Taiwan', 'Monthly sales that each company of the main market and of the over-the-counter market has to publish. The main market is also [open data](https://data.gov.tw/dataset/18420)'),
    ('New York City taxi commission', 'https://data.cityofnewyork.us/resource/2v9c-2k7f', 'New York', 'Monthly trips, not money, of each car service'),
    ('Oregon liquor commission', 'https://data.oregon.gov/resource/gyqr-vac8', 'Oregon', 'Monthly sales of each liquor store'),
]
# By hand: facts of the README. The three documents were opened on 23 December 2026 and the figure was read there.
FACTS = [
    {'publisher': 'US Federal Reserve Board, 2026 stress test results', 'url': 'https://www.federalreserve.gov/publications/files/2026-dfast-results-20260624.pdf', 'year': 2026, 'geography': 'United States', 'says': '32 large banks tested against 708 billion dollars of losses'},
    {'publisher': 'JPMorgan Chase Institute, Cash is King', 'url': 'https://www.jpmorganchase.com/institute/all-topics/business-growth-and-entrepreneurship/report-cash-flows-balances-and-buffer-days', 'year': 2016, 'geography': 'United States', 'says': 'half of 597,000 small businesses hold 27 days of cash or less, one in four 13 or less; February to October 2015'},
    {'publisher': 'Financial Reporting Council, review of going concern and viability statements, page 20', 'url': 'https://media.frc.org.uk/documents/Going_Concern_and_Viability_Statements.pdf', 'year': 2021, 'geography': 'United Kingdom', 'says': 'encourages all companies to consider reverse stress tests'},
]


def build():
    out = ['# Where the figures come from', '',
           'Written by `docs/build_sources.py` from the files in `data/`. Do not edit it by hand. What the source says is shortened and in our words; the link opens the original.', '',
           *blows(read('blows.json')), *protections(read('protections.json')), *sectors(read('sectors.json'), read('sales/sectors.json')), *sales(read('sales/library.json')),
           '## Facts used in the README', '', *table(FACTS), '',
           '## Licences', '', 'The companies of Poland are the set «Polish companies bankruptcy» of S. Tomczak, UCI repository 365, with licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Every other source keeps its own terms.', '']
    return '\n'.join(out)


if __name__ == '__main__':
    text = build()
    if '--check' in sys.argv:
        same = OUT.exists() and OUT.read_text(encoding='utf8') == text
        print('docs/SOURCES.md is up to date' if same else 'docs/SOURCES.md is old: run docs/build_sources.py')
        sys.exit(0 if same else 1)
    OUT.write_text(text, encoding='utf8', newline='\n')
    print(f'docs/SOURCES.md: {len(text.split()):,} words, {text.count("](http")} links')
