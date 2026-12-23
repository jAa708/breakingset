"""How long the page takes for somebody who opens it for the first time, with the memory of the browser empty and the page inside a folder (https://name.github.io/breakingset/).

    python -X utf8 web/tests/slow.py [folder of the page]            default: web/dist

Four cases: this computer as it is; a line of 4G; a processor four times slower; both. The line is made by web/serve.ts, so it also counts for the workers.
The processor: the page's own thread slowed four times by Chrome, and the whole browser, with its three workers, kept in two of the threads of this computer.
In every case the button is pressed the moment it can be, which is the worst case: the sales are still on their way.
"""
import ctypes
import os
import pathlib
import subprocess
import sys
import time

from browser import page

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'web' / 'dist')
PORT = 8137
LINES = {'as it is': (0, 0), '4G, 9 Mbit/s': (9000, 60), 'slow 4G, 1.6 Mbit/s': (1600, 150)}
CASES = [('as it is', 1), ('4G, 9 Mbit/s', 1), ('slow 4G, 1.6 Mbit/s', 1), ('as it is', 4), ('4G, 9 Mbit/s', 4)]
kernel = ctypes.WinDLL('kernel32'); kernel.GetCurrentProcess.restype = ctypes.c_void_p; kernel.SetProcessAffinityMask.argtypes = [ctypes.c_void_p, ctypes.c_size_t]


def keep(threads):
    """This program and every program it starts from now on, in so many threads. 0: all of them."""
    n = os.cpu_count(); kernel.SetProcessAffinityMask(kernel.GetCurrentProcess(), (1 << (threads or n)) - 1)


for line, slower in CASES:
    kbps, delay = LINES[line]; keep(0)
    server = subprocess.Popen(['node', 'web/serve.ts', str(PORT), 'breakingset'], cwd=ROOT, env={**os.environ, 'DIST': DIST, 'KBPS': str(kbps), 'DELAY': str(delay)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    try:
        if slower > 1: keep(2)
        with page('1440', None) as t:
            if slower > 1: t.context.new_cdp_session(t).send('Emulation.setCPUThrottlingRate', {'rate': slower})
            t.goto(f'http://127.0.0.1:{PORT}/breakingset/', wait_until='commit')
            t.wait_for_function('window.app&&app.ready', timeout=90000)
            ready = {'ready': t.evaluate("()=>{const now=performance.now();document.getElementById('go').click();return now}")}
            t.wait_for_timeout(450); waiting = t.evaluate('app.scope.waiting'); (t.wait_for_timeout(300), t.screenshot(path=str(ROOT / 'web/shots/other/slow_line.png'))) if waiting is not None and kbps == 1600 else None
            t.wait_for_function('app.result.years', timeout=120000); t.wait_for_function("app.state==='done'&&app.result.plans?.final&&app.result.why", timeout=300000); t.wait_for_function('app.ms.whole', timeout=60000); ms = t.evaluate('app.ms'); ready['paint'] = t.evaluate("performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1000")
            s = lambda v: f'{v / 1000:5.1f} s'
            print(f"{line:20s} processor /{slower}: first paint {s(ready['paint'])} | normal year drawn and button ready {s(ready['ready'])} | pressed at once: first years {s(ms['first'])}, number {s(ms['years'])}, blows {s(ms['blows_soon'])}, every pair {s(ms['blows'])}, plans {s(ms['plans_soon'])}, whole result {s(ms['whole'])} | {'' if waiting is None else 'it says that the sales are on their way'} {t.problems or ''}", flush=True)
    finally: server.terminate(); keep(0)
