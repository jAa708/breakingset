# Fingerprints of what is fixed before the outcomes are joined.   seal.py <workshop> write|check
import hashlib, os, sys
here = os.path.dirname(os.path.abspath(__file__)); top = os.path.dirname(here); seal = top + "/SEAL.txt"
FILES = ["REGISTRO.md"] + ["scripts/" + f for f in ("01_extra_tags.py", "02_translate.py", "translate.py", "test_translate.py", "03_checks.py", "04_run.py", "05_measure.py", "run.ts", "average.ts", "same_as_page.ts", "freeze.sh")]
h = lambda b: hashlib.sha256(b.replace(b"\r\n", b"\n")).hexdigest()
now = {f: h(open(top + "/" + f, "rb").read()) for f in FILES} | {"companies_test.ndjson (workshop)": h(open(sys.argv[1] + "/companies_test.ndjson", "rb").read())}
if sys.argv[2] == "write": open(seal, "w", encoding="utf8", newline="\n").write("SHA-256 of what was fixed before any score of this program was joined to any outcome (line ends as \\n)\n" + "".join(f"{v}  {k}\n" for k, v in now.items())); print("sealed", len(now))
else:
    old = dict(reversed(l.split("  ", 1)) for l in open(seal, encoding="utf8").read().splitlines()[1:]); bad = [k for k in now if old.get(k) != now[k]]; print("the same" if not bad else f"changed: {bad}"); sys.exit(bool(bad))
