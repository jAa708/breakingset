# The search answers with small gaps; ask month by month, three passes, and keep the union.
import requests, json, os, time, calendar
UA={"User-Agent":"research-tool contact@example.com","Accept-Encoding":"gzip"}
RAW=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","raw","fts")
S=requests.Session(); S.headers.update(UA); allh={}
for f in ("item103_run1.json","item103.json"):
    allh.update({k:v for k,v in json.load(open(f"{RAW}/{f}")).items() if "1.03" in v["items"]})
print("start",len(allh))
for ps in range(3):
    n0=len(allh); tt=0
    for y in range(2016,2027):
        for m in range(1,13):
            fr=0
            while True:
                j={}
                for k in range(6):
                    time.sleep(0.25)
                    try: r=S.get(f"https://efts.sec.gov/LATEST/search-index?q=&forms=8-K&items=1.03&dateRange=custom&startdt={y}-{m:02d}-01&enddt={y}-{m:02d}-{calendar.monthrange(y,m)[1]}&from={fr}",timeout=60); j=r.json()
                    except Exception: j={}
                    if "hits" in j: break
                    time.sleep(1.5)
                if "hits" not in j: print("no answer",y,m); break
                h=j["hits"]["hits"]; tot=j["hits"]["total"]["value"]
                for x in h:
                    if "1.03" in x["_source"]["items"]: allh[x["_id"]]=x["_source"]
                fr+=100
                if fr>=tot or not h: tt+=tot; break
    print("pass",ps,"total reported",tt,"union",len(allh),"new",len(allh)-n0,flush=True)
    json.dump(allh,open(RAW+"/item103_union.json","w"))
    if len(allh)==n0: break
