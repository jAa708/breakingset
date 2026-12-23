"""The whole path (what the page shows) against the draft of the small model alone, field by field, on the development cases. usage: path_vs_alone.py PATH_OUT_DIR ANSWERS.jsonl [LOG.jsonl]"""
import sys, json, subprocess, tempfile, pathlib; from score import *
out, ans = pathlib.Path(sys.argv[1]), sys.argv[2]; tmp = pathlib.Path(tempfile.mkdtemp()); cases = dev_cases(); (tmp / 'c.jsonl').write_text('\n'.join(json.dumps(c, ensure_ascii=False) for c in cases), encoding='utf8')
subprocess.run(['node', str(HERE / 'measure/drafts.mjs'), str(tmp / 'c.jsonl'), str(ans), str(tmp / 'out')], check=True, capture_output=True)
L = {r['id']: r for r in load(sys.argv[3])} if len(sys.argv) > 3 else {}; A, B = [], []; better = worse = same = 0
for c in cases:
    case = {'words': c['words'], 'table_csv': c['table']}; key = json.loads((EXAM / f'dev/key/{c["id"]}.json').read_text(encoding='utf8')); E = grade.flatten(key); parts = [grade.normalized(p) for p in grade.sources(case)]; ref = grade.annual(key['sales']) if 'sales' in key else None; R = []
    for d in (json.loads((tmp / 'out' / f'{c["id"]}.json').read_text(encoding='utf8')), json.loads((out / f'{c["id"]}.json').read_text(encoding='utf8'))):
        G = grade.flatten(d); good = {p for p in E if p in G and grade.correct_field(E[p], G[p], parts, ref)}; R.append((grade.score_case(case, key, d), good, {p for p in G if p not in E}, {p for p in E if p in G and p not in good}, G))
    (a, ga, ia, wa, Ga), (b, gb, ib, wb, Gb) = R; A.append(a); B.append(b); s = '/'.join; t = lambda P: ['/'.join(map(str, p)) for p in sorted(P, key=str)]
    va, vb = a.right - a.invented - a.wrong, b.right - b.invented - b.wrong; better += vb > va; worse += vb < va; same += vb == va
    if ga != gb or ia != ib or wa != wb: print(c['id'], c['lang'], '| gains right', t(gb - ga), '| loses right', t(ga - gb), '| no longer invented', t(ia - ib), '| newly invented', t(ib - ia), '| wrong before', t(wa - wb), '| wrong now', t(wb - wa)); print('      refused:', [(x['path'], x['reason']) for x in L.get(c['id'], {}).get('refused', [])], 'conflicts:', [x['field'] for x in L.get(c['id'], {}).get('conflicts', [])], 'doubts:', json.dumps(L.get(c['id'], {}).get('doubts'), ensure_ascii=False)[:300])
print(f'cases where the path is better {better}, worse {worse}, the same {same}')
for n, S in (('small model alone', A), ('whole path', B)): x = grade.combine(S); i = grade.bootstrap(S, 2000); r = grade.rates(x); print(f'{n:18} right {x.right}/{x.expected} {grade.format_rate(r[1], i[1])}  wrong {x.wrong}  invented {x.invented} {grade.format_rate(r[3], i[3])}  traps {x.noticed}/{x.traps}')
