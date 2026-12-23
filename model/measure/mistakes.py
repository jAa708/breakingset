"""What kind of mistakes were made in an exam already published: counts only, no case is printed. A figure given for something that the owner left contradictory is here among «not said»; grade.py counts it as wrong. usage: mistakes.py --split sealed|dev --out FOLDER"""
import argparse, collections, pathlib, sys; sys.dont_write_bytecode = True
EXAM = pathlib.Path(__file__).resolve().parents[2] / 'evidence/reader-exam/exam'; sys.path.insert(0, str(EXAM)); import grade
a = argparse.ArgumentParser(); a.add_argument('--split', required=True); a.add_argument('--out', required=True, type=pathlib.Path); a = a.parse_args(); root = grade.split_root(a.split); C = collections.Counter(); LISTS = ('customers', 'suppliers', 'loans', 'channels')
num = lambda f: (f.value['v'], f.value['unit']) if isinstance(f.value, dict) and 'v' in f.value else None
for f in sorted((root / 'cases').glob('*.json')):
    case, key, d = grade.read_json(f), grade.read_json(root / 'key' / f.name), grade.read_json(a.out / f.name); E, G = grade.flatten(key), grade.flatten(d); parts = [grade.normalized(p) for p in grade.sources(case)]; ref = grade.annual(key['sales']) if 'sales' in key else None
    miss = {p for p in E if p not in G}; new = {p for p in G if p not in E}; bad = {p for p in E if p in G and not grade.correct_field(E[p], G[p], parts, ref)}; C['cases'] += 1; C['missing'] += len(miss); C['not said'] += len(new)
    entry = lambda P, l, F: {n: {num(F[p]) for p in P if p[:2] == (l, n)} - {None} for n in {p[1] for p in P if p[0] == l and len(p) > 2}}
    for l in LISTS:
        M, N = entry(miss, l, E), entry(new, l, G)
        for n, v in N.items():
            twin = next((m for m, w in M.items() if v and w and v <= w | v and v & w), None)
            if twin is not None: C['not said: the same entry under another name'] += sum(p[:2] == (l, n) for p in new); C['missing: the same entry under another name'] += sum(p[:2] == (l, twin) for p in miss); C['entries under another name'] += 1
            else:
                for o in LISTS:
                    if o != l and any(v and v & w for w in entry(miss, o, E).values()): C[f'entry put in {l}, was in {o}'] += 1
    if 'sales' in key:
        C['cases with total sales'] += 1; p = ('sales',)
        if p in miss or p in bad: C['total sales missing or wrong'] += 1; s = num(E[p]); C['  of them, put in another field'] += any(num(G[q]) == s for q in new); C['  of them, asked by the page as a contradiction or absent without a sign'] += not any(num(G[q]) == s for q in new)
    if 'sector' in key: C['sector right'] += ('sector',) in E and ('sector',) not in miss | bad
    C['only_source missing'] += sum(p[-1] == 'only_source' for p in miss); C['customers named but left out or without their amount'] += sum(p[0] == 'customers' and p[-1] == 'amount' for p in miss)
for k, v in C.items(): print(f'{v:5} {k}')
