"""Scores answers with the functions of the exam's grade.py. usage: score.py SET ANSWERS.jsonl [--exact] [--errors 20]   SET: dev or a jsonl with keys"""
import sys, json, subprocess, pathlib, tempfile, argparse, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'train')); from common import *
sys.dont_write_bytecode = True; sys.path.insert(0, str(EXAM)); import grade
def run(which, answers, exact=False, errors=0, quiet=False, strict=False):
    if which == 'dev': cases = [{**c, 'key': json.loads((EXAM / f'dev/key/{c["id"]}.json').read_text(encoding='utf8'))} for c in dev_cases()]
    else: cases = load(which)
    done = {r['id'] for r in load(answers)}; cases = [c for c in cases if c['id'] in done]          # a reader measured on fewer texts is scored on those
    tmp = pathlib.Path(tempfile.mkdtemp()); (tmp / 'c.jsonl').write_text('\n'.join(json.dumps(c, ensure_ascii=False) for c in cases), encoding='utf8')
    o = subprocess.run(['node', str(HERE / 'measure/drafts.mjs'), str(tmp / 'c.jsonl'), str(answers), str(tmp / 'out')] + (['--exact'] if exact else []) + (['--strict'] if strict else []), capture_output=True, text=True, encoding='utf8'); 
    if o.returncode: raise SystemExit(o.stderr)
    S = []; bad = []; fields = collections.Counter(); hit = collections.Counter(); inv = collections.Counter()
    for c in cases:
        case = {'words': c['words'], 'table_csv': c.get('table')}; d = json.loads((tmp / 'out' / f'{c["id"]}.json').read_text(encoding='utf8')); S.append((c, grade.score_case(case, c['key'], d)))
        E, G = grade.flatten(c['key']), grade.flatten(d); parts = [grade.normalized(p) for p in grade.sources(case)]; ref = grade.annual(c['key']['sales']) if 'sales' in c['key'] else None; name = lambda p: '/'.join(str(x) for i, x in enumerate(p) if i != 1 or p[0] not in ('customers', 'suppliers', 'loans', 'channels', 'existing_protections'))
        for p in E:
            ok = p in G and grade.correct_field(E[p], G[p], parts, ref); fields[name(p)] += 1; hit[name(p)] += ok
            if not ok: bad.append((c['id'], c['lang'], '/'.join(map(str, p)), str(E[p].value)[:110], str(G[p].value)[:110] if p in G else 'MISSING'))
        for p in G:
            if p not in E: inv[name(p)] += 1; bad.append((c['id'], c['lang'], '/'.join(map(str, p)), 'NOT SAID', str(G[p].value)[:110]))
    def line(t, xs):
        s = grade.combine(xs); b = grade.bootstrap(xs, 1000); r = grade.rates(s); f = lambda i: grade.format_rate(r[i], b[i]); return {'group': t, 'n': len(xs), 'right': f(1), 'found': f(0), 'wrong': f(2), 'invented': f(3), 'traps': f'{s.noticed}/{s.traps}', 'fields': s.expected, 'right_n': s.right, 'invented_n': s.invented}
    out = [line('all', [s for _, s in S])] + [line(l, x) for l in sorted({c['lang'] for c, _ in S}) if (x := [s for c, s in S if c['lang'] == l])] + [line(k, x) for k in ('plain', 'disordered', 'contradiction', 'missing') if (x := [s for c, s in S if c['kind'] == k])] + ([line('with table', x)] if (x := [s for c, s in S if c.get('table')]) else [])
    if not quiet:
        print(o.stdout.strip())
        for r in out: print(f'{r["group"]:14} n={r["n"]:3}  right {r["right"]:24} invented {r["invented"]:22} wrong {r["wrong"]:22} traps {r["traps"]}')
        print('by field:', ', '.join(f'{k} {hit[k]}/{v}' for k, v in fields.most_common())); print('invented:', dict(inv.most_common(12)))
        for b in bad[:errors]: print('  ', ' | '.join(b))
    return out
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('set'); a.add_argument('answers'); a.add_argument('--exact', action='store_true'); a.add_argument('--strict', action='store_true', help='refuse any layout that is not the one asked'); a.add_argument('--errors', type=int, default=0); a = a.parse_args(); run(a.set, a.answers, a.exact, a.errors, strict=a.strict)
