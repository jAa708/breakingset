# Fingerprints of what is fixed before the outcome is joined.   seal.py <workshop> write|check
import hashlib, os, sys
top = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); seal = top + "/SEAL.txt"
FILES = ["PLAN.md"] + ["scripts/" + f for f in ("rebuild.py", "link.py", "rulers.py", "01_checks.py", "02_run.py", "03_measure.py", "say.py", "test_rebuild.py", "test_say.py", "run.ts", "average.ts", "same_as_page.ts")]
MADE = ["companies_5.ndjson", "companies_4.ndjson", "companies_5_factory.ndjson", "companies_5_services.ndjson", "links.json"]      # the rebuilt companies and who is who from year to year
h = lambda p: hashlib.sha256(open(p, "rb").read().replace(b"\r\n", b"\n")).hexdigest(); now = {f: h(f"{top}/{f}") for f in FILES} | {f + " (workshop)": h(f"{sys.argv[1]}/{f}") for f in MADE}
if sys.argv[2] == "write": open(seal, "w", encoding="utf8", newline="\n").write("SHA-256 of what was fixed before any score was joined to the outcome (line ends as \\n)\n" + "".join(f"{v}  {k}\n" for k, v in now.items())); print("sealed", len(now))
else: old = dict(reversed(l.split("  ", 1)) for l in open(seal, encoding="utf8").read().splitlines()[1:]); bad = [k for k in now if old.get(k) != now[k]]; print("the same" if not bad else f"changed: {bad}"); sys.exit(bool(bad))
