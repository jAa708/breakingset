"""The three sentences of the baker, live: the small model reads them in Chrome by the path of the page (reader.js -> browserModel -> ai.read -> after.js). None may end as a supplier.
usage: live.py [--url http://127.0.0.1:8942/] [--out live.json]"""
import argparse, json, pathlib; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--url', default='http://127.0.0.1:8942/'); a.add_argument('--out', type=pathlib.Path); a = a.parse_args(); bad = 0; out = []
SAID = ['Una cadena de cafeterías me compra la tercera parte, el 33%', 'Una cadena de cafés me compra el 33% y me paga tarde', 'Le vendo el 33% a una cadena de cafeterías']
AROUND = 'Tengo una panadería en Cali y vendo unos 18.000 al mes. {}. Los demás me pagan de contado. En harina, mantequilla y lo demás se me van 7.400 al mes.'
LOAD = '''async () => { const [{ Reader }, ai, after] = await Promise.all([import('/src/reader.js'), import('/ai/index.js'), import('/src/after.js')]); const r = window.r = new Reader({ files: new URL('/files/', location.href).href }); Object.assign(window, { ai, after, door: ai.browserModel(r) });
  return await new Promise((ok, no) => { r.addEventListener('message', ({ data: m }) => { if (m.type === 'ready') ok(m.gpu); if (m.type === 'error' && m.id === undefined) no(new Error(m.message)); }); r.postMessage({ type: 'load' }); }); }'''
READ = '''async w => { const read = await ai.read([ai.wordsSource(w)], door), x = after.afterReading(read, w), names = d => Object.fromEntries(['customers', 'suppliers', 'channels'].map(l => [l, d[l].map(c => c.name)])); return { by: read.by, model: names(read.draft), page: names(x.read.draft), sides: x.sides, left: x.left.map(l => [l.figure, l.hint, l.name, l.same]), small: x.read.draft.small_customers ?? null }; }'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu'])
    try:
        pg = b.new_page(); pg.set_default_timeout(150000); pg.goto(a.url + 'blank.html'); print('card', pg.evaluate(LOAD), flush=True)
        for alone in (False, True):
            for s in SAID:
                w = s + '.' if alone else AROUND.format(s); r = pg.evaluate(READ, w); caf = lambda names: any('caf' in n.lower() for n in names); lines = [v for k, v in r['sides'].items() if 'caf' in r['page'][k.split('.')[0]][int(k.split('.')[1])].lower()]
                good = r['by'] == 'browser' and not caf(r['page']['suppliers']) and (any(v['said'] == 'buys' for v in lines) if lines else any(x[1] == 'customer' for x in r['left'])); bad += not good; out.append({'words': w, 'good': good, **r})
                print('  ok ' if good else 'FAIL', 'alone  ' if alone else 'in text', f'«{s}»', '| the model:', next((k for k in r['model'] if caf(r['model'][k])), 'nothing'), '| now:', json.dumps(lines or r['left'], ensure_ascii=False), '| the others pay in', (r['small'] or {}).get('pays_in', {}).get('v'), flush=True)
    finally: b.close()
if a.out: a.out.write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in out) + '\n', encoding='utf8', newline='\n')
print('ALL FINE' if not bad else f'{bad} FAILED'); raise SystemExit(bool(bad))
