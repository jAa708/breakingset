"""A browser that does not keep the files (a private window, a full disk), and a loading that fails once. In Chrome without window. usage: test_keep.py --files FOLDER [--code FOLDER]"""
import argparse, json, pathlib, subprocess, urllib.request; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--files', required=True); a.add_argument('--code'); a = a.parse_args(); here = pathlib.Path(__file__).resolve().parent; ok = True
S = subprocess.Popen(['node', str(here / 'site.mjs'), '--files', a.files, '--port', '8951', *(['--code', a.code] if a.code else [])], stdout=subprocess.PIPE, text=True); S.stdout.readline(); URL = 'http://127.0.0.1:8951/'
asked = lambda: len([x for x in json.load(urllib.request.urlopen(URL + 'seen')) if x[1].startswith('/files/')])
def check(what, good, more=''): global ok; ok &= bool(good); print('  ok ' if good else 'FAIL', what, more, flush=True)
START = '''async () => { const { Reader } = await import('/src/reader.js'); window.log = []; window.r = new Reader({ files: '/files/' }); r.addEventListener('message', ({ data }) => log.push(data));
  window.ask = (m, ...ends) => new Promise(done => { const hear = ({ data }) => { if (ends.includes(data.type)) { r.removeEventListener('message', hear); done(data); } }; r.addEventListener('message', hear); r.postMessage(m); }); }'''
WORDS = 'We are a small print shop. We sell about 62,000 a month and the rent is 4,200 a month.'
# a worker that fails the first N times that it is asked to load; it counts in the page's cache
FAKE = '''async ([code, times]) => { const { Reader } = await import('/src/reader.js'); await caches.delete('fake'); const src = `onmessage = async ({ data }) => { if (data.type !== 'load') return; const c = await caches.open('fake'), n = (await c.keys()).length; await c.put('https://x/' + n, new Response('')); postMessage(n < ${times} ? { type: 'error', code: '${code}', message: 'no' } : { type: 'ready', seconds: 1, stays: true }); }`;
  const r = new Reader({ files: '/files/', worker: URL.createObjectURL(new Blob([src], { type: 'text/javascript' })) }), log = [], t = performance.now(); r.addEventListener('message', ({ data }) => log.push(data.type)); r.postMessage({ type: 'load' }); await new Promise(x => setTimeout(x, 3500)); const n = (await (await caches.open('fake')).keys()).length; await caches.delete('fake'); r.end(); return { log, n }; }'''
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu']); pg = b.new_page(); pg.set_default_timeout(240000); pg.goto(URL + 'blank.html')
        pg.context.new_cdp_session(pg).send('Storage.overrideQuotaForOrigin', {'origin': URL.rstrip('/'), 'quotaSize': 200_000_000}); pg.evaluate(START); before = asked()
        m = pg.evaluate("ask({ type: 'load' }, 'ready', 'error')"); check('it is brought and it starts', m['type'] == 'ready', json.dumps(m)[:160]); check('and it says that the browser did not keep all of it', m.get('stays') is False); n = asked() - before
        first = pg.evaluate("w => ask({ type: 'read', id: 1, words: w }, 'draft', 'error')", WORDS); check('it reads', first['type'] == 'draft' and first['draft']['sales']['v'] == 62000)
        pg.evaluate("ask({ type: 'free' }, 'freed')"); k = pg.evaluate("ask({ type: 'check' }, 'check')")['kept']; check('its memory is given back and nothing has to be downloaded again', k['complete'] and k['inMemory'], json.dumps(k))
        m = pg.evaluate("ask({ type: 'load' }, 'ready', 'error')"); check('a second reading brings no file', m['type'] == 'ready' and asked() - before == n, f"{asked() - before - n} files more, ready in {m.get('seconds', 0):.1f} s"); check('and it still says that they are not kept', m.get('stays') is False)
        again = pg.evaluate("w => ask({ type: 'read', id: 2, words: w }, 'draft', 'error')", WORDS); check('and it reads the same', again['lines'] == first['lines'])
        pg.evaluate("ask({ type: 'forget' }, 'forgotten')"); k = pg.evaluate("ask({ type: 'check' }, 'check')")['kept']; check('deleting takes them from the memory too', k['bytes'] == 0 and not k['inMemory'], json.dumps(k))
        for code, times, log, n, what in [('failed', 1, ['ready'], 2, 'a loading that fails once: the page only hears that it is ready'), ('failed', 9, ['error'], 2, 'one that fails twice: it says so, once'), ('memory', 1, ['ready'], 2, 'the same when the memory was not free yet'), ('download', 1, ['error'], 1, 'a download that stops is not tried in silence'), ('no-webgpu', 1, ['error'], 1, 'nor a browser that cannot'), ('no-adapter', 1, ['error'], 1, 'nor a computer without a card')]:
            f = pg.evaluate(FAKE, [code, times]); check(what, f['log'] == log and f['n'] == n, json.dumps(f))
        b.close()
finally: S.kill()
print('ALL FINE' if ok else 'SOMETHING FAILED'); raise SystemExit(not ok)
