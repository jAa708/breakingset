"""How long it takes on a computer four times slower. python -X utf8 web/tests/slow.py [times slower]"""
import sys

from browser import page

with page('1440', 'http://127.0.0.1:8131/somefolder/') as t:
    t.context.new_cdp_session(t).send('Emulation.setCPUThrottlingRate', {'rate': float(sys.argv[1] if len(sys.argv) > 1 else 4)})
    t.click('#go'); t.wait_for_function("app.state==='done' && app.result.plans", timeout=120000)
    t.click('#t4'); t.wait_for_timeout(300)
    slow = t.evaluate("()=>{const o=[],s=document.getElementById('slider');for(let v=0;v<=1000;v+=50){s.value=v;const a=performance.now();s.dispatchEvent(new Event('input'));o.push(Math.round(performance.now()-a))}return o}")
    print('page thread slowed; workers at full speed:', t.evaluate('app.ms'), 'slider ms', slow)
