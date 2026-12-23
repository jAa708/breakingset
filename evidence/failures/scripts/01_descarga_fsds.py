# Downloads only sub.txt and num.txt of the regulator's quarterly "Financial Statement Data Sets"
# (figures AS FIRST FILED, with the filing date) by reading the zip through byte ranges.
import requests, zipfile, io, sys, time, os
UA={"User-Agent":"research-tool contact@example.com"}
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos","raw","fsds")
os.makedirs(OUT,exist_ok=True)
class Remote(io.RawIOBase):
    def __init__(s,url):
        s.s=requests.Session(); s.s.headers.update(UA); s.url=url
        r=s.s.head(url); r.raise_for_status(); s.n=int(r.headers["Content-Length"]); s.p=0; s.dl=0
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0):
        s.p = o if w==0 else (s.p+o if w==1 else s.n+o); return s.p
    def tell(s): return s.p
    def read(s,k=-1):
        if k<0: k=s.n-s.p
        if k==0: return b""
        e=min(s.p+k,s.n)-1
        for i in range(5):
            r=s.s.get(s.url,headers={"Range":f"bytes={s.p}-{e}"},timeout=120)
            if r.status_code==206: break
            time.sleep(1+i)
        else: raise IOError(r.status_code)
        time.sleep(0.2)
        s.p+=len(r.content); s.dl+=len(r.content); return r.content
    def readinto(s,b):
        d=s.read(len(b)); b[:len(d)]=d; return len(d)
tot=0
for q in sys.argv[1:]:
    f=Remote(f"https://www.sec.gov/files/dera/data/financial-statement-data-sets/{q}.zip")
    z=zipfile.ZipFile(f)
    info={i.filename:(i.header_offset,i.compress_size) for i in z.infolist()}
    for name in ("sub.txt","num.txt"):
        dst=os.path.join(OUT,f"{q}_{name}.gzraw")
        if os.path.exists(dst): continue
        off,cs=info[name]
        f.seek(off); h=f.read(30); ln=int.from_bytes(h[26:28],"little"); le=int.from_bytes(h[28:30],"little")
        f.seek(off+30+ln+le)
        with open(dst+".part","wb") as g:
            left=cs
            while left>0:
                b=f.read(min(16<<20,left)); g.write(b); left-=len(b)
        os.replace(dst+".part",dst)
    tot+=f.dl; print(q,{k:v[1]//1_000_000 for k,v in info.items()},"MB downloaded so far",tot//1_000_000,flush=True)
