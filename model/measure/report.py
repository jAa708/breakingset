"""Writes the tables of RESULTS.md from the answer files, between the marks <!-- tables --> and <!-- /tables -->. usage: report.py"""
import json, re, contextlib, io; from score import *
M = WORK / 'measure'; LANG = {'en': 'English', 'es': 'Spanish', 'pt': 'Portuguese', 'fr': 'French', 'de': 'German', 'hi': 'Hindi', 'hg': 'Hinglish'}
ROWS = [('Base without training, same instructions (transformers, half precision)', 'base_{}.jsonl'), ('Base without training, 4 bits, in Chrome', 'chrome_base_{}.jsonl'), ('Trained (transformers, half precision)', 'trained_{}.jsonl'), ('**Trained, 4 bits, in Chrome**, with the copy rule', 'chrome_{}.jsonl'), ('Trained, 4 bits, in Chrome, without the copy rule', 'chrome_free_{}.jsonl'), ('Qwen4 35B, same instructions (server)', 'qwen35b_{}.jsonl')]
SETS = [('aside', WORK / 'data/aside.jsonl', 'The 200 kept aside'), ('dev', 'dev', 'The 12 development cases of the exam (another author)')]
def sec(p):
    s = sorted(r['seconds'] for r in load(p) if r.get('seconds')); return f'{s[len(s) // 2]:.1f} s' if s else '—'
out = []
for key, which, title in SETS:
    res = [(n, M / f.format(key)) for n, f in ROWS if (M / f.format(key)).exists()]; tab = [(n, p, run(str(which), p, quiet=True)) for n, p in res]
    if not tab: continue
    out += [f'### {title}', '', '| Reader | Texts | Right [95 %] | Invented [95 %] | Wrong | Traps noticed | Seconds, median |', '|---|---|---|---|---|---|---|']
    for n, p, t in tab: a = t[0]; out.append(f'| {n} | {a["n"]} | {a["right"]} | {a["invented"]} | {a["wrong"].split(" ")[0]} | {a["traps"]} | {sec(p)} |')
    out += ['', f'{max(t[0]["n"] for _, _, t in tab)} texts, {max(t[0]["fields"] for _, _, t in tab)} fields. The most any reader could reach here is ' + (run(str(which), M / 'gold_aside.jsonl', quiet=True)[0]['right'].split(' ')[0] + ' (the target lines scored against their own keys).' if key == 'aside' else '100 % in principle; the reading code alone was checked on these keys with `ceiling.py`.'), '', 'The same answers with the strict parser, which refuses any layout but the one asked:', '', '| Reader | Right | Invented |', '|---|---|---|']
    for n, q in res: a = run(str(which), q, quiet=True, strict=True)[0]; out.append(f'| {n} | {a["right"]} | {a["invented"]} |')
    out.append('')
    if key == 'aside':
        tab = [x for x in tab if x[2][0]['n'] == max(t[0]['n'] for _, _, t in tab)]; g = [r['group'] for r in tab[0][2] if r['group'] != 'all']; out += ['Right, by group:', '', '| Group | Texts | ' + ' | '.join(re.sub(r'\*\*', '', n).split(',')[0] + (' (' + n.split(', ')[-1].replace('*', '') + ')' if 'Chrome' in n else '') for n, _, _ in tab) + ' |', '|---|---|' + '---|' * len(tab)]
        for x in g: out.append(f'| {LANG.get(x, x)} | ' + str(next(r['n'] for r in tab[0][2] if r['group'] == x)) + ' | ' + ' | '.join(next((r['right'].split(' ')[0] + ' (invented ' + r['invented'].split(' ')[0] + ')' for r in t if r['group'] == x), '—') for _, _, t in tab) + ' |')
        out.append('')
import subprocess, sys
val = str(WORK / 'data/val.jsonl'); A, B = M / 'v2_val50.jsonl', M / 'chrome_free_val50.jsonl'
if B.exists():
    ids = {r['id'] for r in load(B)}; A.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in load(M / 'v2_val.jsonl') if r['id'] in ids), encoding='utf8'); x, y = run(val, A, quiet=True)[0], run(val, B, quiet=True)[0]
    c = subprocess.run([sys.executable, '-X', 'utf8', str(HERE / 'measure/compare.py'), str(A), str(B)], capture_output=True, text=True, encoding='utf8').stdout.split('\n')[0]
    out += ['### Does the exported file say the same as the trained model?', '', f'50 validation texts, without the copy rule on either side. {c}.', '', '| | Right | Invented |', '|---|---|---|', f'| Trained, half precision, transformers | {x["right"]} | {x["invented"]} |', f'| Exported, 4 bits, Chrome | {y["right"]} | {y["invented"]} |', '']
T = {k: json.loads((M / f'{k}.timing.json').read_text(encoding='utf8')) for k in ('chrome_dev', 'chrome_aside') if (M / f'{k}.timing.json').exists()}
if T:
    out += ['### Time in the browser', '', 'Headless Chrome 159 on an NVIDIA RTX 5070 Laptop (8 GB), 23-Dec-2026 in the morning, with the computer shared with other work. No other graphics card was tried.', '', '| Set | Readings | Load, files already on this computer | Median | Best | Worst | Tokens a second |', '|---|---|---|---|---|---|---|']
    for k, t in T.items(): out.append(f'| {"development cases, three times" if k == "chrome_dev" else "the 200 kept aside"} | {t["n"] * t["repeat"]} | {t["load_s"]} s | {t["seconds_median"]} s | {t["seconds_best"]} s | {t["seconds_worst"]} s | {t["words_per_s_median"]} |')
    a = T.get('chrome_aside'); out += ['', f'In the 200 the copy rule changed {a["steered"]} tokens.' if a else '', '']
F = sorted((WORK / 'web/models/reader').rglob('*')); L = sorted((WORK / 'web/lib').glob('*')); mb = lambda f: f'{f.stat().st_size / 1e6:.1f} MB'; tot = lambda X: sum(f.stat().st_size for f in X if f.is_file()) / 1e6
out += ['### What has to be hosted', '', f'{tot(F) + tot(L):.0f} MB in all, no file over 90 MB. Model {tot(F):.0f} MB, programs that run it {tot(L):.0f} MB. The browser keeps them after the first visit.', '', '| File | Size |', '|---|---|'] + [f'| `reader/{f.relative_to(WORK / "web/models/reader").as_posix()}` | {mb(f)} |' for f in F if f.is_file()] + [f'| `lib/{f.name}` | {mb(f)} |' for f in L if f.is_file()] + ['']
p = HERE / 'RESULTS.md'; t = p.read_text(encoding='utf8') if p.exists() else '<!-- tables -->\n<!-- /tables -->\n'; t = re.sub(r'<!-- tables -->.*?<!-- /tables -->', lambda m: '<!-- tables -->\n' + '\n'.join(out) + '\n<!-- /tables -->', t, flags=re.S); p.write_text(t, encoding='utf8', newline='\n'); print('\n'.join(out))
