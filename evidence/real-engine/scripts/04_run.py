# The program of the page on one group of companies, in three processes, over a frozen copy of the code.   04_run.py <workshop> fit|test
import json, os, subprocess, sys
import pandas as pd
out, group = sys.argv[1], sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__)); code = f"{out}/frozen_{group}"
if group == "test" and os.path.exists(out + "/scores_test.ndjson"): sys.exit("The test years have already been run once.")
if not os.path.exists(code): subprocess.run(["bash", here + "/freeze.sh", code], check=True)
env = dict(os.environ, STRESS_ROOT=code)
jobs = [subprocess.Popen(["node", here + "/run.ts", f"{out}/companies_{group}.ndjson", f"{out}/scores_{group}_{i}.ndjson", "--part", f"{i}/3"], env=env, stdout=open(f"{out}/log_{group}_{i}.txt", "w")) for i in range(3)]
if any(j.wait() for j in jobs): sys.exit("One of the three stopped: see the logs")
last = [open(f"{out}/log_{group}_{i}.txt").read().strip().splitlines()[-1] for i in range(3)]; print("\n".join(last))
codes = {l.split("Code ")[1] for l in last}; assert len(codes) == 1 and "CHANGED" not in next(iter(codes)), codes
parts = [f"{out}/scores_{group}_{i}.ndjson" for i in range(3)]
with open(f"{out}/scores_{group}.ndjson", "w", encoding="utf8") as o:
    for f in parts: o.write(open(f, encoding="utf8").read())
r = pd.read_json(f"{out}/scores_{group}.ndjson", lines=True); want = sum(1 for _ in open(f"{out}/companies_{group}.ndjson", encoding="utf8"))
assert len(r) == want == r.id.nunique(), (len(r), want)
s = 1 - r.through_share; day = r.average_runs_out_day
S = dict(group=group, companies=len(r), errors=int(r["error"].notna().sum()) if "error" in r else 0, code=next(iter(codes)), years_each=10000, seconds_each=round(float(r.ms.mean()) / 1000, 3),
         average_year_runs_out=round(float(day.notna().mean()), 4), day=day.describe().round(1).to_dict(), share_of_years=dict(zero=round(float((s == 0).mean()), 4), all=round(float((s == 1).mean()), 4), mean=round(float(s.mean()), 4), quartiles=[round(float(x), 4) for x in s.quantile([.25, .5, .75])]),
         blows_needed={str(k): int(v) for k, v in r.blows_needed.value_counts(dropna=False).sort_index().items()}, different_values_of_the_share=int(s.nunique()),
         runs_out_with_no_blow_but_gets_through_over_half=int((day.notna() & (r.through_share > .5)).sum()), not_a_number=int(r[["through_share", "smallest_room"]].isna().sum().sum()))
json.dump(S, open(f"{out}/run_{group}.json", "w"), indent=1); print(json.dumps(S, indent=1))
for f in parts: os.remove(f)
