// How long is the same answer as lines and as JSON? Counted with the model's own tokenizer on the 200 kept aside. usage: node length.mjs set.jsonl
import fs from 'node:fs'; import { toDraft } from '../src/draft.js'; const W = 'WORKSHOP/modelo/';
const T = await import('file:///' + W + 'bench/node_modules/@huggingface/transformers/dist/transformers.node.mjs'); T.env.allowRemoteModels = false; T.env.localModelPath = W + 'web/models/'; const tok = await T.AutoTokenizer.from_pretrained('Qwen3-0.6B-ONNX-OPT');
const n = t => tok.encode(t, { add_special_tokens: false }).length, R = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); let a = 0, b = 0;
for (const r of R) { a += n(r.lines); const d = toDraft(r.lines, { words: r.words, table: r.table }, { wide: false }).draft; for (const k in d) if (Array.isArray(d[k]) && !d[k].length) delete d[k]; b += n(JSON.stringify(d)); }
console.log(`${R.length} answers: ${(a / R.length).toFixed(0)} tokens as lines, ${(b / R.length).toFixed(0)} as compact JSON with the same short quotes (${(a / b * 100).toFixed(0)} %)`);
