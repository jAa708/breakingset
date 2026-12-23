"""From the exported model to the files a visitor downloads: without the tokens of scripts that we do not read, with position tables of the length we use, compressed, in pieces, with their hashes.
What the model knows is not touched: for text in our languages the tokens and the weights are the same as before (check: --texts).
usage: pack.py EXPORTED_DIR LIB_DIR OUT_DIR [--texts a.jsonl b.jsonl …]     Writes OUT_DIR/*.gz and ../src/manifest.js"""
import argparse, gzip, hashlib, json, pathlib, sys, unicodedata, numpy as np, onnx
from onnx import helper
a = argparse.ArgumentParser(); a.add_argument('exported', type=pathlib.Path); a.add_argument('lib', type=pathlib.Path); a.add_argument('out', type=pathlib.Path); a.add_argument('--texts', nargs='*', type=pathlib.Path, default=[]); a.add_argument('--positions', type=int, default=4096); a.add_argument('--piece', type=int, default=40_000_000); a = a.parse_args()
HERE = pathlib.Path(__file__).resolve().parent.parent; a.out.mkdir(parents=True, exist_ok=True); [f.unlink() for f in a.out.glob('*')]
# ---- 1. which tokens stay: all, except those with a letter that is neither Latin nor Devanagari. Pieces of characters (raw bytes) stay, so any text can still be written
bs = list(range(33, 127)) + list(range(161, 173)) + list(range(174, 256)); cs = bs[:]; n = 0
for b in range(256):
    if b not in bs: bs.append(b); cs.append(256 + n); n += 1
BYTE = {chr(c): b for b, c in zip(bs, cs)}
def ours(ch): o = ord(ch); return not unicodedata.category(ch)[0] in 'LM' or o < 0x370 or 0x1e00 <= o < 0x1f00 or 0x900 <= o < 0x980 or 0xa8e0 <= o < 0xa900 or 0x2000 <= o < 0x2c00 or 0xfe00 <= o < 0xfe10
def stays(tok): return all(map(ours, bytes(BYTE[c] for c in tok).decode('utf8', 'ignore')))
T = json.loads((a.exported / 'tokenizer.json').read_text(encoding='utf8')); vocab = T['model']['vocab']; keep = sorted(i for t, i in vocab.items() if stays(t)); added = sorted(x['id'] for x in T['added_tokens']); old = keep + added; new = {o: i for i, o in enumerate(old)}
name = {i: t for t, i in vocab.items()}; T['model']['vocab'] = {name[o]: new[o] for o in keep}; V = T['model']['vocab']; pair = lambda m: m if isinstance(m, list) else m.split(' '); T['model']['merges'] = [m for m in T['model']['merges'] if pair(m)[0] + pair(m)[1] in V]
lost = [m for m in T['model']['merges'] if pair(m)[0] not in V or pair(m)[1] not in V]; assert not lost, lost[:3]
for x in T['added_tokens']: x['id'] = new[x['id']]
pp = json.dumps(T.get('post_processor')); assert '"ids"' not in pp, 'the post processor names ids'; print(f'tokens {len(vocab) + len(added)} -> {len(old)}')
# ---- 2. the graph: rows of the kept tokens only, shorter position tables
m = onnx.load(a.exported / 'onnx/model_q4f16.onnx', load_external_data=False); raw = {}; init = {i.name: i for i in m.graph.initializer}
def data(t):
    if not t.external_data: return onnx.numpy_helper.to_array(t).copy()
    e = {x.key: x.value for x in t.external_data}; f = a.exported / 'onnx' / e['location']; raw.setdefault(f, f.read_bytes()); return np.frombuffer(raw[f], helper.tensor_dtype_to_np_dtype(t.data_type), int(np.prod(t.dims)), int(e['offset'])).reshape(tuple(t.dims))
big = init['model_embed_tokens_weight_quant'].dims[0]; ARR = {}
for t in list(m.graph.initializer):
    x = data(t)
    if t.name.startswith('model_embed_tokens_weight') and not t.name.endswith('shape'): per = x.size // big; assert per * big == x.size, t.name; x = x.reshape(big, per)[old].reshape((len(old),) + tuple(t.dims[1:]) if t.dims[0] == big else (-1,))
    elif t.name.endswith('matmul_shape'): x = np.array([len(old) if v == big else v for v in x.tolist()], x.dtype)
    elif t.name in ('cos_cache', 'sin_cache'): x = x[:a.positions]
    ARR[t.name] = x
for nd in m.graph.node:
    for at in nd.attribute:
        if at.type == onnx.AttributeProto.INT and at.i == big: at.i = len(old)
for v in list(m.graph.value_info) + list(m.graph.output) + list(m.graph.input):
    for d in v.type.tensor_type.shape.dim:
        if d.dim_value == big: d.dim_value = len(old)
        if d.dim_value == init['cos_cache'].dims[0]: d.dim_value = a.positions
pieces = [bytearray()]; del m.graph.initializer[:]
for k, x in ARR.items():
    x = np.asarray(x, order='C'); t = onnx.TensorProto(name=k, data_type=helper.np_dtype_to_tensor_dtype(x.dtype), dims=x.shape)
    if x.nbytes < 1024: t.raw_data = x.tobytes()
    else:
        if pieces[-1] and len(pieces[-1]) + x.nbytes > a.piece: pieces.append(bytearray())
        while len(pieces[-1]) % 64: pieces[-1].append(0)
        t.data_location = onnx.TensorProto.EXTERNAL
        for q, w in (('location', 'model_q4f16.onnx_data' + (f'_{len(pieces) - 1}' if len(pieces) > 1 else '')), ('offset', str(len(pieces[-1]))), ('length', str(x.nbytes))): e = t.external_data.add(); e.key, e.value = q, w
        pieces[-1] += x.tobytes()
    m.graph.initializer.append(t)
# ---- 3. small files, compression, hashes
C = json.loads((a.exported / 'config.json').read_text()); G = json.loads((a.exported / 'generation_config.json').read_text()); ids = lambda v: [new[i] for i in v] if isinstance(v, list) else new[v] if v is not None else None
for c in (C, G):
    for k in ('bos_token_id', 'eos_token_id', 'pad_token_id'):
        if c.get(k) is not None: c[k] = ids(c[k])
C['vocab_size'] = len(old); C['transformers.js_config'] = {'use_external_data_format': {'model_q4f16.onnx': len(pieces)}, 'kv_cache_dtype': {'q4f16': 'float16'}, 'dtype': 'q4f16', 'device': 'webgpu'}
TC = json.loads((a.exported / 'tokenizer_config.json').read_text(encoding='utf8'))
if 'added_tokens_decoder' in TC: TC['added_tokens_decoder'] = {str(new[int(k)]): v for k, v in TC['added_tokens_decoder'].items()}
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode()
files = {'config.json': J(C), 'generation_config.json': J(G), 'tokenizer.json': J(T), 'tokenizer_config.json': J(TC), 'onnx/model_q4f16.onnx': m.SerializeToString(), **{'onnx/model_q4f16.onnx_data' + (f'_{i}' if i else ''): bytes(p) for i, p in enumerate(pieces)}, 'ort.wasm': (a.lib / 'ort-wasm-simd-threaded.asyncify.wasm').read_bytes()}
sha = lambda b: hashlib.sha256(b).hexdigest(); L = []
for k, b in files.items(): z = gzip.compress(b, 9, mtime=0); f = k.replace('/', '-') + '.gz'; (a.out / f).write_bytes(z); L.append({'name': k, 'file': f, 'bytes': len(z), 'size': len(b), 'sha256': sha(b)})
version = sha(''.join(x['sha256'] for x in L).encode())[:12]; total = sum(x['bytes'] for x in L)
for n in ('LICENSE.txt', 'NOTICE.txt'): (a.out / n).write_bytes((a.exported / n).read_bytes())
(HERE / 'src/manifest.js').write_text('// made by train/pack.py: the files of the reader, what each one weighs to download (bytes) and open (size), and the hash of the open file\n' + f'export const VERSION = {json.dumps(version)}, BYTES = {total}\n' + 'export const FILES = [\n' + ''.join(f'  {json.dumps(x)},\n' for x in L) + ']\n', encoding='utf8', newline='\n')
print('version', version, '| download', round(total / 1e6, 1), 'MB | largest', round(max(x['bytes'] for x in L) / 1e6, 1), 'MB |', len(L), 'files'); [print('  ', x['file'], round(x['size'] / 1e6, 2), '->', round(x['bytes'] / 1e6, 2)) for x in L]
# ---- 4. the same text gives the same tokens
if a.texts:
    from tokenizers import Tokenizer
    A, B = Tokenizer.from_file(str(a.exported / 'tokenizer.json')), Tokenizer.from_str(json.dumps(T, ensure_ascii=False)); n = bad = tok = 0; which = []
    for f in a.texts:
        for l in f.read_text(encoding='utf8').splitlines():
            r = json.loads(l)
            for t in (r['words'], r.get('table') or '', r.get('lines') or ''):
                x, y = A.encode(t, add_special_tokens=False).ids, B.encode(t, add_special_tokens=False).ids; n += 1; tok += len(x)
                if [new.get(i, -1) for i in x] != y: bad += 1; which.append((r['id'], [A.id_to_token(i) for i in x if i not in new][:4]))
    print(f'{n} texts, {tok} tokens: {bad} are split in another way', which[:5])
