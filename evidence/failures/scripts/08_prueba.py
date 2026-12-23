# THE TEST. Snapshots 2022, 2023 and 2024. Runs once: it refuses to run if a result is already saved.
from comun import *
import joblib, sys
OUT=B+"/clean/prueba.json"
if os.path.exists(OUT) and "--repetir-solo-lectura" not in sys.argv: sys.exit("already used")
M=joblib.load(B+"/clean/ajustado.joblib"); cfg=M["cfg"]; rng=np.random.default_rng(20261223)
d=carga([2022,2023,2024]); A=prepara(d); s=simula(A,*cfg.values(),2000,20261223,FREQ); d["s12"]=s[:,0]; d["s18"]=s[:,1]; sb=simula(A,*cfg.values(),2000,20261223,FREQ,18,M["cov"]); d["sB"]=sb[:,0]; d["sB18"]=sb[:,1]
z=simula(A,cfg["rho_w"],cfg["pi"],0.,cfg["m"],2000,20261223,FREQ); d["s0"]=z[:,0]; d["s018"]=z[:,1]; d["r_avg"]=-promedio(A)
X=d[RAT].clip(M["lo"],M["hi"],axis=1); Xc=np.c_[X,lg(d.s12)]
d["logit"]=M["L"].predict_proba(M["sc"].transform(X))[:,1]; d["logit_sim"]=M["L2"].predict_proba(M["sc2"].transform(Xc))[:,1]; d["gb"]=M["H"].predict_proba(X)[:,1]
d["p12"]=M["P"].predict_proba(lg(d.s12).to_numpy()[:,None])[:,1]; d["p18"]=M["P18"].predict_proba(lg(d.s18).to_numpy()[:,None])[:,1]
d["r_burn"]=-d.burn_months.clip(upper=1e6); d["r_cost"]=-d.cost_months; d["r_z"]=-d.Zpp; d["r_cl"]=-d.cash_cl
N={"s":"Simulation (share of futures that run out of cash)","sB":"Simulation B (long debt can be called)","s0":"Simulation without random blows","r_avg":"Same inputs, one average future (no simulation)","r_burn":"Months of cash at current burn","r_cost":"Months of costs held in cash","r_z":"Altman Z''","r_cl":"Cash / current liabilities","logit":"Logistic regression on ratios","logit_sim":"Logistic on ratios + simulation","gb":"Gradient boosting on ratios"}
def bloque(e,y,sim,nb=2000,tag=""):
    Y=e[y].to_numpy(); S={k:e[sim if k=="s" else ({"sB":"sB18","s0":"s018"}.get(k,k) if sim=="s18" else k)].to_numpy(float) for k in N}
    by=e.groupby("cik").indices; keys=list(by); idx=[by[k] for k in keys]; B_={k:[] for k in N}; T_={k:[] for k in N}
    for b in range(nb):
        ii=np.concatenate([idx[j] for j in rng.integers(0,len(idx),len(idx))]); yy=Y[ii]
        for k in N: B_[k].append(auc(yy,S[k][ii])); T_[k].append(top(yy,S[k][ii]))
    out=[]
    for k in N:
        q=lambda v: [round(float(x),4) for x in np.nanpercentile(v,[2.5,97.5])]
        dif=np.array(B_["s"])-np.array(B_[k]); dt=np.array(T_["s"])-np.array(T_[k])
        out.append(dict(rule=N[k],auc=round(float(auc(Y,S[k])),4),auc_ci=q(B_[k]),top10=round(float(top(Y,S[k])),4),top10_ci=q(T_[k]),sim_minus_rule=round(float(auc(Y,S["s"])-auc(Y,S[k])),4),dif_ci=q(dif),top10_dif_ci=q(dt)))
    ls=np.array(B_["logit_sim"])-np.array(B_["logit"])
    perm=[auc(rng.permutation(Y),S["s"]) for _ in range(1000)]
    return dict(sample=tag,companies=int(e.cik.nunique()),rows=len(e),failures=int(Y.sum()),rate=round(float(Y.mean()),5),rules=out,adding_simulation_to_logistic=dict(dif=round(float(auc(Y,S["logit_sim"])-auc(Y,S["logit"])),4),ci=[round(float(x),4) for x in np.nanpercentile(ls,[2.5,97.5])]),chance=[round(float(x),4) for x in np.percentile(perm,[2.5,50,97.5])],top_decile_n=int(round(.1*len(e))))
def calib(e,y,raw,cor):
    e=e.copy(); e["t"]=pd.qcut(e[raw].rank(method="first"),10,labels=False)+1
    return e.groupby("t").agg(n=(y,"size"),simulated=(raw,"mean"),corrected=(cor,"mean"),failed=(y,"mean"),failures=(y,"sum")).round(4).reset_index().to_dict("records")
R=dict(cfg=cfg,flow=d.groupby("Y").agg(n=("y12","size"),f12=("y12","sum"),f18=("y18","sum")).reset_index().to_dict("records"))
R["blocks"]=[bloque(d,"y12","s12",tag="all, 12 months (PRIMARY)"),bloque(d,"y18","s18",tag="all, 18 months"),bloque(d[d.has_rev],"y12","s12",tag="revenue of 1 million or more, 12 months"),bloque(d[d.has_rev],"y18","s18",tag="revenue of 1 million or more, 18 months"),bloque(d[~d.has_rev],"y12","s12",tag="revenue under 1 million, 12 months")]
for y in(2022,2023,2024): R["blocks"].append(bloque(d[d.Y==y],"y12","s12",1000,f"snapshot {y}, 12 months"))
e=d[(d.stop.notna())&(d.y18==0)].copy(); e["st"]=((e.stop==1)&~e.stop_how.str.contains("merger")).astype(int); R["blocks"].append(bloque(e,"st","s18",1000,"stops reporting with no merger seen and no bankruptcy (separate outcome)"))
R["calibration12"]=calib(d,"y12","s12","p12"); R["calibration18"]=calib(d,"y18","s18","p18")
R["ties"]=dict(sim_zero=float((d.s12==0).mean()),burn_not_burning=float((d.ocf>=0).mean()))
json.dump(R,open(OUT,"w"),indent=1); d.to_parquet(B+"/clean/prueba_puntajes.parquet")
for b in R["blocks"]:
    print("\n##",b["sample"],"companies",b["companies"],"rows",b["rows"],"failures",b["failures"],"chance",b["chance"]); print(pd.DataFrame(b["rules"]).to_string(index=False)); print("adding sim",b["adding_simulation_to_logistic"])
print(pd.DataFrame(R["calibration12"]).to_string(index=False)); print(pd.DataFrame(R["calibration18"]).to_string(index=False)); print(R["ties"])
