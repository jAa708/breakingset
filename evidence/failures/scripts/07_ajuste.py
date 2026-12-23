# Everything that is fitted, with snapshots 2017, 2018, 2019 and 2021 only.
from comun import *
import itertools, time, joblib
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier
d=carga([2017,2018,2019,2021]); assert d.Y.max()<=2021
print(d.groupby("Y").agg(n=("y12","size"),f12=("y12","sum"),f18=("y18","sum"),rev=("has_rev","mean")).to_string())
A=prepara(d); res=[]; t0=time.time()
for rho,pi,ka,m in itertools.product([.3,.5,.7,.9],[0,.1,.25,.5],[.5,1.,2.],[0.,.5,1.]):
    s=simula(A,rho,float(pi),ka,m,120,777,FREQ,12)[:,0]
    a=[auc(d.y12[d.Y==y],s[d.Y==y]) for y in (2017,2018,2019,2021)]; res.append((rho,pi,ka,m,*a,np.mean(a),s.mean()))
g=pd.DataFrame(res,columns=["rho_weak","pi","kappa","m","a2017","a2018","a2019","a2021","mean","avg_score"]).sort_values("mean",ascending=False)
g.to_csv(B+"/clean/rejilla_ajuste.csv",index=False); print("seconds",time.time()-t0); print(g.head(8).to_string()); print(g.tail(4).to_string()); print("spread of the 144",g["mean"].describe().to_dict())
b=g.iloc[0]; cfg=dict(rho_w=float(b.rho_weak),pi=float(b.pi),kappa=float(b.kappa),m=float(b.m))
gb_=[]
for cv in (0.,.01,.02,.04,.08,.15):
    x=simula(A,*cfg.values(),120,777,FREQ,12,cv)[:,0]; gb_.append((cv,np.mean([auc(d.y12[d.Y==y],x[d.Y==y]) for y in(2017,2018,2019,2021)]),top(d.y12,x)))
print("version B, monthly chance that long debt is called while losing cash:",gb_); cov=max(gb_[1:],key=lambda t:t[1])[0]; print("chosen",cov)
d["sB"]=simula(A,*cfg.values(),2000,20261223,FREQ,18,cov)[:,0]
s=simula(A,*cfg.values(),2000,20261223,FREQ); d["s12"]=s[:,0]; d["s18"]=s[:,1]
lo=d[RAT].quantile(.01); hi=d[RAT].quantile(.99); X=d[RAT].clip(lo,hi,axis=1); sc=StandardScaler().fit(X)
L=LogisticRegression(C=1,max_iter=2000).fit(sc.transform(X),d.y12)
Xc=np.c_[X,lg(d.s12)]; sc2=StandardScaler().fit(Xc); L2=LogisticRegression(C=1,max_iter=2000).fit(sc2.transform(Xc),d.y12)
H=HistGradientBoostingClassifier(max_iter=150,learning_rate=.05,max_leaf_nodes=8,min_samples_leaf=60,l2_regularization=5,random_state=1).fit(X,d.y12)
P=LogisticRegression(C=1e6).fit(lg(d.s12).to_numpy()[:,None],d.y12); P18=LogisticRegression(C=1e6).fit(lg(d.s18).to_numpy()[:,None],d.y18)
joblib.dump(dict(cfg=cfg,cov=cov,lo=lo,hi=hi,sc=sc,L=L,sc2=sc2,L2=L2,H=H,P=P,P18=P18),B+"/clean/ajustado.joblib"); json.dump(cfg,open(B+"/clean/parametros.json","w"))
R={"simulation":d.s12,"simulation B (long debt called)":d.sB,"months of cash (burn)":-d.burn_months.clip(upper=1e6),"months of costs in cash":-d.cost_months,"Altman Z''":-d.Zpp,"cash/current liabilities":-d.cash_cl,"logistic (in sample)":L.decision_function(sc.transform(X)),"logistic+simulation (in sample)":L2.decision_function(sc2.transform(Xc))}
print(pd.DataFrame({k:[auc(d.y12[d.Y==y],np.asarray(v)[d.Y==y]) for y in(2017,2018,2019,2021)]+[auc(d.y12,v),top(d.y12,v)] for k,v in R.items()},index=[2017,2018,2019,2021,"pooled","top10"]).T.round(3).to_string())
print(pd.Series(L2.coef_[0],RAT+["sim"]).round(2).to_dict()); print("two-number correction",P.coef_,P.intercept_)
d.to_parquet(B+"/clean/ajuste_puntajes.parquet")
