"""Validate the exam, the development cases and the sealed file hashes."""

import csv
import hashlib
import re
import sys
from collections import Counter

sys.dont_write_bytecode = True

from _shared import (ANNOTATIONS, ARRAYS, DRAFT, KINDS, LANGUAGES, NUM_UNITS, ROOT,
                     SECTORS, draft_path, literal, normalized, oversold, path_parts,
                     read_json, season, sources, split_root, table_rows, valid_currency,
                     valid_num)


CASE_FIELDS = {'id', 'language', 'sector', 'words', 'table_csv', 'kind'}
ABSENT = object()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_case(case, case_id):
    require(isinstance(case, dict) and case.keys() == CASE_FIELDS, 'incorrect case fields')
    require(case['id'] == case_id, 'id differs from the file name')
    require(case['language'] in LANGUAGES, 'unknown language')
    require(case['kind'] in KINDS, 'unknown kind')
    require(case['sector'] in SECTORS, 'unknown sector')
    words = case['words']
    require(isinstance(words, str) and 90 <= len(words.split()) <= 260,
            'words must have 90 to 260 space-separated words')
    table = case['table_csv']
    if table is not None:
        require(isinstance(table, str) and bool(table.strip()), 'empty or invalid CSV')
        rows = table_rows(table)
        require(len(rows) >= 2 and len(rows[0]) >= 2 and all(cell.strip() for cell in rows[0]),
                'CSV needs a header and data')
        require(all(len(row) == len(rows[0]) for row in rows), 'CSV has inconsistent columns')


def check_value(schema, value, parts, label):
    if isinstance(schema, dict):
        require(isinstance(value, dict) and value and value.keys() <= schema.keys(),
                f'{label}: invalid object fields')
        if label == 'key_person':
            require('role' in value, f'{label}: missing role')
        for field, item in value.items():
            check_value(schema[field], item, parts, f'{label}.{field}')
    elif isinstance(schema, tuple):
        identity, required_fields, entry_schema = schema
        require(isinstance(value, list), f'{label}: expected an array')
        names = set()
        for index, entry in enumerate(value):
            entry_label = f'{label}[{index}]'
            require(isinstance(entry, dict) and required_fields <= entry.keys(),
                    f'{entry_label}: required fields missing')
            check_value(entry_schema, entry, parts, entry_label)
            if identity in entry:
                name = normalized(entry[identity])
                require(name not in names, f'{entry_label}: duplicate {identity}')
                names.add(name)
    elif schema in NUM_UNITS:
        require(valid_num(value, schema), f'{label}: invalid number or unit')
        require(literal(value['quote'], parts), f'{label}: quote is not literally in source: {value["quote"]!r}')
    elif schema == 'currency':
        require(valid_currency(value) and any(re.search(rf'\b{value}\b', part) for part in parts),
                f'{label}: currency code is not explicit in the source')
    elif schema == 'sector':
        require(value in SECTORS, f'{label}: unknown sector')
    elif schema == 'evidence':
        require(literal(value, parts), f'{label}: evidence is not literally in source')
    elif schema == 'season':
        require(season(value), f'{label}: invalid month list')
    elif schema == 'boolean':
        require(type(value) is bool, f'{label}: expected a boolean')
    elif schema == 'text':
        require(isinstance(value, str) and value.strip(), f'{label}: expected nonempty text')


def field_value(draft, path):
    schema, value = DRAFT, draft
    for part in path:
        if isinstance(schema, tuple):
            identity, _, schema = schema
            value = next((item for item in value if normalized(item.get(identity, '')) == part), ABSENT)
        else:
            schema = schema[part]
            value = value.get(part, ABSENT)
        if value is ABSENT:
            return ABSENT
    return value


def check_annotations(case, key, parts):
    missing, traps = key['missing'], key['traps']
    require(isinstance(missing, list) and all(isinstance(path, str) for path in missing),
            'missing must list field paths')
    missing_paths = [path_parts(path) for path in missing]
    require(len(set(missing_paths)) == len(missing_paths), 'duplicate missing field')
    for path in missing_paths:
        require(draft_path(path) is not None, f'not a Draft path: {path}')
        value = field_value(key, path)
        require(value is ABSENT or value == [], f'missing field has a value: {path}')
    require(case['kind'] != 'missing' or missing, 'missing case needs an important absent field')
    require(isinstance(traps, list) and bool(traps) == (case['kind'] == 'contradiction'),
            'only contradiction cases must have traps')
    seen = set()
    for trap in traps:
        require(isinstance(trap, dict) and {'field', 'expected', 'evidence'} <= trap.keys()
                and trap.keys() <= {'field', 'expected', 'evidence', 'anchors'}, 'invalid trap fields')
        field, expected, evidence = trap['field'], trap['expected'], trap['evidence']
        require(isinstance(field, str) and (field == 'customer_total' or field in DRAFT), 'unknown trap field')
        require(field not in seen, f'duplicate trap for {field}')
        seen.add(field)
        require(isinstance(evidence, list) and len(evidence) >= 2
                and all(literal(quote, parts) for quote in evidence) and len(set(evidence)) == len(evidence),
                f'{field}: expected distinct, literal parts of conflicting evidence')
        if field == 'customer_total':
            require(expected == 'ask' and not trap.get('anchors'), 'customer_total must ask')
        elif expected == 'ask':
            anchors = trap.get('anchors')
            require(field not in key and (field,) in missing_paths, f'{field}: unresolved field needs to be absent')
            require(isinstance(anchors, list) and len(anchors) >= 2
                    and all(isinstance(anchor, str) and anchor in key and isinstance(DRAFT.get(anchor), str)
                            for anchor in anchors) and len(set(anchors)) == len(anchors),
                    f'{field}: ask requires at least two distinct stated anchors')
        else:
            require('anchors' not in trap and field in key and key[field] == expected,
                    f'{field}: winner differs from the Draft')
            winner = expected['quote'] if isinstance(expected, dict) else expected
            require(isinstance(winner, str) and any(winner in quote for quote in evidence),
                    f'{field}: evidence omits the winning quote or value')
    require(oversold(key) == ('customer_total' in seen), 'customer totals and customer_total trap disagree')


def check_key(case, key):
    require(isinstance(key, dict) and ARRAYS | ANNOTATIONS <= key.keys()
            and key.keys() <= DRAFT.keys() | ANNOTATIONS, 'incorrect key fields')
    require(key.get('sector') == case['sector'], 'sector differs between case and key')
    parts = sources(case)
    for field, value in key.items():
        if field in DRAFT:
            check_value(DRAFT[field], value, parts, field)
    check_annotations(case, key, parts)
    require(not set(key.get('best_months', [])) & set(key.get('worst_months', [])),
            'best and worst sales months overlap')
    line = key.get('line', {})
    if {'limit', 'drawn'} <= line.keys():
        require(line['drawn']['v'] <= line['limit']['v'], 'credit drawn exceeds its limit')
    require(sum(channel['share']['v'] for channel in key['channels']) <= 100 + 1e-9,
            'channel shares exceed 100%')


def check_split(split, errors):
    folder = split_root(split)
    prefix, count, tables = ('c', 60, 20) if split == 'sealed' else ('d', 12, 4)
    expected = {f'{prefix}{number:02}.json' for number in range(1, count + 1)}
    for sub in ('cases', 'key'):
        if not (folder / sub).is_dir():
            errors.append(f'{split}: missing folder {sub}')
            continue
        actual = {path.name for path in (folder / sub).iterdir()}
        if actual != expected:
            errors.append(f'{split}/{sub}: missing={sorted(expected - actual)}, extra={sorted(actual - expected)}')

    valid_cases = []
    for name in sorted(expected):
        try:
            case = read_json(folder / 'cases' / name)
            key = read_json(folder / 'key' / name)
            check_case(case, name[:-5])
            check_key(case, key)
            valid_cases.append(case)
        except (ValueError, TypeError, KeyError, csv.Error) as error:
            errors.append(f'{split}/{name}: {error}')

    counts = {
        'kind': Counter(case['kind'] for case in valid_cases),
        'language': Counter(case['language'] for case in valid_cases),
        'sector': Counter(case['sector'] for case in valid_cases),
    }
    expected_counts = {
        'kind': dict.fromkeys(KINDS, count // len(KINDS)),
        'language': dict(zip(LANGUAGES, (24, 12, 6, 6, 6, 6) if split == 'sealed' else (2,) * 6)),
        'sector': dict.fromkeys(SECTORS, count // len(SECTORS)),
    }
    actual_tables = sum(case['table_csv'] is not None for case in valid_cases)
    print(f'{split}: {len(valid_cases)} cases, {actual_tables} CSV tables', flush=True)
    for name, distribution in expected_counts.items():
        print(f'  {name}: ' + ', '.join(f'{label}={counts[name][label]}' for label in distribution), flush=True)
        if counts[name] != distribution:
            errors.append(f'{split}: incorrect {name} distribution')
    if actual_tables != tables:
        errors.append(f'{split}: expected {tables} CSV tables')
    return len(valid_cases)


def check_seal(errors):
    try:
        lines = (ROOT / 'SEAL.txt').read_text(encoding='ascii').splitlines()
    except (OSError, UnicodeError) as error:
        errors.append(f'SEAL.txt: {error}')
        return
    hashes = {}
    for number, line in enumerate(lines, start=1):
        match = re.fullmatch(r'([0-9a-f]{64})  ((?:cases|key)/c[0-9]{2}\.json)', line)
        if not match or match[2] in hashes:
            errors.append(f'SEAL.txt:{number}: malformed or duplicate entry')
        else:
            hashes[match[2]] = match[1]
    sealed = {f'{part}/c{number:02}.json' for part in ('cases', 'key') for number in range(1, 61)}
    if hashes.keys() != sealed:
        errors.append('SEAL.txt: file list differs from the 120 sealed files')
    for name in sorted(sealed & hashes.keys()):
        try:
            if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != hashes[name]:
                errors.append(f'SEAL.txt: hash mismatch for {name}')
        except OSError as error:
            errors.append(f'SEAL.txt: {error}')


def main():
    errors = []
    count = sum(check_split(split, errors) for split in ('sealed', 'dev'))
    check_seal(errors)
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print(f'{count} cases without errors. 120 sealed files verified.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
