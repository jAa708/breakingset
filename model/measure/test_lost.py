"""The graphics card goes away in the middle: kills the graphics process of our own headless Chrome (found by its parent) and asks for a reading. usage: test_lost.py"""
import subprocess, time, uuid
from playwright.sync_api import sync_playwright
PS = lambda c: subprocess.run(['powershell', '-NoProfile', '-Command', c], capture_output=True, text=True).stdout.split()
with sync_playwright() as p:
    mark = 'stress-lost-' + uuid.uuid4().hex                                   # other sessions also have headless browsers: ours is known by this mark
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--enable-unsafe-webgpu', '--force_high_performance_gpu', '--' + mark])
    try:
        pg = b.new_page(); pg.goto('http://127.0.0.1:8942/'); pg.wait_for_function('!document.getElementById("get").disabled'); pg.click('#get'); pg.wait_for_function('!document.getElementById("go").disabled', timeout=120000); print('loaded:', pg.inner_text('#state'))
        read = lambda: (pg.evaluate('log.length = 0'), pg.click('#go'), pg.wait_for_function('log.some(m=>m.type==="draft"||m.type==="error")', timeout=120000), pg.evaluate('log.map(m=>[m.type,m.code||"",m.tokens||0,(m.lines||"").length,m.seconds||0,(m.message||"").slice(0,160)])'))[3]
        a = read(); print('before:', a)
        gpu = PS("$b = Get-CimInstance Win32_Process -Filter \"name='chrome.exe'\" | Where-Object { $_.CommandLine -match '%s' -and $_.CommandLine -notmatch '--type=' }; if (@($b).Count -eq 1) { Get-CimInstance Win32_Process -Filter \"name='chrome.exe'\" | Where-Object { $_.ParentProcessId -eq $b.ProcessId -and $_.CommandLine -match '--type=gpu-process' } | ForEach-Object { $_.ProcessId } }" % mark)
        assert len(gpu) == 1, f'expected one graphics process of ours, found {gpu}'; subprocess.run(['taskkill', '/F', '/PID', gpu[0]], capture_output=True); time.sleep(3)
        t = time.time(); c = read(); print('after losing the card:', c, round(time.time() - t, 1), 's in all'); print('same answer as before:', c[-1][3] == a[-1][3] and c[-1][2] == a[-1][2])
        print('and the next one:', read())
    finally: b.close()
