"""Command line of the second engine.

  python -X utf8 cli.py case.json              {company, events, sales_path?, H?, opts?}  -> daily cash
  python -X utf8 cli.py --compare cases.json   list of {company, events, sales_path, opts, result} from the other engine
"""
import argparse
import json
import math
import sys

from engine_check.simulate import simulate
from engine_check.stress import ones

TOLERANCE = 1e-6


def horizon(case, result=None):
    opts = case.get("opts") or {}
    for value in (case.get("H"), opts.get("H"), opts.get("horizon")):
        if value is not None:
            return int(value)
    return len(result["cash"]) if result and result.get("cash") else 365


def as_list(series, H):
    """JSON of a Float64Array may be a list or an object; NaN arrives as null."""
    if isinstance(series, dict):
        series = [series.get(str(i)) for i in range(H)]
    values = [math.nan if v is None else float(v) for v in series]
    return values + [math.nan] * (H - len(values))


def difference(a, b, floor):
    """Relative difference, measured against at least `floor` (one day of sales): near 0 a ratio says nothing."""
    if math.isnan(a) and math.isnan(b):
        return 0.0
    if math.isnan(a) or math.isnan(b):
        return math.inf
    return abs(a - b) / max(abs(a), abs(b), floor)


def compare_case(case):
    """List of (field, day or None, theirs, ours, relative difference), and the largest difference."""
    theirs = case["result"]
    H = horizon(case, theirs)
    unknown = set(case.get("opts") or {}) - {"grace_days", "H", "horizon"}
    if unknown:                                              # never ignored in silence
        raise ValueError(f"options this engine does not know: {sorted(unknown)}")
    ours = simulate(case["company"], case["events"], case["sales_path"], H, case.get("opts"))
    floor = float(case["company"]["revenue_per_day"]) or 1.0
    found, largest = [], 0.0

    def look(field, day, a, b):
        nonlocal largest
        d = difference(a, b, floor)
        largest = max(largest, d)
        if d > TOLERANCE:
            found.append((field, day, a, b, d))

    for field in ("cash", "drawn"):
        if theirs.get(field) is None:
            continue
        mine = ours[field]
        for day, a in enumerate(as_list(theirs[field], H)):
            if field == "drawn" and day > ours["last_day"]:
                break                                        # the text does not say what `drawn` holds after the break
            look(field, day, a, mine[day])
    for field in ("min_cash", "sales_total"):
        if theirs.get(field) is not None:
            look(field, None, float(theirs[field]), ours[field])
    for field in ("broke", "min_cash_day", "reacted"):
        if field in theirs and theirs[field] != ours[field]:
            found.append((field, None, theirs[field], ours[field], math.inf))
    order = {"cash": 0, "drawn": 1}
    found.sort(key=lambda x: (math.inf if x[1] is None else x[1], order.get(x[0], 2)))
    return found, largest


def compare(path):
    with open(path, encoding="utf-8") as f:
        cases = json.load(f)
    largest, largest_case, different, errors, broke = 0.0, None, [], [], 0
    for i, case in enumerate(cases):
        try:
            found, top = compare_case(case)
        except Exception as error:                           # an input that only one engine accepts is a difference
            errors.append((i, f"{type(error).__name__}: {error}"))
            continue
        broke += case["result"].get("broke") is not None
        if top > largest or largest_case is None:
            largest, largest_case = max(top, largest), i
        if found:
            different.append((i, found))
    print(f"cases: {len(cases)}  (broke in the other engine: {broke})")
    print(f"largest relative difference: {largest:.3e}" + (f"  (case {largest_case})" if largest_case is not None else ""))
    by_day = [(i, [x for x in found if x[0] == "cash"]) for i, found in different]
    by_day = [(i, found) for i, found in by_day if found]
    if by_day:
        i, found = by_day[0]
        field, day, a, b, d = found[0]
        print(f"daily cash: {len(by_day)} cases differ by more than {TOLERANCE:g}")
        print(f"first one: case {i}, day {day}, {field}: other {a!r}, here {b!r}, relative {d:.3e}")
        print("  events: " + json.dumps(cases[i]["events"], ensure_ascii=False))
    elif len(errors) < len(cases):
        print("daily cash: all the cases agree")
    fields, first = {}, {}
    for i, found in different:                               # the rest of the result, apart from the cash
        for field in {x[0] for x in found} - {"cash"}:
            fields[field] = fields.get(field, 0) + 1
            first.setdefault(field, (i, next(x for x in found if x[0] == field)))
    for field in sorted(fields):
        i, (_, day, a, b, _) = first[field]
        where = "" if day is None else f", day {day}"
        print(f"{field}: {fields[field]} cases differ; first: case {i}{where}: other {a!r}, here {b!r}")
    if errors:
        print(f"cases with an error here: {len(errors)}")
    for i, text in errors[:5]:
        print(f"error in case {i}: {text}")
    return 1 if different or errors or not cases else 0


def show(path):
    with open(path, encoding="utf-8") as f:
        case = json.load(f)
    H = horizon(case)
    r = simulate(case["company"], case.get("events") or [], case.get("sales_path") or ones(H), H, case.get("opts"))
    print("day\tcash\tdrawn")
    for day in range(r["last_day"] + 1):
        print(f"{day}\t{r['cash'][day]:.6f}\t{r['drawn'][day]:.6f}")
    print(f"# broke: {r['broke']}  min_cash: {r['min_cash']:.6f} on day {r['min_cash_day']}  "
          f"sales_total: {r['sales_total']:.6f}  reacted: {r['reacted']}")
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("case", nargs="?", help="JSON with one company and its events")
    parser.add_argument("--compare", metavar="FILE", help="JSON written by the other engine")
    args = parser.parse_args(argv)
    if args.compare:
        return compare(args.compare)
    if not args.case:
        parser.error("give a case or --compare FILE")
    return show(args.case)


if __name__ == "__main__":
    sys.exit(main())
