"""What the reading code alone can reach: the exam's own keys (development cases only) written as lines, read back and graded."""
import json; from score import *
def lines(k):
    L = []; n = lambda f, x, p='': L.append(f'{p}{f} | {x["unit"]} | {x["quote"]}'); g = lambda o, ks: [n(q, o[q], '- ') for q in ks if q in o]
    L.append(f'sector | {k["sector"]}'); 'currency' in k and L.append(f'currency | {k["currency"]}')
    for f in ('sales', 'payroll', 'rent', 'other_fixed', 'owner', 'cash', 'systems_share', 'premises_share'):
        if f in k: n(f, k[f])
    for c in k['customers']: L.append(f'customer | {c["name"]}'); g(c, ('amount', 'pays_in'))
    if 'small_customers' in k: L.append('small_customers'); g(k['small_customers'], ('amount', 'pays_in'))
    for c in k['suppliers']:
        L.append(f'supplier | {c["name"]}'); 'what' in c and L.append(f'- what | {c["what"]}'); g(c, ('amount', 'paid_in', 'replace_in')); 'only_source' in c and L.append(f'- only_source | {"yes" if c["only_source"] else "no"}')
    for c in k['loans']: L.append(f'loan | {c.get("name", "-")}'); g(c, ('payment', 'months_left', 'balance'))
    if 'line' in k: L.append('line'); g(k['line'], ('limit', 'drawn', 'rate'))
    if 'key_person' in k: L.append(f'key_person | {k["key_person"]["role"]}'); g(k['key_person'], ('share', 'replace_in'))
    for c in k['channels']: L.append(f'channel | {c["name"]}'); g(c, ('share',))
    return '\n'.join(L)
out = WORK / 'measure/ceiling_dev.jsonl'; out.write_text('\n'.join(json.dumps({'id': c['id'], 'out': lines(json.loads((EXAM / f'dev/key/{c["id"]}.json').read_text(encoding='utf8')))}, ensure_ascii=False) for c in dev_cases()), encoding='utf8')
run('dev', out, errors=20)
