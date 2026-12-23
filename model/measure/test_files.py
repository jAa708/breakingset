"""The first visit and the ones after, in Chrome without window: nothing before the click, cut connections, a pause, a page closed halfway, a second visit, deleting. usage: test_files.py --files FOLDER"""
import argparse, json, pathlib, shutil, subprocess, tempfile, time, urllib.request; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--files', required=True); a = a.parse_args(); here = pathlib.Path(__file__).resolve().parent; ok = True
def site(port, *more): p = subprocess.Popen(['node', str(here / 'site.mjs'), '--files', a.files, '--port', str(port), *more], stdout=subprocess.PIPE, text=True); p.stdout.readline(); return p
seen = lambda port: [x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/seen')) if x[1].startswith('/files/')]
def check(what, good, more=''): global ok; ok &= bool(good); print('  ok ' if good else 'FAIL', what, more, flush=True)
profile = tempfile.mkdtemp(prefix='reader-test-'); S = site(8951, '--cut', '5', '--slow', '60000000')
try:
    with sync_playwright() as p:
        def visit(): c = p.chromium.launch_persistent_context(profile, channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu']); pg = c.new_page(); pg.set_default_timeout(240000); pg.goto('http://127.0.0.1:8951/'); pg.wait_for_function('!document.getElementById("get").disabled'); return c, pg
        c, pg = visit(); check('nothing is downloaded before the click', not seen(8951)); check('the size is said before', 'MB' in pg.inner_text('#get'), pg.inner_text('#get'))
        pg.click('#get'); pg.wait_for_function('log.some(m => m.type === "progress" && m.loaded > 60e6)'); pg.click('#pause'); pg.wait_for_function('log.some(m => m.type === "paused")'); time.sleep(1); n = len(seen(8951)); time.sleep(2)
        check('a pause stops the requests', len(seen(8951)) == n); pg.wait_for_function('/left/.test(document.getElementById("get").textContent)'); check('and says how much is left', True, pg.inner_text('#get'))
        pg.click('#get'); pg.wait_for_function('log.filter(m => m.type === "progress").pop().loaded > 170e6'); c.close(); half = len(seen(8951))
        c, pg = visit(); left = pg.inner_text('#get'); check('a page closed halfway: what was complete is still there', 'Go on' in left, left)
        pg.click('#get'); pg.wait_for_function('log.some(m => m.type === "ready" || m.type === "error")'); r = pg.evaluate('log.filter(m => m.type === "ready" || m.type === "error").pop()'); check('it finishes and starts', r['type'] == 'ready', json.dumps({k: v for k, v in r.items() if k != 'gpu'}))
        R = [x for x in seen(8951) if x[2]]; check('cut connections go on from their byte', len(R) >= 2, f'{len(R)} requests with a range')
        up = pg.evaluate('(() => { const s = log.filter(m => m.type === "progress").map(m => m.loaded); return s.every((x, i) => !i || x >= s[i - 1] - 1) })()'); check('the bar never goes back', up)
        pg.click('#go'); pg.wait_for_function('log.some(m => m.type === "draft")'); check('it reads', pg.evaluate('log.filter(m => m.type === "draft").pop().draft.rent.v') == 4200); c.close(); before = len(seen(8951))
        c, pg = visit(); pg.click('#get'); pg.wait_for_function('log.some(m => m.type === "ready")'); s = pg.evaluate('log.find(m => m.type === "ready").seconds'); check('second visit: no request for the files', len(seen(8951)) == before, f'ready in {s:.1f} s')
        pg.click('#go'); pg.wait_for_function('log.some(m => m.type === "draft")'); check('and it reads', pg.evaluate('log.filter(m => m.type === "draft").pop().draft.sales.v') == 62000)
        S.kill(); S.wait(); pg.evaluate('log.length = 0'); pg.click('#go'); pg.wait_for_function('log.some(m => m.type === "draft")'); check('with the site switched off it still reads', True)
        pg.click('#free'); pg.wait_for_function('log.some(m => m.type === "freed")'); check('and the memory can be freed without the site', True); S = site(8951); pg.goto('http://127.0.0.1:8951/'); pg.wait_for_function('!document.getElementById("get").disabled'); pg.evaluate('log.length = 0')
        pg.click('#forget'); pg.wait_for_function('log.some(m => m.type === "check" && m.kept.bytes === 0)'); check('deleting leaves nothing', pg.evaluate('(async () => (await caches.keys()).filter(n => n.startsWith("reader-files")).length)()') == 0); S.kill(); S.wait(); pg.evaluate('log.length = 0')
        pg.click('#get'); pg.wait_for_function('log.some(m => m.type === "error")', timeout=120000); check('without network it says so and offers to go on', not pg.is_disabled('#get'), pg.inner_text('#state')); c.close()
finally: S.kill(); shutil.rmtree(profile, ignore_errors=True)
print('ALL FINE' if ok else 'SOMETHING FAILED'); raise SystemExit(not ok)
