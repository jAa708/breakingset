"""New companies for both engines, and what each one makes of them. The other engine is only called, never read.

  python -X utf8 against.py --cases 500 --seed 101     companies of version 1.4, one future each, day by day
  python -X utf8 against.py --odd 2000 --seed 101      companies with one field at or past its limit: both accept or both refuse
  python -X utf8 against.py --whole 6 --seed 101       200 random years of each company, their causes and the worst cases
      --folder DIR     where the files stay (they are deleted if it is not given)

A third of the companies have everything of section 13 at once: owner_keeps, two credit cuts, several events on the same day
with blow_index and the list shuffled, and a cut of the wages decided on the day. The rest have some of it. The report also
says how many results each of these moves, so that the agreement is not the agreement of what never happens. Needs node.
"""
import argparse
import copy
import json
import os
import random
import subprocess
import sys
import tempfile

from engine_check.compare import TOLERANCE, compare, compare_case, compare_stress, load, refusal
from engine_check.fast import Fast
from tests.helpers import CONTEXT, LIBRARY, add_extras, add_v14, event, random_case, random_company, random_events

HERE = os.path.dirname(os.path.abspath(__file__))


def make_case(seed):
    company, events, path = random_case(seed, hard=seed % 2 == 0)
    rng = random.Random(f"v14 {seed}")
    opts = {"H": rng.choice([365, 365, 365, 365, 450, 200, 95]), "grace_days": rng.choice([10, 10, 3, 20]),
            "keep_going": rng.random() < 0.5}
    if rng.random() < 0.6:                                   # section 10
        opts = dict(add_extras(rng, company, events), H=opts["H"])
    events, table, put = add_v14(rng, company, events, opts["H"], everything=seed % 3 == 0)
    path = path + [rng.uniform(0.6, 1.4) for _ in range(3)]
    case = {"company": company, "events": events, "sales_path": path, "opts": opts, "put": put}
    if table:
        case["payroll_cut_by_day"] = table
    return case


def moved(case):
    """What of section 13 changes the cash of this case: the names of `put` that do."""
    H, floor = case["opts"]["H"], case["company"]["revenue_per_day"]
    opts = {k: v for k, v in case["opts"].items() if k != "H"}

    def cash(company=case["company"], events=case["events"], table=case.get("payroll_cut_by_day")):
        engine = Fast(company, H, dict(opts, payroll_cut_on=table and table.__getitem__))
        return engine.run(events, case["sales_path"])["cash"]

    normal, out = cash(), []
    without = {
        "owner_keeps": lambda: cash(company={k: v for k, v in case["company"].items() if k != "owner_keeps"}),
        "two credit cuts": lambda: cash(events=[e for e in case["events"] if e["type"] != "credit_cut"]),
        "same day": lambda: cash(events=[dict(e, blow_index=300 - e.get("blow_index", 0)) for e in case["events"]]),
        "payroll_cut_on": lambda: cash(table=None),
    }
    for name in case["put"]:
        other = without[name]()
        if any((a == a) != (b == b) or abs(a - b) > TOLERANCE * max(abs(a), floor) for a, b in zip(normal, other)):
            out.append(name)
    return out


def whole_case(seed):
    """A company and a library for many years. The covers of the two insured stops differ, so their order counts (13.4)."""
    rng = random.Random(f"whole {seed}")
    company = random_company(rng)
    company["cash"] *= 0.4
    opts = add_extras(rng, company, [])
    company["insurance"].update(interruption_cover=rng.choice([0, 0.6, 1]),
                                cyber_interruption_cover=rng.choice([0.2, 0.5, 0.9]))
    owner = company["owner_month"]
    company["owner_keeps"] = [owner * rng.choice([0, 0.5, 1]) for _ in range(rng.randint(0, 12))]
    library = []
    for blow in LIBRARY["blows"]:
        (median, bad, most), (usual, long) = blow["size"], blow["duration"]
        entry = {"type": blow["type"], "r": blow["rate"] * rng.uniform(1, 5), "size": {"median": median, "bad": bad, "max": most},
                 "duration": {"median": usual, "bad": long}, "share": blow.get("share", 0),
                 "travels_with": {x["type"]: x["s"] for x in blow.get("travels_with", [])}}
        if blow["type"] == "customer_lost":
            entry.update(regain=rng.random(), regain_days=rng.choice([20, 90, 365]))
        if blow["type"] in ("cyberattack", "premises_stop"):
            entry["travels_with"]["premises_stop" if blow["type"] == "cyberattack" else "cyberattack"] = 0.5
        library.append(entry)
    return {"company": company, "context": CONTEXT, "library": library,
            "opts": {"H": 365, "grace_days": opts["grace_days"], "keep_going": opts["keep_going"], "paths": 200, "seed": seed}}


# ---------------------------------------------------------------- one field at or past its limit

NUMBERS = [None, -1, -1e-9, 0, 0.5, 1, 1 + 1e-12, 1.5, 2, 1e15, 1.0000000000000002e15, 1e16, float("inf"), "1", "", True, [], {}]
DAYS = [None, -1, 0, 0.5, 1, 180, 181, -180, -181, 364, 365, 366, 400, float("inf"), "1", False, []]
IDS = [None, "", " ", "x", 5, True, []]
LISTS = [None, [], {}, "x", 3]
AS_DAYS = {"start_day", "pays_in_days", "paid_in_days", "buffer_days", "replace_days", "stock_days", "months_left", "lag_days",
           "notice_days", "interruption_wait_days", "credit_wait_days", "day", "duration", "regain_days", "blow_index", "grace_days"}


def fields_of(value, way=()):
    """Every place inside a case, from the outside in."""
    if len(way) > 1:
        yield way
    if isinstance(value, dict):
        for key in value:
            yield from fields_of(value[key], way + (key,))
    if isinstance(value, list):
        for i in range(len(value)):
            yield from fields_of(value[i], way + (i,))


def odd_case(seed):
    """A company that both accept, and then one or two places changed."""
    rng = random.Random(f"odd {seed}")
    company = random_company(rng)
    company["loans"] = company["loans"] or [{"id": "l0", "balance": 1, "payment_month": 1, "months_left": 3}]
    company["loans"].append(dict(company["loans"][0], id="again"))
    events = random_events(rng, company)
    events.append(event(rng.choice(["cyberattack", "lawsuit", "demand_fall", "credit_cut"]), rng.randint(0, 400), size=0.5))
    opts = add_extras(rng, company, events)
    company["scheduled"].append({"day": 5, "amount": 1})
    company["owner_keeps"] = [0, company["owner_month"], company["owner_month"] / 2]
    for i, e in enumerate(events):
        e["blow_index"] = i
    context = {"systems_share": 0.3, "key_person_share": 1, "premises_share": 0,
               "channels": [{"id": "shop", "name": "Shop", "share": 0.6}, {"id": "web", "name": "Web", "share": 0.4}]}
    case = {"company": company, "events": events, "sales_path": [1] * 12, "opts": opts, "context": context, "changed": []}
    names = {"name", "sector", "currency", "crowd", "keep_going"}
    for _ in range(rng.choice([1, 1, 1, 2])):
        ways = [w for w in fields_of({k: case[k] for k in ("company", "events", "opts", "context")}) if w[-1] not in names]
        way = rng.choice(ways)
        parent = case
        for step in way[:-1]:
            parent = parent[step]
        last, old = way[-1], parent[way[-1]]
        what = rng.random()
        if isinstance(parent, dict) and what < 0.12:
            del parent[last]
            case["changed"].append([list(way), "gone"])
            continue
        if last == "id" or last == "target":
            lists = [company.get(name) for name in ("customers", "suppliers", "loans")]
            siblings = [x["id"] for items in lists if isinstance(items, list) for x in items if isinstance(x, dict) and "id" in x]
            new = rng.choice(IDS + siblings[:6])
        elif last == "type":
            new = rng.choice(["customer_lost", "supplier_fails", "input_price", "lawsuit", "nothing", None, 3])
        elif isinstance(old, (list, dict)):
            new = rng.choice(LISTS + [old * 5] * 2) if isinstance(old, list) else rng.choice(LISTS)
        elif way[-2] == "owner_keeps":
            new = rng.choice([None, company["owner_month"], company["owner_month"] * (1 + 1e-12) + 1e-9, -1, "1", float("inf"), 0])
        else:
            new = rng.choice(DAYS if last in AS_DAYS else NUMBERS)
        parent[last] = copy.deepcopy(new)
        case["changed"].append([list(way), new])
    return case


# ---------------------------------------------------------------- both engines

def write(cases, path):
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(cases).replace("Infinity", "1e999"))        # that both languages read


def other_engine(cases, folder, name):
    """The cases with what the other engine makes of them, and the file where they are."""
    source, target = os.path.join(folder, f"{name}_cases.json"), os.path.join(folder, f"{name}.json")
    write(cases, source)
    hidden = {"creationflags": subprocess.CREATE_NO_WINDOW} if os.name == "nt" else {}
    subprocess.run(["node", os.path.join(HERE, "other_engine.mjs"), source, target], check=True, **hidden)
    both = [dict(case, **its) for case, its in zip(load(source), load(target))]
    write(both, target)
    return both, target


def new_companies(first, how_many, folder):
    """Seeds first x 100,000 and the ones that follow."""
    cases, target = other_engine([make_case(first * 100000 + i) for i in range(how_many)], folder, f"new_{first}")
    print(f"seed {first}")
    refused = [(i, c["error"]) for i, c in enumerate(cases) if "error" in c]
    for i, text in refused[:5]:
        print(f"  case {i} refused by the other engine: {text}")
    code = 1 if refused else compare(target)
    counts, moves = {}, {}
    for case in cases:
        for name in case["put"]:
            counts[name] = counts.get(name, 0) + 1
        for name in moved(case):
            moves[name] = moves.get(name, 0) + 1
    print("with everything of section 13: " + str(sum(len(c["put"]) == 4 for c in cases)) + "; "
          + ", ".join(f"{name}: {counts[name]} (moves the cash of {moves.get(name, 0)})" for name in sorted(counts)))
    return code


def odd_companies(first, how_many, folder):
    cases, _ = other_engine([odd_case(first * 100000 + i) for i in range(how_many)], folder, f"odd_{first}")
    both, neither, unclear, wrong, largest = 0, 0, 0, [], 0.0
    for i, case in enumerate(cases):
        try:
            ours = refusal(case)
        except Exception as error:
            wrong.append(f"case {i} {case['changed']}: this engine stops with {type(error).__name__}: {error}")
            continue
        theirs = case.get("error")
        if (ours is None) != (theirs is None):
            wrong.append(f"case {i} {case['changed']}: " + (f"only the other refuses it: {theirs}" if ours is None else
                                                            f"only this one refuses it: {ours}"))
        elif ours is None:
            both += 1
            found, top, _, _ = compare_case(case)
            largest = max(largest, top)
            if found:
                wrong.append(f"case {i} {case['changed']}: accepted by both, but {found[0]}")
        else:
            neither += 1
            unclear += any(words in theirs for words in ("Cannot ", "is not iterable", "is not a function"))
    print(f"seed {first}: accepted by both {both} (largest relative difference {largest:.3e}), refused by both {neither} "
          f"({unclear} of them there with a message of the language, not of the engine), different {len(wrong)}")
    for text in wrong:
        print("  " + text)
    return 1 if wrong or not both or not neither else 0


def whole_results(first, how_many, folder):
    cases, target = other_engine([whole_case(first * 100000 + i) for i in range(how_many)], folder, f"whole_{first}")
    refused = [(i, c["error"]) for i, c in enumerate(cases) if "error" in c]
    print(f"seed {first}" + "".join(f"\n  case {i} refused by the other engine: {text}" for i, text in refused))
    return 1 if refused else compare_stress(target)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cases", type=int, default=0)
    parser.add_argument("--odd", type=int, default=0)
    parser.add_argument("--whole", type=int, default=0)
    parser.add_argument("--seed", type=int, default=101)
    parser.add_argument("--folder")
    args = parser.parse_args(argv)
    if not args.cases and not args.odd and not args.whole:
        parser.error("give --cases N, --odd N or --whole N")
    with tempfile.TemporaryDirectory() as temporary:
        folder = args.folder or temporary
        os.makedirs(folder, exist_ok=True)
        code = 0
        if args.cases:
            code = max(code, new_companies(args.seed, args.cases, folder))
        if args.odd:
            code = max(code, odd_companies(args.seed, args.odd, folder))
        if args.whole:
            code = max(code, whole_results(args.seed, args.whole, folder))
    return code


if __name__ == "__main__":
    sys.exit(main())
