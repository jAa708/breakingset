"""Asks a language model to write whole messages from the sheet of drawn facts. usage: write_texts.py OUT.jsonl N FIRST_SEED [--server local|35b] [--langs en,es]"""
import sys, json, random, threading, queue, urllib.request, argparse, pathlib
from facts import *; from texts import sheet, sheet_b, HEAD_B, LANGNAME
W = {'en': 24, 'es': 20, 'pt': 14, 'fr': 14, 'de': 14, 'hi': 9, 'hg': 9}
def draw(seed, langs=None, rich=None, tables=.3):
    r = random.Random(seed); ls = langs or list(W); l = r.choices(ls, [W[x] for x in ls])[0]; k = r.choices(['plain', 'disordered', 'contradiction', 'missing'], [30, 30, 24, 16])[0]
    f = company(r, l, k, rich or r.uniform(.5, 1.25), r.random() < tables); return f, r
def clean(t): t = re.sub(r'<think>.*?</think>', '', t, flags=re.S).strip(); t = re.sub(r'^\s*[\(\[][^\n]{3,120}[\)\]]\s*\n', '', t); t = re.sub(r'«\s?|\s?»|\[\[|\]\]', '', t); return re.sub(r'\*\*|^#+ ', '', t, flags=re.M).strip().strip('"').strip()
JUDGE = 'Which sector is this business in? Choose one: ' + ', '.join(SECTORS) + '. Answer only with the sector, or with «unclear» if the message does not let you know.\n\nMESSAGE\n'
def local(prompt, seed, temp, most=900):
    b = json.dumps({'messages': [{'role': 'user', 'content': prompt}], 'max_tokens': most, 'temperature': temp, 'top_p': .95, 'seed': seed, 'chat_template_kwargs': {'enable_thinking': False}}).encode()
    return json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:18931/v1/chat/completions', b, {'Content-Type': 'application/json'}), timeout=600))['choices'][0]['message']['content']
def many(a):
    import facts; from server35 import ask
    out = pathlib.Path(a.out); done = {json.loads(l)['id'] for l in out.read_text(encoding='utf8').splitlines()} if out.exists() else set(); fh = out.open('a', encoding='utf8'); failed = out.with_suffix('.failed').open('a', encoding='utf8'); facts.RESERVED = a.aside; ok = bad = 0; author = 'aside' if a.aside else 'qwen35b'
    for s0 in range(a.first, a.first + a.n, a.many):
        if any(f'{author}-{s}' in done for s in range(s0, s0 + a.many)): continue
        fs = []
        for s in range(s0, s0 + a.many):
            try:
                f, r = draw(s, [a.langs.split(',')[(s0 - a.first) // a.many % len(a.langs.split(','))]], None, .34)          # one language per request
                fs.append((s, f, (sheet_b if a.aside else sheet)(f, r)))
            except (LookupError, RuntimeError, ValueError, IndexError): pass
        head = HEAD_B if a.aside else 'Do these {n} tasks one after the other. Put a line with only ===== between the answers and write nothing else.\n\n'
        t, fin = ask([{'role': 'user', 'content': head.replace('{n}', str(len(fs))) + '\n\n'.join(f'--- {"BRIEF" if a.aside else "TASK"} {i + 1} ---\n{p}' for i, (_, _, p) in enumerate(fs))}], 650 * len(fs), a.temp, s0)
        parts = [x for x in re.split(r'\n?\s*={4,}\s*\n?', clean(t or '')) if x.strip()]
        if len(parts) != len(fs): print('parts', len(parts), 'of', len(fs), fin, flush=True)
        for (s, f, _), x in zip(fs, parts):
            try: rec = record(f, re.sub(r'^-*\s*(BRIEF|TASK) \d+\s*-*\s*', '', x).strip(), author, s); fh.write(json.dumps(rec, ensure_ascii=False) + '\n'); ok += 1
            except LookupError as e: failed.write(json.dumps({'id': s, 'missing': str(e), 'lang': f['lang'], 'text': x}, ensure_ascii=False) + '\n'); bad += 1
        fh.flush(); failed.flush(); print(s0, 'ok', ok, 'bad', bad, flush=True)

def main():
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('n', type=int); a.add_argument('first', type=int); a.add_argument('--server', default='local'); a.add_argument('--langs'); a.add_argument('--par', type=int, default=8); a.add_argument('--temp', type=float, default=.9); a.add_argument('--many', type=int, default=0, help='35b only: messages per request'); a.add_argument('--hint', type=float, default=0, help='share of messages that only hint at the trade; a second question checks that it can still be known'); a.add_argument('--aside', action='store_true', help='the examples kept aside: second sheet, reserved names'); a = a.parse_args()
    if a.many: return many(a)
    out = pathlib.Path(a.out); done = {json.loads(l)['id'] for l in out.read_text(encoding='utf8').splitlines()} if out.exists() else set(); lock = threading.Lock(); q = queue.Queue(); st = {'ok': 0, 'bad': 0}
    author = 'gemma' if a.server == 'local' else 'qwen35b'
    for s in range(a.first, a.first + a.n): q.put(s)
    fh = out.open('a', encoding='utf8'); failed = out.with_suffix('.failed').open('a', encoding='utf8')
    def work():
        while True:
            try: s = q.get_nowait()
            except queue.Empty: return
            if f'{author}-{s}' in done: continue
            try: f, r = draw(s, a.langs and a.langs.split(',')); f['hint'] = r.random() < a.hint; p = sheet(f, r)
            except (LookupError, RuntimeError, ValueError, IndexError) as e: continue
            try:
                if a.server == 'local': t = local(p, s, a.temp)
                else:
                    from server35 import ask
                    t = ask([{'role': 'user', 'content': p}], 900, a.temp, s)[0]
                rec = record(f, clean(t), author, s); ok = True
                if f['hint'] and local(JUDGE + clean(t), s, 0.0, 12).strip().lower().strip('.«»') != f['sector']: raise LookupError('the sector cannot be known')
            except LookupError as e: rec = {'id': f'{author}-{s}', 'missing': str(e), 'lang': f['lang'], 'text': clean(t)}; ok = False
            except Exception as e: print(repr(e)[:200], flush=True); continue
            with lock:
                st['ok' if ok else 'bad'] += 1; (fh if ok else failed).write(json.dumps(rec, ensure_ascii=False) + '\n'); fh.flush(); failed.flush()
                if (st['ok'] + st['bad']) % 50 == 0: print(st, flush=True)
    ts = [threading.Thread(target=work) for _ in range(a.par if a.server == 'local' else 1)]; [t.start() for t in ts]; [t.join() for t in ts]; print('end', st, flush=True)
if __name__ == '__main__': main()
