# One row per company and snapshot, with the inputs of the simulation and the ratios. No outcomes here.
import os, glob, gzip, json, numpy as np, pandas as pd
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos")
d=pd.concat([pd.read_parquet(p) for p in sorted(glob.glob(B+"/clean/anual_20*.parquet"))],ignore_index=True)
d["cik"]=d.cik.astype(int); d["filed"]=d.filed.astype(int); d["period"]=d.period.astype(int)
flow={"Y":[]}
def step(n,x): flow["Y"].append((n,x.groupby("Y").size().to_dict())); return x
step("annual reports outside finance",d)
d=d.sort_values("filed").drop_duplicates(["cik","Y"]).reset_index(drop=True); step("one per company",d)
for c in ["cash","cst","sti","assets","ca","cl","liab","le","eq","re","ar","inv","ap","dcur","ltdc","stb","npc","cnc","cdc","loc","nrp","olc","lpc","ltdn","ltdt","cnn","npn","locn","rev","cogs","opex","costs","oi","ni","ebt","intr","da","sbc","imp","gimp","ocf","capex","tax"]:
    for s in ("","_p"):
        if c+s not in d: d[c+s]=np.nan
f=lambda c: d[c].fillna(0)
d["C0"]=np.where(d.cst.notna(),d.cst,d.cash+f("sti")); d["C0"]=d.C0.fillna(d.cash)
d["TA"]=d.assets.fillna(d["le"])
d["TL"]=d.liab.fillna(d["le"]-d["eq"]).fillna(d.TA-d["eq"])
d["E"]=d["eq"].fillna(d.TA-d.TL)
d["INT"]=d.intr.abs().fillna(0)
d["R"]=d.rev.clip(lower=0); d["Rp"]=d.rev_p.clip(lower=0)
oi=d.oi.fillna(d.rev-d.costs).fillna(d.rev-d.cogs-d.opex).fillna(-d.opex.where(d.rev.isna())).fillna(d.ebt+d.INT).fillna(d.ni+d.INT+f("tax"))
d["OI"]=oi; d["R"]=d.R.fillna(0); d["Rp"]=d.Rp.fillna(0)
d["NC"]=f("da").abs()+f("sbc").clip(lower=0)+np.maximum(f("imp"),f("gimp")).clip(lower=0)
d["DA"]=f("da").abs(); d["CAPEX"]=f("capex").clip(lower=0)
d["CASHOP"]=d.OI+d.NC                       # operating result before non-cash items
d["COST"]=(d.R-d.CASHOP)                     # yearly cash costs before interest
d["COST"]=np.where(d.COST>0,d.COST,np.nan); d["COST"]=d.COST.fillna(f("cogs")+f("opex"))
d["COST"]=np.maximum(d.COST,np.maximum(-f("ocf"),0))+d.INT
d["COGS"]=np.minimum(f("cogs").clip(lower=0),d.COST)
d["GM"]=np.where((d.R>0)&d.cogs.notna(),1-d.cogs/d.R.replace(0,np.nan),np.nan)
s=f("ltdc")+f("stb")+f("npc")+np.maximum(f("cnc"),f("cdc"))+f("loc")+f("nrp")+np.maximum(f("lpc"),f("olc"))
d["D1"]=np.maximum(d.dcur.fillna(0),s.where(d.dcur.isna(),0)); d["D1"]=np.minimum(d.D1,(d.cl).fillna(np.inf)).clip(lower=0)
lt=d.ltdn.fillna((d.ltdt-f("ltdc")).clip(lower=0)).fillna(f("cnn")+f("npn")+f("locn")); d["DL"]=np.minimum(lt,d.TL.fillna(np.inf)).clip(lower=0)
d["AR"]=f("ar").clip(lower=0); d["INV"]=f("inv").clip(lower=0)
d=step("assets 2 to 1,000 M",d[(d.TA>=2e6)&(d.TA<=1e9)])
d=step("some revenue or operating cost",d[(d.R>0)|(d.COST>0)])
d=step("cash, liabilities, equity, current items and result known",d[d.C0.notna()&d.TL.notna()&d.cl.notna()&d.ca.notna()&d.E.notna()&d.re.notna()&d.OI.notna()&d.ocf.notna()&(d.cl>0)&(d.TL>0)])
d=d.reset_index(drop=True)
# quarterly history
def frame(c,y,q):
    p=f"{B}/raw/frames/{c}_{y}Q{q}.json.gz"
    if not os.path.exists(p): return None
    j=json.loads(gzip.open(p).read()); return pd.DataFrame([(x["cik"],x["val"]) for x in j["data"]],columns=["cik","v"]).drop_duplicates("cik").set_index("cik").v
Q={}
for k,cs in (("rev",["Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","RevenueFromContractWithCustomerIncludingAssessedTax","SalesRevenueNet"]),("oi",["OperatingIncomeLoss"])):
    cols={}
    for y in range(2015,2025):
        for q in range(1,5):
            v=None
            for c in cs:
                x=frame(c,y,q)
                if x is not None: v=x if v is None else v.combine_first(x)
            if v is not None: cols[y*4+q-1]=v
    Q[k]=pd.DataFrame(cols)
allq=range(2015*4,2025*4)
for k in Q: Q[k]=Q[k].reindex(columns=allq)
sr=np.full(len(d),np.nan); sm=sr.copy(); nr=np.zeros(len(d)); nm=nr.copy(); gq=sr.copy()
for i,r in enumerate(d.itertuples()):
    if r.cik not in Q["rev"].index: continue
    last=(r.period//10000)*4+(r.period//100%100-1)//3     # calendar quarter of the year end
    if r.period//100%100 in (1,2): last-=1                # January/February closings
    last=min(last,2025*4-1)
    a=Q["rev"].loc[r.cik].reindex(range(last-11,last+1)).to_numpy(float).copy()
    m=Q["oi"].loc[r.cik].reindex(range(last-11,last+1)).to_numpy(float).copy() if r.cik in Q["oi"].index else np.full(12,np.nan)
    if r.period//100%100==12:
        for tot,arr in ((r.rev,a),(r.oi,m)):
            if np.isnan(arr[11]) and not np.isnan(arr[8:11]).any() and tot==tot: arr[11]=tot-arr[8:11].sum()
        for tot,arr in ((r.rev_p,a),(r.oi_p,m)):
            if np.isnan(arr[7]) and not np.isnan(arr[4:7]).any() and tot==tot: arr[7]=tot-arr[4:7].sum()
    a[~(a>1e4)]=np.nan
    g=np.clip(np.log(a[4:]/a[:-4]),-1.5,1.5); dg=np.diff(g); dg=dg[~np.isnan(dg)]
    if len(dg)>=3: sr[i]=np.sqrt(np.mean(dg**2)/2); nr[i]=len(dg)
    mm=np.clip(m/a,-3,1); g2=mm[4:]-mm[:-4]; g2=g2[~np.isnan(g2)]
    if len(g2)>=3: sm[i]=np.sqrt(np.mean(g2**2)/2); nm[i]=len(g2)
d["sr_own"]=sr; d["sm_own"]=sm; d["nr"]=nr; d["nm"]=nm
d["sic2"]=(d.sic//100).astype(int)
for o,n,lo,hi in (("sr_own","nr",.01,.6),("sm_own","nm",.005,.5)):
    x=d[o].clip(lo,hi); med=x.groupby([d.Y,d.sic2]).transform("median"); cnt=x.groupby([d.Y,d.sic2]).transform("count")
    allm=x.groupby(d.Y).transform("median"); peer=med.where(cnt>=5,allm); w=d[n]/(d[n]+4)
    d[o[:2]]=np.exp(w*np.log(x.fillna(peer))+(1-w)*np.log(peer))
# ratios
d["g"]=np.where((d.R>1e5)&(d.Rp>1e5),np.log(d.R.clip(lower=1)/d.Rp.clip(lower=1)),0.0)
d["burn_months"]=np.where(d.ocf<0,d.C0/(-d.ocf/12).replace(0,np.nan),np.inf)
d["cost_months"]=d.C0/(d.COST/12).replace(0,np.nan); d["cost_months"]=d.cost_months.fillna(1e3)
d["X1"]=(d.ca-d.cl)/d.TA; d["X2"]=d.re/d.TA; d["X3"]=d.OI/d.TA; d["X4"]=d.E/d.TL
d["Zpp"]=6.56*d.X1+3.26*d.X2+6.72*d.X3+1.05*d.X4
d["cash_cl"]=d.C0/d.cl
d["has_rev"]=d.R>=1e6
d.to_parquet(B+"/clean/universo.parquet")
t=pd.DataFrame({n:v for n,v in flow["Y"]}).T; print(t.to_string()); t.to_csv(B+"/clean/embudo.csv")
print(d[["C0","TA","TL","E","R","OI","ocf","COST","D1","DL","GM","sr","sm","nr","nm","burn_months","cost_months","Zpp","cash_cl","g"]].describe(percentiles=[.05,.25,.5,.75,.95]).T.to_string())
print(d.groupby("Y").has_rev.agg(["mean","size"]), "own quarters:",(d.nr>=3).mean(),(d.nm>=3).mean())
