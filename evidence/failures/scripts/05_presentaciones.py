# Filing history of every company of the universe: item 1.03, last annual/quarterly report, forms 15 and 25.
import requests, json, os, time, threading, pandas as pd, sys
from concurrent.futures import ThreadPoolExecutor
UA={"User-Agent":"research-tool contact@example.com","Accept-Encoding":"gzip"}
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos"); D=B+"/raw/subs.jsonl"
u=pd.read_parquet(B+"/clean/universo.parquet",columns=["cik"]).cik.unique()
done=set()
if os.path.exists(D):
    for l in open(D,encoding="utf8"): done.add(json.loads(l)["cik"])
todo=[int(c) for c in u if int(c) not in done]; print(len(u),"companies,",len(todo),"to ask",flush=True)
lock=threading.Lock(); nxt=[time.time()]; nb=[0]; g=open(D,"a",encoding="utf8"); loc=threading.local()
def slot():
    with lock:
        t=max(nxt[0],time.time()); nxt[0]=t+0.18
    time.sleep(max(0,t-time.time()))
def one(c):
    if not hasattr(loc,"s"): loc.s=requests.Session(); loc.s.headers.update(UA)
    for i in range(4):
        slot()
        try: r=loc.s.get(f"https://data.sec.gov/submissions/CIK{c:010d}.json",timeout=60,stream=True); raw=r.raw.read(decode_content=False)
        except Exception: time.sleep(2); continue
        if r.status_code==200:
            import gzip
            try: j=json.loads(gzip.decompress(raw) if raw[:2]==b"\x1f\x8b" else raw)
            except Exception: continue
            f=j["filings"]["recent"]; keep=[]
            for fo,fd,rd,it,ac,pd_ in zip(f["form"],f["filingDate"],f["reportDate"],f["items"],f["accessionNumber"],f["primaryDocument"]):
                if fo in("10-K","10-KT","10-Q","10-QT","10-K/A","20-F","40-F") or fo.startswith("15") or fo.startswith("25") or (fo.startswith("8-K") and any(x in it for x in("1.03","2.01","5.01"))): keep.append([fo,fd,rd,it,ac,pd_])
            o=dict(cik=c,name=j["name"],sic=j.get("sic"),sicd=j.get("sicDescription"),tickers=j.get("tickers"),former=[x["name"] for x in j.get("formerNames",[])],oldest=min(f["filingDate"]) if f["filingDate"] else None,more=len(j["filings"]["files"]),keep=keep)
            with lock: g.write(json.dumps(o)+"\n"); nb[0]+=len(raw)
            return 1
        if r.status_code==404: return 0
        time.sleep(2*(i+1))
    return 0
t0=time.time(); ok=0
with ThreadPoolExecutor(5) as ex:
    for k,r in enumerate(ex.map(one,todo)):
        ok+=r
        if k%500==0: print(k,ok,nb[0]//1_000_000,"MB",int(time.time()-t0),"s",flush=True)
        if nb[0]>200e6: print("budget reached"); os._exit(0)
g.close(); print("done",ok,nb[0]//1_000_000,"MB",int(time.time()-t0),"s")
