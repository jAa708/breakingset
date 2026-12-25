"""Looks for every quotation of cases.json in the paper that it comes from, letter by letter, and counts again.

    python check_quotes.py --papers FOLDER            the folder where the papers are saved
    python check_quotes.py --papers FOLDER --fetch    downloads the ones that are missing (one a second)

Only spaces, line breaks and hyphens are forgiven. Capital letters, commas and figures must be the same.
The file must also be the same one that was read (SHA-256); if its site changed it, that is said and the words are looked for anyway.

It also stops if a company without a name has something that leads to it (a link, a paper, a quotation, a day or a month), if an event
has no label, if a blow is not one of the fifteen, or if the counts of the file are not the ones that come out of its cases.
"""
import argparse, collections, hashlib, html, json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
BLOWS = os.path.join(HERE, "..", "..", "data", "blows.json")


def flat(s):
    return re.sub(r"[\s\-\u2010\u2011\u00ad]+", "", s)


def text_of(path):
    if path.lower().endswith(".pdf"):
        import pymupdf
        return "\n".join(p.get_text() for p in pymupdf.open(path))
    raw = open(path, encoding="utf-8", errors="replace").read()
    raw = re.sub(r"<(script|style)\b.*?</\1>", " ", raw, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", " ", raw))


def counted(cases):
    events = [(c, l) for c in cases for l in c["line"] if l["kind"] == "came"]
    fit = lambda where: dict(collections.Counter(l["fit"] for c, l in events if where in (None, c["where"])))
    return {
        "companies": len(cases), "closed": sum(bool(c["closed"]) for c in cases), "reorganised": sum(not c["closed"] for c in cases),
        "named": sum(c["named"] for c in cases), "several": sum(c["reasons"] > 1 for c in cases), "one": sum(c["reasons"] == 1 for c in cases),
        "none": sum(c["reasons"] == 0 for c in cases), "court_papers_not_read": sum(c["court_read"] is False for c in cases), "events": len(events),
        "fit": fit(None), "fit_uk": fit("United Kingdom"), "fit_us": fit("United States"), "lender": sum(c["lender"] for c in cases),
        "weak_before": sum(c["weak_before"] for c in cases), "quotes": sum(bool(l["quote"]) for c in cases for l in c["line"]),
    }


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--papers", required=True)
    a.add_argument("--cases", default=os.path.join(HERE, "cases.json"))
    a.add_argument("--fetch", action="store_true")
    o = a.parse_args()
    data = json.load(open(o.cases, encoding="utf-8"))
    ids = {b["id"] for b in json.load(open(BLOWS, encoding="utf-8"))["blows"]}
    bad, found, texts = [], 0, {}

    for pid, p in data["papers"].items():
        f = os.path.join(o.papers, p["file"])
        if not os.path.exists(f) and o.fetch:
            os.makedirs(os.path.dirname(f), exist_ok=True)
            agent = "research-check admin@example.com" if "sec.gov" in p["url"] else "research-check"
            subprocess.run(["curl", "-sL", "-A", agent, "-m", "120", "-o", f, p["url"]])
            time.sleep(1)
        if not os.path.exists(f):
            bad.append(f"{pid}: the paper is not in the folder")
            continue
        texts[pid] = f
        if hashlib.sha256(open(f, "rb").read()).hexdigest() != p["sha256"]:
            print(f"note: {pid} is not the same file that was read (its site may have changed it)")

    def look(quote, pid, who):
        nonlocal found
        if len(quote.split()) > 15:
            bad.append(f"{who}: more than 15 words: {quote}")
        if pid in texts:
            if flat(quote) in flat(text_of(texts[pid])):
                found += 1
                print(f"found: {who}: {quote}")
            else:
                bad.append(f"{who}: NOT FOUND in {pid}: {quote}")

    for c in data["cases"]:
        if len([l for l in c["line"] if l["quote"]]) > 2:
            bad.append(f"{c['id']}: more than two quotations")
        if not c["today"].get("looked_up"):
            bad.append(f"{c['id']}: nobody looked up how it is today")
        if not c["named"]:
            if c["name"] or c["today"].get("url") or c["today"].get("source") or any(
                    l["url"] or l["source"] or l["paper"] or l["page"] or l["quote"] or l.get("signed") or not re.fullmatch(r"\d{4}|\d{3}0s", l["date"] or "2020") for l in c["line"]):
                bad.append(f"{c['id']}: a company without a name has something that leads to it")
        for l in c["line"]:
            if l["kind"] == "came":
                if not l["label"]:
                    bad.append(f"{c['id']}: an event without a label")
                if l["fit"] not in ("ours", "roughly", "not") or (l["fit"] == "not") != (l["blow"] is None):
                    bad.append(f"{c['id']}: {l['label']}: the blow and its fit do not agree")
                if l["blow"] and l["blow"] not in ids:
                    bad.append(f"{c['id']}: {l['blow']} is not one of the fifteen")
                if l["fit"] != "ours" and not l["why"]:
                    bad.append(f"{c['id']}: {l['label']}: it does not say why")
            if l["quote"]:
                look(l["quote"], l["paper"], c["id"])
    of_cases = found
    for k in data["beside"]:
        look(k["quote"], k["paper"], "beside the cases")
    now = counted(data["cases"])
    if now != data["counts"]:
        bad.append(f"the counts are not the ones of the cases: {now}")

    print(f"\n{of_cases} of {now['quotes']} quotations of the {now['named']} named companies found letter by letter, and {found - of_cases} of {len(data['beside'])} beside them")
    print(json.dumps(now))
    for b in bad:
        print("FAIL", b)
    print("all right" if not bad else f"{len(bad)} faults")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
