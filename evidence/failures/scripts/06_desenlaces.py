# Joins the outcome. Each counted filing is opened; the text after "Item 1.03" is kept for reading.
import requests, json, os, time, re, html, pandas as pd, numpy as np, warnings; warnings.filterwarnings("ignore")
UA={"User-Agent":"research-tool contact@example.com","Accept-Encoding":"gzip"}
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos")
u=pd.read_parquet(B+"/clean/universo.parquet"); cs=set(int(c) for c in u.cik)
ev={}                                   # cik -> {adsh:(date,doc,source)}
fts=json.load(open(B+"/raw/fts/item103_union.json"))
for k,v in fts.items():
    ad,doc=k.split(":",1)
    for c in v["ciks"]:
        c=int(c)
        if c in cs: ev.setdefault(c,{})[ad]=(v["file_date"],doc,"search",len(v["ciks"]))
sub={}
for l in open(B+"/raw/subs.jsonl",encoding="utf8"):
    j=json.loads(l); sub[j["cik"]]=j
    for fo,fd,rd,it,ac,pdoc in j["keep"]:
        if fo.startswith("8-K") and "1.03" in it.split(","):
            o=ev.setdefault(j["cik"],{}).get(ac); ev[j["cik"]][ac]=(fd,pdoc,"both" if o else "history",o[3] if o else 1)
print("companies with history",len(sub),"of",len(cs),"| filings by source",pd.Series([x[2] for e in ev.values() for x in e.values()]).value_counts().to_dict())
dt=lambda s: pd.Timestamp(s)
# Read by hand: item 1.03 about a minor subsidiary (Avadel, Edison Nation, DarkPulse, Clearday, Gold Flora in Oct-2024) or filed under the wrong item (Luna, Zoom Telephonics, BitNile)
DROP=set(json.load(open(B+"/clean/excluidas_a_mano.json")))
KEEP={"0001415684-23-000001"}      # MusclePharm: scanned text without the words; its petition of December 2022 is public
rows=[]
for r in u.itertuples():
    f=pd.Timestamp(str(r.filed)); e=sorted((dt(x[0]),a,x[1],x[3]) for a,x in ev.get(int(r.cik),{}).items() if a not in DROP)
    prior=any(f-pd.Timedelta(days=730)<=x[0]<=f for x in e); nx=next((x for x in e if x[0]>f and (x[0]-f).days<=548),None)
    s=sub.get(int(r.cik)); stop=np.nan; how=""
    if s is not None:
        per=[dt(k[1]) for k in s["keep"] if k[0] in("10-K","10-KT","10-Q","10-QT","20-F","40-F")]
        if s["more"] and s["oldest"] and dt(s["oldest"])>f: stop=0.
        else:
            stop=float(not any(270<=(x-f).days<=548 for x in per))
            if stop:
                w=[k for k in s["keep"] if 0<(dt(k[1])-f).days<=548]
                how="+".join(sorted({"merger or change of control" if ("2.01" in k[3] or "5.01" in k[3]) else ("form 15" if k[0].startswith("15") else "form 25" if k[0].startswith("25") else "") for k in w if k[0].startswith(("15","25","8-K"))}-{""}))
    rows.append((r.adsh,prior,nx[0] if nx else pd.NaT,(nx[0]-f).days if nx else np.nan,nx[1] if nx else "",nx[2] if nx else "",stop,how))
o=pd.DataFrame(rows,columns=["adsh","prior103","ev_date","ev_days","ev_adsh","ev_doc","stop","stop_how"])
# open each filing
cache=B+"/raw/textos103.json"; tx=json.load(open(cache)) if os.path.exists(cache) else {}
S=requests.Session(); S.headers.update(UA)
m=o[o.ev_adsh.ne("")&~o.prior103].merge(u[["adsh","cik"]],on="adsh").drop_duplicates("ev_adsh")
for r in m.itertuples():
    if r.ev_adsh in tx: continue
    time.sleep(0.25)
    try:
        q=S.get(f"https://www.sec.gov/Archives/edgar/data/{r.cik}/{r.ev_adsh.replace('-','')}/{r.ev_doc}",timeout=60)
        if q.status_code!=200: tx[r.ev_adsh]=f"HTTP {q.status_code}"; continue
        t=re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",q.text))); i=re.search(r"item\s*1\.03[\s.:\u2013\u2014-]*bankruptcy",t,re.I) or None; tx[r.ev_adsh]=t[i.start():i.start()+1800] if i else "NO HEADING "+t[:9000]
    except Exception as e: tx[r.ev_adsh]="ERR "+str(e)[:80]
json.dump(tx,open(cache,"w"))
K=re.compile(r"petition|chapter\s*(7|11|15)|receiver|assignment for the benefit|CCAA|creditors.{0,3} arrangement|administrat(ion|or)|winding|insolven|liquidat|examinership",re.I)
o["ok"]=[(bool(K.search(tx.get(a,""))) or a in KEEP) if a else False for a in o.ev_adsh]
o.to_parquet(B+"/clean/desenlaces.parquet")
z=o.merge(u[["adsh","cik","name","Y"]],on="adsh"); z=z[~z.prior103]
print("already in bankruptcy, out:",o.prior103.sum())
print(z.groupby("Y").apply(lambda g: pd.Series(dict(n=len(g),f12=((g.ev_days<=365)&g.ok).sum(),f18=((g.ev_days<=548)&g.ok).sum(),no_keyword=((g.ev_days<=548)&~g.ok).sum(),stop=(g.stop==1).sum()))).to_string())
with open(B+"/clean/lectura103.txt","w",encoding="utf8") as g:
    for r in z[z.ev_adsh.ne("")].drop_duplicates("ev_adsh").sort_values("ev_date").itertuples(): g.write(f"[{r.ev_date.date()}] {r.name} | Y{r.Y} d{int(r.ev_days)} ok={r.ok} | {tx.get(r.ev_adsh,'')[:420]}\n")
