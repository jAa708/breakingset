// Reads a folder of cases with a model and writes out/<id>.json for grade.py.
//
//   node ai/run-exam.ts --cases <folder> --out <folder> [--mode ours|direct] [--provider local|none]
//                       [--url http://127.0.0.1:18080/v1] [--cache <folder>] [--max 60] [--only d01,d02]
//
// Every answer of the model is kept in the cache folder: a second run with the same prompts asks for nothing.
// One request at a time, and never more than --max new requests in a run.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PROMPTS } from './src/prompts.ts';
import { noAI, ownKey } from './src/providers.ts';
import { parseJson, read } from './src/reader.ts';
import { tableSource, wordsSource } from './src/tables.ts';
import type { AskOptions, Message, Provider, Source } from './src/types.ts';

const { values: arg } = parseArgs({
  options: {
    cases: { type: 'string' }, out: { type: 'string', default: 'out' }, mode: { type: 'string', default: 'ours' }, provider: { type: 'string', default: 'local' },
    url: { type: 'string', default: 'http://127.0.0.1:18080/v1' }, cache: { type: 'string', default: 'ai/recorded' }, max: { type: 'string', default: '60' }, only: { type: 'string' },
    log: { type: 'boolean', default: false }, once: { type: 'boolean', default: false },
  },
});
if (!arg.cases) throw new Error('--cases is needed');

let asked = 0, fromCache = 0;
/** Remembers every answer by the exact question. */
function recorded(p: Provider, folder: string, max: number): Provider {
  mkdirSync(folder, { recursive: true });
  return {
    ...p,
    async ask(messages: Message[], o?: AskOptions) {
      const id = createHash('sha256').update(JSON.stringify([messages.map((m) => [m.role, m.content]), o?.maxTokens ?? 0])).digest('hex').slice(0, 24);
      const file = join(folder, id + '.txt');
      if (existsSync(file)) { fromCache++; return readFileSync(file, 'utf8'); }
      if (asked >= max) throw new Error('limit of new requests for this run');
      asked++;
      const text = await p.ask(messages, o);
      writeFileSync(file, text);
      return text;
    },
  };
}

const local = ownKey({ id: 'local', baseUrl: arg.url!, timeoutMs: 120_000, extra: { chat_template_kwargs: { enable_thinking: false } } });
const provider = arg.provider === 'none' ? noAI() : recorded(local, resolve(arg.cache!), Number(arg.max));
mkdirSync(arg.out!, { recursive: true });
const only = arg.only?.split(',');
const report: object[] = [];
for (const name of readdirSync(arg.cases).filter((f) => f.endsWith('.json')).sort()) {
  const c = JSON.parse(readFileSync(join(arg.cases, name), 'utf8')) as { id: string; words: string; table_csv: string | null };
  if (only && !only.includes(c.id)) continue;
  // The sector label of the case file is not used: the reader has to find it.
  const sources: Source[] = [wordsSource(c.words), ...(c.table_csv ? [tableSource('table.csv', c.table_csv)] : [])];
  const start = Date.now();
  if (arg.mode === 'direct') {
    // The same model asked for the JSON, with nothing checked. The table goes as it came.
    const messages: Message[] = [
      { role: 'system', content: PROMPTS.direct },
      { role: 'user', content: c.words + (c.table_csv ? `\n\nTable (CSV):\n${c.table_csv}` : '') },
    ];
    let draft: unknown = {};
    try { draft = parseJson(await provider.ask(messages, { maxTokens: 1500 })) ?? {}; } catch (e) { console.error(c.id, String(e)); }
    writeFileSync(join(arg.out!, c.id + '.json'), JSON.stringify(draft, null, 1));
    report.push({ id: c.id, ms: Date.now() - start });
  } else {
    const r = await read(sources, provider, { again: !arg.once });
    writeFileSync(join(arg.out!, c.id + '.json'), JSON.stringify(r.draft, null, 1));
    report.push({ id: c.id, ms: Date.now() - start, calls: r.calls, by: r.by, refused: r.refused, conflicts: r.conflicts, mentioned: r.mentioned, unused: r.unused.map((u) => u.text), orders: r.orders });
  }
  if (arg.log) console.log(JSON.stringify(report.at(-1)));
}
writeFileSync(join(arg.out!, '_run.log'), report.map((r) => JSON.stringify(r)).join('\n') + '\n');
console.log(`${report.length} cases · ${arg.mode} · new requests ${asked} · from the record ${fromCache}`);
