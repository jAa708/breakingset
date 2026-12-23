// The tokenizer of the reader outside the browser, from the same packed files that a visitor downloads. FILES comes from the command line or from READER_FILES.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { FILES } from '../src/manifest.js';
export async function tokenizer(folder = process.env.READER_FILES) {
  if (!folder) throw new Error('READER_FILES is needed: the folder with the packed files (train/pack.py writes it)');
  const open = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(folder, FILES.find(f => f.name === n).file))).toString('utf8')), T = await import('../src/lib/transformers.min.js');
  return new T.PreTrainedTokenizer(open('tokenizer.json'), open('tokenizer_config.json'));
}
