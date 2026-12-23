"""Every way of writing a figure in langs.py is read back by src/numbers.js. usage: test_say.py [N]"""
import sys, json, random, subprocess, pathlib
from facts import *
r = random.Random(5); rows = []
for l in LANGS:
    for _ in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1500):
        cur = r.choice(list(CURRENCIES[l])); fx = CURRENCIES[l][cur][0]; k = r.random()
        s = money(rnd(math.exp(r.uniform(4, 14)) * fx, r), r.choice(['month'] * 4 + ['year', 'week', 'day', 'quarter', 'money', 'money']), l, r, cur) if k < .55 else share(r.choice([5, 8, 10, 12, 15, 20, 25, 30, 33.333, 35, 40, 45, 50, 55, 60, 66.667, 70, 75, 80, 90, 100]), l, r) if k < .75 else length(l, r, cash=.05) if k < .9 else length(l, r, months=True)
        v, u = s.v, s.unit
        if u == 'weeks': v, u = v * 7, 'days'
        if u == 'years': v, u = v * 12, 'months'
        rows.append([l, s.unit, s.text, v, u])
js = '''import fs from 'node:fs'; import {readNumber, detectLanguage} from '%s'; const R = JSON.parse(fs.readFileSync(0, 'utf8')), bad = {}, n = {};
for (const [l, u, q, v, w] of R) { n[l] = (n[l] || 0) + 1; const x = readNumber(q, u, l); if (!x || Math.abs(x.v - v) > Math.abs(v) * .004 + 1e-9 || x.unit !== w) (bad[l] ??= []).push([u, q, v, x && x.v, x && x.unit]); }
for (const l in n) { console.log(l, n[l], 'misread', (bad[l] || []).length); for (const b of (bad[l] || []).slice(0, 7)) console.log('    ', JSON.stringify(b)); }''' % (pathlib.Path(__file__).resolve().parent.parent / 'src/numbers.js').as_uri()
print(subprocess.run(['node', '--input-type=module', '-e', js], input=json.dumps(rows), capture_output=True, text=True, encoding='utf8').stdout)
