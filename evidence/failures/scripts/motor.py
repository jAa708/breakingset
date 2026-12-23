# Simple monthly simulation of a company, as described in notas.md section 0.
import numpy as np, numba as nb
nb.set_num_threads(5)
FREQ=np.array([.10,.15,.05,.10,.05,.05,.10])   # yearly: customer, input cost, stoppage, unpaid invoices, lender, claim, slump [assumptions]
COLS=["C0","R","GMf","COGS","COST","AR","D1","DL","base","capreq","mu","sr","sm","weak","negeq"]
def prepara(d):
    d=d.copy()
    gm=d.GM.clip(.1,.9); med=gm.groupby([d.Y,d.sic2]).transform("median").fillna(.4); d["GMf"]=gm.fillna(med)
    d["base"]=.5*d.ocf+.5*(d.CASHOP-d.INT); d["capreq"]=.5*np.minimum(d.CAPEX,d.DA)
    d["mu"]=.5*d.g.clip(-.7,.3)
    healthy=(d.E>0)&(d.CASHOP>1.5*d.INT)&(d.CASHOP>0); d["weak"]=(~healthy).astype(float); d["negeq"]=(d.E<0).astype(float)
    return d[COLS].to_numpy(float)
@nb.njit(parallel=True,cache=True)
def simula(A,rho_w,pi,kappa,m,N,seed,FREQ,H=18,cov=0.):
    n=A.shape[0]; out=np.zeros((n,2))
    pm=1-np.exp(-FREQ*kappa/12)
    for i in nb.prange(n):
        np.random.seed(seed+i)
        C0,R,GM,COGS,COST,AR,D1,DL,base,capreq,mu,sr,sm,weak,neg=A[i]
        K=COST/12; rho=rho_w if weak>0 else .5+.5*rho_w; p_new=pi*(.5 if neg>0 else 1.)
        s=sr/np.sqrt(3.); sc=max(R,.2*COST)/12; f12=0; f18=0
        for j in range(N):
            c=C0; x=0.; mm=0.; lost=0.; ts=0; zs=0.; ti=0; zi=0.; tl=0; owe=D1
            tD=np.random.randint(1,13); ren=np.random.random()<rho; ren2=np.random.random()<rho
            for t in range(1,H+1):
                x+=mu/12+s*np.random.normal()-.5*s*s; mm=.9*mm+.436*sm*np.random.normal()
                one=0.
                if np.random.random()<pm[0]: lost=1-(1-lost)*(1-np.random.uniform(.10,.35))
                if np.random.random()<pm[1]: ti=6; zi=np.random.uniform(.05,.20)
                stop=0.
                if np.random.random()<pm[2]: stop=np.random.uniform(.25,1.); one+=np.random.uniform(.01,.05)*R
                rf=np.exp(x)*(1-lost)*((1-zs) if ts>0 else 1.)*(1-stop)
                if np.random.random()<pm[3]: one+=np.random.uniform(.15,.50)*AR*min(rf,1.)
                if np.random.random()<pm[4]:
                    tl=6; one+=owe; owe=0.
                if np.random.random()<pm[5]: one+=np.random.uniform(.02,.10)*COST
                if np.random.random()<pm[6]: ts=9; zs=np.random.uniform(.10,.30)
                dc=R/12*(rf-1)*GM
                if dc<0: dc*=.7
                fl=base/12+dc+mm*sc-capreq/12
                if ti>0: fl-=zi*COGS/12*rf; ti-=1
                if ts>0: ts-=1
                if t==tD and owe>0 and not ren: one+=owe; owe=0.
                if t>12 and not ren2: one+=DL/60
                if cov>0 and DL>0 and fl<0 and np.random.random()<cov: one+=DL   # version B: long debt called while losing cash
                c+=fl-one
                if tl>0: tl-=1
                elif c<2*K and np.random.random()<p_new: c+=2*K-c+6*max(-fl,0.)
                if c<m*K:
                    if t<=12: f12+=1
                    f18+=1; break
        out[i,0]=f12/N; out[i,1]=f18/N
    return out
# Same company without noise: base path plus severe blows, alone and in pairs. Returns 0,1,2,3 (3 = not even two together)
@nb.njit(cache=True)
def camino(a,b1,b2,m,H=12):
    C0,R,GM,COGS,COST,AR,D1,DL,base,capreq,mu,sr,sm,weak,neg=a
    c=C0; K=COST/12
    for t in range(1,H+1):
        rf=np.exp(mu/12*t); one=0.
        for b in (b1,b2):
            if b==0: rf*=.65
            if b==6 and t<=9: rf*=.70
            if b==2 and t==1: rf=0.; one+=.05*R
        for b in (b1,b2):
            if b==3 and t==1: one+=.5*AR
            if b==4 and t==1: one+=D1
            if b==5 and t==1: one+=.10*COST
        dc=R/12*(rf-1)*GM
        if dc<0: dc*=.7
        fl=base/12+dc-capreq/12
        for b in (b1,b2):
            if b==1 and t<=6: fl-=.20*COGS/12*rf
        c+=fl-one
        if c<m*K: return True
    return False
@nb.njit(cache=True)
def golpes(A,m):
    n=A.shape[0]; r=np.zeros((n,3))-1
    for i in range(n):
        if camino(A[i],-1,-1,m): r[i,0]=0; continue
        k=3
        for b in range(7):
            if camino(A[i],b,-1,m): k=1; r[i,1]=b; break
        if k==3:
            for b in range(7):
                for q in range(b+1,7):
                    if k==3 and camino(A[i],b,q,m): k=2; r[i,1]=b; r[i,2]=q
        r[i,0]=k
    return r

# One average future, no chance: lowest cash in 12 months over monthly costs, debt due paid in month 6
@nb.njit(cache=True)
def promedio(A):
    n=A.shape[0]; r=np.zeros(n)
    for i in range(n):
        C0,R,GM,COGS,COST,AR,D1,DL,base,capreq,mu,sr,sm,weak,neg=A[i]; c=C0; K=max(COST/12,1.); lo=c/K
        for t in range(1,13):
            dc=R/12*(np.exp(mu/12*t)-1)*GM
            if dc<0: dc*=.7
            c+=base/12+dc-capreq/12-(D1 if t==6 else 0.); lo=min(lo,c/K)
        r[i]=lo
    return r
