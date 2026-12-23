import os, json, numpy as np, pandas as pd, warnings; warnings.filterwarnings("ignore")
from scipy.stats import rankdata
from motor import *
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos")
RAT=["X1","X2","X3","X4","lcashcl","mburn","lmcost","ocfta","dta","d1cash","g","lta"]
def carga(years):
    d=pd.read_parquet(B+"/clean/universo.parquet").merge(pd.read_parquet(B+"/clean/desenlaces.parquet"),on="adsh")
    d=d[d.Y.isin(years)&~d.prior103].reset_index(drop=True)
    d["y12"]=((d.ev_days<=365)&d.ok).astype(int); d["y18"]=((d.ev_days<=548)&d.ok).astype(int)
    d["lcashcl"]=np.log(d.cash_cl.clip(1e-3,1e3)); d["mburn"]=d.burn_months.clip(0,60); d["lmcost"]=np.log(d.cost_months.clip(1e-2,1e3))
    d["ocfta"]=d.ocf/d.TA; d["dta"]=(d.D1+d.DL)/d.TA; d["d1cash"]=np.log1p((d.D1/d.C0.clip(lower=1)).clip(0,1e3)); d["lta"]=np.log(d.TA)
    return d
def auc(y,s):
    y=np.asarray(y); r=rankdata(s); p=y.sum(); n=len(y)-p
    return (r[y==1].sum()-p*(p+1)/2)/(p*n) if p and n else np.nan
def top(y,s,q=.10):                       # expected share of failures in the riskiest q, ties split evenly
    y=np.asarray(y); s=np.asarray(s,float); k=q*len(y); c=np.sort(s)[::-1][int(np.ceil(k))-1]; a=s>c; t=s==c
    return (y[a].sum()+y[t].sum()*(k-a.sum())/t.sum())/y.sum()
lg=lambda p: np.log(np.clip(p,.00025,.99975)/(1-np.clip(p,.00025,.99975)))
