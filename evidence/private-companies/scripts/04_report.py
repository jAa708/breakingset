# After the test: turns measured.json into for_page.json and prints the tables of RESULTS.md, so that no figure is typed by hand. Nothing is run or joined again.
#   04_report.py <workshop> [--out file]
import json, os, sys
import numpy as np, pandas as pd
from say import INTRO, sentence

W = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(W + "/measured.json")); P = R["primary"]; code = json.load(open(W + "/code.json", encoding="utf8"))
OUT = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else os.path.join(os.path.dirname(here), "for_page.json")
f3 = lambda x: f"{x:.3f}"; pc = lambda x, d=1: f"{100 * x:.{d}f} %"; iv = lambda v, g=f3: f"{g(v[0])} to {g(v[1])}"; sg = lambda x: f"{x:+.3f}"; READ = dict(higher="engine better", lower="engine worse")


def rules(b):
    out = ["| Rule | Area under the curve | 95 % interval | Engine minus this rule | 95 % interval | Read as | Bankrupt in the riskiest tenth |", "|---|---|---|---|---|---|---|"]
    for k, v in b["rules"].items():
        d = b["against"]["b"].get(k); out.append(f"| {v['name']} | {f3(v['auc'])} | {iv(v['interval'])} | " + (f"{sg(d['difference'])} | {iv(d['interval'], sg)} | {READ.get(d['read'], d['read'])}" if d else "| |") + f" | {pc(v['in_riskiest_tenth'], 0)} |")
    return "\n".join(out)


def bars(g):
    a = ["| Blows needed | Bankrupt | Share of the set | 95 % interval | Times the average of the set |", "|---|---|---|---|---|"] + [f"| {k} | {v['bankrupt']} of {v['of']:,} | {pc(v['share'])} | {iv(v['interval'], pc)} | {v['times_the_average']:.2f} |" for k, v in g["table"].items() if v["of"]]
    return "\n".join(a + ["", "| Step | Difference | 95 % interval | Can be claimed |", "|---|---|---|---|"] + [f"| {k} | {100 * v['difference']:.1f} points | {100 * v['interval'][0]:.1f} to {100 * v['interval'][1]:.1f} | {'yes' if v['claimed'] else 'no'} |" for k, v in g["steps"].items()])


print("## PRIMARY", P["companies"], P["bankrupt"], "same ratios with two outcomes:", R["same_ratios_two_outcomes"], "linked:", R["linked_in_training"]); print(rules(P))
print("\n## SAMPLES\n| Sample | Companies | Bankrupt | Engine | Months of cash, at its pace | Months of costs in cash | Altman | Regression | Average year of the engine | Engine against the first | against the second | against Altman |\n|---|---|---|---|---|---|---|---|---|---|---|---|")
for b in R["secondary"]:
    a = lambda k: f3(b["rules"][k]["auc"]) if k in b["rules"] else "-"; d = lambda k: f"{sg(b['against']['b'][k]['difference'])} ({iv(b['against']['b'][k]['interval'], sg)})"
    print(f"| {b['sample']} | {b['companies']:,} | {b['bankrupt']} | {a('b')} ({iv(b['rules']['b']['interval'])}) | {a('months_burn')} | {a('months_costs')} | {a('altman')} | {a('regression')} | {a('a')} | {d('months_burn')} | {d('months_costs')} | {d('altman')} |")
for k, g in R["blows"].items(): print("\n## BLOWS", k); print(bars(g))
G = ("0", "1", "2 or more"); T = R["blows"]["one_year"]["table"]; NAMES = dict(months_burn="months of cash, at the pace at which it is lost", months_costs="months of costs held in cash", altman="Altman", regression="regression")
# Four groups of the same sizes made with each rule. 03_measure.py put the companies that a rule cannot tell apart in the order of the file, and the file has the bankrupt ones at the end: 85 % of the companies are tied by the
# first form of months of cash, so that order said the outcome. Here the ties are split evenly among the groups, as everywhere else.
t = pd.read_parquet(W + "/joined.parquet"); y = t.y.to_numpy().astype(float); edge = np.cumsum([0, *(T[k]["of"] for k in G)])
def even(score):
    out, at = np.zeros(3), 0
    for v, i in pd.Series(np.arange(len(t))).groupby(-pd.Series(t[score].to_numpy())):
        n = len(i); part = np.clip(np.minimum(edge[1:], at + n) - np.maximum(edge[:-1], at), 0, None); out += y[i].sum() * part / n; at += n
    return {k: dict(bankrupt=round(float(o), 1), share=float(o) / T[k]["of"]) for k, o in zip(G, out)}
SAME = {k: even(k) for k in ("months_burn", "months_costs", "altman", "regression")}
print("\n## SAME SIZES\n| Groups of the same sizes, by | " + " | ".join(f"{n} {T[k]['of']:,}" for n, k in zip(("riskiest", "next", "safest"), G)) + " |\n|---|---|---|---|")
for nm, x in {"blows needed (this engine)": T, **{NAMES[k]: v for k, v in SAME.items()}}.items(): print(f"| {nm} | " + " | ".join(f"{x[k]['bankrupt']:.0f}: {pc(x[k]['share'])}" for k in G) + " |")
print("\n## BANDS\n| Random years that run out | Companies | Bankrupt | Share of the set |\n|---|---|---|---|"); print("\n".join(f"| {k} | {n:,} | {y} | {pc(y / n) if n else '-'} |" for k, (y, n) in R["bands"].items()))
print("\n## SPLITS\n| Split of the costs | Area | 95 % interval | Against the one of the plan | 95 % interval | Blows needed: 0, 1, 2 or more |\n|---|---|---|---|---|---|")
print(f"| Poland (the one of the plan) | {f3(P['rules']['b']['auc'])} | {iv(P['rules']['b']['interval'])} | | | " + ", ".join(f"{T[k]['of']:,}" for k in G) + " |")
for k, v in R["splits"].items(): print(f"| {k} | {f3(v['ruler']['auc'])} | {iv(v['ruler']['interval'])} | {sg(v['minus_primary']['difference'])} | {iv(v['minus_primary']['interval'], sg)} | " + ", ".join(f"{v['blows'][g]['of']:,}" for g in G) + " |")

moved = max(abs(v["minus_primary"]["difference"]) for v in R["splits"].values()); case, whole = sentence(P, moved); intro = INTRO.format(n=f"{P['companies']:,}"); assert whole.startswith(intro); rest = whole[len(intro):].strip(); A = {k: round(v["auc"], 2) for k, v in P["rules"].items()}
best = max(("months_burn", "months_costs"), key=lambda k: P["rules"][k]["auc"]); every = R["bands"]["every year"]; same = SAME[best]; two = P["against"]["b"]["a"]; steps = R["blows"]["one_year"]["steps"]
page = dict(
    about="Figures of the page from the test of its own engine on companies of Poland. Made by scripts/04_report.py from the only run; do not edit by hand. Shares are 0..1.", engine=dict(**code, code_fingerprint=R["code"]), case=case, sentence=whole,
    sample=dict(companies=P["companies"], bankruptcies=P["bankrupt"], sentence=intro),
    ruler=dict(sentence=rest, bars=[dict(id=i, name=n, value=P["rules"][k]["auc"], shown=A[k], interval=P["rules"][k]["interval"]) for i, k, n in (("months_of_cash", best, "Months of cash"), ("altman", "altman", "Altman score"), ("a", "a", "This engine, one average year"), ("b", "b", "This engine, 10,000 random years"), ("regression", "regression", "A formula trained on past bankruptcies"))],
               months_of_cash_form=NAMES[best], differences={k: P["against"]["b"][k] for k in ("months_burn", "months_costs", "altman", "a", "regression", "regression_no_size")}),
    chance_adds_nothing=dict(sentence=f"The 10,000 random years " + ("do not rank these companies better than one average year without chance" if two["read"].startswith("no") else f"rank these companies {'better' if two['read'] == 'higher' else 'worse'} than one average year without chance") + f" ({A['b']:.2f} and {A['a']:.2f}).", difference=two),
    blows=dict(sentence="Of the companies that ran out of cash with no blow at all, {} had gone bankrupt a year later; of those that needed one blow, {}; of those that needed two or more, {}.".format(*(pc(T[k]["share"]) for k in G)), warning=f"These are shares of a set made with one bankrupt company in {round(P['companies'] / P['bankrupt'])}; in real life they are far fewer. Only the difference between groups means something.",
               beside="Counting months of cash alone and making groups of the same sizes gives {}, {} and {}.".format(*(pc(same[k]["share"]) for k in G)), claimed={k: v["claimed"] for k, v in steps.items()}, not_tried="The set does not name customers or suppliers and has no credit lines, so no large customer could leave, pay late or go bust, no key supplier could stop and no bank could cut a line.",
               bars=[dict(blows=k, bankruptcies=T[k]["bankrupt"], of=T[k]["of"], share=T[k]["share"], interval=T[k]["interval"], times_the_average=T[k]["times_the_average"], months_of_cash_same_size=round(same[k]["share"], 5)) for k in G], two_and_more_apart={k: T[k] for k in ("2", "more than 2")}),
    not_a_chance=dict(sentence=f"The share of years is not a chance of bankruptcy: where every one of the 10,000 years ran out of cash, {pc(every[0] / every[1])} had gone bankrupt, in a set made with one in {round(P['companies'] / P['bankrupt'])}." if every[1] else "", companies=every[1], bankruptcies=every[0]),
    splits={k: dict(area=v["ruler"]["auc"], **v["minus_primary"]) for k, v in R["splits"].items()}, small_and_medium=next(dict(companies=b["companies"], bankruptcies=b["bankrupt"], area=b["rules"]["b"]["auc"], interval=b["rules"]["b"]["interval"]) for b in R["secondary"] if b["sample"].startswith("small and medium")),
    limits=["The accounts were worked back from ratios; how their costs are split is typical, not theirs.", "The bankrupt companies are of 2000 to 2012 and the others of 2007 to 2013: part of what any rule sees may be the years.", "It says nothing about large customers, key suppliers or credit lines."],
)
json.dump(page, open(OUT, "w", encoding="utf8", newline="\n"), indent=1, ensure_ascii=False); print("\n## SENTENCES", case, whole, page["chance_adds_nothing"]["sentence"], page["blows"]["sentence"], page["blows"]["beside"], page["blows"]["warning"], page["not_a_chance"]["sentence"], sep="\n")
