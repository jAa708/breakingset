"""Section 5: which blows a company may suffer, and which ones it suffers on path p.

The text does not fix the field names of data/blows.json; the ones read here are these (QUESTIONS.md, B1).

library = {
  "blows": [ { "type": "...", "rate" or "r": yearly rate,
               "size": {"median", "bad", "max"}  or  [median, bad, max],
               "duration": {"median", "bad"}     or  [median, bad],
               "share": typical value or null,
               "regain", "regain_days": only in customer_lost, optional (10.4),
               "travels_with": {"type": s, ...}  or  [ {"type": "...", "s": 0..1} ] } ] }      # this blow pulls those
A bare list of blows is accepted too.
"""
import math

from .rng import u, z
from .simulate import (DAYS_PER_MONTH, InputError, _list, _object, _optional, _share, check_company, check_ids,
                       round_half_up)

# company_context (B2). An unknown name is an error; a missing one takes the typical value of the library.
CONTEXT_SHARE = {"cyberattack": "systems_share", "key_person": "key_person_share", "premises_stop": "premises_share"}
CONTEXT_CHANNELS = "channels"          # [{id, name, share}]

PER_CUSTOMER = ("customer_lost", "customer_late")
PER_SUPPLIER = ("supplier_fails", "input_price")
Z90 = 1.2815515655446004
PAIR = 4096                            # B3: the stream of a pair (a, b) asks for a * 4096 + b


def _values(raw, names, where):
    values = [raw.get(n) for n in names] if isinstance(raw, dict) else list(raw)
    if len(values) != len(names) or any(v is None or not math.isfinite(v) for v in values):
        raise ValueError(f"library, {where}: {names} are needed")
    return [float(v) for v in values]


def _travels(raw):
    if isinstance(raw, dict):
        return [(kind, float(s)) for kind, s in raw.items()]
    return [(p["type"], float(p["s"])) for p in raw or []]


def check_context(context):
    """B2 and 13.5: names, shares from 0 to 1, ids of the channels. None is a context with nothing in it."""
    context = _object({} if context is None else context, "company_context")
    unknown = set(context) - {CONTEXT_CHANNELS, *CONTEXT_SHARE.values()}
    if unknown:
        raise InputError(f"company_context: unknown names {sorted(unknown)}")
    for name in CONTEXT_SHARE.values():
        _share(_optional(context, name, 0.0), f"company_context {name}")
    for channel in check_ids(_list(_optional(context, CONTEXT_CHANNELS, []), "channels"), "channels"):
        _share(channel.get("share"), f"channel {channel['id']} share")
    return context


def check_channels(events, context):
    """13.7: a closed channel has to be one of the context."""
    known = {channel["id"] for channel in check_context(context).get(CONTEXT_CHANNELS) or []}
    for e in events:
        if e["type"] == "channel_closed" and e["target"] not in known:
            raise InputError(f"channel_closed: unknown channel {e['target']!r}")


def build_blows(company, context, library):
    """The list of section 5. The position in the list is the index b of the random numbers."""
    co = check_company(company)
    context = check_context(context)
    blows = []
    for entry in library["blows"] if isinstance(library, dict) else library:
        kind = entry["type"]
        size = [1.0 if kind == "credit_cut" else 0.0] * 3    # missing: the whole line in a credit cut
        if entry.get("size"):
            size = _values(entry["size"], ("median", "bad", "max"), kind + " size")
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
                "typical_share": float(entry.get("share") or 0.0) if kind in CONTEXT_SHARE else None,
                "rate": float(entry["rate"] if "rate" in entry else entry["r"]), "size": size, "duration": duration,
                "travels_with": _travels(entry.get("travels_with")),
                "regain": {k: entry[k] for k in ("regain", "regain_days") if kind == "customer_lost" and entry.get(k) is not None},
            })
    return blows


def with_context(blows, context, known_channels=None):
    """The same blows, same indices, with the shares of another context (P2: a protection never removes a blow). A channel
    that only one of the two contexts knows is an error (section 9)."""
    context = check_context(context)
    channels = {ch["id"]: float(ch["share"]) for ch in context.get(CONTEXT_CHANNELS) or []}
    unknown = set(channels) - set(known_channels) if known_channels is not None else set()
    unknown |= {b["target"] for b in blows if b["type"] == "channel_closed"} - set(channels)
    if unknown:
        raise InputError(f"company_context: unknown channels {sorted(unknown, key=str)}")
    out = []
    for b in blows:
        share = b["share"]
        if b["type"] in CONTEXT_SHARE:
            given = context.get(CONTEXT_SHARE[b["type"]])
            share = b["typical_share"] if given is None else float(given)
        elif b["type"] == "channel_closed":
            share = channels[b["target"]]
        out.append(dict(b, share=share))
    return out


def pulls(a, b):
    """Chances s with which blow a pulls blow b, in the order of the library."""
    if a["index"] == b["index"]:
        return []
    if a["type"] in PER_CUSTOMER and b["type"] in PER_CUSTOMER and a["target"] != b["target"]:
        return []                                            # B7: only customer with customer needs the same target
    return [s for kind, s in a["travels_with"] if kind == b["type"]]


def quantile(median, bad, maximum, z_value):
    if median <= 0.0:
        return 0.0                                           # B4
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
    """13.4: the event takes the index of its blow, so that a search may try the blows in any order."""
    return {"type": blow["type"], "target": blow["target"], "day": day, "size": size, "duration": duration,
            "share": blow["share"], "index": blow["index"], "blow_index": blow["index"], **blow.get("regain", {})}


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
                if u(seed, path, 4, a * PAIR + i) < s:       # B5: also those that were not going to happen
                    day[i] = min(day[i], day[a] + 1 + math.floor(90 * u(seed, path, 5, a * PAIR + i)))
    done.sort(key=lambda i: (day[i], i))
    return [event_of(by_index[i], day[i], size_at(by_index[i], z(u(seed, path, 2, i))),
                     duration_at(by_index[i], z(u(seed, path, 3, i)))) for i in done]


SALES_SD = 0.10


def sales_path(seed, path, H=365, sd=SALES_SD):
    """The temporary sales model of section 5. B6: sd^2 / 2 stays out of the recursion."""
    months = math.ceil(H / DAYS_PER_MONTH)
    out = []
    s = 0.0
    for m in range(months):
        shock = sd * z(u(seed, path, 6, m))
        s = shock * 0.6 if m == 0 else 0.75 * s + shock * 0.66
        out.append(math.exp(s - sd * sd / 2))
    return out
