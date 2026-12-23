"""What the visitor gets: text -> small model in Chrome -> browserModel() -> ai.read() (its own checks and the step after them) -> Draft, written as grade.py reads it.
usage: path.py --cases FOLDER --out FOLDER [--url http://127.0.0.1:8942/] [--log FILE]     The key is never opened here."""
import argparse, json, pathlib, statistics as st; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--cases', required=True, type=pathlib.Path); a.add_argument('--out', required=True, type=pathlib.Path); a.add_argument('--url', default='http://127.0.0.1:8942/'); a.add_argument('--log', type=pathlib.Path); a.add_argument('--flag', action='append', default=[]); a = a.parse_args()
a.out.mkdir(parents=True, exist_ok=True); cases = [json.loads(f.read_text(encoding='utf8')) for f in sorted(a.cases.glob('*.json'))]; log = []
START = '''async () => { const [{ Reader }, ai] = await Promise.all([import('/src/reader.js'), import('/ai/index.js')]); const r = window.reader = new Reader({ files: new URL('/files/', location.href).href }); window.ai = ai; window.restarts = 0; window.lines = {};
  r.addEventListener('message', ({ data: m }) => { if (m.type === 'restarted') restarts++; if (m.lines && m.id !== undefined) window.last = m; }); window.door = ai.browserModel(r);
  return await new Promise((ok, no) => { r.addEventListener('message', ({ data: m }) => { if (m.type === 'ready') ok(m); if (m.type === 'error' && m.id === undefined) no(new Error(m.message)); }); r.postMessage({ type: 'load' }); }); }'''
READ = '''async ([words, table]) => { const t = performance.now(), sources = [ai.wordsSource(words), ...(table ? [ai.tableSource('table.csv', table)] : [])]; window.last = null; const r = await ai.read(sources, door);
  return { draft: r.draft, by: r.by, calls: r.calls, refused: r.refused, conflicts: r.conflicts, mentioned: r.mentioned, doubts: r.doubts ?? null, orders: r.orders, lines: last?.lines ?? '', seconds: (performance.now() - t) / 1000 }; }'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu', *a.flag])
    try:
        pg = b.new_page(); pg.set_default_timeout(300000); pg.on('console', lambda m: print('[console]', m.text[:300]) if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else None); pg.goto(a.url + 'blank.html'); print('ready', pg.evaluate(START), flush=True)
        for c in cases:
            r = pg.evaluate(READ, [c['words'], c['table_csv']]); (a.out / f'{c["id"]}.json').write_text(json.dumps(r['draft'], ensure_ascii=False, indent=1), encoding='utf8'); log.append({'id': c['id'], **{k: v for k, v in r.items() if k != 'draft'}})
            if a.log: a.log.write_text('\n'.join(json.dumps(x, ensure_ascii=False) for x in log) + '\n', encoding='utf8')
        s = [x['seconds'] for x in log]; print(json.dumps({'cases': len(log), 'read_by_the_model': sum(x['by'] == 'browser' for x in log), 'seconds_median': round(st.median(s), 1), 'seconds_worst': round(max(s), 1), 'restarts': pg.evaluate('restarts')}))
    finally: b.close()
