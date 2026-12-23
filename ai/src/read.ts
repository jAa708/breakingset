// What the page calls to read: the frozen reader with the step after it. The name of a file or of a sheet never goes to a model:
// it travels as «table.csv» and gets its name back here.

import { afterReader } from './after-reader.ts';
import { read as readAlone, type ReaderOptions } from './reader.ts';
import type { Provider, ReadResult, Source } from './types.ts';

export async function read(sources: Source[], provider: Provider, options: ReaderOptions = {}): Promise<ReadResult> {
  const names = new Map<string, string>();
  let tables = 0, words = 0;
  const plain = sources.map((s): Source => {
    const n = s.kind === 'table' ? ++tables : ++words, id = s.kind === 'table' ? `table${n > 1 ? n : ''}.csv` : `words${n > 1 ? n : ''}`;
    names.set(id, s.id);
    return { ...s, id };
  });
  const r = afterReader(await readAlone(plain, provider, options), plain);
  const back = <T extends { source: string }>(x: T): T => ({ ...x, source: names.get(x.source) ?? x.source });
  return { ...r, evidence: Object.fromEntries(Object.entries(r.evidence).map(([k, e]) => [k, back(e)])), unused: r.unused.map(back) };
}
