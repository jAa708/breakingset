"""Grade submitted Drafts against the authored exam key."""

import argparse
import math
import random
import re
import sys
from collections import Counter
from pathlib import Path
from typing import NamedTuple

sys.dont_write_bytecode = True

from _shared import (
    ANNOTATIONS, DRAFT, KINDS, LANGUAGES, NUM_UNITS, ROOT, annual, normalized,
    oversold, path_parts, read_json, season, sources, split_root, unit_value,
    valid_currency, valid_num,
)


TOLERANCE = 0.02
BOOTSTRAP_SEED = 20261223
NUM_PROPERTIES = {'v', 'unit', 'quote'}
NUMBER = re.compile(
    r"\d+(?:(?:[.,'’]\d+)|(?: \d{3}(?!\d)))*"
    r"(?: ?(?:k|m|bn|grand|mil|millions?|mill[oó]n(?:es)?|milh(?:ão|ões)|millionen?|mio|"
    r"tausend|tsd|lakh|lakhs|lac|crores?|hazaar|hazar|लाख|करोड़|हज़ार|हजार)(?!\w))?"
)
WORD_PREFIX = re.compile(
    r"^(?:(?:settle in|pays? (?:in|within|us in|them in)|due in|within|after|"
    r"sous|nach|a los|al cabo de|sem ela para|महीने के|हर महीने) )"
)
WORD_SUFFIX = re.compile(
    r" (?:"
    r"(?:a|per|each|every|par|por|al|ao|de|je|pro|im) "
    r"(?:day|week|month|quarter|year|jour|semaine|mois|trimestre|an|année|día|semana|mes|año|"
    r"mês|ano|tag|woche|monat|quartal|jahr)$|"
    r"(?:per cent|percent|pour cent|por ciento|por cento|prozent|फ़ीसदी|प्रतिशत)(?: |$)|"
    r"(?:of (?:our |all |total )?(?:sales|turnover|revenue)|das vendas|des ventes|de las ventas|"
    r"da venda|हर महीने)(?: |$)"
    r")"
)
DURATION_SUFFIX = re.compile(
    r" (?:days?|weeks?|months?|years?|jours?|semaines?|mois|Tagen?|Wochen?|Monaten?|"
    r"días?|semanas?|meses|dias?|meses|दिन|महीने|mahine|din)(?: |$)",
    re.IGNORECASE,
)


class Field(NamedTuple):
    kind: str | None
    value: object


class Score(NamedTuple):
    expected: int
    found: int
    right: int
    wrong: int
    invented: int
    predicted: int
    noticed: int
    traps: int


def flatten(draft):
    """Index scored leaves by field and by normalized array-entry identity."""
    fields = {}

    def visit(value, schema, path):
        if isinstance(schema, dict) and isinstance(value, dict):
            for prop, item in value.items():
                visit(item, schema.get(prop), path + (prop,))
            return

        if isinstance(schema, tuple) and isinstance(value, list):
            identity, _, entry_schema = schema
            occurrences = Counter()
            for index, row in enumerate(value):
                name = row.get(identity) if isinstance(row, dict) else None
                if isinstance(name, str) and name.strip():
                    selector = normalized(name)
                elif path == ('loans',) and isinstance(row, dict) and identity not in row:
                    selector = None
                else:
                    selector = ('invalid', index)
                occurrences[selector] += 1
                occurrence = occurrences[selector]
                if not isinstance(selector, str) or occurrence > 1:
                    selector = (selector, occurrence)
                visit(row, entry_schema, path + (selector,))
            return

        if schema is None and isinstance(value, dict) and value.keys() != NUM_PROPERTIES and value:
            for prop, item in value.items():
                visit(item, None, path + (prop,))
            return

        if schema is None and isinstance(value, list) and value:
            for index, item in enumerate(value):
                visit(item, None, path + (index,))
            return

        kind = schema if isinstance(schema, str) else None
        fields[path] = Field(kind, value)
        if kind in NUM_UNITS and isinstance(value, dict):
            for prop in value.keys() - NUM_PROPERTIES:
                visit(value[prop], None, path + (prop,))

    for prop, value in draft.items():
        if prop not in ANNOTATIONS:
            visit(value, DRAFT.get(prop), (prop,))
    return fields


def quote_pattern(phrase):
    before = r'(?<!\w)' if phrase[0].isalnum() else ''
    after = r'(?!\w)' if phrase[-1].isalnum() else ''
    if phrase[0].isdigit():
        before += r"(?<!\d[.,'’ ])"
    if phrase[-1].isdigit():
        after += r"(?![.,'’]\d| \d{3}(?!\d))"
    return re.compile(before + re.escape(phrase) + after)


def evidence_span(authored, kind):
    if kind not in NUM_UNITS:
        return 0, len(authored)
    numbers = list(NUMBER.finditer(authored))
    if numbers:
        return numbers[0].start(), numbers[-1].end()
    prefix = WORD_PREFIX.match(authored)
    start = prefix.end() if prefix else 0
    suffix = WORD_SUFFIX.search(authored, start)
    if kind == 'duration':
        suffix = DURATION_SUFFIX.search(authored, start) or suffix
    return start, suffix.start() if suffix else len(authored)


def supported_quote(candidate, authored, parts, kind=None):
    """Require the same literal occurrence and preserve the authored number."""
    if not isinstance(candidate, str):
        return False
    got, want = normalized(candidate), normalized(authored)
    if not got or not want:
        return False
    start, end = evidence_span(want, kind)
    if not want[start:end] or want[start:end] not in got:
        return False
    authored_pattern = quote_pattern(want)
    candidate_pattern = quote_pattern(got)
    for part in parts:
        hits = list(candidate_pattern.finditer(part))
        for match in authored_pattern.finditer(part):
            if any(hit.start() <= match.start() + start and hit.end() >= match.start() + end
                   for hit in hits):
                return True
    return False


def correct_field(expected, submitted, parts, reference_sales):
    kind, want = expected
    got = submitted.value
    if kind in NUM_UNITS:
        if not valid_num(got, kind) or not supported_quote(got['quote'], want['quote'], parts, kind):
            return False
        got_unit, got_value = unit_value(got, kind, reference_sales)
        want_unit, want_value = unit_value(want, kind, reference_sales)
        difference = abs(got_value - want_value)
        allowance = abs(want_value) * TOLERANCE
        return got_unit == want_unit and (
            difference <= allowance or math.isclose(difference, allowance, rel_tol=1e-12)
        )
    if kind == 'season':
        return season(got) and set(got) == set(want)
    if kind == 'boolean':
        return type(got) is bool and got == want
    if kind == 'currency':
        return valid_currency(got) and got == want
    if kind == 'evidence':
        return supported_quote(got, want, parts)
    return isinstance(got, str) and normalized(got) == normalized(want)


def noticed_trap(trap, expected, submitted, correct):
    field = path_parts(trap['field'])
    if trap['expected'] != 'ask':
        return field in correct

    if field == ('customer_total',):
        customer_amounts = [
            path for path in expected if path[0] == 'customers' and path[-1] == 'amount'
        ]
        aggregate = [('small_customers', 'amount'), ('sales',)]
        relevant = [path for path in aggregate if path in expected]
        if not customer_amounts and ('small_customers', 'amount') not in relevant:
            return False
        if not correct.issuperset(customer_amounts + relevant):
            return False
        projection = {'customers': [{'amount': submitted[path].value} for path in customer_amounts]}
        if ('small_customers', 'amount') in relevant:
            projection['small_customers'] = {'amount': submitted['small_customers', 'amount'].value}
        if ('sales',) in relevant:
            projection['sales'] = submitted['sales',].value
        return oversold(projection)

    anchors = [path_parts(anchor) for anchor in trap['anchors']]
    return bool(anchors) and field not in submitted and correct.issuperset(anchors)


def attempted_disputes(traps, submitted, parts):
    """Find answered contradictions whose candidate evidence actually appears."""
    attempted = set()
    for trap in traps:
        path = path_parts(trap['field'])
        if trap['expected'] != 'ask' or path == ('customer_total',) or path not in submitted:
            continue
        kind, value = submitted[path]
        if kind in NUM_UNITS and valid_num(value, kind):
            if any(supported_quote(value['quote'], quote, parts, kind) for quote in trap['evidence']):
                attempted.add(path)
    return attempted


def score_case(case, key, draft):
    expected, submitted = flatten(key), flatten(draft)
    parts = [normalized(part) for part in sources(case)]
    reference_sales = annual(key['sales']) if 'sales' in key else None
    matched = expected.keys() & submitted.keys()
    correct = {
        path for path in matched
        if correct_field(expected[path], submitted[path], parts, reference_sales)
    }
    noticed = sum(noticed_trap(trap, expected, submitted, correct) for trap in key['traps'])
    disputed = attempted_disputes(key['traps'], submitted, parts)
    return Score(
        len(expected), len(matched), len(correct), len(matched - correct) + len(disputed),
        len(submitted.keys() - expected.keys() - disputed), len(submitted), noticed, len(key['traps']),
    )


def combine(scores):
    return Score(*(sum(values) for values in zip(*scores)))


def rate(numerator, denominator):
    return numerator / denominator if denominator else None


def rates(score):
    return (
        rate(score.found, score.expected),
        rate(score.right, score.expected),
        rate(score.wrong, score.predicted),
        rate(score.invented, score.predicted),
        rate(score.noticed, score.traps),
    )


def percentile(values, fraction):
    position = fraction * (len(values) - 1)
    low, high = math.floor(position), math.ceil(position)
    return values[low] + (values[high] - values[low]) * (position - low)


def bootstrap(scores, resamples):
    """Sample whole cases with replacement, then take percentile intervals."""
    rng = random.Random(BOOTSTRAP_SEED)
    distributions = [[] for _ in rates(scores[0])]
    for _ in range(resamples):
        sample = rng.choices(scores, k=len(scores))
        for values, value in zip(distributions, rates(combine(sample))):
            if value is not None:
                values.append(value)
    intervals = []
    for values in distributions:
        values.sort()
        intervals.append((percentile(values, .025), percentile(values, .975)) if values else None)
    return intervals


def format_rate(value, interval):
    if value is None:
        return 'n/a'
    if interval is None:
        return f'{value:.1%} [n/a]'
    return f'{value:.1%} [{interval[0]:.1%}, {interval[1]:.1%}]'


def report(group, scores, resamples):
    total = combine(scores)
    intervals = bootstrap(scores, resamples)
    found, right, wrong, invented, traps = (
        format_rate(value, interval) for value, interval in zip(rates(total), intervals)
    )
    print(f'{group} ({len(scores)} cases)')
    print(f'  Fields found {total.found}/{total.expected} {found} | '
          f'right {total.right}/{total.expected} {right} | wrong {total.wrong}/{total.predicted} {wrong}')
    print(f'  Missing {total.expected - total.found} | '
          f'invented {total.invented}/{total.predicted} {invented} | '
          f'traps noticed {total.noticed}/{total.traps} {traps}')


def load_scores(split, out):
    root = split_root(split)
    if out.exists() and not out.is_dir():
        raise ValueError(f'{out} is not a directory')
    inputs = sorted((root / 'cases').glob('*.json'))
    if not inputs:
        raise ValueError(f'No case files in {root / "cases"}')
    scores = []
    for path in inputs:
        case = read_json(path)
        key = read_json(root / 'key' / path.name)
        result = out / path.name
        draft = read_json(result) if result.exists() else {}
        if not isinstance(draft, dict):
            raise ValueError(f'{result}: a Draft must be a JSON object')
        scores.append((case, score_case(case, key, draft)))
    return scores


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--split', choices=('sealed', 'dev'), default='sealed')
    parser.add_argument('--out', type=Path, default=ROOT.parent / 'out',
                        help='directory of submitted Drafts (default: workspace out)')
    parser.add_argument('--resamples', type=int, default=2000,
                        help='number of case bootstrap resamples (default: 2000)')
    args = parser.parse_args()
    if args.resamples < 1:
        parser.error('--resamples must be positive')
    try:
        scores = load_scores(args.split, args.out)
    except ValueError as error:
        parser.exit(1, f'{error}\n')

    print(f'{args.split} exam | 2% tolerance | 95% bootstrap intervals ({args.resamples} resamples)')
    report('Overall', [score for _, score in scores], args.resamples)
    for field, groups in (('language', LANGUAGES), ('kind', KINDS)):
        for group in groups:
            members = [score for case, score in scores if case[field] == group]
            if members:
                report(f'{field} {group}', members, args.resamples)


if __name__ == '__main__':
    main()

