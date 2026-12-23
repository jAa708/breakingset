"""Reads the README, docs/ and any other folder of texts and checks three things: no word that CLAIMS.md forbids, no figure without a proof, no broken
relative link. The proof of a figure is a piece of another file, or of the first example run again now; the script opens it and looks.

    python -X utf8 docs/check_claims.py [folder ...]          exit 1 if anything is missing
    python -X utf8 docs/check_claims.py --all [folder ...]    also prints every figure with its proof

Needs Node for the example. Standard library only. docs/SOURCES.md is not read figure by figure: it is written from data/, and the check is that it is up to date.
"""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[1:] if a != '--all']
TEXTS = [ROOT / 'README.md', *sorted(p for p in (ROOT / 'docs').glob('*.md') if p.name != 'SOURCES.md'), *[p for a in args for p in sorted(pathlib.Path(a).glob('*.md'))]]

# ---------------------------------------------------------------- where the proofs are
FILES = {
    'RESULTS': 'evidence/failures/resultados.md', 'NOTES': 'evidence/failures/notas.md', 'CASES': 'evidence/failures/casos.json', 'MOTOR': 'evidence/failures/scripts/motor.py',
    'EXAM': 'evidence/reader-exam/RESULTS.md', 'OURS': 'evidence/reader-exam/grade_ours.txt', 'DIRECT': 'evidence/reader-exam/grade_direct.txt', 'SEAL': 'evidence/reader-exam/exam/check.py',
    'CLAIMS': 'CLAIMS.md', 'SPEC': 'ENGINE_SPEC.md', 'ENGINE': 'engine/tests/results.md', 'DATA': 'data/README.md', 'SOURCES': 'docs/SOURCES.md', 'SANITY': 'core/SANITY.md',
    'SETS': 'core/src/sets.ts', 'PLANS': 'core/src/plans.ts', 'SALES': 'core/src/sales.ts', 'EXAMPLE': 'data/examples/transport.json', 'TESTS': 'docs/tests.txt', 'INTERVIEW': 'AI_SPEC.md', 'AI': 'ai/README.md',
    'PAGE': 'web/tests/test_page.py', 'WEB': 'web/index.html', 'SALESTEST': 'evidence/sales/resultados.md',
}
EXAMPLE = '''
import { readFileSync } from 'node:fs'
import { loadSales, runNow } from './core/src/index.ts'
const j = JSON.parse(readFileSync('data/examples/transport.json', 'utf8'))
const r = runNow(j.company, j.context, { sales: loadSales(readFileSync('data/sales/library.json', 'utf8')), focus: j.about.focus })
const b = r.blows, p = r.plans, m = b.sets[b.main], first = p.plans[p.first_step.plan], safe = p.plans[p.no_pair], n = b.alone.length
const need = r.why.need.map(x => Math.round(x * 100)).join(' ')
console.log([`through ${r.years.got_through} of ${r.years.n}, ${r.years.of_100} of 100`, `needed ${b.needed}`, `alone ${n}`, `breaks alone ${b.alone.filter(a => a.breaks).length}`, `pairs ${n * (n - 1) / 2}`, `sets ${b.sets.length}`,
  `tested ${b.tested.single} ${b.tested.pairs}, ${b.tested.pairs / (n * (n - 1) / 2)} each`, `main ${m.text} ${m.once_in}`, ...m.story.map(s => `story ${s.date} ${s.text}`),
  `first ${first.price} through ${first.got_through}, ${first.of_100} of 100, pairs ${first.pairs_left.length}, needs ${first.needed}: ${first.items.map(i => i.what).join('; ')}`,
  `safe ${safe.price} through ${safe.got_through}, ${safe.of_100} of 100, pairs ${safe.pairs_left.length}, needs ${safe.needed}: ${safe.items.map(i => i.what).join('; ')}`, `why ${need}`,
  `owes ${Math.round(first.owes_after)}`, `only ${m.only.map(o => Math.round(o.lowest)).join(' ')}`].join('\\n'))
'''


def load():
    out = {}
    for key, name in FILES.items():
        path = ROOT / name
        out[key] = path.read_text(encoding='utf8') if path.exists() else ''
    run = subprocess.run(['node', '--input-type=module', '-e', EXAMPLE], cwd=ROOT, capture_output=True, text=True, encoding='utf8')
    if run.returncode: sys.exit('The example does not run:\n' + run.stderr[-1500:])
    out['RUN'] = run.stdout
    return out


# ---------------------------------------------------------------- figures and their proofs
# (piece of the text, proof). The proof is «FILE: regular expression». PART = it counts parts of the text or of the program and is explained there.
CLAIMS = json.loads((ROOT / 'docs' / 'claims.json').read_text(encoding='utf8')) if (ROOT / 'docs' / 'claims.json').exists() else []

NUMBER_WORD = r'\b(?:three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|half|quarter|tenth)(?:-(?:one|two|three|four|five|six|seven|eight|nine|month|minute))?s?\b'
FIGURE = re.compile(r'[€$£]?\d+(?:,\d{3})*(?:\.\d+)?(?:e-?\d+)?%?|' + NUMBER_WORD, re.I)

# ---------------------------------------------------------------- words that CLAIMS.md forbids
FORBIDDEN = [
    r'first (?:ever|stress test|tool|one) (?:for|to|that)', r'the only (?:tool|one|product|stress)', r'only banks', r'\binvented (?:the )?(?:reverse|stress)', r'what breaks first',
    r'predicts? (?:bankruptc|failure|which)', r'(?:chance|risk|probability|likelihood|odds) (?:of|that) (?:failing|failure|going bankrupt|bankruptcy|it fails|you fail|the company)', r'\bguarante\w*', r'\bapproved by\b', r'\bendorsed\b',
    r'125 of 125', r'100 ?% (?:right|accurate)', r'\bvalidated\b', r'\baccurate\b',
    r'(?:year|years|company|companies) (?:that )?(?:dies?|died)\b', r'simulated years? (?:that )?(?:fails?|failed|goes? bankrupt)',
    r'\bseamless\w*', r'\bleverag\w*', r'\bempower\w*', r'\bcutting[- ]edge\b', r'\brevolution\w*', r'\bunlock\w*', r'\brobust\b', r'\bgame[- ]chang\w*', r'\bstate[- ]of[- ]the[- ]art\b', r'\bdelve\b', r'\bpowerful\b', '—',
]
# Said to deny it: these sentences are the ones that CLAIMS.md asks for.
DENIED = [r'does not predict bankruptcy', r'nobody goes bankrupt in it', r'Turn simulated years into the chance of going bankrupt', r'never gives a percentage of failing', r'not a forecast of bankruptcy']


def clean(text):
    """The words that a reader reads: without code, addresses, pictures' paths, comments and the numbers of lists and headings. Same length, so that places stay."""
    blank = lambda m: re.sub(r'[^\n]', ' ', m.group(0))
    for pattern in (r'```.*?```', r'`: «[^»\n]*»', r'`[^`\n]*`', r'<!--.*?-->', r'\]\([^)\s]*\)', r'https?://\S+', r'\{\{\w+\}\}'): text = re.sub(pattern, blank, text, flags=re.S)
    return re.sub(r'(?m)^(#+ +|\s*)\d+\.(?= )', blank, text)


def main():
    proofs, bad, shown, total = load(), [], [], 0
    dead = []
    compiled = []
    for piece, proof in CLAIMS:
        ok, where = True, proof
        if not proof.startswith('PART'):
            key, pattern = proof.split(': ', 1)
            if key == 'MORE THAN':                                                # so many tests in docs/tests.txt
                count = sum(int(n) for n in re.findall(r'(?m)^ok .*?: (\d+) tests', proofs['TESTS'])); ok = count > int(pattern); where = f'docs/tests.txt: {count} tests in all'
            else:
                ok = re.search(pattern, proofs[key], re.S) is not None; where = (FILES.get(key) or 'the example, run now') + ': ' + pattern
        if not ok: dead.append((piece, where))
        compiled.append((re.compile(piece, re.S), where, ok, [0]))
    for path in TEXTS:
        raw = path.read_text(encoding='utf8'); text = clean(raw); name = path.name
        covered = []
        for pattern, where, ok, used in compiled:
            for m in pattern.finditer(text): covered.append((m.start(), m.end(), where, ok)); used[0] += 1
        for m in FIGURE.finditer(text):
            total += 1
            hit = next((c for c in covered if c[0] <= m.start() and m.end() <= c[1]), None)
            line = raw.count('\n', 0, m.start()) + 1; around = ' '.join(raw[max(0, m.start() - 45):m.end() + 45].split())
            if hit is None: bad.append(f'{name}:{line}  no proof for «{m.group(0)}»: …{around}…')
            elif not hit[3]: bad.append(f'{name}:{line}  the proof does not hold for «{m.group(0)}»: {hit[2]}')
            else: shown.append((name, line, m.group(0), hit[2]))
        for pattern in FORBIDDEN:
            for m in re.finditer(pattern, text, re.I):
                around = ' '.join(text[max(0, m.start() - 60):m.end() + 60].split())
                if not any(d.start() <= m.start() < d.end() for q in DENIED for d in re.finditer(q, text, re.I)): bad.append(f'{name}:{raw.count(chr(10), 0, m.start()) + 1}  forbidden «{m.group(0)}»: …{around}…')
        for m in re.finditer(r'\]\(([^)\s]+)\)', raw):
            link = m.group(1)
            if re.match(r'https?://|\{\{|mailto:', link): continue
            file, _, mark = link.partition('#'); target = (path.parent / file) if file else path
            if not target.exists(): bad.append(f'{name}: the link {link} leads nowhere')
            elif mark:
                heads = {re.sub(r'[^\w\- ]', '', h.lower()).strip().replace(' ', '-') for h in re.findall(r'(?m)^#+ +(.*)$', target.read_text(encoding='utf8'))}
                if mark not in heads: bad.append(f'{name}: no heading for {link}')
    readme = (ROOT / 'README.md').read_text(encoding='utf8')                       # the number of tests beside each command
    for command, name in (('engine/tests/', 'engine'), ('core/tests/', 'core'), ('ai/tests/', 'ai'), ('api/tests/', 'api'), ('unittest', 'engine-check')):
        beside, ran = re.search(rf'(?m)^.*{command}.*# (\d+)', readme), re.search(rf'(?m)^ok +{name}: (\d+) tests', proofs['TESTS'])
        if not beside or not ran or beside[1] != ran[1]: bad.append(f'README.md: tests of {name}: it says {beside and beside[1]}, docs/tests.txt says {ran and ran[1]}')
    responsible = (ROOT / 'docs' / 'RESPONSIBLE_USE.md').read_text(encoding='utf8')
    quoted = re.findall(r'`([\w/.]+\.(?:ts|py))`: «([^»]+)»', responsible)
    for file, test in quoted:
        if test not in (ROOT / file).read_text(encoding='utf8'): bad.append(f'RESPONSIBLE_USE.md: {file} has no test «{test}»')
    fresh = subprocess.run([sys.executable, '-X', 'utf8', str(ROOT / 'docs' / 'build_sources.py'), '--check'], capture_output=True, text=True, encoding='utf8')
    if fresh.returncode: bad.append(fresh.stdout.strip())
    if '--all' in sys.argv:
        for name, line, figure, where in shown: print(f'{name}:{line}\t{figure}\t{where}')
    idle = [p.pattern for p, _, _, used in compiled if not used[0]]
    if idle: print(f'{len(idle)} claims of docs/claims.json are not used in these texts' + ('' if '--all' not in sys.argv else ': ' + ' | '.join(idle)))
    for b in bad: print('!!', b)
    print(f'{len(TEXTS)} texts, {total} figures, {len(shown)} with proof, {total - len(shown)} without. {len(quoted)} tests quoted and found. {len(bad)} problems.')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
