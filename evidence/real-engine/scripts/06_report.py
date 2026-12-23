# After the test: nothing is run or joined again. Turns measured.json into for_page.json and prints the tables of RESULTS.md, so that no figure is typed by hand.
#   06_report.py <workshop> <folder of the first test> [<workshop of the first run> [<of the second> ...]] [--out file]
# for_page.json holds the figures of the workshop given first, the last run, and under `first_run`, `second_run`... those of the ones before. Without them, the figures of one run alone.
import contextlib, io, json, os, sys
import numpy as np, pandas as pd
here = os.path.dirname(os.path.abspath(__file__))
# Which code each run used. The first run is written here; the next ones bring it in code.json, beside their scores
CODE_1 = dict(core="core-v2 (commit of 23-Dec-2026 07:45)", engine="engine-1.3.2 (commit of 23-Dec-2026 07:49)", plan="commit of 23-Dec-2026 07:01: Plan of the test of the page's engine on real bankruptcies, written and sealed before any score is joined to an outcome")
f3 = lambda x: f"{x:.3f}"; pc = lambda x, d=1: f"{100 * x:.{d}f} %"; iv = lambda v, g=f3: f"{g(v[0])} to {g(v[1])}"; sg = lambda x: f"{x:+.3f}"
def rules(b, main="b"):
    out = ["| Rule | Area under the curve | 95 % interval | Engine minus this rule | 95 % interval | Read as | Bankruptcies in the riskiest tenth |", "|---|---|---|---|---|---|---|"]
    for k, v in b["rules"].items():
        d = b["against"][main].get(k); out.append(f"| {v['name']} | {f3(v['auc'])} | {iv(v['interval'])} | " + (f"{sg(d['difference'])} | {iv(d['interval'], sg)} | {dict(higher='engine better', lower='engine worse').get(d['read'], d['read'])}" if d else " | | ") + f" | {pc(v['in_riskiest_tenth'], 0)} |")
    return "\n".join(out)
def bars(g):
    return "\n".join(["| Blows needed | Went bankrupt | Share | 95 % interval |", "|---|---|---|---|"] + [f"| {k} | {v['bankruptcies']} of {v['of']:,} | {pc(v['share'], 2)} | {iv(v['interval'], lambda x: pc(x, 2))} |" for k, v in g["table"].items()] + ["", "| Step | Difference | 95 % interval | Can be claimed |", "|---|---|---|---|"] + [f"| {k} | {100 * v['difference']:.2f} points | {100 * v['interval'][0]:.2f} to {100 * v['interval'][1]:.2f} | {'yes' if v['claimed'] else 'no'} |" for k, v in g["steps"].items()])
def ruler_sentence(A, X):
    """Says «better» or «worse» only when the whole interval does: the rule of REGISTRO.md, section 7."""
    won, lost, same = ([k for k in ("months_of_cash", "altman", "regression") if X[k]["read"] == r] for r in ("higher", "lower", "no difference could be shown"))
    if won == ["months_of_cash", "altman"] and lost == ["regression"]:
        return f"It ranks the companies that later went bankrupt better than counting months of cash ({A['b']:.2f} against {A['months_of_cash']:.2f}) and better than the Altman score ({A['altman']:.2f}); a formula trained on past bankruptcies ranks them better ({A['regression']:.2f}). 0.5 is a coin, 1 is perfect."
    N = dict(months_of_cash="counting months of cash", altman="the Altman score", regression="a formula trained on past bankruptcies"); L = lambda ks: " and ".join(f"{N[k]} ({A[k]:.2f})" for k in ks)
    return f"It gets {A['b']:.2f} when it ranks the companies that later went bankrupt" + "".join(f"; {w} {L(ks)}" for w, ks in (("better than", won), ("worse than", lost), ("no difference could be shown against", same)) if ks) + ". 0.5 is a coin, 1 is perfect."
def chance_sentence(A, x):
    pair = f"({A['b']:.2f} and {A['a']:.2f})"
    if x["read"] == "no difference could be shown": return f"The 10,000 random years do not rank companies better than one average year without chance {pair}: they answer another question, what would happen if."
    return f"The 10,000 random years rank companies {'better' if x['read'] == 'higher' else 'worse'} than one average year without chance {pair}."
def missed_sentence(c):
    n = c["blows_needed"]; assert n in ("more than two", 2), "the case is no longer a miss: the page needs another one"
    return f"InVivo Therapeutics: the engine said that it would take {n if n != 2 else 'two'} blows, and it went bankrupt within a year. Its decisive trial failed eight days after the figures were public."
def report(W, Q):
    """Prints the tables of one run and returns its figures for the page."""
    R = json.load(open(W + "/measured.json")); P = R["primary"]; t = pd.read_parquet(W + "/joined_test.parquet")
    print("## PRIMARY", P["rows"], P["companies"], P["bankruptcies"]); print(rules(P))
    print("\n## OTHER SAMPLES\n| Sample | Reports | Bankruptcies | Engine | Months of cash | Altman | Regression | First simulation | Average year of the engine | Engine against months of cash | Engine against Altman |\n|---|---|---|---|---|---|---|---|---|---|---|")
    for b in R["secondary"] + [R["fit_years"]]:
        a = lambda k: f3(b["rules"][k]["auc"]) if k in b["rules"] else "-"; d = lambda k: f"{sg(b['against']['b'][k]['difference'])} ({iv(b['against']['b'][k]['interval'], sg)})"
        print(f"| {b['sample'].replace('2017 to 2021', '2017, 2018, 2019 and 2021')} | {b['rows']:,} | {b['bankruptcies']} | {a('b')} | {a('months_of_cash')} | {a('altman')} | {a('regression')} | {a('first')} | {a('a')} | {d('months_of_cash')} | {d('altman')} |")
    for k, g in R["blows"].items(): print("\n## BLOWS", k); print(bars(g))
    print("\n## SAME SIZES\n| Groups of the same sizes, by | " + " | ".join(f"{n} {R['blows']['test_12']['table'][k]['of']:,}" for n, k in (("riskiest", "0"), ("next", "1"), ("safest", "2 or more"))) + " |\n|---|---|---|---|")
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
        engine=dict(**(json.load(open(W + "/code.json", encoding="utf8")) if os.path.exists(W + "/code.json") else CODE_1), code_fingerprint=R["code"]),
        sample=dict(reports=P["rows"], companies=P["companies"], bankruptcies=P["bankruptcies"], sentence=f"We ran this page's own engine on {P['rows']:,} yearly reports of {P['companies']:,} companies listed in the United States, outside finance, with 2 to 1,000 million dollars in assets; {P['bankruptcies']} were followed by a bankruptcy filing within a year (in six of them, of a subsidiary only)."),
        ruler=dict(sentence=ruler_sentence(A, P["against"]["b"]),
                   bars=[dict(id=k, name=n, value=P["rules"][k]["auc"], shown=A[k], interval=P["rules"][k]["interval"]) for k, n in (("months_of_cash", "Months of cash"), ("altman", "Altman score"), ("a", "This engine, one average year"), ("b", "This engine, 10,000 random years"), ("first", "Our first, simpler program"), ("regression", "A formula trained on past bankruptcies"))],
                   differences={k: P["against"]["b"][k] for k in ("months_of_cash", "altman", "a", "first", "regression")}),
        chance_adds_nothing=dict(sentence=chance_sentence(A, P["against"]["b"]["a"]), difference=P["against"]["b"]["a"]),
        blows=dict(sentence=f"Of the companies that ran out of cash with no blow at all, {pc(B['0']['share'])} went bankrupt within a year; of those that needed one blow, {pc(B['1']['share'])}; of those that needed two or more, {pc(B['2 or more']['share'])}.",
                   beside=f"Counting months of cash alone and making groups of the same sizes gives {pc(mc['0']['share'])}, {pc(mc['1']['share'])} and {pc(mc['2 or more']['share'])}.", early_years=f"In the reports of 2017, 2018, 2019 and 2021: {pc(no['0']['share'])}, {pc(no['1']['share'])} and {pc(no['2 or more']['share'])}.",
                   warning=f"{pc(1 - B['0']['share'])} of the companies already running out of cash did not go bankrupt within a year: listed companies raise money, cut or sell.", not_tried="Public reports do not name customers or suppliers, so no large customer could leave, pay late or go bust, and no key supplier could stop.",
                   bars=[dict(blows=k, **{a: B[k][a] for a in ("bankruptcies", "of", "share", "interval")}, months_of_cash_same_size=mc[k]["share"], early_years=no[k]["share"]) for k in ("0", "1", "2 or more")], two_and_more_apart={k: B[k] for k in ("2", "more than 2")}),
        not_a_chance=dict(sentence=f"The share of years is not a chance of bankruptcy: where every one of the 10,000 years ran out of cash, {pc(every['sum'] / every['size'])} went bankrupt within a year.", reports=int(every["size"]), bankruptcies=int(every["sum"])),
        missed=dict(sentence=missed_sentence(cases[-1]), case=cases[-1]), cases=dict(note="Chosen by hand after the first test because they are known and closed. They illustrate; they prove nothing. Place: share of years, and among equals the average year.", list=cases[:-1]),
    )
    return page
def side(first, second):
    """Tables with both runs beside each other."""
    a, b = (json.load(open(w + "/measured.json")) for w in (first, second)); x = json.load(open(second + "/comparison.json")); keys = list(a["primary"]["rules"])
    print("\n## BOTH PRIMARY\n| Rule | First run | Second run | Second engine minus this rule | 95 % interval | Read as | Riskiest tenth, first run | Riskiest tenth, second run |\n|---|---|---|---|---|---|---|---|")
    for k in keys:
        u, v, d = a["primary"]["rules"][k], b["primary"]["rules"][k], b["primary"]["against"]["b"].get(k); cell = lambda r: f"{f3(r['auc'])} ({iv(r['interval'])})"
        print(f"| {v['name']} | {cell(u)} | {cell(v)} | " + (f"{sg(d['difference'])} | {iv(d['interval'], sg)} | {dict(higher='engine better', lower='engine worse').get(d['read'], d['read'])}" if d else " | | ") + f" | {pc(u['in_riskiest_tenth'], 0)} | {pc(v['in_riskiest_tenth'], 0)} |")
    print("\n## BOTH DIFFERENCE\n| Same companies, second run minus first | First run | Second run | Difference | 95 % interval | Read as |\n|---|---|---|---|---|---|")
    for s in x["samples"]:
        for k, v in s["scores"].items():
            if s is x["samples"][0] or k == "b": print(f"| {s['sample'] + ': ' if s is not x['samples'][0] else ''}{v['name'] if s is x['samples'][0] else 'random years'} | {v['first']:.4f} | {v['second']:.4f} | {v['difference']:+.4f} | {iv(v['interval'], lambda z: f'{z:+.4f}')} | {v['read']} |")
    print("\n## BOTH BLOWS\n| Blows needed | First run | 95 % interval | Second run | 95 % interval |\n|---|---|---|---|---|"); q = lambda v: f"{v['bankruptcies']} of {v['of']:,} = {pc(v['share'], 2)} | {iv(v['interval'], lambda z: pc(z, 2))}"
    for k in a["blows"]["test_12"]["table"]: print(f"| {k} | {q(a['blows']['test_12']['table'][k])} | {q(b['blows']['test_12']['table'][k])} |")
    print("\n| Step | First run | Second run |\n|---|---|---|"); w = lambda v: f"{100 * v['difference']:.2f} points ({100 * v['interval'][0]:.2f} to {100 * v['interval'][1]:.2f}), {'holds' if v['claimed'] else 'cannot be claimed'}"
    for k in a["blows"]["test_12"]["steps"]: print(f"| {k} | {w(a['blows']['test_12']['steps'][k])} | {w(b['blows']['test_12']['steps'][k])} |")
    for g, m in x["moves"].items():
        G = list(m["table"]); print(f"\n## BOTH MOVES {g}\n| First run \\ second run | " + " | ".join(G) + " |\n|---|" + "---|" * 4); print("\n".join(f"| {i} | " + " | ".join(f"{m['table'][i][j]:,}" for j in G) + " |" for i in G)); print("\n| Why the group changed | Companies | Of them, also when two and more than two go together |\n|---|---|---|"); print("\n".join(f"| {k} | {v} | {m['why_joining'].get(k, 0)} |" for k, v in m["why"].items())); print("\n" + json.dumps({k: v for k, v in m.items() if k not in ("table", "why", "why_joining")}))
    print("\n## CLAIMS\n| What the rule lets us say | First run | Second run |\n|---|---|---|"); print("\n".join(f"| {k} | {v['first']} | {v['second']}{' **(changed)**' if v['changed'] else ''} |" for k, v in x["claims"].items()))
ORDER = ["first", "second", "third", "fourth", "fifth"]
def side_all(runs):
    """Tables with all the runs beside each other: the workshops in order, the last one is the one of the page. Reads runs.json of 08_compare_runs.py."""
    M = [json.load(open(w + "/measured.json")) for w in runs]; x = json.load(open(runs[-1] + "/runs.json")); last = M[-1]["primary"]; H = " | ".join(f"{n.capitalize()} run" for n in ORDER[:len(M)]); line = lambda n: "|---" * n + "|"
    print(f"\n## ALL PRIMARY\n| Rule | {H} | Last engine minus this rule | 95 % interval | Read as | Riskiest tenth, last run |\n" + line(len(M) + 5))
    for k, v in last["rules"].items():
        d = last["against"]["b"].get(k); print(f"| {v['name']} | " + " | ".join(f"{f3(m['primary']['rules'][k]['auc'])} ({iv(m['primary']['rules'][k]['interval'])})" for m in M) + " | " + (f"{sg(d['difference'])} | {iv(d['interval'], sg)} | {dict(higher='engine better', lower='engine worse').get(d['read'], d['read'])}" if d else "| |") + f" | {pc(v['in_riskiest_tenth'], 0)} |")
    f4 = lambda z: f"{z:+.4f}"
    for nm, g in (("test years", x["test"]), ("sales of one million or more", x["sales_of_a_million_or_more"]), ("2017, 2018, 2019 and 2021", x["early"])):
        print(f"\n## ALL DIFFERENCE {nm}\n| Score | Runs | Difference | 95 % interval | Read as |\n" + line(5))
        for pair, ks in g["against"].items():
            for k, v in ks.items(): print(f"| {g['areas'][k]['name']} | {pair} | {f4(v['difference'])} | {iv(v['interval'], f4)} | {v['read']} |")
    q = lambda v: f"{v['bankruptcies']} of {v['of']:,} = {pc(v['share'], 2)} ({iv(v['interval'], lambda z: pc(z, 2))})"; w = lambda v: f"{100 * v['difference']:.2f} points ({100 * v['interval'][0]:.2f} to {100 * v['interval'][1]:.2f}), {'holds' if v['claimed'] else 'cannot be claimed'}"; T = [m["blows"]["test_12"] for m in M]
    print(f"\n## ALL BLOWS\n| Blows needed | {H} |\n" + line(len(M) + 1)); print("\n".join(f"| {k} | " + " | ".join(q(t["table"][k]) for t in T) + " |" for k in T[0]["table"])); print(f"\n| Step | {H} |\n" + line(len(M) + 1)); print("\n".join(f"| {k} | " + " | ".join(w(t["steps"][k]) for t in T) + " |" for k in T[0]["steps"]))
    for g, m in x["moves"].items():
        G = list(m["table"]); print(f"\n## ALL MOVES {g}\n| {ORDER[len(M) - 2].capitalize()} run (rows), {ORDER[len(M) - 1]} run (columns) | " + " | ".join(G) + " |\n" + line(5)); print("\n".join(f"| {i} | " + " | ".join(f"{m['table'][i][j]:,}" for j in G) + " |" for i in G)); print("\n| Why the group changed | Companies | Of them, also when two and more than two go together |\n" + line(3)); print("\n".join(f"| {k} | {v} | {m['why_joining'].get(k, 0)} |" for k, v in m["why"].items())); print("\n" + json.dumps({k: v for k, v in m.items() if k not in ("table", "why", "why_joining")}))
    print(f"\n## ALL CLAIMS\n| What the rule lets us say | {H} |\n" + line(len(M) + 1)); print("\n".join(f"| {k} | " + " | ".join(v[:-1] + [v[-1] + (" **(changed)**" if v[-1] != v[-2] else "")]) + " |" for k, v in x["claims"].items()))
if __name__ == "__main__":
    args = sys.argv[1:]; OUT = args.pop(args.index("--out") + 1) if "--out" in args else None; args = [x for x in args if x != "--out"]; W, Q = args[:2]; BEFORE = args[2:]; FIRST = BEFORE[0] if len(BEFORE) == 1 else None
    page = report(W, Q)
    if FIRST:
        with contextlib.redirect_stdout(io.StringIO()): old = report(FIRST, Q)
        side(FIRST, W); x = json.load(open(W + "/comparison.json")); b = x["samples"][0]["scores"]["b"]; m = x["moves"]["test"]
        page["about"] = "Figures of the page from the test of its own engine, second run, after correcting errors of the program (SECOND_RUN.md). Made by scripts/06_report.py; do not edit by hand. Shares are 0..1. `first_run` holds the same figures of the run before the corrections."
        page["first_run"] = {**{k: v for k, v in old.items() if k != "about"}, "difference": dict(sentence=f"The same test before correcting the program gave {b['first']:.3f}; after correcting it, {b['second']:.3f}" + (": no difference could be shown." if b["read"].startswith("no") else f": the ranking is {'better' if b['read'] == 'higher' else 'worse'}, by {abs(b['difference']):.3f}."),
                             second_minus_first=b, companies_that_need_another_number_of_blows=dict(changed=m["changed"], of=m["companies"], joining_two_or_more=m["changed_joining_two_or_more"], why=m["why"]))}
    if len(BEFORE) > 1:
        side_all([*BEFORE, W]); x = json.load(open(W + "/runs.json")); n = len(BEFORE) + 1; m = x["moves"]["test"]
        page["about"] = f"Figures of the page from the test of its own engine, {ORDER[n - 1]} run, after the last corrections of the program (SECOND_RUN.md, THIRD_RUN.md). Made by scripts/06_report.py; do not edit by hand. Shares are 0..1. The runs before are under " + " and ".join(f"`{ORDER[i]}_run`" for i in range(n - 1)) + "."
        for i, w in enumerate(BEFORE):
            with contextlib.redirect_stdout(io.StringIO()): old = report(w, Q)
            b = x["test"]["against"].get(f"{n} minus {i + 1}"); page[f"{ORDER[i]}_run"] = {k: v for k, v in old.items() if k != "about"}
            if b: b = {**b["b"], **{"before": x["test"]["areas"]["b"][str(i + 1)], "now": x["test"]["areas"]["b"][str(n)]}}; page[f"{ORDER[i]}_run"]["difference"] = dict(sentence=f"This test gave {b['before']:.3f} in its {ORDER[i]} run and gives {b['now']:.3f} in this one" + (": no difference could be shown." if b["read"].startswith("no") else f": the ranking is {'better' if b['read'] == 'higher' else 'worse'}, by {abs(b['difference']):.3f}."), last_minus_this=b)
        page[f"{ORDER[n - 2]}_run"]["difference"]["companies_that_need_another_number_of_blows"] = dict(changed=m["changed"], of=m["companies"], joining_two_or_more=m["changed_joining_two_or_more"], why=m["why"])
    json.dump(page, open(OUT or os.path.dirname(here) + "/for_page.json", "w", encoding="utf8", newline="\n"), indent=1, ensure_ascii=False); print("\n", *[v["sentence"] for v in page.values() if isinstance(v, dict) and "sentence" in v], page["blows"]["beside"], page["blows"]["early_years"], page["blows"]["warning"], *[page[f"{ORDER[i]}_run"]["difference"]["sentence"] for i in range(len(BEFORE))], sep="\n")
