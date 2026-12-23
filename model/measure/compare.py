"""Do two answer files say the same? usage: compare.py A.jsonl B.jsonl   (for example transformers in half precision against the 4-bit file in Chrome)"""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'train')); from common import load
A = {r['id']: r['out'].strip() for r in load(sys.argv[1])}; B = {r['id']: r['out'].strip() for r in load(sys.argv[2])}; ids = [i for i in A if i in B]
L = lambda t: [x.strip() for x in t.split('\n') if x.strip()]; same = sum(A[i] == B[i] for i in ids); a = b = c = 0
for i in ids: x, y = L(A[i]), L(B[i]); a += len(x); b += len(y); c += len(set(x) & set(y)) and sum(1 for z in x if z in y)
print(f'{len(ids)} texts in both; word for word the same: {same} ({same / len(ids):.0%}); lines of the first that are in the second: {c}/{a} ({c / a:.1%}); lines in the second: {b}')
for i in [i for i in ids if A[i] != B[i]][:6]: x, y = L(A[i]), L(B[i]); print('  ', i, '| only first:', [z for z in x if z not in y][:3], '| only second:', [z for z in y if z not in x][:3])
