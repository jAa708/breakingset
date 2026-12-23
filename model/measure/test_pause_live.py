"""The same in Chrome, as the author of the page found it: load, a pause after some milliseconds, and nothing may move afterwards; then going on ends well. usage: test_pause_live.py --files FOLDER"""
import argparse, json, pathlib, subprocess, urllib.request; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--files', required=True); a = a.parse_args(); here = pathlib.Path(__file__).resolve().parent; bad = 0
S = subprocess.Popen(['node', str(here / 'site.mjs'), '--files', a.files, '--port', '8952'], stdout=subprocess.PIPE, text=True); S.stdout.readline(); seen = lambda: sum(x[1].startswith('/files/') for x in json.load(urllib.request.urlopen('http://127.0.0.1:8952/seen')))
RUN = '''async ms => { const { Reader } = await import('/src/reader.js'), r = window.r = new Reader({ files: new URL('/files/', location.href).href }), log = window.log = []; r.addEventListener('message', ({ data }) => log.push(data)); const sleep = t => new Promise(k => setTimeout(k, t));
  r.postMessage({ type: 'load' }); await sleep(ms); const p = log.filter(m => m.type === 'progress').pop(), whole = !!p && p.loaded === p.total; r.postMessage({ type: 'pause' }); const t = performance.now(); while (performance.now() - t < 6000 && !log.some(m => ['paused', 'ready', 'error'].includes(m.type))) await sleep(20);
  const end = log.find(m => ['paused', 'ready', 'error'].includes(m.type))?.type ?? 'no answer', at = () => log.filter(m => m.type === 'progress').pop()?.loaded ?? 0, a = at(); await sleep(1500); return { whole, end, answered: Math.round(performance.now() - t - 1500), before: a, after: at() }; }'''
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
        for ms in (0, 150, 400, 700, 1000):
            c = b.new_context(); pg = c.new_page(); pg.set_default_timeout(120000); pg.goto('http://127.0.0.1:8952/blank.html'); r = pg.evaluate(RUN, ms); n = seen(); pg.wait_for_timeout(700); good = r['end'] == ('ready' if r['whole'] else 'paused') and r['after'] == r['before'] and seen() == n          # only a download that had already ended may end in «ready»; bad += not good
            print('  ok ' if good else 'FAIL', f'pause after {ms} ms: {r["end"]} in {r["answered"]} ms, {r["before"] / 1e6:.0f} MB then, {r["after"] / 1e6:.0f} MB a moment later', flush=True)
            if ms == 700 and good and r['end'] == 'paused': e = pg.evaluate("async () => { log.length = 0; r.postMessage({ type: 'load' }); while (!log.some(m => ['ready', 'error'].includes(m.type))) await new Promise(k => setTimeout(k, 50)); return log.find(m => ['ready', 'error'].includes(m.type)).type }"); bad += e != 'ready'; print('  ok ' if e == 'ready' else 'FAIL', 'and going on:', e)
            c.close()
        b.close()
finally: S.kill()
print('SOMETHING FAILED' if bad else 'ALL FINE'); raise SystemExit(bool(bad))
