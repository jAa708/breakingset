# The sentence of the page, chosen by the result and written before it (PLAN.md, section 7, additions). For an owner who is not technical.
#   say.py <workshop>      reads measured.json
import json, sys
NAME = dict(months_burn="counting for how many months cash lasts at the pace it is being lost", months_costs="counting how many months of bills it has in cash", altman="the Altman score")
INTRO = "We also tried it on {n} companies of Poland, more than nine in ten of them small or medium, with accounts worked back from ratios."
PAIR = "Between one that went bankrupt within a year and one that did not, it points at the right one {b} times in 100"
both = lambda xs: "-" if not xs else xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]


def case(P):
    """P: the primary block of measured.json. The worst that is true is the one that is said."""
    x, lo = P["against"]["b"], P["rules"]["b"]["interval"][0]; read = {k: x[k]["read"] for k in NAME}
    if lo <= .5: return "chance"
    if "lower" in read.values(): return "badly"
    won = [k for k in NAME if read[k] == "higher"]; return "well" if len(won) == 3 else "some" if won else "equal"


def sentence(P, split_moves=0.0):
    A = {k: round(100 * v["auc"]) for k, v in P["rules"].items()}; read = {k: P["against"]["b"][k]["read"] for k in NAME}; got = lambda r: [f"{NAME[k]} ({A[k]})" for k in NAME if read[k] == r]; c = case(P)
    cash = max(A["months_burn"], A["months_costs"])                        # of the two forms of months of cash, always the one that does best
    s = {"well": f"{PAIR}; the best way of counting months of cash gets {cash}, the Altman score {A['altman']}, and tossing a coin 50.",
         "some": f"{PAIR}. That is more than {both(got('higher'))}, but no advantage over {both(got('no difference could be shown'))} could be shown.",
         "equal": f"{PAIR}. The best way of counting months of cash gets {cash} and the Altman score {A['altman']}: no advantage over either could be shown.",
         "badly": f"{PAIR}. {both(got('lower'))[0].upper() + both(got('lower'))[1:]} does better: to know which small company is in danger, use that before this page.",
         "chance": "It could not tell the ones that went bankrupt within a year from the others better than tossing a coin: do not use this page to know which small company is in danger."}[c]
    if P["against"]["b"]["regression"]["read"] == "lower" and c != "chance": s += f" A formula trained on past bankruptcies gets {A['regression']}."
    if split_moves > .02: s += " The result moves if their costs are split in another way, and the ratios do not say how they were."
    return c, (INTRO + " " + s).format(n=f"{P['companies']:,}", b=A["b"])


if __name__ == "__main__":
    R = json.load(open(sys.argv[1] + "/measured.json")); print(*sentence(R["primary"], max(abs(v["minus_primary"]["difference"]) for v in R["splits"].values())), sep="\n")
