# Own ledger, written apart, up to the first missed payday (before any cut of costs): strict and kind, attack in its bad case on day 12.
import json
d=json.load(open('evidence/real-cases/knp/company.json',encoding='utf8')); c=d['company']; S=c['season']; m=sum(S)/12
sea=lambda t: S[min(11,int(((c['start_day']+t)%365)/30.4375))]/m
rev=c['revenue_per_day']; dc=c['customers'][0]['pays_in_days']; cr=sum(s['cost_rate'] for s in c['suppliers']); ds=c['suppliers'][0]['paid_in_days']
def run(limit,loan,attack=None,H=365):
    cash=c['cash']; drawn=c['line']['drawn']; op=c['cash']; out=[]
    for t in range(H):
        sale=lambda k: rev*sea(k)*(0 if attack is not None and attack<=k<attack+45 else 1)
        o=cash; start=drawn
        cash+=sale(t-dc)-sale(t-ds)*cr
        if attack==t: cash-=6.0955*rev
        if (t+1)%30==0: cash-=c['payroll_month']+c['rent_month']+c['other_fixed_month']+loan+c['loans'][1]['payment_month']+start*c['line']['rate_year']/12+d['context']['equipment_year']/12
        if cash<0: x=max(0,min(-cash,limit-drawn)); drawn+=x; cash+=x
        elif drawn>0 and cash>op: x=min(drawn,cash-op); drawn-=x; cash-=x
        if cash<-1e-9: out.append((t,round(cash))); 
        if out: break
    return out
L=c['line']['limit']
print('strict, attack: first missed payday',run(L,c['loans'][0]['payment_month'],12)); print('kind, attack: first missed payday',run(d['kind']['limit'],d['kind']['loan']['payment_month'],12)); print('kind, no blow',run(d['kind']['limit'],d['kind']['loan']['payment_month']))
