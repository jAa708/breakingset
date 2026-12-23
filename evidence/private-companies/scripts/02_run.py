# The program of the page over a file of rebuilt companies, in three processes, with frozen code.     02_run.py <workshop> <name of the run> <file of companies> [how many]
import json, os, subprocess, sys
import pandas as pd
W, name, src = sys.argv[1:4]; few = ["--limit", str(int(sys.argv[4]) // 3)] if len(sys.argv) > 4 else []; here = os.path.dirname(os.path.abspath(__file__)); out = f"{W}/scores_{name}.ndjson"
if os.path.exists(out): sys.exit(f"{name}: already run once")
jobs = [subprocess.Popen(["node", here + "/run.ts", src, f"{out}.{i}", "--part", f"{i}/3", *few], env=dict(os.environ, STRESS_ROOT=W + "/frozen"), stdout=open(f"{W}/log_{name}_{i}.txt", "w")) for i in range(3)]
if any([j.wait() for j in jobs]): sys.exit("One of the three stopped: see the logs")
last = [open(f"{W}/log_{name}_{i}.txt").read().strip().splitlines()[-1] for i in range(3)]; codes = {l.split("Code ")[1] for l in last}; assert len(codes) == 1 and "CHANGED" not in next(iter(codes)), codes
with open(out, "w", newline="\n") as o: o.writelines(open(f"{out}.{i}").read() for i in range(3))
for i in range(3): os.remove(f"{out}.{i}")
r = pd.read_json(out, lines=True); want = sum(1 for _ in open(src)); assert r.id.is_unique and (few or len(r) == want); s = 1 - r.through_share
S = dict(run=name, companies=len(r), errors=int(r["error"].notna().sum()) if "error" in r else 0, code=next(iter(codes)), seconds_each=round(float(r.ms.mean()) / 1000, 3), average_year_runs_out=round(float(r.average_runs_out_day.notna().mean()), 4), no_year_runs_out=round(float((s == 0).mean()), 4), every_year_runs_out=round(float((s == 1).mean()), 4), mean_share=round(float(s.mean()), 4), blows_needed={str(k): int(v) for k, v in r.blows_needed.value_counts().sort_index().items()})
json.dump(S, open(f"{W}/run_{name}.json", "w"), indent=1); print(json.dumps(S))
