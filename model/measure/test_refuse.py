"""What a visitor sees where it cannot run: the conditions are faked at the door of the worker. usage: test_refuse.py [URL]"""
import sys; from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8942/'; G = 'const R=navigator.gpu&&navigator.gpu.requestAdapter.bind(navigator.gpu);'
FAKE = {'no-webgpu': "Object.defineProperty(navigator,'gpu',{value:undefined});", 'no-adapter': "navigator.gpu.requestAdapter=async()=>null;", 'no-f16': G + "navigator.gpu.requestAdapter=async o=>{const a=await R(o);return {info:a.info,limits:a.limits,features:new Set()}};",
        'small-gpu': G + "navigator.gpu.requestAdapter=async o=>{const a=await R(o);return {info:a.info,limits:{maxBufferSize:6e7,maxStorageBufferBindingSize:6e7},features:a.features}};", 'small-device': "Object.defineProperty(navigator,'deviceMemory',{value:2});"}; ok = True
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio'])
    for code, js in FAKE.items():
        c = b.new_context(); pg = c.new_page(); asked = []; c.on('request', lambda r: asked.append(r.url) if '/files/' in r.url else None)
        def door(route): r = route.fetch(); route.fulfill(response=r, body=r.text().replace("import { bring", js + "\nimport { bring", 1))
        c.route('**/src/reader-worker.js', door); pg.goto(U); pg.wait_for_function('log.some(m => m.type === "check")'); m = pg.evaluate('log.find(m => m.type === "check")'); good = m.get('code') == code and pg.is_hidden('#get') and not asked; ok &= good; print('ok  ' if good else 'FAIL', code, '|', pg.inner_text('#state')); c.close()
    b.close()
raise SystemExit(not ok)
