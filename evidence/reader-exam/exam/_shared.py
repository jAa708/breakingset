"""Draft field definitions and measurement units used in the exam."""

import csv
import io
import json
import math
import re
import unicodedata
from pathlib import Path


ROOT = Path(__file__).resolve().parent
SECTORS = (
    'food', 'retail', 'software', 'manufacturing', 'construction', 'transport',
    'health services', 'education', 'tourism', 'farming', 'professional services', 'repairs',
)
LANGUAGES = ('en', 'es', 'pt', 'fr', 'de', 'hi')
KINDS = ('contradiction', 'missing', 'plain', 'disordered')
ANNOTATIONS = {'missing', 'traps'}
ARRAYS = {'customers', 'suppliers', 'loans', 'channels', 'existing_protections'}

# An array definition gives the identity field, the required fields and the entry schema.
DRAFT = {
    'sector': 'sector',
    'currency': 'currency',
    'sales': 'flow',
    'best_months': 'season',
    'worst_months': 'season',
    'customers': ('name', {'name', 'amount'}, {'name': 'text', 'amount': 'amount', 'pays_in': 'duration'}),
    'small_customers': {'amount': 'amount', 'pays_in': 'duration'},
    'suppliers': ('name', {'name', 'amount'}, {'name': 'text', 'what': 'text', 'amount': 'flow',
                 'paid_in': 'duration', 'only_source': 'boolean', 'replace_in': 'duration'}),
    'payroll': 'flow',
    'rent': 'flow',
    'other_fixed': 'flow',
    'owner': 'flow',
    'loans': ('name', {'payment'}, {'name': 'text', 'payment': 'flow', 'months_left': 'duration', 'balance': 'money'}),
    'line': {'limit': 'money', 'drawn': 'money', 'rate': 'rate'},
    'cash': 'money',
    'key_person': {'role': 'text', 'share': 'share', 'replace_in': 'duration'},
    'systems_share': 'share',
    'premises_share': 'share',
    'channels': ('name', {'name', 'share'}, {'name': 'text', 'share': 'share'}),
    'existing_protections': ('id', {'id', 'quote'}, {'id': 'text', 'quote': 'evidence'}),
}

FLOW = {'day': 365, 'week': 52, 'month': 12, 'quarter': 4, 'year': 1}
DAYS = {'day': 1, 'days': 1, 'week': 7, 'month': 30, 'months': 30, 'quarter': 90, 'year': 365}
NUM_UNITS = {
    'flow': FLOW.keys(), 'amount': FLOW.keys() | {'percent'}, 'money': {'money'},
    'duration': DAYS.keys(), 'share': {'percent'}, 'rate': {'percent'},
}


def read_json(path):
    def unique_object(pairs):
        result = {}
        for name, value in pairs:
            if name in result:
                raise ValueError(f'duplicate property {name!r}')
            result[name] = value
        return result

    def reject_constant(value):
        raise ValueError(f'invalid JSON number {value}')

    try:
        return json.loads(path.read_text(encoding='utf-8-sig'), object_pairs_hook=unique_object,
                          parse_constant=reject_constant)
    except (OSError, ValueError) as error:
        raise ValueError(f'{path}: {error}') from error


def split_root(split):
    return ROOT if split == 'sealed' else ROOT / 'dev'


def table_rows(table):
    first_line = table.splitlines()[0]
    delimiter = max((',', ';', '\t'), key=first_line.count)
    return list(csv.reader(io.StringIO(table, newline=''), delimiter=delimiter, strict=True))


def sources(case):
    parts = [case['words']]
    if case['table_csv']:
        parts.extend(cell for row in table_rows(case['table_csv']) for cell in row)
    return parts


def literal(quote, parts):
    return isinstance(quote, str) and bool(quote.strip()) and any(quote in part for part in parts)


def normalized(value):
    return ' '.join(unicodedata.normalize('NFC', value).casefold().split())


def path_parts(path):
    separator = '/' if '/' in path else '.'
    return tuple(normalized(part) for part in path.split(separator))


def draft_path(path):
    schema = DRAFT
    for part in path:
        if isinstance(schema, tuple):
            schema = schema[2]
            continue  # The path component selects a named entry in the array.
        if not isinstance(schema, dict) or part not in schema:
            return None
        schema = schema[part]
    return schema


def season(value):
    return (isinstance(value, list) and bool(value)
            and all(type(month) is int and 1 <= month <= 12 for month in value)
            and len(set(value)) == len(value))


def finite_number(value):
    return type(value) in (int, float) and -1e300 <= value <= 1e300


def valid_num(value, kind):
    return (isinstance(value, dict) and value.keys() == {'v', 'unit', 'quote'}
            and finite_number(value['v']) and value['v'] >= 0
            and isinstance(value['unit'], str) and value['unit'] in NUM_UNITS[kind]
            and (value['unit'] != 'percent' or kind == 'rate' or value['v'] <= 100)
            and isinstance(value['quote'], str) and bool(value['quote'].strip()))


def annual(num):
    return num['v'] * FLOW[num['unit']]


def customer_totals(draft):
    """Return the stated customer allocation in annual money and percentage points."""
    amounts = [customer['amount'] for customer in draft.get('customers', [])]
    if 'amount' in draft.get('small_customers', {}):
        amounts.append(draft['small_customers']['amount'])
    money = math.fsum(annual(amount) for amount in amounts if amount['unit'] != 'percent')
    share = math.fsum(amount['v'] for amount in amounts if amount['unit'] == 'percent')
    if 'sales' in draft:
        money += annual(draft['sales']) * (share / 100)
    return money, share


def oversold(draft):
    money, share = customer_totals(draft)
    if share > 100 + 1e-9:
        return True
    if 'sales' not in draft:
        return False
    sales = annual(draft['sales'])
    return money > sales and not math.isclose(money, sales, rel_tol=1e-10, abs_tol=1e-9)


def unit_value(num, kind, reference_sales):
    value, unit = num['v'], num['unit']
    if kind == 'duration':
        return 'duration', value * DAYS[unit]
    if unit in FLOW:
        return 'annual', annual(num)
    if kind == 'amount' and unit == 'percent' and reference_sales:
        return 'annual', reference_sales * (value / 100)
    return unit, value


def valid_currency(value):
    return isinstance(value, str) and re.fullmatch(r'[A-Z]{3}', value) is not None
