"""The whole route of a stranger at five sizes, and what may go wrong. Needs web/dist served in a sub-folder:

    node web/build.ts && node web/serve.ts 8131 some/folder      (in another window)
    python -X utf8 web/tests/test_page.py [name of a test]

Leaves the photos of every state in web/shots/: the story in order at 1440x900, the other sizes in their folders and the rest in
other/. Fails if the console shows a single error.
"""
import io
import json
import os
import pathlib
import re
import sys
import time
import zipfile

import mock
from browser import SIZES, page

URL = os.environ.get('PAGE', 'http://127.0.0.1:8131/somefolder/')
SHOTS = pathlib.Path(__file__).resolve().parent.parent / 'shots'
for folder in ('', 'other', *[s for s in SIZES if s != '1440']): (SHOTS / folder).mkdir(parents=True, exist_ok=True)
DONE = "app.state==='done' && app.result.plans && app.result.why && app.result.blows && app.result.range && app.result.counts"


def check(ok, what):
    if not ok: raise AssertionError(what)


def finish(t):
    try: t.wait_for_function(DONE, timeout=60000)
    except Exception: raise AssertionError('it did not finish: ' + json.dumps(t.evaluate("({state:app.state,step:app.step,notice:app.notice,ms:app.ms,has:Object.keys(app.result),blocked:app.blocked().length})")) + ' ' + str(t.problems)[:300]) from None


def to_last(t):
    """The slider at its last step."""
    t.evaluate("()=>{const s=document.getElementById('slider'),p=app.result.plans;s.value=Math.ceil(1000*(p.plans[p.slider.at(-1)].money*1.02/s.dataset.top)**(1/2.4));s.dispatchEvent(new Event('input'))}")


def example(t, k):
    """By its place, or by its name when the test needs that one: their order may change."""
    t.evaluate("k=>app.choose(typeof k==='number'?app.core.examples[k]:app.core.examples.find(e=>e.id===k))", k); t.wait_for_timeout(400)


def no_overflow(t, where):
    wide = t.evaluate('document.documentElement.scrollWidth-innerWidth')
    check(wide <= 0, f'{where}: the page is {wide} px wider than the screen')
    cut = t.evaluate("""()=>[...document.querySelectorAll('.readout,.dial,.tale,.measure span,.steps button,.go,.gain p,.budget')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow==='hidden')).map(e=>e.className+': '+e.innerText.slice(0,40))""")
    check(not cut, f'{where}: cut or outside the screen: {cut}')


def said(t, where='#dials'): return re.sub(r'\s+', ' ', t.inner_text(where)).strip()


def route(size):
    """1 to 5 with the first example, as somebody who arrives for the first time and presses the large button."""
    with page(size, URL) as t:
        k = [0]

        def shot(name):
            k[0] += 1
            no_overflow(t, f'{size} {name}')
            t.screenshot(path=str(SHOTS / ('' if size == '1440' else size) / f'{k[0]:02d}_{name}.png'))
        t.wait_for_timeout(1300); shot('the_company')
        t.click('#go'); t.wait_for_timeout(2300); shot('the_years_running'); finish(t); t.mouse.move(3, 3); t.wait_for_timeout(500); shot('the_result')
        ms = t.evaluate('app.ms')
        check(ms['first'] < 1000, f'first curve in {ms["first"]} ms'); check(ms['whole'] < 8000, f'whole result in {ms["whole"]} ms')
        check(t.evaluate('app.result.blows.needed') == 2 and 'It takes 2 blows to leave it without cash in a year of normal sales' in said(t) and 'simulated years' in said(t), said(t))
        check(t.inner_text('#p2 .measure span >> nth=0') == 'Weak sales, no blow', 'what the blows do not explain is the first line of the list'); check(t.locator('#p2 details[open]').count() == 0, 'the rest is one level down')
        t.click('#go'); t.mouse.move(3, 3); t.wait_for_timeout(1300); shot('two_blows_playing'); t.wait_for_timeout(3000); shot('two_blows'); recovers = t.evaluate('app.shown().set.hole.recovers')
        check(re.search(r'Two blows leave it short of .[\d,]+ ' + ('and it does not recover this year' if recovers is None else r'for \d+ days(?: in all)?, then it recovers'), said(t)), 'the hole is the headline: ' + said(t))
        check(t.locator('.tri .sel').count() == 1, 'the pair of the chart is in the triangle')
        check(size in ('phone', 'tablet') or t.evaluate("(()=>{const n=document.getElementById('note').getBoundingClientRect(),r=document.querySelector('.readout').getBoundingClientRect();return n.top>=r.top&&n.bottom<=r.bottom+1})()"), 'the note stays in its place')
        # the years come back by themselves, once, in less than two seconds, and the slider is ready
        before, step = t.evaluate('app.result.years.of_100'), t.evaluate('app.result.plans.first_step'); t.wait_for_function('app.scope.lives.has(app.result.plans.plans[app.result.plans.first_step.plan])', timeout=20000)
        t.evaluate("()=>{window.t0=performance.now();const w=setInterval(()=>{if(app.plan&&app.scope.wipe===1){window.took=performance.now()-window.t0;clearInterval(w)}},10)}"); t.click('#go'); t.mouse.move(3, 3); t.wait_for_timeout(650); shot('the_years_come_back')
        t.wait_for_function('window.took', timeout=10000); took = t.evaluate('window.took'); check(took < 2600, f'the years take {took:.0f} ms to come back, with a photo in the middle'); t.wait_for_timeout(400); shot('first_step')
        check(t.evaluate('app.result.plans.plans.indexOf(app.plan)') == step['plan'] and t.evaluate('app.plan.pairs_left.length') == step['pairs_after'] < step['pairs_before'], 'it stops at the first step of the core'); check(t.evaluate('app.plan.of_100') > before and f"{t.evaluate('app.plan.of_100')} of 100" in said(t), said(t))
        t.evaluate("()=>{app.go(2);app.go(4)}"); t.wait_for_timeout(300); check(t.evaluate('app.scope.wipe') == 1, 'only once')
        to_last(t); t.wait_for_timeout(900); shot('the_whole_slider'); check('discuss with your bank' in t.inner_text('#bought'), 'a list to discuss, not an order')
        t.click('#t3'); t.mouse.move(3, 3); t.wait_for_timeout(4300); shot('same_year_with_the_plan'); check(t.inner_text('#go') == 'Back to the plan', 'the way back')
        t.click('#t5'); t.wait_for_timeout(500); shot('how_right_is_it')
        check(not t.problems, t.problems)
        return {**ms, 'years_back': round(took)}


def bridge():
    """A hole that passes: its size is the headline, a bridge fills it, and step 4 opens with that and not with a yearly plan."""
    with page('1440', URL) as t:
        example(t, 'cleaning'); t.click('#go'); finish(t); t.click('#t3'); t.mouse.move(3, 3); t.wait_for_timeout(4300); check('leave it short of £56,300 for 25 days in all, then it recovers' in said(t), said(t)); missing = t.evaluate('(()=>{const h=app.shown().set.hole;return [Math.max(...h.missing),h.deepest,[...h.missing].filter(v=>v>0).length,h.days]})()'); check(abs(missing[0] - missing[1]) < 1 and missing[2] == missing[3], f'drawn and told: {missing}')
        t.screenshot(path=str(SHOTS / 'other' / 'a_hole_that_passes.png')); t.click('#fill'); t.mouse.move(3, 3); t.wait_for_timeout(4200); check('with a bridge of £62,000 it does not run out of cash' in said(t) and t.is_hidden('#fill'), said(t)); t.screenshot(path=str(SHOTS / 'other' / 'the_hole_filled.png'))
        t.click('#go'); t.wait_for_timeout(2500); check('First, the size of the hole' in t.inner_text('#p4 h2 >> nth=0') and t.evaluate('app.plan') is None and t.evaluate("document.getElementById('slider').value") == '0', 'the bridge is the answer and the slider waits at zero'); t.screenshot(path=str(SHOTS / 'other' / 'the_bridge_first.png'))
        t.click('#bridgeLetter'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); t.wait_for_timeout(300); names = t.locator('.menu button').all_inner_texts(); check('To the bank, about a bridge' in names and 'To the customer that owes, about a bridge' in names, names); text = t.input_value('#letter'); check('£62,000' in text and 'customer_late' not in text and '{{' not in text, text[:500]); t.mouse.move(3, 3); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'bridge_letter.png'))
        t.click('.menu >> text=To the customer that owes'); t.wait_for_function("document.getElementById('letter').value.includes('Thank you for working with us')", timeout=20000); t.select_option('#letterLang', 'es'); t.wait_for_function("document.getElementById('letter').value.startsWith('Buenos')", timeout=20000); t.select_option('#letterLang', 'hi'); t.wait_for_function("/[\u0900-\u097f]{4}/.test(document.getElementById('letter').value)", timeout=20000); t.click('.menu >> text=Summary'); t.wait_for_timeout(600); check(t.input_value('#letterLang') == 'en', 'only these are written in Hindi'); t.keyboard.press('Escape')
        t.click('#seeBridge'); t.wait_for_timeout(4200); check(t.evaluate('app.step') == 3 and 'bridge of £62,000' in said(t), 'and it can be seen'); check(not t.problems, t.problems)


def slider():
    """Under 100 ms for every movement once it is ready, with nothing prepared in advance. Its end is the dearest plan, to the last coin."""
    with page('1440', URL) as t:
        t.click('#go'); finish(t); t.click('#t4'); t.wait_for_timeout(300)
        slow = t.evaluate("""()=>{const o=[],s=document.getElementById('slider');for(let v=0;v<=1000;v+=20){app.scope.clouds.clear();s.value=v;const a=performance.now();s.dispatchEvent(new Event('input'));o.push(performance.now()-a)}return Math.max(...o)}""")
        check(slow < 100, f'slowest movement: {slow:.0f} ms')
        for name in ('transport', 'cleaning', 'restaurant', 'seller', 'bookshop'):
            example(t, name); t.click('#go'); finish(t); t.click('#t4'); t.wait_for_timeout(900)
            end = t.evaluate("""()=>{const s=document.getElementById('slider'),r=app.result.plans,last=r.plans[r.slider.at(-1)];s.value=1000;s.dispatchEvent(new Event('input'));return [app.budget,last.money,Math.max(...r.plans.map(p=>p.money)),app.plan===last,document.getElementById('budget').textContent]}"""); check(end[3] and end[0] == end[2], f'{name}: the end of the slider and its last plan: {end}')
        check(not t.problems, t.problems)
        return f'slowest movement {slow:.0f} ms'


def numbers():
    """Every way of changing a number, and what it changes."""
    with page('1440', URL) as t:
        cash = '.num[data-path="cash"]'
        t.click(cash); t.keyboard.type('45,000'); t.keyboard.press('Enter'); t.wait_for_timeout(200)
        check(t.evaluate('app.company.cash') == 45000, 'typed'); check('45,000' in t.inner_text(cash), 'shown'); check('Changed by you' in t.inner_text('#origin') or t.hover(cash) is None and 'Changed by you' in t.inner_text('#origin'), 'origin')
        t.click('.num[data-path="cash"]'); t.keyboard.type('12 apples'); t.keyboard.press('Enter'); check(t.evaluate('app.company.cash') == 45000 and 'cannot be read' in t.inner_text('#origin'), 'half a number is not a number, and it says so')
        for wrong, why in (('USD 90,000', 'not in EUR'), ('90%', 'percentage')): t.click(cash); t.keyboard.press('Control+A'); t.keyboard.type(wrong); t.keyboard.press('Enter'); check(t.evaluate('app.company.cash') == 45000 and why in t.inner_text('#origin'), f'{wrong}: {t.inner_text("#origin")}')
        t.click('.num[data-path="customers.0.pays_in_days"]'); t.keyboard.press('Control+A'); t.keyboard.type('-240'); t.keyboard.press('Enter'); check('-180' in t.inner_text('#origin'), 'the limit of the engine is said: ' + t.inner_text('#origin'))
        t.click('.num[data-path="customers.0.pays_in_days"]'); t.keyboard.press('Control+A'); t.keyboard.type('-20'); t.keyboard.press('Enter'); t.wait_for_timeout(200); check(t.evaluate('app.company.customers[0].pays_in_days') == -20 and '20 days before' in t.inner_text('.tale'), 'a customer can pay before')
        t.focus('.num[data-path="customers.0.share"]'); share = t.evaluate('app.company.customers[0].share'); t.keyboard.press('ArrowUp'); t.wait_for_timeout(100)
        check(abs(t.evaluate('app.company.customers[0].share') - share - .01) < 1e-9, 'arrow'); check(abs(t.evaluate('app.company.customers.reduce((a,c)=>a+c.share,0)') - 1) < 1e-9, 'the shares add up to all the sales')
        t.click('#go'); finish(t); t.click('#t1'); t.wait_for_timeout(300); before = t.evaluate('app.result.years.got_through')
        box = t.locator(cash).bounding_box(); t.mouse.move(box['x'] + 10, box['y'] + 8); t.mouse.down()
        for x in range(12): t.mouse.move(box['x'] + 10 - 8 * x, box['y'] + 8); t.wait_for_timeout(30)
        t.wait_for_timeout(500); check(t.evaluate('app.rough') is not None, 'a quick version while dragging'); t.screenshot(path=str(SHOTS / 'other' / 'dragging.png'))
        t.mouse.up(); finish(t); check(t.evaluate('app.company.cash') < 45000, 'dragged'); check(t.evaluate('app.result.years.n') == 10000 and t.evaluate('app.result.years.got_through') <= before, 'less cash, no more years')
        t.click(cash); t.keyboard.type('abc'); t.keyboard.press('Enter'); check(t.evaluate('app.company.cash') < 45000 and 'NaN' not in t.inner_text('body'), 'letters are ignored')
        t.click('#t3'); t.wait_for_timeout(500); t.evaluate("document.getElementById('catalogue').open=true"); t.click('#catalogue .blow summary >> nth=0'); t.wait_for_timeout(200); t.screenshot(path=str(SHOTS / 'other' / 'sources.png'))
        t.fill('.blow[open] .box >> nth=0', '60'); t.keyboard.press('Enter'); t.wait_for_timeout(300); finish(t); check(t.evaluate('app.result.library.some(b=>b.edited)'), 'the yearly chance of a blow can be changed')
        fall = t.evaluate("(()=>{const d=[...document.querySelectorAll('#p3 details.blow')].find(d=>d.querySelector('summary').innerText.startsWith('Sales fall'));for(let e=d;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;d.id='fall';return [d.querySelectorAll('.box').length,d.innerText]})()"); check(fall[0] == 2 and 'counted in the sales' in fall[1], f'how often the sales fall is told, not set: {fall}')
        t.fill('#fall .box >> nth=0', '200'); t.keyboard.press('Enter'); t.wait_for_timeout(200); check('from 0 to 100' in t.inner_text('#fall .problem') and not t.evaluate("app.options.edits.sales_fall"), 'nothing falls by more than everything: ' + t.inner_text('#fall .problem'))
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


def switches():
    """The same question goes to every calculation: the history, the crisis, the customer that is replaced, the set to open first."""
    with page('1440', URL) as t:
        t.evaluate("()=>{const w=Worker.prototype.postMessage;window.sent=[];Worker.prototype.postMessage=function(m,...r){if(m.op==='run')window.sent.push(m);return w.call(this,m,...r)}}")
        example(t, 'transport'); t.click('#go'); finish(t); base = t.evaluate('app.result.years.got_through'); t.click('#t2'); t.wait_for_timeout(200); t.click('#whatIf summary')
        t.check('#crisis'); t.wait_for_timeout(200); finish(t); check(t.evaluate('app.result.years.got_through') < base and t.evaluate('app.result.settings.crisis_per_year') > 0, 'a year like 2020 can be let in'); t.screenshot(path=str(SHOTS / 'other' / 'crisis.png')); t.uncheck('#crisis'); t.wait_for_timeout(200); finish(t); t.evaluate("document.getElementById('whatIf').open=true")
        check(t.evaluate('app.result.years.got_through') == base, 'and taken out: the same luck gives the same years'); t.check('#regain'); t.wait_for_timeout(200); finish(t); check(t.evaluate('app.result.years.got_through') > base, 'a customer that is half replaced')
        got = []
        for name, months in (('calm', [100] * 24), ('wild', [100, 30, 160, 90, 20, 180, 60, 140, 10, 200, 120, 90, 40, 170, 30, 100, 150, 20, 190, 60, 110, 10, 130, 170])):
            t.evaluate('v=>{window.sent.length=0;app.useHistory({month:12,values:v})}', months); t.wait_for_timeout(300); finish(t); got.append(t.evaluate('app.result.years.got_through'))
            check(t.evaluate("sent.length>=3&&sent.every(m=>m.options.history&&m.options.regain)"), 'the history goes to every calculation'); check(t.evaluate("app.result.settings.sales_from") == 'history', 'and it is used')
        check(got[1] < got[0] - 300, f'wild sales are not calm sales: {got}'); check('its own' in t.inner_text('#p2').lower(), 'the panel says whose sales they are')
        t.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin=URL.split('/somefolder')[0]); t.click('#copy'); t.wait_for_timeout(300); link = t.evaluate('navigator.clipboard.readText()'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); t.click('#go'); finish(t)
        check(t.evaluate('app.result.years.got_through') == got[1], 'whoever opens the link gets the same years'); check(not t.problems, t.problems)
    with page('1440', URL) as t:
        t.evaluate("()=>{const w=Worker.prototype.postMessage;window.sent=[];Worker.prototype.postMessage=function(m,...r){if(m.op==='run')window.sent.push(m);return w.call(this,m,...r)}}")
        example(t, 'cleaning'); t.click('#go'); finish(t); focus = t.evaluate('app.about.focus'); check(not focus or t.evaluate('sent.every(m=>m.options.focus)'), 'the example says which set to open'); check(not focus or t.evaluate('app.keysOf(app.result.library,app.result.blows.sets[app.set])') == '+'.join(sorted(focus)), 'and it is the one that opens')


def plans():
    """More money never gives fewer years; the mark is apart; the triangle and the figures count the same pairs."""
    with page('1440', URL) as t:
        for i in range(6):
            example(t, i); t.click('#go'); finish(t)
            fall = t.evaluate("()=>{app.go(4);const s=document.getElementById('slider');if(!s)return 0;let most=-1,worst=0;for(let v=0;v<=1000;v+=8){s.value=v;s.dispatchEvent(new Event('input'));const g=(app.plan??app.result.plans.plans[0]).got_through;worst=Math.max(worst,most-g);most=Math.max(most,g)}return worst}"); check(fall == 0, f'example {i}: more money, {fall} years fewer')
            odd = t.evaluate("()=>{const out=[],P=app.result.plans;for(const p of P.plans.slice(1)){app.usePlan(p);app.go(3);const h=document.querySelector('#p3 h2').innerText,red=document.querySelectorAll('.tri .lit,.tri .passes').length;if(/of (0|no)\\b|It was no\\b/.test(h))out.push(h);if(!p.singles_left.length&&p.pairs_left.length<red)out.push(p.pairs_left.length+' pairs told, '+red+' drawn')}app.go(4);return out}"); check(not odd, f'example {i}: {odd}')
            said = t.evaluate("()=>{app.usePlan(app.result.plans.plans[0]);app.go(2);return [app.scope.describe().match(/(\\d+) of 100/)?.[1],String(app.result.years.of_100)]}"); check(said[0] == said[1], f'example {i}: the chart says {said[0]} and the reading {said[1]}')
            if t.evaluate('app.result.plans.slider.length') > 1:      # the ten thousand years live with the plan, and they are the ones of the figure
                t.evaluate('()=>{app.go(4);app.spend(app.result.plans.plans[app.result.plans.slider.at(-1)].money)}'); t.wait_for_function('app.scope.wholes.has(app.plan)', timeout=30000); all_ = t.evaluate('[app.scope.shown.lines,app.scope.shown.lines-app.scope.shown.ended,app.plan.got_through,app.scope.shown.returned,app.plan.back]'); check(all_[0] == 10000 and all_[1] == all_[2] and all_[3] == all_[4], f'example {i}: drawn and counted: {all_}')
                t.evaluate('()=>app.go(2)'); t.wait_for_timeout(100); check(t.evaluate('app.scope.shown===app.scope.cloud'), 'step 2 is the company as it is'); t.evaluate('()=>app.go(4)')
            if t.evaluate('app.result.plans.no_pair') and t.evaluate('app.result.plans.no_pair') > 0:
                t.evaluate("()=>app.go(4)"); t.wait_for_timeout(200)
                if t.locator('#mark').count(): t.click('#mark'); t.wait_for_timeout(400); check(t.evaluate('app.plan.pairs_left.length+app.plan.singles_left.length') == 0 and 'not a step of the slider' in t.inner_text('#bought'), 'the mark is shown apart'); t.screenshot(path=str(SHOTS / 'other' / 'any_two_blows.png'))
        check(not t.problems, t.problems)


HOSTILE = '<img src=x onerror="window.hurt=1">'


def own_company():
    """The form, wrong entries, files good and bad, hostile names, the link and going back."""
    with page('1440', URL) as t:
        t.click('.which .mine'); t.wait_for_selector('#f_sales'); t.click('#buildForm'); check('at least' in t.inner_text('#p1 .problem'), 'an empty form says what is missing')
        t.fill('#f_sales', 'many'); t.click('#buildForm'); check('cannot be read' in t.inner_text('#p1 .problem'), 'a word is not a number'); t.fill('#f_sales', '0'); t.click('#buildForm'); check('currency' in t.inner_text('#p1 .problem'), 'no currency, no company'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); check('no sales' in t.inner_text('#p1 .problem'), 'zero sales are zero')
        t.fill('#f_name', HOSTILE); t.fill('#f_sales', '42.000'); t.fill('#f_cash', '21k'); t.fill('#f_share', '50'); t.fill('#f_inputs', '0'); t.fill('#f_rent', '0'); t.fill('#f_pays', '-30'); t.select_option('#f_currency', 'COP'); t.click('details.all summary'); t.fill('#f_line_limit', '9000'); t.fill('#f_line_drawn', '4000'); t.fill('#f_taxes_owed', '1.500'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)
        check(abs(t.evaluate('app.company.revenue_per_day') * 30.4375 - 42000) < 1, '42.000 is forty two thousand'); check(t.evaluate('app.company.cash') == 21000, '21k'); check(t.evaluate('app.company.suppliers.reduce((a,s)=>a+s.cost_rate,0)') == 0 and t.evaluate('app.company.rent_month') == 0, 'a zero that somebody wrote is a zero'); check(t.evaluate('[app.company.line.limit,app.company.line.drawn,app.context.taxes_owed,app.company.customers[0].pays_in_days]') == [9000, 4000, 1500, -30], t.evaluate('[app.company.line,app.context,app.company.customers]')); check(t.evaluate('window.hurt') is None, 'a name is never read as HTML')
        t.screenshot(path=str(SHOTS / 'other' / 'my_company.png')); t.fill('#answer', 'none'); t.click('#sendAnswer'); t.wait_for_timeout(600)
        t.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin=URL.split('/somefolder')[0]); t.click('#copy'); t.wait_for_timeout(400); link = t.evaluate('navigator.clipboard.readText()')
        check('#c=' in link and '42000' not in link, 'the company goes after the # sign'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.company.cash') == 21000 and t.evaluate('app.company.currency') == 'COP', 'the link brings it back')
        t.click('#go'); finish(t); check(t.evaluate('app.result.years.n') == 10000, 'runs')
        for bad in ('#c=garbage', '#c=' + 'A' * 50000, '#x', '#c='): t.goto('about:blank'); t.goto(URL + bad); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.example===app.core.examples[0].id'), f'a broken link opens the first example: {bad[:12]}'); check(bad == '#x' or 'not the one of the link' in t.inner_text('#under'), 'and says so')

        t.click('.which .mine'); t.click('[data-way=file]')
        for name, kind, body, words in (('a.pdf', 'application/pdf', b'%PDF-1.4 x', 'PDF'), ('a.xls', 'x/y', b'\xd0\xcf\x11\xe0 old', 'old Excel'), ('a.xlsx', 'x/y', b'PK\x03\x04 broken', 'damaged'), ('empty.csv', 'text/csv', b'', 'empty'), ('a.csv', 'text/csv', b'\x00\x01\x02\x03', 'not a table')):
            t.set_input_files('#file', {'name': name, 'mimeType': kind, 'buffer': body}); t.wait_for_timeout(250); check(words in t.inner_text('#p1 .problem'), f'{name}: {t.inner_text("#p1 .problem")}')
        months = [['Month', 'Sales']] + [[f'2025-{m:02d}', 30000 + 700 * m] for m in range(1, 13)]
        t.set_input_files('#file', {'name': 'sales.xlsx', 'mimeType': 'x/y', 'buffer': xlsx(months)}); t.wait_for_timeout(500); check('12 months of sales' in t.inner_text('#fileAfter'), t.inner_text('#fileAfter')); t.select_option('#fileCurrency', ''); t.click('#useFile'); check('currency' in t.inner_text('#p1 .problem'), 'the file does not say the currency'); t.select_option('#fileCurrency', 'EUR'); t.click('#useFile'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(400); check(t.evaluate('app.history.values.length') == 12 and t.evaluate('app.question().options.history.month') == 12, 'the months are used'); t.click('.which .mine'); t.click('[data-way=file]')
        tricky = b'Item,Amount\n\nWeekly sales,12000\nCost of sales,40%\nWages,18000\nRent,-3000\nRent warehouse,900\nSales tax payable,4000\nCash at bank,31000\n'
        t.set_input_files('#file', {'name': 'June.csv', 'mimeType': 'text/csv', 'buffer': tricky}); t.wait_for_selector('.found'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'file.png')); t.select_option('#fileCurrency', 'EUR'); t.click('#useFile'); t.wait_for_selector('.tale'); t.wait_for_timeout(400)
        got = t.evaluate('[app.company.revenue_per_day*7,app.company.suppliers[0].cost_rate,app.company.rent_month,app.context.taxes_owed]'); check([round(x, 6) for x in got] == [12000, .4, 3000, 4000], f'week, percentage, minus and taxes: {got}'); t.hover('.num[data-path="sales_month"]'); check('cell B3' in t.inner_text('#origin'), 'the cell of the file, with its empty row: ' + t.inner_text('#origin')); t.click('.which .mine'); t.click('[data-way=file]')
        table = [['Item', 'Per month'], ['Sales', 52000], ['Wages', 17000], ['Rent', 4000], ['Cash in the bank', 33000], [HOSTILE, 5]]
        t.set_input_files('#file', {'name': 'figures.xlsx', 'mimeType': 'x/y', 'buffer': xlsx([[c.replace('<', '&lt;').replace('"', '&quot;') if isinstance(c, str) else c for c in r] for r in table])}); t.wait_for_selector('#useFile'); t.wait_for_timeout(200); t.select_option('#fileCurrency', 'EUR'); t.click('#useFile'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(300)
        check(t.evaluate('app.company.payroll_month') == 17000, 'wages from the file'); t.hover('.num[data-path="payroll_month"]'); check('cell B3' in t.inner_text('#origin'), t.inner_text('#origin')); check(t.evaluate('window.hurt') is None, 'hostile cell')
        check(not t.problems, t.problems)


def with_ai():
    """A pretend model on this computer: words, contradictions, the adversary and a letter; then the same model failing."""
    server = mock.start(); mock.Handler.seen.clear(); mock.Handler.draft = mock.DRAFT; everything = lambda: json.dumps(mock.Handler.seen, ensure_ascii=False)
    try:
        with page('1440', URL) as t:
            t.click('.which .mine'); t.click('[data-way=words]'); check(t.is_disabled('#readWords'), 'without a model it says so'); t.screenshot(path=str(SHOTS / 'other' / 'no_ai.png'))
            t.click('#where .quiet'); t.fill('#doorAddress', 'http://example.com/v1'); t.click('text=Use this one'); check('https' in t.inner_text('#sheet .problem'), 'an address in the clear is refused')
            t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300); check('what you write here' in t.inner_text('#where'), 'it says what goes, and where'); check(not mock.Handler.seen, 'nothing is sent before the person asks')
            t.fill('#words', mock.WORDS + ' We are nine people.'); t.click('#readWords'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(500); t.hover('.num[data-path="customers.0.share"]'); check('half of it' in t.inner_text('#origin'), 'the origin of a number is what was said'); check(t.evaluate('app.context.people') == 9, 'nine people')
            # the questions end for a reason, and the reason is said
            for _ in range(8):
                t.wait_for_function("!document.querySelector('#question').innerText.includes('Looking')", timeout=60000)
                if not t.locator('#question .ask1').count(): break
                t.click('#question .ask1 .quiet'); t.wait_for_timeout(150)
            check('last of our 6 questions' in t.inner_text('#question') or 'Nothing left' in t.inner_text('#question') and t.evaluate("document.querySelectorAll('.num[data-from=typical]').length") < 9, 'the limit is not told as «nothing left»: ' + t.inner_text('#question')[:160])

            # what does not add up stops everything until it is settled
            mock.Handler.draft = mock.TWICE; t.click('.which .mine'); t.click('[data-way=words]'); t.fill('#words', mock.TWO_RENTS); t.click('#readWords'); t.wait_for_selector('.check.must', timeout=60000); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'contradictions.png'))
            check(t.is_disabled('#go') and t.evaluate('app.blocked().length') >= 2, 'it cannot run'); t.click('#copy'); t.wait_for_timeout(200); check('does not add up' in t.inner_text('#copy'), 'nor travel in a link'); check(not re.search(r'[$€£]', t.inner_text('.tale')), 'no sign of a currency that nobody gave')
            t.select_option('#askCurrency', 'USD'); t.wait_for_timeout(900); t.click('.check.must .plain'); check('still add up to 120%' in t.inner_text('.check.must'), 'the same figures do not settle it'); t.fill('.check.must .box >> nth=1', '30'); t.click('.check.must .plain'); t.wait_for_timeout(900)
            check(t.evaluate('app.blocked().length') == 0 and not t.is_disabled('#go'), t.inner_text('#question')); check(abs(t.evaluate('app.company.customers.reduce((a,c)=>a+c.share,0)') - 1) < 1e-9, 'the shares add up'); mock.Handler.draft = mock.DRAFT

            # the adversary: names stay here, and nothing counts until it is accepted
            example(t, 'transport'); t.click('#go'); finish(t); years = t.evaluate('app.result.years.got_through'); needs = t.evaluate('app.result.blows.needed'); t.click('#t3'); t.wait_for_timeout(300); mock.Handler.seen.clear(); t.click('#adversary summary'); t.wait_for_function("document.getElementById('goes').textContent.length>50"); goes, notice = t.inner_text('#goes'), t.inner_text('#adversary'); check(all(x in goes for x in ('country: Ireland', 'people: 18', 'need its premises', 'machines and vehicles', 'supplier S2, workshop')), 'it shows exactly what goes'); check(all(x in notice for x in ('its country', 'how many people', 'what it buys', 'premises and its machines')), 'and the notice names it'); t.click('#seek'); again = "document.querySelector('#adversary').innerText.includes('Look again')"
            t.wait_for_function(again, timeout=60000); t.wait_for_timeout(1500); names = t.evaluate('[app.company.name,...app.company.customers.map(c=>c.name),...app.company.suppliers.map(s=>s.name)]'); check(not [n for n in names if n in everything()], 'no name travels')
            check(t.evaluate('app.result.blows.needed') == needs and t.evaluate('app.result.years.got_through') == years, 'the blows of the AI change nothing by themselves'); check(t.evaluate('app.result.library.every(b=>!b.proposed_by_ai)'), 'nor the list')
            first = t.evaluate('app.options.extra_blows.map(b=>[b.id,b.sentence])'); check(first, 'some leave it without cash'); t.click('#adversary .sets button >> nth=0'); t.wait_for_timeout(700); check(t.evaluate('Boolean(app.proposedSet)'), 'its year can be seen'); t.click('.tries .broke .quiet >> nth=0'); t.wait_for_timeout(300); finish(t); check(t.evaluate('!app.proposedSet'), 'and the new run starts clean'); t.wait_for_function('app.scope.play>=1&&app.result.proposed', timeout=30000); t.wait_for_timeout(300); check(t.evaluate("[...document.querySelectorAll('#story li')].every(l=>l.classList.contains('past'))"), 'the days that have passed stay lit'); check('The AI’s blow' in t.inner_text('.tri') and t.locator('.tri .name').count() >= 9, f"it is in the triangle, with the others: {t.inner_text('.tri')[-300:]}"); taken = t.evaluate('app.options.accepted'); check(len(taken) == 1 and t.evaluate('app.result.years.got_through') < years, 'once accepted, it counts'); its = t.evaluate('app.result.library.filter(b=>b.proposed_by_ai).map(b=>b.made_of?.length??1)'); check(its == [2], f'two events that come together count as one blow: {its}'); later, its_words = t.evaluate('(b=>[b.also.later,b.sentence])(app.options.extra_blows.find(b=>b.id===app.options.accepted[0]))'); check(later in (30, 15, 10, 20) and f'{later} days later' in its_words, f'with its days between, the ones it says: {later}, {its_words}')
            t.click('#adversary .sets button >> nth=0') if t.locator('#adversary .sets button').count() else None; t.click('#adversary >> text=Look again'); t.wait_for_timeout(300); t.wait_for_function(again, timeout=60000); t.wait_for_timeout(1500); after = dict(t.evaluate('app.options.extra_blows.map(b=>[b.id,b.sentence])')); check(taken[0] in after and after[taken[0]] == dict(first)[taken[0]], 'a second search does not take the place of the accepted one'); check(t.evaluate('app.options.accepted') == taken, 'nor its acceptance')

            mock.Handler.letter = 'We would like to talk about 94 of 100 years, because we get through them.'; mock.Handler.seen.clear()
            t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_timeout(700); check('Nothing was sent' in t.inner_text('#by'), 'our own text sends nothing'); t.click('#withModel'); t.wait_for_timeout(1500); check('passes our checks' in t.inner_text('#by'), 'a figure written by the model never reaches the screen'); check(' 94 of 100 years, because' not in t.input_value('#letter'), 'nor the text')
            check(not [n for n in names if n in everything()], 'no name in what the letters send')
            mock.Handler.letter = 'Our trade has quiet months and busy ones, and we prefer to talk about it while everything is calm.'; t.click('#withModel'); t.wait_for_timeout(1500); check(t.is_visible('#byModel') and 'quiet months' in t.inner_text('#byModel'), 'the words of the model are marked: ' + t.inner_text('#by')); t.select_option('#letterLang', 'es'); t.wait_for_timeout(700); check('Buenos días' in t.input_value('#letter'), 'letters in Spanish'); t.keyboard.press('Escape')
            check(not t.problems, t.problems)
            mock.Handler.mode = 'down'; t.click('#t1'); t.click('.which .mine'); t.click('[data-way=words]'); t.fill('#words', mock.WORDS); t.click('#readWords'); t.wait_for_function("document.querySelector('#p1 .problem').innerText.includes('did not answer')", timeout=60000)
            mock.Handler.mode = 'good'; mock.Handler.seen.clear(); t.click('[data-way=file]'); t.set_input_files('#file', {'name': 'Secret Client Ltd.csv', 'mimeType': 'text/csv', 'buffer': b'Item,Amount\nSales a month,42000\nCash,9000\n'}); t.wait_for_selector('.found'); t.click('#readFile'); t.wait_for_selector('#sendFile'); check(not mock.Handler.seen, 'it is shown before it goes'); t.click('#sendFile'); t.wait_for_selector('.tale', timeout=60000); check(mock.Handler.seen and 'Secret Client' not in everything(), 'the name of the file does not travel')
    finally:
        mock.Handler.mode = 'good'; mock.Handler.draft = mock.DRAFT; server.shutdown()


def broken_blow():
    """A proposal that the core cannot run is left out, and the others stay."""
    with page('1440', URL) as t:
        example(t, 'transport'); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(300)
        t.evaluate("()=>{const b=(id,type,size,more)=>({id,name:id,sentence:id,type,target:null,per_year:.1,size:{median:size/2,bad:size,max:size},duration:{median:90,bad:300},...more});app.addFound([b('bad','supplier_fails',1),b('good','demand_fall',.3)])}")
        t.wait_for_function('app.result.proposed', timeout=30000); check(t.evaluate('app.options.extra_blows.map(b=>b.id)') == ['good'] and t.evaluate('app.result.proposed.sets.length') > 0, 'the good one stays'); check(not t.problems, t.problems)


def without_network():
    """After the first visit everything works with the cable out, even if the page is loaded again."""
    with page('1440', URL) as t:
        t.evaluate("caches.open('site-of-somebody-else').then(c=>c.put('./x',new Response('theirs')))"); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(800); check(t.evaluate("caches.has('site-of-somebody-else')"), 'the store of another page is left alone'); mine = t.evaluate('new URL(".",location.href).pathname'); names = t.evaluate('caches.keys()'); check(any(f' {mine} ' in k for k in names), f'ours carries its address: {names}'); t.context.set_offline(True); t.reload(); t.wait_for_function('window.app&&app.ready', timeout=20000)
        t.click('#go'); finish(t); t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); t.keyboard.press('Escape')
        t.click('#t1'); t.click('.which .mine'); t.fill('#f_sales', '42000'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)


def report():
    """Two whole pages for every example, with nothing cut; and never the screen instead of the report."""
    import pymupdf
    sizes = []
    with page('1440', URL) as t:
        t.evaluate('()=>{window.print=()=>{window.printed=(window.printed??0)+1}}')      # in braces: Playwright calls any function that an expression returns
        for i, name in enumerate(('transport', 'cleaning', 'restaurant', 'bookshop', 'seller', 'laboratory')):
            example(t, name)
            t.click('#go'); check(t.is_disabled('#print'), 'no report before the whole result'); finish(t); t.click('#print'); t.wait_for_function(f'window.printed==={i + 1}', timeout=15000); t.emulate_media(media='print')
            out = SHOTS / 'other' / 'report.pdf'; t.pdf(path=str(out), prefer_css_page_size=True, print_background=True); pdf = pymupdf.open(out); words = re.sub(r'\s+', ' ', ' '.join(p.get_text() for p in pdf))
            check(len(pdf) == 2, f'example {i}: {len(pdf)} pages. It begins: {words[:200]}')
            # on the paper itself: the screen is wider, and there everything seems to fit
            sizes.append(t.evaluate("[...document.querySelectorAll('#report .content')].map(e=>+(e.style.zoom||1))"))
            for n, last in enumerate(('marked on the page', 'open this company again')): end, foot = pdf[n].search_for(last), pdf[n].search_for('For the owner and the accountant'); check(end and foot and end[-1].y1 <= foot[0].y0, f'example {i}, page {n + 1}: the end is cut or reaches the foot, at size {sizes[-1]}')
            check(min(sizes[-1]) >= .84, f'example {i}: too small to be read, {sizes[-1]}')
            if t.evaluate('app.result.blows.needed') == 0: check('No single blow' not in words and 'any two blows' not in words and 'accountant this week' in words, 'a company that needs no blow is told so')
            check(('First, the size of the hole' in words) == t.evaluate('Boolean(app.result.blows.sets[app.result.blows.main]?.bridge)'), f'example {i}: the bridge')
            for piece in ('not financial advice', 'invented', 'does not predict bankruptcy'): check(piece in words, f'example {i}: {piece}')
            if i == 0:
                check('it takes two blows' in words and '2026' in words, 'the headline and the date'); check('Pairs of blows' in words or 'no pair of the list was found' in words, 'what the plan leaves')
                for k, p in enumerate(pdf): p.get_pixmap(dpi=110).save(SHOTS / f'{14 + k}_report_page_{k + 1}.png')
            t.emulate_media(media='screen')
        check(not t.problems, t.problems)
    with page('1440', None, service_workers='block') as t:
        t.route('**/print.css', lambda r: r.abort()); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.evaluate('()=>{window.print=()=>{window.printed=1}}'); t.click('#go'); finish(t); t.click('#print'); t.wait_for_function("document.getElementById('print').textContent.includes('did not load')", timeout=15000)
        check(t.evaluate('window.printed') is None, 'without its style nothing is printed')
    return sizes


def access():
    """Keyboard, names for who cannot see, contrast, touch targets and calm motion."""
    with page('1440', URL, reduced_motion='reduce') as t:
        t.focus('#go'); t.keyboard.press('Enter'); finish(t); check(t.evaluate('app.scope.head') == 1, 'no sweep when motion is reduced')
        t.focus('#t2'); t.keyboard.press('ArrowRight'); check(t.evaluate('app.step') == 3, 'arrows move between steps'); check('Cash runs out on' in t.inner_text('#note') and t.evaluate('app.scope.play') == 1, 'the year is shown at once')
        check('cash runs out' in t.get_attribute('#ink', 'aria-label').lower(), 'the chart is told in words'); check(t.locator('.tri button:not(:disabled)').first.get_attribute('aria-label'), 'each square has a name')
        bare = t.evaluate("[...document.querySelectorAll('button,input,select,textarea,a')].filter(e=>e.checkVisibility({contentVisibilityAuto:true})&&!(e.innerText||e.getAttribute('aria-label')||e.labels?.length||e.title)).map(e=>e.outerHTML.slice(0,80))"); check(not bare, bare)
        low = t.evaluate("""()=>{const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},rgb=s=>s.match(/[\\d.]+/g).map(Number),bad=[];
          for(let k=1;k<=5;k++){app.go(k);for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('.unseen,canvas,svg,option')||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.matches('.tri button,.tri *'))continue;let b=e,bg;do{bg=rgb(getComputedStyle(b).backgroundColor);b=b.parentElement}while((bg[3]??1)<.9&&b);if((bg[3]??1)<.9)bg=[18,56,60];const s=getComputedStyle(e),a=L(rgb(s.color)),z=L(bg),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),big=parseFloat(s.fontSize)>=24;if(r<(big?3:4.5))bad.push(e.className+' «'+e.innerText.slice(0,20)+'» '+r.toFixed(2))}}return [...new Set(bad)].slice(0,8)}"""); check(not low, f'contrast: {low}')
        check(not t.problems, t.problems)
    with page('phone', URL) as t:
        t.click('#go'); finish(t); small = []
        for k in range(1, 6):
            t.click(f'#t{k}'); t.wait_for_timeout(200); small += t.evaluate("k=>[...document.querySelectorAll('button,summary,select,input:not([type=range])')].filter(e=>e.offsetParent&&!e.disabled&&!e.closest('.tri')).map(e=>e.type==='checkbox'?e.closest('label'):e).map(e=>[k,e.innerText.slice(0,24)||e.id||e.className,Math.round(e.getBoundingClientRect().height)]).filter(x=>x[2]<24)", k)
        check(not small, f'too small to touch: {small}')


def words():
    """CLAIMS.md: what the page may never say, in any step and for any example. The words of the sources are theirs."""
    never = re.compile(r'\b(probabilit\w*|likelihood|odds|insolven\w*|guarante\w*|risk[- ]free|approved by|the first (?:tool|stress)|the only (?:tool|one)|monte carlo|percentile|frontier|committed|unbreakable|dies|p\d\d)\b|what breaks first|chance of failing|safe from|brings? it down|breaks it|this computer|years come back|sets apart', re.I)
    with page('1440', URL) as t:
        for i in range(6):
            t.evaluate('i=>app.choose(app.core.examples[i])', i); t.wait_for_timeout(300); t.click('#go'); finish(t)
            for k in range(1, 6):
                t.click(f'#t{k}'); t.wait_for_timeout(120); t.evaluate("document.querySelectorAll('#panel details').forEach(d=>{d.open=true})"); said = never.findall(t.evaluate("[...document.body.querySelectorAll('*')].filter(e=>!e.closest('.blow .in')&&!e.children.length&&e.checkVisibility()).map(e=>e.textContent).join(' ')")); check(not said, f'example {i}, step {k}: {said}'); check('NaN' not in t.inner_text('body') and 'undefined' not in t.inner_text('body') and 'Infinity' not in t.inner_text('body'), f'example {i}, step {k}: a hole in the text')
        t.click('#t5'); proof = t.inner_text('#p5'); figures = json.loads((SHOTS.parent.parent / 'evidence/real-engine/for_page.json').read_text(encoding='utf8')); bars = [f"{round(b['share'] * 100, 1):g}%" for b in figures['blows']['bars']]; rest = f"{round((1 - figures['blows']['bars'][0]['share']) * 100, 1):g}%"; check(all(x in proof for x in (*bars, rest, '35,914', '6.2%', '5.8%', '5.1%', '0%', 'kinder than reality', 'does not predict bankruptcy')) and 'simpler version' not in proof, f'step 5 has the figures of the evidence, without opening anything: {bars}'); reader = t.inner_text('#proof .exam'); check(all(x in reader for x in ('92.5%', '80.6%', '1.3%', '11.5%', '15 of 15')), 'and the exam of the reader, beside the ruler: ' + reader); t.click('#p5 details summary'); claims = re.sub(r'\s+', ' ', (SHOTS.parent.parent / 'CLAIMS.md').read_text(encoding='utf8')); same = re.search(r'every day in ([\d,]+ of [\d,]+) random companies', claims)[1]; check(same in t.inner_text('#p5 details'), f'and how two programs agree, folded: {same}'); chart = t.get_attribute('#proof svg', 'aria-label'); check(all(f"{b['shown']:.2f}" in chart for b in figures['ruler']['bars'] if b['id'] in ('b', 'altman', 'months_of_cash', 'regression')), chart)
        check('not financial advice' in t.inner_text('footer'), 'the limits are always at the foot'); check(not t.problems, t.problems)


def without_sales():
    """If the library of sales does not arrive, a formula takes its place and nothing says that a real business lived those years."""
    with page('1440', None, service_workers='block') as t:
        t.route('**/library.json', lambda r: r.abort()); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.click('#go'); finish(t); check(t.evaluate('app.result.settings.sales_from') == 'formula', 'the formula'); said = t.inner_text('#p2'); check('made with a formula' in said and 'lived by real' not in said, said)


def words_apart():
    """No text of the chart over another, in every pair of blows of the six examples and of the ideas of the AI, on a computer and on a phone: 13 px of height, and the width that the canvas itself measures."""
    LOOK = r"""()=>{const c=CanvasRenderingContext2D.prototype,real=c.fillText,{scope,result}=app,bad=[];let boxes=[];
      c.fillText=function(s,x,y){const w=this.measureText(s).width,h=parseFloat(/([\d.]+)px/.exec(this.font)[1]),l=this.textAlign==='right'?x-w:this.textAlign==='center'?x-w/2:x;if(s.trim())boxes.push([l,y-h*.72,l+w,y+h*.1,s]);return real.apply(this,arguments)};
      try{[...result.blows.sets,...(result.proposed?.sets??[])].forEach((set,k)=>{app.openSet(set);scope.play=1;boxes=[];scope.draw();for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j],w=Math.min(a[2],b[2])-Math.max(a[0],b[0]),h=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(w>2&&h>2)bad.push([k,a[4],b[4],Math.round(w)+'x'+Math.round(h)])}})}finally{c.fillText=real}
      return [result.blows.sets.length,bad]}"""
    seen, all_ = 0, []
    for size in ('1440', 'phone'):
        with page(size, URL) as t:
            t.wait_for_function('window.app&&app.ready')
            for name in ('transport', 'cleaning', 'restaurant', 'seller', 'bookshop', 'laboratory'):
                example(t, name); t.click('#go'); finish(t); t.click('#t3'); t.click('#seek'); t.wait_for_function("document.getElementById('adversary').innerText.includes('all that were recorded')", timeout=60000); t.wait_for_timeout(300)
                n, bad = t.evaluate(LOOK); seen += n; all_ += [[size, name, *b] for b in bad]
            check(not t.problems, t.problems)
    check(not all_, f'{len(all_)} in {seen} years: {all_[:12]}'); return f'{seen} years looked at'


def one_company_at_a_time():
    """Going from one company to another, frame by frame: never the result of one beside the name of the other, and nothing written twice. And with quick hands."""
    with page('1440', URL) as t:
        t.wait_for_function('window.app&&app.ready')
        t.evaluate("""()=>{window.places=[];const see=()=>{const d=document.querySelectorAll('#dials .dial .after');if(app.state==='run'&&d.length===2)places.push([...d].map(x=>{const r=x.getBoundingClientRect();return Math.round(r.left*2)/2+','+Math.round(r.top*2)/2}).join(' '));window.placing=requestAnimationFrame(see)};see()}""")
        t.click('#go'); finish(t); places = t.evaluate('cancelAnimationFrame(placing),places'); check(len(places) > 10 and len(set(places)) == 1, f'the words beside the two numbers move when these arrive: {sorted(set(places))}'); t.click('#t1'); t.wait_for_timeout(600)
        t.evaluate("""()=>{window.seen=[];const see=()=>{seen.push([document.querySelector('#p1 h2')?.innerText,document.querySelector('#p1 .tale')?.innerText,document.getElementById('dials').getClientRects().length>0&&/of 100/.test(document.getElementById('dials').innerText)]);window.watching=requestAnimationFrame(see)};see()}""")
        t.click('.which >> text=Office cleaning'); t.wait_for_timeout(1500); seen = t.evaluate('cancelAnimationFrame(watching),seen'); new = [s for s in seen if s[0] and 'Larkfield' in s[0]]; check(len(new) > 20 and len(new) < len(seen), f'{len(new)} of {len(seen)} frames'); check(len({s[1] for s in new}) == 1, {s[1] for s in new}); check(not any(s[2] for s in new), 'the result of the other company was still there')
        check('Tax on profits takes' in new[0][1], new[0][1]); t.evaluate("()=>{app.choose(app.core.examples.find(e=>e.id==='restaurant'));app.start()}"); finish(t); name = t.evaluate('app.company.name'); t.click('#t1'); check(name in t.inner_text('#p1') and t.evaluate("app.company.name===app.run.company.name"), t.inner_text('#p1')[:200])
        t.evaluate("()=>{for(const id of ['cleaning','seller','transport'])app.choose(app.core.examples.find(e=>e.id===id))}"); t.wait_for_timeout(1500); check('Ballintubber' in t.inner_text('#p1') and t.evaluate("app.run.company.name").startswith('Ballintubber') and t.evaluate("app.state==='idle'&&app.step===1"), 'the last one wins'); check(not t.problems, t.problems)


def same_date(t, name):
    """What the engine says of an idea of the AI, the row under it, the big figure and the year that is played tell of the same day and the same money."""
    n = 0
    names = t.evaluate("Object.fromEntries(app.result.proposed?.library.filter(b=>b.proposed_by_ai).map(b=>[b.sentence.replaceAll(' %','%'),b.name])??[])")
    for text in t.locator('.tries .broke').all_inner_texts():
        when = re.search(r'runs out of cash on (\d+ \w+)', text)[1]; partner = re.search(r'Together with «([^»]+)»', text); idea = names.get(text.split('\n')[0].strip()); check(idea, f'{name}: no year of its own for «{text[:90]}»: {list(names)}')
        rows = t.locator('#adversary .sets button'); alone = f'with «{idea}»'
        row = rows.filter(has_text=re.compile('^' + re.escape(partner[1]), re.I)).filter(has_text=re.compile(re.escape(alone), re.I)) if partner else rows.filter(has_text=re.compile('^' + re.escape(idea), re.I))
        if not partner and not row.count(): continue          # alone it is enough: its year is the one that was judged
        check(row.count() == 1, f'{name}: {row.count()} rows for «{idea}» with «{partner and partner[1]}»: {rows.all_inner_texts()}'); days = int(re.search(r'(\d+)\s*$', row.inner_text())[1]); row.click(); t.wait_for_timeout(4300)
        got = t.evaluate('(()=>{const {set}=app.shown();return {out:set.ran_out_date,lasts:set.lasts,missing:set.hole.deepest}})()'); note, dial = t.inner_text('#note').replace('\n', ' '), t.inner_text('#dials'); figure = float(re.search(r'\d[\d,.]*', re.sub(r'(?i)^[^\n]*blows?[^\d]*', '', dial))[0].replace(',', '').rstrip('.'))
        check((when in note or not t.is_visible('#note')) and got['out'] == when, f'{name}: the idea says {when}, the year that is played {got["out"]}, and beside it: {note}'); check(got['lasts'] == days, f'{name}: the row says {days} days and the year {got}'); check(abs(figure - got['missing']) <= .02 * got['missing'] + 1, f'{name}: {figure} against {got}'); n += 1
    return n


def recorded():
    """Without a model, the six examples show ideas and paragraphs that were kept, and say so. The engine judges them live, and a company of one's own never gets them."""
    kept = json.loads((SHOTS.parent / 'recorded.json').read_text(encoding='utf8')); told = f"recorded on {kept['on']} with {kept['model']}"; found = {}
    pairs = 0
    with page('1440', URL) as t:
        out = []; t.on('request', lambda r: out.append(r.url))
        for name in kept['examples']:
            example(t, name); t.click('#go'); finish(t); years = t.evaluate('app.result.years.got_through'); t.click('#t3'); t.wait_for_function("document.getElementById('adversary')?.innerText.includes('recorded on')", timeout=20000); check(told in t.inner_text('#adversary') and 'No model is connected' in t.inner_text('#adversary'), t.inner_text('#adversary'))
            t.click('#seek'); t.wait_for_function("document.getElementById('adversary').innerText.includes('all that were recorded')", timeout=60000); t.wait_for_timeout(1200); said_ = t.inner_text('#adversary'); check(told in said_ and re.search(r'The engine judged \d+ ideas in \d rounds(, and \d+ more did not pass the checks: |, )all that were recorded', said_), said_); check(t.evaluate('app.result.years.got_through') == years, 'they change nothing by themselves'); found[name] = said_
            if t.locator('.tries .broke').count(): check('runs out of cash on' in said_, 'judged live')
            pairs += same_date(t, name)
            if name == 'transport': partner = re.search(r'Together with «([^»]+)»', said_)[1]; idea = t.evaluate("app.result.proposed.library.find(b=>b.proposed_by_ai&&b.sentence.replaceAll(' %','%')===document.querySelector('.tries .broke p,.tries .broke b,.tries .broke strong').innerText.trim())?.name??''"); t.locator('#adversary .sets button').filter(has_text=re.compile('^' + re.escape(partner), re.I)).filter(has_text=re.compile(re.escape(idea), re.I)).first.click(); t.wait_for_timeout(4600); t.mouse.move(3, 3); t.eval_on_selector('#adversary', 'e=>e.scrollIntoView()'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / '12_a_blow_nobody_listed.png'))
            if not t.locator('.tries .broke').count(): check('None of its proposals leaves it without cash' in said_, said_)
        # while they are on their way there is no button, and none that opens something else
        t.context.route('**/recorded.json', lambda r: (time.sleep(1.5), r.continue_())); t.goto('about:blank'); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.evaluate("navigator.serviceWorker.getRegistrations().then(a=>Promise.all(a.map(r=>r.unregister()))).then(()=>caches.keys()).then(k=>Promise.all(k.map(x=>caches.delete(x))))"); t.goto('about:blank'); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.click('#go'); finish(t); t.click('#t3')
        early = t.evaluate("[!!document.getElementById('bringing'),!!document.getElementById('seek')]"); check(early == [True, False] or early == [False, True] and 'Judge its ideas now' in t.inner_text('#seek'), f'the button of another thing: {early}'); t.click('#seek'); t.wait_for_function("document.getElementById('adversary').innerText.includes('all that were recorded')", timeout=60000); check(not t.is_visible('#sheet'), 'nothing else opens'); t.context.unroute('**/recorded.json'); bringing_seen = early[0]
        example(t, 'transport'); t.click('#go'); finish(t); t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200"); t.wait_for_timeout(300); check(t.inner_text('#withModel') == 'Add the paragraph of a model', t.inner_text('#withModel')); before = t.input_value('#letter'); t.click('#withModel'); t.wait_for_function("!document.getElementById('byModel').hidden", timeout=20000)
        check(told in t.inner_text('#by') and t.input_value('#letter') != before, t.inner_text('#by')); t.mouse.move(3, 3); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / '13_letters.png')); t.select_option('#letterLang', 'es'); t.wait_for_timeout(700); check(t.inner_text('#withModel') == 'Connect a model', 'it was kept only in English'); t.keyboard.press('Escape')
        t.click('#t1'); t.click('.which .mine'); t.fill('#f_sales', '42000'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('.tale'); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(900); check('recorded' not in t.inner_text('#adversary'), 'a company of one\'s own has nothing recorded')
        check(all(u.startswith(URL) or u.startswith(('blob:', 'data:')) for u in out), [u for u in out if not u.startswith(URL)][:3]); check(not t.problems, t.problems)
    check(pairs >= 4, f'only {pairs} ideas with a partner were compared'); return {k: v for k, v in found.items() if os.environ.get('SAY')} or f'{pairs} ideas compared with their row and their year; ' + ('the wait was seen' if bringing_seen else 'the wait was NOT seen')


def small_reader():
    """The reader of the browser. With its door closed nothing of it exists. Open, with its real files: nothing is asked for on arrival, it is downloaded, paused, taken up again, it reads on the graphics card, and nothing is used before the person has seen it.
    FILES=<folder with the 15 packed files>; without them, or without a graphics card, only the first part is tried."""
    import shutil, subprocess, tempfile, urllib.request
    root = SHOTS.parent.parent
    with page('1440', None) as t:
        out = []; t.on('request', lambda r: out.append(r.url)); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(1500); t.click('.which .mine'); t.click('[data-way=words]'); t.wait_for_timeout(400)
        check(not t.evaluate("(async()=>(await import(new URL('config.js',location.href))).READER_FILES)()"), 'this copy has its door open: build it without READER_FILES'); check(not t.locator('#reader').count() and 'needs a model' in t.inner_text('#where'), 'no door'); check(not [u for u in out if '/reader/' in u or '.gz' in u], out); check('reader/' not in t.evaluate(r"fetch('sw.js').then(r=>r.text()).then(s=>s.split('\n')[1])"), 'nor among what is kept')
    files = pathlib.Path(os.environ.get('FILES', str(pathlib.Path(__file__).resolve().parents[2] / 'reader-files')))
    if not (files / 'ort.wasm.gz').exists(): return 'only with the door closed: the files of the model are not here'
    copy = pathlib.Path(tempfile.mkdtemp(prefix='stress_reader_')); quiet = {'stdout': subprocess.DEVNULL, 'stderr': subprocess.DEVNULL}; seen = lambda: [x for x in json.load(urllib.request.urlopen('http://127.0.0.1:8944/seen')) if x[1].startswith('/files') and x[0] == 'GET']
    subprocess.run(['node', 'web/build.ts'], cwd=root, env={**os.environ, 'OUT': str(copy), 'READER_FILES': 'http://127.0.0.1:8944/files/'}, check=True, **quiet)
    servers = [subprocess.Popen(['node', 'web/serve.ts', '8143', 'page'], cwd=root, env={**os.environ, 'DIST': str(copy)}, **quiet), subprocess.Popen(['node', 'model/measure/site.mjs', '--files', str(files), '--port', '8944', '--cors', '--slow', '40000000'], cwd=root, **quiet)]
    words = 'We are Tinder & Loaf, a small bakery in Orrindale, nine people with my cousin. We sell about 62,000 a month, all in CAD. The Marrow Street Hotel is a third of our sales and pays after 60 days. Flour from the mill costs 14,000 a month. Wages are 21,000 a month with everything, the rent is 4,200 a month and the van is 900 a month. We have 31,000 in the bank and we pay 1,150 a month for the oven, 26 months to go.'
    try:
        time.sleep(2)
        with page('1440', None, flags=('--enable-unsafe-webgpu', '--force_high_performance_gpu')) as t:
            out, bodies = [], []; t.on('request', lambda r: (out.append(r.url), bodies.append(r.post_data or ''))); home = 'http://127.0.0.1:8143/page/'; t.goto(home); t.wait_for_function('window.app&&app.ready'); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(1500)
            check(not seen() and not [u for u in out if '/page/reader/' in u], 'a first visit asks for nothing of the reader')
            t.click('.which .mine'); t.wait_for_selector('[data-way=words]'); check(t.evaluate("[...document.querySelectorAll('[data-way]')].map(b=>b.dataset.way).join()") == 'form,file,words', 'the form goes first'); check(t.is_visible('#f_sales'), 'and is what opens'); t.click('[data-way=words]'); t.wait_for_function("document.getElementById('reader')?.innerText.length>90&&!document.getElementById('reader').innerText.includes('Looking at the graphics card')", timeout=20000); said_ = t.inner_text('#reader')
            if not t.locator('#readerGo').count(): check('The form does the same job' in said_, said_); return 'no graphics card that it can use here: ' + said_[-160:]
            for piece in ('Nothing leaves this computer', '309 MB', '80 right and 2 wrong of every 100', '11 of every 100 lines', 'Check every line before going on'): check(piece in said_, piece)
            check(not seen(), 'nor when its door is opened'); t.click('#readerGo'); check('few sentences' in t.inner_text('#p1 .problem') and not seen(), 'first something to read'); t.fill('#words', words); t.screenshot(path=str(SHOTS / 'other' / 'small_reader.png')); t.click('#readerGo')
            went_on = []
            for wait in (1500, 900, 700, 500):                # until a pause falls in the middle of a file: it can also fall between two
                t.wait_for_selector('#readerPause', timeout=20000); t.wait_for_timeout(wait); t.click('#readerPause')
                t.wait_for_selector('#readerGo', timeout=20000); check('Go on with the download' in t.inner_text('#readerGo') and 'What arrived is kept' in t.inner_text('#reader'), t.inner_text('#reader')); n = len(seen()); t.wait_for_timeout(2500); check(len(seen()) == n and t.locator('#readerGo').count(), 'a pause stops it'); asked = [x[1] for x in seen()]; t.click('#readerGo'); t0 = time.time()
                while len(seen()) == n and time.time() - t0 < 10: t.wait_for_timeout(50)
                next_ = seen()[n]; check(next_[2] or next_[1] not in asked, f'a file that had started to arrive is asked for again from its beginning: {next_} after {asked[-3:]}'); went_on.append(next_[2])
                if next_[2]: break
            check(any(went_on), f'no pause fell in the middle of a file: {went_on}')
            t.wait_for_function("document.getElementById('readerGo')?.innerText==='Read them here'", timeout=150000); t0 = time.time(); t.click('#readerGo'); t.wait_for_selector('#r_use', timeout=150000); took = time.time() - t0
            check(t.input_value('#r_sector') == '' and t.input_value('#r_sales') == '', 'the trade and the sales are asked, with nothing chosen'); said_ = t.inner_text('#p1'); check('80 right and 2 wrong' in said_ and '11 of every 100 lines' in said_ and 'Wages are 21,000' in said_, 'the sentences of the exam, and each line with its words'); t.screenshot(path=str(SHOTS / 'other' / 'small_reader_review.png'))
            def refused(piece): t.click('#r_use'); t.wait_for_timeout(250); check(piece in t.inner_text('#p1'), f'{piece}: ' + ' '.join(t.locator('#p1 .problem').all_inner_texts()))
            company = t.evaluate('app.company.name'); refused('Choose what the business does'); t.select_option('#r_sector', index=1); refused('Write everything you sell'); t.fill('#r_sales', '62,000')
            loans = t.locator('[data-line^="loans."] select'); check(loans.count() >= 1, 'this text has a loan')
            refused('Say what'); [loans.nth(i).select_option('loan') for i in range(loans.count())]; check(t.evaluate('app.company.name') == company, 'nothing was used until now'); t.click('#r_use'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(500)
            got = t.evaluate('[Math.round(app.company.revenue_per_day*30.4375),Math.round(app.company.payroll_month),Math.round(app.company.rent_month),app.company.currency,app.company.loans.length]'); check(got[0] == 62000 and got[3] == 'CAD' and got[4] >= 1, got); check(not [b for b in bodies if b] and not [u for u in out if 'Tinder' in u or 'Marrow' in u], 'nothing was sent')
            check(t.evaluate(r"caches.keys().then(async ks=>{for(const k of ks)if(!k.startsWith('reader-files'))for(const r of await (await caches.open(k)).keys())if(/reader\/|\.gz/.test(r.url.replace('/ai/reader','')))return r.url;return ''})") == '', 'the page does not keep them too')
            n = len(seen()); t.goto('about:blank'); t.goto(home); t.wait_for_function('window.app&&app.ready'); t.click('.which .mine'); t.click('[data-way=words]'); t.wait_for_selector('#readerGo', timeout=20000); check('already here' in t.inner_text('#reader') and len(seen()) == n, 'the second time it is here'); t.click('#readerForget'); t.wait_for_function("document.getElementById('readerGo')?.innerText.startsWith('Download it')", timeout=20000); odd = [p for p in t.problems if not ('.gz' in p and 'ERR_ABORTED' in p)]; check(not odd, odd)      # the pause cuts a request: that is what it is for
            return f'read in {took:.1f} s; {got}; it went on with {went_on}'
    finally:
        for s_ in servers: s_.terminate()
        shutil.rmtree(copy, ignore_errors=True)


def hidden_file():
    """A real workbook with a hidden sheet, row and column and a comment, read with a model: nothing of them leaves, and what leaves is what was shown. Needs openpyxl."""
    from openpyxl import Workbook
    from openpyxl.comments import Comment
    book = Workbook(); s = book.active; s.title = 'Ledger77'
    for row in (['Item', 'Monthly', 'Partner split'], ['Sales', 52000, 7654321], ['Wages', 17000, 7654322], ['PrivateRow', 7654323, None], ['Rent', 4000, None], ['Loan balance', 90000, None], ['Loan', 90000, None], ['Credit line', -30000, None], ['Purchases', '(35%)', None], ['Cash at bank', 33000, None], ['Rent received', 500, None]): s.append(row)
    s.row_dimensions[4].hidden = True; s.column_dimensions['C'].hidden = True; s['B2'].comment = Comment('PrivateComment 7654324', 'x')
    for (cell,) in s.iter_rows(min_row=2, min_col=2, max_col=2): cell.number_format = '#,##0 [$€-407]' if isinstance(cell.value, int) else 'General'
    p = book.create_sheet('PrivateArchive'); p.sheet_state = 'veryHidden'; p.append(['PrivateSheet', 7654325]); out = io.BytesIO(); book.save(out)
    server = mock.start(); mock.Handler.seen.clear()
    try:
        with page('1440', URL) as t:
            t.click('.which .mine'); t.click('[data-way=words]'); t.click('#where .quiet'); t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300); t.click('[data-way=file]')
            t.set_input_files('#file', {'name': 'Partner book.xlsx', 'mimeType': 'x/y', 'buffer': out.getvalue()}); t.wait_for_selector('.found'); said = t.inner_text('#fileAfter'); check('1 sheet, 1 row and 1 column' in said, said[:400]); check('765432' not in said and 'Private' not in said, 'nor is it shown')
            check(t.input_value('#fileCurrency') == 'EUR', 'the format of the cells says the currency'); t.set_viewport_size({'width': 1440, 'height': 1400}); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'hidden_file.png')); ticked = t.evaluate("[...document.querySelectorAll('.found input[type=checkbox]')].map(i=>[i.ariaLabel.slice(4),i.checked,i.disabled])"); check([x[0] for x in ticked if x[1]] == ['Sales', 'Wages', 'Rent', 'Loan balance', 'Cash at bank'] and ['Credit line', False, True] in ticked, ticked)
            t.click('#useFile'); check('still owed' in t.inner_text('#p1 .problem'), 'what is owed is not what is paid'); t.click('#readFile'); t.wait_for_selector('#sendFile'); shown = t.inner_text('#exactFile'); check(not mock.Handler.seen and '52000' in shown, 'first it is shown')
            t.click('#sendFile'); t.wait_for_selector('.tale', timeout=60000); sent = json.dumps(mock.Handler.seen, ensure_ascii=False); check(not [w for w in ('765432', 'Private', 'Partner', 'Ledger77') if w in sent], 'nothing hidden and no name leaves'); check(any(m['content'] == shown for b in mock.Handler.seen for m in b['messages']), 'what was shown is what went'); check(not t.problems, t.problems)
    finally: server.shutdown()


def front_door():
    """What somebody meets before the page: a shared link, a wrong address, a slow line. And the step of the checks whole on one screen."""
    with page('1440', URL) as t:
        said = t.evaluate("Object.fromEntries([...document.querySelectorAll('meta[property],meta[name]')].map(m=>[m.getAttribute('property')??m.name,m.content]))"); check(all(said.get(k) for k in ('description', 'og:title', 'og:description', 'og:image', 'og:image:alt', 'twitter:card')), said)
        size = t.evaluate("async()=>{const i=new Image();i.src=document.querySelector('meta[property=\"og:image\"]').content;await i.decode();return [i.naturalWidth,i.naturalHeight]}"); check(size == [1200, 630], f'the image of a shared link: {size}')
        for link in t.evaluate("[...document.querySelectorAll('link[href]')].map(l=>l.href)"): check(t.request.get(link).ok, link)
        t.click('#t5'); t.wait_for_timeout(300); fits = t.evaluate("(()=>{const p=document.getElementById('panel'),e=document.querySelector('.proof .exam').getBoundingClientRect(),s=document.getElementById('scope').getBoundingClientRect();return [p.scrollHeight-p.clientHeight,Math.round(s.bottom-e.bottom)]})()"); check(fits[0] <= 0 and fits[1] >= 0, f'step 5 is seen whole: {fits}')
        check(not t.problems, t.problems); answer = t.goto(URL + 'there/is/nothing'); check(answer.status == 404 and 'no page at this address' in t.inner_text('body'), 'a wrong address says so'); t.screenshot(path=str(SHOTS / 'other' / '404.png'))
    for size in ('1366', 'tablet', 'phone'):
        with page(size, URL) as t:
            box = t.evaluate("(()=>{const a=document.getElementById('ask').getBoundingClientRect(),r=document.querySelector('.readout').getBoundingClientRect();return [Math.round(a.top-r.top),Math.round(r.bottom-a.bottom)]})()"); check(min(box) >= -2, f'{size}: the question fits in its strip: {box}')
            t.click('#t5'); t.wait_for_timeout(300); check('Not checked on small companies' in t.inner_text('#note'), f'{size}: what was not checked is said, also before a run'); check('The AI that reads your words' in t.inner_text('body'), f'{size}: the exam of the reader is there'); check(not t.problems, t.problems)
    with page('1440', None, service_workers='block') as t:
        t.goto(URL + '404.html'); check(not t.problems, t.problems)
        held = []; t.route('**/library.json', lambda r: held.append(r)); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.wait_for_timeout(300); check(held, 'the sales are on their way'); t.click('#go'); t.wait_for_timeout(700); figures = t.locator('#dials .n').all_inner_texts(); check(len(figures) == 2 and not any(f.strip() for f in figures), f'no figure before there are years: {figures}'); held[0].continue_(); finish(t); check(t.evaluate('app.scope.waiting') is None, 'the wait ends')


def evidence():
    with page('1440', None) as t:
        t.goto(URL + 'evidence.html'); check(t.locator('details').count() > 20, 'blows and protections with their sources'); whose = t.evaluate("[...document.querySelectorAll('#blows summary span')].map(s=>s.innerText)"); check(len(whose) == 15 and all(', each ' in w or ', the company' in w for w in whose), f'each chance says whose it is: {whose}'); check(not re.search(r'\]\(|%[A-Z_]+%', t.inner_text('body')), 'no link left as text'); check(t.evaluate("[...document.links].every(a=>a.getAttribute('href'))"), 'no empty link'); heads = t.evaluate("[...document.querySelectorAll('section')].map(s=>s.id)"); check(heads.index('engine-test') < heads.index('first'), 'the page\'s own engine first, the first program as history')
        both = t.inner_text('#engine-test'); check('First run' in both and 'Second run' in both and '07:01' in both and '10:38' in both and 'blind review found errors' in both, 'the two runs, with their dates and why'); who = t.inner_text('#reviews'); check(all(x in who for x in ('No person has reviewed it yet', '133', '55', '71', 'stranger', 'auditor')), 'and who tried to break it: ' + who[:300])
        for link in set(t.evaluate("[...document.querySelectorAll('a[href^=\"evidence/\"]')].map(a=>a.href)")): check(t.request.get(link).ok, link)
        t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'evidence.png')); check(not t.problems, t.problems)


TESTS = {**{f'route {s}': (lambda s=s: route(s)) for s in SIZES}, 'bridge': bridge, 'slider': slider, 'numbers': numbers, 'switches': switches, 'plans': plans, 'own company': own_company, 'without sales': without_sales, 'with AI': with_ai, 'broken blow': broken_blow, 'without network': without_network, 'report': report, 'access': access, 'words': words, 'evidence': evidence, 'words apart': words_apart, 'one company at a time': one_company_at_a_time, 'recorded': recorded, 'small reader': small_reader, 'hidden file': hidden_file, 'front door': front_door}
if __name__ == '__main__':
    wanted, failed = ' '.join(sys.argv[1:]), 0
    for name, test in TESTS.items():
        if wanted and wanted not in name: continue
        t0 = time.time()
        try: note = test(); print(f'ok    {name} ({time.time() - t0:.0f} s) {json.dumps(note) if note else ""}', flush=True)
        except Exception as error: failed += 1; print(f'FAIL  {name}: {str(error)[:600]}', flush=True)
    sys.exit(1 if failed else 0)
