"""Turns the drawn facts into the words of an owner: composed by code from sentence patterns, or asked from a language model with a sheet of literal pieces."""
import json, random, re, functools
from langs import *
from hand import HAND, DROP_LOCAL
from facts import RAW, LANGS, Say, gold, company, vocab, number

PROT = {
 'credit_insurance': {'en': ['credit insurance on our invoices', 'insurance in case a customer does not pay', 'trade credit insurance'], 'es': ['un seguro de crédito por si un cliente no paga', 'seguro de crédito', 'las facturas aseguradas contra impago'], 'pt': ['seguro de crédito', 'um seguro para o caso de um cliente não pagar', 'as faturas seguras contra calote'], 'fr': ['une assurance-crédit', 'une assurance en cas de client qui ne paie pas', 'nos factures assurées contre les impayés'], 'de': ['eine Kreditversicherung', 'eine Versicherung gegen Zahlungsausfall', 'eine Forderungsausfallversicherung'], 'hi': ['उधार बीमा', 'ग्राहक पैसा न दे तो उसका बीमा'], 'hg': ['credit insurance', 'client paisa na de toh uska insurance']},
 'business_interruption': {'en': ['business interruption insurance', 'a policy that pays if we have to close', 'insurance that covers lost sales while we are shut'], 'es': ['un seguro que paga si tenemos que cerrar', 'seguro de lucro cesante', 'póliza por interrupción del negocio'], 'pt': ['seguro de lucros cessantes', 'um seguro que paga se tivermos de fechar', 'seguro por interrupção da atividade'], 'fr': ['une assurance perte d\'exploitation', 'un contrat qui paie si nous devons fermer'], 'de': ['eine Betriebsunterbrechungsversicherung', 'eine Versicherung, die zahlt, wenn wir schließen müssen', 'eine Betriebsausfallversicherung'], 'hi': ['कारोबार रुकने का बीमा', 'दुकान बंद करनी पड़े तो पैसा देने वाला बीमा'], 'hg': ['business interruption insurance', 'band karna pade toh paisa dene wala insurance']},
 'cyber_cover': {'en': ['cyber insurance', 'backups that we test every month', 'a policy against hacking'], 'es': ['un seguro contra ciberataques', 'copias de seguridad que probamos cada mes', 'póliza cibernética'], 'pt': ['seguro cibernético', 'cópias de segurança testadas', 'um seguro contra ataques informáticos'], 'fr': ['une assurance cyber', 'des sauvegardes testées régulièrement', 'un contrat contre le piratage'], 'de': ['eine Cyberversicherung', 'getestete Datensicherungen', 'eine Police gegen Hackerangriffe'], 'hi': ['साइबर बीमा', 'जाँचा हुआ बैकअप'], 'hg': ['cyber insurance', 'tested backup']},
 'price_contracts': {'en': ['fixed-price contracts with our suppliers', 'purchase prices fixed by contract', 'a contract that holds the price until next year'], 'es': ['contratos de precio fijo con los proveedores', 'el precio de compra fijado por contrato', 'los precios amarrados por contrato'], 'pt': ['contratos de preço fixo com os fornecedores', 'o preço de compra fechado em contrato'], 'fr': ['des contrats à prix fixe avec nos fournisseurs', 'des prix d\'achat bloqués par contrat'], 'de': ['Festpreisverträge mit den Lieferanten', 'vertraglich feste Einkaufspreise'], 'hi': ['सप्लायर से तय दाम का करार', 'खरीद का दाम करार में बंधा हुआ'], 'hg': ['supplier ke saath fixed price contract', 'rate contract mein fix']},
 'cross_training': {'en': ['a second person trained for that job', 'someone already trained to step in', 'a deputy who knows the whole job'], 'es': ['una segunda persona entrenada para ese puesto', 'alguien preparado para reemplazarlo', 'un suplente que ya sabe hacer todo'], 'pt': ['uma segunda pessoa treinada para essa função', 'alguém já preparado para substituir', 'um suplente que sabe fazer tudo'], 'fr': ['une deuxième personne formée à ce poste', 'quelqu\'un déjà formé pour prendre le relais'], 'de': ['eine zweite Person, die dafür angelernt ist', 'einen eingearbeiteten Vertreter'], 'hi': ['उस काम के लिए सिखाया हुआ दूसरा आदमी', 'काम संभालने को तैयार दूसरा व्यक्ति'], 'hg': ['us kaam ke liye trained doosra banda', 'ek backup banda jo sab jaanta hai']},
 'spare_equipment': {'en': ['a maintenance contract for the main machine', 'a spare machine in the back', 'a second machine ready to start'], 'es': ['un contrato de mantenimiento para la máquina principal', 'una máquina de repuesto', 'un equipo de reserva listo'], 'pt': ['um contrato de manutenção da máquina principal', 'uma máquina de reserva', 'um equipamento suplente pronto'], 'fr': ['un contrat d\'entretien pour la machine principale', 'une machine de secours', 'un appareil de rechange prêt'], 'de': ['einen Wartungsvertrag für die Hauptmaschine', 'eine Ersatzmaschine', 'ein Reservegerät, das bereitsteht'], 'hi': ['मुख्य मशीन का रखरखाव करार', 'एक अतिरिक्त मशीन'], 'hg': ['main machine ka maintenance contract', 'ek spare machine']}}
HAVE = {'en': ['We have {}.', 'By the way, we already have {}.', 'There is also {}, we took it out some time ago.', 'What we do have is {}.'], 'es': ['Tenemos {}.', 'Por cierto, ya contamos con {}.', 'Eso sí, tenemos {}.', 'Desde hace tiempo tenemos {}.'], 'pt': ['Temos {}.', 'Aliás, já temos {}.', 'O que temos é {}.', 'Há tempos que temos {}.'], 'fr': ['Nous avons {}.', 'Au fait, on a déjà {}.', 'Par contre, nous avons {}.', 'On a pris {} il y a un moment.'], 'de': ['Wir haben {}.', 'Übrigens haben wir schon {}.', 'Was wir haben: {}.', 'Seit einer Weile haben wir {}.'], 'hi': ['हमारे पास {} है।', 'वैसे {} पहले से है।'], 'hg': ['Humare paas {} hai.', 'Waise {} pehle se hai.']}
ABOUT = {'en': {'sales': 'our sales', 'payroll': 'the wages', 'rent': 'the rent', 'other_fixed': 'the other fixed costs', 'cash': 'the money in the bank'}, 'es': {'sales': 'las ventas', 'payroll': 'la nómina', 'rent': 'el alquiler', 'other_fixed': 'los otros gastos fijos', 'cash': 'lo que hay en el banco'}, 'pt': {'sales': 'as vendas', 'payroll': 'a folha de salários', 'rent': 'o aluguel', 'other_fixed': 'os outros custos fixos', 'cash': 'o dinheiro no banco'},
 'fr': {'sales': 'les ventes', 'payroll': 'les salaires', 'rent': 'le loyer', 'other_fixed': 'les autres charges fixes', 'cash': 'la trésorerie'}, 'de': {'sales': 'der Umsatz', 'payroll': 'die Löhne', 'rent': 'die Miete', 'other_fixed': 'die übrigen Fixkosten', 'cash': 'das Geld auf dem Konto'}, 'hi': {'sales': 'बिक्री', 'payroll': 'वेतन', 'rent': 'किराया', 'other_fixed': 'बाकी तय खर्च', 'cash': 'बैंक में पड़ा पैसा'}, 'hg': {'sales': 'sales', 'payroll': 'salary ka total', 'rent': 'rent', 'other_fixed': 'baaki fixed kharcha', 'cash': 'bank ka balance'}}
FIX_TABLE = {'en': ['In the sheet {X} is out of date; the right figure is {NEW}.', 'Ignore the line for {X} in the table, it changed: it is {NEW} now.', 'The table still has the old number for {X}. Use {NEW}.', 'Careful, {X} in the sheet was typed wrong, it should say {NEW}.'], 'es': ['En la hoja {X} quedó con el dato viejo; lo correcto es {NEW}.', 'No uses el renglón de {X} de la tabla, cambió: ahora es {NEW}.', 'Ojo, en el cuadro {X} está mal escrito, debe decir {NEW}.'], 'pt': ['Na folha {X} está desatualizado; o certo é {NEW}.', 'Ignore a linha de {X} na tabela, mudou: agora é {NEW}.', 'Atenção, {X} está errado no quadro, devia ser {NEW}.'],
 'fr': ['Dans la feuille, {X} n\'est plus à jour ; le bon chiffre est {NEW}.', 'Ne prenez pas la ligne pour {X} du tableau, ça a changé : c\'est {NEW} maintenant.', 'Attention, {X} est mal noté dans le tableau, il faut lire {NEW}.'], 'de': ['Im Blatt ist {X} veraltet; richtig ist {NEW}.', 'Die Zeile für {X} in der Tabelle bitte nicht nehmen, das hat sich geändert: jetzt sind es {NEW}.', 'Achtung, {X} steht in der Tabelle falsch, es muss {NEW} heißen.'], 'hi': ['शीट में {X} पुराना लिखा है, सही रकम {NEW} है।', 'तालिका में {X} वाली पंक्ति मत लेना, अब {NEW} है।'], 'hg': ['Sheet mein {X} purana likha hai, sahi figure {NEW} hai.', 'Table mein {X} wali line mat lena, ab {NEW} hai.']}
LOAN_ROW = {'en': ['{L} is a loan; the instalment is in the table.', 'The line {L} is what we pay back on a loan.'], 'es': ['{L} es un préstamo; la cuota está en la tabla.', 'El renglón {L} es la cuota de un crédito.'], 'pt': ['{L} é um empréstimo; a prestação está na tabela.', 'A linha {L} é a prestação de um crédito.'], 'fr': ['{L} est un prêt ; la mensualité est dans le tableau.', 'La ligne {L}, c\'est le remboursement d\'un emprunt.'], 'de': ['{L} ist ein Kredit; die Rate steht in der Tabelle.', 'Die Zeile {L} ist die Rate für einen Kredit.'], 'hi': ['{L} एक कर्ज है, किस्त तालिका में है।'], 'hg': ['{L} ek loan hai, EMI table mein hai.']}
INTRO = {'en': ['I run {O}, {B} in {P}.', 'This is {O}, from {P}.', '{O}, {P}. We are {B}.', 'Hello, {O} here. We have {B} in {P}.', 'My sister and I have {B}, it is called {O}.'], 'es': ['Tengo {O}, {B} en {P}.', 'Le escribo de {O}, en {P}.', 'Somos {O}, {B}, de {P}.', 'Hola, soy la dueña de {O}. Es {B} en {P}.', 'Manejo {B} con mi hermano, se llama {O}.'], 'pt': ['Tenho {O}, {B} em {P}.', 'Escrevo de {O}, em {P}.', 'Somos {O}, {B}, de {P}.', 'Olá, sou o dono de {O}. É {B} em {P}.'], 'fr': ['Je tiens {O}, {B} à {P}.', 'Je vous écris de {O}, à {P}.', 'Nous sommes {O}, {B}, à {P}.', 'Bonjour, ici {O}. C\'est {B} à {P}.'],
 'de': ['Ich führe {O}, {B} in {P}.', 'Hier ist {O} aus {P}.', 'Wir sind {O}, {B} in {P}.', 'Hallo, {O} aus {P}. Das ist {B}.'], 'hi': ['मैं {P} में {O} चलाता हूँ, {B}।', 'हम {O} वाले हैं, {P} से। हमारा काम {B} है।', 'नमस्ते, {O} से लिख रही हूँ, {P}। {B} है।'], 'hg': ['Main {P} mein {O} chalata hoon, {B}.', 'Hum {O} wale hain, {P} se. Humara kaam {B} hai.', 'Hello ji, {O} se bol rahi hoon, {P}. {B} hai.']}
NEED = {'sales': 'A', 'customer': 'N', 'small': '', 'supplier': 'N', 'source': 'N', 'loan': 'A', 'credit': 'C', 'cash': 'A', 'person': 'K', 'stops': '', 'channel': 'HS', 'season': '', 'currency': 'Z', 'costs': '', 'noise': 'A', 'fix': 'XNEW'}
ALL = {'sales': 'A', 'customer': 'NAD', 'small': 'AD', 'supplier': 'NWAD', 'source': 'NR', 'loan': 'LAMB', 'credit': 'CUI', 'cash': 'A', 'person': 'KST', 'stops': 'CS', 'channel': 'HS', 'season': 'GB', 'currency': 'Z', 'costs': 'PRFO', 'noise': 'A'}

@functools.lru_cache(None)
def patterns(p, l):
    out = []; raw = [x for f in sorted(RAW.glob(f'pat_{p}_{l}*.json')) if not (f.stem.endswith('_g') and p in DROP_LOCAL) for x in json.loads(f.read_text(encoding='utf8'))] + HAND.get(p, {}).get(l, [])
    for x in raw:
        o = x if isinstance(x, dict) else {'t': x}; t = o.get('t') or o.get('sentence')
        if not isinstance(t, str): continue
        if '?' in t or '¿' in t: continue                                                # a question does not state a fact
        t = t.strip(); ph = re.findall(r'\{(\w+)\}', t); s = ''.join(sorted(set(ph)))
        if len(ph) != len(set(ph)) or re.search(r'\d|%|‘\{|\{\{', re.sub(r'\{\w+\}', '', t)) or '|' in t.replace(' || ', ''): continue
        if p == 'fix':
            if set(ph) != {'X', 'OLD', 'NEW'} : continue
        elif p in ALL and not set(ph) <= set(ALL[p]): continue
        elif p in ('protect', 'unknown') and ph: continue
        if any(c not in ph for c in (NEED.get(p, '') if p != 'fix' else '')): continue
        if p in ('costs', 'stops') and len(ph) != 1 or p in ('small', 'season') and not ph: continue
        if o.get('about'): o = {**o, 'about': {'wages': 'payroll', 'total sales': 'sales', 'cash in the bank': 'cash'}.get(o['about'], o['about'])}
        out.append({**o, 't': t, 'ph': frozenset(ph)})
    return out

def fill(t, m): return re.sub(r'\{(\w+)\}', lambda x: m[x[1]], t)
def cover(p, l, r, m, anchor=''):
    """sentences that say every key of m, each with the anchor, none twice"""
    todo = set(m) - set(anchor); out = []; pats = patterns(p, l); first = True
    while todo or first:
        c = [x for x in pats if x['ph'] <= set(m) and set(anchor) <= x['ph'] and (x['ph'] - set(anchor)) <= todo and (x['ph'] - set(anchor) or not todo)]
        if not c: raise LookupError(f'{p} {l} {sorted(m)}')
        best = max(len(x['ph']) for x in c); c = [x for x in c if len(x['ph']) == best] if r.random() < .75 else c
        x = r.choice(c); out.append(fill(x['t'], m)); todo -= x['ph']; first = False
    return ' '.join(out)

@functools.lru_cache(None)
def remark_pool(l):
    pool = []
    for f in sorted(RAW.glob(f'remarks_{l}_*.json')): pool += json.loads(f.read_text(encoding='utf8'))
    return [s for s in pool if isinstance(s, str) and not re.search(r'[\u0400-\u04ff\u3000-\u9fff\uac00-\ud7af]', s) and '|' not in s and '%' not in s and len(s) < 260]
def remarks(l, r, n): pool = remark_pool(l); return r.sample(pool, min(n, len(pool)))
cap = lambda s: s[:1].upper() + s[1:]
end = lambda s, l: s if re.search(r'[.!?।…]["»”)]?$', s) else s + ('।' if l == 'hi' else '.')

def compose(f, r):
    l = f['lang']; T = lambda s: s.text; cell = lambda s: getattr(s, 'cell', False); units = []; add = lambda s: units.append(end(cap(s), l))
    def say(k, s): return cover('sales' if k == 'sales' else 'cash' if k == 'cash' else 'costs', l, r, {{'sales': 'A', 'cash': 'A', 'payroll': 'P', 'rent': 'R', 'other_fixed': 'F', 'owner': 'O'}[k]: T(s)})
    first = []; late = []
    for k in ('sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash'):
        if k not in f: continue
        if f['fix'] and f['fix'][0] == k:
            m = {'X': ABOUT[l][k], 'OLD': T(f['fix'][1]), 'NEW': T(f[k])}
            if f.get('fix_in_table'): add(fill(r.choice(FIX_TABLE[l]), m))
            else:
                a = fill(r.choice(patterns('fix', l))['t'], m).split('||')
                if len(a) == 2 and r.random() < .4: first.append(end(cap(a[0].strip()), l)); late.append(end(cap(a[1].strip()), l))
                else: add(' '.join(end(cap(x.strip()), l) for x in a))
        elif not cell(f[k]): (first.append(end(cap(say(k, f[k])), l)) if f['ask'] and f['ask'][0] == k else add(say(k, f[k])))
        if f['ask'] and f['ask'][0] == k: late.append(end(cap(say(k, f['ask'][1])), l))
    for c in f['customers']:
        if c.get('row'):
            s = fill(r.choice(CUSTOMER_ROW[l]), {'N': c['name']})
            if 'pays_in' in c and not cell(c['pays_in']): s += ' ' + cover('customer', l, r, {'N': c['name'], 'D': T(c['pays_in'])}, 'N')
            add(s)
        else: add(cover('customer', l, r, {'N': c['name'], **({'A': T(c['amount'])} if 'amount' in c else {}), **({'D': T(c['pays_in'])} if 'pays_in' in c else {})}, 'N'))
    if 'small_customers' in f: c = f['small_customers']; add(cover('small', l, r, {**({'A': T(c['amount'])} if 'amount' in c else {}), **({'D': T(c['pays_in'])} if 'pays_in' in c else {})}))
    for s in f['suppliers']:
        if s.get('row'):
            t = fill(r.choice(SUPPLIER_ROW[l]), {'N': s['name'], 'W': s['what']})
            if 'paid_in' in s and not cell(s['paid_in']): t += ' ' + cover('supplier', l, r, {'N': s['name'], 'W': s['what'], 'D': T(s['paid_in'])}, 'N')
        else: t = cover('supplier', l, r, {'N': s['name'], **({'W': s['what']} if 'what' in s else {}), **({'A': T(s['amount'])} if 'amount' in s else {}), **({'D': T(s['paid_in'])} if 'paid_in' in s else {})}, 'N')
        if 'only_source' in s or 'replace_in' in s:
            want = s.get('only_source'); c = [x for x in patterns('source', l) if x.get('only') is want and (('R' in x['ph']) == ('replace_in' in s) or ('R' not in x['ph'] and want is not None))]
            if not c: raise LookupError('source')
            c2 = [x for x in c if ('R' in x['ph']) == ('replace_in' in s)]
            x = r.choice(c2 or c); t = end(t, l) + ' ' + cap(fill(x['t'], {'N': s['name'], **({'R': T(s['replace_in'])} if 'replace_in' in s else {})}))
            if 'replace_in' in s and 'R' not in x['ph']: s.pop('replace_in')
        add(t)
    for q in f['loans']:
        if q.get('row'): t = fill(r.choice(LOAN_ROW[l]), {'L': q['name']}); 
        else: t = cover('loan', l, r, {**({'L': q['name']} if 'name' in q else {}), 'A': T(q['payment']), **({'M': T(q['months_left'])} if 'months_left' in q else {}), **({'B': T(q['balance'])} if 'balance' in q else {})}, 'A')
        if q.get('row'): q.pop('months_left', None); q.pop('balance', None)
        add(t)
    if 'line' in f: q = f['line']; add(cover('credit', l, r, {'C': T(q['limit']), **({'U': T(q['drawn'])} if 'drawn' in q else {}), **({'I': T(q['rate'])} if 'rate' in q else {})}, 'C'))
    if 'key_person' in f: k = f['key_person']; add(cover('person', l, r, {'K': k['role'], **({'S': T(k['share'])} if 'share' in k else {}), **({'T': T(k['replace_in'])} if 'replace_in' in k else {})}, 'K'))
    if 'systems_share' in f: add(cover('stops', l, r, {'C': T(f['systems_share'])}))
    if 'premises_share' in f: add(cover('stops', l, r, {'S': T(f['premises_share'])}))
    for c in f['channels']: add(cover('channel', l, r, {'H': c['name'], 'S': T(c['share'])}))
    s = {**({'G': T(f['best_months'])} if 'best_months' in f else {}), **({'B': T(f['worst_months'])} if 'worst_months' in f else {})}
    if s: add(cover('season', l, r, s))
    if f['currency'] and not f.get('code_in_table'): add(cover('currency', l, r, {'Z': f['cur']}))
    f['protect_quotes'] = []
    for p in f['protections']: t = r.choice(PROT[p][l]); add(fill(r.choice(HAVE[l]).replace('{}', '{T}'), {'T': t})); f['protect_quotes'].append((p, t))
    for u in f['unknown']:
        c = [x for x in patterns('unknown', l) if x.get('about') == u]
        if c: add(r.choice(c)['t'])
    for n in f['noise']: add(fill(r.choice(patterns('noise', l))['t'], {'A': T(n)}))
    r.shuffle(units); units = first + units
    if f['kind'] == 'plain' and r.random() < .5: units.sort(key=lambda u: 0)
    for t in remarks(l, r, r.choice([0, 1, 2, 3, 3, 4, 5, 6])): units.insert(r.randint(len(first), len(units)), end(cap(t), l))
    for t in late: units.insert(r.randint(min(len(units), len(first) + 2), len(units)), t)
    if f['table']: units.insert(r.randint(0, len(units)), r.choice(SEE_TABLE[l]))
    it = end(cap(fill(r.choice(INTRO[l]), {'O': f['own_name'], 'B': f['business'], 'P': f['place']})), l); units.insert(0 if r.random() < .85 else r.randint(0, len(units)), it)
    k = r.random(); sep = [' '] * len(units) if k < .7 else [r.choice([' ', ' ', '\n', '\n\n']) for _ in units] if k < .92 else ['\n'] * len(units)
    return ''.join(u + s for u, s in zip(units, sep)).strip()

# ---------- the sheet for a language model that writes the whole message ----------
LANGNAME = {'en': 'English', 'es': 'Spanish', 'pt': 'Portuguese', 'fr': 'French', 'de': 'German', 'hi': 'Hindi in Devanagari script', 'hg': 'Hinglish: Hindi mixed with English words, all in Latin letters, the way people type on WhatsApp'}
STYLES = ['a voice note turned into text, with one interruption', 'a WhatsApp message, long and a bit messy', 'an email to an adviser, polite and orderly', 'somebody who changes the subject all the time', 'short dry sentences, a person in a hurry', 'an older person who tells small stories', 'spoken while driving or loading boxes', 'somebody good with numbers but bad at order', 'warm and chatty, first the people and then the money', 'grumpy, complains about paperwork', 'a daughter who writes for her father', 'notes joined into a paragraph', 'the partner who took over last month and reads from a notebook', 'very precise, a former accountant']
WRONG = ['two digits were swapped', 'that was the old premises or the old contract', 'that was last year', 'you read the wrong line of the notebook', 'your partner or the bookkeeper has just told you otherwise', 'it included something that does not belong there', 'the paper was a draft', 'you mixed it up with another shop', 'it changed this month']
SALES = ['total sales of the business', 'total sales, called the way this trade calls them (takings, fees, tickets, turnover, tuition, billing…)', 'everything the business sells or invoices', 'how much moves through the business in sales']
CASH = ['money available today in the bank and the till', 'money free to use right now in the account', 'what is lying in the bank and could be spent today', 'the balance you have at hand']
def sheet(f, r):
    hint = f['hint'] = f.get('hint', False); l = f['lang']; F = []; cell = lambda s: getattr(s, 'cell', False); Q = lambda s: f'«{s.text}»'; first, late = [], []
    G = {'sales': r.choice(SALES) if hint else 'total sales of the business', 'payroll': 'wages of the staff', 'rent': 'rent of the premises', 'other_fixed': 'other fixed costs (say that they are the other fixed costs or overheads)', 'owner': 'what the owner takes out for himself or herself', 'cash': r.choice(CASH) if hint else 'money available today in the bank and the till'}
    for k, g in G.items():
        if k not in f: continue
        if hint and f['fix'] and f['fix'][0] == k:
            why = r.choice(WRONG); F.append(f'{g}: the table shows another figure; say that the one there must not be used because {why}, without repeating it, and give the good one: {Q(f[k])}' if f.get('fix_in_table') else f'{g}: give {Q(f["fix"][1])}; {r.choice(["at once", "in the next sentence", "later on"])} make clear, in your own way, that {why}, and that the good one is {Q(f[k])}')
        elif f['fix'] and f['fix'][0] == k:
            if f.get('fix_in_table'): F.append(f'{g}: the table has an old or mistyped figure; say so, without repeating it, and give the right one: {Q(f[k])}')
            else: F.append(f'{g}: first give {Q(f["fix"][1])} as if it were right; {r.choice(["straight away", "some sentences later"])} correct yourself: that was wrong or old, the right one is {Q(f[k])}')
        elif f['ask'] and f['ask'][0] == k: first.append(f'{g}: {Q(f[k])}'); late.append(f'{g}, said again as plain fact with another figure, without noticing and without any comment: {Q(f["ask"][1])}')
        elif not cell(f[k]): F.append(f'{g}: {Q(f[k])}')
    for c in f['customers']:
        t = f'an important customer, «{c["name"]}»'
        if 'amount' in c: t += (', its amount is in the table, do not repeat it' if cell(c['amount']) else f', {r.choice(["it makes up", "it represents", "it accounts for"]) if c["amount"].unit == "percent" else r.choice(["it buys for", "it brings in", "it spends with us"])} {Q(c["amount"])}')
        if 'pays_in' in c: t += (', its payment time is in the table' if cell(c['pays_in']) else r.choice([f'; it pays us {Q(c["pays_in"])} after the invoice', f'; we wait {Q(c["pays_in"])} for its money', f'; its payment term is {Q(c["pays_in"])}']) if c['pays_in'].v else f'; it pays at once: {Q(c["pays_in"])}')
        F.append(t)
    if 'small_customers' in f: c = f['small_customers']; F.append('all the small customers together (walk-ins or private people)' + (f': they are {Q(c["amount"])}' if 'amount' in c else '') + ((f'; they pay at once, {Q(c["pays_in"])}' if not c['pays_in'].v else f'; they take {Q(c["pays_in"])} to pay') if 'pays_in' in c else ''))
    for s in f['suppliers']:
        t = f'a supplier, «{s["name"]}»' + (f', from whom we buy «{s["what"]}»' if 'what' in s else '')
        if 'amount' in s: t += (', the amount is in the table, do not repeat it' if cell(s['amount']) else f', we spend {Q(s["amount"])} with them')
        if 'paid_in' in s: t += (', the payment time is in the table' if cell(s['paid_in']) else r.choice([f'; we pay them {Q(s["paid_in"])} after the delivery', f'; they give us {Q(s["paid_in"])} to pay', f'; our payment term with them is {Q(s["paid_in"])}']) if s['paid_in'].v else f'; we pay them at once, {Q(s["paid_in"])}')
        if 'only_source' in s: t += '; nobody else sells it, it is the only source' if s['only_source'] else '; there is another place where we could buy the same'
        if 'replace_in' in s: t += f'; finding and starting with another supplier would take {Q(s["replace_in"])}'
        F.append(t)
    for q in f['loans']:
        if q.get('row'): q.pop('months_left', None); q.pop('balance', None)
        F.append('a bank loan' + (f' called «{q["name"]}»' if 'name' in q else ' (give it no name)') + (', its instalment is in the table' if cell(q['payment']) else f', the instalment is {Q(q["payment"])}') + (f'; time left: {Q(q["months_left"])}' if 'months_left' in q else '') + (f'; still owed: {Q(q["balance"])}' if 'balance' in q else ''))
    if 'line' in f: q = f['line']; F.append(f'a credit line or overdraft with the bank, limit {Q(q["limit"])}' + (f'; used so far {Q(q["drawn"])}' if 'drawn' in q else '') + (f'; interest rate {Q(q["rate"])}' if 'rate' in q else ''))
    if 'key_person' in f: k = f['key_person']; F.append(f'a key person, the «{k["role"]}»' + (f': without that person we lose {Q(k["share"])} (of the sales)' if 'share' in k else '') + (f'; to replace that person we would need {Q(k["replace_in"])}' if 'replace_in' in k else ''))
    if 'systems_share' in f: F.append(f'when the computers or systems are down we stop selling {Q(f["systems_share"])}')
    if 'premises_share' in f: F.append(f'if we could not use the premises we would stop selling {Q(f["premises_share"])}')
    for c in f['channels']: F.append(f'a way of selling, «{c["name"]}»: {Q(c["share"])} come through it')
    if 'best_months' in f: F.append(f'best months for sales: {Q(f["best_months"])}')
    if 'worst_months' in f: F.append(f'weakest months for sales: {Q(f["worst_months"])}')
    if f['currency'] and not f.get('code_in_table'): F.append(f'the figures are in «{f["cur"]}» (write the three letters)')
    f['protect_quotes'] = []
    for p in f['protections']: t = r.choice(PROT[p][l]); f['protect_quotes'].append((p, t)); F.append(f'something we already have: «{t}»')
    U = {'sales': 'the total sales', 'rent': 'the rent', 'payroll': 'the wages', 'cash': 'the money in the bank', 'pays_in': 'how long that customer takes to pay'}
    for u in f['unknown']: F.append(f'say, without any figure, that you do not know or cannot give {U[u]}')
    for n in f['noise']: F.append(f'a figure that has nothing to do with the accounts, {Q(n)}: {r.choice(["the price of a machine bought years ago", "what a competitor or a cousin sells", "a fine", "a prize or a raffle", "an offer that was not accepted", "a discount seen somewhere"])}')
    r.shuffle(F); F = first + F
    for x in late: F.insert(r.randint(min(len(F), 3), len(F)), x)
    n = r.choices([0, 1, 2, 3, 4], [.1, .2, .3, .25, .15])[0]; people = number(r.choice([3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 16, 19, 22, 27, 34, 48]), l, r)
    if r.random() < .6: F.insert(r.randint(0, len(F)), f'how many we are at work: «{people}»')
    low = 60 + 9 * len(F); words = min(240, low + r.choice([0, 20, 40, 60]))
    p = f'''Write the message that the owner of a small company sends to an adviser who asked about the business. Language: {LANGNAME[l]}. Style: {r.choice(STYLES)}.
The company: {f["business"]}, called {f["own_name"]}, in {f["place"]} (all invented). {("Do not name the kind of business (" + f["business"] + "). Let it show from what you do there: verbs, tools, products, the people who come.") if hint else ("Near the beginning say in plain words what kind of business it is (" + f["business"] + ").")}
Facts to weave in, in this order. Every piece between «» must appear letter by letter (digits stay digits, words stay words), without the marks «», exactly once:
''' + '\n'.join(f'{i + 1}. {x}' for i, x in enumerate(F)) + f'''
{"Add " + str(n) + " odd, concrete side remarks about something else (objects, people, weather), without money, percentages or lengths of time." if n else "No side remarks."}
{"The message comes with a table; mention that it is attached but do not repeat its figures:" + chr(10) + f["table"] if f["table"] else ""}
About {words} words. Running text, no lists, no headings, no greeting formulas at the end. Do not add any other amount, percentage, length of time or month. Do not calculate anything. Say clearly what each figure is, in words that fit the language; vary how you say it. Answer only with the message: no blanks to fill in, no brackets, no stage directions, no name for the adviser.'''
    return p

# ---------- a second sheet, with other wording, only for the 200 examples kept aside ----------
STYLES_B = ['dictates while walking to the bank', 'writes at night on the phone, no patience', 'answers a list of questions but skips around', 'explains it to somebody who knows nothing of the trade', 'keeps being interrupted by a customer at the counter', 'reads from several papers on the table', 'is new in the job and a little unsure', 'talks as if to an old friend', 'is proud of the place and digresses about it', 'writes a formal letter with some spoken phrases', 'transcribed phone call, only the owner\'s side', 'writes in one breath, with few full stops']
def sheet_b(f, r):
    l = f['lang']; F = []; cell = lambda s: getattr(s, 'cell', False); Q = lambda s: f'[[{s.text}]]'; late = None
    G = {'sales': 'everything the firm sells', 'payroll': 'what goes to the pay of the people who work there', 'rent': 'what the place costs them (they rent it)', 'other_fixed': 'the other bills that come no matter what, as a total', 'owner': 'what the owner keeps for living', 'cash': 'what they could spend today, bank and till'}
    for k, g in G.items():
        if k not in f: continue
        if f['fix'] and f['fix'][0] == k: F.append(f'{g}: {Q(f[k])}. The attached table shows another figure for this; the owner warns that the table is wrong or old there' if f.get('fix_in_table') else f'{g}: the owner gives {Q(f["fix"][1])} and then takes it back (typing error, last year, wrong paper) and says {Q(f[k])}')
        elif f['ask'] and f['ask'][0] == k: F.append(f'{g}: {Q(f[k])}'); late = f'near the end the owner states {g} once more, but with {Q(f["ask"][1])}, and does not realise that it contradicts what was said before'
        elif not cell(f[k]): F.append(f'{g}: {Q(f[k])}')
    for c in f['customers']:
        F.append(f'buyer [[{c["name"]}]]' + ('' if 'amount' not in c else ' (its figure is in the table)' if cell(c['amount']) else f' accounts for {Q(c["amount"])}') + ('' if 'pays_in' not in c else ' and its delay is in the table' if cell(c['pays_in']) else f', money arrives: {Q(c["pays_in"])}' + (' (no waiting)' if not c['pays_in'].v else ' after the invoice')))
    if 'small_customers' in f: c = f['small_customers']; F.append('the many little buyers, as a group' + (f', make up {Q(c["amount"])}' if 'amount' in c else '') + (f', they settle {Q(c["pays_in"])}' + (' (no waiting)' if not c['pays_in'].v else ' later') if 'pays_in' in c else ''))
    for s in f['suppliers']:
        F.append(f'provider [[{s["name"]}]]' + (f' of [[{s["what"]}]]' if 'what' in s else '') + ('' if 'amount' not in s else ' (figure in the table)' if cell(s['amount']) else f', costs them {Q(s["amount"])}') + ('' if 'paid_in' not in s else ', delay in the table' if cell(s['paid_in']) else f', they settle that bill: {Q(s["paid_in"])}' + (' (no waiting)' if not s['paid_in'].v else ' after receiving it'))
                 + ('' if 'only_source' not in s else ', impossible to get it anywhere else' if s['only_source'] else ', they know another place that has it') + (f', switching to a different one would need {Q(s["replace_in"])}' if 'replace_in' in s else ''))
    for q in f['loans']:
        if q.get('row'): q.pop('months_left', None); q.pop('balance', None)
        F.append('money borrowed' + (f', they call it [[{q["name"]}]]' if 'name' in q else '') + (', the repayment is in the table' if cell(q['payment']) else f', repayment {Q(q["payment"])}') + (f', to go: {Q(q["months_left"])}' if 'months_left' in q else '') + (f', outstanding {Q(q["balance"])}' if 'balance' in q else ''))
    if 'line' in f: q = f['line']; F.append(f'overdraft facility up to {Q(q["limit"])}' + (f', of which taken {Q(q["drawn"])}' if 'drawn' in q else '') + (f', it costs {Q(q["rate"])} interest' if 'rate' in q else ''))
    if 'key_person' in f: k = f['key_person']; F.append(f'if the [[{k["role"]}]] left' + (f', {Q(k["share"])} of the business would go' if 'share' in k else '') + (f', filling the position takes {Q(k["replace_in"])}' if 'replace_in' in k else ''))
    if 'systems_share' in f: F.append(f'a day with the computers dead means losing {Q(f["systems_share"])} of what they sell')
    if 'premises_share' in f: F.append(f'if fire or water closed the building, {Q(f["premises_share"])} of what they sell would be gone')
    for c in f['channels']: F.append(f'{Q(c["share"])} comes in via [[{c["name"]}]]')
    if 'best_months' in f: F.append(f'they sell most in {Q(f["best_months"])}')
    if 'worst_months' in f: F.append(f'they sell least in {Q(f["worst_months"])}')
    if f['currency'] and not f.get('code_in_table'): F.append(f'currency, as the code [[{f["cur"]}]]')
    f['protect_quotes'] = []
    for p in f['protections']: t = r.choice(PROT[p][l]); f['protect_quotes'].append((p, t)); F.append(f'already in place: [[{t}]]')
    U = {'sales': 'the sales total', 'rent': 'what the place costs', 'payroll': 'the pay of the staff', 'cash': 'how much is in the bank', 'pays_in': 'when that buyer pays'}
    for u in f['unknown']: F.append(f'the owner has no figure for {U[u]} and says so')
    for n in f['noise']: F.append(f'beside the point: {Q(n)}, {r.choice(["what a neighbour paid for a van", "the prize of a local draw", "a repair two years ago", "what they were once offered for the name", "something read in the newspaper"])}')
    r.shuffle(F); F += [late] if late else []
    n = r.choice([1, 2, 2, 3, 4]); people = number(r.choice([2, 4, 5, 6, 7, 8, 10, 13, 15, 17, 18, 21, 26, 31]), l, r)
    return f'''Language: {LANGNAME[l]}. The owner {r.choice(STYLES_B)}. Firm: {f["own_name"]} ({f["business"]}), {f["place"]}. {people} people work there. The message has to let the reader know what trade it is.
What the owner tells, mixed in any natural order:
''' + '\n'.join('* ' + x for x in F) + f'\nPlus {n} digressions with things you can touch or see.' + (f'\nAttached table (its figures must not be repeated in the message, only mentioned):\n{f["table"]}' if f['table'] else '')
HEAD_B = '''Ghost-write {n} separate messages from owners of small firms to an accountant, one per brief below. Real people: they wander, they explain things their own way, they do not use headings or lists.
Text inside [[ ]] has to be copied into the message exactly as it is, once, without the brackets. Apart from those, do not write any other sum, percentage, deadline or month. Each message has between 90 and 230 words and makes clear what each figure means, in the language of its brief and without using the words of the brief.
Put a line with only ===== between messages. Write nothing else.

'''
