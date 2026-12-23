"""This engine against files written by the other one. NaN may come as null; fields not named here are ignored.

Files of version 1.2 or before: in them the `size` of a `credit_cut` did nothing. --whole-cuts reads them as they were meant,
with the whole line cut (size 1).

--compare FILE: a list of
  { company, events, sales_path (or salesPath), H?, opts: {H?, grace_days?, keep_going?},
    result: { broke, reacted, min_cash, min_cash_day, min_room, min_room_day, sales_total, cash: [H], drawn: [H],
              limit: [H], payroll_cut, short_days, deepest, recovered (these three only with keep_going) } }
  Each case is run again with the line-by-line simulate.py. A function does not fit in a file: `payroll_cut_by_day`: [H]
  next to `opts` is the function t -> list[t] of opts.payroll_cut_on, and result.payroll_cut_asked the days on which it was
  called. Such a case is run twice here: with that function, and with a fixed can_cut.payroll equal to the payroll_cut of
  the other (13.2). Both have to give its accounts.

--bad-inputs FILE, --good-inputs FILE: a list of { name, company, events?, sales_path?, H?, opts?, context? }. All of the
  first have to be refused with InputError, and all of the second accepted. Infinity is written 1e999.

--compare-stress FILE: a list of
  { company, context, library, opts: {seed, paths, H?, grace_days?},
    stress: { break_days (or broke): [day or null, one per path, path 0 first],
              blows: [one list per path of { type, target, day, size, duration, blow? }],
              brokeByDay: [H] share that broke up to that day, survival: [H] share still alive,
              bands: {"5", "25", "50", "75", "95": [H]}, medianBreakDay, blowShares: [share of paths with 0, 1, 2.. blows],
              examples: [{ path, events, salesPath, broke, cash: [H], drawn: [H] }] },
    why: { broken (or analysed), shares: [need 0, 1, 2, 3 or more] (or needs: {"0", "1", "2", "3+"}),
           causes: [{ blows: [{type, target}], count (or paths) }] },
    reverse: { without_blows: true if it breaks with no blow, baseline: {broke, min_room},
               alone:   [{ index, event: {type, target, day}, broke, min_room, limit, chance }],
               pairs:   [{ indices: [..], events: [{type, target, day}], broke, min_room, chance }],
               triples: [ the same with three ] } }
    protections: [{ id, levels: [{ cost: per year, one_off, changes: [{ path, op: "set", "add" or "multiply", value }] }] }],
                 path = company.cash, company.insurance.credit_cover, company.customers.<id>.share, context.systems_share,
                 or blows.<type>.<r, size, duration or share>, which changes every blow of that type,
    protect: { frontier: [{ levels: [one per protection, 0 = none], cost: first year, survival }], best: the last point },
             The cost and the survival of each of its plans are worked out here again. Two searches may stop at different plans, so
             its frontier is a mismatch only if this engine knows a better plan for the same money or less. With --every-plan
             all the plans are measured (up to 4,096: slow) and its frontier has to be the best one at each budget,
    exact: the same, optional (it may also be inside protect). The `budget` and the `target` go in opts, if there are any }
  library = the format at the top of blows.py. Every field is optional: what is missing is listed as not compared. The
  names of this engine's own results are accepted too (start, blow, chance_per_year). Paths, why and reverse are run
  again with fast.py.
"""
import json
import math

from .blows import build_blows, check_channels
from .fast import Fast
from .protect import Evaluator, exact, from_data, protect
from .reverse import reverse
from .simulate import InputError, simulate
from .stress import ones, stress
from .why import why

TOLERANCE = 1e-6
MISSING = object()


def pick(item, *names):
    for name in names:
        if isinstance(item, dict) and name in item:
            return item[name]
    return MISSING


def as_list(series, H):
    """The JSON of a Float64Array may be a list or an object."""
    if isinstance(series, dict):
        series = [series.get(str(i)) for i in range(H)]
    values = [math.nan if v is None else float(v) for v in series]
    return values + [math.nan] * (H - len(values))


def difference(a, b, floor):
    """S18: relative to the larger of the two and one day of sales."""
    a, b = (math.nan if x is None else x for x in (a, b))
    if math.isnan(a) and math.isnan(b):
        return 0.0
    if math.isnan(a) or math.isnan(b):
        return math.inf
    return abs(a - b) / max(abs(a), abs(b), floor)


def load(path):
    with open(path, encoding="utf-8") as f:
        cases = json.load(f)
    return cases if isinstance(cases, list) else cases.get("cases", [cases])


def options(case):
    """(H, opts for simulate). A name that this engine does not know is an error, not something to ignore."""
    opts = dict(case.get("opts") or {})
    H = opts.pop("H", None)
    if case.get("H") is not None:
        H = case["H"]
    return (365 if H is None else int(H)), opts


def path_of(case):
    path = pick(case, "sales_path", "salesPath")
    return None if path is MISSING else path


# ---------------------------------------------------------------- one company, one future

SERIES = ("cash", "drawn", "limit")
AMOUNTS = ("min_cash", "min_room", "sales_total", "deepest")
AFTER = ("short_days", "deepest", "recovered")               # only with keep_going
LOWEST_DAY = {"min_cash_day": "cash", "min_room_day": "room"}
EQUAL = ("broke", "reacted", "payroll_cut", "short_days", "recovered") + tuple(LOWEST_DAY)
FIELDS = SERIES + AMOUNTS + EQUAL
ASKED = "payroll_cut_asked"                                  # only with payroll_cut_by_day


def whole_cuts(case):
    """A case of version 1.2 or before, as it was meant: every credit cut takes the whole line."""
    if "events" in case:
        case["events"] = [dict(e, size=1) if e["type"] == "credit_cut" else e for e in case["events"]]
    for entry in case.get("library") or []:
        if entry["type"] == "credit_cut":
            entry["size"] = [1, 1, 1]
    return case


def compare_case(case):
    """(differences, largest relative one, fields not in the file, lowest days that are a tie)."""
    theirs, company, table = case["result"], case["company"], case.get("payroll_cut_by_day")
    H, opts = options(case)
    floor = float(company["revenue_per_day"]) or 1.0

    def with_cut(company, **more):
        return differences(theirs, simulate(company, case["events"], path_of(case), H, dict(opts, **more)), H, floor)

    if table is None:
        return with_cut(company)
    asked = []
    found, largest, absent, ties = with_cut(company, payroll_cut_on=lambda t: asked.append(t) or table[t])
    if ASKED not in theirs:
        absent.append(ASKED)
    elif theirs[ASKED] != asked:
        found.append((ASKED, None, theirs[ASKED], asked, math.inf))
    if theirs.get("payroll_cut") is not None:                # 13.2: the same accounts with the cut of the other, fixed
        fixed = dict(company, can_cut=dict(company["can_cut"], payroll=theirs["payroll_cut"]))
        more, top, _, _ = with_cut(fixed)
        found, largest = found + more, max(largest, top)
    return found, largest, absent, ties


def differences(theirs, ours, H, floor):
    found, largest, ties = [], 0.0, 0
    absent = [f for f in FIELDS if f not in theirs and (f not in AFTER or f in ours)]
    skip = absent + [f for f in AFTER if f not in ours]
    for field in SERIES:
        if field in skip:
            continue
        for day, (a, b) in enumerate(zip(as_list(theirs[field], H), ours[field])):
            d = difference(a, b, floor)
            largest = max(largest, d)
            if d > TOLERANCE:
                found.append((field, day, a, b, d))
    for field in AMOUNTS:
        if field not in skip:
            d = difference(theirs[field], ours[field], floor)
            largest = max(largest, d)
            if d > TOLERANCE:
                found.append((field, None, theirs[field], ours[field], d))
    for field in EQUAL:
        if field in skip or theirs[field] == ours[field]:
            continue
        if field in LOWEST_DAY and theirs[field] is not None and 0 <= theirs[field] <= ours["last_day"]:
            series = ours[LOWEST_DAY[field]]                 # two days with the same lowest value, but for rounding
            if difference(series[theirs[field]], series[ours[field]], floor) < 1e-9:
                ties += 1
                continue
        found.append((field, None, theirs[field], ours[field], math.inf))
    found.sort(key=lambda x: (math.inf if x[1] is None else x[1], FIELDS.index(x[0])))
    return found, largest, absent, ties


def active_events(case, day):
    """Events that started on that day or before and may still matter, in a few words."""
    replace = {s["id"]: s["replace_days"] for s in case["company"]["suppliers"]}
    out = []
    for e in case["events"]:
        duration = e.get("duration") or 0
        if e["type"] == "supplier_fails":
            duration = max(duration, replace.get(e["target"], 0))
        if e["type"] in ("customer_lost", "credit_cut"):
            duration = math.inf
        if e["day"] <= day < e["day"] + max(duration, 1):
            out.append(f"{e['type']}({e.get('target')}, day {e['day']}, size {e.get('size')}, "
                       f"duration {e.get('duration')}, share {e.get('share')}"
                       + (f", blow_index {e['blow_index']}" if e.get("blow_index") is not None else "")
                       + (f", regain {e['regain']} after {e.get('regain_days')}" if e.get("regain") else "") + ")")
    return "; ".join(out) or "none"


def compare(path, say=print, old_cuts=False):
    cases = [whole_cuts(c) if old_cuts else c for c in load(path)]
    largest, largest_case, ties, broke = 0.0, None, 0, 0
    different, errors, fields, absent = [], [], {}, {}
    for i, case in enumerate(cases):
        try:
            found, top, missing, tied = compare_case(case)
        except Exception as error:                           # an input that only one engine accepts is a difference
            errors.append((i, f"{type(error).__name__}: {error}"))
            continue
        ties += tied
        broke += case["result"].get("broke") is not None
        if largest_case is None or top > largest:
            largest, largest_case = top, i
        for field in missing:
            absent[field] = absent.get(field, 0) + 1
        for field in {x[0] for x in found}:
            fields[field] = fields.get(field, 0) + 1
        if found:
            different.append((i, found))
    say(f"cases: {len(cases)}  (broke in the other engine: {broke})")
    if largest_case is not None:
        say(f"largest relative difference: {largest:.3e}  (case {largest_case})")
    say(f"cases that differ by more than {TOLERANCE:g}: {len(different)}"
        + ("  by field: " + ", ".join(f"{k} {fields[k]}" for k in FIELDS + (ASKED,) if k in fields) if fields else ""))
    if absent:
        say("not compared, missing in the file: " + ", ".join(f"{k} ({n} cases)" for k, n in absent.items()))
    if ties:
        say(f"lowest day told apart only by rounding (two equal days), not counted: {ties}")
    for i, found in different[:5]:
        field, day, a, b, d = found[0]
        say(f"case {i}: {field}" + ("" if day is None else f" on day {day}") + f": other {a!r}, here {b!r}"
            + ("" if math.isinf(d) else f", relative {d:.3e}") + f"; also differ: {sorted({x[0] for x in found} - {field})}")
        looked = day if day is not None else next((x for x in (a, b) if isinstance(x, int)), None)
        if looked is not None:
            say(f"  active on day {looked}: {active_events(cases[i], looked)}")
    if errors:
        say(f"cases with an error here: {len(errors)}")
        for i, text in errors[:5]:
            say(f"  case {i}: {text}")
    return 1 if different or errors or not cases else 0


# ---------------------------------------------------------------- what is not a company

def refusal(case):
    """Why this engine refuses an input, or None if it accepts it. Any other exception is a mistake of this program."""
    try:
        H, opts = options(case)
        table = case.get("payroll_cut_by_day")
        if table is not None:
            opts["payroll_cut_on"] = lambda t: table[t]
        path = path_of(case)
        simulate(case["company"], case.get("events") or [], ones(H) if path is None else path, H, opts)
        if "context" in case:
            check_channels(case.get("events") or [], case["context"])
    except InputError as error:
        return str(error)
    return None


def compare_inputs(path, refused, say=print):
    """`refused`: whether all the inputs of the file have to be refused, or all accepted."""
    cases, wrong = load(path), []
    for i, case in enumerate(cases):
        try:
            why = refusal(case)
        except Exception as error:
            wrong.append(f"{i} {case.get('name')}: {type(error).__name__}: {error}")
            continue
        if (why is not None) != refused:
            wrong.append(f"{i} {case.get('name')}: " + ("accepted" if refused else f"refused: {why}"))
    say(f"inputs that have to be {'refused' if refused else 'accepted'}: {len(cases)}  wrong here: {len(wrong)}")
    for text in wrong:
        say("  " + text)
    return 1 if wrong or not cases else 0


# ---------------------------------------------------------------- many paths, why and reverse

class Report:
    """Collects what does not match and what was compared, by section."""

    def __init__(self):
        self.compared, self.bad, self.absent = {}, {}, {}
        self.within_a_step = []                              # limits apart by less than the bisection can tell
        self.searches = [0, 0]                               # frontiers compared, and how many are the same plan by plan
        self.ties = []                                       # same worst result from the same start with other gaps

    def check(self, section, ok, text):
        self.compared[section] = self.compared.get(section, 0) + 1
        if not ok:
            self.bad.setdefault(section, []).append(text)

    def missing(self, section):
        self.absent[section] = self.absent.get(section, 0) + 1

    def value(self, section, where, theirs, ours, floor=None):
        """Exact when `floor` is None; otherwise relative (S18 for money, plain for the rest)."""
        if theirs is MISSING:
            return self.missing(section)
        if floor is None or theirs is None or ours is None:
            ok = theirs == ours
        else:
            ok = difference(theirs, ours, floor) <= TOLERANCE
        self.check(section, ok, f"{where}: other {theirs!r}, here {ours!r}")


def blow_id(item, blows):
    """Index of a blow: the one given, or the first with that type and target."""
    given = pick(item, "blow", "blow_index", "index")
    if isinstance(given, int):
        return given
    who = (item.get("type"), item.get("target"))
    return next((b["index"] for b in blows if (b["type"], b["target"]) == who), who)


def same_events(a, b, blows):
    order = lambda e: (e["day"], str(blow_id(e, blows)))
    return len(a) == len(b) and all(
        blow_id(x, blows) == y["index"] and x["type"] == y["type"] and x.get("target") == y["target"]
        and x["day"] == y["day"] and x["duration"] == y["duration"] and difference(x["size"], y["size"], 1e-12) <= TOLERANCE
        and all(k not in x or (x[k] or 0) == (y.get(k) or 0) for k in ("regain", "regain_days"))
        and ("share" not in x or difference(x["share"] or 0.0, y["share"], 1e-12) <= TOLERANCE)
        for x, y in zip(sorted(a, key=order), sorted(b, key=order)))


def series(report, section, where, theirs, ours, floor):
    """A whole list; only the first day that differs is told."""
    if theirs is MISSING:
        return report.missing(section)
    theirs = as_list(theirs, len(ours))
    bad = next((t for t, (a, b) in enumerate(zip(theirs, ours)) if difference(a, b, floor) > TOLERANCE), None)
    if len(theirs) != len(ours):
        bad = min(len(theirs), len(ours)) - 1
    report.check(section, bad is None, where if bad is None else
                 f"{where}, position {bad}: other {theirs[bad]!r}, here {ours[bad]!r} (lengths {len(theirs)}, {len(ours)})")


def compare_summary(report, note, theirs, ours, blows, floor):
    """Curve, bands, median, number of blows and example paths."""
    alive = [1 - x for x in ours["broken_by_day"]]
    series(report, "stress: survival by day", note, pick(theirs, "survival"), alive, 1.0)
    series(report, "stress: broken by day", note, pick(theirs, "brokeByDay", "broken_by_day"), ours["broken_by_day"], 1.0)
    for band, values in ours["bands"].items():
        series(report, "stress: bands", f"{note}, {band} %", pick(pick(theirs, "bands"), band), values, floor)
    report.value("stress: median day", note, pick(theirs, "medianBreakDay", "median_break_day"), ours["median_break_day"])
    shares = pick(theirs, "blowShares", "blows_share")
    if isinstance(shares, list):
        mine = [ours["blows_share"].get(n, 0.0) for n in range(max([len(shares) - 1, *ours["blows_share"]]) + 1)]
        series(report, "stress: number of blows", note, shares + [0.0] * (len(mine) - len(shares)), mine, 1.0)
    examples = pick(theirs, "examples")
    if examples is MISSING:
        return report.missing("stress: examples")
    report.check("stress: number of examples", len(examples) == len(ours["examples"]), f"{note}: {len(examples)}")
    for a, b in zip(examples, ours["examples"]):
        where = f"{note}, path {b['path']}"
        report.value("examples: number of the path", where, pick(a, "path"), b["path"])
        report.value("examples: day of breaking", where, pick(a, "broke"), b["broke"])
        report.check("examples: events", same_events(a["events"], b["events"], blows), where)
        series(report, "examples: sales path", where, pick(a, "salesPath", "sales_path"), b["sales_path"], 1e-12)
        series(report, "examples: cash", where, pick(a, "cash"), b["cash"], floor)
        series(report, "examples: drawn", where, pick(a, "drawn"), b["drawn"], floor)


def compare_paths(report, note, theirs, ours, blows):
    broke, lists = pick(theirs, "break_days", "broke"), pick(theirs, "blows")
    if broke is MISSING:
        report.missing("day of breaking of each path")
    else:
        report.check("number of paths", len(broke) == len(ours["broke"]), f"{note}: other {len(broke)}, here {len(ours['broke'])}")
        for p, (a, b) in enumerate(zip(broke, ours["broke"])):
            report.value("day of breaking of each path", f"{note}, path {p}", a, b)
    if lists is MISSING:
        return report.missing("blows of each path")
    for p, (a, b) in enumerate(zip(lists, ours["blows_by_path"])):
        same = same_events(a, b, blows)
        short = lambda events: [(e["type"], e.get("target"), e["day"], e["size"], e["duration"]) for e in events]
        report.check("blows of each path", same, f"{note}, path {p}: other {short(a)}, here {short(b)}")


def compare_why(report, note, theirs, ours):
    report.value("why: paths analysed", note, pick(theirs, "broken", "analysed"), ours["analysed"])
    needs = pick(theirs, "needs", "shares")
    if isinstance(needs, list):
        needs = dict(zip(("0", "1", "2", "3+"), needs))
    for key in ours["needs"]:
        report.value("why: blows needed", f"{note}, {key}", pick(needs, key), ours["needs"][key], 1e-12)
    causes = pick(theirs, "causes")
    if causes is MISSING:
        return report.missing("why: causes")
    who = lambda cause: tuple(sorted({(b["type"], b.get("target")) for b in cause["blows"]}, key=str))
    a, b = {who(c): pick(c, "count", "paths") for c in causes}, {who(c): c["paths"] for c in ours["causes"]}
    for key in sorted(set(a) | set(b), key=str):
        report.value("why: causes", f"{note}, {list(key)}", a.get(key), b.get(key))


def compare_reverse(report, note, theirs, ours, blows, floor):
    base, mine = pick(theirs, "without_blows"), ours["without_blows"]
    if isinstance(base, bool):
        report.value("reverse: without blows", f"{note}, breaks", base, mine["broke"] is not None)
        base = pick(theirs, "baseline")
    report.value("reverse: without blows", f"{note}, broke", pick(base, "broke"), mine["broke"])
    report.value("reverse: without blows", f"{note}, min_room", pick(base, "min_room"), mine["min_room"], floor)
    alone = pick(theirs, "alone")
    if alone is MISSING:
        report.missing("reverse: alone")
    else:
        other = {blow_id(x, blows): x for x in alone}
        for mine in ours["alone"]:
            where = f"{note}, {mine['type']}({mine['target']})"
            item = other.pop(mine["index"], None)
            report.check("reverse: list of blows", item is not None, f"{where}: only here")
            if item is None:
                continue
            start = pick(item, "start")
            report.value("reverse: alone, start", where, pick(pick(item, "event"), "day") if start is MISSING else start, mine["start"])
            report.value("reverse: alone, broke", where, pick(item, "broke"), mine["broke"])
            report.value("reverse: alone, min_room", where, pick(item, "min_room"), mine["min_room"], floor)
            limit, step = pick(item, "limit"), blows[mine["index"]]["size"][2] / 2 ** 24
            if (limit not in (MISSING, None) and mine["limit"] is not None and limit and mine["limit"]
                    and difference(limit, mine["limit"], 1e-6) > TOLERANCE and abs(limit - mine["limit"]) <= step):
                report.within_a_step.append(f"{where}: other {limit!r}, here {mine['limit']!r}, step {step:.1e}")
                limit = mine["limit"]
            report.value("reverse: alone, limit", where, limit, mine["limit"], 1e-6)
            report.value("reverse: alone, chance", where, pick(item, "chance_per_year", "chance"), mine["chance_per_year"], 1e-12)
        for key in other:
            report.check("reverse: list of blows", False, f"{note}, blow {key}: only in the other")
    for group in ("pairs", "triples"):
        sets = pick(theirs, group)
        if sets is MISSING:
            report.missing(f"reverse: {group}")
            continue
        for item in sets:                                    # indices + events, or blows with their index
            if "blows" not in item:
                item["blows"] = [dict(e, index=i) for i, e in zip(item["indices"], item["events"])]
        who = lambda item: tuple(sorted((blow_id(b, blows) for b in item["blows"]), key=str))
        a, b = {who(x): x for x in sets}, {who(x): x for x in ours[group]}
        named = lambda key: " + ".join(f"{blows[i]['type']}({blows[i]['target']})" if isinstance(i, int) and i < len(blows) else str(i) for i in key)
        for key in sorted(set(a) | set(b), key=str):
            where = f"{note}, {named(key)}"
            report.check(f"reverse: {group}", key in a and key in b, f"{where}: only {'here' if key in b else 'in the other'}")
            if key not in a or key not in b:
                continue
            days = lambda item: sorted((str(blow_id(x, blows)), pick(x, "day")) for x in item["blows"])
            if all(pick(x, "day") is not MISSING for x in a[key]["blows"]):
                x, y = days(a[key]), days(b[key])
                if (x != y and min(d for _, d in x) == min(d for _, d in y) and pick(a[key], "broke") == b[key]["broke"]
                        and difference(pick(a[key], "min_room"), b[key]["min_room"], floor) < 1e-9):
                    report.ties.append(f"{where}: other {x}, here {y}")
                    x = y
                report.value(f"reverse: {group}, days", where, x, y)
            else:
                report.missing(f"reverse: {group}, days")
            report.value(f"reverse: {group}, broke", where, pick(a[key], "broke"), b[key]["broke"])
            report.value(f"reverse: {group}, min_room", where, pick(a[key], "min_room"), b[key]["min_room"], floor)
            report.value(f"reverse: {group}, chance", where, pick(a[key], "chance_per_year", "chance"), b[key]["chance_per_year"], 1e-12)


def compare_frontier(report, note, section, theirs, ours, floor):
    points = pick(theirs, "frontier")
    if points is MISSING:
        return report.missing(section)
    report.check(f"{section}: number of points", len(points) == len(ours["frontier"]),
                 f"{note}: other {[(p.get('cost'), p.get('survival')) for p in points]}, "
                 f"here {[(p['cost'], p['survival']) for p in ours['frontier']]}")
    for i, (a, b) in enumerate(zip(points, ours["frontier"])):
        where = f"{note}, point {i}"
        report.value(f"{section}: cost", where, pick(a, "cost"), b["cost"], floor)
        report.value(f"{section}: survival", where, pick(a, "survival"), b["survival"], 1.0)
        report.value(f"{section}: plan", where, pick(a, "levels", "plan"), b["plan"])
    if pick(theirs, "best") not in (MISSING, None):
        report.value(f"{section}: best", note, pick(theirs["best"], "levels", "plan"), ours["frontier"][-1]["plan"])


def compare_search(report, note, theirs, ours, ev, floor, search):
    points = theirs["frontier"]
    for i, p in enumerate(points):
        where, plan = f"{note}, point {i} {pick(p, 'levels', 'plan')}", tuple(pick(p, "levels", "plan"))
        report.value("protect: cost of its plans", where, p["cost"], ev.cost(plan), floor)
        report.value("protect: survival of its plans", where, p["survival"], ev.survival(plan), 1.0)
        better = [q for q in ours["frontier"] if q["cost"] <= p["cost"] + 1e-9 and q["survival"] > p["survival"] + 1e-12]
        report.check("protect: no better plan for that money", not better,
                     f"{where}: cost {p['cost']}, survival {p['survival']}; here {[(q['plan'], q['cost'], q['survival']) for q in better[-1:]]}")
    same = [list(pick(p, "levels", "plan")) for p in points] == [p["plan"] for p in ours["frontier"]]
    if search:
        report.searches = [n + x for n, x in zip(report.searches, (1, same))]
    else:
        report.check("protect: its frontier is the best at each budget", same, f"{note}: here {[(q['plan'], q['survival']) for q in ours['frontier']]}")


def compare_protect(report, note, case, seed, paths, H, opts, floor, search):
    raw, theirs = pick(case, "protections"), pick(case, "protect")
    if raw is MISSING or theirs is MISSING or theirs is None:
        return report.missing("protect")
    protections = from_data(raw)
    every = pick(case, "exact")
    if every is MISSING:
        every = pick(theirs, "exact")
    company, context, library = case["company"], case.get("context") or {}, case["library"]
    target, budget = case["protect_opts"].get("target"), case["protect_opts"].get("budget")
    ev = Evaluator(company, context, library, protections, paths, seed, H, opts)
    ours = protect(company, context, library, protections, budget=budget, search=search, evaluator=ev)
    compare_search(report, note, theirs, ours, ev, floor, search)
    if every is MISSING or every is None:
        return report.missing("exact")
    ours = exact(company, context, library, protections, paths, seed, target, budget, H, opts)
    compare_frontier(report, note, "exact", every, ours, floor)


def compare_stress(path, say=print, old_cuts=False, search=True):
    cases = [whole_cuts(c) if old_cuts else c for c in load(path)]
    report, errors = Report(), []
    for i, case in enumerate(cases):
        note = f"case {i}"
        try:
            H, opts = options(case)
            seed, paths = opts.pop("seed", 1), opts.pop("paths", 10000)
            case["protect_opts"] = {k: opts.pop(k) for k in ("budget", "target") if k in opts}
            company, context, library = case["company"], case.get("context") or {}, case["library"]
            blows = build_blows(company, context, library)
            floor = float(company["revenue_per_day"]) or 1.0
            Fast(company, H, opts)                           # errors in the input come out here, once
            if case.get("stress") is not None:
                ours = stress(company, context, library, paths, seed, H, opts)
                compare_paths(report, note, case["stress"], ours, blows)
                compare_summary(report, note, case["stress"], ours, blows, floor)
            else:
                report.missing("stress")
            if case.get("why") is not None:
                compare_why(report, note, case["why"], why(company, context, library, paths, seed, H, opts))
            else:
                report.missing("why")
            if case.get("reverse") is not None:
                compare_reverse(report, note, case["reverse"], reverse(company, context, library, H, opts), blows, floor)
            else:
                report.missing("reverse")
            compare_protect(report, note, case, seed, paths, H, opts, floor, search)
        except Exception as error:
            errors.append((i, f"{type(error).__name__}: {error}"))
    say(f"cases: {len(cases)}")
    for section, n in report.compared.items():
        bad = report.bad.get(section, [])
        say(f"{section}: {n} compared, {len(bad)} do not match")
        for text in bad[:5]:
            say("    " + (text if len(text) < 600 else text[:600] + " ..."))
    if report.within_a_step:
        say(f"limits that differ by less than one step of the bisection (max / 2^24), not counted: {len(report.within_a_step)}")
        for text in report.within_a_step[:5]:
            say("    " + text)
    if report.ties:
        say(f"sets with the same worst result from the same start and other gaps between blows, not counted: {len(report.ties)}")
        for text in report.ties[:5]:
            say("    " + text)
    if report.searches[0]:
        say(f"protect: both searches stop at the same plans in {report.searches[1]} of {report.searches[0]} cases")
    if report.absent:
        say("not compared, missing in the file: " + ", ".join(f"{k} ({n})" for k, n in report.absent.items()))
    for i, text in errors[:5]:
        say(f"error in case {i}: {text}")
    return 1 if report.bad or errors or not cases else 0
