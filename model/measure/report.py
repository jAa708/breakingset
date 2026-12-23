"""Writes the tables of RESULTS.md from the answer files, between the marks <!-- tables --> and <!-- /tables -->. usage: report.py"""
import json, re, contextlib, io; from score import *
M = WORK / 'measure'; LANG = {'en': 'English', 'es': 'Spanish', 'pt': 'Portuguese', 'fr': 'French', 'de': 'German', 'hi': 'Hindi', 'hg': 'Hinglish'}
ROWS = [('Base, same instructions (transformers, half precision)', 'base_{}.jsonl'), ('Trained (transformers, half precision)', 'trained_{}.jsonl'), ('**Trained, 4 bits, in Chrome**, with the copy rule', 'chrome_{}.jsonl'), ('Trained, 4 bits, in Chrome, without the copy rule', 'chrome_free_{}.jsonl'), ('Qwen4 35B, same instructions (server)', 'qwen35b_{}.jsonl')]
SETS = [('aside', WORK / 'data/aside.jsonl', 'The 200 kept aside'), ('dev', 'dev', 'The 12 development cases of the exam (another author)')]
def sec(p):
    s = sorted(r['seconds'] for r in load(p) if r.get('seconds')); return f'{s[len(s) // 2]:.1f} s' if s else '—'
out = []
for key, which, title in SETS:
    res = [(n, M / f.format(key)) for n, f in ROWS if (M / f.format(key)).exists()]; tab = [(n, p, run(str(which), p, quiet=True)) for n, p in res]
    if not tab: continue
    out += [f'### {title}', '', '| Reader | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |', '|---|---|---|---|---|---|']
    for n, p, t in tab: a = t[0]; out.append(f'| {n} | {a["right"]} | {a["invented"]} | {a["wrong"].split(" ")[0]} | {a["traps"]} | {sec(p)} |')
    out += ['', f'{tab[0][2][0]["n"]} texts, {tab[0][2][0]["fields"]} fields.', '', 'The same answers with the strict parser, which refuses any layout but the one asked:', '', '| Reader | Right | Invented |', '|---|---|---|']
    for n, q in res: a = run(str(which), q, quiet=True, strict=True)[0]; out.append(f'| {n} | {a["right"]} | {a["invented"]} |')
    out.append('')
    if key == 'aside':
        g = [r['group'] for r in tab[0][2] if r['group'] != 'all']; out += ['Right, by group:', '', '| Group | Texts | ' + ' | '.join(re.sub(r'\*\*', '', n).split(',')[0] + (' (' + n.split(', ')[-1].replace('*', '') + ')' if 'Chrome' in n else '') for n, _, _ in tab) + ' |', '|---|---|' + '---|' * len(tab)]
        for x in g: out.append(f'| {LANG.get(x, x)} | ' + str(next(r['n'] for r in tab[0][2] if r['group'] == x)) + ' | ' + ' | '.join(next((r['right'].split(' ')[0] + ' (invented ' + r['invented'].split(' ')[0] + ')' for r in t if r['group'] == x), '—') for _, _, t in tab) + ' |')
        out.append('')
p = HERE / 'RESULTS.md'; t = p.read_text(encoding='utf8') if p.exists() else '<!-- tables -->\n<!-- /tables -->\n'; t = re.sub(r'<!-- tables -->.*?<!-- /tables -->', lambda m: '<!-- tables -->\n' + '\n'.join(out) + '\n<!-- /tables -->', t, flags=re.S); p.write_text(t, encoding='utf8', newline='\n'); print('\n'.join(out))
