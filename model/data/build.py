"""Joins the checked examples into the training set and the 200 kept aside. usage: build.py OUT_NAME [composed seeds]
Every file goes through check_data.mjs first; what does not pass is not used."""
import sys, json, random, re, subprocess, collections, pathlib
from server35 import WORK
from langs import MONTHS
HERE = pathlib.Path(__file__).resolve().parent; D = WORK / 'data'
ART = {'en': 'the|a|an|our|my', 'es': 'el|la|los|las|un|una|nuestra|nuestro', 'pt': 'o|a|os|as|um|uma|nosso|nossa', 'fr': "le |la |les |l'|l’|un |une |des |du |notre ", 'de': 'der|die|das|den|dem|ein|eine|einen|unser|unsere', 'hi': 'हमारी|हमारा', 'hg': 'humara|hamari|the'}
def bare(n, l):
    m = re.match(rf'(?:{ART[l]})' + (r'' if l == 'fr' else r'\s+'), n, re.I); return n[m.end():].strip() if m and len(n) - m.end() > 2 else n
def tidy(r):                                                       # names of channels, jobs and things without the article, as in the exam
    l = r['lang']; out = []
    for x in r['lines'].split('\n'):
        m = re.match(r'((?:best|worst)_months \| [\d ]+) \| (.+)$', x)
        if m:                                                      # months need no extra words around them
            at = [(z.start(), z.end()) for n in MONTHS[l] for z in re.finditer(re.escape(n), m[2], re.I)]
            if at: x = f'{m[1]} | {m[2][min(a for a, _ in at):max(b for _, b in at)]}'
        m = re.match(r'(channel|key_person|- what) \| (.+)$', x); out.append(f'{m[1]} | {bare(m[2], l)}' if m else x)
    r['lines'] = '\n'.join(out); k = r['key']
    if sum(c['amount']['v'] for c in k['customers'] if c.get('amount', {}).get('unit') == 'percent') <= 100.5: k['traps'] = [t for t in k['traps'] if t['field'] != 'customer_total']
    for c in k['channels']: c['name'] = bare(c['name'], l)
    for s in k['suppliers']:
        if 'what' in s: s['what'] = bare(s['what'], l)
    if 'key_person' in k: k['key_person']['role'] = bare(k['key_person']['role'], l)
    return r
def checked(name):
    p = D / f'{name}.jsonl'
    if not p.exists(): return []
    q = D / f'{name}.ok.jsonl'; print(name, subprocess.run(['node', str(HERE / 'check_data.mjs'), str(p), str(q)], capture_output=True, text=True, encoding='utf8', env={**__import__('os').environ, 'SHOW': '0'}).stdout.strip().replace('\n', ' '))
    return [tidy(json.loads(l)) for l in q.read_text(encoding='utf8').splitlines()]
def grams(t, n=8): w = re.findall(r'\w+', t.lower()); return {' '.join(w[i:i + n]) for i in range(len(w) - n + 1)}
def main(out):
    aside = checked('aside_raw'); r = random.Random(11); want = {'en': 50, 'es': 35, 'pt': 25, 'fr': 25, 'de': 25, 'hi': 20, 'hg': 20}; keep = []; by = collections.defaultdict(list)
    for x in aside: by[x['lang']].append(x)
    for l, n in want.items(): keep += sorted(by[l], key=lambda x: x['id'])[:n]
    for x in keep: x.pop('allowed', None)
    if (D / 'aside_final.jsonl').exists(): keep = [json.loads(l) for l in (D / 'aside_final.jsonl').read_text(encoding='utf8').splitlines()]      # frozen on 23-Dec, before any trained model was measured
    (D / 'aside.jsonl').write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in keep) + '\n', encoding='utf8')
    G = set().union(*[grams(x['words']) for x in keep]) if keep else set(); names = {n.lower() for x in keep for g in ('customers', 'suppliers', 'loans') for c in x['key'][g] if (n := c.get('name'))}
    val = {json.loads(l)['id'] for l in (D / 'val.jsonl').read_text(encoding='utf8').splitlines()} if (D / 'val.jsonl').exists() else set()      # for decisions while training; never trained on
    train = []; drop = collections.Counter()
    for f in ('composed', 'composed2', 'whole_gemma', 'whole_gemma2', 'whole_35b'):
        for x in checked(f):
            if x['id'] in val: drop['validation'] += 1; continue
            if grams(x['words']) & G: drop['shares eight words in a row with one kept aside'] += 1; continue
            if any((c.get('name') or '').lower() in names for g in ('customers', 'suppliers', 'loans') for c in x['key'][g]): drop['shares a name with one kept aside'] += 1; continue
            train.append({k: x[k] for k in ('id', 'lang', 'kind', 'author', 'words', 'table', 'lines')})
    r.shuffle(train); (D / f'{out}.jsonl').write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in train) + '\n', encoding='utf8')
    c = lambda k, X: dict(collections.Counter(x[k] for x in X).most_common()); print('kept aside', len(keep), c('lang', keep), c('kind', keep), 'with table', sum(bool(x['table']) for x in keep)); print('training', len(train), c('author', train), c('lang', train), c('kind', train), 'with table', sum(bool(x['table']) for x in train)); print('dropped', dict(drop))
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else 'train')
