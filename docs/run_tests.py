"""Runs every test and command that the README names, one after another, and writes how each one ended in docs/tests.txt. About four minutes, and two more with --page.

    python -X utf8 docs/run_tests.py [--page]       --page adds the tests of the page, which need Playwright and Google Chrome

The figures of the README about tests are read from docs/tests.txt by docs/check_claims.py. Exit 1 if anything failed.
"""
import datetime
import glob
import os
import pathlib
import re
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
PY = [sys.executable, '-X', 'utf8']
CROSS = 'engine/tests/cross'
files = lambda pattern: sorted(glob.glob(pattern, root_dir=ROOT))

STEPS = [
    ('page built', ['node', 'web/build.ts'], '.'), ('example', ['node', 'core/tools/try.ts', 'data/examples/transport.json'], '.'),
    *[(f'random companies, seed {s}', ['node', 'engine/cli.ts', '--random', '500', s], '.') for s in '789'], *[(f'random searches, seed {s}', ['node', 'engine/cli.ts', '--random-stress', '6', s], '.') for s in '789'],
    ('engine', ['node', '--test', *files('engine/tests/*.test.ts')], '.'), ('core', ['node', '--test', *files('core/tests/*.test.ts')], '.'),
    ('ai', ['node', '--test', *files('ai/tests/*.test.ts')], '.'), ('api', ['node', '--test', *files('api/tests/*.test.ts')], '.'),
    ('engine-check', [*PY, '-m', 'unittest', 'discover', '-s', 'tests', '-t', '.'], 'engine-check'),
    *[(f'two engines, seed {s}', [*PY, 'cli.py', '--compare', f'../{CROSS}/ts_{s}.json'], 'engine-check') for s in '789'], *[(f'two engines, searches, seed {s}', [*PY, 'cli.py', '--compare-stress', f'../{CROSS}/ts_stress_{s}.json'], 'engine-check') for s in '789'],
    ('exam, seal', [*PY, 'exam/check.py'], 'evidence/reader-exam'), ('exam, the reader', [*PY, 'exam/grade.py', '--out', 'answers/ours'], 'evidence/reader-exam'), ('exam, the model alone', [*PY, 'exam/grade.py', '--out', 'answers/direct'], 'evidence/reader-exam'),
]


def said(text):
    """The line that says how it ended, whatever the program."""
    if m := re.search(r'tests (\d+)[\s\S]*?pass (\d+)[\s\S]*?fail (\d+)', text): return f'{m[1]} tests, {m[2]} pass, {m[3]} fail'
    if m := re.search(r'Ran (\d+) tests[\s\S]*?(OK|FAILED.*)', text): return f'{m[1]} tests, {m[2]}'
    if m := re.search(r'cases: (\d+) +\(broke in the other engine: (\d+)\)\s+largest relative difference: (\S+)[\s\S]*?differ by more than 1e-06: (\d+)', text): return f'{m[1]} cases, {m[2]} ran out, largest difference {m[3]}, {m[4]} over 1e-06'
    if m := re.search(r'right (\S+) (\S+%)[\s\S]*?wrong (\S+) (\S+%)', text): return f'right {m[1]} {m[2]}, wrong {m[3]} {m[4]}'
    if m := re.search(r'\d+ cases without errors.*', text): return m[0]
    if (ok := len(re.findall(r'(?m)^ok ', text))): return f'{ok} tests, {len(re.findall(r"(?m)^FAIL ", text))} fail'
    if m := re.search(r'=== .* of \d+ · needs \d+', text): return m[0]
    return ''


def main():
    os.makedirs(ROOT / CROSS, exist_ok=True)
    commit = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip() or 'without git'
    lines, failed = [f'Written by docs/run_tests.py on {datetime.date.today()}, commit {commit}. Node {subprocess.run(["node", "--version"], capture_output=True, text=True).stdout.strip()}, Python {sys.version.split()[0]}.'], 0

    def step(name, command, folder):
        nonlocal failed
        t0 = time.time(); run = subprocess.run(command, cwd=ROOT / folder, capture_output=True, text=True, encoding='utf8', errors='replace')
        failed += run.returncode != 0
        lines.append(f'{"ok  " if run.returncode == 0 else "FAIL"}  {name}: {said(run.stdout + run.stderr) or "done"}  ({time.time() - t0:.0f} s)'); print(lines[-1], flush=True)
        if run.returncode: print((run.stdout + run.stderr)[-1500:])
    for s in STEPS: step(*s)
    if '--page' in sys.argv:
        server = subprocess.Popen(['node', 'web/serve.ts', '8131', 'somefolder'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try: time.sleep(2); step('page', [*PY, 'web/tests/test_page.py'], '.')
        finally: server.terminate()
    (ROOT / 'docs' / 'tests.txt').write_text('\n'.join(lines) + '\n', encoding='utf8', newline='\n')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
