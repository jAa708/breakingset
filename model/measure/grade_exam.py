"""Grades a folder of Drafts with the functions of the exam's own grade.py, twice: the whole form, and the form without the sector, which the page asks the person.
Prints totals only, never a case. usage: grade_exam.py --split sealed|dev --out FOLDER [--json FILE]"""
import argparse, json, pathlib, sys; sys.dont_write_bytecode = True
EXAM = pathlib.Path(__file__).resolve().parents[2] / 'evidence/reader-exam/exam'; sys.path.insert(0, str(EXAM)); import grade
a = argparse.ArgumentParser(); a.add_argument('--split', required=True, choices=['sealed', 'dev']); a.add_argument('--out', required=True, type=pathlib.Path); a.add_argument('--json', type=pathlib.Path); a = a.parse_args()
root = grade.split_root(a.split); whole, rest, langs, missing = [], [], [], 0
for f in sorted((root / 'cases').glob('*.json')):
    case, key, o = grade.read_json(f), grade.read_json(root / 'key' / f.name), a.out / f.name; missing += not o.exists(); d = grade.read_json(o) if o.exists() else {}; cut = lambda x: {k: v for k, v in x.items() if k != 'sector'}
    whole.append(grade.score_case(case, key, d)); rest.append(grade.score_case(case, cut(key), cut(d))); langs.append(case['language'])
def line(n, S):
    x, i = grade.combine(S), grade.bootstrap(S, 2000); r = grade.rates(x); g = lambda k: grade.format_rate(r[k], i[k]); n_ = x.predicted      # n_: every field handed in, the denominator of grade.py
    print(f'{n:34} right {x.right}/{x.expected} {g(1)} | wrong {x.wrong}/{n_} {g(2)} | not said {x.invented}/{n_} {g(3)} | contradictions {x.noticed}/{x.traps}')
    return {'cases': len(S), 'right': x.right, 'expected': x.expected, 'wrong': x.wrong, 'handed_in': n_, 'not_said': x.invented, 'contradictions': [x.noticed, x.traps], 'right_ci': i[1], 'wrong_ci': i[2], 'not_said_ci': i[3]}
print(f'{a.split}: {len(whole)} cases, {missing} without an answer'); R = {'whole form': line('whole form', whole), 'without the sector': line('without the sector (it is asked)', rest)}
for l in sorted(set(langs)): R[l] = line(f'  without the sector, {l}', [s for s, m in zip(rest, langs) if m == l])
if a.json: a.json.write_text(json.dumps(R, indent=1), encoding='utf8')
