"""Section 6: the cheapest protection.

protections = [ { "id": "...", "levels": [ { "name", "cost": per year,
                  "company": f(company) -> company, "context": f(context) -> context, "blows": f(blows) -> blows } ] } ]
The three functions are optional. A plan takes one level, or none, of each protection.
Order: every `company` and `context` change first, then the list of blows is built, then every `blows` change.
"""
import copy
import math
from itertools import product

from .blows import build_blows, path_events, sales_path
from .simulate import simulate

MOST_PLANS = 4096


class Evaluator:
    """Survival of a plan. Every plan meets the same luck: same seed, same paths, same index per blow."""

    def __init__(self, company, context, library, protections, paths=2000, seed=1, H=365, opts=None,
                 charge_cost=True):
        self.company, self.context, self.library = company, context or {}, library
        self.protections = protections
        self.paths, self.seed, self.H, self.opts = paths, seed, H, opts
        self.charge_cost = charge_cost
        self.base_index = {}
        for b in build_blows(company, self.context, library):
            self.base_index[self._key(b, self.base_index)] = b["index"]
        self.sales = [sales_path(seed, p, H) for p in range(paths)]
        self.known = {}

    @staticmethod
    def _key(blow, seen):
        n = 0                                                # n-th blow of the same type and target
        while (blow["type"], blow["target"], n) in seen:
            n += 1
        return (blow["type"], blow["target"], n)

    def cost(self, plan):
        return math.fsum(self.protections[i]["levels"][level - 1]["cost"] for i, level in enumerate(plan) if level)

    def changed(self, plan):
        """Company and blows under a plan. Every blow keeps the index it has in the plan with nothing (P2)."""
        levels = [self.protections[i]["levels"][level - 1] for i, level in enumerate(plan) if level]
        company, context = copy.deepcopy(self.company), copy.deepcopy(self.context)
        for level in levels:
            if level.get("company"):
                company = level["company"](company)
            if level.get("context"):
                context = level["context"](context)
        blows = build_blows(company, context, self.library)
        seen = {}
        following = len(self.base_index)
        for b in blows:
            key = self._key(b, seen)
            seen[key] = True
            if key in self.base_index:
                b["index"] = self.base_index[key]
            else:                                            # a blow that did not exist goes after the others
                b["index"], following = following, following + 1
        for level in levels:
            if level.get("blows"):
                blows = level["blows"](blows)
        if self.charge_cost:                                 # paid monthly, and management cannot cut it (P1)
            company["rent_month"] += self.cost(plan) / 12
        return company, blows

    def survival(self, plan):
        plan = tuple(plan)
        if plan not in self.known:
            company, blows = self.changed(plan)
            broken = 0
            for p in range(self.paths):
                events = path_events(blows, self.seed, p, self.H)
                if simulate(company, events, self.sales[p], self.H, self.opts)["broke"] is not None:
                    broken += 1
            self.known[plan] = (self.paths - broken) / self.paths
        return self.known[plan]

    def score(self, plan):
        """More survival first, then less cost."""
        return (self.survival(plan), -self.cost(plan))


def _neighbours(plan, protections):
    """Additions and changes of level, removals, and swaps of one protection for another."""
    for i, p in enumerate(protections):
        for level in range(len(p["levels"]) + 1):
            if level != plan[i]:
                yield plan[:i] + (level,) + plan[i + 1:]
    for i in range(len(plan)):
        if not plan[i]:
            continue
        for j, p in enumerate(protections):
            if j == i or plan[j]:
                continue
            for level in range(1, len(p["levels"]) + 1):
                other = list(plan)
                other[i], other[j] = 0, level
                yield tuple(other)


def best_plan(evaluator, budget, start=None):
    """Greedy addition (best survival per step), then any change that improves, until nothing does."""
    protections = evaluator.protections
    plan = tuple(start) if start else (0,) * len(protections)

    def affordable(candidate):
        return evaluator.cost(candidate) <= budget + 1e-9

    while True:                                              # greedy addition
        options = [plan[:i] + (level,) + plan[i + 1:] for i, p in enumerate(protections) if not plan[i]
                   for level in range(1, len(p["levels"]) + 1)]
        options = [o for o in options if affordable(o)]
        best = max(options, key=evaluator.score, default=None)
        if best is None or evaluator.score(best) <= evaluator.score(plan):
            break
        plan = best
    while True:                                              # swaps, removals, changes of level
        options = [o for o in _neighbours(plan, protections) if affordable(o)]
        best = max(options, key=evaluator.score, default=None)
        if best is None or evaluator.score(best) <= evaluator.score(plan):
            return plan
        plan = best


def _point(evaluator, plan):
    names = {evaluator.protections[i]["id"]: evaluator.protections[i]["levels"][level - 1].get("name", level)
             for i, level in enumerate(plan) if level}
    return {"plan": list(plan), "protections": names, "cost": evaluator.cost(plan),
            "survival": evaluator.survival(plan)}


def _frontier(evaluator, plans):
    """Only the plans that no cheaper plan equals."""
    out = []
    for plan in sorted(set(plans), key=lambda x: (evaluator.cost(x), -evaluator.survival(x), x)):
        if not out or evaluator.survival(plan) > out[-1]["survival"]:
            out.append(_point(evaluator, plan))
    return out


def _answer(evaluator, frontier, target, budget):
    out = {"frontier": frontier, "plans_measured": len(evaluator.known)}
    if target is not None:
        out["cheapest_for_target"] = next((p for p in frontier if p["survival"] >= target), None)
    if budget is not None:
        within = [p for p in frontier if p["cost"] <= budget + 1e-9]
        out["best_for_budget"] = within[-1] if within else None
    return out


def protect(company, context, library, protections, paths=2000, seed=1, target=None, budget=None, H=365,
            opts=None, charge_cost=True, budgets=None, steps=12):
    ev = Evaluator(company, context, library, protections, paths, seed, H, opts, charge_cost)
    if budgets is None:                                      # not in the text (P3)
        most = budget if budget is not None else math.fsum(
            max((l["cost"] for l in p["levels"]), default=0.0) for p in protections)
        budgets = [most * i / steps for i in range(steps + 1)]
    plans, previous = [(0,) * len(protections)], None
    for b in sorted(budgets):
        candidates = [best_plan(ev, b)]
        if previous is not None:                             # what was good with less money still fits
            candidates.append(best_plan(ev, b, previous))
        previous = max(candidates, key=ev.score)
        plans.append(previous)
    return _answer(ev, _frontier(ev, plans), target, budget)


def exact(company, context, library, protections, paths=2000, seed=1, target=None, budget=None, H=365,
          opts=None, charge_cost=True):
    how_many = math.prod(len(p["levels"]) + 1 for p in protections)
    if how_many > MOST_PLANS:
        raise ValueError(f"{how_many} plans: exact() stops at {MOST_PLANS}")
    ev = Evaluator(company, context, library, protections, paths, seed, H, opts, charge_cost)
    plans = list(product(*[range(len(p["levels"]) + 1) for p in protections]))
    return _answer(ev, _frontier(ev, plans), target, budget)
