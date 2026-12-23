"""Section 5: which blows a company may suffer, and which ones it suffers on path p.

The text does not fix the field names of data/blows.json nor of company_context. The ones read here
are declared in the two blocks below, so that a change is one line (QUESTIONS.md, B1 and B2).

library = {
  "blows": [ { "type": "...", "rate": yearly rate,
               "size": {"median", "bad", "max"}  or  [median, bad, max],
               "duration": {"median", "bad"}     or  [median, bad],
               "share": typical value or null,
               "travels_with": [ {"type": "...", "s": 0..1} ] } ] }        # this blow pulls those
"""
import math

from .rng import u, z
from .simulate import DAYS_PER_MONTH, check_company, round_half_up

# company_context: where the share of sales that depends on something is written.
CONTEXT_SHARE = {"cyberattack": "systems_share", "key_person": "key_person_share", "premises_stop": "premises_share"}
CONTEXT_CHANNELS = "channels"          # [{id, name, share}]

PER_CUSTOMER = ("customer_lost", "customer_late")
PER_SUPPLIER = ("supplier_fails", "input_price")
Z90 = 1.2815515655446004


def _values(raw, names, where):
    values = [raw.get(n) for n in names] if isinstance(raw, dict) else list(raw)
    if len(values) != len(names) or any(v is None or not math.isfinite(v) for v in values):
        raise ValueError(f"library, {where}: {names} are needed")
    return [float(v) for v in values]


def build_blows(company, context, library):
    """The list of section 5. The position in the list is the index b of the random numbers."""
    co = check_company(company)
    context = context or {}
    blows = []
    for entry in library["blows"]:
        kind = entry["type"]
        size = _values(entry["size"], ("median", "bad", "max"), kind + " size") if entry.get("size") else [0.0, 0.0, 0.0]
        duration = _values(entry["duration"], ("median", "bad"), kind + " duration") if entry.get("duration") else [1.0, 1.0]
        targets = []                                         # (id, share)
        if kind in PER_CUSTOMER:
            targets = [(c["id"], 0.0) for c in co["customers"] if not c["crowd"] and c["share"] >= 0.05]
        elif kind in PER_SUPPLIER:
            targets = [(s["id"], 0.0) for s in co["suppliers"]
                       if s["cost_rate"] >= 0.05 or s["stops_share"] >= 0.1]
        elif kind == "channel_closed":
            targets = [(ch["id"], float(ch["share"])) for ch in context.get(CONTEXT_CHANNELS) or []
                       if ch["share"] >= 0.1]
        elif kind in CONTEXT_SHARE:
            share = context.get(CONTEXT_SHARE[kind])
            targets = [(None, float(entry.get("share") or 0.0) if share is None else float(share))]
        else:
            targets = [(None, 0.0)]
        for target, share in targets:
            blows.append({
                "index": len(blows), "type": kind, "target": target, "share": share,
                "rate": float(entry["rate"]), "size": size, "duration": duration,
                "travels_with": [(p["type"], float(p["s"])) for p in entry.get("travels_with") or []],
            })
    return blows


def pulls(a, b):
    """Chances s with which blow a pulls blow b, in the order of the library."""
    if a["index"] == b["index"]:
        return []
    if a["type"] in PER_CUSTOMER and b["type"] in PER_CUSTOMER and a["target"] != b["target"]:
        return []                                            # for customers, only the same target
    return [s for kind, s in a["travels_with"] if kind == b["type"]]


def quantile(median, bad, maximum, z_value):
    if median <= 0.0:
        return 0.0                                           # ln(bad / 0) does not exist (B4)
    return min(maximum, median * math.exp(z_value * math.log(bad / median) / Z90))


def size_at(blow, z_value):
    return quantile(*blow["size"], z_value)


def duration_at(blow, z_value):
    median, bad = blow["duration"]
    return max(1, round_half_up(quantile(median, bad, math.inf, z_value)))


def first_day(uniform, rate):
    if rate <= 0.0:
        return math.inf
    return math.floor(-math.log(1.0 - uniform) / rate * 365)


def event_of(blow, day, size, duration):
    return {"type": blow["type"], "target": blow["target"], "day": day, "size": size,
            "duration": duration, "share": blow["share"], "index": blow["index"]}


def path_events(blows, seed, path, H=365):
    """The events of path p, in order of (day, index)."""
    day = {b["index"]: first_day(u(seed, path, 1, b["index"]), b["rate"]) for b in blows}
    by_index = {b["index"]: b for b in blows}
    done = []
    pending = set(by_index)
    while True:
        happening = sorted((day[i], i) for i in pending if day[i] < H)        # re-sorted every time
        if not happening:
            break
        a = happening[0][1]
        pending.discard(a)
        done.append(a)
        for b in blows:
            i = b["index"]
            if i not in pending or not day[i] > day[a]:
                continue
            for s in pulls(by_index[a], b):
                if u(seed, path, 4, a * 64 + i) < s:
                    day[i] = min(day[i], day[a] + 1 + math.floor(90 * u(seed, path, 5, a * 64 + i)))
    done.sort(key=lambda i: (day[i], i))
    return [event_of(by_index[i], day[i], size_at(by_index[i], z(u(seed, path, 2, i))),
                     duration_at(by_index[i], z(u(seed, path, 3, i)))) for i in done]


SALES_SD = 0.10


def sales_path(seed, path, H=365, sd=SALES_SD):
    """The temporary sales model of section 5. The correction sd^2 / 2 is taken once per month (B6)."""
    months = math.ceil(H / DAYS_PER_MONTH)
    out = []
    s = 0.0
    for m in range(months):
        shock = sd * z(u(seed, path, 6, m))
        s = shock * 0.6 if m == 0 else 0.75 * s + shock * 0.66
        out.append(math.exp(s - sd * sd / 2))
    return out
