# Quarterly frames (history of revenue, operating result, assets) + full list of 8-K filings with item 1.03
import requests, json, os, time, gzip
UA={"User-Agent":"research-tool contact@example.com","Accept-Encoding":"gzip"}
RAW=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","raw")
os.makedirs(RAW+"/frames",exist_ok=True); os.makedirs(RAW+"/fts",exist_ok=True)
S=requests.Session(); S.headers.update(UA)
def get(u,n=6):
    for i in range(n):
        time.sleep(0.34)
        try: r=S.get(u,timeout=60)
        except Exception as e: time.sleep(2); continue
        if r.status_code==200: return r
        if r.status_code==404: return None
        time.sleep(1.5*(i+1))
    print("FAILED",u,flush=True); return None
# item 1.03 list, by half-year
allh={}
for y in range(2016,2027):
    for a,b in (("01-01","06-30"),("07-01","12-31")):
        fr=0
        while True:
            for k in range(6):
                r=get(f"https://efts.sec.gov/LATEST/search-index?q=&forms=8-K&items=1.03&dateRange=custom&startdt={y}-{a}&enddt={y}-{b}&from={fr}")
                j=r.json() if r is not None else {}
                if "hits" in j: break
                time.sleep(1.5)
            h=j["hits"]["hits"]; tot=j["hits"]["total"]["value"]
            for x in h: allh[x["_id"]]=x["_source"]
            fr+=100
            if fr>=tot or not h: break
        print(y,a,tot,len(allh),flush=True)
json.dump(allh,open(RAW+"/fts/item103.json","w"))
C=["Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","RevenueFromContractWithCustomerIncludingAssessedTax","SalesRevenueNet","OperatingIncomeLoss","NetIncomeLoss"]
nb=0
for c in C:
    for y in range(2015,2025):
        if c=="SalesRevenueNet" and y>2018: continue
        if c.startswith("RevenueFrom") and y<2016: continue
        for q in range(1,5):
            p=f"{RAW}/frames/{c}_{y}Q{q}.json.gz"
            if os.path.exists(p): continue
            r=get(f"https://data.sec.gov/api/xbrl/frames/us-gaap/{c}/USD/CY{y}Q{q}.json")
            if r is None: continue
            b=gzip.compress(r.content); nb+=len(b); open(p,"wb").write(b)
    print(c,nb//1000,"kB",flush=True)
for y in range(2017,2027):
    for q in range(1,5):
        p=f"{RAW}/frames/AssetsI_{y}Q{q}.json.gz"
        if os.path.exists(p): continue
        r=get(f"https://data.sec.gov/api/xbrl/frames/us-gaap/Assets/USD/CY{y}Q{q}I.json")
        if r is None: continue
        b=gzip.compress(r.content); nb+=len(b); open(p,"wb").write(b)
print("done",nb//1000,"kB")
