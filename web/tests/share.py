"""Makes web/share.png (1200x630, what a shared link shows), web/icon-180.png and web/favicon.ico from the page itself. Run it when the first example or its result changes:

    node web/build.ts && node web/serve.ts 8131 somefolder
    python -X utf8 web/tests/share.py
"""
import io
import os
import pathlib

from PIL import Image

from browser import page

WEB = pathlib.Path(__file__).resolve().parent.parent
URL = os.environ.get('PAGE', 'http://127.0.0.1:8131/somefolder/')
# only the readings and the chart, larger, with the name of what it is
LOOK = """
:root { --head: 214px !important; --side: 40px !important; }
.side, .panel, .whose, .tools, .steps, footer, .do, .note, .again { display: none !important; } .dial.second small { left: auto !important; right: -40px; }
body { grid-template-rows: 62px minmax(0, 1fr) !important; }
.bar { grid-template-columns: 1fr !important; border: 0 !important; } .bar h1 { font-size: 24px !important; line-height: 74px !important; padding-left: 40px !important; } .bar h1 span { display: inline !important; margin-left: 10px !important; }
main { grid-template-columns: 1fr !important; } .readout { grid-column: 1 !important; padding: 0 40px !important; justify-content: space-between; } .scope { grid-column: 1 !important; margin: 0 40px 34px !important; }
.dials { width: calc(100% - 56px); justify-content: space-between; } .dial { font-size: 42px !important; gap: 16px !important; } .dial .n { font-size: 214px !important; } .dial.second .n { font-size: 176px !important; } .dial small { font-size: 19px !important; line-height: 1.5 !important; }
"""
with page('1440', None, scale=1) as t:
    t.set_viewport_size({'width': 1200, 'height': 630}); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.add_style_tag(content=LOOK); t.evaluate("dispatchEvent(new Event('resize'))"); t.wait_for_timeout(300)
    t.click('#go', force=True) if t.is_visible('#go') else t.evaluate('()=>app.start()'); t.wait_for_function("app.state==='done'&&app.result.range&&app.result.blows", timeout=60000); t.mouse.move(2, 2); t.wait_for_timeout(900)
    t.screenshot(path=str(WEB / 'share.png')); print(t.inner_text('#dials').split('\n'), t.problems)
    # the icons: the drawing of icon.svg, at the sizes that ask for a picture
    t.set_viewport_size({'width': 512, 'height': 512}); t.set_content('<style>*{margin:0}svg{width:512px;height:512px;display:block}</style>' + (WEB / 'icon.svg').read_text(encoding='utf8')); big = Image.open(io.BytesIO(t.screenshot())).convert('RGB')
big.resize((180, 180), Image.LANCZOS).save(WEB / 'icon-180.png'); big.resize((256, 256), Image.LANCZOS).save(WEB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
share = Image.open(WEB / 'share.png').convert('RGB'); share.quantize(200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(WEB / 'share.png', optimize=True); print(share.size, (WEB / 'share.png').stat().st_size // 1000, 'kB')
