"""The small model reads the invented texts, once each, by the same path as the page: text -> model in Chrome -> browserModel() -> ai.read(). What it gives is kept whole, so that the rules
that come after the model can be tried without it. usage: read_texts.py --texts texts.jsonl --out readings.jsonl [--url http://127.0.0.1:8942/]"""
import argparse, json, pathlib, statistics as st; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--texts', required=True, type=pathlib.Path); a.add_argument('--out', required=True, type=pathlib.Path); a.add_argument('--url', default='http://127.0.0.1:8942/'); a = a.parse_args()
LOAD = '''async () => { const [{ Reader }, ai] = await Promise.all([import('/src/reader.js'), import('/ai/index.js')]); const r = new Reader({ files: new URL('/files/', location.href).href }); window.ai = ai; window.door = ai.browserModel(r); window.last = null;
  r.addEventListener('message', ({ data: m }) => { if (m.lines && m.id !== undefined) window.last = m; });
  return await new Promise((ok, no) => { r.addEventListener('message', ({ data: m }) => { if (m.type === 'ready') ok(m); if (m.type === 'error' && m.id === undefined) no(new Error(m.message)); }); r.postMessage({ type: 'load' }); }); }'''
READ = '''async words => { const t = performance.now(); window.last = null; const read = await ai.read([ai.wordsSource(words)], door); return { read, lines: last?.lines ?? '', seconds: (performance.now() - t) / 1000 }; }'''
texts = [json.loads(l) for l in a.texts.read_text(encoding='utf8').splitlines()]; out = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu'])
    try:
        pg = b.new_page(); pg.set_default_timeout(300000); pg.goto(a.url + 'blank.html'); print('ready', pg.evaluate(LOAD), flush=True)
        for x in texts: out.append({'id': x['id'], **pg.evaluate(READ, x['text'])}); a.out.write_text('\n'.join(json.dumps(r, ensure_ascii=False) for r in out) + '\n', encoding='utf8', newline='\n')
        print('texts', len(out), 'read by the model', sum(r['read']['by'] == 'browser' for r in out), 'median', round(st.median(r['seconds'] for r in out), 1), 's')
    finally: b.close()
