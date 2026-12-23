# Every report of the population of the first test as a company of the engine. Reads only accounts and the list of reports: no outcome, no score.
import argparse, json, os
import pandas as pd
from translate import translate

LIST = ["split", "snapshot", "report_id"]                # the only columns read from the table of the first test


def accounts(first_test, extra):
    keep = pd.read_parquet(first_test + "/tabla_limpia.parquet", columns=LIST)
    u = pd.read_parquet(first_test + "/datos/clean/universo.parquet")
    d = keep.merge(u, left_on="report_id", right_on="adsh", validate="1:1").merge(pd.read_parquet(extra), on="adsh", how="left", validate="1:1")
    assert len(d) == len(keep)
    return d.sort_values(["snapshot", "cik"]).reset_index(drop=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--first-test", required=True); p.add_argument("--extra", required=True); p.add_argument("--out", required=True)
    a = p.parse_args(); os.makedirs(a.out, exist_ok=True)
    d = accounts(a.first_test, a.extra); notes = []
    files = {s: open(f"{a.out}/companies_{s}.ndjson", "w", encoding="utf8", newline="\n") for s in ("fit", "test")}
    for r in d.to_dict("records"):
        company, context, n = translate(r)
        files[r["split"]].write(json.dumps(dict(id=r["adsh"], company=company, context=context, costs=n["yearly_costs"]), allow_nan=False) + "\n")
        notes.append(dict(adsh=r["adsh"], cik=int(r["cik"]), split=r["split"], snapshot=int(r["snapshot"]), sector=company["sector"], people=context["people"], cash=company["cash"],
                          collect_days=company["customers"][0]["pays_in_days"], pay_days=company["suppliers"][0]["paid_in_days"] if company["suppliers"] else None, stock_days=company["suppliers"][0]["stock_days"] if company["suppliers"] else None,
                          rate=company["line"]["rate_year"], variable=company["other_variable_rate"], **n))
    for f in files.values(): f.close()
    t = pd.DataFrame(notes); t.to_parquet(a.out + "/notes.parquet", index=False)
    print(t.groupby(["split", "snapshot"]).size().to_string())
