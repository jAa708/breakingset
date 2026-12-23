"""Sections 6, 9 and 11: the cheapest protection.

protections = [ { "id": "...", "levels": [ { "name", "cost": per year, "one_off": paid once (optional),
                  "company": f(company) -> company, "context": f(context) -> context, "blows": f(blows) -> blows } ] } ]
The three functions are optional. A plan takes one level, or none, of each protection.
P4: every `company` and `context` change first, then every `blows` change.
P2: the list of blows is the one with no protection, with its indices. A protection may change rate, size, duration or
share of a blow, but never take it out of the list.
"""
import copy
import math
from itertools import combinations, product

from .blows import build_blows, path_events, sales_path, with_context
from .fast import Fast
from .simulate import InputError

MOST_PLANS = 4096


def _apply(root, path, op, value):
    """One change: `path` goes by names, and by id inside a list (company.customers.big.share). Returns nothing."""
    *way, last = path
    for name in way:
        if isinstance(root, list):
            root = next((x for x in root if x["id"] == name), None)
        else:
            root = root.get(name)
        if root is None:
            raise InputError(f"a protection changes something that is not there: {'.'.join(path)}")
    old = root.get(last)
    if op == "set":
        root[last] = value
    elif op not in ("add", "multiply"):
        raise InputError(f"a protection with an unknown op: {op!r}")
    elif isinstance(old, (int, float)):
        root[last] = old + value if op == "add" else old * value
    elif isinstance(old, (list, tuple)) and op == "multiply":            # size and duration of a blow: all its cases
        root[last] = [x * value for x in old]
    else:
        raise InputError(f"a protection changes something that is not a number: {'.'.join(path)}")


def _level_from_data(raw):
    unknown = set(raw) - {"name", "cost", "one_off", "changes"}
    if unknown:
        raise InputError(f"protection: names this engine does not know: {sorted(unknown)}")
    changes = [(c["path"].split("."), c["op"], c["value"]) for c in raw["changes"]]
    if any(path[0] not in ("company", "context", "blows") for path, _, _ in changes):
        raise InputError(f"protection: unknown path in {raw['changes']}")

    def part(name):
        def change(root):
            for path, op, value in changes:
                if path[0] == name:
                    _apply(root, path[1:], op, value)
            return root
        return change

    def blows(old):                                          # blows.<type>.<r, size, duration or share>
        out = [dict(b) for b in old]
        for path, op, value in changes:
            if path[0] == "blows":
                hit = [b for b in out if b["type"] == path[1]]
                for b in hit:
                    _apply(b, ["rate" if path[2] == "r" else path[2]], op, value)
        return out

    return {"name": raw.get("name"), "cost": raw["cost"], "one_off": raw.get("one_off") or 0.0,
            "company": part("company"), "context": part("context"), "blows": blows}


def from_data(protections):
    """Protections written as data in a file, turned into the functions of this module (shape: top of compare.py)."""
    return [{"id": p["id"], "levels": [_level_from_data(raw) for raw in p["levels"]]} for p in protections]


class Evaluator:
    """Survival of a plan. Every plan meets the same luck: same seed, same paths, same index per blow."""

    def __init__(self, company, context, library, protections, paths=2000, seed=1, H=365, opts=None):
        self.company, self.context = company, context or {}
        self.protections = protections
        self.paths, self.seed, self.H, self.opts = paths, seed, H, opts
        self.blows = build_blows(company, self.context, library)
        self.sales = [sales_path(seed, p, H) for p in range(paths)]
        self.known = {}
        self.known_events = {}

    def levels(self, plan):
        return [self.protections[i]["levels"][level - 1] for i, level in enumerate(plan) if level]

    def yearly(self, plan):
        return math.fsum(l["cost"] for l in self.levels(plan))

    def one_off(self, plan):
        return math.fsum(l.get("one_off") or 0.0 for l in self.levels(plan))

    def cost(self, plan):
        """First-year cost, what the budget looks at (section 9)."""
        return self.yearly(plan) + self.one_off(plan)

    def changed(self, plan):
        """Company, options and blows under a plan."""
        company, context = copy.deepcopy(self.company), copy.deepcopy(self.context)
        for level in self.levels(plan):
            if level.get("company"):
                company = level["company"](company)
            if level.get("context"):
                context = level["context"](context)
        blows = with_context(self.blows, context, [ch["id"] for ch in self.context.get("channels") or []])
        for level in self.levels(plan):
            if level.get("blows"):
                blows = level["blows"](blows)
        if [b["index"] for b in blows] != [b["index"] for b in self.blows]:
            raise InputError("a protection never removes a blow: set its rate to 0")
        opts = dict(self.opts or {})                         # P1 and section 9: paid, but out of fixed_day and opening_room
        opts["protection_yearly"] = (opts.get("protection_yearly") or 0.0) + self.yearly(plan)
        opts["protection_one_off"] = (opts.get("protection_one_off") or 0.0) + self.one_off(plan)
        return company, opts, blows

    def _events(self, blows):
        """Plans that do not touch the blows share their events."""
        key = repr([(b["rate"], b["size"], b["duration"], b["share"]) for b in blows])
        if key not in self.known_events:
            if len(self.known_events) >= 8:
                self.known_events.pop(next(iter(self.known_events)))
            self.known_events[key] = [path_events(blows, self.seed, p, self.H) for p in range(self.paths)]
        return self.known_events[key]

    def survival(self, plan):
        plan = tuple(plan)
        if plan not in self.known:
            company, opts, blows = self.changed(plan)
            engine = Fast(company, self.H, opts)
            broken = sum(1 for events, sales in zip(self._events(blows), self.sales)
                         if engine.run(events, sales)["broke"] is not None)
            self.known[plan] = (self.paths - broken) / self.paths
        return self.known[plan]

    def order(self, plan):
        """More survival first: at least one more path (section 9). Ties (section 11): the cheaper, then the one with fewer
        protections, then the order of the list."""
        return (-self.survival(plan),) + self.tie(plan)

    def tie(self, plan):
        taken = [(i, level) for i, level in enumerate(plan) if level]
        return (self.cost(plan), len(taken), taken)


def _within_two_changes(plan, protections):
    """P5: every plan that differs in one or two protections: additions, removals, swaps and changes of level."""
    others = [[l for l in range(len(p["levels"]) + 1) if l != plan[i]] for i, p in enumerate(protections)]
    for i, levels in enumerate(others):
        for level in levels:
            yield plan[:i] + (level,) + plan[i + 1:]
    for i, j in combinations(range(len(plan)), 2):
        for a in others[i]:
            for b in others[j]:
                new = list(plan)
                new[i], new[j] = a, b
                yield tuple(new)


def best_plan(evaluator, budget, start=None):
    """P5: greedy by gain of survival per money, then changes two at a time, until nothing improves."""
    protections = evaluator.protections
    plan = tuple(start) if start else (0,) * len(protections)

    def affordable(candidate):
        return evaluator.cost(candidate) <= budget + 1e-9

    def gain(candidate):
        more = evaluator.survival(candidate) - evaluator.survival(plan)
        money = evaluator.cost(candidate) - evaluator.cost(plan)
        return (-more / money if money > 0 else -math.inf,) + evaluator.tie(candidate)

    while True:                                              # greedy: a new protection or a higher level
        options = [plan[:i] + (level,) + plan[i + 1:] for i, p in enumerate(protections)
                   for level in range(plan[i] + 1, len(p["levels"]) + 1)]
        options = [o for o in options if affordable(o) and evaluator.survival(o) > evaluator.survival(plan)]
        if not options:
            break
        plan = min(options, key=gain)
    while True:
        best = min((o for o in _within_two_changes(plan, protections) if affordable(o)), key=evaluator.order,
                   default=None)
        if best is None or evaluator.order(best) >= evaluator.order(plan):
            return plan
        plan = best


def _frontier(evaluator, plans):
    """P3: only the plans that no cheaper plan equals."""
    out = []
    for plan in sorted(set(plans), key=lambda x: (evaluator.cost(x),) + evaluator.order(x)):
        if not out or evaluator.survival(plan) > out[-1]["survival"]:
            names = {p["id"]: p["levels"][level - 1].get("name", level)
                     for p, level in zip(evaluator.protections, plan) if level}
            out.append({"plan": list(plan), "protections": names, "cost": evaluator.cost(plan),
                        "yearly": evaluator.yearly(plan), "one_off": evaluator.one_off(plan),
                        "survival": evaluator.survival(plan)})
    return out


def _answer(evaluator, frontier, target, budget):
    out = {"frontier": frontier, "plans_measured": len(evaluator.known)}
    if target is not None:
        out["cheapest_for_target"] = next((p for p in frontier if p["survival"] >= target), None)
    if budget is not None:
        within = [p for p in frontier if p["cost"] <= budget + 1e-9]
        out["best_for_budget"] = within[-1] if within else None
    return out


def every_plan(protections):
    how_many = math.prod(len(p["levels"]) + 1 for p in protections)
    if how_many > MOST_PLANS:
        raise ValueError(f"{how_many} plans: exact() stops at {MOST_PLANS}")
    return list(product(*[range(len(p["levels"]) + 1) for p in protections]))


def protect(company, context, library, protections, paths=2000, seed=1, target=None, budget=None, H=365,
            opts=None, steps=12, search=True, evaluator=None):
    """`search` False looks at every plan at each budget instead of searching: slow, to check a search."""
    ev = evaluator or Evaluator(company, context, library, protections, paths, seed, H, opts)
    most = budget if budget is not None else math.fsum(
        max((l["cost"] + (l.get("one_off") or 0.0) for l in p["levels"]), default=0.0) for p in protections)
    plans = [(0,) * len(protections)]
    for i in range(steps + 1):                               # P3: 0 to the budget in 12 equal steps
        money = most * i / steps
        if search:
            candidates = [best_plan(ev, money), best_plan(ev, money, plans[-1])]
        else:
            candidates = [p for p in every_plan(protections) if ev.cost(p) <= money + 1e-9]
        plans.append(min(candidates, key=ev.order))          # what was good with less money still fits
    return _answer(ev, _frontier(ev, plans), target, budget)


def exact(company, context, library, protections, paths=2000, seed=1, target=None, budget=None, H=365, opts=None):
    plans = every_plan(protections)
    ev = Evaluator(company, context, library, protections, paths, seed, H, opts)
    return _answer(ev, _frontier(ev, plans), target, budget)
