"""The four jobs of the AI with a real model, through the hosted function, as a visitor uses them. Leaves photos 11, 12 and 13.

    node web/tests/hosted.ts 8141 http://127.0.0.1:8133
    HOSTED_AI=http://127.0.0.1:8141/ OUT=<folder> node web/build.ts  and  DIST=<folder> node web/serve.ts 8133 page
    python -X utf8 web/tests/real_model.py [words] [blows] [letters]

It is not part of the suite: what a model says changes, so it checks what the page does with it and prints the rest to be read.
"""
import pathlib
import sys

from browser import page

URL = 'http://127.0.0.1:8133/page/'
SHOTS = pathlib.Path(__file__).resolve().parent.parent / 'shots'
WORDS = ('We are Tidewater Print, a print shop in Bristol, nine people. We sell about £62,000 a month. Half of it goes to Harbour Press, who pays after 60 days. '
         'The paper mill takes 14,000 a month. Wages are 24,000 a month with everything and the rent is 4,200 a month. We have 31,000 in the bank today and we pay 1,150 a month for the press, 26 months to go. December is our best month.')
DONE = "app.state==='done' && app.result.plans && app.result.why && app.result.blows && app.result.range"
wanted = sys.argv[1:] or ['words', 'blows', 'letters']

with page('1440', URL) as t:
    t.evaluate("()=>app.choose(app.core.examples[0])"); t.wait_for_timeout(500)
    if 'words' in wanted:
        t.click('.which .mine'); t.click('[data-way=words]'); t.wait_for_selector('#readWords'); print('notice:', t.inner_text('#where'))
        t.fill('#f_name', 'Tidewater Print'); t.fill('#words', WORDS); t.click('#readWords'); t.wait_for_selector('.tale', timeout=90000); t.wait_for_function("!document.querySelector('#question').innerText.includes('Looking')", timeout=60000)
        t.hover('.num[data-path="customers.0.share"]'); t.wait_for_timeout(700); t.screenshot(path=str(SHOTS / '11_my_company_in_my_words.png')); print(t.inner_text('.tale')); print('origin:', t.inner_text('#origin')); print('question:', t.inner_text('#question')[:300]); print('people:', t.evaluate('app.context.people'))
        t.evaluate("()=>app.choose(app.core.examples[0])"); t.wait_for_timeout(500)
    if 'blows' in wanted:
        t.click('#go'); t.wait_for_function(DONE, timeout=90000); t.evaluate('()=>app.go(3)'); t.wait_for_timeout(300)
        t.click('#adversary summary'); t.wait_for_function("document.getElementById('goes').textContent.length>50"); goes = t.inner_text('#goes'); print('sent:', goes); names = t.evaluate("[app.company.name,...app.company.customers.map(c=>c.name),...app.company.suppliers.map(s=>s.name)]")
        assert not [n for n in names if n in goes], 'a name is in what is sent'
        t.click('#seek'); t.wait_for_function("/Look again|did not answer|stopped/.test(document.querySelector('#adversary').innerText)", timeout=240000); t.wait_for_timeout(2500); (t.click('#adversary .sets button >> nth=0'), t.wait_for_timeout(4500), t.mouse.move(3, 3)) if t.locator('#adversary .sets button').count() else None; t.eval_on_selector('#adversary', 'e=>e.scrollIntoView()'); t.wait_for_timeout(300)
        t.screenshot(path=str(SHOTS / '12_a_blow_nobody_listed.png')); print(t.inner_text('#adversary'))
    if 'letters' in wanted:
        if t.evaluate("app.state!=='done'"): t.click('#go'); t.wait_for_function(DONE, timeout=90000)
        t.evaluate('()=>app.go(4)'); t.wait_for_timeout(300)
        t.wait_for_function('app.plan&&app.scope.wipe===1', timeout=20000); t.wait_for_timeout(500); t.click('#letters'); t.wait_for_function("document.getElementById('letter')?.value.length>100"); t.wait_for_timeout(400); print('letters:', t.inner_text('.menu').split('\n')); print('would send:', t.inner_text('#goesLetter'))
        t.click('#withModel'); t.wait_for_function("!document.getElementById('withModel').disabled&&!document.getElementById('withModel').textContent.includes('Writing')", timeout=120000); t.wait_for_timeout(500); t.screenshot(path=str(SHOTS / '13_letters.png')); print(t.inner_text('#by')); print(t.input_value('#letter')); print(t.inner_text('#byModel') if t.is_visible('#byModel') else 'no paragraph')
    print('problems:', t.problems)
