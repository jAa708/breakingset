"""Puts trained weights into the browser graph of onnx-community/Qwen3-0.6B-ONNX-OPT (4 bits, blocks of 32, half precision).
The graph is the one transformers.js already runs; only the numbers change. usage: export_onnx.py HF_DIR TEMPLATE_DIR OUT_DIR"""
import sys, json, shutil, pathlib, numpy as np, onnx, torch
from safetensors import safe_open

def quantize(w, block=32, grid=21):
    """4 bits with zero point per block; the range of each block is searched for the smallest squared error."""
    N, K = w.shape; dev = 'cuda' if torch.cuda.is_available() else 'cpu'; W = w.to(dev, torch.float32).reshape(N, K // block, block)
    lo, hi = W.amin(-1).clamp(max=0), W.amax(-1).clamp(min=0); best = torch.full(lo.shape, float('inf'), device=dev); S = torch.ones_like(lo); Z = torch.zeros_like(lo)
    for a in torch.linspace(1, .6, grid).tolist():
        for l, h in ((lo * a, hi * a), (lo * a, hi), (lo, hi * a)):
            s = ((h - l) / 15).clamp(min=1e-7); s16 = s.half().float().clamp(min=6e-8); z = torch.round(-l / s16).clamp(0, 15); q = torch.round(W / s16[..., None] + z[..., None]).clamp(0, 15)
            e = ((q - z[..., None]) * s16[..., None] - W).pow(2).sum(-1); m = e < best; best = torch.where(m, e, best); S = torch.where(m, s16, S); Z = torch.where(m, z, Z)
    q = torch.round(W / S[..., None] + Z[..., None]).clamp(0, 15).to(torch.uint8).cpu().numpy(); z = Z.to(torch.uint8).cpu().numpy()
    packed = q[..., 0::2] | (q[..., 1::2] << 4); zp = z if z.shape[1] % 2 == 0 else np.pad(z, ((0, 0), (0, 1))); zp = zp[:, 0::2] | (zp[:, 1::2] << 4)
    rel = float((best.sum() / W.pow(2).sum()).sqrt()); return packed, S.half().cpu().numpy(), zp, rel

def main(hf, template, out):
    from common import room; room(.4)
    hf, template, out = map(pathlib.Path, (hf, template, out)); (out / 'onnx').mkdir(parents=True, exist_ok=True)
    f = safe_open(hf / 'model.safetensors', 'pt'); get = f.get_tensor
    m = onnx.load(template / 'onnx/model_q4f16.onnx', load_external_data=False); data = bytearray((template / 'onnx/model_q4f16.onnx_data').read_bytes()); init = {i.name: i for i in m.graph.initializer}; done = set()
    def put(name, arr):
        t = init[name]; b = arr.tobytes(); n = int(np.prod(t.dims)) if t.dims else 1; assert n == arr.size, (name, list(t.dims), arr.shape)
        if t.external_data:
            e = {x.key: x.value for x in t.external_data}; o, L = int(e['offset']), int(e['length']); assert L == len(b), (name, L, len(b)); data[o:o + L] = b
        else: t.raw_data = b
        done.add(name)
    errs = []
    def q(prefix, w):
        p, s, z, e = quantize(w); put(prefix + '_quant', p); put(prefix + '_scales', s); put(prefix + '_zp', z); errs.append((e, prefix))
    L = json.loads((hf / 'config.json').read_text())['num_hidden_layers']; half = lambda k: get(k).float().half().numpy()
    q('model_embed_tokens_weight', torch.nn.functional.pad(get('model.embed_tokens.weight').float(), (0, 0, 0, init['model_embed_tokens_weight_quant'].dims[0] - get('model.embed_tokens.weight').shape[0])))
    for i in range(L):
        for a in ('q', 'k', 'v', 'o'): q(f'model_layers_{i}_attn_{a}_proj_MatMul_weight', get(f'model.layers.{i}.self_attn.{a}_proj.weight'))
        for a in ('gate', 'up', 'down'): q(f'model_layers_{i}_mlp_{a}_proj_MatMul_weight', get(f'model.layers.{i}.mlp.{a}_proj.weight'))
        put(f'model.layers.{i}.input_layernorm.weight', half(f'model.layers.{i}.input_layernorm.weight')); put(f'model.layers.{i}.post_attention_layernorm.weight', half(f'model.layers.{i}.post_attention_layernorm.weight'))
        for a in ('q', 'k'): put(f'model.layers.{i}.attn.{a}_norm.layernorm.weight', half(f'model.layers.{i}.self_attn.{a}_norm.weight'))
    put(f'model.layers.{L}.final_norm_layernorm.weight', half('model.norm.weight'))
    left = [n for n in init if ('weight' in n) and n not in done and not n.endswith('shape')]; assert not left, left[:5]
    # pieces that any static host accepts: every tensor whole inside one file, no file over 85 MB
    ext = [i for i in m.graph.initializer if i.external_data]; pieces = [bytearray()]
    for t in ext:
        e = {x.key: x.value for x in t.external_data}; b = data[int(e['offset']):int(e['offset']) + int(e['length'])]
        if len(pieces[-1]) + len(b) > 85_000_000: pieces.append(bytearray())
        while len(pieces[-1]) % 64: pieces[-1].append(0)
        name = 'model_q4f16.onnx_data' + (f'_{len(pieces) - 1}' if len(pieces) > 1 else ''); del t.external_data[:]
        for k, v in (('location', name), ('offset', str(len(pieces[-1]))), ('length', str(len(b)))): x = t.external_data.add(); x.key, x.value = k, v
        pieces[-1] += b
    for f0 in (out / 'onnx').glob('model_q4f16.onnx_data*'): f0.unlink()
    onnx.save(m, out / 'onnx/model_q4f16.onnx')
    for i, b in enumerate(pieces): (out / ('onnx/model_q4f16.onnx_data' + (f'_{i}' if i else ''))).write_bytes(b)
    for n in ('config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'chat_template.jinja'):
        if (template / n).exists(): shutil.copy(template / n, out / n)
    c = json.loads((out / 'config.json').read_text()); c['transformers.js_config'] = {'use_external_data_format': {'model_q4f16.onnx': len(pieces)}, 'kv_cache_dtype': {'q4f16': 'float16'}, 'dtype': 'q4f16', 'device': 'webgpu'}; (out / 'config.json').write_text(json.dumps(c, indent=1))
    print('files', [(x.name, round(x.stat().st_size / 1e6, 1)) for x in sorted((out / 'onnx').iterdir())])
    errs.sort(reverse=True); print('relative error of the 4-bit weights: worst', [(round(e, 3), n) for e, n in errs[:3]], 'mean', round(sum(e for e, _ in errs) / len(errs), 4)); print('MB', round(sum(x.stat().st_size for x in out.rglob('*') if x.is_file()) / 1e6, 1))
if __name__ == '__main__': main(*sys.argv[1:4])
