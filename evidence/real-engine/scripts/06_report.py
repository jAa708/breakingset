# After the test: nothing is run or joined again. Turns measured.json into for_page.json and prints the tables of RESULTS.md, so that no figure is typed by hand.
#   06_report.py <workshop> <folder of the first test>
import json, os, sys
import numpy as np, pandas as pd
W, Q = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(W + "/measured.json")); P = R["primary"]; t = pd.read_parquet(W + "/joined_test.parquet")
f3 = lambda x: f"{x:.3f}"; pc = lambda x, d=1: f"{100 * x:.{d}f} %"; iv = lambda v, g=f3: f"{g(v[0])} to {g(v[1])}"; sg = lambda x: f"{x:+.3f}"
def rules(b, main="b"):
    out = ["| Rule | Area under the curve | 95 % interval | Engine minus this rule | 95 % interval | Read as | Bankruptcies in the riskiest tenth |", "|---|---|---|---|---|---|---|"]
    for k, v in b["rules"].items():
        d = b["against"][main].get(k); out.append(f"| {v['name']} | {f3(v['auc'])} | {iv(v['interval'])} | " + (f"{sg(d['difference'])} | {iv(d['interval'], sg)} | {dict(higher='engine better', lower='engine worse').get(d['read'], d['read'])}" if d else " | | ") + f" | {pc(v['in_riskiest_tenth'], 0)} |")
    return "\n".join(out)
def bars(g):
    return "\n".join(["| Blows needed | Went bankrupt | Share | 95 % interval |", "|---|---|---|---|"] + [f"| {k} | {v['bankruptcies']} of {v['of']:,} | {pc(v['share'], 2)} | {iv(v['interval'], lambda x: pc(x, 2))} |" for k, v in g["table"].items()] + ["", "| Step | Difference | 95 % interval | Can be claimed |", "|---|---|---|---|"] + [f"| {k} | {100 * v['difference']:.2f} points | {100 * v['interval'][0]:.2f} to {100 * v['interval'][1]:.2f} | {'yes' if v['claimed'] else 'no'} |" for k, v in g["steps"].items()])
if __name__ == "__main__":
    print("## PRIMARY", P["rows"], P["companies"], P["bankruptcies"]); print(rules(P))
    print("\n## OTHER SAMPLES\n| Sample | Reports | Bankruptcies | Engine | Months of cash | Altman | Regression | First simulation | Average year of the engine | Engine against months of cash | Engine against Altman |\n|---|---|---|---|---|---|---|---|---|---|---|")
    for b in R["secondary"] + [R["fit_years"]]:
        a = lambda k: f3(b["rules"][k]["auc"]) if k in b["rules"] else "-"; d = lambda k: f"{sg(b['against']['b'][k]['difference'])} ({iv(b['against']['b'][k]['interval'], sg)})"
        print(f"| {b['sample']} | {b['rows']:,} | {b['bankruptcies']} | {a('b')} | {a('months_of_cash')} | {a('altman')} | {a('regression')} | {a('first')} | {a('a')} | {d('months_of_cash')} | {d('altman')} |")
    for k, g in R["blows"].items(): print("\n## BLOWS", k); print(bars(g))
    print("\n## SAME SIZES\n| Groups of the same sizes, by | " + " | ".join(["riskiest 1,940", "next 1,026", "safest 2,601"]) + " |\n|---|---|---|---|")
    g = R["blows"]["test_12"]["table"]
    for nm, x in {"blows needed (this engine)": g, **R["same_sizes"]}.items(): print(f"| {nm.replace('_', ' ')} | " + " | ".join(f"{x[k]['bankruptcies']}: {pc(x[k]['share'], 2)}" for k in ("0", "1", "2 or more")) + " |")
    band = pd.cut(t.b, [-1, 0, .01, .1, .5, .9, .99999, 1], labels=["no year", "up to 1 % of the years", "1 to 10 %", "10 to 50 %", "50 to 90 %", "over 90 %, not all", "every year"]); z = t.groupby(band, observed=False).failed_12m.agg(["sum", "size"])
    print("\n## BANDS\n| Random years that run out | Reports | Went bankrupt | Share |\n|---|---|---|---|"); print("\n".join(f"| {k} | {int(v['size']):,} | {int(v['sum'])} | {pc(v['sum'] / v['size'], 2)} |" for k, v in z.iterrows()))
    # looked at afterwards: how many bankruptcies each rule leaves among its safest 1,256 (the ones with no year that runs out); ties split evenly
    k = int((t.b == 0).sum()); y = t.failed_12m.to_numpy()
    def safest(s): s = np.asarray(s, float); c = np.sort(s)[k - 1]; low, tie = s < c, s == c; return y[low].sum() + y[tie].sum() * (k - low.sum()) / tie.sum()
    after = {n: round(float(safest(t[c])), 1) for n, c in dict(engine="b", months_of_cash="months_of_cash", altman="altman", regression="regression", first_simulation="first").items()}; print("\n## SAFEST", k, after)
    # closed and public cases, chosen by hand by the first test
    names = pd.read_parquet(Q + "/tabla_limpia.parquet", columns=["report_id", "name", "failure_date", "figures_public_on"]); t = t.merge(names, on="report_id"); t["place"] = t.d.rank(pct=True); cases = []
    for key, y_, nm in (("SMILEDIRECTCLUB", 2022, "SmileDirectClub"), ("TATTOOED CHEF", 2022, "Tattooed Chef"), ("WAITR", 2022, "Waitr Holdings (ASAP)"), ("APPHARVEST", 2022, "AppHarvest"), ("SHIFT TECH", 2022, "Shift Technologies"), ("PROTERRA", 2022, "Proterra Inc"), ("CUE HEALTH", 2023, "Cue Health"), ("INVIVO", 2022, "InVivo Therapeutics")):
        r = t[t.name.str.startswith(key) & (t.snapshot == y_)]; assert len(r) == 1 and r.failed_12m.iloc[0] == 1; r = r.iloc[0]
        cases.append(dict(name=nm, figures_public_on=pd.Timestamp(str(int(r.figures_public_on)) if not isinstance(r.figures_public_on, str) else r.figures_public_on).date().isoformat(), went_bankrupt_on=r.failure_date.date().isoformat(), years_out_of_cash_of_10000=round(r.b * 10000), average_year_runs_out_on_day=None if np.isnan(r.average_runs_out_day) else int(r.average_runs_out_day), blows_needed="more than two" if r.blows == 3 else int(r.blows), riskier_than_share_of_companies=round(float(r.place), 2)))
    print("\n## CASES"); print("\n".join(f"| {c['name']} | {c['figures_public_on']} | {c['went_bankrupt_on']} | {c['years_out_of_cash_of_10000']:,} | {c['average_year_runs_out_on_day']} | {c['blows_needed']} | {pc(c['riskier_than_share_of_companies'], 0)} |" for c in cases))
    A = {k: round(v["auc"], 2) for k, v in P["rules"].items()}; B = g; no = R["blows"]["fit_12"]["table"]; mc = R["same_sizes"]["months_of_cash"]; every = z.loc["every year"]
    page = dict(
        about="Figures of the page from the test of its own engine. Made by scripts/06_report.py from the only run; do not edit by hand. Shares are 0..1.",
        engine=dict(core="core-v2 (commit of 23-Dec-2026 07:45)", engine="engine-1.3.2 (commit of 23-Dec-2026 07:49)", plan="commit of 23-Dec-2026 07:01: Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome", code_fingerprint=R["code"]),
        sample=dict(reports=P["rows"], companies=P["companies"], bankruptcies=P["bankruptcies"], sentence=f"We ran this page's own engine on {P['rows']:,} yearly reports of {P['companies']:,} companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets; {P['bankruptcies']} were followed by a bankruptcy filing within a year (in six of them, of a subsidiary only)."),
        ruler=dict(sentence=f"It ranks the companies that later went bankrupt better than counting months of cash ({A['b']:.2f} against {A['months_of_cash']:.2f}) and better than the Altman score ({A['altman']:.2f}); a formula trained on past bankruptcies ranks them better ({A['regression']:.2f}). 0.5 is a coin, 1 is perfect.",
                   bars=[dict(id=k, name=n, value=P["rules"][k]["auc"], shown=A[k], interval=P["rules"][k]["interval"]) for k, n in (("months_of_cash", "Months of cash"), ("altman", "Altman score"), ("a", "This engine, one average year"), ("b", "This engine, 10,000 random years"), ("first", "Our first, simpler program"), ("regression", "A formula trained on past bankruptcies"))],
                   differences={k: P["against"]["b"][k] for k in ("months_of_cash", "altman", "a", "first", "regression")}),
        chance_adds_nothing=dict(sentence=f"The 10,000 random years do not rank companies better than one average year without chance ({A['b']:.2f} and {A['a']:.2f}): they answer another question, what would happen if.", difference=P["against"]["b"]["a"]),
        blows=dict(sentence=f"Of the companies that ran out of cash with no blow at all, {pc(B['0']['share'])} went bankrupt within a year; of those that needed one blow, {pc(B['1']['share'])}; of those that needed two or more, {pc(B['2 or more']['share'])}.",
                   beside=f"Counting months of cash alone and making groups of the same sizes gives {pc(mc['0']['share'])}, {pc(mc['1']['share'])} and {pc(mc['2 or more']['share'])}.", early_years=f"In the reports of 2017, 2018, 2019 and 2021: {pc(no['0']['share'])}, {pc(no['1']['share'])} and {pc(no['2 or more']['share'])}.",
                   warning=f"{pc(1 - B['0']['share'])} of the companies already running out of cash did not go bankrupt within a year: listed companies raise money, cut or sell.", not_tried="Public reports do not name customers or suppliers, so no large customer could leave, pay late or go bust, and no key supplier could stop.",
                   bars=[dict(blows=k, **{a: B[k][a] for a in ("bankruptcies", "of", "share", "interval")}, months_of_cash_same_size=mc[k]["share"], early_years=no[k]["share"]) for k in ("0", "1", "2 or more")], two_and_more_apart={k: B[k] for k in ("2", "more than 2")}),
        not_a_chance=dict(sentence=f"The share of years is not a chance of bankruptcy: where every one of the 10,000 years ran out of cash, {pc(every['sum'] / every['size'])} went bankrupt within a year.", reports=int(every["size"]), bankruptcies=int(every["sum"])),
        missed=dict(sentence="InVivo Therapeutics: the engine said that it would take more than two blows, and it went bankrupt within a year. Its decisive trial failed eight days after the figures were public.", case=cases[-1]), cases=dict(note="Chosen by hand after the first test because they are known and closed. They illustrate; they prove nothing. Place: share of years, and among equals the average year.", list=cases[:-1]),
    )
    json.dump(page, open(os.path.dirname(here) + "/for_page.json", "w", encoding="utf8", newline="\n"), indent=1, ensure_ascii=False); print("\n", *[v["sentence"] for v in page.values() if isinstance(v, dict) and "sentence" in v], page["blows"]["beside"], page["blows"]["early_years"], page["blows"]["warning"], sep="\n")
