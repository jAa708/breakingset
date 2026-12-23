"""Memory of our own headless Chrome (its processes only) step by step, as a visitor (no flags). usage: memory.py [--url http://127.0.0.1:8942/] [--strong]"""
import argparse, subprocess, threading, time, uuid; from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--url', default='http://127.0.0.1:8942/'); a.add_argument('--strong', action='store_true'); a = a.parse_args(); mark = 'reader-memory-' + uuid.uuid4().hex; top = [0]; go = True
PS = '''$b=(Get-CimInstance Win32_Process -Filter "name='chrome.exe'" | Where-Object { $_.CommandLine -match '%s' -and $_.CommandLine -notmatch '--type=' }).ProcessId; if ($b) { [math]::Round((Get-CimInstance Win32_Process -Filter "name='chrome.exe'" | Where-Object { $_.ParentProcessId -eq $b -or $_.ProcessId -eq $b } | Measure-Object PrivatePageCount -Sum).Sum/1MB) }''' % mark
def now(): v = subprocess.run(['powershell', '-NoProfile', '-Command', PS], capture_output=True, text=True).stdout.strip(); return int(v) if v.isdigit() else 0
def watch():
    while go: top[0] = max(top[0], now())
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--' + mark, *(['--enable-unsafe-webgpu', '--force_high_performance_gpu'] if a.strong else [])])
    try:
        pg = b.new_page(); pg.set_default_timeout(240000); pg.goto(a.url); pg.wait_for_function('!document.getElementById("get").disabled'); print('page open, nothing loaded', now(), 'MB'); threading.Thread(target=watch, daemon=True).start()
        pg.click('#get'); pg.wait_for_function('log.some(m => m.type === "ready")'); time.sleep(2); print('ready', now(), 'MB; most so far', top[0], 'MB')
        pg.click('#go'); pg.wait_for_function('log.some(m => m.type === "draft")'); time.sleep(8); print('after one reading', now(), 'MB; most so far', top[0], 'MB'); pg.click('#free'); pg.wait_for_function('log.some(m => m.type === "freed")'); time.sleep(4); print('after freeing', now(), 'MB')
    finally: go = False; b.close()
