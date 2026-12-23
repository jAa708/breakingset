"""Answers of a model in transformers (greedy). usage: generate.py MODEL_DIR SET OUT.jsonl  where SET is dev or a jsonl file"""
import sys, json, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'train'))
from common import *
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
def main(mdir, which, out, limit=None, bs=8):
    tok = AutoTokenizer.from_pretrained(mdir); tok.padding_side = 'left'; model = AutoModelForCausalLM.from_pretrained(mdir, dtype=torch.bfloat16, attn_implementation='sdpa').cuda().eval()
    rows = dev_cases() if which == 'dev' else load(which); rows = rows[:int(limit)] if limit else rows; res = []; t0 = time.time(); pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True); torch.cuda.set_per_process_memory_fraction(.9)
    order = sorted(range(len(rows)), key=lambda i: len(rows[i]['words']))
    for i in range(0, len(rows), bs):
        b = [rows[j] for j in order[i:i + bs]]; x = tok([prompt(tok, r) for r in b], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        with torch.no_grad(): y = model.generate(**x, max_new_tokens=480, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
        for r, o in zip(b, y): res.append({'id': r['id'], 'out': tok.decode(o[x['input_ids'].shape[1]:], skip_special_tokens=True)})
        pathlib.Path(out).write_text('\n'.join(json.dumps(r, ensure_ascii=False) for r in res) + '\n', encoding='utf8'); torch.cuda.empty_cache(); print(len(res), 'of', len(rows), round(time.time() - t0), 's', flush=True)
    print(len(res), 'answers in', round(time.time() - t0), 's')
if __name__ == '__main__': main(*sys.argv[1:])
