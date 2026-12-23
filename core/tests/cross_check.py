"""Sends six companies with the real blows and six protections through the independent Python engine (engine-check) and compares `reverse` and `protect`
with the TypeScript engine, and then years of the six examples as core ran them, day by day. python -X utf8 core/tests/cross_check.py FILE  (FILE: written by core/tools/cross_export.ts). Exit code 0 = they agree."""
import copy, json, os, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "engine-check")); sys.dont_write_bytecode = True
from engine_check.protect import Evaluator, protect
from engine_check.reverse import reverse
from engine_check.simulate import simulate


def change(value, op, by): return by if op == "set" else value + by if op == "add" else value * by


def level(raw):
    """The TypeScript changes, as the three functions that the Python program expects."""
    def on(root):
        steps = [c for c in raw["changes"] if c["path"].startswith(root + ".")]
        def apply(thing):
            thing = copy.deepcopy(thing)
            for c in steps:
                keys = [int(k) if k.isdigit() else k for k in c["path"].split(".")[1:]]; at = thing
                for k in keys[:-1]: at = at[k]
                at[keys[-1]] = change(at.get(keys[-1]) if isinstance(at, dict) else at[keys[-1]], c["op"], c["value"])
            return thing
        return apply if steps else None
    def blows(rows):
        rows = [dict(b, size=list(b["size"]), duration=list(b["duration"])) for b in rows]
        for c in raw["changes"]:
            if not c["path"].startswith("blows."): continue
            _, kind, field, *more = c["path"].split(".")
            for b in rows:
                if b["type"] != kind: continue
                if field == "r": b["rate"] = change(b["rate"], c["op"], c["value"])
                else: i = ["median", "bad", "max"].index(more[0]); b[field][i] = change(b[field][i], c["op"], c["value"])
        return rows
    return {"cost": raw["cost"], "one_off": raw.get("one_off", 0.0), "company": on("company"), "context": on("context"), "blows": blows}


def close(a, b): return a == b if a is None or b is None else abs(a - b) <= 1e-6 * max(1.0, abs(a), abs(b))
def same(a, b): return a["broke"] == b["broke"] and close(a["min_room"], b["min_room"])


def groups_differ(co, mine, theirs):
    """Same sets of blows, same day and same room. Two start days can tie to the last digits and each program keep one: then this program runs
    the days that the other chose, and has to get the same result. Returns what differs and how many ties there were."""
    a, b = ({tuple(sorted(x["index"] for x in g["blows"])): g for g in mine}, {tuple(sorted(g["indices"])): g for g in theirs})
    bad, ties = [str(k) for k in set(a) ^ set(b)], 0
    for k in set(a) & set(b):
        if not same(a[k], b[k]): bad.append(str(k)); continue
        if sorted((x["index"], x["day"]) for x in a[k]["blows"]) == sorted(zip(b[k]["indices"], (e["day"] for e in b[k]["events"]))): continue
        ties += 1
        if not same(simulate(co, b[k]["events"], [1.0] * 12, 365), b[k]): bad.append(f"{k} run again")
    return bad, ties


wrong = 0; worst = 0.0; ties = 0; t0 = time.time()
data = json.load(open(sys.argv[1], encoding="utf8"))
for case in data["companies"]:
    co, ctx, lib = case["company"], case["context"], case["library"]
    r, ts, bad = reverse(co, ctx, lib), case["reverse"], []
    if not close(r["without_blows"]["min_room"], ts["baseline"]["min_room"]) or r["without_blows"]["broke"] != ts["baseline"]["broke"]: bad.append("baseline")
    for a, b in zip(r["alone"], ts["alone"], strict=True):
        e = b["event"]; name = f"alone {e['type']} {e['target']}"
        if (a["index"], a["type"], a["target"]) != (b["index"], e["type"], e["target"]) or not same(a, b) or not close(a["chance_per_year"], b["chance"]): bad.append(name)
        elif a["start"] != e["day"]:
            ties += 1
            if not same(simulate(co, [e], [1.0] * 12, 365), b): bad.append(name + " run again")
    for kind in ("pairs", "triples"):
        d, t = groups_differ(co, r[kind], ts[kind]); ties += t; bad += [f"{kind} {x}" for x in d]
    groups = [{"id": p["id"], "levels": [level(l) for l in p["levels"]]} for p in case["protections"]]
    ev = Evaluator(co, ctx, lib, groups, case["paths"], case["seed"])
    for plan in case["protect"]["frontier"]:                       # the same plan has to give the same years and the same price
        if abs(ev.survival(plan["levels"]) - plan["survival"]) > 1e-12 or not close(ev.cost(tuple(plan["levels"])), plan["cost"]): bad.append(f"plan {plan['levels']}: {ev.survival(plan['levels'])} / {plan['survival']}")
    mine = protect(co, ctx, lib, groups, case["paths"], case["seed"])["frontier"]
    for plan in case["protect"]["frontier"]:                       # and neither search may find something clearly better for the same money
        best = max(m["survival"] for m in mine if m["cost"] <= plan["cost"] + 1e-9); worst = max(worst, abs(best - plan["survival"]))
    wrong += len(bad)
    print(f"{co['name']}: {len(ts['alone'])} blows, {len(ts['pairs'])} pairs, {len(ts['triples'])} triples, {len(case['protect']['frontier'])} plans · {'agree' if not bad else 'DIFFERENT: ' + '; '.join(bad[:6])}", flush=True)
far = 0.0
for y in data["years"]:                                            # each year exactly as core sent it to its engine
    r = simulate(y["company"], y["events"], y["sales_path"], 365, {"keep_going": True, "payroll_cut_on": lambda t, v=y["payroll_cut"]: v}); bad = []
    for k in ("broke", "reacted", "recovered"):
        if r[k] != y[k]: bad.append(f"{k} {r[k]} / {y[k]}")
    if not close(r["payroll_cut"], y["payroll_cut"]): bad.append(f"payroll_cut {r['payroll_cut']} / {y['payroll_cut']}")
    for k in ("cash", "drawn", "limit"):
        d = max(abs(a - b) / max(1.0, abs(a), abs(b)) for a, b in zip(r[k], y[k], strict=True)); far = max(far, d)
        if d > 1e-6: bad.append(f"{k} {d:.2e}")
    if bad: wrong += 1; print("DIFFERENT", y["name"], *bad)
print(f"{len(data['years'])} years of the examples as core ran them, {sum(y['broke'] is not None for y in data['years'])} of them out of cash: largest relative gap of a daily balance {far:.1e}")
far = 0.0
for y in data["cells"]:                                            # cells of the grid of dates, as core sent them
    r = simulate(y["company"], y["events"], [1.0] * 12, 365, {"keep_going": True, "payroll_cut_on": lambda t, v=y["payroll_cut"]: v, "protection_yearly": y["yearly"], "protection_one_off": y["one_off"]})
    d = max(abs(a - b) / max(1.0, abs(a), abs(b)) for a, b in zip(r["cash"], y["cash"], strict=True)); far = max(far, d)
    if r["broke"] != y["broke"] or not close(r["min_room"], y["min_room"]) or d > 1e-6: wrong += 1; print("DIFFERENT", y["name"], r["broke"], y["broke"])
print(f"{len(data['cells'])} cells of the grid of dates, {sum(y['broke'] is not None for y in data['cells'])} of them out of cash: largest relative gap of a daily balance {far:.1e}")
for p in data["pairs"]:                                            # a whole pair: this program goes through the 1,369 cells and chooses the worst by itself
    best = None; order = sorted(p["all"], key=lambda c: (min(c["days"]), abs(c["days"][0] - c["days"][1]), 0 if c["days"][0] <= c["days"][1] else 1))
    for c in order:
        r = simulate(p["company"], c["events"], [1.0] * 12, 365, {"payroll_cut_on": lambda t, v=c["payroll_cut"]: v, "protection_yearly": p["yearly"], "protection_one_off": p["one_off"]}); b, room = r["broke"] if r["broke"] is not None else 999, r["min_room"]
        if best is None or b < best[0] or (b == best[0] and room < best[1] - 1e-9 * max(abs(best[1]), p["revenue"])): best = (b, room, c["days"])
    w = p["worst"]; ok = best[0] == (w["broke"] if w["broke"] is not None else 999) and close(best[1], w["min_room"]) and best[2] == w["days"]
    if not ok: wrong += 1
    print(f"{p['name']}: {'the same worst dates' if ok else 'DIFFERENT'} {best[2]} / {w['days']}")
print(f"{'All agree' if not wrong else str(wrong) + ' differences'}. {ties} ties between start days, run again and equal. Largest gap between the two searches for the same money: {worst * 100:.1f} points of years. {time.time() - t0:.0f} s")
sys.exit(1 if wrong else 0)
