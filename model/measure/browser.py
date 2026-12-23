"""Runs a set of examples inside headless Chrome with the same worker the page uses. One browser, closed at the end.
usage: browser.py SET OUT.jsonl [--limit N] [--url http://127.0.0.1:8942/] [--repeat K]   Seconds are only worth something when the computer is quiet: use --repeat and read the median and the best."""
import sys, json, argparse, pathlib, statistics as st
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'train')); from common import *
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('set'); a.add_argument('out'); a.add_argument('--limit', type=int); a.add_argument('--url', default='http://127.0.0.1:8942/'); a.add_argument('--repeat', type=int, default=1); a.add_argument('--free', action='store_true', help='without the copy rule'); a.add_argument('--gpu', choices=['strong', 'visitor'], default='strong', help='strong: the NVIDIA card, asked for with a flag. visitor: whatever Chrome gives with no flag, on a laptop usually the integrated one'); a.add_argument('--memory', action='store_true'); a = a.parse_args(); MARK = 'reader-measure-' + __import__('uuid').uuid4().hex
rows = dev_cases() if a.set == 'dev' else load(a.set); rows = rows[:a.limit] if a.limit else rows
JS = '''([words, table, copy]) => new Promise(ok => { const id = Math.random(), t = performance.now(); let first = 0; const f = ({data: m}) => { if (m.id !== id) return; if (m.type === 'line' && !first) first = performance.now() - t; if (m.type === 'draft' || m.type === 'error') { w2.removeEventListener('message', f); ok({ ...m, first: first / 1000 }); } }; w2.addEventListener('message', f); w2.postMessage({ type: 'read', id, words, table, copy }); })'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--' + MARK, *(['--enable-unsafe-webgpu', '--force_high_performance_gpu'] if a.gpu == 'strong' else [])])
    try:
        pg = b.new_page(); pg.set_default_timeout(300000); pg.goto(a.url + 'blank.html')
        load_s = pg.evaluate('''() => new Promise(async (ok, no) => { window.restarts = 0; const { Reader } = await import('/src/reader.js'); window.w2 = new Reader({ files: new URL('/files/', location.href).href }); w2.addEventListener('message', ({data: m}) => { if (m.type === 'restarted') restarts++; }); w2.addEventListener('message', ({data: m}) => { if (m.type === 'ready') ok(m); if (m.type === 'error' && !m.id) no(m.message); }); w2.postMessage({ type: 'load' }); })'''); print('ready', load_s, flush=True)
        def memory():                                                          # of our own browser only: its processes, and what its graphics process holds in the card's memory (shared = the computer's)
            c = '''$b=(Get-CimInstance Win32_Process -Filter "name='chrome.exe'" | Where-Object { $_.CommandLine -match '%s' -and $_.CommandLine -notmatch '--type=' }).ProcessId; $k=Get-CimInstance Win32_Process -Filter "name='chrome.exe'" | Where-Object { $_.ParentProcessId -eq $b -or $_.ProcessId -eq $b }; $g=($k | Where-Object { $_.CommandLine -match '--type=gpu-process' }).ProcessId; $s=(Get-Counter "\\GPU Process Memory(pid_$($g)*)\\Shared Usage" -ErrorAction SilentlyContinue).CounterSamples | Measure-Object CookedValue -Sum; $d=(Get-Counter "\\GPU Process Memory(pid_$($g)*)\\Dedicated Usage" -ErrorAction SilentlyContinue).CounterSamples | Measure-Object CookedValue -Sum; "{0:N0} {1:N0} {2:N0}" -f (($k | Measure-Object WorkingSetSize -Sum).Sum/1MB), ($s.Sum/1MB), ($d.Sum/1MB)''' % MARK
            v = __import__('subprocess').run(['powershell', '-NoProfile', '-Command', c], capture_output=True, text=True).stdout.strip(); return dict(zip(('processes_mb', 'gpu_shared_mb', 'gpu_dedicated_mb'), v.replace('.', '').replace(',', '').split()))
        res = []; T = []; mem = {}
        for k in range(a.repeat):
            for r in rows:
                if a.memory and len(T) == 2: mem = memory()
                m = pg.evaluate(JS, [r['words'], r.get('table') or '', not a.free]); T.append((m.get('seconds', 0), m.get('tokens', 0), m.get('first', 0)))
                if k == 0: res.append({'id': r['id'], 'out': m.get('lines', ''), 'seconds': m.get('seconds'), 'tokens': m.get('tokens'), 'steered': m.get('steered'), 'error': m.get('message')}); pathlib.Path(a.out).write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in res) + '\n', encoding='utf8')
                if len(T) % 20 == 0: print(len(T), 'done, median', round(st.median(x[0] for x in T), 1), 's', flush=True)
        restarts = pg.evaluate('restarts')
    finally: b.close()
s = [x[0] for x in T]; v = [x[1] / max(.01, x[0] - x[2]) for x in T]
report = {'n': len(rows), 'repeat': a.repeat, 'load_s': round(load_s['seconds'], 1), 'seconds_median': round(st.median(s), 1), 'seconds_best': round(min(s), 1), 'seconds_worst': round(max(s), 1), 'words_per_s_median': round(st.median(v), 1), 'tokens_median': st.median([x[1] for x in T]), 'steered': sum(r['steered'] or 0 for r in res), 'errors': sum(bool(r['error']) for r in res), 'restarts': restarts, 'gpu': load_s['gpu'], 'memory': mem}
print(json.dumps(report)); pathlib.Path(a.out).with_suffix('.timing.json').write_text(json.dumps(report), encoding='utf8')
