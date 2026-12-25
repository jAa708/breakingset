"""Reads the README, docs/ and any other folder of texts and checks three things: no word that CLAIMS.md forbids, no figure without a proof, no broken
relative link. The proof of a figure is a piece of another file, or of the first two examples run again now; the script opens it and looks.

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
    'WEB': 'web/index.html', 'SALESTEST': 'evidence/sales/resultados.md', 'REAL': 'evidence/real-engine/RESULTS.md',
    'CHECK': 'engine-check/README.md', 'CORE_REVIEW': 'core/REVIEW.md', 'CLEANER': 'data/examples/cleaning.json',
    'REAL1': 'evidence/real-engine/RESULTS_FIRST_RUN.md', 'BROWSER': 'evidence/reader-exam/grade_browser.txt', 'SMALL': 'model/MODEL_CARD.md', 'CODE2': 'evidence/reviews/code-2.md', 'JUDGE': 'evidence/reviews/technical-judge.md', 'VISITORS': 'evidence/reviews/visitors.md', 'VISITORS2': 'evidence/reviews/visitors-2.md', 'LETTERS': 'ai/tests/letters.test.ts', 'WEBREV': 'web/REVIEW.md', 'AIREV': 'ai/REVIEW.md', 'LETTERCODE': 'core/src/run.ts', 'MODELRES': 'model/RESULTS.md', 'GROWTH': 'web/src/company.js', 'POLAND': 'evidence/private-companies/RESULTS.md', 'RULERS': 'evidence/private-companies/scripts/rulers.py', 'PLANPL': 'evidence/private-companies/PLAN.md', 'SAYPL': 'evidence/private-companies/for_page.json', 'REAL2': 'evidence/real-engine/RESULTS_SECOND_RUN.md', 'RECORDED': 'web/recorded.json', 'EXAMPLES': 'data/examples/README.md',
    'CAUSE': 'evidence/cause/RESULTS.md', 'CAUSECODE': 'ai/src/cause.ts', 'LIBPLAN': 'evidence/cause/library/PLAN.md', 'LOAN': 'ai/src/loan.ts', 'KEPT': 'evidence/cause/recorded.json', 'REALC': 'evidence/real-cases/RESULTS.md', 'KNOWN': 'evidence/real-cases/known.json', 'KNP': 'evidence/real-cases/knp/RESULTS.md', 'ATTACK': 'evidence/reviews/README.md', 'FINANCE': 'evidence/reviews/finance-director.md', 'STRANGER': 'evidence/reviews/stranger.md', 'PLAN': 'evidence/real-engine/REGISTRO.md',
}
EXAMPLE = '''
import { readFileSync } from 'node:fs'
import { dateOf, loadSales, planYears, portFromCore, runNow } from './core/src/index.ts'
import { adversary, causes, ownKey, toExtraBlows } from './ai/src/index.ts'
import { lettersFor } from './ai/src/letters.ts'
const sales = loadSales(readFileSync('data/sales/library.json', 'utf8')), levels = JSON.parse(readFileSync('data/protections.json', 'utf8')).protections.map((p) => p.levels.length)
console.log(`protections ${levels.length} levels ${Math.min(...levels)} to ${Math.max(...levels)}`)
for (const name of ['transport', 'cleaning']) {
  const j = JSON.parse(readFileSync(`data/examples/${name}.json`, 'utf8')), r = runNow(j.company, j.context, { sales, history: j.history, focus: j.about.focus ?? undefined })
  const r0 = r, b = r.blows, p = r.plans, m = b.sets[b.main], say = (...x) => console.log(x.join(' '))
  say(name, `through ${r.years.got_through} of ${r.years.n}, ${r.years.of_100} of 100, ${r.range.text}`); say(`no payday missed in ${r.years.all_paid}, ${Math.round(r.years.all_paid / r.years.n * 100)} of 100`)
  say('alone', b.alone.length); say('pairs out', b.pairs_out.length); say('tested', b.tested.single, b.tested.pairs); say('needed', b.needed); say('main', m.text)
  const h = m.hole.dates; say('first short', h.first_short?.date, Math.round(h.first_short?.missing), 'worst', h.worst?.date, Math.round(m.hole.deepest)); if (m.hole.waits) say('waits from', m.hole.waits.from_date, 'owner', Math.round(m.hole.waits.owner), 'tax owed', Math.round(m.hole.waits.tax_owed))
  for (const s of m.story) say('story', s.date, s.text)
  if (m.bridge) say('bridge', m.bridge.amount, m.bridge.from_date, m.bridge.to_date)
  for (const i of p.slider) { const q = p.plans[i]; say(`step ${q.money} through ${q.got_through}, ${q.of_100} of 100, pairs ${q.pairs_left.length} same ${q.pairs_left.length - q.pairs_new.length} new ${q.pairs_new.length}, back ${q.back} lost ${q.lost} debt ${q.back_with_debt} ${Math.round(q.owes_after / 1000) * 1000}, more credit ${Math.round((q.credit?.more ?? 0) / 1000) * 1000}, interest ${Math.round((q.credit?.interest_year ?? 0) / 1000) * 1000}, of the saved ${q.saved_short} still miss a payday, ready in ${q.ready_in}: ${q.items.map(x => x.what).join('; ')}`) }
  say('why', ...r.why.need.map(x => Math.round(x * 100)))
  if (name === 'transport') {                          // the ideas of the AI that are kept in the page, judged now as the page does it, without a model
    const kept = JSON.parse(readFileSync('web/recorded.json', 'utf8')).examples.transport.adversary, context = { channels: [], in_place: [], ...j.context }; let n = 0
    const model = { ...ownKey({ id: 'large', baseUrl: 'http://127.0.0.1:9/v1', allowed: ['company'] }), ask: async () => kept[n++] }
    const r_ = r0, r = await adversary(j.company, context, portFromCore(j.company, context, sales, j.about.focus ? { focus: j.about.focus } : {}), model, { rounds: 4 }), date = (d) => new Date(Date.UTC(2026, 0, 1 + d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    say('ideas of the AI judged', r.judged.length); for (const f of r.found) say('idea of the AI:', f.proposal.fact.text, '· alone', f.alone.broke ?? 'gets through', '· with', f.lethal?.with.map((w) => w.name).join(' and '), 'cash runs out on', f.lethal ? date(f.lethal.broke) : '-', '·', f.proposal.story.text, '· answer', f.answer?.name, f.answer?.amount, f.answer?.text)
    const port = portFromCore(j.company, context, sales, j.about.focus ? { focus: j.about.focus } : {}); for (const f of r.found) if (f.lethal) { const w = port.judge(toExtraBlows(f.proposal, port.library), f.proposal.later ?? 0, f.lethal.with[0].id).with_each[0]; say('played with', f.lethal.with[0].name, 'missing', w && Math.round(w.missing / 1000) * 1000, w?.text) }
    const at = p.slider.find((i) => Math.round(p.plans[i].money) === 1100); say('letter:', lettersFor(r_, at).find((x) => x.task === 'bank_credit_line').text.split(String.fromCharCode(10)).join(' '))
    const more = [...p.plans[p.slider.at(-1)].items.map((x) => ({ protection: x.protection, level: x.level })), { protection: 'cash_reserve', level: 3 }]; say('last step with the reserve', planYears(j.company, j.context, { sales, history: j.history, focus: j.about.focus ?? undefined }, more).got_through)
  }
}
// the causes that are kept in the page, judged now by the engine
for (const [name, x] of Object.entries(JSON.parse(readFileSync('evidence/cause/recorded.json', 'utf8')))) if (x.answers.length) {
  const j = JSON.parse(readFileSync(`data/examples/${name}.json`, 'utf8')), context = { channels: [], in_place: [], ...j.context }, focus = j.about.focus ? { focus: j.about.focus } : {}
  const kept = { id: 'recorded', where: 'this-computer', says: '', ask: async () => x.answers[0] }, from = runNow(j.company, context, { sales, years: 200, parts: ['average', 'years', 'blows'], ...focus })
  const out = await causes(j.company, context, portFromCore(j.company, context, sales, focus), from, kept, { pairs: x.pairs, known: x.known })
  for (const c of out.causes) console.log(`cause ${name}: ${c.model}, fatal ${c.fatal}, from ${c.least?.days} days, cash out ${dateOf(j.company.start_day, c.year.broke)} · ${c.proposal.fact.text} · ${c.source.standing}: ${c.source.says} ${c.source.lasted ?? ''}`)
}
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
    r'predicts? (?:bankruptc|failure|which)', r'(?:chance|risk|probability|likelihood|odds) (?:of|that) (?:failing|failure|going bankrupt|bankruptcy|it fails|you fail|the company)', r'\bguarante\w*', r'\bapproved by\b', r'\bendorsed\b', r'\bsafe\b', r'brings? it down', r'bring your company down',
    r'125 of 125', r'100 ?% (?:right|accurate)', r'\bvalidated\b', r'\baccurate\b',
    r'(?:year|years|company|companies) (?:that )?(?:dies?|died)\b', r'simulated years? (?:that )?(?:fails?|failed|goes? bankrupt)',
    r'\bthe (?:best|cheapest) plan\b', r'\brefrigerant\b',
    r'\bseamless\w*', r'\bleverag\w*', r'\bempower\w*', r'\bcutting[- ]edge\b', r'\brevolution\w*', r'\bunlock\w*', r'\brobust\b', r'\bgame[- ]chang\w*', r'\bstate[- ]of[- ]the[- ]art\b', r'\bdelve\b', r'\bpowerful\b', '—',
]
# Said to deny it: these sentences are the ones that CLAIMS.md asks for.
DENIED = [r'does not predict bankruptcy', r'nobody goes bankrupt in it', r'Turn simulated years into the chance of going bankrupt', r'never gives a percentage of failing', r'does not predict bankruptcy', r'is not a chance of bankruptcy']


def clean(text):
    """The words that a reader reads: without code, addresses, pictures' paths, comments and the numbers of lists and headings. Same length, so that places stay."""
    blank = lambda m: re.sub(r'[^\n]', ' ', m.group(0))
    for pattern in (r'```.*?```', r'(?<=`): «[^»\n]*»', r'`[^`\n]*`', r'<!--.*?-->', r'\]\([^)\s]*\)', r'https?://\S+', r'\{\{/?\w+\}\}'): text = re.sub(pattern, blank, text, flags=re.S)
    return re.sub(r'(?m)^(#+ +|\s*)\d+\.(?= )', blank, text)


def main():
    proofs, bad, shown, total = load(), [], [], 0
    dead = []
    compiled = []
    for piece, proof in CLAIMS:
        ok, where = True, proof
        if not proof.startswith('PART'):
            key, pattern = proof.split(': ', 1)
            if key == 'CALC':
                left, right = pattern.split(' = '); ok = abs(eval(left, {'__builtins__': {}}) - float(right)) < 1e-9; where = 'worked out: ' + pattern
            else:
                ok = re.search(pattern, proofs[key], re.S) is not None; where = (FILES.get(key) or 'the examples, run now') + ': ' + pattern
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
    if 'FAIL' in proofs['TESTS'] or not proofs['TESTS']: bad.append('docs/tests.txt is missing or has a test that failed: run docs/run_tests.py --page')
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
