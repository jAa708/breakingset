# Sanity checks of the engine, on inputs only (no outcomes)
import pandas as pd, numpy as np, time, os, warnings; warnings.filterwarnings("ignore")
from motor import *
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos")
d=pd.read_parquet(B+"/clean/universo.parquet"); d=d[d.Y<=2021].reset_index(drop=True); A=prepara(d)
print("nan",np.isnan(A).sum(0),len(d))
simula(A[:10],.5,.1,1.,.5,50,1,FREQ); t=time.time(); r=simula(A,.5,.1,1.,.5,400,1,FREQ); print("s",time.time()-t)
print(np.quantile(r[:,0],[.05,.25,.5,.75,.95]),"zero",(r[:,0]==0).mean(),"one",(r[:,0]==1).mean())
r2=simula(A,.5,.1,1.,.5,400,1,FREQ); print("same with same seed",np.abs(r-r2).max())
# a company with much cash and profit must not fail; one with one month of cash and heavy losses must
ok=np.array([[100e6,50e6,.5,25e6,45e6,5e6,0,0,5e6,1e6,0,.05,.03,0,0],[1e6,50e6,.5,25e6,62e6,5e6,5e6,0,-12e6,1e6,0,.05,.03,1,0]],float); print(simula(ok,.5,0.,1.,0.,2000,1,FREQ))
print(golpes(ok,0.))
