"""Writes the card of the public model repository beside the packed files, with the figures of the sealed exam. usage: card.py PACKED_FILES_DIR"""
import json, pathlib, sys; HERE = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]); B = json.loads((HERE.parent / 'evidence/reader-exam/browser.json').read_text(encoding='utf8')); w, s = B['whole form'], B['without the sector']
src = (HERE / 'src/manifest.js').read_text(encoding='utf8'); version = src.split('VERSION = "')[1].split('"')[0]; F = [json.loads(l.strip().rstrip(',')) for l in src.split('\n') if l.startswith('  {')]; missing = [f['file'] for f in F if (out / f['file']).stat().st_size != f['bytes']]; assert not missing, missing
p = lambda x, k, n: f'{x[k]} of {x[n]} · {100 * x[k] / x[n]:.1f} %'; c = lambda x, k: f'[{100 * x[k][0]:.1f}, {100 * x[k][1]:.1f}]'; row = lambda t, x: f'| {t} | {p(x, "right", "expected")} {c(x, "right_ci")} | {p(x, "wrong", "handed_in")} | {p(x, "not_said", "handed_in")} | {x["contradictions"][0]} of {x["contradictions"][1]} |'
(out / 'README.md').write_text(f'''---
license: apache-2.0
base_model: Qwen/Qwen3-0.6B
base_model_relation: quantized
language: [en, es, pt, fr, de, hi]
library_name: transformers.js
pipeline_tag: text-generation
tags: [webgpu, onnx, in-browser, information-extraction, small-business]
---

# A small model that points at the facts of a business in what its owner writes

It runs inside a web page, on the visitor's graphics card: after the download, reading a text makes no request to any site. It reads English, Spanish, Portuguese, French, German, Hindi and Hinglish, with or without a small table, and writes
lines such as `rent | month | 4,200 a month`: the field, how to read it, and a piece copied from the text. **It never writes a figure**: code reads the number from the copied piece.

It was made for the stress test for companies called BreakingSet, where it fills in part of a form that the person then checks.

## How right it is
A sealed exam of 60 invented businesses by an author who did not see this model, run once by a plan written before it, in Chrome, with the checks of the page after the model:

| | Right [95 %] | Wrong | Not said by the owner | Contradictions noticed |
|---|---|---|---|---|
{row('Whole form', w)}
{row('Without the sector, which the page asks', s)}

Total sales were missing or wrong in 13 of the 55 cases that gave them, and about half of the «not said» are the right fact under a name cut in another way. German was the weakest language. **Do not use what it writes without a person looking at it.** The same
checks with a model of 35B get 92.5 % right.

## Files
{len(F)} files, {sum(f["bytes"] for f in F) / 1e6:.0f} MB, version `{version}`. They are compressed with gzip and meant for the page's own loader (`model/src` of the project), which checks each one against its SHA-256; `from_pretrained` does not open them as they are.
`ort.wasm.gz` is ONNX Runtime Web, unchanged. It needs WebGPU with `shader-f16` and about 2 GB of free memory. On the integrated graphics of a laptop (Intel UHD) a text of about 90 words takes some 9 seconds.

## How it was made
- Base: [Qwen/Qwen3-0.6B](https://huggingface.co/Qwen/Qwen3-0.6B). LoRA merged into the weights, 4 bits in blocks of 32, and without the tokens of scripts that it does not read (Chinese, Cyrillic, Arabic and others): for those it is worse than the base.
- Graph for the browser: [onnx-community/Qwen3-0.6B-ONNX-OPT](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX-OPT), with these weights.
- Data: 6,923 examples about invented companies. A program draws every figure; the sentences around them were written by code, by hand, by Gemma 4 E4B and by Qwen4 35B; a program checks that each quote is in the text and carries the drawn number.
- No real company, person or client is in the data.

## Not for
Financial advice, rating companies, or filling in anything that nobody will check.

## Licences
The model: Apache 2.0 (`LICENSE.txt`), with the changes in `NOTICE.txt`. ONNX Runtime Web: MIT, Microsoft Corporation (`LICENSE-onnxruntime.txt`).
''', encoding='utf8', newline='\n')
t = (HERE / 'src/lib/LICENSES.txt').read_text(encoding='utf8'); (out / 'LICENSE-onnxruntime.txt').write_text(t[t.index('---------- MIT'):t.index('---------- Apache')].split('----------\n', 1)[1].strip() + '\n', encoding='utf8', newline='\n'); print('card written for version', version, '|', len(F), 'files checked by size')
