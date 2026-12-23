# AFTERWARDS: looked at once the test had been read. Not a registered result.
from comun import *
d=pd.read_parquet(B+"/clean/prueba_puntajes.parquet"); rng=np.random.default_rng(5); Y=d.y12.to_numpy(); by=list(d.groupby("cik").indices.values()); out={}
K={"simulation":"s12","months of cash at burn":"r_burn","Altman":"r_z","cash/current liabilities":"r_cl","logistic":"logit","logistic + simulation":"logit_sim","one average future":"r_avg"}
bs={k:[] for k in K}
for b in range(2000):
    ii=np.concatenate([by[j] for j in rng.integers(0,len(by),len(by))])
    for k,c in K.items(): bs[k].append(1-top(Y[ii],d[c].to_numpy()[ii],.5))
for k,c in K.items():
    f=lambda v:[round(float(z),3) for z in np.percentile(v,[2.5,97.5])]
    out[k]=dict(failures_left_in_safest_half=round(float(1-top(Y,d[c],.5)),3),ci=f(bs[k]),minus_simulation_ci=f(np.array(bs[k])-np.array(bs["simulation"])))
json.dump(out,open(B+"/clean/mitad_segura.json","w"),indent=1); print(json.dumps(out,indent=0))
