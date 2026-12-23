"""Messages composed by code from sentence patterns. usage: compose_texts.py OUT.jsonl N FIRST_SEED"""
import sys, json, random, unicodedata, collections, re
from facts import *; from texts import compose; from write_texts import draw
def rough(f, r):
    """the way people type: all in lower case, or without accents; applied to the words and to the pieces that must be found in them"""
    k = r.random(); l = f['lang']
    if k < .07: return str.lower
    if k < .13 and l in ('es', 'pt', 'fr') and not f['table']: return lambda s: ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    return None
def walk(o, fn):
    if isinstance(o, Say): o.text = fn(o.text); return o
    if isinstance(o, dict): return {k: (v if k in ('lang', 'sector', 'cur', 'kind', 'table', 'rows', 'unknown', 'protections') else walk(v, fn)) for k, v in o.items()}
    if isinstance(o, list): return [walk(v, fn) for v in o]
    if isinstance(o, tuple): return tuple(o[:1]) + tuple(walk(v, fn) for v in o[1:])
    return fn(o) if isinstance(o, str) else o
def main(out, n, first):
    n, first = int(n), int(first); ok = 0; why = collections.Counter()
    with open(out, 'w', encoding='utf8') as h:
        for s in range(first, first + n):
            try:
                f, r = draw(s, tables=.36); w = compose(f, r); fn = rough(f, r)
                if fn: 
                    w2 = fn(w); f = walk(f, fn) if fn is not str.lower else f; w = w2
                h.write(json.dumps(record(f, w, 'composed', s), ensure_ascii=False) + '\n'); ok += 1
            except (LookupError, RuntimeError, ValueError, IndexError) as e: why[(f['lang'] if 'f' in dir() else '?') + ' ' + type(e).__name__ + ' ' + str(e)[:24]] += 1
    print(ok, 'of', n); print(why.most_common(12))
if __name__ == '__main__': main(*sys.argv[1:])
