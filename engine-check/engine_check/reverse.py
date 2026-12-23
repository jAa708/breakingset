"""Section 6: the search for what breaks the company, with no randomness."""
import math
from itertools import combinations, product

from .blows import build_blows, duration_at, event_of, pulls
from .fast import Fast
from .stress import ones

ALONE_STARTS = tuple(range(0, 331, 30))
FIRST_STARTS = tuple(range(0, 301, 60))
GAPS = (0, 30, 60, 90)
# V3: types whose effect does not depend on `size`: a smallest size has no meaning.
NO_SIZE = ("supplier_fails", "channel_closed")


def worst(tries, revenue_per_day):
    """V1, V2 and 13.8. `tries` = (first day, plan, result), in the order in which they are tried: earliest start, then
    smallest gaps. One takes the place of the best so far if it breaks before, or if it breaks on the same day (or neither
    breaks) and leaves a room that is lower by more than rounding. So of two equal ones the first stays."""
    day = lambda x: math.inf if x[2]["broke"] is None else x[2]["broke"]
    best = tries[0]
    for x in tries[1:]:
        room = best[2]["min_room"]
        lower = x[2]["min_room"] < room - 1e-9 * max(abs(room), revenue_per_day)
        if day(x) < day(best) or (day(x) == day(best) and lower):
            best = x
    return best


def bad_event(blow, day, size=None):
    median, bad, maximum = blow["size"]
    return event_of(blow, day, min(maximum, bad) if size is None else size,
                    max(1, math.floor(blow["duration"][1] + 0.5)))


def chance(blow):
    return 1.0 - math.exp(-blow["rate"])


def pull(a, b):
    """s_ab. If the library names the pair twice, the largest one is what the test u < s amounts to."""
    return max(pulls(a, b), default=0.0)


def pair_chance(a, b):
    pa, pb = chance(a), chance(b)
    return min(pa, pb, pa * pb + pa * pull(a, b) * (1 - pb) + pb * pull(b, a) * (1 - pa))


def triple_chance(a, b, c):
    """V5: product of the three, times the correction of each pair, capped by the smallest pair."""
    singles = [chance(x) for x in (a, b, c)]
    if min(singles) <= 0:
        return 0.0
    value = singles[0] * singles[1] * singles[2]
    pairs = []
    for x, y in ((a, b), (a, c), (b, c)):
        p = pair_chance(x, y)
        pairs.append(p)
        value *= p / (chance(x) * chance(y))
    return min([value] + pairs)


def late_in_advance(company, blow):
    """10.2: who pays in advance is never late, so no size of that blow has any effect."""
    return blow["type"] == "customer_late" and any(
        c["id"] == blow["target"] and c["pays_in_days"] < 0 for c in company["customers"])


def smallest_size(engine, blow, start):
    """Bisection of 24 steps (section 9): between 0 and the bad size if that one breaks it, between the bad size and max if
    only max does. None if not even max breaks it; 0 if it breaks with size 0 (V3)."""
    if blow["type"] in NO_SIZE or late_in_advance(engine.co, blow):
        return None

    def breaks(size):
        return engine.run([bad_event(blow, start, size)], ones(engine.H))["broke"] is not None

    bad, high = min(blow["size"][1], blow["size"][2]), blow["size"][2]
    if breaks(bad):
        low, high = 0.0, bad
        if breaks(low):
            return 0.0
    elif breaks(high):
        low = bad
    else:
        return None
    for _ in range(24):
        middle = (low + high) / 2
        if breaks(middle):
            high = middle
        else:
            low = middle
    return high


def limit_of(engine, blow, worst_start):
    """13.8: on the worst start; if not even the largest size breaks it there, on the first of the others where it does."""
    for start in [worst_start] + [s for s in ALONE_STARTS if s != worst_start]:
        size = smallest_size(engine, blow, start)
        if size is not None:
            return size
    return None


def reverse(company, context, library, H=365, opts=None, blows=None, triples_among=12):
    blows = build_blows(company, context, library) if blows is None else blows
    engine = Fast(company, H, opts)
    sales = ones(H)
    revenue = engine.co["revenue_per_day"]

    def run(events):
        return engine.run(events, sales)

    without = run([])
    alone = []
    for b in blows:
        start, _, r = worst([(start, None, run([bad_event(b, start)])) for start in ALONE_STARTS], revenue)
        alone.append({
            "index": b["index"], "type": b["type"], "target": b["target"], "start": start,
            "broke": r["broke"], "min_cash": r["min_cash"], "min_room": r["min_room"],
            "days_it_lasts": None if r["broke"] is None else r["broke"] - start,
            "limit": limit_of(engine, b, start), "chance_per_year": chance(b),
        })

    survives = [b for b, a in zip(blows, alone) if a["broke"] is None]
    lowest = {a["index"]: a["min_room"] for a in alone}

    def on(plan):                                            # in order of (day, index), like the events of a path
        return run([bad_event(b, day) for b, day in sorted(plan, key=lambda x: (x[1], x[0]["index"])) if day < H])

    def worst_of(plans):
        """plans = lists of (blow, day). The worst lethal one, or None. A plan where fewer blows already break the company
        on those same days does not count: every lethal set is minimal."""
        lethal = []
        for plan in plans:
            r = on(plan)
            if r["broke"] is not None and all(on([x for x in plan if x is not out])["broke"] is None for out in plan):
                lethal.append((plan[0][1], plan, r))
        return worst(lethal, revenue) if lethal else None

    pairs, lethal_pairs = [], set()
    if without["broke"] is None:                             # V6: otherwise nothing is minimal
        for a, b in combinations(survives, 2):
            plans = [[(x, start), (y, start + gap)] for start in FIRST_STARTS for gap in GAPS
                     for x, y in ((a, b), (b, a)) if not (gap == 0 and x is b)]
            found = worst_of(plans)
            if found:
                lethal_pairs.add((a["index"], b["index"]))
                pairs.append(described(found, pair_chance(a, b)))

    triples = []
    if without["broke"] is None:
        few = sorted(survives, key=lambda b: (lowest[b["index"]], b["index"]))[:triples_among]
        few.sort(key=lambda b: b["index"])
        for trio in combinations(few, 3):
            if any((x["index"], y["index"]) in lethal_pairs for x, y in combinations(trio, 2)):
                continue
            plans, seen = [], set()
            for start, g1, g2 in product(FIRST_STARTS, GAPS, GAPS):
                for first in trio:                           # V4: both others 0 to 90 days after the first
                    y, w = [b for b in trio if b is not first]
                    days = {first["index"]: start, y["index"]: start + g1, w["index"]: start + g2}
                    key = tuple(sorted(days.items()))
                    if key not in seen:
                        seen.add(key)
                        plans.append([(first, start), (y, start + g1), (w, start + g2)])
            found = worst_of(plans)
            if found:
                triples.append(described(found, triple_chance(*trio)))

    order = lambda x: (-x["chance_per_year"], [b["index"] for b in x["blows"]])
    return {"without_blows": {"broke": without["broke"], "min_cash": without["min_cash"], "min_room": without["min_room"]},
            "alone": alone, "pairs": sorted(pairs, key=order), "triples": sorted(triples, key=order)}


def described(found, chance_per_year):
    _, plan, r = found
    plan = sorted(plan, key=lambda x: (x[1], x[0]["index"]))
    return {"blows": [{"index": b["index"], "type": b["type"], "target": b["target"], "day": day} for b, day in plan],
            "broke": r["broke"], "min_cash": r["min_cash"], "min_room": r["min_room"],
            "days_it_lasts": r["broke"] - plan[0][1],
            "chance_per_year": chance_per_year}
