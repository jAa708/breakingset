"""Pieces written by the 35B model for the training texts: vocabulary by sector, names, side remarks and sentence patterns. Resumable: one file per request."""
import json, re, sys
from server35 import ask, WORK, count
OUT = WORK / 'data/raw35'; OUT.mkdir(parents=True, exist_ok=True)
LANG = {'en': 'English', 'es': 'Spanish', 'pt': 'Portuguese', 'fr': 'French', 'de': 'German', 'hi': 'Hindi in Devanagari script', 'hg': 'Hinglish (Hindi mixed with English, in Latin letters, the way people type on WhatsApp)'}
SECTORS = ['food', 'retail', 'software', 'manufacturing', 'construction', 'transport', 'health services', 'education', 'tourism', 'farming', 'professional services', 'repairs']

def parse(t):
    t = re.sub(r'^```(?:json)?|```$', '', t.strip(), flags=re.M).strip()
    i = min([x for x in (t.find('{'), t.find('[')) if x >= 0], default=0)
    try: return json.loads(t[i:])
    except Exception:
        try: return json.JSONDecoder().raw_decode(t[i:])[0]
        except Exception: return None

LOCAL = '--local' in sys.argv                                                    # the small local writer instead of the shared server
def ask_local(messages, max_tokens, temperature, seed):
    import urllib.request
    b = json.dumps({'messages': messages, 'max_tokens': max_tokens, 'temperature': temperature, 'top_p': .95, 'seed': seed, 'chat_template_kwargs': {'enable_thinking': False}}).encode()
    c = json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:18931/v1/chat/completions', b, {'Content-Type': 'application/json'}), timeout=900))['choices'][0]; return c['message']['content'], c.get('finish_reason')

def get(name, prompt, max_tokens=2600, seed=1):
    f = OUT / f'{name}{"_g" if LOCAL else ""}.json'
    if f.exists(): return
    for k in range(2):
        t, fin = (ask_local if LOCAL else ask)([{'role': 'user', 'content': prompt}], max_tokens, 0.9, seed + 10 * k)
        d = parse(t or '')
        if d: f.write_text(json.dumps(d, ensure_ascii=False, indent=0), encoding='utf8'); print(count(), name, fin, len(t), flush=True); return
    (OUT / f'{name}.bad.txt').write_text(t or '', encoding='utf8'); print(count(), name, 'BAD', flush=True)

PATTERNS = {
 'sales': ('total sales or turnover of the whole business', '{A} = the amount with its period, for example «84,000 a month»'),
 'customer': ('one important customer: how much it buys and when it pays', '{N} = name of the customer, {A} = its share or amount, for example «16% of our sales» or «9,000 a month», {D} = how long it takes to pay, for example «45 days». Half of the sentences use the three, a quarter only {N} and {A}, a quarter only {N} and {D}'),
 'small': ('all the small customers taken together (walk-ins, private people, the rest)', '{A} = their share of sales, {D} = how long they take to pay. Half use both, a quarter only {A}, a quarter only {D}'),
 'supplier': ('one supplier', '{N} = name of the supplier, {W} = the thing bought, {A} = the amount with its period, {D} = how long we have to pay it. Mix: some use the four, some only {N} {W} {A}, some {N} {W} {D}'),
 'source': ('whether somebody else could supply the same', '{N} = name of the supplier, {R} = time needed to find or start with another one. A third: nobody else sells it, so it is the only source. A third: there is another place to buy it. A third use {R}. Return objects {"t": sentence, "only": true or false or null}'),
 'costs': ('monthly costs: wages of the staff, rent of the premises, other fixed costs, what the owner takes for himself', '{P} = wages with the period, {R} = rent with the period, {F} = other fixed costs such as electricity, insurance and software, {O} = what the owner pays himself. One placeholder per sentence, the same number of sentences for each'),
 'loan': ('a bank loan', '{L} = name of the loan or of the bank, {A} = the instalment with its period, {M} = time left, for example «18 months», {B} = balance still owed. Mix which ones appear, {A} always'),
 'credit': ('a credit line or overdraft with the bank', '{C} = limit of the line, {U} = part already used, {I} = yearly interest rate such as «14 %». Mix which ones appear, {C} always'),
 'cash': ('money available today in the bank and the till', '{A} = the amount'),
 'person': ('a key person of the staff, without whom part of the sales stops', '{K} = the job, {S} = share of the sales lost without that person, {T} = time needed to replace that person. Mix: half both, a quarter only {S}, a quarter only {T}'),
 'stops': ('how much of the sales stops when computers or systems are down, and how much stops when the premises cannot be used', '{C} = share that stops without computers, {S} = share that stops without the premises. One placeholder per sentence, half and half'),
 'channel': ('one way of selling (website, app, counter, distributor…) and the share of sales that comes through it', '{H} = name of the channel, {S} = its share'),
 'season': ('the best months and the worst months of the year for sales', '{G} = good months, {B} = bad months, for example «June and July». A third use both, a third only {G}, a third only {B}'),
 'currency': ('the currency of all the figures', '{Z} = three-letter code such as EUR'),
 'protect': ('a protection the business already has. Five sentences for each: insurance against customers that do not pay (credit_insurance), insurance that pays when the business has to close (business_interruption), insurance against cyberattacks or tested backups (cyber_cover), purchase prices fixed by contract (price_contracts), a second person trained for the key job (cross_training), a spare machine or a maintenance contract (spare_equipment)', 'no placeholders. Return objects {"t": sentence, "id": the word in brackets}'),
 'unknown': ('not knowing or not wanting to give one figure. Three sentences for each: rent, wages, total sales, cash in the bank, how long a customer takes to pay, how long a supplier waits, the loan instalment', 'no placeholders and no figures at all. Return objects {"t": sentence, "about": one of rent, payroll, sales, cash, pays_in, paid_in, loan}'),
 'fix': ('correcting a figure said a moment ago, or written wrongly in the attached sheet: it was mistaken, old, or from another year, and this is the good one', '{X} = what the figure is about, for example «the rent», {OLD} = the wrong figure, {NEW} = the right one. Half name both figures; the rest are two separate sentences joined with « || », the first says {X} is {OLD} as if it were true, the second corrects it to {NEW}'),
 'noise': ('money or a percentage that is NOT part of the accounts asked for: the price of a machine bought years ago, what a competitor sells, the fine of a cousin, a discount, a prize, a quote not accepted, last year\'s sales', '{A} = the amount, always clearly about something else'),
}

def main(only=None):
    jobs = []
    for i in range(0, 12, 3):
        for l, L in LANG.items():
            s = SECTORS[i:i + 3]
            jobs.append((f'vocab_{l}_{i}', f'''Vocabulary for small companies, written in {L}. For each of these sectors: {", ".join(s)}, give a JSON object with the sector name in English as key and an object with four lists:
"business": 14 short descriptions of concrete small businesses («a tile workshop», «a school for divers»), "inputs": 14 things such a business buys regularly (one to three words, lower case, no brands), "jobs": 9 job titles of a key person (one to three words), "channels": 8 ways of selling («the web shop», «the Saturday market», «two distributors»).
Everything in {L} except the sector keys. Concrete, varied, different sizes of company. Answer only the JSON.''', 2800))
    for l, L in LANG.items():
        for k in range(2):
            jobs.append((f'names_{l}_{k}', f'''Invent names for a fictional town economy, for {L}-speaking countries{" (batch two: stranger, more poetic names)" if k else ""}. JSON object with: "companies": 70 names of companies, schools, hotels, associations and public offices that buy from others; "suppliers": 60 names of companies that sell to others; "places": 40 invented towns or quarters; "loans": 15 short names for a bank loan (a bank, or what it was for, such as «the oven loan»). None may be a real known company. Two to four words each, varied shapes, some with hyphens, accents, numbers written in words or initials. Write the names as they would look in {L}. Answer only the JSON.''', 3000))
        for k in range(3):
            jobs.append((f'remarks_{l}_{k}', f'''Write 40 side remarks that a business owner drops while talking about something else, in {L}, natural speech, 8 to 30 words each. They say nothing about the accounts of the company: the weather, a broken door, a colleague, a dog, where the photo was taken, a badly printed form, the coffee, a parcel.{" Half of them carry a number that is not money and not a percentage: how many people work here, the year it opened, the size of a room, a bus line, kilometres of the van, tables, a house number." if k != 1 else " None of them carries a number."}{" Make them odd and specific, with small physical details." if k == 2 else ""} JSON list of strings, nothing else.''', 2800))
    for p, (what, ph) in PATTERNS.items():
        for l, L in LANG.items():
            jobs.append((f'pat_{p}_{l}', f'''Write 28 different sentences in {L} in which the owner of a small company says this: {what}.
Placeholders, written exactly like this with the braces: {ph}. The placeholder already contains the whole phrase, so do not repeat units or periods around it.
Very different from one another: short and long, direct, clumsy, chatty, with the number at the start, in the middle or at the end, some as part of a longer sentence with an unrelated detail. No other figures. The grammar must work when the placeholder is replaced.
Answer only a JSON list of {"objects as described" if "Return objects" in ph else "strings"}.''', 2600))
    jobs = [j for j in jobs if not only or re.match(only, j[0])]
    if LOCAL:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(6) as ex: list(ex.map(lambda j: get(*j), jobs))
    else:
        for j in jobs: get(*j)
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else None)
