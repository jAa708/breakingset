# Early look, FIT YEARS ONLY (2017-2019, 2021), outcome from the search list alone. To see that the pieces work.
from comun import *
import time
u=pd.read_parquet(B+"/clean/universo.parquet"); u=u[u.Y<=2021].reset_index(drop=True)
ev={}
for v in json.load(open(B+"/raw/fts/item103_union.json")).values():
    for c in v["ciks"]: ev.setdefault(int(c),[]).append(pd.Timestamp(v["file_date"]))
f=pd.to_datetime(u.filed.astype(str)); dd=[]; pr=[]
for c,t in zip(u.cik,f):
    e=sorted(ev.get(int(c),[])); pr.append(any(0<=(t-x).days<=730 for x in e)); n=[(x-t).days for x in e if x>t]; dd.append(n[0] if n else np.nan)
u["ev_days"]=dd; u=u[~np.array(pr)].reset_index(drop=True); y=(u.ev_days<=365).astype(int); y18=(u.ev_days<=548).astype(int)
print(pd.DataFrame(dict(Y=u.Y,y=y,y18=y18)).groupby("Y").agg(["size","sum"]).to_string())
A=prepara(u)
for cfg in ((.5,.1,1.,0.),(.5,.25,1.,0.),(.5,0.,1.,0.),(.3,.25,1.,0.),(.9,.25,1.,0.),(.5,.25,1.,1.),(.5,.25,2.,0.),(.5,.25,.5,0.)):
    s=simula(A,*cfg,120,777,FREQ,12)[:,0]; print(cfg,[round(auc(y[u.Y==k],s[u.Y==k]),3) for k in(2017,2018,2019,2021)],"pooled",round(auc(y,s),3),"top10",round(top(y,s),3),"mean",s.mean().round(3))
for n,v in {"burn":-u.burn_months.clip(upper=1e6),"cost":-u.cost_months,"Z":-u.Zpp,"cash/cl":-u.cash_cl,"debt due/cash":u.D1/u.C0.clip(lower=1),"debt/TA":(u.D1+u.DL)/u.TA,"size":u.TA}.items(): print(n,[round(auc(y[u.Y==k],v[u.Y==k]),3) for k in(2017,2018,2019,2021)],"pooled",round(auc(y,v),3),"top10",round(top(y,v),3))
