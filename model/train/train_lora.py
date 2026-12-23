"""LoRA training on the graphics card. usage: train_lora.py BASE_DIR DATA.jsonl RUN_DIR [--epochs 3 --lr 2e-4 --rank 64 --tokens 7000]
Saves a checkpoint every --save steps and continues from the last one if it is started again."""
from common import *
import argparse, math, random, time, torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import LoraConfig, get_peft_model, PeftModel
a = argparse.ArgumentParser(); a.add_argument('base'); a.add_argument('data'); a.add_argument('run'); a.add_argument('--epochs', type=float, default=3); a.add_argument('--lr', type=float, default=2e-4); a.add_argument('--rank', type=int, default=64); a.add_argument('--tokens', type=int, default=5600); a.add_argument('--accum', type=int, default=2); a.add_argument('--save', type=int, default=400); a.add_argument('--seed', type=int, default=7); a.add_argument('--drop', type=float, default=.05); a.add_argument('--adapter'); a = a.parse_args()
torch.manual_seed(a.seed); R = random.Random(a.seed); run = pathlib.Path(a.run); run.mkdir(parents=True, exist_ok=True); torch.backends.cuda.matmul.allow_tf32 = True
tok = AutoTokenizer.from_pretrained(a.base); data = load(a.data); ex = []
for r in data:
    p = tok(prompt(tok, r), add_special_tokens=False)['input_ids']; y = tok(r['lines'] + '<|im_end|>', add_special_tokens=False)['input_ids']
    if len(p) + len(y) <= 2048: ex.append((p, y))
print(len(ex), 'examples; mean prompt', sum(len(p) for p, _ in ex) // len(ex), 'mean answer', sum(len(y) for _, y in ex) // len(ex), flush=True)
def batches(ep):
    rr = random.Random(a.seed * 1000 + ep); o = list(range(len(ex))); rr.shuffle(o); out = []
    for i in range(0, len(o), 256):                                                  # similar lengths together, inside random groups
        cur = []; m = 0
        for j in sorted(o[i:i + 256], key=lambda j: len(ex[j][0]) + len(ex[j][1])):
            n = len(ex[j][0]) + len(ex[j][1])
            if cur and max(m, n) * (len(cur) + 1) > a.tokens: out.append(cur); cur, m = [], 0
            cur.append(j); m = max(m, n)
        if cur: out.append(cur)
    rr.shuffle(out); return out
plan = []; e = 0
while e < math.ceil(a.epochs): b = batches(e); plan += b[:int(len(b) * min(1, a.epochs - e))]; e += 1
total = len(plan) // a.accum
model = AutoModelForCausalLM.from_pretrained(a.base, dtype=torch.bfloat16, attn_implementation='sdpa').cuda(); model.config.use_cache = False
model.gradient_checkpointing_enable({'use_reentrant': False}); model.enable_input_require_grads(); torch.cuda.set_per_process_memory_fraction(.9)     # better an error than spilling to slow memory
last = max(run.glob('step-*'), key=lambda p: int(p.name.split('-')[1]), default=None)
targets = ['q_proj', 'k_proj', 'v_proj', 'o_proj', 'gate_proj', 'up_proj', 'down_proj'] + (['in_proj_qkvz', 'in_proj_a', 'in_proj_b', 'out_proj', 'in_proj'] if 'linear_attn' in str(model) else [])
if last or a.adapter: model = PeftModel.from_pretrained(model, last or a.adapter, is_trainable=True)
else: model = get_peft_model(model, LoraConfig(r=a.rank, lora_alpha=a.rank, lora_dropout=a.drop, target_modules=targets, use_rslora=False))
for p in model.parameters():
    if p.requires_grad: p.data = p.data.float()
params = [p for p in model.parameters() if p.requires_grad]; print('trained parameters', sum(p.numel() for p in params), 'steps', total, flush=True)
opt = torch.optim.AdamW(params, lr=a.lr, weight_decay=.01, betas=(.9, .98), fused=True); start = 0
if last: s = torch.load(last / 'opt.pt', weights_only=False); opt.load_state_dict(s['opt']); start = s['step']; print('continues from step', start, flush=True)
lr = lambda s: a.lr * min(1, (s + 1) / 60) * (.08 + .92 * .5 * (1 + math.cos(math.pi * min(1, s / max(1, total)))))
inner = model.get_base_model(); body, head = inner.model, inner.lm_head; model.train(); t0 = time.time(); L = n = 0.; seen = 0; log = (run / 'log.jsonl').open('a')
def save(step):
    room(.6); d = run / f'step-{step}'; model.save_pretrained(d); torch.save({'opt': opt.state_dict(), 'step': step}, d / 'opt.pt')
    import shutil; every = sorted(run.glob('step-*'), key=lambda p: int(p.name.split('-')[1]))
    for old in every[:-2]: shutil.rmtree(old)                             # only the last two, and the state of the optimiser only in the newest
    for old in every[-2:-1]: (old / 'opt.pt').unlink(missing_ok=True)
for step in range(start, total):
    for g in opt.param_groups: g['lr'] = lr(step)
    part = plan[step * a.accum:(step + 1) * a.accum]; count = sum(len(ex[j][1]) for b in part for j in b)
    for b in part:
        m = max(len(ex[j][0]) + len(ex[j][1]) for j in b); ids = torch.full((len(b), m), tok.pad_token_id); att = torch.zeros((len(b), m), dtype=torch.long); lab = torch.full((len(b), m), -100)
        for i, j in enumerate(b): p, y = ex[j]; k = len(p) + len(y); ids[i, :k] = torch.tensor(p + y); att[i, :k] = 1; lab[i, len(p):k] = torch.tensor(y)
        ids, att, lab = ids.cuda(), att.cuda(), lab.cuda()
        with torch.autocast('cuda', torch.bfloat16):
            h = body(input_ids=ids, attention_mask=att).last_hidden_state[:, :-1]; t = lab[:, 1:]; k = t != -100; logits = head(h[k])
        loss = torch.nn.functional.cross_entropy(logits.float(), t[k], reduction='sum') / count; loss.backward(); L += float(loss.detach()) * count; n += count; seen += ids.numel()
    torch.nn.utils.clip_grad_norm_(params, 1.); opt.step(); opt.zero_grad(set_to_none=True)
    if (step + 1) % 20 == 0 or step + 1 == total:
        d = {'step': step + 1, 'of': total, 'loss': round(L / n, 4), 'tok_s': int(seen / (time.time() - t0)), 'min': round((time.time() - t0) / 60, 1), 'left_min': round((time.time() - t0) / 60 / (step + 1 - start) * (total - step - 1), 1), 'gb': round(torch.cuda.max_memory_allocated() / 1e9, 2)}
        print(d, flush=True); log.write(json.dumps(d) + '\n'); log.flush(); L = n = 0.
    if (step + 1) % a.save == 0: save(step + 1)
save(total); [f.unlink() for f in run.glob('step-*/opt.pt')]; room(1.6); print('merging', flush=True); model = model.merge_and_unload(); model.config.use_cache = True; model.to(torch.bfloat16).save_pretrained(run / 'merged', safe_serialization=True); tok.save_pretrained(run / 'merged'); print('done', flush=True)
