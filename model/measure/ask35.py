"""The 35B model with the same instructions as the small one. usage: ask35.py SET OUT.jsonl   (resumable; one request at a time; the budget is kept in data/server35.py)"""
import sys, json, pathlib, time
R = pathlib.Path(__file__).resolve().parent.parent; sys.path[:0] = [str(R / 'train'), str(R / 'data')]
from common import *; from server35 import ask, count
which, out = sys.argv[1], pathlib.Path(sys.argv[2]); rows = dev_cases() if which == 'dev' else load(which); done = {r['id'] for r in load(out)} if out.exists() else set()
with out.open('a', encoding='utf8') as h:
    for r in rows:
        if r['id'] in done: continue
        t0 = time.time(); t, _ = ask(messages(r), 900, 0.0, 1); h.write(json.dumps({'id': r['id'], 'out': t or '', 'seconds': round(time.time() - t0, 2)}, ensure_ascii=False) + '\n'); h.flush()
print('requests used so far', count())
