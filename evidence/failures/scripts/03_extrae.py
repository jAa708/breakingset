# From sub.txt and num.txt: annual reports of the universe, consolidated values in USD (no segments, no co-registrants).
import zlib, os, sys, io, pandas as pd, numpy as np
from concurrent.futures import ProcessPoolExecutor
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","datos"); F=B+"/raw/fsds/"
T=dict(
 cash=["CashAndCashEquivalentsAtCarryingValue","Cash","CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents"], cst=["CashCashEquivalentsAndShortTermInvestments"],
 sti=["ShortTermInvestments","MarketableSecuritiesCurrent","AvailableForSaleSecuritiesDebtSecuritiesCurrent","AvailableForSaleSecuritiesCurrent","OtherShortTermInvestments","HeldToMaturitySecuritiesCurrent"],
 assets=["Assets"], ca=["AssetsCurrent"], cl=["LiabilitiesCurrent"], liab=["Liabilities"], le=["LiabilitiesAndStockholdersEquity"],
 eq=["StockholdersEquity","StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest","PartnersCapital","MembersEquity"], re=["RetainedEarningsAccumulatedDeficit","DevelopmentStageEnterpriseDeficitAccumulatedDuringDevelopmentStage"],
 ar=["AccountsReceivableNetCurrent","ReceivablesNetCurrent","AccountsNotesAndLoansReceivableNetCurrent"], inv=["InventoryNet"], ap=["AccountsPayableCurrent","AccountsPayableAndAccruedLiabilitiesCurrent","AccountsPayableTradeCurrent"],
 dcur=["DebtCurrent"], ltdc=["LongTermDebtAndCapitalLeaseObligationsCurrent","LongTermDebtCurrent"], stb=["ShortTermBorrowings"],
 npc=["NotesPayableCurrent"], cnc=["ConvertibleNotesPayableCurrent"], cdc=["ConvertibleDebtCurrent"], loc=["LineOfCreditCurrent","LinesOfCreditCurrent"], nrp=["NotesPayableRelatedPartiesClassifiedCurrent"], olc=["OtherLoansPayableCurrent"],lpc=["LoansPayableCurrent"],
 ltdn=["LongTermDebtNoncurrent","LongTermDebtAndCapitalLeaseObligations"], ltdt=["LongTermDebt"], cnn=["ConvertibleNotesPayableNoncurrent","ConvertibleLongTermNotesPayable","ConvertibleDebtNoncurrent"], npn=["LongTermNotesPayable","NotesPayableNoncurrent"], locn=["LongTermLineOfCredit"],
 rev=["Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","RevenueFromContractWithCustomerIncludingAssessedTax","SalesRevenueNet","SalesRevenueGoodsNet","SalesRevenueServicesNet","RevenuesNetOfInterestExpense"],
 cogs=["CostOfRevenue","CostOfGoodsAndServicesSold","CostOfGoodsSold","CostOfServices","CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization"],
 opex=["OperatingExpenses"], costs=["CostsAndExpenses"], oi=["OperatingIncomeLoss"], ni=["NetIncomeLoss","ProfitLoss"], ebt=["IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest","IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments","IncomeLossFromContinuingOperationsBeforeIncomeTaxesDomestic"],
 intr=["InterestExpense","InterestExpenseNonoperating","InterestExpenseDebt","InterestIncomeExpenseNet","InterestPaidNet","InterestPaid"],
 da=["DepreciationDepletionAndAmortization","DepreciationAndAmortization","DepreciationAmortizationAndAccretionNet","Depreciation"], sbc=["ShareBasedCompensation"],
 imp=["AssetImpairmentCharges","GoodwillAndIntangibleAssetImpairment","ImpairmentOfLongLivedAssetsHeldForUse"], gimp=["GoodwillImpairmentLoss"],
 ocf=["NetCashProvidedByUsedInOperatingActivities","NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"], capex=["PaymentsToAcquirePropertyPlantAndEquipment","PaymentsToAcquireProductiveAssets"], tax=["IncomeTaxExpenseBenefit"])
TAG={t:(k,i) for k,v in T.items() for i,t in enumerate(v)}
STOCK={"cash","cst","sti","assets","ca","cl","liab","le","eq","re","ar","inv","ap","dcur","ltdc","stb","npc","cnc","cdc","loc","nrp","olc","lpc","ltdn","ltdt","cnn","npn","locn"}
def lines(p):
    d=zlib.decompressobj(-15); rest=b""
    with open(p,"rb") as f:
        while True:
            c=f.read(8<<20)
            if not c: break
            b=rest+d.decompress(c); ls=b.split(b"\n"); rest=ls.pop(); yield from ls
    b=rest+d.flush()
    if b: yield from b.split(b"\n")
def work(q):
    Y=int(q[:4])-1
    sub=pd.read_csv(io.StringIO(zlib.decompress(open(F+q+"_sub.txt.gzraw","rb").read(),-15).decode("utf8","replace")),sep="\t",dtype=str,quoting=3)
    s=sub[sub.form.isin(["10-K","10-KT","10-K405"])].copy()
    s["sic"]=pd.to_numeric(s.sic,errors="coerce"); s["period"]=pd.to_numeric(s.period,errors="coerce")
    s=s[(s.period>=Y*10000+1001)&(s.period<=(Y+1)*10000+331)]
    fin=((s.sic>=6000)&(s.sic<6500))|((s.sic>=6700)&(s.sic<6800)&(s.sic!=6794))
    s=s[~fin&s.sic.notna()]
    s["Y"]=Y; per=dict(zip(s.adsh,s.period.astype(int)))
    want={k.encode():v for k,v in per.items()}; tags={k.encode():v for k,v in TAG.items()}
    cols=None; rec=[]
    for l in lines(F+q+"_num.txt.gzraw"):
        x=l.split(b"\t")
        if cols is None:
            cols={c.decode().strip():i for i,c in enumerate(x)}; ia,it,id_,iq,iu,ise,ic,iv=[cols[c] for c in("adsh","tag","ddate","qtrs","uom","segments","coreg","value")]; continue
        if len(x)<=iv: continue
        t=tags.get(x[it])
        if t is None: continue
        p=want.get(x[ia])
        if p is None or x[iu]!=b"USD" or x[ise] or x[ic] or not x[iv]: continue
        k,i=t; dd=int(x[id_]); qt=int(x[iq])
        if k in STOCK:
            if qt!=0: continue
        elif qt!=4: continue
        lag=(p//100//100*12+p//100%100)-(dd//100//100*12+dd//100%100)
        if -1<=lag<=1: g=0
        elif 11<=lag<=13: g=1
        else: continue
        rec.append((x[ia].decode(),k,i,g,float(x[iv])))
    n=pd.DataFrame(rec,columns=["adsh","k","i","g","v"])
    n=n.sort_values(["adsh","k","g","i"]).drop_duplicates(["adsh","k","g"])
    w=n.pivot(index="adsh",columns=["k","g"],values="v"); w.columns=[f"{a}{'' if b==0 else '_p'}" for a,b in w.columns]
    out=s[["adsh","cik","name","sic","countryba","stprba","fye","form","period","filed","Y","afs"]].merge(w.reset_index(),on="adsh",how="left")
    out.to_parquet(B+f"/clean/anual_{q}.parquet"); return q,len(s),len(n)
if __name__=="__main__":
    qs=[q for q in sys.argv[1:]]
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(work,qs): print(r,flush=True)
