"""Draws an invented company, decides what its owner says and how each figure is written. All values come from here, never from a language model."""
import json, math, random, re, functools
from langs import *
from server35 import WORK
RAW = WORK / 'data/raw35'
LANGS = ['en', 'es', 'pt', 'fr', 'de', 'hi', 'hg']
SECTORS = ['food', 'retail', 'software', 'manufacturing', 'construction', 'transport', 'health services', 'education', 'tourism', 'farming', 'professional services', 'repairs']

@functools.lru_cache(None)
def vocab(l, sector):
    f = RAW / f'vocab_{l}_{SECTORS.index(sector) // 3 * 3}.json'
    d = json.loads(f.read_text(encoding='utf8')); d = d.get(sector) or next((v for k, v in d.items() if sector.split()[0] in k.lower()), None)
    ok = lambda s: isinstance(s, str) and 2 < len(s) < 46 and '|' not in s
    return {k: [x.strip().strip('.«»"') for x in d.get(k, []) if ok(x)] for k in ('business', 'inputs', 'jobs', 'channels')}

@functools.lru_cache(None)
def names(l):
    out = {'companies': [], 'suppliers': [], 'places': [], 'loans': []}
    for k in range(2):
        f = RAW / f'names_{l}_{k}.json'
        if f.exists():
            d = json.loads(f.read_text(encoding='utf8'))
            for x in out: out[x] += [s.strip().strip('«»"') for s in d.get(x, []) if isinstance(s, str) and 2 < len(s) < 42 and '|' not in s and ',' not in s and not re.search(r'[\d\u0400-\u04ff\u4e00-\u9fff]', s)]
    return {k: list(dict.fromkeys(v)) for k, v in out.items()}

SYL = {'en': ['bram', 'hollow', 'wick', 'thorn', 'mar', 'low', 'fen', 'dale', 'spool', 'crest', 'bury', 'ash', 'tamb', 'orri', 'quill', 'pell', 'dun', 'lark'], 'es': ['mal', 'vón', 'tru', 'cha', 'gua', 'ri', 'lu', 'cero', 'pal', 'mar', 'zar', 'bal', 'ta', 'cué', 'mora', 'nel', 'sier', 'pe'], 'pt': ['do', 'bra', 'ven', 'to', 'jun', 'quei', 'ra', 'sal', 'gui', 'cas', 'ta', 'lhe', 'mon', 'fei', 'xe', 'par', 'nal', 'vi'],
       'fr': ['rou', 'vel', 'mont', 'lan', 'de', 'puy', 'or', 'val', 'char', 'mier', 'bois', 'tre', 'ver', 'loup', 'gran', 'sau', 'clo', 'ry'], 'de': ['win', 'del', 'brück', 'gold', 'steg', 'warz', 'nest', 'kiel', 'ohl', 'hain', 'rau', 'bach', 'tint', 'werft', 'moos', 'grub', 'feld', 'stein'], 'hi': ['नील', 'घाटी', 'पथर', 'कुंड', 'सूर', 'गंज', 'माल', 'वा', 'चन्द', 'पुर', 'केसर', 'बाग', 'धन', 'सर', 'रूप', 'नगर'], 'hg': ['lodh', 'ri', 'nagar', 'kee', 'var', 'sur', 'ganj', 'mal', 'pur', 'chand', 'bagh', 'dhan', 'rup', 'neel', 'kund', 'sar']}
def made_up(l, r):
    w = ''.join(r.sample(SYL[l], r.choice([2, 2, 3]))); return w[0].upper() + w[1:]

RESERVED = False                                            # one name in five is only used in the examples kept aside
import zlib
aside = lambda n: zlib.crc32(n.encode()) % 5 == 0
ALT_NAMES = {   # used when a list is short and to break the shape of the lists
 'en': ['{} Hotel', '{} Primary School', 'The {} Trust', '{} & Daughters', '{} Clinic', '{} Catering', '{} Mill', '{} Supplies', 'Cooperative of {}', '{} Housing', '{} Foods', 'Harbour {}'], 'es': ['Hotel {}', 'Colegio {}', 'Clínica {}', 'Almacenes {}', 'Cooperativa {}', 'Constructora {}', 'Panadería {}', 'Distribuidora {}', 'Taller {}', 'Hermanos {}', 'Fundación {}', 'Alcaldía de {}'],
 'pt': ['Hotel {}', 'Escola {}', 'Clínica {}', 'Armazém {}', 'Cooperativa {}', 'Construtora {}', 'Padaria {}', 'Distribuidora {}', 'Oficina {}', 'Câmara de {}', 'Irmãos {}', 'Mercado {}'], 'fr': ['Hôtel {}', 'École {}', 'Clinique {}', 'Entrepôt {}', 'Coopérative {}', 'Mairie de {}', 'Boulangerie {}', 'Établissements {}', 'Atelier {}', 'Maison {}', 'Frères {}', 'Cantine {}'],
 'de': ['Hotel {}', 'Schule {}', 'Klinik {}', 'Lagerhaus {}', 'Genossenschaft {}', 'Stadtwerke {}', 'Bäckerei {}', '{} GmbH', 'Werkstatt {}', 'Gebrüder {}', '{} Bau', 'Kantine {}'], 'hi': ['होटल {}', '{} विद्यालय', '{} क्लिनिक', '{} भंडार', '{} सहकारी', '{} ट्रेडर्स', '{} मिल', '{} एंड संस', '{} मंडल', '{} सेवा'], 'hg': ['Hotel {}', '{} School', '{} Clinic', '{} Traders', '{} Bhandar', '{} & Sons', '{} Mills', '{} Sabha', '{} Enterprises', '{} Sweets']}
def pick_name(l, r, kind, used):
    for _ in range(50):
        pool = names(l)[kind]
        n = r.choice(pool) if pool and r.random() < .62 else r.choice(ALT_NAMES[l]).format(made_up(l, r)) if r.random() < .8 else ' '.join(made_up(l, r) for _ in range(2))
        if aside(n) == RESERVED and n.lower() not in used and not any(n.lower() in u or u in n.lower() for u in used): used.add(n.lower()); return n
    raise RuntimeError('no names')

def rnd(x, r, digits=None):
    if x <= 0: return 0
    d = digits or r.choices([1, 2, 3, 4], [2, 5, 2.2, .5])[0]; p = 10 ** max(0, int(math.floor(math.log10(x))) + 1 - d); v = int(round(x / p) * p)
    if d >= 2 and r.random() < .3: v = int(round(v / (5 * p)) * 5 * p) or v
    return max(v, 1)

class Say:                                                  # one figure: its value and the exact words that carry it
    def __init__(s, v, unit, text, digits=None): s.v, s.unit, s.text, s.bare = v, unit, text, digits or text

def money(v, unit, l, r, cur=None, style=None, bare=False):
    n = number(v, l, r, style); info = cur and CURRENCIES[l][cur]; t = n
    if cur and r.random() < .28 and not bare:
        sym, name = info[1], info[2]; k = r.random()
        if k < .45 and sym and n[0].isdigit(): t = f'{n} {sym}' if sym == '€' and l != 'en' else f'{sym}{n}' if len(sym) == 1 else f'{sym} {n}'
        elif k < .85: t = f'{n} de {name}' if l in ('es', 'pt', 'fr') and re.search(r'(ill|milh)\w*$', n) else f'{n} {name}'
        else: t = r.choice([f'{n} {cur}', f'{cur} {n}'])
    if unit != 'money' and not bare: t += ('' if (p := r.choice(PERIOD[l][unit])).startswith('/') else ' ') + p
    return Say(v, unit, t, n)

def share(p, l, r, tail=.4):
    fr = next((k for k in FRACTIONS if abs(k - p) < .5), None)
    if fr and r.random() < .5:
        t = r.choice(FRACTIONS[fr][l]); v = fr
    else:
        p = v = round(p) if r.random() < .96 or p < 3 or p > 90 else round(p) + .5; w = p == int(p) and r.random() < .28
        num = words(int(p), l, r) if w else (str(p) if l in ('en', 'hi', 'hg') else str(p).replace('.', ','))
        pc = r.choice([x for x in PCT[l] if '%' not in x]) if w else r.choice(PCT[l]); t = num + pc
    if r.random() < tail:
        if l in ('hi', 'hg') and r.random() < .7: t = r.choice(SHARE_TAIL[l][:-1] if l == 'hg' else SHARE_TAIL[l]) + ' ' + t
        else: t += ' ' + r.choice(SHARE_TAIL[l] if l != 'hi' else ['बिक्री'])
    return Say(v, 'percent', t)

def length(l, r, lo=5, hi=120, cash=0.0, months=False):
    if cash and r.random() < cash: return Say(0, 'days', r.choice(CASH[l]))
    def phrase(n, u):
        one, many = UNIT[l][u]
        if n == 1: num = ONE.get(l, {}).get(u) or (r.choice(['ek', '1']) if l == 'hg' else r.choice(['एक', '1'])); return f'{num} {one}'
        w = TWO.get(l, {}).get(u) if n == 2 else None; num = (w or words(n, l, r)) if r.random() < .42 else str(n); num = 'zwei' if l == 'de' and num == 'zwei' else num
        return f'{num} {many}'
    if months:
        n = r.choice([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 21, 22, 24, 26, 28, 30, 32, 34, 36, 40, 44, 48, 60])
        if n == 18 and r.random() < .5: return Say(1.5, 'years', HALF_YEARS[l])
        if n % 12 == 0 and n > 12 and r.random() < .5: return Say(n // 12, 'years', phrase(n // 12, 'years'))
        return Say(n, 'months', phrase(n, 'months'))
    k = r.random()
    if k < .62: return Say(n := r.choice([x for x in (3, 5, 7, 8, 10, 12, 14, 15, 18, 20, 21, 25, 28, 30, 30, 35, 40, 42, 45, 45, 50, 55, 60, 60, 65, 70, 75, 80, 90, 100, 120) if lo <= x <= hi]), 'days', phrase(n, 'days'))
    if k < .83: return Say(n := r.choice([1, 2, 3, 4, 5, 6, 8, 10]), 'weeks', phrase(n, 'weeks'))
    return Say(n := r.choice([1, 2, 2, 3, 4, 5, 6]), 'months', phrase(n, 'months'))

def months_said(l, r, taken=()):
    k = r.random(); free = [m for m in range(1, 13) if m not in taken]; name = lambda m: MONTHS[l][m - 1] if not (l == 'hg' and False) else ''
    if k < .45: ms = [r.choice(free)]; t = name(ms[0])
    elif k < .85:
        a = r.choice(free); b = a % 12 + 1 if r.random() < .6 else r.choice(free)
        if b in taken or a == b: ms = [a]; t = name(a)
        else: ms = [a, b]; t = f'{name(a)} {AND[l]} {name(b)}'
    else:
        a = r.choice(free); n = r.choice([3, 3, 4]); ms = [(a - 1 + i) % 12 + 1 for i in range(n)]
        if set(ms) & set(taken): ms = [a]; t = name(a)
        elif r.random() < .6 or n > 3: t = r.choice(RANGE[l]).format(name(ms[0]), name(ms[-1]))
        else: t = f'{name(ms[0])}, {name(ms[1])} {AND[l]} {name(ms[2])}'
    s = Say(sorted(ms), 'months', t); return s

PERIOD_W = (['month'] * 78 + ['year'] * 10 + ['week'] * 6 + ['quarter'] * 5 + ['day'])
PER_MONTH = {'day': 1 / 30.4, 'week': 1 / 4.35, 'month': 1, 'quarter': 3, 'year': 12}

def company(r, l, kind='plain', rich=1.0, table=False):
    """kind: plain, disordered, contradiction, missing. Returns the facts; every figure is a Say."""
    sector = r.choice(SECTORS); V = vocab(l, sector); cur = r.choice(list(CURRENCIES[l])); fx = CURRENCIES[l][cur][0]; used = set()
    P = lambda p: r.random() < min(.97, p * rich)
    usd = math.exp(r.uniform(math.log(5e3), math.log(6e5))); base = usd * fx                # sales in a month
    per = lambda main: r.choice(PERIOD_W) if main else ('month' if r.random() < .93 else r.choice(['week', 'year']))
    def M(x, main=False, **k): u = per(main); return money(rnd(x * PER_MONTH[u], r), u, l, r, cur, **k)
    def S(x, **k): return money(rnd(x, r), 'money', l, r, cur, **k)
    f = {'lang': l, 'sector': sector, 'business': r.choice(V['business']), 'own_name': pick_name(l, r, 'suppliers', used), 'place': r.choice(names(l)['places'] or [made_up(l, r)]), 'cur': cur, 'currency': P(.8), 'kind': kind, 'customers': [], 'suppliers': [], 'loans': [], 'channels': [], 'protections': []}
    if P(.86): f['sales'] = M(base, True)
    n = r.choices([0, 1, 2, 3], [.14, .56, .22, .08])[0]; left = 92
    for _ in range(n):
        c = {'name': pick_name(l, r, 'companies', used)}; p = r.choice([5, 8, 10, 12, 14, 15, 16, 18, 20, 20, 22, 24, 25, 28, 30, 30, 33.333, 35, 38, 40, 42, 45, 50, 55, 60]); p = min(p, left); left -= p
        if p < 3: break
        if r.random() < .95: c['amount'] = share(p, l, r) if r.random() < .66 else M(base * p / 100)
        if r.random() < .76 or 'amount' not in c: c['pays_in'] = length(l, r, cash=.05)
        f['customers'].append(c)
    if P(.22):
        c = {}
        if r.random() < .8 and left > 8: p = r.choice([x for x in (8, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60) if x <= left]); c['amount'] = share(p, l, r) if r.random() < .8 else M(base * p / 100)
        if r.random() < .6 or not c: c['pays_in'] = length(l, r, 3, 45, cash=.35)
        f['small_customers'] = c
    for _ in range(r.choices([0, 1, 2, 3], [.36, .45, .15, .04])[0]):
        s = {'name': pick_name(l, r, 'suppliers', used)}
        if r.random() < .95: s['what'] = r.choice([w for w in V['inputs'] if w.lower() not in used] or V['inputs']); used.add(s['what'].lower())
        if r.random() < .9: s['amount'] = M(base * r.uniform(.03, .3)) if r.random() < .93 else share(r.choice([5, 8, 10, 12, 15, 20, 25]), l, r, tail=1)
        if r.random() < .62: s['paid_in'] = length(l, r, cash=.05)
        if r.random() < .3: s['only_source'] = r.random() < .55
        if r.random() < .18: s['replace_in'] = length(l, r, 7, 120)
        if len(s) == (2 if 'what' in s else 1): s['paid_in'] = length(l, r)
        f['suppliers'].append(s)
    for k, p, lo, hi in (('payroll', .66, .12, .5), ('rent', .62, .02, .15), ('other_fixed', .2, .02, .12), ('owner', .18, .02, .12)):
        if P(p): f[k] = M(base * r.uniform(lo, hi))
    for _ in range(r.choices([0, 1, 2], [.68, .28, .04])[0]):
        x = base * r.uniform(.01, .12); q = {'payment': M(x)}
        if r.random() < .72: q['name'] = pick_name(l, r, 'loans', used)
        if r.random() < .6: q['months_left'] = length(l, r, months=True)
        if r.random() < .5: q['balance'] = S(x * r.uniform(5, 40))
        f['loans'].append(q)
    if len([q for q in f['loans'] if 'name' not in q]) > 1: f['loans'][1]['name'] = pick_name(l, r, 'loans', used)
    if P(.12):
        x = base * r.uniform(.1, 1); q = {'limit': S(x)}
        if r.random() < .6: q['drawn'] = S(x * r.uniform(.1, .9))
        if r.random() < .5: q['rate'] = share(r.choice([4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 18, 19, 22, 24, 28]), l, r, tail=0)
        f['line'] = q
    if P(.62): f['cash'] = S(base * r.uniform(.05, 2.5))
    if P(.3):
        k = {'role': r.choice(V['jobs'])}; q = r.random()
        if q < .75: k['share'] = share(r.choice([10, 15, 20, 20, 25, 30, 30, 35, 40, 45, 50, 60]), l, r)
        if q > .4: k['replace_in'] = length(l, r, 14, 120)
        f['key_person'] = k
    if P(.18): f['systems_share'] = share(r.choice([20, 25, 30, 40, 45, 50, 60, 70, 75, 80, 90, 95]), l, r)
    if P(.13): f['premises_share'] = share(r.choice([30, 40, 50, 60, 70, 75, 80, 85, 90, 100]), l, r)
    left = 95
    for _ in range(r.choices([0, 1, 2], [.7, .2, .1])[0]):
        p = min(left, r.choice([10, 15, 20, 25, 30, 35, 40, 50, 60, 70])); left -= p
        if p < 5: break
        c = r.choice(V['channels']); 
        if c.lower() in used: continue
        used.add(c.lower()); f['channels'].append({'name': c, 'share': share(p, l, r)})
    if P(.26): f['best_months'] = months_said(l, r)
    if P(.32): f['worst_months'] = months_said(l, r, f['best_months'].v if 'best_months' in f else ())
    if P(.13): f['protections'] = r.sample(['credit_insurance', 'business_interruption', 'cyber_cover', 'price_contracts', 'cross_training', 'spare_equipment'], r.choice([1, 1, 1, 2]))
    # what makes the case hard
    f['fix'] = None; f['ask'] = None; f['unknown'] = []
    scal = [k for k in ('sales', 'payroll', 'rent', 'other_fixed', 'cash') if k in f]
    if kind == 'contradiction':
        q = r.random()
        if q < .2 and len(f['customers']) >= 1:                                      # customers that add up to more than the sales
            while len(f['customers']) < 2: f['customers'].append({'name': pick_name(l, r, 'companies', used)})
            a = r.choice([55, 60, 65, 70]); b = r.choice([50, 55, 60, 65]); f['customers'][0]['amount'] = share(a, l, r); f['customers'][1]['amount'] = share(b, l, r); f['over'] = True; f.pop('small_customers', None)
        elif scal:
            k = r.choice(scal + [x for x in ('rent', 'payroll', 'sales') if x in f]); good = f[k]; other = None
            while other is None or other.v == good.v: other = money(rnd(good.v * r.choice([.55, .7, .8, .85, .9, 1.1, 1.15, 1.25, 1.4, 1.8]), r, 2), good.unit, l, r, cur)
            f['ask' if q > .72 else 'fix'] = (k, other)
    if kind == 'missing' or r.random() < .08:
        for k in r.sample(['sales', 'rent', 'payroll', 'cash'], r.choice([1, 1, 2])):
            if f.get('ask') and f['ask'][0] == k or f.get('fix') and f['fix'][0] == k: continue
            f.pop(k, None); f['unknown'].append(k)
        if r.random() < .3:
            for c in f['customers'][:1]: 
                if 'amount' in c and c.pop('pays_in', None): f['unknown'].append('pays_in')
    f['noise'] = [money(rnd(base * r.uniform(.005, 1.5), r), 'money', l, r, cur) if r.random() < .8 else share(r.choice([5, 7, 10, 12, 15, 20, 30]), l, r, tail=0) for _ in range(r.choices([0, 1, 2], [.55, .33, .12])[0])]
    # figures that go to the table instead of the words
    f['table'] = None
    if table: make_table(f, r)
    return f

def make_table(f, r):
    l = f['lang']; H = HEAD[l]; cand = [(k, None) for k in ('sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash') if k in f]
    cand += [('customer', c) for c in f['customers'] if 'amount' in c and c['amount'].unit != 'percent'] + [('supplier', s) for s in f['suppliers'] if 'amount' in s and s['amount'].unit != 'percent' and 'what' in s] + [('loan', q) for q in f['loans'] if 'name' in q]
    if len(cand) < 2: return
    r.shuffle(cand); rows = cand[:r.randint(2, min(7, len(cand)))]
    if r.random() < .75: rows.sort(key=lambda x: ['sales', 'customer', 'payroll', 'rent', 'other_fixed', 'supplier', 'owner', 'loan', 'cash'].index(x[0]))
    get = lambda k, o: f[k] if o is None else o['amount' if k != 'loan' else 'payment']
    say = [get(k, o) for k, o in rows]; one = len({s.unit for s in say if s.unit != 'money'}) <= 1 and all(s.unit != 'money' for s in say)
    shape = r.choices(['period', 'joined', 'header'], [5, 2, 4 if one else 0])[0]; unit = next((s.unit for s in say if s.unit != 'money'), 'month')
    style = r.choice([['', '']] * 2 + [[{'en': ',', 'hi': 'in', 'hg': 'in', 'fr': ' '}.get(l, '.')] * 2] * 3); terms = any(k == 'customer' and 'pays_in' in o or k == 'supplier' and 'paid_in' in o for k, o in rows) and r.random() < .5
    code = f['currency'] and r.random() < .3
    head = [r.choice(H[0])]; am = r.choice(H[1])
    if shape == 'header': am = r.choice([am + ' / ' + r.choice(PERIOD_CELL[l][unit]), AMOUNT_BY[l].format(PERIOD_CELL[l][unit][0]), f'{am} ({r.choice(PERIOD_CELL[l][unit])})'])
    if code: am += f' ({f["cur"]})' if '(' not in am else f' {f["cur"]}'; f['code_in_table'] = True
    head.append(am)
    if shape == 'period': head.append(r.choice(H[2]))
    if terms: head.append(r.choice(H[3]))
    order = list(range(len(head)))
    if len(order) > 2 and r.random() < .25: order[1], order[2] = order[2], order[1]
    out = [head]
    for (k, o), s in zip(rows, say):
        v = str(s.v); sep = style[0]; cell = (indian(s.v) if sep == 'in' else group(v, sep) if sep else v) if len(v) > 3 else v
        if shape == 'joined' and s.unit != 'money': cell += ' ' + r.choice([p for p in PERIOD[l][s.unit] if not p.startswith('/') and len(p) < 14])
        s2 = Say(s.v, s.unit, cell, cell); s2.cell = True
        label = r.choice(LABEL[k][l]) if o is None else o['name'] if k != 'supplier' else (o['what'][0].upper() + o['what'][1:] if r.random() < .6 else o['name'])
        row = [label, cell]
        if shape == 'period': row.append('' if s.unit == 'money' else r.choice(PERIOD_CELL[l][s.unit]) if shape != 'x' else '')
        if terms:
            t = o and (o.get('pays_in') if k == 'customer' else o.get('paid_in') if k == 'supplier' else None); row.append(t.text if t else '')
            if t: t2 = Say(t.v, t.unit, t.text); t2.cell = True; o['pays_in' if k == 'customer' else 'paid_in'] = t2
        if o is None: f[k] = s2
        else: o['amount' if k != 'loan' else 'payment'] = s2; o['row'] = True
        out.append(row)
    if f['fix'] and f['fix'][0] in f and getattr(f[f['fix'][0]], 'cell', False): # the sheet has the old figure and the words correct it
        k, old = f['fix']; new = f[k]; i = next(i for i, (a, o) in enumerate(rows) if a == k); c = out[i + 1]; ov = str(old.v); c[1] = indian(old.v) if style[0] == 'in' else group(ov, style[0]) if style[0] else ov
        if shape == 'joined': c[1] += ' ' + r.choice([p for p in PERIOD[l][old.unit] if not p.startswith('/') and len(p) < 14]) if old.unit != 'money' else ''
        f[k] = money(new.v, new.unit, l, r, f['cur']); f['fix'] = (k, Say(old.v, old.unit, c[1])); f['fix_in_table'] = True
    if r.random() < .4: out.insert(r.randint(1, len(out)), [r.choice(JUNK[l]), str(r.choice([3, 4, 6, 7, 9, 11, 12, 14, 16, 24, 40, 85]))] + ([UNIT_JUNK[l]] if shape == 'period' else []) + ([''] if terms else []))
    d = r.choices([',', ';', '\t', ' | '], [8, 1, 1, 1])[0]; esc = lambda c: f'"{c}"' if d.strip() and d.strip() in c or (d == ',' and ',' in c) else c
    f['table'] = '\n'.join(d.join(esc(row[i]) for i in order) for row in out)
    f['rows'] = [k for k, _ in rows]

# ---------- what the model must answer ----------
_w = lambda c: c.isalnum() or 0x0900 <= ord(c) <= 0x094f
def places(low, t):
    """where t is in low as a whole piece («5 %» is not in «25 %»)"""
    t = t.lower(); out = []; i = low.find(t)
    while i >= 0:
        j = i + len(t)
        if not (i and _w(low[i - 1]) and _w(t[0])) and not (j < len(low) and _w(low[j]) and _w(t[-1])) and not (t[0].isdigit() and re.search(r'\d[.,]$', low[max(0, i - 2):i])): out.append(i)
        i = low.find(t, i + 1)
    return out
def gold(f, words):
    """Lines in the fixed order. Returns None when a figure that should be there is not in the text letter by letter."""
    low = words.lower()
    def q(s, o_name=None):
        if getattr(s, 'cell', False): return s.text
        at = places(low, s.text)
        if not at: raise LookupError(s.text)
        near = places(low, o_name)[0] if o_name and places(low, o_name) else None
        i = at[0] if near is None else min(at, key=lambda x: abs(x - near) + (0 if x > near else 40)); a, b = i, i + len(s.text); k = 0
        while len(places(low, words[a:b])) > 1 and k < 5:                         # longer until it is the only one
            m = re.match(r'[ ,]*[^\s.;!?|]+', words[b:]) ; 
            if m and words[b:b + 1] != '\n': b += m.end()
            else:
                m = re.search(r'[^\s.;!?|]+[ ]$', words[:a]); 
                if not m: break
                a = m.start()
            k += 1
        return words[a:b].strip(' ,')
    def nm(n):
        i = low.find(n.lower()); 
        if i < 0 and n.lower() not in (f['table'] or '').lower(): raise LookupError(n)
        return words[i:i + len(n)] if i >= 0 else n
    pos = lambda n: (low.find(n.lower()) if low.find(n.lower()) >= 0 else 10 ** 6)
    L = [f'sector | {f["sector"]}']; has = lambda k: k in f and f[k]
    if re.search(rf'(?<![A-Za-z]){f["cur"]}(?![A-Za-z])', words + ' ' + (f['table'] or '')): L.append(f'currency | {f["cur"]}')
    def scalar(k):
        if has(k): L.append(f'{k} | {f[k].unit} | {q(f[k])}')
        if f['ask'] and f['ask'][0] == k: L.append(f'{k} | {f["ask"][1].unit} | {q(f["ask"][1])}')
    sub = lambda o, ks: [L.append(f'- {k} | {o[k].unit} | {q(o[k], o.get("name") or o.get("role"))}') for k in ks if k in o]
    scalar('sales')
    for k in ('best_months', 'worst_months'):
        if has(k): L.append(f'{k} | {" ".join(map(str, f[k].v))} | {q(f[k])}')
    for c in sorted(f['customers'], key=lambda c: pos(c['name'])): L.append(f'customer | {nm(c["name"])}'); sub(c, ('amount', 'pays_in'))
    if has('small_customers'): L.append('small_customers'); sub(f['small_customers'], ('amount', 'pays_in'))
    for s in sorted(f['suppliers'], key=lambda c: pos(c['name'])):
        L.append(f'supplier | {nm(s["name"])}')
        if 'what' in s: L.append(f'- what | {nm(s["what"])}')
        sub(s, ('amount', 'paid_in'))
        if 'only_source' in s: L.append(f'- only_source | {"yes" if s["only_source"] else "no"}')
        sub(s, ('replace_in',))
    for k in ('payroll', 'rent', 'other_fixed', 'owner'): scalar(k)
    for q1 in sorted(f['loans'], key=lambda c: pos(c['name']) if 'name' in c else 0): L.append(f'loan | {nm(q1["name"]) if "name" in q1 else "-"}'); sub(q1, ('payment', 'months_left', 'balance'))
    if has('line'): L.append('line'); sub(f['line'], ('limit', 'drawn', 'rate'))
    scalar('cash')
    if has('key_person'): L.append(f'key_person | {nm(f["key_person"]["role"])}'); sub(f['key_person'], ('share', 'replace_in'))
    for k in ('systems_share', 'premises_share'): scalar(k)
    for c in sorted(f['channels'], key=lambda c: pos(c['name'])): L.append(f'channel | {nm(c["name"])}'); sub(c, ('share',))
    for p, t in f.get('protect_quotes', []): L.append(f'protection | {p} | {t}')
    return '\n'.join(L + ['end'])

def key(f, words):
    """The same facts as a Draft of AI_SPEC.md, in the format of the exam (used to check every example and to grade)."""
    low = words.lower(); tab = f['table'] or ''
    def N(s):
        v, u = s.v, s.unit
        if u == 'weeks': v, u = v * 7, 'days'
        if u == 'years': v, u = v * 12, 'months'
        t = s.text; at = places(low, t); return {'v': v, 'unit': u, 'quote': words[at[0]:at[0] + len(t)] if at and not getattr(s, 'cell', False) else t}
    def nm(n): i = low.find(n.lower()); return words[i:i + len(n)] if i >= 0 else n
    grp = lambda o, ks: {k: N(o[k]) for k in ks if k in o}
    d = {'sector': f['sector'], 'customers': [{'name': nm(c['name']), **grp(c, ('amount', 'pays_in'))} for c in f['customers']], 'loans': [{**({'name': nm(q['name'])} if 'name' in q else {}), **grp(q, ('payment', 'months_left', 'balance'))} for q in f['loans']],
         'suppliers': [{'name': nm(s['name']), **({'what': nm(s['what'])} if 'what' in s else {}), **grp(s, ('amount', 'paid_in', 'replace_in')), **({'only_source': s['only_source']} if 'only_source' in s else {})} for s in f['suppliers']],
         'channels': [{'name': nm(c['name']), 'share': N(c['share'])} for c in f['channels']], 'existing_protections': [{'id': p, 'quote': t} for p, t in f.get('protect_quotes', [])]}
    if re.search(rf'(?<![A-Za-z]){f["cur"]}(?![A-Za-z])', words + ' ' + tab): d['currency'] = f['cur']
    for k in ('sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash', 'systems_share', 'premises_share'):
        if k in f and not (f['ask'] and f['ask'][0] == k): d[k] = N(f[k])
    for k in ('best_months', 'worst_months'):
        if k in f: d[k] = list(f[k].v)
    if 'small_customers' in f: d['small_customers'] = grp(f['small_customers'], ('amount', 'pays_in'))
    if 'line' in f: d['line'] = grp(f['line'], ('limit', 'drawn', 'rate'))
    if 'key_person' in f: d['key_person'] = {'role': nm(f['key_person']['role']), **grp(f['key_person'], ('share', 'replace_in'))}
    d['customers'] = [c for c in d['customers'] if 'amount' in c]; d['suppliers'] = [c for c in d['suppliers'] if 'amount' in c]
    d['missing'] = [u for u in f['unknown'] if u != 'pays_in']; d['traps'] = []
    if f['fix']: k, o = f['fix']; d['traps'].append({'field': k, 'expected': d[k], 'evidence': [o.text, d[k]['quote']]})
    if f['ask']:
        k, o = f['ask']; an = [a for a in ('sales', 'payroll', 'rent', 'cash', 'other_fixed', 'owner', 'systems_share') if a in d][:2]; d['missing'].append(k)
        if an: d['traps'].append({'field': k, 'expected': 'ask', 'evidence': [f[k].text, o.text], 'anchors': an})
    if f.get('over'): d['traps'].append({'field': 'customer_total', 'expected': 'ask', 'evidence': [c['amount'].text for c in f['customers'][:2]]})
    return d

def allowed(f):
    """every text that carries a number on purpose, right or not, so that the check can find the ones nobody asked for"""
    out = [n.text for n in f['noise']] + [x[1].text for x in (f['fix'], f['ask']) if x]
    def walk(o):
        if isinstance(o, Say): out.append(o.text)
        elif isinstance(o, dict): [walk(v) for v in o.values()]
        elif isinstance(o, (list, tuple)): [walk(v) for v in o]
    walk({k: v for k, v in f.items() if k not in ('noise', 'fix', 'ask')}); return out + [t for _, t in f.get('protect_quotes', [])]

def record(f, words, author, seed):
    if author != 'composed':
        if re.search(r'\[|\]|\{|\*\*|TABLE|«', words): raise LookupError('marks left in the text')
        stem = lambda t: {w[:5] for w in re.findall(r'[^\W\d_][\w\u0900-\u097f]*', t.lower()) if len(w) >= (3 if f['lang'] == 'hi' else 5)}
        if not f.get('hint') and f['business'] and not stem(f['business']) & stem(words) and stem(f['business']): raise LookupError('the trade is not said')
        repair(f, words)
    lines = gold(f, words); return {'id': f'{author}-{seed}', 'lang': f['lang'], 'kind': f['kind'], 'author': author, 'words': words, 'table': f['table'], 'lines': lines, 'key': key(f, words), 'allowed': allowed(f)}

# ---------- when the writer changed a piece a little («5 %» for «5%», «35 % de lo que vendemos» for «35 por ciento») ----------
import subprocess, threading, pathlib
_node = None; _lock = threading.Lock()
def numbers_in(text, lang):
    """all the numbers of a text, read by the same code the page uses; places are given in Python characters"""
    global _node
    with _lock:
        if _node is None or _node.poll() is not None: _node = subprocess.Popen(['node', str(pathlib.Path(__file__).resolve().parent / 'numbers_server.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='utf8')
        _node.stdin.write(json.dumps({'lang': lang, 'text': text}) + '\n'); _node.stdin.flush(); return json.loads(_node.stdout.readline())
def says(f):
    out = []
    def walk(o):
        if isinstance(o, Say): out.append(o)
        elif isinstance(o, dict): [walk(v) for v in o.values()]
        elif isinstance(o, (list, tuple)): [walk(v) for v in o]
    walk({k: v for k, v in f.items() if k not in ('best_months', 'worst_months')}); return out
def repair(f, words):
    """finds the piece again by its value; only when exactly one number of the text has that value and that kind"""
    low = words.lower(); miss = [s for s in says(f) if not getattr(s, 'cell', False) and not places(low, s.text)]
    if not miss: return 0
    if any(ord(c) > 0xffff for c in words): raise LookupError('symbols outside the plane')
    N = numbers_in(words, f['lang']); L = ('days', 'weeks', 'months', 'years')
    for s in miss:
        def fits(n):
            if abs(n['v'] - s.v) > abs(s.v) * .004 + 1e-9: return False
            t = n.get('time')
            if s.unit == 'percent': return bool(n.get('percent'))
            if n.get('percent'): return False
            return t and t + 's' == s.unit if s.unit in L else t in (None, s.unit) if s.unit != 'money' else True
        c = [n for n in N if fits(n)]
        if not c or s.v == 0 or len({n['text'].lower() for n in c}) != 1: raise LookupError(f'{s.text}')
        n = c[0]; e = n['end']
        if n.get('time') and n.get('timeAt', 99) < 14: e = max(e, n['timeEnd'])
        s.text = words[n['start']:e]; s.fixed = True
    return len(miss)
