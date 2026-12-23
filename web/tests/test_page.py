"""The whole route of a stranger at five sizes, and what may go wrong. Needs web/dist served in a sub-folder:

    node web/build.ts && node web/serve.ts 8131 some/folder      (in another window)
    python -X utf8 web/tests/test_page.py [name of a test]

Leaves the photos of every state in web/shots/: the story in order at 1440x900, the other sizes in their folders and the rest in
other/. Fails if the console shows a single error.
"""
import io
import json
import pathlib
import re
import sys
import time
import zipfile

import mock
from browser import SIZES, page

URL = 'http://127.0.0.1:8131/somefolder/'
SHOTS = pathlib.Path(__file__).resolve().parent.parent / 'shots'
for folder in ('', 'other', *[s for s in SIZES if s != '1440']): (SHOTS / folder).mkdir(parents=True, exist_ok=True)
DONE = "app.state==='done' && app.result.plans && app.result.why && app.result.blows"


def check(ok, what):
    if not ok: raise AssertionError(what)


def finish(t): t.wait_for_function(DONE, timeout=90000)


def to_mark(t):
    t.evaluate("()=>{const s=document.getElementById('slider'),p=app.result.plans,k=p.no_pair>0?p.no_pair:p.plans.length-1;s.value=Math.ceil(1000*(p.plans[k].price*1.02/s.dataset.top)**(1/2.4));s.dispatchEvent(new Event('input'))}")


def no_overflow(t, where):
    wide = t.evaluate('document.documentElement.scrollWidth-innerWidth')
    check(wide <= 0, f'{where}: the page is {wide} px wider than the screen')
    cut = t.evaluate("""()=>[...document.querySelectorAll('.readout,.dial,.tale,.measure span,.steps button,.go,.gain p,.budget')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='hidden')).map(e=>e.className+': '+e.innerText.slice(0,40))""")
    check(not cut, f'{where}: cut or outside the screen: {cut}')


def route(size):
    """1 to 5, as somebody who arrives for the first time."""
    with page(size, URL) as t:
        k = [0]

        def shot(name):
            k[0] += 1
            no_overflow(t, f'{size} {name}')
            t.screenshot(path=str(SHOTS / ('' if size == '1440' else size) / f'{k[0]:02d}_{name}.png'))
        t.wait_for_timeout(1300); shot('the_company')
        t.click('#go'); t.wait_for_timeout(2300); shot('the_years_running'); finish(t); t.wait_for_timeout(500); shot('the_result')
        ms = t.evaluate('app.ms')
        check(ms['first'] < 1000, f'first curve in {ms["first"]} ms'); check(ms['whole'] < 8000, f'whole result in {ms["whole"]} ms')
        check(t.evaluate('app.needed()') == 2, 'the first example takes two blows'); check('It takes 2 blows to bring it down' in re.sub(r'\s+', ' ', t.inner_text('#dials')), t.inner_text('#dials'))
        t.click('#go'); t.wait_for_timeout(1300); shot('two_blows_playing'); t.wait_for_timeout(3000); shot('two_blows')
        t.click('#go'); t.wait_for_timeout(400); shot('no_protection'); before = t.evaluate('app.result.years.of_100')
        step = t.evaluate('app.result.plans.first_step'); t.click('#first'); t.wait_for_timeout(1500); shot('first_step')
        check(t.evaluate('app.result.plans.plans.indexOf(app.plan)') == step['plan'], 'the first stop is the one of the core'); check(t.evaluate('app.plan.pairs_left.length') == step['pairs_after'] < step['pairs_before'] / 4, 'it closes most pairs')
        to_mark(t); t.wait_for_timeout(700); shot('cheapest_protection')
        apart = t.evaluate('app.plan.sets_apart'); check(not apart or 'borrow and keep apart' in t.inner_text('#bought'), 'the money kept apart is beside the price')
        check(t.evaluate('app.plan.of_100') >= before, 'the plan brings years back'); check(t.evaluate('app.plan.pairs_left.length') == 0, 'at the mark no two blows break it')
        t.click('#t3'); t.wait_for_timeout(4300); shot('same_year_with_the_plan'); check(t.evaluate('app.scope.set.ran_out') is None, 'with the plan the same year gets through')
        t.click('#t5'); t.wait_for_timeout(500); shot('how_right_is_it')
        check(not t.problems, t.problems)
        return ms


def slider():
    """Under 100 ms for every movement once it is ready, with nothing prepared in advance."""
    with page('1440', URL) as t:
        t.click('#go'); finish(t); t.click('#t4'); t.wait_for_timeout(300)
        slow = t.evaluate("""()=>{const o=[],s=document.getElementById('slider');for(let v=0;v<=1000;v+=20){app.scope.clouds.clear();s.value=v;const a=performance.now();s.dispatchEvent(new Event('input'));o.push(performance.now()-a)}return Math.max(...o)}""")
        check(slow < 100, f'slowest movement: {slow:.0f} ms'); check(not t.problems, t.problems)
        return f'slowest movement {slow:.0f} ms'


def numbers():
    """Every way of changing a number, and what it changes."""
    with page('1440', URL) as t:
        cash = '.num[data-path="cash"]'
        t.click(cash); t.keyboard.type('45,000'); t.keyboard.press('Enter'); t.wait_for_timeout(200)
        check(t.evaluate('app.company.cash') == 45000, 'typed'); check('45,000' in t.inner_text(cash), 'shown'); check('Changed by you' in t.inner_text('#origin') or t.hover(cash) is None and 'Changed by you' in t.inner_text('#origin'), 'origin')
        t.focus('.num[data-path="customers.0.share"]'); share = t.evaluate('app.company.customers[0].share'); t.keyboard.press('ArrowUp'); t.wait_for_timeout(100)
        check(abs(t.evaluate('app.company.customers[0].share') - share - .01) < 1e-9, 'arrow'); check(abs(t.evaluate('app.company.customers.reduce((a,c)=>a+c.share,0)') - 1) < 1e-9, 'the shares add up to all the sales')
        t.click('#go'); finish(t); t.click('#t1'); t.wait_for_timeout(300); before = t.evaluate('app.result.years.got_through')
        box = t.locator(cash).bounding_box(); t.mouse.move(box['x'] + 10, box['y'] + 8); t.mouse.down()
        for x in range(12): t.mouse.move(box['x'] + 10 - 8 * x, box['y'] + 8); t.wait_for_timeout(30)
        t.wait_for_timeout(500); check(t.evaluate('app.rough') is not None, 'a quick version while dragging'); t.screenshot(path=str(SHOTS / 'other' / 'dragging.png'))
        t.mouse.up(); finish(t); check(t.evaluate('app.company.cash') < 45000, 'dragged'); check(t.evaluate('app.result.years.n') == 10000 and t.evaluate('app.result.years.got_through') <= before, 'less cash, no more years')
        t.click(cash); t.keyboard.type('abc'); t.keyboard.press('Enter'); check(t.evaluate('app.company.cash') < 45000 and 'NaN' not in t.inner_text('body'), 'letters are ignored')
        t.click('#t3'); t.wait_for_timeout(500); t.click('.blow summary >> nth=0'); t.wait_for_timeout(200); t.screenshot(path=str(SHOTS / 'other' / 'sources.png'))
        t.fill('.blow .box >> nth=0', '60'); t.keyboard.press('Enter'); t.wait_for_timeout(300); finish(t); check(t.evaluate('app.result.library.some(b=>b.edited)'), 'the yearly chance of a blow can be changed')
        check(not t.problems, t.problems)


def xlsx(rows):
    """A small real .xlsx, with shared strings and compressed parts."""
    words, body = [], []
    for r, row in enumerate(rows, 1):
        cells = []
        for c, v in enumerate(row):
            ref = 'ABCDEFGH'[c] + str(r)
            if isinstance(v, str): words.append(v); cells.append(f'<c r="{ref}" t="s"><v>{len(words) - 1}</v></c>')
            else: cells.append(f'<c r="{ref}"><v>{v}</v></c>')
        body.append(f'<row r="{r}">{"".join(cells)}</row>')
    ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('xl/workbook.xml', f'<workbook {ns} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Figures" sheetId="1" r:id="rId1"/></sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
        z.writestr('xl/sharedStrings.xml', f'<sst {ns}>{"".join(f"<si><t>{w}</t></si>" for w in words)}</sst>')
        z.writestr('xl/worksheets/sheet1.xml', f'<worksheet {ns}><sheetData>{"".join(body)}</sheetData></worksheet>')
    return out.getvalue()


HOSTILE = '<img src=x onerror="window.hurt=1">'


def own_company():
    """The form, wrong entries, files good and bad, hostile names, the link and going back."""
    with page('1440', URL) as t:
        t.click('.which .mine'); t.wait_for_selector('#f_sales'); t.click('#buildForm'); check('at least' in t.inner_text('.problem'), 'an empty form says what is missing')
        t.fill('#f_sales', 'many'); t.click('#buildForm'); check('cannot be read' in t.inner_text('.problem'), 'a word is not a number')
        t.fill('#f_name', HOSTILE); t.fill('#f_sales', '42.000'); t.fill('#f_cash', '21k'); t.fill('#f_share', '50'); t.select_option('#f_currency', 'COP'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)
        check(abs(t.evaluate('app.company.revenue_per_day') * 30.4375 - 42000) < 1, '42.000 is forty two thousand'); check(t.evaluate('app.company.cash') == 21000, '21k'); check(t.evaluate('window.hurt') is None, 'a name is never read as HTML')
        t.screenshot(path=str(SHOTS / 'other' / 'my_company.png')); t.fill('#answer', 'none'); t.click('#sendAnswer'); t.wait_for_timeout(600)
        t.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://127.0.0.1:8131'); t.click('#copy'); t.wait_for_timeout(400); link = t.evaluate('navigator.clipboard.readText()')
        check('#c=' in link and '42000' not in link, 'the company goes after the # sign'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.company.cash') == 21000 and t.evaluate('app.company.currency') == 'COP', 'the link brings it back')
        t.click('#go'); finish(t); check(t.evaluate('app.result.years.n') == 10000, 'runs')
        for bad in ('#c=garbage', '#c=' + 'A' * 50000, '#x', '#c='): t.goto('about:blank'); t.goto(URL + bad); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.example') == 'transport', f'a broken link opens the first example: {bad[:12]}')

        t.click('.which .mine'); t.click('[data-way=file]')
        for name, kind, body, words in (('a.pdf', 'application/pdf', b'%PDF-1.4 x', 'PDF'), ('a.xls', 'x/y', b'\xd0\xcf\x11\xe0 old', 'old Excel'), ('a.xlsx', 'x/y', b'PK\x03\x04 broken', 'damaged'), ('empty.csv', 'text/csv', b'', 'empty'), ('a.csv', 'text/csv', b'\x00\x01\x02\x03', 'not a table')):
            t.set_input_files('#file', {'name': name, 'mimeType': kind, 'buffer': body}); t.wait_for_timeout(250); check(words in t.inner_text('.problem'), f'{name}: {t.inner_text(".problem")}')
        months = [['Month', 'Sales']] + [[f'2025-{m:02d}', 30000 + 700 * m] for m in range(1, 13)]
        t.set_input_files('#file', {'name': 'sales.xlsx', 'mimeType': 'x/y', 'buffer': xlsx(months)}); t.wait_for_timeout(500); check('12 months of sales' in t.inner_text('#fileAfter'), t.inner_text('#fileAfter')); t.screenshot(path=str(SHOTS / 'other' / 'file.png'))
        table = [['Item', 'Per month'], ['Sales', 52000], ['Wages', 17000], ['Rent', 4000], ['Cash in the bank', 33000], [HOSTILE, 5]]
        t.set_input_files('#file', {'name': 'figures.xlsx', 'mimeType': 'x/y', 'buffer': xlsx([[c.replace('<', '&lt;').replace('"', '&quot;') if isinstance(c, str) else c for c in r] for r in table])}); t.wait_for_selector('#useFile'); t.click('#useFile'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(300)
        check(t.evaluate('app.company.payroll_month') == 17000, 'wages from the file'); t.hover('.num[data-path="payroll_month"]'); check('cell B3' in t.inner_text('#origin'), t.inner_text('#origin')); check(t.evaluate('window.hurt') is None, 'hostile cell')
        check(not t.problems, t.problems)


def with_ai():
    """A pretend model on this computer: words, the adversary and a letter; then the same model failing."""
    server = mock.start(); mock.Handler.seen.clear()
    try:
        with page('1440', URL) as t:
            t.click('.which .mine'); t.click('[data-way=words]'); check(t.is_disabled('#readWords'), 'without a model it says so'); t.screenshot(path=str(SHOTS / 'other' / 'no_ai.png'))
            t.click('#where .quiet'); t.fill('#doorAddress', 'http://example.com/v1'); t.click('text=Use this one'); check('https' in t.inner_text('#sheet .problem'), 'an address in the clear is refused')
            t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300); check('127.0.0.1:8139' in t.inner_text('#where'), 'it says where the words go'); check(not mock.Handler.seen, 'nothing is sent before the person asks')
            t.fill('#words', mock.WORDS); t.click('#readWords'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(500); t.hover('.num[data-path="customers.0.share"]'); check('half of it' in t.inner_text('#origin'), 'the origin of a number is what was said'); t.screenshot(path=str(SHOTS / '11_my_company_in_my_words.png'))
            t.click('.which button >> nth=0'); t.wait_for_timeout(400); t.click('#go'); finish(t); years = t.evaluate('app.result.years.got_through'); t.click('#t3'); t.wait_for_timeout(300); t.click('#seek')
            t.wait_for_function("document.querySelector('#adversary').innerText.includes('Look again')", timeout=60000); t.wait_for_function('app.result.library.some(b=>b.proposed_by_ai)', timeout=20000); t.wait_for_timeout(600)
            check(t.evaluate('app.needed()') == 2, 'the blows of the AI do not change the reading'); check(t.evaluate('app.result.years.got_through') == years, 'nor the years'); t.eval_on_selector('#adversary', 'e=>e.scrollIntoView()'); t.screenshot(path=str(SHOTS / '12_a_blow_nobody_listed.png'))
            t.click('.tries .quiet >> nth=0'); t.wait_for_timeout(300); finish(t); check(t.evaluate('app.result.years.got_through') < years, 'once accepted, it counts')
            mock.Handler.letter = 'Hello. We would like {{LIMIT}} because we get through 94 of 100 years.'
            t.click('#t4'); to_mark(t); t.click('text=Get the letters'); t.wait_for_timeout(500); t.click('text=Write it with the model'); t.wait_for_timeout(1200); check('respects the figures' in t.inner_text('.under'), 'a figure written by the model never reaches the screen'); check('94' not in t.input_value('#letter'), 'nor in the text'); t.screenshot(path=str(SHOTS / '13_letters.png')); t.keyboard.press('Escape')
            check(not t.problems, t.problems)
            mock.Handler.mode = 'down'; t.click('#t1'); t.click('.which .mine'); t.click('[data-way=words]'); t.fill('#words', mock.WORDS); t.click('#readWords'); t.wait_for_function("document.querySelector('.problem').innerText.includes('did not answer')", timeout=60000)
    finally:
        mock.Handler.mode = 'good'; server.shutdown()


def without_network():
    """After the first visit everything works with the cable out, even if the page is loaded again."""
    with page('1440', URL) as t:
        t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(800); t.context.set_offline(True); t.reload(); t.wait_for_function('window.app&&app.ready', timeout=20000)
        t.click('#go'); finish(t); t.click('#t4'); to_mark(t); t.click('text=Get the letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); t.keyboard.press('Escape')
        t.click('#t1'); t.click('.which .mine'); t.fill('#f_sales', '42000'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)


def report():
    """Two whole pages for every example, with nothing cut; and never the screen instead of the report."""
    import pymupdf
    with page('1440', URL) as t:
        t.evaluate('()=>{window.print=()=>{window.printed=(window.printed??0)+1}}')      # in braces: Playwright calls any function that an expression returns
        for i in range(6):
            if i: t.evaluate('i=>app.choose(app.core.examples[i])', i); t.wait_for_timeout(300)
            t.click('#go'); finish(t); t.click('#print'); t.wait_for_function(f'window.printed==={i + 1}', timeout=15000); t.emulate_media(media='print')
            cut = t.evaluate("[...document.querySelectorAll('#report section')].map(s=>s.scrollHeight-s.offsetHeight)"); check(max(cut) <= 1, f'example {i}: text cut in the report, px: {cut}')
            over = t.evaluate("[...document.querySelectorAll('#report section')].map(s=>s.querySelector('footer').getBoundingClientRect().top-Math.max(...[...s.children].filter(e=>e.tagName!=='FOOTER').map(e=>e.getBoundingClientRect().bottom)))"); check(min(over) >= 0, f'example {i}: the text reaches the foot: {over}')
            out = SHOTS / 'other' / 'report.pdf'; t.pdf(path=str(out), prefer_css_page_size=True, print_background=True); pdf = pymupdf.open(out); words = re.sub(r'\s+', ' ', ' '.join(p.get_text() for p in pdf))
            check(len(pdf) == 2, f'example {i}: {len(pdf)} pages. It begins: {words[:200]}')
            for piece in ('not financial advice', 'invented', 'does not predict bankruptcy'): check(piece in words, f'example {i}: {piece}')
            if i == 0:
                check('It takes two blows' in words, 'the headline')
                for k, p in enumerate(pdf): p.get_pixmap(dpi=110).save(SHOTS / f'{14 + k}_report_page_{k + 1}.png')
            t.emulate_media(media='screen')
        check(not t.problems, t.problems)
    with page('1440', None, service_workers='block') as t:
        t.route('**/print.css', lambda r: r.abort()); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.evaluate('()=>{window.print=()=>{window.printed=1}}'); t.click('#go'); finish(t); t.click('#print'); t.wait_for_function("document.getElementById('print').textContent.includes('did not load')", timeout=15000)
        check(t.evaluate('window.printed') is None, 'without its style nothing is printed')


def access():
    """Keyboard, names for who cannot see, contrast, touch targets and calm motion."""
    with page('1440', URL, reduced_motion='reduce') as t:
        t.focus('#go'); t.keyboard.press('Enter'); finish(t); check(t.evaluate('app.scope.head') == 1, 'no sweep when motion is reduced')
        t.focus('#t2'); t.keyboard.press('ArrowRight'); check(t.evaluate('app.step') == 3, 'arrows move between steps'); check('Together' in t.inner_text('#note') and t.evaluate('app.scope.play') == 1, 'the year is shown at once')
        check('cash runs out' in t.get_attribute('#ink', 'aria-label').lower(), 'the chart is told in words'); check(t.locator('.tri button.lit').first.get_attribute('aria-label'), 'each square has a name')
        bare = t.evaluate("[...document.querySelectorAll('button,input,select,textarea,a')].filter(e=>e.checkVisibility({contentVisibilityAuto:true})&&!(e.innerText||e.getAttribute('aria-label')||e.labels?.length||e.title)).map(e=>e.outerHTML.slice(0,80))"); check(not bare, bare)
        low = t.evaluate("""()=>{const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},rgb=s=>s.match(/[\\d.]+/g).map(Number),bad=[];
          for(let k=1;k<=5;k++){app.go(k);for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('.unseen,canvas,svg')||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.closest(':disabled'))continue;let b=e,bg;do{bg=rgb(getComputedStyle(b).backgroundColor);b=b.parentElement}while((bg[3]??1)<.9&&b);if((bg[3]??1)<.9)bg=[18,56,60];const s=getComputedStyle(e),a=L(rgb(s.color)),z=L(bg),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),big=parseFloat(s.fontSize)>=24;if(r<(big?3:4.5))bad.push(e.className+' «'+e.innerText.slice(0,20)+'» '+r.toFixed(2))}}return [...new Set(bad)].slice(0,8)}"""); check(not low, f'contrast: {low}')
        check(not t.problems, t.problems)
    with page('phone', URL) as t:
        t.click('#go'); finish(t); small = []
        for k in range(1, 6):
            t.click(f'#t{k}'); t.wait_for_timeout(200); small += t.evaluate("k=>[...document.querySelectorAll('button,summary,select,input:not([type=range])')].filter(e=>e.offsetParent&&!e.disabled&&!e.closest('.tri')).map(e=>[k,e.innerText.slice(0,24)||e.id||e.className,Math.round(e.getBoundingClientRect().height)]).filter(x=>x[2]<24)", k)
        check(not small, f'too small to touch: {small}')


def words():
    """CLAIMS.md: what the page may never say, in any step and for any example. The words of the sources are theirs."""
    never = re.compile(r'\b(probabilit\w*|likelihood|odds|insolven\w*|guarante\w*|risk[- ]free|approved by|the first (?:tool|stress)|the only (?:tool|one)|monte carlo|percentile|frontier|p\d\d)\b|what breaks first|chance of failing', re.I)
    with page('1440', URL) as t:
        for i in range(6):
            t.evaluate('i=>app.choose(app.core.examples[i])', i); t.wait_for_timeout(300); t.click('#go'); finish(t)
            for k in range(1, 6):
                t.click(f'#t{k}'); t.wait_for_timeout(120); t.evaluate("document.querySelectorAll('#panel details').forEach(d=>{d.open=true})"); said = never.findall(t.evaluate("[...document.body.querySelectorAll('*')].filter(e=>!e.closest('.blow .in')&&!e.children.length&&e.checkVisibility()).map(e=>e.textContent).join(' ')")); check(not said, f'example {i}, step {k}: {said}'); check('NaN' not in t.inner_text('body') and 'undefined' not in t.inner_text('body') and 'Infinity' not in t.inner_text('body'), f'example {i}, step {k}: a hole in the text')
        check('not financial advice' in t.inner_text('footer'), 'the limits are always at the foot'); check(not t.problems, t.problems)


def evidence():
    with page('1440', None) as t:
        t.goto(URL + 'evidence.html'); check(t.locator('details').count() > 20, 'blows and protections with their sources'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'evidence.png')); check(not t.problems, t.problems)


TESTS = {**{f'route {s}': (lambda s=s: route(s)) for s in SIZES}, 'slider': slider, 'numbers': numbers, 'own company': own_company, 'with AI': with_ai, 'without network': without_network, 'report': report, 'access': access, 'words': words, 'evidence': evidence}
if __name__ == '__main__':
    wanted, failed = ' '.join(sys.argv[1:]), 0
    for name, test in TESTS.items():
        if wanted and wanted not in name: continue
        t0 = time.time()
        try: note = test(); print(f'ok    {name} ({time.time() - t0:.0f} s) {json.dumps(note) if note else ""}', flush=True)
        except Exception as error: failed += 1; print(f'FAIL  {name}: {str(error)[:600]}', flush=True)
    sys.exit(1 if failed else 0)
