"""One Chrome at a time, headless and muted, with its own temporary profile."""
import contextlib
import ctypes
import os
import pathlib
import shutil
import tempfile
import time

from playwright.sync_api import sync_playwright

CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
SIZES = {'1366': (1366, 768), '1440': (1440, 900), '1920': (1920, 1080), 'phone': (390, 844), 'tablet': (768, 1024)}
URL = 'http://127.0.0.1:8130/'


LOCK = pathlib.Path(tempfile.gettempdir()) / 'stress_web_browser.lock'


def alive(pid):
    if not pid.strip().isdigit(): return False
    handle = ctypes.windll.kernel32.OpenProcess(0x1000, False, int(pid))
    if not handle: return False
    code = ctypes.c_ulong(); ctypes.windll.kernel32.GetExitCodeProcess(handle, ctypes.byref(code)); ctypes.windll.kernel32.CloseHandle(handle)
    return code.value == 259


@contextlib.contextmanager
def alone():
    """One browser at a time, also between two programs. A lock of a program that is not running any more was left by one that was cut."""
    while True:
        try:
            f = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.write(f, str(os.getpid()).encode()); os.close(f); break
        except FileExistsError:
            try:
                if not alive(LOCK.read_text()): LOCK.unlink()
            except (FileNotFoundError, PermissionError): pass
            time.sleep(.1)
    try: yield
    finally: LOCK.unlink(missing_ok=True)


@contextlib.contextmanager
def page(size='1440', url=URL, scale=None, flags=(), **more):
    width, height = SIZES[size]
    touch = size in ('phone', 'tablet')
    profile = tempfile.mkdtemp(prefix='stress_web_')
    with alone(), sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            profile, executable_path=CHROME, headless=True, args=['--mute-audio', *flags], viewport={'width': width, 'height': height},
            device_scale_factor=scale or (2 if size == 'phone' else 1), has_touch=touch, is_mobile=touch, **more)
        tab = context.pages[0] if context.pages else context.new_page()
        tab.problems = []
        # a test server has no files of the reader: the page asks once whether they are there, and Chrome writes down the answer «no»
        tab.on('console', lambda m: tab.problems.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') and not (m.location or {}).get('url', '').endswith('/breakingset-reader/config.json.gz') else None)
        tab.on('pageerror', lambda e: tab.problems.append(f'page: {e} {(e.stack or "")[:400]}'))
        tab.on('requestfailed', lambda r: tab.problems.append(f'request: {r.url} {r.failure}'))
        try:
            if url:
                tab.goto(url)
                tab.wait_for_function('window.app && window.app.ready', timeout=20000)
            yield tab
        finally:
            context.close()
    shutil.rmtree(profile, ignore_errors=True)
