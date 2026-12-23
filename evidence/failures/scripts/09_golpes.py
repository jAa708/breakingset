# Step 5: alone or together. Average path + severe blows (upper end of each range) in month 1, 12 months.
from comun import *
cfg=json.load(open(B+"/clean/parametros.json")); NM=["largest customer leaves (-35 %)","input costs +20 % for 6 months","one month stopped + 5 % of revenue","half of receivables unpaid","lender calls the debt due","claim or repair, 10 % of costs","demand -30 % for 9 months"]
out={}
for tag,f in (("test 2022-2024","prueba_puntajes"),("fit 2017-2021","ajuste_puntajes")):
    d=pd.read_parquet(f"{B}/clean/{f}.parquet"); g=golpes(prepara(d),cfg["m"]); d["k"]=g[:,0]; d["b1"]=g[:,1]; d["b2"]=g[:,2]
    d["rk"]=d.s12.rank(pct=True,method="average"); cut=d.s12.quantile(.9); d["caught"]=d.s12>=cut
    def sh(x): return dict(n=len(x),**{k:round(float((x.k==v).mean()),4) for v,k in enumerate(["falls_with_no_blow","one_blow","only_two_together","not_even_two"])})
    for nm,h in (("all sizes",d),("revenue 1M+",d[d.has_rev])):
        for y in("y12","y18"):
            out[f"{tag} | {nm} | {y} | failures caught (riskiest 10 %)"]=sh(h[(h[y]==1)&h.caught]); out[f"{tag} | {nm} | {y} | all failures"]=sh(h[h[y]==1])
        out[f"{tag} | {nm} | companies that did not fail"]=sh(h[h.y18==0])
    p=d[(d.y18==1)&(d.k==2)]; out[f"{tag} | pairs among failures"]=[f"{NM[int(a)]} + {NM[int(b)]}: {c}" for (a,b),c in p.groupby(["b1","b2"]).size().sort_values(ascending=False).items()]
    d["m2"]=pd.cut(d.k,[-1,0,1,2,3],labels=["no blow","one","two","more"]); out[f"{tag} | failure rate 12m by blows needed"]={str(k):[int(v["sum"]),int(v["size"]),round(v["mean"],4)] for k,v in d.groupby("m2").y12.agg(["sum","size","mean"]).iterrows()}
json.dump(out,open(B+"/clean/golpes.json","w"),indent=1); print(json.dumps(out,indent=1))
