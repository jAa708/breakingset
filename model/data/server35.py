"""Client of the shared 35B model: one request at a time, a counter on disk that never lets us pass the budget, answers kept on disk."""
import json, time, urllib.request, pathlib, os
WORK = pathlib.Path(os.environ.get('READER_WORK') or exit('READER_WORK is needed: the folder for the heavy files'))
COUNT, BUDGET, URL = WORK / 'data/raw35/_count.txt', 595, os.environ.get('READER_35B', 'http://127.0.0.1:18080/v1') + '/chat/completions'

def count(): return int(COUNT.read_text()) if COUNT.exists() else 1          # one request was spent on the speed test

def ask(messages, max_tokens=2000, temperature=0.9, seed=1, retries=3):
    for k in range(retries):
        n = count()
        if n >= BUDGET: raise SystemExit(f'budget of {BUDGET} requests reached')
        COUNT.write_text(str(n + 1))
        body = json.dumps({'messages': messages, 'max_tokens': max_tokens, 'temperature': temperature, 'top_p': 0.95, 'seed': seed + k,
                           'chat_template_kwargs': {'enable_thinking': False}}).encode()
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(URL, body, {'Content-Type': 'application/json'}), timeout=900))
            return r['choices'][0]['message']['content'], r['choices'][0].get('finish_reason')
        except Exception as e:
            print('retry', k, repr(e)[:200], flush=True); time.sleep(20)
    return None, 'error'
