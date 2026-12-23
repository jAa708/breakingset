"""Opens the demo in the installed Chrome (headless, muted, empty profile), waits for the model and reads the text of the page."""
import sys, json, time
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8940/'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu']); c = b.new_context(viewport={'width': 1100, 'height': 900}); pg = c.new_page(); sent = []
    pg.on('request', lambda r: sent.append((time.time(), r.method, r.url))); pg.on('console', lambda m: print('[console]', m.type, m.text[:300]) if m.type == 'error' else None); pg.goto(url)
    pg.wait_for_function('!document.getElementById("go").disabled || /could not|cannot|too small|not do|found no/.test(document.getElementById("state").textContent)', timeout=180000); print(pg.inner_text('#state')); t = time.time()
    if pg.is_enabled('#go'):
        pg.click('#go'); pg.wait_for_function('log.some(m=>m.type==="draft"||m.type==="error")', timeout=180000); m = pg.evaluate('log.filter(m=>m.type==="draft"||m.type==="error").pop()'); print(pg.inner_text('#state')); print(m.get('lines', m)); print(json.dumps(m.get('draft'), ensure_ascii=False)[:1500]); print('thrown away', len(m.get('rejected', []))); print('requests made while reading:', [x for x in sent if x[0] > t])
        pg.screenshot(path=sys.argv[2]) if len(sys.argv) > 2 else None; pg.click('#free'); pg.wait_for_function('log.some(m=>m.type==="freed")', timeout=20000); print(pg.inner_text('#state'))
    b.close()
