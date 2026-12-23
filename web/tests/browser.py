"""One Chrome at a time, headless and muted, with its own temporary profile."""
import contextlib
import shutil
import tempfile

from playwright.sync_api import sync_playwright

CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
SIZES = {'1366': (1366, 768), '1440': (1440, 900), '1920': (1920, 1080), 'phone': (390, 844), 'tablet': (768, 1024)}
URL = 'http://127.0.0.1:8130/'


@contextlib.contextmanager
def page(size='1440', url=URL, scale=None, **more):
    width, height = SIZES[size]
    touch = size in ('phone', 'tablet')
    profile = tempfile.mkdtemp(prefix='stress_web_')
    with sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            profile, executable_path=CHROME, headless=True, args=['--mute-audio'], viewport={'width': width, 'height': height},
            device_scale_factor=scale or (2 if size == 'phone' else 1), has_touch=touch, is_mobile=touch, **more)
        tab = context.pages[0] if context.pages else context.new_page()
        tab.problems = []
        tab.on('console', lambda m: tab.problems.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        tab.on('pageerror', lambda e: tab.problems.append(f'page: {e}'))
        tab.on('requestfailed', lambda r: tab.problems.append(f'request: {r.url} {r.failure}'))
        try:
            if url:
                tab.goto(url)
                tab.wait_for_function('window.app && window.app.ready', timeout=20000)
            yield tab
        finally:
            context.close()
    shutil.rmtree(profile, ignore_errors=True)
