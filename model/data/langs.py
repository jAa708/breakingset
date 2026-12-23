"""How each language writes amounts, shares, lengths of time and months. Everything here was written by hand; values come from make_data.py."""
import re
try: from num2words import num2words
except ImportError:
    import sys; sys.path.insert(0, 'WORKSHOP/modelo/tools'); from num2words import num2words

HI99 = '''शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'''.split()
HG99 = [w.split('/') for w in '''shunya ek do teen chaar/char paanch/panch chhe/chhah/che saat aath nau das/dus gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachis/pachees chhabbis sattais atthais untis tees/tis iktis battis taintis chauntis paintis chhattis saintis adtis untalis chalis/chaalis iktalis bayalis taintalis chavalis paintalis/paintaalis chhiyalis saintalis adtalis unchas pachas/pachaas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath/sath iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar/pachattar chhihattar satattar athhattar unyasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve'''.split()]
assert len(HI99) == 100 and len(HG99) == 100

def hindi_words(n, r, latin):
    w = (lambda k: r.choice(HG99[k])) if latin else (lambda k: HI99[k])
    S = {'sau': 'sau', 'k': r.choice(['hazaar', 'hazar', 'hajar']), 'lakh': 'lakh', 'crore': r.choice(['crore', 'karod'])} if latin else {'sau': 'सौ', 'k': r.choice(['हज़ार', 'हजार']), 'lakh': 'लाख', 'crore': 'करोड़'}
    F = {1.25: 'sawa', 1.5: 'dedh', 2.5: 'dhai'} if latin else {1.25: 'सवा', 1.5: 'डेढ़', 2.5: 'ढाई'}
    sadhe, paune, sava = ('saadhe', 'paune', 'sawa') if latin else ('साढ़े', 'पौने', 'सवा')
    for m, name in ((10**7, 'crore'), (10**5, 'lakh'), (1000, 'k'), (100, 'sau')):
        q = n / m
        if q in F: return f'{F[q]} {S[name]}'
        if 3 < q < 20 and q % 1 == .5: return f'{sadhe} {w(int(q))} {S[name]}'
        if 1.5 < q < 12 and q % 1 == .75 and name != 'sau': return f'{paune} {w(int(q) + 1)} {S[name]}'
        if 2 < q < 12 and q % 1 == .25 and name != 'sau': return f'{sava} {w(int(q))} {S[name]}'
    out = []
    for m, name in ((10**7, 'crore'), (10**5, 'lakh'), (1000, 'k'), (100, 'sau')):
        q, n = divmod(n, m)
        if q: out.append(f'{w(int(q))} {S[name]}')
    if n: out.append(w(int(n)))
    return ' '.join(out)

def words(n, l, r):
    if l in ('hi', 'hg'): return hindi_words(n, r, l == 'hg')
    code = {'pt': r.choice(['pt', 'pt_BR']), 'fr': r.choice(['fr', 'fr', 'fr', 'fr_CH'])}.get(l, l)
    s = num2words(n, lang=code)
    if l == 'en': s = s.replace(',', '')
    if l == 'pt': s = s.replace(',', '')
    if l == 'es' : s = re.sub(r'\buno$', 'un', s) if r.random() < .5 else s
    return s

def group(s, sep): return re.sub(r'(?<=\d)(?=(\d{3})+$)', sep, s)
def indian(n):
    s = str(n)
    if len(s) <= 3: return s
    h, t = s[:-3], s[-3:]
    return re.sub(r'(?<=\d)(?=(\d\d)+$)', ',', h) + ',' + t

def sig(n): return len(str(n).rstrip('0')) if n else 1

def number(n, l, r, style=None):
    """One way of writing the whole number n in language l."""
    n = int(n); opts = [('dig', 5)]
    if 10000 <= n < 1_000_000 and n % 1000 == 0 and sig(n) <= 4: opts.append(('short', 2.5))
    if (sig(n) <= 2 or n < 100) or (sig(n) == 3 and r.random() < .35): opts.append(('words', 2.5 if l not in ('hi', 'hg') else 3.5))
    if n >= 1_000_000 and sig(n) <= 4: opts.append(('mill', 4))
    if l in ('hi', 'hg') and n >= 100000 and sig(n) <= 4: opts.append(('lakh', 4))
    k = style or r.choices([o for o, _ in opts], [w for _, w in opts])[0]
    dec = '.' if l in ('en', 'hi', 'hg') else ','
    if k == 'words': return words(n, l, r)
    if k == 'short':
        a = n // 1000; a = group(str(a), {'en': ',', 'es': '.', 'pt': '.', 'fr': ' ', 'de': '.'}.get(l, ','))
        return {'en': r.choice([f'{a}k', f'{a}K', f'{a} thousand', f'{a}k', f'{a} grand']), 'es': r.choice([f'{a} mil', f'{a} mil', f'{a}k']), 'pt': r.choice([f'{a} mil', f'{a} mil', f'{a}k']), 'fr': r.choice([f'{a} mille', f'{a}k', f'{a} k']),
                'de': r.choice([f'{a} Tsd.', f'{a}.000' if '.' not in a else f'{a} Tsd.', f'{a} tausend', f'{a}k']), 'hi': r.choice([f'{a} हज़ार', f'{a} हजार']), 'hg': r.choice([f'{a} hazaar', f'{a}k', f'{a} hazar', f'{a} thousand'])}[l]
    if k == 'mill':
        a = f'{n / 1e6:.3f}'.rstrip('0').rstrip('.').replace('.', dec); one = n == 1_000_000
        return {'en': r.choice([f'{a} million', f'{a}M', f'{a}m', f'{a} million']), 'es': f'{a} ' + ('millón' if one else 'millones'), 'pt': f'{a} ' + ('milhão' if one else 'milhões'), 'fr': f'{a} million' + ('' if n < 2e6 else 's'),
                'de': r.choice([f'{a} Mio.', f'{a} Million' + ('' if one else 'en')]), 'hi': indian(n), 'hg': indian(n)}[l]
    if k == 'lakh':
        u, name = (1e7, ('crore', 'करोड़')) if n >= 1e7 else (1e5, ('lakh', 'लाख'))
        return f'{n / u:.3f}'.rstrip('0').rstrip('.') + ' ' + name[l == 'hi']
    s = str(n)
    if l in ('hi', 'hg'): return r.choice([indian(n)] * 5 + [s, group(s, ',')])
    seps = {'en': [','] * 7 + [''] * 2 + [' '], 'es': ['.'] * 6 + [',', '', ' '], 'pt': ['.'] * 6 + ['', ' '], 'fr': [' '] * 5 + ['\u00a0', '.', '', '\u202f'], 'de': ['.'] * 7 + ['', ' ', '’']}[l]
    return group(s, r.choice(seps)) if n >= 1000 else s

PERIOD = {   # after the amount
 'en': {'month': ['a month', 'a month', 'per month', 'monthly', 'every month', 'each month', '/month', 'a month on average'], 'year': ['a year', 'per year', 'yearly', 'annually', 'every year', 'over the year'], 'week': ['a week', 'per week', 'weekly', 'every week'], 'day': ['a day', 'per day', 'daily'], 'quarter': ['a quarter', 'per quarter', 'every quarter']},
 'es': {'month': ['al mes', 'al mes', 'por mes', 'mensuales', 'cada mes', 'al mes más o menos', '/mes'], 'year': ['al año', 'por año', 'anuales', 'cada año'], 'week': ['a la semana', 'por semana', 'semanales', 'cada semana'], 'day': ['al día', 'por día', 'diarios'], 'quarter': ['al trimestre', 'por trimestre', 'trimestrales', 'cada trimestre']},
 'pt': {'month': ['por mês', 'por mês', 'ao mês', 'mensais', 'todo mês', 'cada mês', '/mês'], 'year': ['por ano', 'ao ano', 'anuais', 'cada ano'], 'week': ['por semana', 'semanais', 'cada semana'], 'day': ['por dia', 'ao dia', 'diários'], 'quarter': ['por trimestre', 'trimestrais', 'cada trimestre']},
 'fr': {'month': ['par mois', 'par mois', 'mensuels', 'chaque mois', 'tous les mois', '/mois'], 'year': ['par an', 'par année', 'annuels', 'sur l\'année', 'à l\'année'], 'week': ['par semaine', 'chaque semaine', 'hebdomadaires'], 'day': ['par jour', 'chaque jour'], 'quarter': ['par trimestre', 'chaque trimestre', 'trimestriels']},
 'de': {'month': ['im Monat', 'im Monat', 'pro Monat', 'monatlich', 'jeden Monat', '/Monat', 'je Monat'], 'year': ['im Jahr', 'pro Jahr', 'jährlich', 'je Jahr'], 'week': ['pro Woche', 'in der Woche', 'wöchentlich', 'die Woche'], 'day': ['am Tag', 'pro Tag', 'täglich'], 'quarter': ['im Quartal', 'pro Quartal', 'je Quartal']},
 'hi': {'month': ['महीना', 'प्रति माह', 'हर महीने', 'महीने का', 'मासिक', 'हर माह'], 'year': ['साल का', 'सालाना', 'प्रति वर्ष', 'हर साल'], 'week': ['हर हफ्ते', 'प्रति सप्ताह', 'हफ्ते का'], 'day': ['रोज', 'प्रति दिन', 'हर दिन'], 'quarter': ['हर तिमाही', 'तिमाही का', 'प्रति तिमाही']},
 'hg': {'month': ['mahina', 'har mahine', 'per month', 'mahine ka', 'monthly', 'a month', 'har mahina'], 'year': ['saal ka', 'salana', 'per year', 'har saal', 'yearly'], 'week': ['har hafte', 'per week', 'hafte ka', 'weekly'], 'day': ['roz', 'per day', 'daily', 'har din'], 'quarter': ['har quarter', 'per quarter', 'quarter ka']},
}
PCT = {'en': ['%', '%', ' percent', ' per cent', ' %'], 'es': [' %', '%', ' por ciento', ' por ciento'], 'pt': ['%', '%', ' por cento', ' por cento'], 'fr': [' %', '%', ' pour cent'], 'de': [' %', '%', ' Prozent', ' Prozent'], 'hi': ['%', ' प्रतिशत', ' फीसदी', ' प्रतिशत'], 'hg': ['%', ' percent', ' percent', ' pratishat', ' %']}
SHARE_TAIL = {'en': ['of our sales', 'of sales', 'of total sales', 'of what we sell', 'of the turnover', 'of everything we bill'], 'es': ['de las ventas', 'de lo que vendemos', 'de nuestra facturación', 'del total de ventas', 'de los ingresos'], 'pt': ['das vendas', 'do que vendemos', 'da faturação', 'do faturamento', 'das nossas vendas'],
 'fr': ['des ventes', 'de notre chiffre', 'du chiffre d\'affaires', 'de ce que nous vendons', 'de nos ventes'], 'de': ['vom Umsatz', 'unseres Umsatzes', 'der Verkäufe', 'von allem, was wir verkaufen', 'des Umsatzes'], 'hi': ['बिक्री का', 'कुल बिक्री का', 'हमारी बिक्री का'], 'hg': ['sales ka', 'total sales ka', 'hamari bikri ka', 'of our sales']}
FRACTIONS = {50: {'en': ['half', 'half', 'one half'], 'es': ['la mitad', 'la mitad'], 'pt': ['metade', 'a metade'], 'fr': ['la moitié'], 'de': ['die Hälfte'], 'hi': ['आधी', 'आधा'], 'hg': ['aadha', 'aadhi']},
 100 / 3: {'en': ['a third', 'one third'], 'es': ['un tercio', 'la tercera parte'], 'pt': ['um terço', 'a terça parte'], 'fr': ['un tiers', 'le tiers'], 'de': ['ein Drittel'], 'hi': ['एक तिहाई', 'तिहाई'], 'hg': ['ek tihai']},
 200 / 3: {'en': ['two thirds'], 'es': ['dos tercios'], 'pt': ['dois terços'], 'fr': ['les deux tiers', 'deux tiers'], 'de': ['zwei Drittel'], 'hi': ['दो तिहाई'], 'hg': ['do tihai']},
 25: {'en': ['a quarter', 'one quarter'], 'es': ['una cuarta parte', 'la cuarta parte', 'un cuarto'], 'pt': ['um quarto', 'a quarta parte'], 'fr': ['un quart', 'le quart'], 'de': ['ein Viertel'], 'hi': ['एक चौथाई', 'चौथाई'], 'hg': ['ek chauthai']},
 75: {'en': ['three quarters'], 'es': ['tres cuartas partes', 'tres cuartos'], 'pt': ['três quartos'], 'fr': ['les trois quarts', 'trois quarts'], 'de': ['drei Viertel'], 'hi': ['तीन चौथाई'], 'hg': ['teen chauthai']},
 20: {'en': ['a fifth', 'one fifth', 'one in five'], 'es': ['una quinta parte', 'la quinta parte', 'uno de cada cinco'], 'pt': ['um quinto', 'a quinta parte'], 'fr': ['un cinquième'], 'de': ['ein Fünftel'], 'hi': ['पांचवां हिस्सा'], 'hg': ['paanchva hissa']},
 10: {'en': ['a tenth', 'one in ten'], 'es': ['la décima parte', 'un décimo'], 'pt': ['um décimo', 'a décima parte'], 'fr': ['un dixième'], 'de': ['ein Zehntel'], 'hi': ['दसवां हिस्सा'], 'hg': ['dasva hissa']}}
UNIT = {   # (one, many) for days, weeks, months, years
 'en': {'days': ('day', 'days'), 'weeks': ('week', 'weeks'), 'months': ('month', 'months'), 'years': ('year', 'years')}, 'es': {'days': ('día', 'días'), 'weeks': ('semana', 'semanas'), 'months': ('mes', 'meses'), 'years': ('año', 'años')},
 'pt': {'days': ('dia', 'dias'), 'weeks': ('semana', 'semanas'), 'months': ('mês', 'meses'), 'years': ('ano', 'anos')}, 'fr': {'days': ('jour', 'jours'), 'weeks': ('semaine', 'semaines'), 'months': ('mois', 'mois'), 'years': ('an', 'ans')},
 'de': {'days': ('Tag', 'Tagen'), 'weeks': ('Woche', 'Wochen'), 'months': ('Monat', 'Monaten'), 'years': ('Jahr', 'Jahren')}, 'hi': {'days': ('दिन', 'दिन'), 'weeks': ('हफ्ते', 'हफ्ते'), 'months': ('महीने', 'महीने'), 'years': ('साल', 'साल')}, 'hg': {'days': ('din', 'din'), 'weeks': ('hafte', 'hafte'), 'months': ('mahine', 'mahine'), 'years': ('saal', 'saal')}}
ONE = {'en': {'days': 'one', 'weeks': 'one', 'months': 'one', 'years': 'one'}, 'es': {'days': 'un', 'weeks': 'una', 'months': 'un', 'years': 'un'}, 'pt': {'days': 'um', 'weeks': 'uma', 'months': 'um', 'years': 'um'}, 'fr': {'days': 'un', 'weeks': 'une', 'months': 'un', 'years': 'un'}, 'de': {'days': 'einem', 'weeks': 'einer', 'months': 'einem', 'years': 'einem'}}
TWO = {'pt': {'weeks': 'duas'}}
HALF_YEARS = {'en': 'a year and a half', 'es': 'un año y medio', 'pt': 'um ano e meio', 'fr': 'un an et demi', 'de': 'anderthalb Jahre', 'hi': 'डेढ़ साल', 'hg': 'dedh saal'}
CASH = {'en': ['cash on delivery', 'in cash', 'on the spot'], 'es': ['al contado', 'de contado', 'en efectivo'], 'pt': ['à vista', 'na hora', 'em dinheiro'], 'fr': ['comptant', 'sur place', 'en espèces'], 'de': ['bar', 'sofort'], 'hi': ['नकद', 'तुरंत'], 'hg': ['cash', 'turant']}
MONTHS = {'en': 'January February March April May June July August September October November December'.split(), 'es': 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(), 'pt': 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(),
 'fr': 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(), 'de': 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(), 'hi': 'जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(), 'hg': 'January February March April May June July August September October November December'.split()}
AND = {'en': 'and', 'es': 'y', 'pt': 'e', 'fr': 'et', 'de': 'und', 'hi': 'और', 'hg': 'aur'}
RANGE = {'en': ['from {} to {}', '{} to {}', '{} through {}'], 'es': ['de {} a {}', 'desde {} hasta {}'], 'pt': ['de {} a {}', 'de {} até {}'], 'fr': ['de {} à {}'], 'de': ['{} bis {}', 'von {} bis {}'], 'hi': ['{} से {}'], 'hg': ['{} se {}', '{} to {}']}
CURRENCIES = {'en': {'USD': (1, '$', 'dollars'), 'GBP': (.8, '£', 'pounds'), 'EUR': (.9, '€', 'euros'), 'AUD': (1.5, '$', 'dollars'), 'CAD': (1.4, '$', 'dollars'), 'NZD': (1.7, '$', 'dollars'), 'ZAR': (18, 'R', 'rand'), 'NGN': (1500, '₦', 'naira'), 'KES': (130, '', 'shillings'), 'GHS': (14, '', 'cedis'), 'SGD': (1.3, '$', 'dollars'), 'PHP': (57, '₱', 'pesos'), 'INR': (85, '₹', 'rupees'), 'TTD': (6.8, '$', 'dollars'), 'JMD': (157, '', 'dollars'), 'UGX': (3700, '', 'shillings'), 'FJD': (2.3, '', 'dollars'), 'MYR': (4.4, '', 'ringgit')},
 'es': {'EUR': (.9, '€', 'euros'), 'MXN': (19, '$', 'pesos'), 'COP': (4100, '$', 'pesos'), 'CLP': (950, '$', 'pesos'), 'PEN': (3.7, 'S/', 'soles'), 'ARS': (1200, '$', 'pesos'), 'UYU': (42, '$', 'pesos'), 'CRC': (510, '₡', 'colones'), 'GTQ': (7.7, 'Q', 'quetzales'), 'BOB': (6.9, '', 'bolivianos'), 'PYG': (7600, '', 'guaraníes'), 'DOP': (61, '', 'pesos'), 'HNL': (25, 'L', 'lempiras'), 'USD': (1, '$', 'dólares')},
 'pt': {'EUR': (.9, '€', 'euros'), 'BRL': (5.6, 'R$', 'reais'), 'AOA': (900, '', 'kwanzas'), 'MZN': (64, '', 'meticais'), 'CVE': (100, '', 'escudos')},
 'fr': {'EUR': (.9, '€', 'euros'), 'XOF': (600, '', 'francs'), 'XAF': (600, '', 'francs'), 'MAD': (10, '', 'dirhams'), 'CHF': (.9, '', 'francs'), 'CAD': (1.4, '$', 'dollars'), 'TND': (3.1, '', 'dinars'), 'XPF': (108, '', 'francs'), 'HTG': (131, '', 'gourdes'), 'MGA': (4600, '', 'ariary')},
 'de': {'EUR': (.9, '€', 'Euro'), 'CHF': (.9, '', 'Franken')}, 'hi': {'INR': (85, '₹', 'रुपये'), 'NPR': (135, '', 'रुपये')}, 'hg': {'INR': (85, '₹', 'rupaye'), 'NPR': (135, '', 'rupaye')}}
CURRENCIES['de'].update({'EUR ': (.9, '€', 'Euro')}); CURRENCIES['de'].pop('EUR ')
LABEL = {   # rows of the table
 'sales': {'en': ['Sales', 'Turnover', 'Total sales', 'Revenue', 'Income from sales', 'Takings'], 'es': ['Ventas', 'Facturación', 'Ventas totales', 'Ingresos por ventas'], 'pt': ['Vendas', 'Faturação', 'Faturamento', 'Receita de vendas'], 'fr': ['Ventes', 'Chiffre d\'affaires', 'Ventes totales', 'Recettes'], 'de': ['Umsatz', 'Umsatz gesamt', 'Verkäufe', 'Erlöse'], 'hi': ['बिक्री', 'कुल बिक्री'], 'hg': ['Sales', 'Bikri', 'Total sales']},
 'payroll': {'en': ['Wages', 'Payroll', 'Salaries', 'Staff'], 'es': ['Nómina', 'Sueldos', 'Salarios', 'Planilla'], 'pt': ['Salários', 'Folha de pagamento', 'Ordenados', 'Pessoal'], 'fr': ['Salaires', 'Paie', 'Personnel', 'Masse salariale'], 'de': ['Löhne', 'Gehälter', 'Personal', 'Lohn und Gehalt'], 'hi': ['वेतन', 'तनख्वाह', 'कर्मचारी वेतन'], 'hg': ['Salary', 'Staff salary', 'Tankhwah', 'Wages']},
 'rent': {'en': ['Rent', 'Premises rent', 'Shop rent', 'Lease'], 'es': ['Alquiler', 'Arriendo', 'Renta del local'], 'pt': ['Aluguel', 'Renda', 'Aluguer', 'Renda do espaço'], 'fr': ['Loyer', 'Loyer du local', 'Bail'], 'de': ['Miete', 'Pacht', 'Miete Räume'], 'hi': ['किराया', 'दुकान का किराया'], 'hg': ['Rent', 'Kiraya', 'Dukaan ka kiraya']},
 'other_fixed': {'en': ['Other fixed costs', 'Overheads', 'Other running costs'], 'es': ['Otros gastos fijos', 'Gastos generales', 'Otros fijos'], 'pt': ['Outros custos fixos', 'Outras despesas fixas', 'Despesas gerais'], 'fr': ['Autres charges fixes', 'Frais généraux', 'Autres frais fixes'], 'de': ['Sonstige Fixkosten', 'Übrige Fixkosten', 'Andere feste Kosten'], 'hi': ['अन्य स्थिर खर्च', 'बाकी तय खर्च'], 'hg': ['Other fixed costs', 'Baaki fixed kharche']},
 'owner': {'en': ['Owner\'s draw', 'Owner\'s pay', 'Drawings (owner)'], 'es': ['Retiro del dueño', 'Sueldo de la dueña', 'Retiros del propietario'], 'pt': ['Retirada do dono', 'Pró-labore', 'Retirada da sócia'], 'fr': ['Prélèvement du gérant', 'Rémunération du patron', 'Prélèvement propriétaire'], 'de': ['Entnahme Inhaber', 'Privatentnahme', 'Unternehmerlohn'], 'hi': ['मालिक की निकासी', 'मालिक का खर्च'], 'hg': ['Owner drawing', 'Malik ka hissa']},
 'cash': {'en': ['Cash in bank', 'Cash available', 'Bank balance'], 'es': ['Caja y bancos', 'Efectivo disponible', 'Saldo en banco'], 'pt': ['Caixa disponível', 'Saldo no banco', 'Dinheiro em caixa'], 'fr': ['Trésorerie', 'Solde en banque', 'Disponible en caisse'], 'de': ['Kassenbestand', 'Bankguthaben', 'Verfügbares Geld'], 'hi': ['बैंक में नकद', 'नकद शेष'], 'hg': ['Bank balance', 'Cash in bank']}}
HEAD = {   # label, amount, period, terms
 'en': (['Item', 'Concept', 'Ledger label', 'Line', 'What'], ['Amount', 'Value', 'Figure'], ['Period', 'Time basis', 'Per'], ['Terms', 'Pays in', 'Days']), 'es': (['Concepto', 'Rubro', 'Detalle', 'Partida'], ['Monto', 'Importe', 'Valor'], ['Periodo', 'Frecuencia', 'Cada'], ['Plazo', 'Pago a']),
 'pt': (['Item', 'Descrição', 'Conceito', 'Rubrica'], ['Valor', 'Montante'], ['Período', 'Frequência'], ['Prazo', 'Paga em']), 'fr': (['Intitulé', 'Libellé', 'Poste', 'Ligne'], ['Montant', 'Valeur'], ['Période', 'Fréquence'], ['Délai', 'Paiement']),
 'de': (['Posten', 'Bezeichnung', 'Position'], ['Betrag', 'Wert', 'Summe'], ['Zeitraum', 'Turnus', 'Je'], ['Zahlungsziel', 'Frist']), 'hi': (['मद', 'विवरण', 'खाता'], ['राशि', 'रकम'], ['अवधि', 'समय'], ['भुगतान समय', 'कितने दिन']), 'hg': (['Item', 'Details', 'Kharcha'], ['Amount', 'Rakam'], ['Period', 'Kab'], ['Payment time', 'Kitne din'])}
PERIOD_CELL = {'en': {'month': ['month', 'monthly', 'Month'], 'year': ['year', 'yearly'], 'week': ['week', 'weekly'], 'quarter': ['quarter'], 'day': ['day']}, 'es': {'month': ['mes', 'mensual', 'Mes'], 'year': ['año', 'anual'], 'week': ['semana', 'semanal'], 'quarter': ['trimestre'], 'day': ['día']}, 'pt': {'month': ['mês', 'mensal'], 'year': ['ano', 'anual'], 'week': ['semana', 'semanal'], 'quarter': ['trimestre'], 'day': ['dia']},
 'fr': {'month': ['mois', 'mensuel'], 'year': ['an', 'annuel'], 'week': ['semaine'], 'quarter': ['trimestre'], 'day': ['jour']}, 'de': {'month': ['Monat', 'monatlich'], 'year': ['Jahr', 'jährlich'], 'week': ['Woche'], 'quarter': ['Quartal'], 'day': ['Tag']}, 'hi': {'month': ['माह', 'महीना', 'मासिक'], 'year': ['वर्ष', 'साल'], 'week': ['सप्ताह'], 'quarter': ['तिमाही'], 'day': ['दिन']}, 'hg': {'month': ['month', 'mahina', 'monthly'], 'year': ['saal', 'year'], 'week': ['hafta', 'week'], 'quarter': ['quarter'], 'day': ['din']}}
AMOUNT_BY = {'en': 'Amount per {}', 'es': 'Monto por {}', 'pt': 'Valor por {}', 'fr': 'Montant par {}', 'de': 'Betrag je {}', 'hi': 'राशि प्रति {}', 'hg': 'Amount per {}'}
JUNK = {'en': ['Delivery carts', 'Staff on Saturdays', 'Chairs', 'Keys handed out', 'Square metres'], 'es': ['Mesas', 'Carretillas', 'Empleados', 'Metros cuadrados', 'Llaves entregadas'], 'pt': ['Mesas', 'Carrinhos', 'Funcionários', 'Metros quadrados', 'Chaves'], 'fr': ['Tables', 'Chariots', 'Salariés', 'Mètres carrés', 'Clés remises'], 'de': ['Tische', 'Mitarbeiter', 'Quadratmeter', 'Schlüssel', 'Handwagen'], 'hi': ['मेज', 'कर्मचारी', 'चाबियाँ', 'कुर्सियाँ'], 'hg': ['Tables', 'Staff count', 'Chabiyan', 'Kursiyan']}
UNIT_JUNK = {'en': 'count', 'es': 'cantidad', 'pt': 'quantidade', 'fr': 'nombre', 'de': 'Stück', 'hi': 'संख्या', 'hg': 'count'}
SEE_TABLE = {   # said in the words when the figures are in the table
 'en': ['The amounts are in the sheet I attached.', 'I pasted the sheet with the main figures below.', 'The table has the lines my bookkeeper keeps.', 'Look at the little table for the rest.', 'The first rows of the sheet are the right ones.'], 'es': ['Los montos están en la tabla que pego abajo.', 'En la hoja van las cifras principales.', 'Lo demás lo saqué del cuadro de la contadora.', 'Mira la tabla, ahí está lo gordo.'],
 'pt': ['Os valores estão na tabela em baixo.', 'Colei a folha com os números principais.', 'O resto está no quadro da contabilidade.', 'Veja a tabela, está lá o principal.'], 'fr': ['Les montants sont dans le tableau.', 'Je colle le tableau avec les chiffres principaux.', 'Le reste est dans la feuille de la comptable.', 'Regardez le tableau, tout y est noté.'],
 'de': ['Die Beträge stehen in der Tabelle.', 'Unten hängt die Liste mit den wichtigsten Zahlen.', 'Der Rest steht im Blatt von der Buchhaltung.', 'Schau in die Tabelle, da ist das Wichtigste drin.'], 'hi': ['रकम नीचे की तालिका में है।', 'मुख्य आंकड़े शीट में लिख दिए हैं।', 'बाकी हिसाब तालिका में देख लेना।'], 'hg': ['Amounts neeche table mein hain.', 'Main figures sheet mein daal diye hain.', 'Baaki hisaab table mein dekh lena.']}
CUSTOMER_ROW = {'en': ['{N} is a customer of ours, its line is in the table.', 'The line {N} in the sheet is what they buy from us.', 'Our biggest customer is {N}; the amount is on the sheet.'], 'es': ['{N} es cliente nuestro, su renglón está en la tabla.', 'La línea {N} de la hoja es lo que nos compran.', 'El cliente más grande es {N}; el monto está en el cuadro.'], 'pt': ['{N} é nosso cliente, a linha está na tabela.', 'A linha {N} da folha é o que eles nos compram.', 'O maior cliente é {N}; o valor está no quadro.'],
 'fr': ['{N} est un de nos clients, sa ligne est dans le tableau.', 'La ligne {N} correspond à ce qu\'ils nous achètent.', 'Notre plus gros client est {N} ; le montant est dans la feuille.'], 'de': ['{N} ist Kunde bei uns, die Zeile steht in der Tabelle.', 'Die Zeile {N} ist das, was sie bei uns kaufen.', 'Unser größter Kunde ist {N}; der Betrag steht im Blatt.'], 'hi': ['{N} हमारा ग्राहक है, उसकी रकम तालिका में है।', 'शीट में {N} वाली पंक्ति वह है जो वे हमसे खरीदते हैं।'], 'hg': ['{N} hamara client hai, uski line table mein hai.', 'Sheet mein {N} wali line woh hai jo woh humse kharidte hain.']}
SUPPLIER_ROW = {'en': ['We buy the {W} from {N}; what we spend is in the table.', 'The line for {W} is what we spend with {N}.', '{N} brings us {W}, the amount is on the sheet.'], 'es': ['Compramos {W} a {N}; lo que gastamos está en la tabla.', 'La línea de {W} es lo que gastamos con {N}.', '{N} nos trae {W}, el monto está en la hoja.'], 'pt': ['Compramos {W} à {N}; o gasto está na tabela.', 'A linha de {W} é o que gastamos com {N}.', '{N} entrega-nos {W}, o valor está na folha.'],
 'fr': ['Nous achetons {W} chez {N} ; la dépense est dans le tableau.', 'La ligne {W}, c\'est ce qu\'on dépense chez {N}.', '{N} nous livre {W}, le montant est dans la feuille.'], 'de': ['{W} kaufen wir bei {N}; was wir ausgeben, steht in der Tabelle.', 'Die Zeile {W} ist das, was wir bei {N} ausgeben.', '{N} liefert uns {W}, der Betrag steht im Blatt.'], 'hi': ['{W} हम {N} से लेते हैं, खर्च तालिका में है।', '{W} वाली पंक्ति {N} पर होने वाला खर्च है।'], 'hg': ['{W} hum {N} se lete hain, kharcha table mein hai.', '{W} wali line woh hai jo {N} ko jaata hai.']}
MONTHLY = {'en': ['All amounts are monthly.', 'These are figures per month.'], 'es': ['Todo es por mes.', 'Son cifras mensuales.'], 'pt': ['É tudo por mês.', 'São valores mensais.'], 'fr': ['Tout est par mois.', 'Ce sont des chiffres mensuels.'], 'de': ['Alles pro Monat.', 'Das sind Monatszahlen.'], 'hi': ['सब महीने का हिसाब है।'], 'hg': ['Sab monthly hai.', 'Yeh sab mahine ka hai.']}
