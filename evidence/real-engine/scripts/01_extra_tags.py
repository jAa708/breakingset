# A few more figures of the same annual reports, read from the same files of the SEC that the first test used (figures as first filed):
# interest and taxes really paid, and dividends. The first test kept one number for interest that could be interest earned.
# Reads: <raw>/<yyyyqn>_sub.txt.gzraw and _num.txt.gzraw. Writes one light table. No outcomes are touched here.
import argparse, io, os, zlib
import pandas as pd

TAGS = dict(
    int_paid=["InterestPaidNet", "InterestPaid"],                                        # cash-flow statement
    int_exp=["InterestExpense", "InterestExpenseNonoperating", "InterestExpenseDebt"],   # income statement; never the net figure
    tax_paid=["IncomeTaxesPaidNet", "IncomeTaxesPaid"],
    div=["PaymentsOfDividends", "PaymentsOfDividendsCommonStock", "PaymentsOfOrdinaryDividends"],
)
TAG = {t.encode(): (k, i) for k, v in TAGS.items() for i, t in enumerate(v)}


def lines(path):
    d, rest = zlib.decompressobj(-15), b""
    with open(path, "rb") as f:
        while chunk := f.read(8 << 20):
            parts = (rest + d.decompress(chunk)).split(b"\n")
            rest = parts.pop()
            yield from parts
    rest += d.flush()
    if rest:
        yield from rest.split(b"\n")


def quarter(raw, q, wanted):
    """Yearly values of the closing year (a year of four quarters that ends within a month of the closing date), without segments or co-registrants."""
    rec, cols = [], None
    for l in lines(os.path.join(raw, q + "_num.txt.gzraw")):
        x = l.split(b"\t")
        if cols is None:
            cols = {c.decode().strip(): i for i, c in enumerate(x)}
            ia, it, iday, iq, iu, iseg, ic, iv = [cols[c] for c in ("adsh", "tag", "ddate", "qtrs", "uom", "segments", "coreg", "value")]
            continue
        if len(x) <= iv:
            continue
        t = TAG.get(x[it])
        if t is None:
            continue
        end = wanted.get(x[ia])
        if end is None or x[iu] != b"USD" or x[iseg] or x[ic] or not x[iv] or x[iq] != b"4":
            continue
        day = int(x[iday])
        if abs((end // 10000 * 12 + end // 100 % 100) - (day // 10000 * 12 + day // 100 % 100)) <= 1:
            rec.append((x[ia].decode(), t[0], t[1], float(x[iv])))
    return rec


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--first-test", required=True, help="folder of the first test (quiebras)")
    a.add_argument("--out", required=True)
    a = a.parse_args()
    u = pd.read_parquet(a.first_test + "/datos/clean/universo.parquet", columns=["adsh", "period"])
    wanted = {k.encode(): int(v) for k, v in zip(u.adsh, u.period)}
    raw, rec = a.first_test + "/datos/raw/fsds", []
    for f in sorted(os.listdir(raw)):
        if f.endswith("_num.txt.gzraw"):
            r = quarter(raw, f[:6], wanted)
            rec += r
            print(f[:6], len(r), flush=True)
    n = pd.DataFrame(rec, columns=["adsh", "k", "i", "v"]).sort_values(["adsh", "k", "i"]).drop_duplicates(["adsh", "k"])
    w = n.pivot(index="adsh", columns="k", values="v").reset_index()
    w.to_parquet(a.out)
    print(len(u), "reports;", {k: round(float(w[k].notna().sum() / len(u)), 3) for k in TAGS})
