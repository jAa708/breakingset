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
import traceback
import zipfile

import mock
from browser import SIZES, page

URL = os.environ.get('PAGE', 'http://127.0.0.1:8131/somefolder/')
WEB = pathlib.Path(__file__).resolve().parent.parent
SHOTS = WEB / 'shots'
for folder in ('', 'other', *[s for s in SIZES if s != '1440']): (SHOTS / folder).mkdir(parents=True, exist_ok=True)
DONE = "app.state==='done' && app.result.plans && app.result.plans.final!==false && app.result.why && app.result.blows && app.result.blows.final!==false && app.result.range && app.result.counts"


def check(ok, what):
    if not ok: raise AssertionError(what)


def finish(t):
    try: t.wait_for_function(DONE, timeout=120000)
    except Exception: raise AssertionError('it did not finish: ' + json.dumps(t.evaluate("({state:app.state,step:app.step,notice:app.notice,ms:app.ms,has:Object.keys(app.result),blocked:app.blocked().length})")) + ' ' + str(t.problems)[:300]) from None


def to_last(t):
    """The slider at its last step."""
    t.evaluate("()=>{const s=document.getElementById('slider'),p=app.result.plans;s.value=Math.ceil(1000*(p.plans[p.slider.at(-1)].money*1.02/s.dataset.top)**(1/2.4));s.dispatchEvent(new Event('input'))}")


def example(t, k):
    """By its place, or by its name when the test needs that one: their order may change."""
    t.evaluate("k=>app.choose(typeof k==='number'?app.core.examples[k]:app.core.examples.find(e=>e.id===k))", k); t.wait_for_timeout(400)


def mine(t, way=None):
    """Into the form as a person does: whichever of its doors is on the screen."""
    for door in ('#mine', '.which .mine', '#mineToo'):
        if t.locator(door).count() and t.is_visible(door): t.click(door); break
    else: raise AssertionError('no door to one\'s own company here')
    t.wait_for_selector('#formTitle', state='attached')
    if way: t.click(f'[data-way={way}]')


JUDGED = "!document.getElementById('playing')&&!!document.querySelector('#adversary .tries')"      # every idea of the AI has been played
OWN = URL + '?model=own'                             # the way of technical people, told in the evidence page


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
        check(ms['first'] < 1000, f'first curve in {ms["first"]} ms'); check(ms['blows_soon'] < 6000 and ms['plans_soon'] < 14000, f'the first round, on a laptop that others use: {ms}'); check(ms['whole'] < 45000, f'whole result in {ms["whole"]} ms')
        check(t.evaluate('app.result.blows.needed') == 2 and 'With steady sales, it takes 2 blows to leave it without cash' in said(t) and 'counts as one' in said(t) and 'simulated years' in said(t), said(t))
        check(t.inner_text('#p2 .measure span >> nth=0') == 'Weak sales, no blow', 'what the blows do not explain is the first line of the list'); check(t.locator('#p2 details[open]').count() == 0, 'the rest is one level down'); check('need no blow' in t.inner_text('#p2 h2') and '€105,000' in t.inner_text('#p2') and 'not what they sell' in t.inner_text('#p2'), 'the answer in a sentence, the normal year, and whose sales they are')
        notes = t.evaluate("[...document.querySelectorAll('.dial small')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})"); wide = t.evaluate('document.documentElement.clientWidth')
        check(all(n[0] >= 0 and n[2] <= wide for n in notes) and (len(notes) < 2 or notes[0][2] <= notes[1][0] or notes[0][3] <= notes[1][1]), f'the notes under the figures are cut or one over the other: {notes} in {wide}')
        t.click('#go'); t.mouse.move(3, 3); t.wait_for_timeout(1300); shot('two_blows_playing'); t.wait_for_timeout(3000); shot('two_blows'); recovers = t.evaluate('app.shown().set.hole.recovers')
        check(re.search(r'Two blows leave it .[\d,]+ short, ' + ('and it does not recover this year' if recovers is None else r'for \d+ days(?: in all)?\. Then it can pay again'), said(t)), 'the hole is the headline: ' + said(t)); note = t.inner_text('#note'); dates = t.evaluate("(({first_short:a,ten_days:b})=>[a.date,b.date])(app.shown().set.hole.dates)"); check(note.index(dates[0]) < note.index(dates[1]) and 'first payday' in note, f'two dates, the payday first: {dates}, {note}')
        pairs = t.locator('#p3 .sets >> nth=0').locator('button'); check(pairs.count() == 3 and pairs.nth(0).get_attribute('class').split()[-1] == 'sel' and 'both came in' in pairs.nth(0).inner_text() and 'days after the first blow' in pairs.nth(0).inner_text(), f'three pairs in words, the one of the chart first: {pairs.all_inner_texts()}'); check(not t.locator('.tri').count(), 'the triangle waits until it is asked for'); t.click('#allPairs summary'); t.wait_for_timeout(200); check(t.locator('.tri .sel').count() == 1 if size != 'phone' else t.locator('#allPairs .sets button').count() == t.evaluate("app.result.blows.sets.filter(s=>s.blows.length===2).length") - 3, 'the pair of the chart is in the triangle; on a phone the rest are sentences too'); t.screenshot(path=str(SHOTS / 'other' / f'every_pair_{size}.png')); t.click('#allPairs summary'); check('almost always weaker than here' in t.inner_text('#p3 .came') and 'a pair that we chose' in t.inner_text('#p3 .focus'), 'how often, how strong, and why this pair'); check('still owed' in t.inner_text('#p3 .waits') and 'once in' in t.inner_text('#p3'), 'what was not paid, and how often one this strong comes')
        check(size in ('phone', 'tablet') or t.evaluate("(()=>{const n=document.getElementById('note').getBoundingClientRect(),r=document.querySelector('.readout').getBoundingClientRect();return n.top>=r.top&&n.bottom<=r.bottom+1})()"), 'the note stays in its place')
        # the years come back by themselves, once, in less than two seconds, and the slider is ready
        before, step = t.evaluate('app.result.years.of_100'), t.evaluate('app.result.plans.first_step'); t.wait_for_function('app.scope.lives.has(app.result.plans.plans[app.result.plans.first_step.plan])', timeout=20000)
        t.evaluate("()=>{window.t0=performance.now();const w=setInterval(()=>{if(app.plan&&app.scope.wipe===1){window.took=performance.now()-window.t0;clearInterval(w)}},10)}"); t.click('#go'); t.mouse.move(3, 3); t.wait_for_timeout(650); shot('the_years_come_back')
        t.wait_for_function('window.took', timeout=10000); took = t.evaluate('window.took'); check(took < 2600, f'the years take {took:.0f} ms to come back, with a photo in the middle'); t.wait_for_timeout(400); shot('first_step')
        check(t.evaluate('app.result.plans.plans.indexOf(app.plan)') == step['plan'] and t.evaluate('app.plan.pairs_left.length') == step['pairs_after'] < step['pairs_before'], 'it stops at the first step of the core'); check(t.evaluate('app.plan.of_100') > before and f"{t.evaluate('app.plan.of_100')} of 100" in said(t), said(t))
        t.evaluate("()=>{app.go(2);app.go(4)}"); t.wait_for_timeout(300); check(t.evaluate('app.scope.wipe') == 1, 'only once')
        decision = t.inner_text('#decision'); check(re.match(r'€[\d,]+ more credit', decision) and 'end owing €' in decision and 'the first year' in decision, 'what is asked for is the headline, and the debt goes with it: ' + decision); check('it misses no payday' in said(t), 'the two counts go together: ' + said(t))
        to_last(t); t.wait_for_timeout(900); shot('the_whole_slider'); bought = t.inner_text('#bought'); check(re.search(r'\d+ saved, \d+ lost: \d+ more', bought) and 'still miss a payment' in bought and re.search(r'without cash: \d+, where there were \d+', bought) and 'days to have it' in bought and 'has not been tried on real companies' in bought, 'saved and lost, what is still missed, the pairs, when, and that nobody has tried it: ' + bought[:500])
        t.click('#t3'); t.wait_for_timeout(300); check(t.inner_text('.view [aria-pressed=true]') == 'Today' and 'short' in said(t), 'step 3 opens as the company is today'); t.click('.view button >> nth=1'); t.mouse.move(3, 3); t.wait_for_timeout(4300); shot('same_year_with_the_plan'); check(t.inner_text('#go') == 'Back to the plan', 'the way back')
        t.click('#t5'); t.wait_for_timeout(500); shot('how_right_is_it')
        check(not t.problems, t.problems)
        return {**ms, 'years_back': round(took)}


def scroll_to(t, words):
    """The letter from a paragraph on, with one empty line above it: the photo of the gallery shows its sentences whole, and no line cut in half."""
    t.evaluate("""words=>{const b=document.getElementById('letter'),s=getComputedStyle(b),d=document.createElement('div');for(const k of ['font','lineHeight','letterSpacing','padding'])d.style[k]=s[k];Object.assign(d.style,{position:'absolute',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',width:b.clientWidth+'px',boxSizing:'border-box'});d.textContent=b.value;document.body.append(d);const r=document.createRange(),i=b.value.indexOf(words);r.setStart(d.firstChild,i);r.setEnd(d.firstChild,i+5);b.scrollTop=Math.round(r.getBoundingClientRect().top-d.getBoundingClientRect().top)-30;d.remove()}""", words)


def bridge():
    """A hole that passes: its size is the headline, a bridge fills it, and step 4 opens with that and not with a yearly plan."""
    with page('1440', URL) as t:
        example(t, 'cleaning'); t.click('#go'); finish(t); t.click('#t3'); t.mouse.move(3, 3); t.wait_for_timeout(4300); check(re.search(r'leave it £[\d,]+ short, for \d+ days in all\. Then it can pay again', said(t)), said(t)); of = t.evaluate("(b=>[b.amount,b.missing])(app.shown().set.bridge)"); sum_ = '£' + format(round(of[0]), ','); missing = t.evaluate('(()=>{const h=app.shown().set.hole;return [Math.max(...h.missing),h.deepest,[...h.missing].filter(v=>v>0).length,h.days]})()'); check(abs(missing[0] - missing[1]) < 1 and missing[2] == missing[3], f'drawn and told: {missing}')
        t.screenshot(path=str(SHOTS / 'other' / 'a_hole_that_passes.png')); t.click('#fill'); t.mouse.move(3, 3); t.wait_for_timeout(4200); check(f'with a bridge of {sum_} it does not run out of cash' in said(t) and t.is_hidden('#fill'), said(t)); t.screenshot(path=str(SHOTS / 'other' / 'the_hole_filled.png'))
        t.click('#go'); t.wait_for_timeout(2500); check('First, the size of the hole' in t.inner_text('#p4 h2 >> nth=0') and t.evaluate('app.plan') is None and 'do not count the bridge' in t.inner_text('#p4') and t.evaluate("document.getElementById('slider').value") == '0', 'the bridge is the answer and the slider waits at zero'); glued = t.evaluate("[...document.querySelectorAll('#bought .gain p')].filter(p=>{const r=document.createRange();r.selectNode(p.lastChild);return r.getBoundingClientRect().top<p.querySelector('b').getBoundingClientRect().bottom-1||p.getBoundingClientRect().top<document.querySelector('.curve').getBoundingClientRect().bottom+8}).map(p=>p.innerText)"); check(t.locator('#bought .gain p').count() == 2 and not glued, f'each figure over its words, and apart from the axis: {glued}'); check(t.locator('#firstYears').count() == 1 and 'saved' not in t.inner_text('#bought .first > p'), 'what the plan does to the years is one click away, with all its counts together'); t.screenshot(path=str(SHOTS / 'other' / 'the_bridge_first.png'))
        t.click('#bridgeLetter'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); names = t.locator('.menu button').all_inner_texts(); check('bridge' in t.inner_text('.menu [aria-pressed=true]') and len(names) >= 2, names); text, above = t.input_value('#letter'), t.inner_text('#above'); check(sum_ in text and '{{' not in text and 'true' in above and 'another bank, not to the one' in above and 'would not recover' not in text and 'blanks to fill in' in t.inner_text('#blanks'), f'{above} / {text[:600]}'); t.mouse.move(3, 3); scroll_to(t, 'Our largest customer'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'bridge_letter.png'))
        customer = next(k for k, n in enumerate(names) if 'customer' in n.lower()); t.click(f'.menu button >> nth={customer}'); check('60 days' in t.input_value('#letter') and '30 days' in t.input_value('#letter'), 'the largest customer is asked for a date: ' + t.input_value('#letter')[:300]); check(t.evaluate("[...document.querySelectorAll('#letterLang option')].map(o=>o.value).join()") == 'en,es', 'only the languages that somebody has read'); t.select_option('#letterLang', 'es'); spanish = t.input_value('#letter'); check(re.search(r'Buenos días|Estimad', spanish) and 'Dear' not in spanish, spanish[:200]); t.select_option('#letterLang', 'en'); t.keyboard.press('Escape')
        t.click('#seeBridge'); t.wait_for_timeout(4200); check(t.evaluate('app.step') == 3 and f'bridge of {sum_}' in said(t), 'and it can be seen'); check(not t.problems, t.problems)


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
        check(t.evaluate('app.company.cash') == 45000, 'typed'); check('45,000' in t.inner_text(cash), 'shown'); t.click('.num[data-path="payroll_month"]'); t.keyboard.press('Control+A'); was = t.evaluate('app.average.accounts.lines.at(-1).year'); t.keyboard.type('48000'); t.keyboard.press('Enter'); t.wait_for_function('v=>app.average.accounts.lines.at(-1).year!==v', arg=was, timeout=20000); t.wait_for_timeout(300); check('before, ' in t.inner_text('#changed') and 'now leaves' in t.inner_text('#changed'), 'what a correction changed is said, before and after: ' + t.inner_text('#match')); t.click(cash); t.keyboard.press('Control+A'); t.keyboard.type('45,000'); t.keyboard.press('Enter'); t.wait_for_timeout(200); check('Changed by you' in t.inner_text('#origin') or t.hover(cash) is None and 'Changed by you' in t.inner_text('#origin'), 'origin')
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
        fall = t.evaluate("(()=>{const d=[...document.querySelectorAll('#p3 details.blow')].find(d=>d.querySelector('summary').textContent.startsWith('Sales fall'));for(let e=d;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;d.id='fall';return [d.querySelectorAll('.box').length,d.innerText]})()"); check(fall[0] == 2 and 'counted in the sales' in fall[1], f'how often the sales fall is told, not set: {fall}')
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
        t.check('#crisis'); t.wait_for_timeout(200); finish(t); check(t.evaluate('app.result.years.got_through') < base and t.evaluate('app.result.settings.crisis_per_year') > 0, 'a year like 2020 can be let in'); check(re.search(r'Years that run out: [\d,]+ → [\d,]+', t.inner_text('#whatIf')), 'what it changed is said beside the box'); t.screenshot(path=str(SHOTS / 'other' / 'crisis.png')); t.uncheck('#crisis'); t.wait_for_timeout(200); finish(t); t.evaluate("document.getElementById('whatIf').open=true")
        check(t.evaluate('app.result.years.got_through') == base, 'and taken out: the same luck gives the same years'); t.check('#regain'); t.wait_for_timeout(200); finish(t); check(t.evaluate('app.result.years.got_through') > base, 'a customer that is half replaced')
        got = []
        for name, months in (('calm', [100] * 24), ('wild', [100, 30, 160, 90, 20, 180, 60, 140, 10, 200, 120, 90, 40, 170, 30, 100, 150, 20, 190, 60, 110, 10, 130, 170])):
            t.evaluate('v=>{window.sent.length=0;app.useHistory({month:12,values:v})}', months); t.wait_for_timeout(300); finish(t); got.append(t.evaluate('app.result.years.got_through'))
            check(t.evaluate("sent.length>=3&&sent.every(m=>m.options.history&&m.options.regain)"), 'the history goes to every calculation'); check(t.evaluate("app.result.settings.sales_from") == 'history', 'and it is used')
        check(got[1] < got[0] - 300, f'wild sales are not calm sales: {got}'); check('its own' in t.inner_text('#p2').lower(), 'the panel says whose sales they are')
        t.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin='/'.join(URL.split('/')[:3])); t.click('#copy'); t.click('#copyIt'); t.wait_for_timeout(300); link = t.evaluate('navigator.clipboard.readText()'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); finish(t)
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
            t.click('#t3'); t.wait_for_timeout(150); t.evaluate("()=>{const d=document.getElementById('allPairs');if(d)d.open=true}"); t.wait_for_timeout(150)
            odd = t.evaluate("()=>{const out=[],P=app.result.plans;for(const p of P.plans.slice(1)){app.usePlan(p);app.withPlan=true;app.go(3);const h=document.querySelector('#p3 h2').innerText,red=document.querySelectorAll('.tri .lit,.tri .passes').length,sum=p.pairs_kept.length+p.pairs_new.length;if(/of (0|no)\\b|It was no\\b/.test(h))out.push(h);if(!p.singles_left.length&&p.pairs_left.length<red)out.push(p.pairs_left.length+' pairs told, '+red+' drawn');if(sum!==p.pairs_left.length||p.pairs_kept.length+p.pairs_gone.length!==P.plans[0].pairs_left.length||P.plans[0].pairs_left.length!==app.result.blows.count.all)out.push('the pairs do not add up: '+[sum,p.pairs_left.length,p.pairs_kept.length,p.pairs_gone.length,app.result.blows.count.all])}app.go(4);return out}"); check(not odd, f'example {i}: {odd}')
            said = t.evaluate("()=>{app.usePlan(app.result.plans.plans[0]);app.go(2);return [app.scope.describe().match(/(\\d+) of 100/)?.[1],String(app.result.years.of_100)]}"); check(said[0] == said[1], f'example {i}: the chart says {said[0]} and the reading {said[1]}')
            if t.evaluate('app.result.plans.slider.length') > 1:      # the ten thousand years live with the plan, and they are the ones of the figure
                t.evaluate('()=>{app.go(4);app.spend(app.result.plans.plans[app.result.plans.slider.at(-1)].money)}'); t.wait_for_function('app.scope.wholes.has(app.plan)', timeout=30000); all_ = t.evaluate('[app.scope.shown.lines,app.scope.shown.lines-app.scope.shown.ended,app.plan.got_through,app.scope.shown.returned,app.plan.back]'); check(all_[0] == 10000 and all_[1] == all_[2] and all_[3] == all_[4], f'example {i}: drawn and counted: {all_}')
                t.evaluate('()=>app.go(2)'); t.wait_for_timeout(100); check(t.evaluate('app.scope.shown===app.scope.cloud'), 'step 2 is the company as it is'); t.evaluate('()=>app.go(4)')
            if t.evaluate('app.result.plans.no_pair') and t.evaluate('app.result.plans.no_pair') > 0:
                t.evaluate("()=>app.go(4)"); t.wait_for_timeout(200)
                if t.locator('#mark').count(): t.click('#mark'); t.wait_for_timeout(400); check(t.evaluate('app.plan.pairs_left.length+app.plan.singles_left.length') == 0 and 'Without a new loan' in t.inner_text('#bought'), 'the mark is shown apart'); t.screenshot(path=str(SHOTS / 'other' / 'any_two_blows.png'))
        check(not t.problems, t.problems)


HOSTILE = '<img src=x onerror="window.hurt=1">'


def own_company():
    """The form, wrong entries, files good and bad, hostile names, the link and going back."""
    with page('1440', URL) as t:
        mine(t); t.wait_for_selector('#f_sales'); t.click('#buildForm'); check('needed' in t.inner_text('#p1 .problem'), 'an empty form says what is missing')
        t.fill('#f_sales', 'many'); t.click('#buildForm'); check('cannot be read' in t.inner_text('#p1 .problem'), 'a word is not a number'); t.fill('#f_sales', '0'); t.click('#buildForm'); check('currency' in t.inner_text('#p1 .problem'), 'no currency, no company'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); check('no sales' in t.inner_text('#p1 .problem'), 'zero sales are zero')
        t.fill('#f_name', HOSTILE); t.fill('#f_sales', '42.000'); t.fill('#f_cash', '21k'); t.fill('#f_share', '50'); t.fill('#f_inputs', '0'); t.fill('#f_rent', '0'); t.fill('#f_pays', '-30'); t.select_option('#f_currency', 'COP'); t.click('#p1 details.all summary:has-text("More, if you know it")'); t.fill('#f_line_limit', '9000'); t.fill('#f_line_drawn', '4000'); t.fill('#f_taxes_owed', '1.500'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)
        check(abs(t.evaluate('app.company.revenue_per_day') * 30.4375 - 42000) < 1, '42.000 is forty two thousand'); check(t.evaluate('app.company.cash') == 21000, '21k'); check(t.evaluate('app.company.suppliers.reduce((a,s)=>a+s.cost_rate,0)') == 0 and t.evaluate('app.company.rent_month') == 0, 'a zero that somebody wrote is a zero'); check(t.evaluate('[app.company.line.limit,app.company.line.drawn,app.context.taxes_owed,app.company.customers[0].pays_in_days]') == [9000, 4000, 1500, -30], t.evaluate('[app.company.line,app.context,app.company.customers]')); check(t.evaluate('window.hurt') is None, 'a name is never read as HTML')
        t.screenshot(path=str(SHOTS / 'other' / 'my_company.png')); t.fill('#answer', 'none'); t.click('#sendAnswer'); t.wait_for_timeout(600)
        t.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin='/'.join(URL.split('/')[:3])); t.click('#copy'); t.click('#copyIt'); t.wait_for_timeout(400); link = t.evaluate('navigator.clipboard.readText()')
        check('#c=' in link and '42000' not in link, 'the company goes after the # sign'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.company.cash') == 21000 and t.evaluate('app.company.currency') == 'COP', 'the link brings it back')
        finish(t); check(t.evaluate('app.result.years.n') == 10000 and t.evaluate('app.step') == 2, 'and it opens at its result')
        for bad in ('#c=garbage', '#c=' + 'A' * 50000, '#x', '#c='): t.goto('about:blank'); t.goto(URL + bad); t.wait_for_function('window.app&&app.ready'); check(t.evaluate('app.example===app.core.examples[0].id'), f'a broken link opens the first example: {bad[:12]}'); check(bad == '#x' or 'not the one of the link' in t.inner_text('#under'), 'and says so')

        mine(t, 'file')
        for name, kind, body, words in (('a.pdf', 'application/pdf', b'%PDF-1.4 x', 'PDF'), ('a.xls', 'x/y', b'\xd0\xcf\x11\xe0 old', 'old Excel'), ('a.xlsx', 'x/y', b'PK\x03\x04 broken', 'damaged'), ('empty.csv', 'text/csv', b'', 'empty'), ('a.csv', 'text/csv', b'\x00\x01\x02\x03', 'not a table')):
            t.set_input_files('#file', {'name': name, 'mimeType': kind, 'buffer': body}); t.wait_for_timeout(250); check(words in t.inner_text('#p1 .problem'), f'{name}: {t.inner_text("#p1 .problem")}')
        months = [['Month', 'Sales']] + [[f'2025-{m:02d}', 30000 + 700 * m] for m in range(1, 13)]
        t.set_input_files('#file', {'name': 'sales.xlsx', 'mimeType': 'x/y', 'buffer': xlsx(months)}); t.wait_for_timeout(500); check('12 months of sales' in t.inner_text('#fileAfter'), t.inner_text('#fileAfter')); t.select_option('#fileCurrency', ''); t.click('#buildForm'); check('currency' in t.inner_text('#p1 .problem'), 'the file does not say the currency'); t.select_option('#fileCurrency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(400); check(t.evaluate('app.history.values.length') == 12 and t.evaluate('app.question().options.history.month') == 12, 'the months are used'); mine(t, 'file')
        tricky = b'Item,Amount\n\nWeekly sales,12000\nCost of sales,40%\nWages,18000\nRent,-3000\nRent warehouse,900\nSales tax payable,4000\nCash at bank,31000\n'
        t.set_input_files('#file', {'name': 'June.csv', 'mimeType': 'text/csv', 'buffer': tricky}); t.wait_for_selector('.found'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'file.png')); t.select_option('#fileCurrency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('.tale'); t.wait_for_timeout(400)
        got = t.evaluate('[app.company.revenue_per_day*7,app.company.suppliers[0].cost_rate,app.company.rent_month,app.context.taxes_owed]'); check([round(x, 6) for x in got] == [12000, .4, 3000, 4000], f'week, percentage, minus and taxes: {got}'); t.hover('.num[data-path="sales_month"]'); check('cell B3' in t.inner_text('#origin'), 'the cell of the file, with its empty row: ' + t.inner_text('#origin')); mine(t, 'file')
        table = [['Item', 'Per month'], ['Sales', 52000], ['Wages', 17000], ['Rent', 4000], ['Cash in the bank', 33000], [HOSTILE, 5]]
        t.set_input_files('#file', {'name': 'figures.xlsx', 'mimeType': 'x/y', 'buffer': xlsx([[c.replace('<', '&lt;').replace('"', '&quot;') if isinstance(c, str) else c for c in r] for r in table])}); t.wait_for_selector('.found'); t.wait_for_timeout(200); t.select_option('#fileCurrency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(300)
        check(t.evaluate('app.company.payroll_month') == 17000, 'wages from the file'); t.hover('.num[data-path="payroll_month"]'); check('cell B3' in t.inner_text('#origin'), t.inner_text('#origin')); check(t.evaluate('window.hurt') is None, 'hostile cell')
        check(not t.problems, t.problems)


def with_ai():
    """A pretend model on this computer: words, contradictions, the adversary and a letter; then the same model failing."""
    server = mock.start(); mock.Handler.seen.clear(); mock.Handler.draft = mock.DRAFT; everything = lambda: json.dumps(mock.Handler.seen, ensure_ascii=False)
    try:
        with page('1440', OWN) as t:
            mine(t, 'words'); check(not t.is_visible('#readWords') and 'No model is connected' in t.inner_text('#where'), 'without a model it says so'); t.screenshot(path=str(SHOTS / 'other' / 'no_ai.png'))
            t.click('#where .quiet'); t.fill('#doorAddress', 'http://example.com/v1'); t.click('text=Use this one'); check('https' in t.inner_text('#sheet .problem'), 'an address in the clear is refused')
            t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300); check('what you write here' in t.inner_text('#where'), 'it says what goes, and where'); check(not mock.Handler.seen, 'nothing is sent before the person asks')
            t.fill('#words', mock.WORDS + ' We are nine people.'); t.click('#readWords'); t.wait_for_selector('.tale', timeout=60000); t.wait_for_timeout(500); t.hover('.num[data-path="customers.0.share"]'); check('half of it' in t.inner_text('#origin'), 'the origin of a number is what was said'); check(t.evaluate('app.context.people') == 9, 'nine people')
            # the questions end for a reason, and the reason is said
            for _ in range(8):
                t.wait_for_function("!document.querySelector('#question').innerText.includes('Looking')", timeout=60000)
                if not t.locator('#question .ask1').count(): break
                t.click('#question .ask1 .quiet'); t.wait_for_timeout(150)
            check(re.search(r'last of our [56] questions', t.inner_text('#question')) or 'Nothing left' in t.inner_text('#question') and t.evaluate("document.querySelectorAll('.num[data-from=typical]').length") < 9, 'the limit is not told as «nothing left»: ' + t.inner_text('#question')[:160])

            # what does not add up stops everything until it is settled
            mock.Handler.draft = mock.TWICE; mine(t, 'words'); t.fill('#words', mock.TWO_RENTS); t.click('#readWords'); t.wait_for_selector('.check.must', timeout=60000); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'contradictions.png'))
            check(t.is_disabled('#go') and t.evaluate('app.blocked().length') >= 2, 'it cannot run'); t.click('#copy'); t.wait_for_timeout(200); check('does not add up' in t.inner_text('#told'), 'nor travel in a link'); check(not re.search(r'[$€£]', t.inner_text('.tale')), 'no sign of a currency that nobody gave')
            t.select_option('#askCurrency', 'USD'); t.wait_for_timeout(900); t.click('.check.must .plain'); check('still add up to 120%' in t.inner_text('.check.must'), 'the same figures do not settle it'); t.fill('.check.must .box >> nth=1', '30'); t.click('.check.must .plain'); t.wait_for_timeout(900)
            check(t.evaluate('app.blocked().length') == 0 and not t.is_disabled('#go'), t.inner_text('#question')); check(abs(t.evaluate('app.company.customers.reduce((a,c)=>a+c.share,0)') - 1) < 1e-9, 'the shares add up'); mock.Handler.draft = mock.DRAFT

            # the adversary: names stay here, and nothing counts until it is accepted
            example(t, 'transport'); t.click('#go'); finish(t); years = t.evaluate('app.result.years.got_through'); needs = t.evaluate('app.result.blows.needed'); t.click('#t3'); t.wait_for_timeout(300); mock.Handler.seen.clear(); t.click('#adversary summary'); t.wait_for_function("document.getElementById('goes').textContent.length>50"); goes, notice = t.inner_text('#goes'), t.inner_text('#adversary'); check(all(x in goes for x in ('country: Ireland', 'people: 18', 'need its premises', 'machines and vehicles', 'supplier S2, workshop')), 'it shows exactly what goes'); check(all(x in notice for x in ('its country', 'how many people', 'what it buys', 'premises and its machines')), 'and the notice names it'); t.click('#seek'); again = "document.querySelector('#adversary').innerText.includes('Look again')"
            t.wait_for_function(again, timeout=60000); t.wait_for_timeout(1500); names = t.evaluate('[app.company.name,...app.company.customers.map(c=>c.name),...app.company.suppliers.map(s=>s.name)]'); check(not [n for n in names if n in everything()], 'no name travels')
            check(t.evaluate('app.result.blows.needed') == needs and t.evaluate('app.result.years.got_through') == years, 'the blows of the AI change nothing by themselves'); check(t.evaluate('app.result.library.every(b=>!b.proposed_by_ai)'), 'nor the list')
            first = t.evaluate('app.options.extra_blows.map(b=>[b.id,b.sentence])'); check(first, 'some leave it without cash'); t.click('#adversary .sets button >> nth=0'); t.wait_for_timeout(700); check(t.evaluate('Boolean(app.proposedSet)'), 'its year can be seen'); t.click('.tries .broke .quiet >> nth=0'); t.wait_for_timeout(300); finish(t); check(t.evaluate('!app.proposedSet'), 'and the new run starts clean'); t.wait_for_function('app.scope.play>=1&&app.result.proposed', timeout=30000); t.wait_for_timeout(300); check(t.evaluate("[...document.querySelectorAll('#story li')].every(l=>l.classList.contains('past'))"), 'the days that have passed stay lit'); t.click('#allPairs summary'); t.wait_for_timeout(200); check('The AI’s blow' in t.inner_text('.tri') and t.locator('.tri .name').count() >= 9, f"it is in the triangle, with the others: {t.inner_text('.tri')[-300:]}"); taken = t.evaluate('app.options.accepted'); check(len(taken) == 1 and t.evaluate('app.result.years.got_through') < years, 'once accepted, it counts'); its = t.evaluate('app.result.library.filter(b=>b.proposed_by_ai).map(b=>b.made_of?.length??1)'); check(its in ([1], [2]), f'one blow, of one event or two that come together: {its}'); later, its_words = t.evaluate('(b=>[b.also?.later??0,b.sentence])(app.options.extra_blows.find(b=>b.id===app.options.accepted[0]))'); check(not later or f'{later} days later' in its_words, f'with its days between, the ones it says: {later}, {its_words}')
            t.click('#adversary .sets button >> nth=0') if t.locator('#adversary .sets button').count() else None; t.click('#adversary >> text=Look again'); t.wait_for_timeout(300); t.wait_for_function(again, timeout=60000); t.wait_for_timeout(1500); after = dict(t.evaluate('app.options.extra_blows.map(b=>[b.id,b.sentence])')); check(taken[0] in after and after[taken[0]] == dict(first)[taken[0]], 'a second search does not take the place of the accepted one'); check(t.evaluate('app.options.accepted') == taken, 'nor its acceptance')

            # no model writes in the letters
            mock.Handler.seen.clear(); t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); check('Nothing was sent' in t.inner_text('#by') and not mock.Handler.seen and not t.locator('#withModel').count(), 'our own text sends nothing, and there is no paragraph of a model'); t.keyboard.press('Escape')
            check(not t.problems, t.problems)
            mock.Handler.mode = 'down'; t.click('#t1'); mine(t, 'words'); t.fill('#words', mock.WORDS); t.click('#readWords'); t.wait_for_function("document.querySelector('#p1 .problem').innerText.includes('did not answer')", timeout=60000)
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
        t.evaluate("caches.open('site-of-somebody-else').then(c=>c.put('./x',new Response('theirs')))"); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(800); check(t.evaluate("caches.has('site-of-somebody-else')"), 'the store of another page is left alone'); here = t.evaluate('new URL(".",location.href).pathname'); names = t.evaluate('caches.keys()'); check(any(f' {here} ' in k for k in names), f'ours carries its address: {names}'); t.context.set_offline(True); t.reload(); t.wait_for_function('window.app&&app.ready', timeout=20000)
        t.click('#go'); finish(t); t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); t.keyboard.press('Escape')
        t.click('#t1'); mine(t); t.fill('#f_sales', '42000'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('#question .q', timeout=60000)


def report():
    """Three whole pages for every example, or four with a plan, with nothing cut; and never the screen instead of the report."""
    import pymupdf
    sizes = []
    with page('1440', URL) as t:
        t.evaluate('()=>{window.print=()=>{window.printed=(window.printed??0)+1}}')      # in braces: Playwright calls any function that an expression returns
        for i, name in enumerate(('transport', 'cleaning', 'restaurant', 'bookshop', 'seller', 'laboratory')):
            example(t, name)
            t.click('#go'); check(t.is_disabled('#print'), 'no report before the whole result'); finish(t); t.click('#print'); t.wait_for_function(f'window.printed==={i + 1}', timeout=15000); t.emulate_media(media='print')
            out = SHOTS / 'other' / 'report.pdf'; t.pdf(path=str(out), prefer_css_page_size=True, print_background=True); pdf = pymupdf.open(out); words = re.sub(r'\s+', ' ', ' '.join(p.get_text() for p in pdf))
            check(len(pdf) in (3, 4) and all(f'page {n + 1} of {len(pdf)}' in re.sub(r'\s+', ' ', p.get_text()) for n, p in enumerate(pdf)), f'example {i}: {len(pdf)} pages. It begins: {words[:200]}')
            # on the paper itself: the screen is wider, and there everything seems to fit
            sizes.append(t.evaluate("[...document.querySelectorAll('#report .content')].map(e=>+(e.style.zoom||1))"))
            for n, last in ((len(pdf) - 1, 'marked on the page'), (len(pdf) - 1, 'open this company again')): end, foot = pdf[n].search_for(last), pdf[n].search_for('For the owner and the accountant'); check(end and foot and end[-1].y1 <= foot[0].y0, f'example {i}, page {n + 1}: the end is cut or reaches the foot, at size {sizes[-1]}')
            for n in range(len(pdf)): body, foot = pdf[n].get_text('blocks'), pdf[n].search_for('For the owner and the accountant')[0]; check(max(b[3] for b in body if b[1] < foot.y0 - 3) <= foot.y0, f'example {i}, page {n + 1} reaches the foot')
            check(min(sizes[-1]) >= .82, f'example {i}: too small to be read, {sizes[-1]}')
            check('on the screen' not in words, f'example {i}: on paper there is no screen')
            if t.evaluate('app.result.blows.needed') == 0: check('accountant this week' in words and 'First, the hole of a normal year' in words or 'accountant this week' in words, 'a company that needs no blow is told so')
            check(('First, the size of the hole' in words) == t.evaluate('Boolean(app.result.blows.sets[app.result.blows.main]?.bridge)'), f'example {i}: the bridge')
            check(not re.search(r'before 0\b|Between (\d+) and \1 ', words), f'example {i}: nothing before zero')
            for piece in ('The twelve months', 'What it owes today', 'What it leaves out', 'The figures it was made with', 'The normal year', 'Our guesses', 'not financial advice', 'invented', 'does not predict bankruptcy'): check(piece in words, f'example {i}: {piece}')
            if i == 0:
                check('it takes two blows' in words and '2026' in words, 'the headline and the date'); check('No plan was chosen on the page' in words, 'the plan of the page, and there is none')
                for k, p in enumerate(pdf): p.get_pixmap(dpi=110).save(SHOTS / f'{14 + k}_report_page_{k + 1}.png')
            t.emulate_media(media='screen')
        # with a plan there is a page more, and the last one is still the one of the figures
        example(t, 'transport'); t.click('#go'); finish(t); t.evaluate('()=>{const p=app.result.plans;app.usePlan(p.plans[p.first_step.plan])}'); t.click('#print'); t.wait_for_function('window.printed===7', timeout=15000); t.emulate_media(media='print'); t.pdf(path=str(out), prefer_css_page_size=True, print_background=True); pdf = pymupdf.open(out); check(len(pdf) == 4 and 'more credit' in pdf[2].get_text() and 'has not been tried on real companies' in re.sub(r'\s+', ' ', pdf[2].get_text()) and 'page 4 of 4' in pdf[3].get_text() and 'What it leaves out' in pdf[2].get_text(), f'with a plan: {len(pdf)} pages'); small = t.evaluate("[...document.querySelectorAll('#report .content')].map(e=>+(e.style.zoom||1))"); check(min(small) >= .8, f'with a plan it can still be read: {small}')
        check(not t.problems, t.problems)
    with page('1440', None, service_workers='block') as t:
        t.route('**/print.css', lambda r: r.abort()); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.evaluate('()=>{window.print=()=>{window.printed=1}}'); t.click('#go'); finish(t); t.click('#print'); t.wait_for_function("document.getElementById('told').textContent.includes('did not load')", timeout=15000)
        check(t.evaluate('window.printed') is None, 'without its style nothing is printed')
    return sizes


def access():
    """Keyboard, names for who cannot see, contrast, touch targets and calm motion."""
    with page('1440', URL, reduced_motion='reduce') as t:
        t.focus('#go'); t.keyboard.press('Enter'); finish(t); check(t.evaluate('app.scope.head') == 1, 'no sweep when motion is reduced')
        t.focus('#t2'); t.keyboard.press('ArrowRight'); check(t.evaluate('app.step') == 3, 'arrows move between steps'); check('first payday' in t.inner_text('#note') and t.evaluate('app.scope.play') == 1, 'the year is shown at once')
        check('payday' in t.get_attribute('#ink', 'aria-label').lower(), 'the chart is told in words: ' + t.get_attribute('#ink', 'aria-label')); t.click('#allPairs summary'); t.wait_for_timeout(200); check(t.locator('.tri button:not(:disabled)').first.get_attribute('aria-label'), 'each square has a name')
        bare = t.evaluate("[...document.querySelectorAll('button,input,select,textarea,a')].filter(e=>e.checkVisibility({contentVisibilityAuto:true})&&!(e.innerText||e.getAttribute('aria-label')||e.labels?.length||e.title)).map(e=>e.outerHTML.slice(0,80))"); check(not bare, bare)
        low = t.evaluate("""()=>{const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},rgb=s=>s.match(/[\\d.]+/g).map(Number),bad=[];
          for(let k=1;k<=6;k++){k<6?app.go(k):document.getElementById('otherView').click();for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('.unseen,canvas,svg,option')||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.matches('.tri button,.tri *'))continue;let b=e,bg;do{bg=rgb(getComputedStyle(b).backgroundColor);b=b.parentElement}while((bg[3]??1)<.9&&b);if((bg[3]??1)<.9)bg=[18,56,60];const s=getComputedStyle(e),a=L(rgb(s.color)),z=L(bg),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05),big=parseFloat(s.fontSize)>=24;if(r<(big?3:4.5))bad.push(e.className+' «'+e.innerText.slice(0,20)+'» '+r.toFixed(2))}}return [...new Set(bad)].slice(0,8)}"""); check(not low, f'contrast: {low}')
        check(not t.problems, t.problems)
    with page('phone', URL) as t:
        t.click('#go'); finish(t); small = []
        for k in (1, 2, 3, 3.5, 4, 5):
            if k == 3.5: t.wait_for_selector('#seeCause', timeout=30000); t.click('#seeCause'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.click('#causeYes'); t.wait_for_selector('#causeOften', timeout=60000); finish(t); t.wait_for_timeout(800)      # the cause open, and counted
            else: t.click(f'#t{k}')
            t.wait_for_timeout(200); small += t.evaluate("k=>[...document.querySelectorAll('button,summary,select,input:not([type=range])')].filter(e=>e.offsetParent&&!e.disabled&&!e.closest('.tri')).map(e=>e.type==='checkbox'?e.closest('label'):e).map(e=>[k,e.innerText.slice(0,24)||e.id||e.className,Math.round(e.getBoundingClientRect().height)]).filter(x=>x[2]<24)", k)
        check(not small, f'too small to touch: {small}')


said_dials = lambda t: t.inner_text('#dials')


def words():
    """CLAIMS.md: what the page may never say, in any step and for any example. The words of the sources are theirs."""
    never = re.compile(r'\b(probabilit\w*|likelihood|odds|insolven\w*|guarante\w*|risk[- ]free|approved by|the first (?:tool|stress)|the only (?:tool|one)|monte carlo|percentile|frontier|committed|unbreakable|dies|p\d\d)\b|what breaks first|chance of failing|safe from|brings? it down|breaks it|years come back|sets apart|in normal sales|brings it down', re.I)
    with page('1440', URL) as t:
        for i in range(6):
            t.evaluate('i=>app.choose(app.core.examples[i])', i); t.wait_for_timeout(300); t.click('#go'); finish(t)
            for k in range(1, 6):
                t.click(f'#t{k}'); t.wait_for_timeout(120); t.evaluate("document.querySelectorAll('#panel details').forEach(d=>{d.open=true})"); said = never.findall(t.evaluate("[...document.body.querySelectorAll('*')].filter(e=>!e.closest('.blow .in')&&!e.children.length&&e.checkVisibility()).map(e=>e.textContent).join(' ')").replace('How many blows our engine needed to bring it down', '')); check(not said, f'example {i}, step {k}: {said}'); check('NaN' not in t.inner_text('body') and 'undefined' not in t.inner_text('body') and 'Infinity' not in t.inner_text('body'), f'example {i}, step {k}: a hole in the text')
            # and the cause of the AI: the pair is of the engine, one more question did not make it better, and five causes do not say what usually happens
            t.click('#t3'); t.wait_for_function("!document.getElementById('causeWait')", timeout=30000); t.wait_for_timeout(400)
            if t.locator('#seeCause').count():
                t.click('#seeCause'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(400); t.evaluate("document.querySelectorAll('#cause details').forEach(d=>{d.open=true})"); its = t.inner_text('#cause') + said_dials(t); said = never.findall(its) + re.findall(r'\bagents?\b|\busually fall|found the pair|without the AI|would not be found|warned', its, re.I); check(not said, f'example {i}, its cause: {said}'); check('looked for what could bring both' in its and 'gave no figure' in its, its)
        t.click('#t5'); t.click('#otherView'); t.wait_for_timeout(200); its = t.inner_text('#proof').replace('ran into insolvency', ''); said = never.findall(its) + re.findall(r'\bagents?\b|usually|hit (?:it|them)|saw them|warned|%', its, re.I); check(not said, f'the real companies: {said}'); t.click('#otherView')
        t.evaluate("document.querySelectorAll('#p5 details').forEach(d=>{d.open=true})"); proof = t.inner_text('#p5'); chart = t.inner_text('#proof'); files = {k: json.loads((SHOTS.parent.parent / f'evidence/{k}/for_page.json').read_text(encoding='utf8')) for k in ('private-companies', 'real-engine')}; small, listed = files.values(); blocks = t.locator('#proof .tried').all_inner_texts(); check(len(blocks) == 2 and blocks[0].startswith('Mostly small or medium'), 'the companies of the visitor go first')
        for own, block in zip((small, listed), blocks): bars = [f"{round(b['share'] * 100, 1):g}%" for b in own['blows']['bars']]; ways = [str(round(b['shown'] * 100)) for b in own['ruler']['bars'] if b['id'] in ('months_of_cash', 'altman', 'b', 'regression')]; check(all(x in block for x in (*bars, *ways, '50')), f'{bars} and {ways} in {block}')
        whole = re.sub(r'\s+', ' ', proof); check(all(x in whole for x in (small['sample']['sentence'], small['ruler']['sentence'], listed['ruler']['sentence'])) and whole.index(small['ruler']['sentence']) < whole.index(listed['ruler']['sentence']), 'both sentences whole, as they came, and the small ones first'); rest = f"{round((1 - listed['blows']['bars'][0]['share']) * 100, 1):g}%"; total = f"{small['sample']['companies'] + listed['sample']['companies']:,}"
        check(all(x in whole for x in (rest, '35,914', '6.2%', '5.8%', '5.4%', '0%', 'kinder than reality', 'VAT', 'No owner has used it yet')) and total in said_dials(t) and 'Not for telling whether you will go bankrupt' in whole and 'A historical test of order' in t.inner_text('#note') and 'yearly reports of' in t.inner_text('#proof'), f'the figures of the evidence, what is missing, and what was tried: {total}'); reader = t.inner_text('#proof .exam'); check(all(x in reader for x in ('79.7%', '92.5%', '80.6%', '4.2%', '9.7%')) and reader.index('79.7%') < reader.index('92.5%'), 'the exam of the reader that is used here, first: ' + reader)
        claims = re.sub(r'\s+', ' ', (SHOTS.parent.parent / 'CLAIMS.md').read_text(encoding='utf8')); same = re.search(r'every day in ([\d,]+ of [\d,]+) random companies', claims)[1]; check(same in t.inner_text('#twoPrograms'), f'and how two programs agree, folded: {same}')
        check('not financial advice' in t.inner_text('body > footer'), 'the limits are always at the foot'); check(not t.problems, t.problems)


def without_sales():
    """If the library of sales does not arrive, a formula takes its place and nothing says that a real business lived those years."""
    with page('1440', None, service_workers='block') as t:
        t.route('**/library.json', lambda r: r.abort()); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.click('#go'); finish(t); check(t.evaluate('app.result.settings.sales_from') == 'formula', 'the formula'); t.evaluate("document.getElementById('ownSales').open=true"); said = t.inner_text('#p2'); check('made with a formula' in said and 'lived by real' not in said, said)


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
                example(t, name); t.click('#go'); finish(t); t.click('#t3'); t.click('#seek'); t.wait_for_function(JUDGED, timeout=120000); t.wait_for_timeout(300)
                n, bad = t.evaluate(LOOK); seen += n; all_ += [[size, name, *b] for b in bad]
            check(not t.problems, t.problems)
    check(not all_, f'{len(all_)} in {seen} years: {all_[:12]}'); return f'{seen} years looked at'


def an_owner(size):
    """Somebody who looks at the example first and then writes a company, on a phone and on a laptop: nothing of the example stays, the large button runs what is written, and the chart is drawn at its size (it was not: on a phone the lines ended at 72,000 pounds)."""
    SIZE = """()=>{const h=document.getElementById('scope').getBoundingClientRect(),c=document.getElementById('cloud').getBoundingClientRect(),g=app.scope.g;return [Math.round(h.height)===g.h&&Math.round(h.width)===g.w,Math.abs(c.bottom-h.top-g.zero)<1.5]}"""
    with page(size, URL) as t:
        t.wait_for_function('window.app&&app.ready'); first = t.inner_text('body'); check('Example: Ballintubber' in first and 'a customer who leaves or a fire' in first, 'it says that it is an example, and what a blow is'); check(t.is_visible('#mine') and t.locator('#mine').bounding_box()['y'] < 640, 'one\'s own company is offered on the first screen')
        rows, bridge_ = t.evaluate("[...document.querySelectorAll('#match .sums')].map(s=>[...s.querySelectorAll('b')].map(b=>+b.textContent.replace(/[^0-9−-]/g,'').replace('−','-')))"); check(abs(sum(rows[:-1]) - rows[-1]) <= 3, f'the account of the year adds up: {rows}'); start = int(re.sub(r'\D', '', re.search(r'In the bank: €([\d,]+) today', t.inner_text('#toBank'))[1])); check(start + rows[-1] + sum(bridge_[:-1]) == bridge_[-1], f'and from what is left to the bank, to the unit: {start} {rows[-1]} {bridge_}'); check('12%' in t.inner_text('.tale'), 'and the paragraph has all the costs')
        t.click('#go'); finish(t); check(t.evaluate(SIZE) == [True, True], 'the example'); check('Ballintubber' in ' '.join(t.locator('.whose:visible').all_inner_texts()) and 'invented example' in ' '.join(t.locator('.whose:visible').all_inner_texts()), 'whose result this is')
        mine(t); t.wait_for_timeout(400); seen = t.inner_text('body'); check(not [w for w in ('Ballintubber', '94', 'blows to leave') if w in seen], f'something of the example stays: {seen[:400]}'); check(t.evaluate('app.scope.average===null&&app.scope.empty'), 'its line too')
        if size == 'phone': check(not t.is_visible('#scope') and t.locator('#f_name').bounding_box()['y'] > 40, 'the chart does not cover the form'); check(t.is_visible('#runMine'), 'the button is always in sight')
        t.click('#runMine' if size == 'phone' else '#go'); t.wait_for_timeout(200); check('needed' in t.locator('label:has(#f_sales) .problem').inner_text() and t.evaluate("document.activeElement.id") == 'f_sales', 'the error is beside its box'); t.fill('#f_sales', '95000'); check(not t.locator('.form .problem').count(), 'and goes when it is mended')
        t.fill('#f_name', 'Aire Valley Furniture'); t.select_option('#f_sector', index=1); t.select_option('#f_currency', 'GBP'); t.fill('#f_cash', '38000'); t.fill('#f_share', '45'); t.fill('#f_pays', '75'); t.fill('#f_customers_pay_days', '30'); t.fill('#f_suppliers_paid_days', '30'); t.fill('#f_line_limit', '25000'); t.fill('#f_loan_payment', '1200'); t.fill('#f_loan_months', '28')
        t.click('#runMine' if size == 'phone' else '#go'); t.wait_for_function("app.state==='run'||app.state==='done'", timeout=20000); check(t.evaluate('app.run?.company?.name??app.company.name') == 'Aire Valley Furniture' and t.evaluate('app.step') == 2, 'the large button runs what is written'); t.wait_for_timeout(700); check(t.evaluate(SIZE) == [True, True], 'while it runs'); finish(t); check(t.evaluate(SIZE) == [True, True], 'when it ends')
        c = t.evaluate('[app.company.customers.map(c=>c.pays_in_days),app.company.suppliers.map(s=>s.paid_in_days),app.company.line,app.company.loans.map(l=>[l.payment_month,l.months_left])]'); check(c[0] == [75, 30] and set(c[1]) == {30} and c[2]['limit'] == 25000 and c[3] == [[1200, 28]], f'what was written is what runs: {c}')
        for k in (2, 3, 4, 5): t.click(f'#t{k}'); t.wait_for_timeout(250); check('Aire Valley Furniture' in ' '.join(t.locator('.whose:visible').all_inner_texts()), f'its name in step {k}'); check(t.evaluate(SIZE) == [True, True] or k == 5, f'the chart in step {k}')
        t.click('#t2'); t.evaluate("document.getElementById('scope').style.height='277px'"); t.wait_for_timeout(300); check(t.evaluate(SIZE) == [True, True], 'whatever changes its box, it is measured again'); t.evaluate("document.getElementById('scope').style.height=''"); t.click('#t5')
        check(t.inner_text('#go') == 'Back to my result', t.inner_text('#go')); t.click('#go'); check(t.evaluate('app.step') == 2, 'and it goes back there')
        with t.context.expect_page() as other: t.click('footer .links a >> nth=0')
        check(t.evaluate('app.company.name') == 'Aire Valley Furniture', 'the evidence opens apart: nothing is lost'); other.value.close()
        t.click('#t1'); t.wait_for_timeout(300); asked = t.evaluate("document.getElementById('question').innerText"); check('take to pay' not in asked, f'nothing that was given is asked again: {asked[:200]}'); check(not t.problems, t.problems)


def two_rounds():
    """The first round of the core is shown at once with its years, and without a single count; the second one brings the counts, and what the person was looking at stays."""
    with page('1440', URL) as t:
        t.evaluate("""()=>{window.seen=[];const see=()=>{const {blows:b,plans:p}=app.result;if(b&&b.final===false&&app.state==='done')seen.push([app.step,document.getElementById('dials').innerText,document.getElementById('panel').innerText]);window.look=requestAnimationFrame(see)};see()}""")
        t.click('#go'); t.wait_for_function("app.result.blows", timeout=30000); t.click('#t3'); t.wait_for_function("app.result.blows.final", timeout=60000); early = [s for s in t.evaluate('seen') if s[0] == 3]
        check(not [s for s in early if re.search(r'\\b\\d+ pairs', s[2])], 'no count of pairs before the second round'); t.click('#t4'); t.wait_for_timeout(200); bought = t.inner_text('#p4'); check(t.evaluate('app.result.plans?.final') or 'pairs of blows that leave' not in bought, 'nor in the plans: ' + bought[:300]); finish(t); n = t.evaluate('app.result.blows.count.all'); t.click('#t3'); t.wait_for_timeout(300); check(str(n) in t.inner_text('#p3 h2'), t.inner_text('#p3 h2')); check(t.evaluate('app.result.plans.plans[0].pairs_left.length') == n, 'one count in every place'); check(not t.problems, t.problems)


def nothing_jumps():
    """When the counts of the second round arrive, what is above and beside them stays where it was: the title, the triangle, the story, the plan."""
    WHERE = """()=>{const at=s=>{const e=document.querySelector(s);if(!e||!e.offsetParent)return null;const r=e.getBoundingClientRect(),p=document.getElementById('panel');return Math.round(r.top+p.scrollTop)};return app.step===3?{pairs:at('#p3 .sets'),story:at('#story')}:{price:at('#decision .cost'),ask:at('#bought .buys')}}"""
    with page('1440', URL, reduced_motion='reduce') as t:      # without the sweep the result is on the screen before the counts
        t.wait_for_function('window.app&&app.ready'); t.click('#go'); t.wait_for_function("app.state==='done'&&app.result.blows", timeout=60000); t.click('#t3'); early = t.evaluate('app.result.blows.final===false'); before = t.evaluate(WHERE)
        waits = t.inner_text('#p3 h2'); t.wait_for_function('app.result.blows.final', timeout=60000); t.wait_for_timeout(200); after = t.evaluate(WHERE); check(not early or 'trying every pair' in waits, waits); check(not early or all(abs(before[k] - after[k]) <= 2 for k in before), f'step 3 moved: {before} -> {after}')
        t.click('#t4'); t.wait_for_function('app.result.plans', timeout=60000); to_last(t); t.wait_for_timeout(200); soon = t.evaluate('app.result.plans.final===false'); before = t.evaluate(WHERE); finish(t); t.wait_for_timeout(300); after = t.evaluate(WHERE); check(not soon or all(abs(before[k] - after[k]) <= 2 for k in before), f'step 4 moved: {before} -> {after}'); check(not t.problems, t.problems)
        check(early and soon, f'the first round was not seen: step 3 {early}, step 4 {soon}')


def boxes():
    """The boxes of the list work: a tick puts a protection in the plan and the years are lived again; and step 3 shows the plan only when somebody asks."""
    with page('1440', URL) as t:
        t.click('#go'); finish(t); t.click('#t4'); t.wait_for_function('app.plan&&app.scope.wipe===1', timeout=20000); before = t.evaluate('app.plan.items.map(i=>i.protection)'); t.evaluate("document.querySelectorAll('#bought details').forEach(d=>{d.open=true})"); check('Do not cancel cover' in t.inner_text('#bought'), 'nobody is told to cancel a policy'); check('harm' not in t.inner_text('#p4').lower(), t.inner_text('#p4')[-300:])
        other = t.get_attribute('.buys.left input >> nth=0', 'data-pick'); t.click('.buys.left label.tick >> nth=0'); t.wait_for_function('k=>app.plan.items.some(i=>i.protection===k)', arg=other, timeout=60000); t.wait_for_timeout(400); got = t.evaluate('app.plan.items.map(i=>i.protection)'); check(set(got) == {*before, other} and 'Your own choice' in t.inner_text('#bought'), f'{before} and {other}: {got}'); check(str(t.evaluate('app.plan.of_100')) in said(t), said(t)); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200"); t.keyboard.press('Escape')
        t.uncheck(f'.buys input[data-pick={before[0]}] >> nth=0'); t.wait_for_function('k=>!app.plan.items.some(i=>i.protection===k)', arg=before[0], timeout=60000); check(t.evaluate('app.plan.items.length') == len(before), 'and out'); t.wait_for_timeout(300); t.click('#backToSlider'); check(t.evaluate('app.plan.items.map(i=>i.protection)') == before, 'the slider is where it was')
        t.click('#sameYear'); t.wait_for_timeout(1200); check(t.evaluate('app.step') == 3 and t.inner_text('.view [aria-pressed=true]').startswith('With the plan'), 'that year with the plan'); t.click('.view button >> nth=0'); t.wait_for_timeout(300); check('leave it' in said(t) and not t.locator('.tri .saved').count(), 'and today again'); check(not t.problems, t.problems)


def words_of_an_owner():
    """The door of the words without a reader: a recorded reading, said, with its miss in sight; the same review as a live one, and it runs. Never an address, a model or a key."""
    with page('1440', URL) as t:
        if not t.is_visible('#tellAI'): return 'there is no model/ in this copy: no door'
        t.click('#tellAI'); t.wait_for_selector('#recorded', state='attached', timeout=20000); body = t.inner_text('body'); check('Recorded on 23 December' in body and 'not reading anything now' in body, body[:500]); check(t.locator('#marked mark').count() >= 8 and '14,000' in t.inner_text('[data-left]') and 'sounds like somebody who buys from you' in t.inner_text('[data-line="customers.0"]'), 'each fact marked, the one that it missed with its list, and what the words say of each name'); check(not re.search(r'\\b(Key|Address)\\b', body), 'nobody is asked for a key'); check(re.match(r'Four answers missing: the trade, the sales, what the 1,150 is and who «Harbour Press» is', t.inner_text('#under')), 'what is missing is said beside the button before anybody presses it: ' + t.inner_text('#under')); t.click('#go'); t.wait_for_timeout(200); check('Choose what the business does' in t.inner_text('#p1') and t.locator('#p1 .line2 .problem, #p1 label .problem').count() == 4 and t.evaluate("document.activeElement.id") == 'r_sector' and t.evaluate('app.step') == 1, 'a press too soon goes to the first box and marks them all'); t.select_option('#r_sector', 'manufacturing'); t.click('#r_salesYes'); t.select_option('[data-line^="loans."] select', 'loan'); t.select_option('[data-line="customers.0"] select', 'buys'); check('1 figure of your text is not used' in t.inner_text('#under'), t.inner_text('#under')); t.select_option('[data-left] select >> nth=0', 'supplier'); check(t.input_value('[id="r_left.0_every"]') == 'month' and t.is_visible('[id="r_left.0_every"]'), 'the period of its own sentence is chosen, and it is seen'); t.fill('[data-left] input', 'The paper mill'); t.screenshot(path=str(SHOTS / 'other' / 'recorded_reading.png')); t.click('#go'); finish(t)
        check(t.evaluate('[Math.round(app.company.revenue_per_day*30.4375),app.company.payroll_month,app.company.customers[0].name,[app.company.suppliers[0]].map(s=>[s.name,Math.round(s.cost_rate*100)]).join()]') == [62000, 24000, 'Harbour Press', 'The paper mill,23'] and 'invented example' in ' '.join(t.locator('.whose:visible').all_inner_texts()), 'what was read is what runs'); t.click('#t1'); t.hover('.num[data-path="customers.0.share"]'); check('Half of it goes to Harbour Press' in t.inner_text('#origin'), t.inner_text('#origin')); check(not t.problems, t.problems)


def links():
    """What is shared opens as it was: an example with its name, its story and its years; a company of one's own with its guesses marked, after a warning that comes before the copy."""
    with page('1440', URL) as t:
        t.context.grant_permissions(['clipboard-read', 'clipboard-write']); example(t, 'cleaning'); t.click('#copy'); t.wait_for_timeout(300); check('opens this example' in t.inner_text('#told'), t.inner_text('#told')); link = t.evaluate('navigator.clipboard.readText()'); check(link.endswith('#e=cleaning'), link)
        t.click('#go'); finish(t); was = t.evaluate('[app.result.years.got_through,app.result.blows.sets[app.result.blows.main].text,app.result.blows.sets[app.result.blows.main].bridge.amount]'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); finish(t)
        check(t.evaluate('[app.result.years.got_through,app.result.blows.sets[app.result.blows.main].text,app.result.blows.sets[app.result.blows.main].bridge.amount]') == was and t.evaluate('app.step') == 2, 'the same example, open at its result'); check('invented example' in ' '.join(t.locator('.whose:visible').all_inner_texts()), 'with its label')
        # changed: it says from where it comes. One's own: it asks first
        t.evaluate("()=>{app.company.cash=90000;app.edited(true,'cash',90000)}"); finish(t); t.click('#copy'); t.wait_for_selector('#copyIt'); check('every figure and name' in t.inner_text('#told'), 'it is said before'); t.click('#copyIt'); t.wait_for_timeout(300); link = t.evaluate('navigator.clipboard.readText()'); check('#c=' in link, link[-40:])
        t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); finish(t); check('invented example, changed' in ' '.join(t.locator('.whose:visible').all_inner_texts()) and t.evaluate('app.company.cash') == 90000, 'an example that somebody changed')
        t.click('#t1'); mine(t); t.fill('#f_sales', '42000'); t.select_option('#f_currency', 'EUR'); t.click('#go'); finish(t); top = t.evaluate('[app.scope.top,app.scope.above]'); guessed = t.evaluate("Object.values(app.origins).filter(o=>o.from==='typical').length"); t.click('#copy'); t.click('#copyIt'); t.wait_for_timeout(300); link = t.evaluate('navigator.clipboard.readText()'); t.goto('about:blank'); t.goto(link); t.wait_for_function('window.app&&app.ready'); finish(t)
        check(t.evaluate("Object.values(app.origins).filter(o=>o.from==='typical').length") == guessed > 3, 'what was a guess is still a guess'); check(t.evaluate('[app.scope.top,app.scope.above]') == top, f'the same company has the same scale: {top}'); t.goto('about:blank'); t.goto(URL + '#e=nothing'); t.wait_for_function('window.app&&app.ready'); check('does not have' in t.inner_text('.readout'), t.inner_text('.readout')[:200]); check(not t.problems, t.problems)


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
    n = 0; t.wait_for_function("!document.querySelectorAll('.tries .broke').length||app.result.proposed", timeout=120000); t.wait_for_timeout(300)
    names = t.evaluate("Object.fromEntries(app.result.proposed?.library.filter(b=>b.proposed_by_ai).map(b=>[b.sentence.replaceAll(' %','%'),b.name])??[])")
    for text in t.locator('.tries .broke').all_inner_texts():
        when = re.search(r'runs out of cash on (\d+ \w+)', text)[1]; partner = re.search(r'Together with «([^»]+)»', text); idea = names.get(text.split('\n')[0].strip()); check(idea, f'{name}: no year of its own for «{text[:90]}»: {list(names)}')
        rows = t.locator('#adversary .sets button'); alone = f'with «{idea}»'
        row = rows.filter(has_text=re.compile('^' + re.escape(partner[1]), re.I)).filter(has_text=re.compile(re.escape(alone), re.I)) if partner else rows.filter(has_text=re.compile('^' + re.escape(idea), re.I))
        if not partner and not row.count(): continue          # alone it is enough: its year is the one that was judged
        check(row.count() == 1, f'{name}: {row.count()} rows for «{idea}» with «{partner and partner[1]}»: {rows.all_inner_texts()}'); told_ = float(re.search(r'([\d,.]+)\s*$', row.inner_text())[1].replace(',', '')); row.click(); t.wait_for_timeout(4300)
        got = t.evaluate('(()=>{const {set}=app.shown();return {out:set.ran_out_date,lasts:set.lasts,missing:set.hole.deepest}})()'); note, dial = t.inner_text('#note').replace('\n', ' '), t.inner_text('#dials'); figure = float(re.search(r'\d[\d,.]*', re.sub(r'(?i)^[^\n]*blows?[^\d]*', '', dial))[0].replace(',', '').rstrip('.'))
        check(got['out'] == when and (when in note or not t.is_visible('#note') or 'first payday' in note), f'{name}: the idea says {when}, the year that is played {got["out"]}, and beside it: {note}'); check(abs(told_ - got['missing']) <= .02 * got['missing'] + 1, f'{name}: the row says {told_} and the year {got}'); check(abs(figure - got['missing']) <= .02 * got['missing'] + 1, f'{name}: {figure} against {got}'); n += 1
    return n


def recorded():
    """Without a model, the six examples show ideas that were kept, and say so. The engine judges them live, and a company of one's own never gets them."""
    kept = json.loads((SHOTS.parent / 'recorded.json').read_text(encoding='utf8')); told = f"recorded on {kept['on']} with {kept['model']}"; found = {}
    pairs = 0
    with page('1440', URL) as t:
        out = []; t.on('request', lambda r: out.append(r.url))
        for name in kept['examples']:
            example(t, name); t.click('#go'); finish(t); years = t.evaluate('app.result.years.got_through'); t.click('#t3'); t.wait_for_function("document.getElementById('adversary')?.innerText.includes('recorded on')", timeout=20000); check(told in t.inner_text('#adversary') and 'was asked for blows that only this business could suffer' in t.inner_text('#adversary') and 'Connect a model' not in t.inner_text('#adversary'), t.inner_text('#adversary'))
            t.click('#seek'); t.wait_for_function("document.getElementById('playing')?.textContent.includes('Playing the next recorded idea')", timeout=20000); t.wait_for_function(JUDGED, timeout=120000); t.wait_for_timeout(1200); said_ = t.inner_text('#adversary'); shown = t.evaluate("[...document.querySelectorAll('#adversary .tries>li')].length"); check(told in said_ and (re.search(r'\d+ that it gets through', said_) or not t.locator('#ideasThrough').count()) and shown > 0, said_)
            if t.locator('#ideasRefused').count(): t.click('#ideasRefused summary'); reasons = t.locator('#ideasRefused p').all_inner_texts(); check(len(reasons) == int(re.search(r'(\d+) refused, with the reason', said_)[1]) and all(r.rstrip().endswith('.') for r in reasons) and not re.search(r'\b[CS]\d\b', ' '.join(reasons)), f'{name}: every one that was refused, with its reason: {reasons[:3]}')
            check(t.evaluate('app.result.years.got_through') == years, 'they change nothing by themselves'); found[name] = said_
            if t.locator('.tries .broke').count(): check('runs out of cash on' in said_ and 'What you can do' in said_, 'judged live, with what can be done')
            pairs += same_date(t, name)
            # the photo is of the idea that nobody listed as one: the closed premises and the supermarket, together
            if name == 'transport': t.locator('#adversary .sets button').filter(has_text='premises closed while').first.click(); t.wait_for_timeout(4600); t.mouse.move(3, 3); t.eval_on_selector('#adversary', 'e=>e.scrollIntoView()'); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / '12_a_blow_nobody_listed.png'))
            if not t.locator('.tries .broke').count(): check('None of its ideas leaves it without cash' in said_, said_)
        # while they are on their way there is no button, and none that opens something else
        t.context.route('**/recorded.json', lambda r: (time.sleep(1.5), r.continue_())); t.goto('about:blank'); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.evaluate("navigator.serviceWorker.getRegistrations().then(a=>Promise.all(a.map(r=>r.unregister()))).then(()=>caches.keys()).then(k=>Promise.all(k.map(x=>caches.delete(x))))"); t.goto('about:blank'); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.click('#go'); finish(t); t.click('#t3')
        early = t.evaluate("[!!document.getElementById('bringing'),!!document.getElementById('seek')]"); check(early == [True, False] or early == [False, True] and 'Judge its ideas now' in t.inner_text('#seek'), f'the button of another thing: {early}'); t.click('#seek'); t.wait_for_function(JUDGED, timeout=120000); check(not t.is_visible('#sheet'), 'nothing else opens'); t.context.unroute('**/recorded.json'); bringing_seen = early[0]
        example(t, 'transport'); t.click('#go'); finish(t); t.click('#t4'); to_last(t); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>200"); t.wait_for_timeout(300); letter = t.input_value('#letter'); check(all(x in letter for x in ('[date]', 'has not happened', 'are not counted in them', 'every payment of that year would be made on its day')) and 'blanks to fill in' in t.inner_text('#blanks'), 'it asks for what works, says what it leaves out, and what has to be filled in: ' + t.inner_text('#above') + letter[600:1800]); t.mouse.move(3, 3); t.screenshot(path=str(SHOTS / '13_letters.png'))
        t.select_option('#letterLang', 'es'); t.wait_for_timeout(300); check(re.search(r'Buenos días|Estimad', t.input_value('#letter')) and 'Dear' not in t.input_value('#letter'), 'and there is one in Spanish'); t.keyboard.press('Escape')
        t.click('#t1'); mine(t); t.fill('#f_sales', '42000'); t.select_option('#f_currency', 'EUR'); t.click('#buildForm'); t.wait_for_selector('.tale'); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(900); check('does not run in this page' in t.inner_text('#noIdeas') and not t.locator('#seek').count(), 'with a company of one\'s own it says what does not run here')
        check(all(u.startswith(URL) or u.startswith(('blob:', 'data:')) for u in out), [u for u in out if not u.startswith(URL)][:3]); check(not t.problems, t.problems)
    check(pairs >= 3, f'only {pairs} ideas with a partner were compared'); return {k: v for k, v in found.items() if os.environ.get('SAY')} or f'{pairs} ideas compared with their row and their year; ' + ('the wait was seen' if bringing_seen else 'the wait was NOT seen')


def small_reader():
    """The reader of the browser. With its door closed nothing of it exists. Open, with its real files: nothing is asked for on arrival, it is downloaded, paused, taken up again, it reads on the graphics card, and nothing is used before the person has seen it.
    FILES=<folder with the 15 packed files>; without them, or without a graphics card, only the first part is tried."""
    import shutil, subprocess, tempfile, urllib.request
    root = SHOTS.parent.parent
    with page('1440', None) as t:
        out = []; t.on('request', lambda r: out.append(r.url)); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(1500); mine(t, 'words'); t.wait_for_timeout(400)
        t.wait_for_selector('#recorded', state='attached', timeout=20000); check(not t.locator('#reader').count() and 'Recorded on' in t.inner_text('body'), 'where its files are not, a recorded reading'); asked = [u.split('/')[-1] for u in out if '/reader/' in u or '.gz' in u]; check([a for a in asked if a.endswith('.gz')] in ([], ['config.json.gz']) and all(a.endswith(('.js', 'config.json.gz')) for a in asked) and 'reader-worker.js' not in asked, f'one question without a body, to know whether they are there, and a few pages of code to show the recorded reading: {asked}'); check('reader/' not in t.evaluate(r"fetch('sw.js').then(r=>r.text()).then(s=>s.split('\n')[1])"), 'nor among what is kept')
    files = pathlib.Path(os.environ.get('FILES', str(pathlib.Path(__file__).resolve().parents[2] / 'reader-files')))
    if not (files / 'ort.wasm.gz').exists(): return 'only with the door closed: the files of the model are not here'
    copy = pathlib.Path(tempfile.mkdtemp(prefix='stress_reader_')); quiet = {'stdout': subprocess.DEVNULL, 'stderr': subprocess.DEVNULL}; seen = lambda: [x for x in json.load(urllib.request.urlopen('http://127.0.0.1:8944/seen')) if x[1].startswith('/files') and x[0] == 'GET']
    subprocess.run(['node', 'web/build.ts'], cwd=root, env={**os.environ, 'OUT': str(copy), 'READER_FILES': 'http://127.0.0.1:8944/files/'}, check=True, **quiet)
    servers = [subprocess.Popen(['node', 'web/serve.ts', '8143', 'page'], cwd=root, env={**os.environ, 'DIST': str(copy)}, **quiet), subprocess.Popen(['node', 'model/measure/site.mjs', '--files', str(files), '--port', '8944', '--cors', '--slow', '18000000'], cwd=root, **quiet)]
    words = 'We are Tinder & Loaf, a small bakery in Orrindale, nine people with my cousin. We sell about 62,000 a month, all in CAD. The Marrow Street Hotel is a third of our sales and pays after 60 days. Flour from the mill costs 14,000 a month. Wages are 21,000 a month with everything, the rent is 4,200 a month and the van is 900 a month. We have 31,000 in the bank and we pay 1,150 a month for the oven, 26 months to go.'
    try:
        time.sleep(2)
        with page('1440', None, flags=('--enable-unsafe-webgpu', '--force_high_performance_gpu')) as t:
            out, bodies = [], []; t.on('request', lambda r: (out.append(r.url), bodies.append(r.post_data or ''))); home = 'http://127.0.0.1:8143/page/'; t.goto(home); t.wait_for_function('window.app&&app.ready'); t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.active)'); t.wait_for_timeout(1500)
            check(not seen() and not [u for u in out if '/page/reader/' in u], 'a first visit asks for nothing of the reader')
            mine(t); t.wait_for_selector('[data-way=words]'); check(t.evaluate("[...document.querySelectorAll('[data-way]')].map(b=>b.dataset.way).join()") == 'words,form,file' and t.is_visible('#f_sales'), 'the three ways, and the form is what opens'); t.click('[data-way=words]'); t.wait_for_function("document.getElementById('reader')?.innerText.length>90&&!document.getElementById('reader').innerText.includes('Looking at the graphics card')", timeout=20000); said_ = t.inner_text('#reader')
            if not t.locator('#readerGo').count(): check('The form does the same job' in said_, said_); return 'no graphics card that it can use here: ' + said_[-160:]
            whole = t.text_content('#reader')
            for piece in ('Nothing leaves this computer', '309 MB', 'Of every 10 facts', '1 in 7 of the lines', 'Short texts full of figures go worse'): check(piece in whole, piece)
            check(not seen(), 'nor when its door is opened'); check(t.inner_text('#go') == t.inner_text('#readerGo') == 'Download the reader (309 MB)', t.inner_text('#go')); t.fill('#words', words); t.wait_for_timeout(200); t.evaluate("()=>{window.twice='';new MutationObserver(()=>{const s=document.getElementById('reader')?.textContent??'';if(s.includes('had to start again'))twice=s}).observe(document.body,{childList:true,subtree:true,characterData:true})}"); check('Your text is in English' in t.inner_text('#examOf'), 'how right it is in this language, before it reads: ' + t.inner_text('#examOf')); t.screenshot(path=str(SHOTS / 'other' / 'small_reader.png')); t.click('#go')
            went_on = []
            for wait in (1500, 900, 700, 500):                # until a pause falls in the middle of a file: it can also fall between two
                t.wait_for_selector('#readerPause', timeout=20000); t.wait_for_timeout(wait); t.click('#readerPause')
                t.wait_for_selector('#readerGo', timeout=20000); check('Go on:' in t.inner_text('#readerGo') and 'What arrived is kept' in t.inner_text('#reader'), t.inner_text('#reader')); n = len(seen()); t.wait_for_timeout(2500); check(len(seen()) == n and t.locator('#readerGo').count(), 'a pause stops it'); asked = [x[1] for x in seen()]; left = int(re.search(r'([\d,]+) MB', t.inner_text('#readerGo'))[1].replace(',', '')); t.click('#readerGo'); t0 = time.time()
                while len(seen()) == n and time.time() - t0 < 10: t.wait_for_timeout(50)
                next_ = seen()[n]; went_on.append(next_[2]); here = int(re.search(r'([\d,]+) MB of', t.inner_text('#reader'))[1].replace(',', ''))
                # a file whose first byte had not come yet is asked for from its beginning: what counts is that nothing that arrived is lost
                check(309 - left <= here + 1, f'what had arrived is lost: {309 - left} MB before the pause, {here} after it; {next_} after {asked[-3:]}')
                if next_[2]: break
            check(any(went_on), f'no pause fell in the middle of a file: {went_on}')
            t.wait_for_function("document.getElementById('words')?.readOnly===true", timeout=150000); t0 = time.time(); check(t.inner_text('#go') == 'Reading', 'it reads by itself when it is here, and the text is locked'); t.wait_for_selector('#r_sector', timeout=150000); took = time.time() - t0; check(t.evaluate('twice') == '', 'the reader starts once: ' + t.evaluate('twice')[-200:])
            check(t.input_value('#r_sector') == '' and t.input_value('#r_sales') == '', 'the trade and the sales are asked, with nothing chosen'); said_ = t.inner_text('#p1'); check('Your text is in English' in said_ and '1 in 7 of the lines' in said_ and 'Wages are 21,000' in said_ and t.locator('#marked mark').count() > 4, 'the sentences of the exam, and each line with its words'); t.screenshot(path=str(SHOTS / 'other' / 'small_reader_review.png'))
            def refused(piece): t.click('#go'); t.wait_for_timeout(250); check(piece in t.inner_text('#p1'), f'{piece}: ' + ' '.join(t.locator('#p1 .problem').all_inner_texts()))
            company = t.evaluate('app.company.name'); refused('Choose what the business does'); t.select_option('#r_sector', index=1); refused('Write everything you sell'); t.fill('#r_sales', '62,000')
            loans = t.locator('[data-line^="loans."] select'); check(loans.count() >= 1, 'this text has a loan')
            refused('Say what'); [loans.nth(i).select_option('loan') for i in range(loans.count())]; sides = t.locator('[data-line^="customers."] select, [data-line^="suppliers."] select'); refused('do you buy from it'); [sides.nth(i).select_option('buys' if 'Hotel' in t.locator('[data-line^="customers."], [data-line^="suppliers."]').nth(i).inner_text() else 'sells') for i in range(sides.count())]; check(t.evaluate('app.company.name') == company, 'nothing was used until now'); t.click('#go'); finish(t); t.click('#t1'); t.wait_for_timeout(300)
            got = t.evaluate('[Math.round(app.company.revenue_per_day*30.4375),Math.round(app.company.payroll_month),Math.round(app.company.rent_month),app.company.currency,app.company.loans.length]'); check(got[0] == 62000 and got[3] == 'CAD' and got[4] >= 1, got); check(not [b for b in bodies if b] and not [u for u in out if 'Tinder' in u or 'Marrow' in u], 'nothing was sent')
            check(t.evaluate(r"caches.keys().then(async ks=>{for(const k of ks)if(!k.startsWith('reader-files'))for(const r of await (await caches.open(k)).keys())if(/reader\/|\.gz/.test(r.url.replace('/ai/reader','')))return r.url;return ''})") == '', 'the page does not keep them too')
            n = len(seen()); t.goto('about:blank'); t.goto(home); t.wait_for_function('window.app&&app.ready'); mine(t, 'words'); t.wait_for_selector('#readerGo', timeout=20000); check('already here' in t.inner_text('#reader') and len(seen()) == n, 'the second time it is here'); t.click('#readerForget'); t.wait_for_function("document.getElementById('readerGo')?.innerText.startsWith('Download the reader')", timeout=20000); odd = [p for p in t.problems if not ('.gz' in p and 'ERR_ABORTED' in p)]; check(not odd, odd)      # the pause cuts a request: that is what it is for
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
        with page('1440', OWN) as t:
            mine(t, 'words'); t.click('#where .quiet'); t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300); t.click('[data-way=file]')
            t.set_input_files('#file', {'name': 'Partner book.xlsx', 'mimeType': 'x/y', 'buffer': out.getvalue()}); t.wait_for_selector('.found'); said = t.inner_text('#fileAfter'); check('1 sheet, 1 row and 1 column' in said, said[:400]); check('765432' not in said and 'Private' not in said, 'nor is it shown')
            check(t.input_value('#fileCurrency') == 'EUR', 'the format of the cells says the currency'); t.set_viewport_size({'width': 1440, 'height': 1400}); t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'hidden_file.png')); ticked = t.evaluate("[...document.querySelectorAll('.found input[type=checkbox]')].map(i=>[i.ariaLabel.slice(4),i.checked,i.disabled])"); check([x[0] for x in ticked if x[1]] == ['Sales', 'Wages', 'Rent', 'Loan balance', 'Cash at bank'] and ['Credit line', False, True] in ticked, ticked)
            t.click('#buildForm'); check('still owed' in t.inner_text('#p1 .problem'), 'what is owed is not what is paid'); t.click('#readFile'); t.wait_for_selector('#sendFile'); shown = t.inner_text('#exactFile'); check(not mock.Handler.seen and '52000' in shown, 'first it is shown')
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
            t.click('#t5'); t.wait_for_timeout(300); check('A historical test of order' in t.inner_text('#note') and 'Mostly small or medium' in t.inner_text('#proof'), f'{size}: what was not tried is said, also before a run'); check('The AI that reads your words' in t.inner_text('body'), f'{size}: the exam of the reader is there'); check(not t.problems, t.problems)
    with page('1440', None, service_workers='block') as t:
        t.goto(URL + '404.html'); check(not t.problems, t.problems)
        held = []; t.route('**/library.json', lambda r: held.append(r)); t.goto(URL); t.wait_for_function('window.app&&app.ready'); t.wait_for_timeout(300); check(held, 'the sales are on their way'); t.click('#go'); t.wait_for_timeout(700); figures = t.locator('#dials .n').all_inner_texts(); check(len(figures) == 2 and not any(f.strip() for f in figures), f'no figure before there are years: {figures}'); held[0].continue_(); finish(t); check(t.evaluate('app.scope.waiting') is None, 'the wait ends')


def evidence():
    with page('1440', None) as t:
        t.goto(URL + 'evidence.html'); shown = len(t.inner_text('main').split()); check(shown < 2800, f'what is read without opening anything, with the table of the exam in view: {shown} words'); t.evaluate("document.querySelectorAll('details').forEach(d=>{d.open=true})"); check(t.locator('details').count() > 20, 'blows and protections with their sources'); whose = t.evaluate("[...document.querySelectorAll('#blows summary span')].map(s=>s.innerText)"); check(len(whose) == 15 and all(', each ' in w or ', the company' in w for w in whose), f'each chance says whose it is: {whose}'); check(not re.search(r'\]\(|%[A-Z_]+%|\{\w+\}', t.inner_text('body')), 'no link and no gap left as text'); check(t.evaluate("[...document.links].every(a=>a.getAttribute('href'))"), 'no empty link'); heads = t.evaluate("[...document.querySelectorAll('section')].map(s=>s.id)"); check(heads.index('private-test') < heads.index('engine-test') < heads.index('first'), 'the small companies first, then the listed ones, and the first program as history')
        both = t.inner_text('#engine-test'); check('First run' in both and 'Second run' in both and '07:01' in both and '10:38' in both and 'blind review found errors' in both, 'the two runs, with their dates and why'); who = t.inner_text('#reviews'); short = t.inner_text('#short'); check(heads[0] == 'short' and 'What it is not for' in short and 'No person yet' in short and 'VAT' in short, 'half a page in plain words on top'); check('?model=own' in t.inner_html('#technical'), 'and the way of technical people'); check(all(x in who for x in ('No person has reviewed it yet', '133', '55', '71', '304', 'A baker', 'A bank loan officer', 'stranger', 'auditor', 'The owner of a workshop', 'pass on this one')), 'and who tried to break it: ' + who[:300])
        for link in set(t.evaluate("[...document.querySelectorAll('a[href^=\"evidence/\"]')].map(a=>a.href)")): check(t.request.get(link).ok, link)
        t.wait_for_timeout(300); t.screenshot(path=str(SHOTS / 'other' / 'evidence.png')); check(not t.problems, t.problems)


def going_back():
    """The button of the browser goes to the step before, a number that was touched says its before and after, and whoever leaves with a company of their own is asked first."""
    with page('1440', URL) as t:
        t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(200); t.go_back(); t.wait_for_timeout(300); check(t.evaluate('app.step') == 2, 'the step before'); t.go_back(); t.wait_for_timeout(300); check(t.evaluate('app.step') == 1 and t.evaluate("app.state==='done'"), 'and the first one, with its result kept'); t.go_forward(); t.wait_for_timeout(300); check(t.evaluate('app.step') == 2, 'and forward')
        # tried and put back: it is not «changed»
        t.click('#t1'); cash = '.num[data-path="cash"]'; t.click(cash); t.keyboard.press('Control+A'); t.keyboard.type('45000'); t.keyboard.press('Enter'); t.wait_for_timeout(200); check(t.evaluate('app.changed') is True, 'changed'); t.click(cash); t.keyboard.press('Control+A'); t.keyboard.type('105000'); t.keyboard.press('Enter'); t.wait_for_timeout(200); check(t.evaluate('app.changed') is False, 'and as it was given')
        mine(t); t.fill('#f_sales', '42000'); t.select_option('#f_country', 'MX'); check(t.input_value('#f_currency') == 'MXN', 'the country says the currency'); t.click('#go'); finish(t); check(re.search(r'MX\$', t.inner_text('#p2')) and not re.search(r'(?<![A-Z])\$\d', t.inner_text('body')), 'one sign for one currency'); asked = []; t.on('dialog', lambda d: (asked.append(d.type), d.accept())); t.goto('about:blank'); check(asked == ['beforeunload'], f'it asks before it is lost: {asked}')


def narrow_screens():
    """Nothing wider than the screen on a phone and on a tablet: every step of every example, with its dearest plan, and a company of one's own with one blow."""
    out = []
    WIDE = "[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&!e.closest('.unseen')&&e.getBoundingClientRect().right>innerWidth+1).slice(0,3).map(e=>e.id||e.className||e.tagName)]"
    for size in ('phone', 'tablet'):
        with page(size, URL) as t:
            def steps(name):
                for k in (2, 3, 4, 5, 1):
                    t.click(f'#t{k}'); t.wait_for_timeout(200)
                    if k == 4: t.evaluate("()=>{const p=app.result.plans.plans;app.usePlan(p.at(-1))}"); t.wait_for_timeout(150)
                    w = t.evaluate(WIDE); out.extend([[size, name, k, w]] if w[0] > 0 or w[1] else [])
            for name in ('transport', 'cleaning', 'restaurant', 'bookshop', 'seller', 'laboratory'): example(t, name); t.click('#go'); finish(t); steps(name)
            mine(t); t.fill('#f_name', 'Panadería y Repostería de los Hermanos'); t.fill('#f_sales', '420000'); t.select_option('#f_country', 'MX'); t.select_option('#f_sector', 'food'); t.fill('#f_cash', '60000'); t.fill('#f_share', '45'); t.fill('#f_pays', '60'); t.click('#runMine' if t.locator('#runMine').count() else '#go'); finish(t); steps('own'); check(not t.problems, t.problems)
    check(not out, out)


def last_visitors():
    """What the last two visitors found: the note that a guess is behind the red number is there at every width and in any currency; twelve months that rise are asked and never supposed; and with a plan no square carries the figures of today."""
    for size in ('1366', '1440', 'phone'):
        with page(size, URL) as t:
            mine(t); t.fill('#f_name', 'La Espiga'); t.select_option('#f_country', 'MX'); t.select_option('#f_sector', 'food')
            for k, v in (('sales', 420000), ('share', 33), ('pays', 45), ('customers_pay_days', 0), ('inputs', 41), ('payroll', 95000), ('rent', 22000), ('other_fixed', 18000), ('owner', 25000), ('cash', 85000)): t.fill(f'#f_{k}', str(v))
            t.click('#runMine' if size == 'phone' else '#go'); finish(t); t.click('#t3'); t.wait_for_timeout(500); guess = t.evaluate('app.shown().set.guess?.text'); check(guess and 'MX$' in said(t), f'{size}: {guess} {said(t)}')
            note = t.locator('.rests:visible'); check(note.count() == 1 and 'our guess' in note.inner_text() and t.is_visible('#fixGuess'), f'{size}: what the number rests on is said: {note.all_inner_texts()}'); most = t.evaluate("(w=>w.behind.filter(b=>b.blow!==null).sort((a,b)=>b.share-a.share)[0].blow)(app.result.why)"); check(t.locator('#oftenBehind').count() == (0 if t.evaluate('b=>app.shown().set.blows.includes(b)', most) else 1), f'{size}: and what is most often behind, when it is another blow')
            if size == 'phone': check(not t.problems, t.problems); continue
            t.click('#t1'); t.wait_for_selector('#question .ask1, #question details', timeout=60000); t.wait_for_timeout(1500); rise = [68000, 72000, 77000, 81000, 87000, 92000, 98000, 104000, 111000, 118000, 126000, 135000]; t.evaluate("()=>document.querySelectorAll('#question details').forEach(d=>{d.open=true})"); t.fill('#question .paste textarea', '\n'.join(map(str, rise))); t.select_option('#question .paste select', '12'); t.click('#question .paste button'); t.wait_for_selector('#isSeason', timeout=20000); box = t.inner_text('#growth')
            check('does not simulate growth' in box and 'the money that growth ties up' in box and 'We are growing' not in t.inner_text('body'), box); normal = t.evaluate('app.company.revenue_per_day*365'); check(f"{round(abs(normal / sum(rise) - 1) * 100)}% {'more' if normal > sum(rise) else 'less'}" in box, f'{normal} against {sum(rise)}: {box}')
            check(t.is_disabled('#go') and t.evaluate("app.state==='idle'&&app.step===1") and 'your season' in t.inner_text('#under'), 'nothing runs until it is answered: ' + t.inner_text('#under')); check(t.evaluate('app.result.years===null||app.result.years===undefined') and t.evaluate('!app.scope.shown'), 'and the years of before are not behind the question'); t.click('#isSeason'); t.wait_for_timeout(300); check(not t.is_disabled('#go'), 'and then it does'); t.click('#go'); finish(t); check(t.evaluate('app.result.settings.sales_from') == 'history', 'with those months'); check(not t.problems, t.problems)
    with page('1440', URL) as t:
        t.click('#go'); finish(t); t.evaluate('()=>{app.result.blows.focus_note=null;app.go(3);app.redrawCompany()}'); t.wait_for_timeout(200); t.evaluate('()=>{app.go(2);app.go(3)}'); line = t.inner_text('#oftenBehind'); check(re.fullmatch(r'Most often behind the years that ran out: supermarket leaves, \d+ of 100, but alone it is not enough\.', line), 'another blow is behind more years than the pair of the chart: ' + line)
        t.evaluate("()=>{const p=app.result.plans,L=app.result.library,s=app.result.blows.sets.find(s=>s.blows.length===2&&p.plans[p.first_step.plan].pairs_left.some(q=>s.blows.every(b=>q.includes(b)))&&s.blows.every(b=>/leaves|Sales fall/.test(L[b].name)));app.usePlan(p.plans[p.first_step.plan]);app.openSet(s);app.go(3);app.lookWith(true)}"); t.wait_for_function('app.now', timeout=20000); t.wait_for_timeout(4700); t.click('#allPairs summary'); t.wait_for_timeout(300)
        today, then = t.evaluate("[app.shown().set.hole.deepest,app.now.hole.deepest]"); check(today != then, 'the plan changes it'); shown = t.inner_text('#p3 .both'); figure = f"{t.evaluate('app.now.lasts')} days"; check(figure in shown and f"{t.evaluate('app.shown().set.lasts')} days" not in shown, f'the sentence of the square is of the year with the plan: {shown}'); others = t.evaluate("[...document.querySelectorAll('.tri button:not(.sel)')].map(b=>b.ariaLabel).filter(l=>/missing|\\d days/.test(l))"); check(not others, f'and the other squares carry no figure of today: {others[:3]}'); check('no longer ten days without money' in t.inner_text('#p3 .key') and 'gets through' not in t.inner_text('#p3 .key'), t.inner_text('#p3 .key')); check(not t.problems, t.problems)


def good_news():
    """Green is only for a year in which every payment is made and something is left; and the two counts of the years go together wherever one is."""
    with page('1440', URL, reduced_motion='reduce') as t:
        seen = {}
        for name in ('transport', 'cleaning', 'seller', 'restaurant'):
            example(t, name); t.click('#go'); finish(t); check('it misses no payday' in said(t), said(t))
            for k in t.evaluate('app.result.plans.slider.slice(1)'):
                t.evaluate("k=>{const b=app.result.blows;app.usePlan(app.result.plans.plans[k]);app.openSet(b.sets[b.main]);app.go(3);app.lookWith(true)}", k); t.wait_for_function('app.now', timeout=20000); t.wait_for_timeout(250)
                how, dial, green = t.evaluate("[app.now.outcome,document.getElementById('dials').innerText,!!document.querySelector('#dials .good')]"); seen[how] = seen.get(how, 0) + 1
                check(green == (how == 'gets-through'), f'{name}, plan {k}: {how} is shown {"in green" if green else "as bad news"}: {dial}')
        check(len(seen) >= 2, f'only {seen}'); check(not t.problems, t.problems); return seen


def one_cause():
    """One cause that brings two blows: the engine answers for every number of days, the AI gives no figure, nothing is counted before the owner says so, and the page goes back to what it was."""
    def days(t, n): t.evaluate("n=>{const s=document.getElementById('causeDays');s.value=n;s.dispatchEvent(new Event('input'))}", n); t.wait_for_function("n=>app.proposedSet?.cause?.says.startsWith(n+' day')", arg=n, timeout=20000); t.wait_for_timeout(120)
    seen = {}
    for size in ('1440', '1366', 'phone', 'tablet'):
        with page(size, URL) as t:
            t.click('#go'); finish(t); before = t.evaluate('[app.result.years.got_through,app.result.library.length,app.result.blows.sets.length]'); t.click('#t3'); t.wait_for_selector('#seeCause', timeout=30000)
            check('Could one single thing' in t.inner_text('#cause') and re.search(r'Written beforehand by .*(?:Claude|GPT)', t.inner_text('#cause h3')), t.inner_text('#cause')); no_overflow(t, f'{size} closed')
            t.click('#seeCause'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(5200); text = t.inner_text('#cause'); t.mouse.move(3, 3); t.wait_for_timeout(150)
            t.screenshot(path=str(SHOTS / ('18_one_cause_two_blows.png' if size == '1440' else f'{size}/18_one_cause_two_blows.png'))); check(re.search(r'Written beforehand by (?:Claude|GPT)[\w. -]+, \d+ December; played now by the engine', text) and not re.search(r'undefined|NaN|null|\bC\d\b|\bS\d\b', text), text)
            least = t.evaluate("+document.getElementById('causeDays').value"); top = t.evaluate("+document.getElementById('causeDays').max"); check(1 < least < top, [least, top]); check(f'{least} days' in said(t) and 'cash runs out' in said(t), said(t)); check(f'With {least - 1} days' in t.inner_text('#causeSays'), t.inner_text('#causeSays'))
            zero = t.evaluate('app.scope.y(0)'); room = t.evaluate("document.getElementById('scope').getBoundingClientRect().top")
            for n in (least - 1, 10, top, least):
                days(t, n); got, dial, line = t.evaluate('app.proposedSet.outcome'), said(t), t.inner_text('#causeSays')
                check(('runs out on' in line) == (got == 'runs-out') and ('gets through.' in line) == (got == 'gets-through'), [n, got, line]); check(f'{n} day' in dial and ('cash runs out' in dial) == (got == 'runs-out'), [n, got, dial]); check((n >= least) == (got == 'runs-out'), [n, least, got])
                check(t.evaluate("Boolean(document.querySelector('#dials .good'))") == (got == 'gets-through'), f'{n}: green only when everything is paid'); check(not re.search(r'undefined|NaN| on \.', line + dial + t.inner_text('#note')), line + dial + t.inner_text('#note'))
                check(abs(t.evaluate('app.scope.y(0)') - zero) < .6, 'the scale does not move with the days'); check(abs(t.evaluate("document.getElementById('scope').getBoundingClientRect().top") - room) < 2, f'{size}, {n} days: the chart does not move')
            # a finger that runs over the whole bar: the last number is the one that stays, and nothing is left behind
            t.evaluate("()=>{const s=document.getElementById('causeDays');for(let n=1;n<=+s.max;n+=3){s.value=n;s.dispatchEvent(new Event('input'))}}"); days(t, least); check(t.evaluate('app.proposedSet.outcome') == 'runs-out' and f'{least} days' in said(t), said(t))
            zones = t.evaluate("[...document.querySelectorAll('.zones i')].map(i=>[i.className,+i.style.flexGrow])"); check(sum(z[1] for z in zones) == top and zones[-1][0] == 'out', zones); no_overflow(t, f'{size} open')
            if size == 'phone': check(t.evaluate("(()=>{const a=document.getElementById('dials').getBoundingClientRect(),b=document.getElementById('causeDays').getBoundingClientRect();return a.top>=0&&b.top>a.top&&b.bottom<innerHeight&&b.height>=30})()"), 'the days are under the large number, and both are seen')
            check(t.evaluate('[app.result.years.got_through,app.result.library.length,app.result.blows.sets.length]') == before, 'to look at it changes nothing')
            # the answer is about the cause and not about the question, which can go in both directions: two buttons, of the same size and dress
            two = t.evaluate("['causeYes','causeNo'].map(i=>{const b=document.getElementById(i),r=b.getBoundingClientRect(),c=getComputedStyle(b);return [b.innerText,Math.round(r.width),Math.round(r.height),c.color,c.borderColor,c.backgroundColor,c.fontSize].map(String)})"); check(two[0][0].startswith('It could happen here') and two[1][0].startswith('Not here') and two[0][1:] == two[1][1:], two); check('To decide, think of this' in t.inner_text('#causeAnswer') and not re.search(r'\bYes\b', t.inner_text('#causeAnswer')), t.inner_text('#causeAnswer'))
            t.click('#causeWork summary'); work = t.inner_text('#causeWork'); check('labels and no names' in work and re.search(r'We asked \d+ times', work) and re.search(r'(Claude|GPT|Qwen)[\w. -]+, recorded on', work), work); check(t.evaluate("/^https:/.test(document.querySelector('#causeFrom a')?.href)") or 'Not checked' in t.inner_text('#causeFrom'), 'where the link comes from')
            if size == '1440':
                t.click('.sets button >> nth=1'); t.wait_for_timeout(400); check(not t.evaluate('Boolean(app.proposedSet)') and 'days' not in said(t).split('short')[0], 'another pair takes its place: ' + said(t))
                turn = t.evaluate('app.turn'); t.click('#causeYes'); t.wait_for_function('n=>app.turn>n', arg=turn, timeout=5000); finish(t); check(t.evaluate('app.result.library.filter(b=>b.proposed_by_ai).length') == 1, 'accepted, it is one blow of the list'); after = t.evaluate('app.result.years.got_through'); check(after <= before[0], [after, before]); seen['counted'] = [before[0], after]
                t.wait_for_function("document.getElementById('causeCounted')?.innerText.includes('Without it')", timeout=20000); t.wait_for_timeout(900); check(t.evaluate("(()=>{const r=document.getElementById('causeCounted').getBoundingClientRect(),p=document.getElementById('panel').getBoundingClientRect();return r.top>=p.top-2&&r.bottom<=p.bottom+2})()") and t.evaluate('Boolean(app.proposedSet?.cause)'), f"what the answer changed is where the owner is looking, and the chart is still of this cause: {t.evaluate('''(()=>{const r=document.getElementById('causeCounted').getBoundingClientRect(),p=document.getElementById('panel').getBoundingClientRect();return [r.top,r.bottom,p.top,p.bottom,app.step,!!app.proposedSet?.cause]})()''')}"); check('our assumption' in t.inner_text('#cause'), 'and how often it comes is said to be ours'); line = t.inner_text('#causeCounted'); check('Take it out' in t.inner_text('#causeYes') and f'{after:,}' in line and f'{before[0]:,}' in line and 'misses no payday' in line, line); days(t, least - 1); check('it does not' not in t.inner_text('#causeSays') and t.evaluate('app.proposedSet.outcome') != 'runs-out', 'counted, the same days say the same'); days(t, least); check(t.evaluate('app.proposedSet.outcome') == 'runs-out', 'and from that one it runs out'); turn = t.evaluate('app.turn'); t.click('#causeYes'); t.wait_for_function('n=>app.turn>n', arg=turn, timeout=5000); finish(t); check(t.evaluate('[app.result.years.got_through,app.result.library.length,app.result.blows.sets.length]') == before, 'taken out, everything is as before')
            check(not t.problems, t.problems); seen[size] = least
    # every example: the causes that were kept are still fatal for the engine of today, on the day that the chart plays; one says that none was found, and two have nothing to ask
    kept = json.loads((WEB.parent / 'evidence/cause/recorded.json').read_text(encoding='utf-8'))
    with page('1440', URL, reduced_motion='reduce') as t:
        for name, told in kept.items():
            example(t, name); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_function("!document.getElementById('causeWait')", timeout=30000); t.wait_for_timeout(600); text = t.inner_text('#cause') if t.locator('#cause').count() else ''
            if not told['pairs']: check(text.strip() == '', f'{name}: {text}'); continue
            if not told['answers']: check(told['none'] in text and re.search(r'We asked \d+ times', t.evaluate("document.getElementById('cause').textContent")) and not t.locator('#seeCause').count(), f'{name}: {text}'); continue
            t.click('#seeCause')
            for k in range(told['counts']['shown']):
                t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(700); least = t.evaluate("+(document.getElementById('causeDays')?.value??0)"); check(t.evaluate("app.proposedSet.outcome") == 'runs-out' and 'cash runs out' in said(t), f'{name}, {k}: {said(t)}'); seen.setdefault(name, []).append([t.inner_text('#cause .cause_'), least])
                t.evaluate('()=>{app.proposedSet=null}'); t.click('#causeNo')
            # the ones that could not happen here do not come back by themselves, and it is said
            t.wait_for_selector('#causesOver', timeout=5000); check(len({c for c, _ in seen[name]}) == told['counts']['shown'] and 'could not happen here' in t.inner_text('#causesOver') or 'None of them counts' in t.inner_text('#causesOver'), f"{name}: {seen[name]} {t.inner_text('#cause')}"); check(not t.evaluate('Boolean(app.proposedSet)') and not t.locator('#seeCause').count(), 'the pair takes its chart again'); t.click('#causesAgain'); t.wait_for_function('app.proposedSet?.cause', timeout=20000)
        check(not t.problems, t.problems)
    return seen


def one_cause_asked():
    """With somebody's own company nothing is asked by itself: what goes is shown first, without a name, and a model that does not answer leaves the page as it was."""
    server = mock.start(); mock.Handler.seen.clear(); everything = lambda: json.dumps(mock.Handler.seen, ensure_ascii=False)
    try:
        with page('1440', URL) as t:
            t.evaluate("()=>{app.company.cash+=1000;app.example=null;app.changed=true}"); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(900); check(not t.locator('#lookCause').count() and 'model is looking' not in t.inner_text('#cause'), 'without a model there is no door to one')
        with page('1440', OWN) as t:
            mine(t, 'words'); t.click('#where .quiet'); t.fill('#doorAddress', 'http://127.0.0.1:8139/v1'); t.click('text=Use this one'); t.wait_for_timeout(300)
            example(t, 'transport'); t.evaluate("()=>{const c=structuredClone(app.company);c.cash+=1000;app.company=c;app.example=null;app.changed=true}"); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_selector('#lookCause', timeout=20000); check(not mock.Handler.seen, 'nothing was asked yet')
            t.click('#lookCause'); t.wait_for_selector('#causeGoes', timeout=20000); shown = t.inner_text('#causeGoes'); names = t.evaluate('[app.company.name,...app.company.customers.map(c=>c.name),...app.company.suppliers.map(s=>s.name)]'); check(not [n for n in names if n in shown] and 'C1' in shown, shown); check(not mock.Handler.seen, 'it is only shown')
            t.screenshot(path=str(SHOTS / 'other' / 'one_cause_what_goes.png')); t.click('#cause .quiet'); check(t.is_visible('#lookCause') and not mock.Handler.seen, 'it can be left'); dial = said(t)
            mock.Handler.mode = 'down'; t.click('#lookCause'); t.click('#sendCause'); t.wait_for_selector('#cause .problem', timeout=40000); check('Nothing has changed' in t.inner_text('#cause') and said(t) == dial, t.inner_text('#cause')); mock.Handler.mode = 'good'; mock.Handler.seen.clear()
            t.click('#lookCause'); t.click('#sendCause'); t.wait_for_function('app.proposedSet?.cause', timeout=30000); t.wait_for_timeout(600); check(len(mock.Handler.seen) == 1 and mock.Handler.seen[0]['messages'][-1]['content'].strip() == shown.strip(), 'what was shown is what went'); check(not [n for n in names if n in everything()], 'no name left the page')
            check('refused' in t.inner_text('#causeWork summary') and 'cash runs out' in said(t), t.inner_text('#cause')); t.problems[:] = [p for p in t.problems if '500' not in p and 'did not answer' not in p and 'ProviderError' not in p and 'error (500)' not in p]; check(not t.problems, t.problems)
    finally: mock.Handler.mode = 'good'; server.shutdown(); server.server_close()


def hosted_model():
    """A page built with a hosted model (HOSTED_AI=http://127.0.0.1:8139/ node web/build.ts), served at HOSTED_PAGE. It is asked for one cause of somebody's own company, and for nothing else: the words of an owner have no way to it."""
    where = os.environ.get('HOSTED_PAGE')
    if not where: return 'not tried: no HOSTED_PAGE'
    server = mock.start(); mock.Handler.seen.clear(); mock.Handler.mode = 'good'
    own = "()=>{const c=structuredClone(app.company);c.cash+=1000;app.company=c;app.example=null;app.changed=true}"
    try:
        with page('1440', where) as t:
            t.click('#go'); finish(t); t.click('#t3'); t.wait_for_selector('#seeCause', timeout=30000); t.click('#seeCause'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); check(not mock.Handler.seen, 'an example never asks it: its answers are kept')
            mine(t, 'words'); check('hosted' not in t.inner_text('#panel').lower() and not t.is_visible('#readWords'), 'the words of an owner have no door to it')
            example(t, 'transport'); t.evaluate(own); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_selector('#lookCause', timeout=20000); check(not mock.Handler.seen, 'nothing is asked by itself'); before = t.evaluate('[app.result.years.got_through,app.result.library.length]'); dial = said(t)
            names = t.evaluate('[app.company.name,...app.company.customers.map(c=>c.name),...app.company.suppliers.map(s=>s.name)]')
            for mode, says in (('limit', 'answers of today are used up'), ('slow', 'did not answer')):
                mock.Handler.mode = mode; t.click('#lookCause'); t.wait_for_selector('#causeGoes', timeout=20000); check('hosted model' in t.inner_text('#cause') and not [n for n in names if n in t.inner_text('#causeGoes')], t.inner_text('#cause')); t0 = time.time(); t.click('#sendCause'); t.wait_for_selector('#cause .problem', timeout=40000)
                check(says in t.inner_text('#cause .problem') and 'Nothing has changed' in t.inner_text('#cause .problem') and time.time() - t0 < 28, t.inner_text('#cause')); check(said(t) == dial and t.evaluate('[app.result.years.got_through,app.result.library.length]') == before, 'the page stays as it was')
            t.wait_for_timeout(9000); mock.Handler.mode = 'good'; asked = len(mock.Handler.seen); check(asked == 2, f'one question each time, and no second one behind: {asked}'); t.click('#lookCause'); t.click('#sendCause'); t.wait_for_function('app.proposedSet?.cause', timeout=30000); t.wait_for_timeout(600)
            check(mock.Handler.seen[-1]['job'] == 'cause' and not [n for n in names if n in json.dumps(mock.Handler.seen, ensure_ascii=False)], 'labels, and no name'); check('cash runs out' in said(t) and 'Not checked' in t.inner_text('#causeFrom'), t.inner_text('#cause')); t.screenshot(path=str(SHOTS / 'other' / 'one_cause_hosted.png'))
            t.problems[:] = [p for p in t.problems if '429' not in p and 'did not answer' not in p and 'ProviderError' not in p and 'no answer in time' not in p and 'Error: ' not in p and 'ERR_ABORTED' not in p]; check(not t.problems, t.problems)
    finally: mock.Handler.mode = 'good'; server.shutdown(); server.server_close()


def any_company():
    """The library that the strong models wrote beforehand: with a changed example and with somebody's own company the engine plays the causes of its trade, nothing leaves the page, and it says when none is enough."""
    changed = "k=>{const c=structuredClone(app.company);c.cash=Math.round(c.cash*k);app.company=c;app.changed=true;app.redrawCompany()}"
    with page('1440', URL) as t:
        if t.evaluate("fetch('data/causes.json').then(r=>r.status)") != 200: return 'not tried: this page has no library'
        library = t.evaluate("fetch('data/causes.json').then(r=>r.json())"); sent = []; t.on('request', lambda r: sent.append(r.url) if r.method != 'GET' else None); seen = {}
        for name, k in (('transport', 1.01), ('transport', 40), ('cleaning', 1.01), ('seller', 1.01), ('restaurant', 1.01)):
            example(t, name); t.evaluate(changed, k); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(400)
            if not t.locator('#cause').count(): seen[f'{name} x{k}'] = 'no pair'; continue
            t.wait_for_function("document.querySelector('#seeCause,#noCause')||app.result.blows.needed===1", timeout=60000); t.wait_for_timeout(300)
            if not t.locator('#seeCause,#noCause').count(): seen[f'{name} x{k}'] = 'one blow is enough'; continue
            text = t.inner_text('#cause'); check('Written beforehand by Claude Opus 5.6 and GPT-6.3 Astra; played now on this company by the engine' in text and not re.search(r'\blive\b|undefined|NaN|\bC\d\b|\bS\d\b', text), text); no_overflow(t, f'{name} library'); check(t.evaluate("(()=>{const p=document.getElementById('panel').getBoundingClientRect();return [...document.querySelectorAll('#cause *')].every(e=>e.getBoundingClientRect().right<=p.right+1)})()"), 'nothing leaves its column')
            if t.locator('#noCause').count(): check(re.search(r'None of the causes written for this trade would empty its cash by itself|No two blows were found', text), text); seen[f'{name} x{k}'] = 'none'; continue
            t.click('#seeCause'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(700); its = t.inner_text('#cause'); check('Written beforehand' in its and 'does not know this company' in t.evaluate("document.getElementById('causeWork').textContent") and t.inner_text('#cause .q').endswith('?'), its); check(t.evaluate('app.proposedSet.outcome') == 'runs-out' and 'cash runs out' in said(t) and not re.search(r'\b0 days', said(t) + its) and not re.search(r'undefined|NaN|\bC\d\b|\bS\d\b', its), its); seen[f'{name} x{k}'] = [t.inner_text('#cause .cause_'), said(t)]
            while 'another cause' in t.inner_text('#causeNo'):                      # the others too: the ones that need more days than the readers were asked about say it
                t.evaluate('()=>{app.proposedSet=null}'); t.click('#causeNo'); t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(500); least = t.evaluate("+(document.getElementById('causeDays')?.value??0)"); late = 'If it is paid' in said(t); check((least > library['read_for']['days'] and not late) == bool(t.locator('#causeBeyond').count()), [least, t.inner_text('#cause')]); seen[f'{name} x{k}'].append([t.inner_text('#cause .cause_'), least])
        example(t, 'transport'); t.click('#go'); finish(t); t.click('#t3'); t.wait_for_selector('#seeCause', timeout=30000); check('on this company' not in t.inner_text('#cause'), 'an example as it is keeps its own answers')
        mine(t); t.fill('#f_name', 'North Yard'); t.select_option('#f_country', 'GB'); t.select_option('#f_sector', 'transport')
        for f, v in (('sales', 90000), ('share', 42), ('pays', 60), ('customers_pay_days', 30), ('inputs', 40), ('payroll', 24000), ('rent', 3000), ('other_fixed', 5000), ('owner', 4000), ('cash', 30000)): t.fill(f'#f_{f}', str(v))
        t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(600)
        if t.locator('#cause').count(): t.wait_for_function("document.querySelector('#seeCause,#noCause')||app.result.blows.needed===1", timeout=60000); text = t.inner_text('#cause'); check('played now on your company by the engine' in text or t.evaluate('app.result.blows.needed===1') and not text.strip(), text); seen['own'] = text.split('\n')[-1][:160] or 'one blow is enough'
        check(not sent, f'nothing is sent: {sent}'); check(not t.problems, t.problems); return seen


def an_accountant():
    """A workshop with two large customers and a loan whose months nobody gave: the second customer can leave, what comes back is not told as money of its own, no figure is told twice in two ways, and no letter nor report states our guess as a fact."""
    with page('1366', URL) as t:
        mine(t); t.fill('#f_name', 'Hollins Precision'); t.select_option('#f_country', 'GB'); t.select_option('#f_sector', 'manufacturing'); check(not t.is_visible('#f_share2'), 'the second one is folded'); t.click('#second summary')
        for f, v in dict(sales='95,000', share='55', pays='60', share2='45', pays2='45', wages2='20', inputs='38', suppliers_paid_days='30', payroll='29,000', rent='4,800', other_fixed='6,500', owner='5,000', cash='42,000', line_limit='40,000', line_drawn='12,000', loan_payment='3,400').items(): t.fill(f'#f_{f}', v)
        no_overflow(t, 'two customers'); t.click('#go'); finish(t); check(t.evaluate("app.company.customers.map(k=>[k.name,!!k.crowd,Math.round(k.share*100),k.pays_in_days,k.payroll_share??0])") == [['The largest customer', False, 55, 60, 0], ['The second customer', False, 45, 45, .2]], t.evaluate('JSON.stringify(app.company.customers)'))
        t.click('#t3'); t.wait_for_timeout(900); names = t.evaluate('app.result.library.map(b=>b.name)'); check('The second customer leaves' in names or 'Second customer leaves' in names, f'the second one can leave: {names}')
        body = t.evaluate("document.getElementById('p3').textContent"); check(not re.search(r'then it recovers|There is money again|has money again', body), 'what comes back can be the overdraft'); guess = t.evaluate("app.origins['loans.0.months_left']?.from"); check(guess == 'typical', f'the months of the loan are our guess: {guess}')
        t.evaluate("document.querySelectorAll('#catalogue,#p3 details.blow').forEach(d=>d.open=true)"); often = t.evaluate("[...document.querySelectorAll('#p3 details.blow')].map(d=>d.innerText)"); key = next((x for x in often if x.startswith('Key person')), ''); check(key and 'One this strong' not in key and 'none is as strong as the one played here' in key, key[:400]); check(any('By itself it comes' in x for x in often), 'why it came more often than it comes by itself')
        t.click('#t4'); t.wait_for_timeout(900)
        t.evaluate("import('./app/letters.js').then(m=>m.open(app))"); t.wait_for_function("document.getElementById('letter')?.value.length>200", timeout=20000); told = []
        for i in range(t.locator('.menu button').count()): t.click(f'.menu button >> nth={i}'); told.append(t.input_value('#letter'))
        months = t.evaluate('app.company.loans[0].months_left'); bank = next((x for x in told if re.search(r'loan', x)), ''); check('[how many] months left' in bank and f'{months} months left' not in ' '.join(told), f'the months of the loan are a blank and not {months}: {bank[:900]}'); t.keyboard.press('Escape')
        t.evaluate('()=>{window.print=()=>{window.printed=1}}'); t.click('#print'); t.wait_for_function('window.printed===1', timeout=20000); one = t.evaluate("document.querySelector('.sheetOne').textContent"); check(re.search(rf'for {months} months \(our guess\)', one), 'the report says whose figure it is: ' + one[:1500]); check(not t.problems, t.problems); return f'{len(told)} letters'


def owners_bakery():
    """A bakery of a real person's kind: what the bar of days says is true at every length, also where a shorter one runs out and a longer one does not; a claim has no days; and one that was refused does not return."""
    with page('1366', URL) as t:
        if t.evaluate("fetch('data/causes.json').then(r=>r.status)") != 200: return 'not tried: this page has no library'
        mine(t); t.fill('#f_name', 'Harbour Bread'); t.select_option('#f_country', 'GB'); t.select_option('#f_sector', 'food'); t.select_option('#f_best', '7'); t.select_option('#f_worst', '1'); t.evaluate("document.querySelectorAll('#p1 details').forEach(d=>d.open=true)")
        for f, v in dict(sales='62,000', share='20', pays='60', customers_pay_days='30', inputs='34', suppliers_paid_days='21', payroll='24,500', rent='3,200', other_fixed='5,500', owner='3,000', owner_needs='', extra_pay='none', cash='14,000', line_limit='25,000', line_drawn='12,000', loan_payment='1,100', loan_months='26').items(): t.fill(f'#f_{f}', v)
        t.click('#go'); finish(t); check(t.evaluate('app.company.line.drawn') == 12000, 'none means none'); t.click('#t1'); t.wait_for_timeout(700); one = t.inner_text('#p1'); check('What the owners need to live' in one and 'stop whole' in one, 'what was left empty is told among the guesses'); check('before the payments of your loan it earns' in one, one[-900:])
        t.locator('#needsGuess .num').click(); t.keyboard.press('Control+A'); t.keyboard.type('2200'); t.keyboard.press('Enter'); check(t.evaluate('app.context.owner_needs') == 2200, 'and it is corrected there'); t.wait_for_timeout(300); t.click('#go'); finish(t)
        t.click('#t3'); t.wait_for_selector('#seeCause', timeout=60000); behind = re.search(r'behind [\d,]+ of (?:the )?([\d,]+) years[^:.]*', t.inner_text('#p3')); all_ = t.evaluate('app.result.years.n-app.result.years.got_through')
        if behind: check(int(behind[1].replace(',', '')) == all_ or f'out of the {all_:,} that ran out' in behind[0], [behind[0], all_])
        t.click('#seeCause'); names, islands = [], 0
        for _ in range(4):
            t.wait_for_function('app.proposedSet?.cause', timeout=20000); t.wait_for_timeout(600); names.append(t.inner_text('#cause .cause_')); check(not re.search(r'claim[^.]*for 1 day', t.inner_text('#cause'), re.S), 'a claim has no days')
            if t.locator('#causeDays').count():
                least, top, got = t.evaluate("+document.getElementById('causeDays').value"), t.evaluate("+document.getElementById('causeDays').max"), {}
                for n in range(max(1, least - 24), min(top, least + 6), 3):
                    t.evaluate("n=>{const s=document.getElementById('causeDays');s.value=n;s.dispatchEvent(new Event('input'))}", n); t.wait_for_function("n=>app.proposedSet?.cause?.says.startsWith(n+' day')", arg=n, timeout=20000); t.wait_for_timeout(80); got[n] = (t.evaluate('app.proposedSet.outcome'), t.inner_text('#causeSays'))
                for n, (how, line) in got.items():
                    if n >= least: check(how == 'runs-out', [names[-1], n, least, how]); continue
                    before = any(h == 'runs-out' for m, (h, _) in got.items() if m < n); islands += how != 'runs-out' and before
                    check(('Not at every length' in line) if how == 'runs-out' else (not before or 'at some shorter lengths it already does' in line), [names[-1], n, how, line])
            last_ = 'another cause' not in t.inner_text('#causeNo'); t.evaluate('()=>{app.proposedSet=null}'); t.click('#causeNo')
            if last_: break
        t.wait_for_selector('#causesOver', timeout=5000); check(len(names) == len(set(names)), names); check('None of them counts' in t.inner_text('#cause') or 'does not count' in t.inner_text('#cause'), t.inner_text('#cause')); check(not t.problems, t.problems); check(islands, 'this bakery has lengths that run out before others that do not: the sentence was tried on one'); return {'causes': names, 'lengths after one that runs out': islands}


def real_ones():
    """The real companies that went under: as many lines as papers, the counts together, nothing wider than the screen, and every line leads to its papers."""
    cases = json.loads((WEB.parent / 'evidence/real-cases/cases.json').read_text(encoding='utf-8'))['cases']
    for size in SIZES:
        with page(size, URL) as t:
            t.click('#t5'); t.wait_for_timeout(400)
            if size not in ('phone', 'tablet'):
                check(t.locator('.tried').count() == 2 and not t.locator('.rows_').count(), 'the two tests are there first'); t.click('#otherView'); t.wait_for_timeout(200); check(not t.locator('.tried').count() and t.evaluate("document.activeElement.id==='otherView'"), 'they change places, and the keyboard stays')
                check(t.evaluate("(()=>{const r=[...document.querySelectorAll('.rows_ a')].map(a=>[a.getBoundingClientRect(),...[...a.children].map(c=>c.getBoundingClientRect())]);return r.every(([a,...k],i)=>k.every(c=>c.top>=a.top-3&&c.bottom<=a.bottom+3))&&document.querySelector('.under_').getBoundingClientRect().bottom<=document.getElementById('proof').getBoundingClientRect().bottom})()"), f'{size}: every line has room')
            check(t.locator('.rows_ a').count() == len(cases), 'all of them'); text = t.inner_text('#proof'); check(re.search(r'more than one later event as the reason, .* and in .* we found none in the papers that we read', text.replace('\n', ' ')) and '%' not in t.inner_text('#realOnes') and 'not a test' in text, text[:300]); no_overflow(t, f'{size} real')
            if size in ('phone', 'tablet'): t.locator('#realOnes').scroll_into_view_if_needed(); t.evaluate("document.querySelector('.both_ ~ h2').scrollIntoView()")
            t.mouse.move(3, 3); t.wait_for_timeout(150); t.screenshot(path=str(SHOTS / ('19_twelve_real_companies.png' if size == '1440' else f'{size}/19_twelve_real_companies.png')))
            first = t.locator('.rows_ a').first; to = first.get_attribute('href').split('#')[1]; first.click(); t.wait_for_url(f'**/real-companies.html#{to}'); check(t.locator('section.case').count() == len(cases) and t.is_visible(f'#{to} .line'), 'its papers'); no_overflow(t, f'{size} papers')
            body = t.inner_text('body'); check('1,853 of 5,460' in body and 'not in our list' in body.lower() and not re.search(r'undefined|NaN|null|\bwarned\b|saw them coming', body), 'what goes against us is there'); check(t.evaluate("[...document.querySelectorAll('main a[href^=http]')].every(a=>a.rel==='noopener')"), 'links'); check(not t.problems, t.problems)


def known_cases():
    """One real case for each blow of the pair that is on the screen, folded, with its link; nothing under a cause of the AI."""
    known = {k['id']: k for k in json.loads((WEB.parent / 'evidence/real-cases/known.json').read_text(encoding='utf-8'))['cases']}; check(len(known) == 15, len(known))
    for size in ('1366', 'phone'):
        with page(size, URL) as t:
            t.click('#go'); finish(t); t.click('#t3'); t.wait_for_timeout(600)
            for k in (0, 1, 2):
                t.click(f'.sets button >> nth={k}'); t.wait_for_timeout(250); ids = t.evaluate('app.shown().set.blows.map(b=>app.shown().library[b].id)'); rows = t.locator('#happened details'); check(rows.count() == len(ids), [ids, rows.count()])
                for i, b in enumerate(ids):
                    row = rows.nth(i); check(f"It happened to {known[b]['who']}, {known[b]['when']}" in row.inner_text(), row.inner_text()); row.locator('summary').click(); check(known[b]['sentence'] in row.inner_text() and row.locator('a').get_attribute('href') == known[b]['url'], row.inner_text())
                no_overflow(t, f'{size} known')
            check(not t.problems, t.problems)


TESTS = {**{f'route {s}': (lambda s=s: route(s)) for s in SIZES}, 'bridge': bridge, 'slider': slider, 'numbers': numbers, 'switches': switches, 'plans': plans, 'own company': own_company, 'without sales': without_sales, 'with AI': with_ai, 'broken blow': broken_blow, 'without network': without_network, 'report': report, 'access': access, 'words': words, 'evidence': evidence, **{f'an owner, {s}': (lambda s=s: an_owner(s)) for s in ('phone', '1440')}, 'links': links, 'two rounds': two_rounds, 'nothing jumps': nothing_jumps, 'boxes': boxes, 'words of an owner': words_of_an_owner, 'words apart': words_apart, 'one company at a time': one_company_at_a_time, 'recorded': recorded, 'small reader': small_reader, 'hidden file': hidden_file, 'front door': front_door, 'going back': going_back, 'narrow screens': narrow_screens, 'good news': good_news, 'one cause': one_cause, 'cause asked': one_cause_asked, 'real ones': real_ones, 'known cases': known_cases, 'hosted model': hosted_model, 'any company': any_company, 'an accountant': an_accountant, 'an owner, bakery': owners_bakery, 'last visitors': last_visitors}
if __name__ == '__main__':
    wanted, failed = ' '.join(sys.argv[1:]), 0
    for name, test in TESTS.items():
        if wanted and wanted not in name: continue
        t0 = time.time()
        try: note = test(); print(f'ok    {name} ({time.time() - t0:.0f} s) {json.dumps(note) if note else ""}', flush=True)
        except Exception as error: failed += 1; where = [f.lineno for f in traceback.extract_tb(error.__traceback__) if f.filename.endswith('test_page.py')]; print(f'FAIL  {name}, line {where[-2] if str(error) and isinstance(error, AssertionError) and len(where) > 1 else where[-1]}: {str(error)[:600]}', flush=True)
    sys.exit(1 if failed else 0)
