"""Runs a set of examples inside headless Chrome with the same worker the page uses. One browser, closed at the end.
usage: browser.py SET OUT.jsonl [--limit N] [--url http://127.0.0.1:8940/] [--repeat K]   Seconds are only worth something when the computer is quiet: use --repeat and read the median and the best."""
import sys, json, argparse, pathlib, statistics as st
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'train')); from common import *
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('set'); a.add_argument('out'); a.add_argument('--limit', type=int); a.add_argument('--url', default='http://127.0.0.1:8940/'); a.add_argument('--repeat', type=int, default=1); a.add_argument('--free', action='store_true', help='without the copy rule'); a = a.parse_args()
rows = dev_cases() if a.set == 'dev' else load(a.set); rows = rows[:a.limit] if a.limit else rows
JS = '''([words, table, copy]) => new Promise(ok => { const id = Math.random(), t = performance.now(); let first = 0; const f = ({data: m}) => { if (m.id !== id) return; if (m.type === 'line' && !first) first = performance.now() - t; if (m.type === 'draft' || m.type === 'error') { w2.removeEventListener('message', f); ok({ ...m, first: first / 1000 }); } }; w2.addEventListener('message', f); w2.postMessage({ type: 'read', id, words, table, copy }); })'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu'])
    try:
        pg = b.new_page(); pg.set_default_timeout(300000); pg.goto(a.url + 'blank.html')
        load_s = pg.evaluate('''() => new Promise(async (ok, no) => { window.restarts = 0; const { Reader } = await import('/src/reader.js'); window.w2 = new Reader({ model: new URL('/reader/', location.href).href, lib: new URL('/lib/', location.href).href }); w2.addEventListener('message', ({data: m}) => { if (m.type === 'restarted') restarts++; }); w2.addEventListener('message', ({data: m}) => { if (m.type === 'ready') ok(m); if (m.type === 'error' && !m.id) no(m.message); }); w2.postMessage({ type: 'load' }); })'''); print('ready', load_s, flush=True)
        res = []; T = []
        for k in range(a.repeat):
            for r in rows:
                m = pg.evaluate(JS, [r['words'], r.get('table') or '', not a.free]); T.append((m.get('seconds', 0), m.get('tokens', 0), m.get('first', 0)))
                if k == 0: res.append({'id': r['id'], 'out': m.get('lines', ''), 'seconds': m.get('seconds'), 'tokens': m.get('tokens'), 'steered': m.get('steered'), 'error': m.get('message')}); pathlib.Path(a.out).write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in res) + '\n', encoding='utf8')
                if len(T) % 20 == 0: print(len(T), 'done, median', round(st.median(x[0] for x in T), 1), 's', flush=True)
        restarts = pg.evaluate('restarts')
    finally: b.close()
s = [x[0] for x in T]; v = [x[1] / max(.01, x[0] - x[2]) for x in T]
report = {'n': len(rows), 'repeat': a.repeat, 'load_s': round(load_s['seconds'], 1), 'seconds_median': round(st.median(s), 1), 'seconds_best': round(min(s), 1), 'seconds_worst': round(max(s), 1), 'words_per_s_median': round(st.median(v), 1), 'tokens_median': st.median([x[1] for x in T]), 'steered': sum(r['steered'] or 0 for r in res), 'errors': sum(bool(r['error']) for r in res), 'restarts': restarts}
print(json.dumps(report)); pathlib.Path(a.out).with_suffix('.timing.json').write_text(json.dumps(report), encoding='utf8')
