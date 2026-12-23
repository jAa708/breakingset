// Six businesses read from beginning to end with answers that the model really gave, kept in ai/recorded.
// When a prompt changes there is no recorded answer to it: the test is left out until the cases are run again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { equal, flat } from '../measure.ts';
import { recorded } from '../recorder.ts';
import { ownKey } from '../src/providers.ts';
import { read } from '../src/read.ts';
import { buildCompany as draftToCompany } from '../src/build-company.ts';
import { tableSource, wordsSource } from '../src/tables.ts';
import type { ReadResult } from '../src/types.ts';
import { SECTORS_FILE } from './helpers.ts';

const model = recorded(ownKey({ id: 'recorded', baseUrl: 'http://127.0.0.1:9/v1' }), fileURLToPath(new URL('../recorded', import.meta.url)), 0);
const json = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
async function run(id: string): Promise<ReadResult | null> {
  const c = json(`../cases/cases/${id}.json`);
  const r = await read([wordsSource(c.words), ...(c.table_csv ? [tableSource('table.csv', c.table_csv)] : [])], model);
  return r.by === 'none' ? null : r;
}
for (const f of readdirSync(new URL('../cases/cases', import.meta.url))) {
  const id = f.slice(0, -5);
  test(`case ${id}: nothing invented, every figure right`, async (t) => {
    const r = await run(id);
    if (!r) { t.skip('no recorded answer to the current prompt'); return; }
    const key = flat(json(`../cases/key/${id}.json`)), got = flat(r.draft as unknown as Record<string, unknown>);
    for (const p of got.keys()) assert.ok(key.has(p), `${p} was not said`);
    for (const [p, v] of key) assert.ok(got.has(p) && equal(v, got.get(p)), `${p}: ${JSON.stringify(v)} against ${JSON.stringify(got.get(p))}`);
    const b = draftToCompany(r.draft, { sectors: SECTORS_FILE, read: r });
    if (id === 'e01') assert.ok(b.checks.some((c) => c.id === 'two-figures' && c.blocking), 'two figures for the sales: it asks');
    if (id === 'e02') assert.ok(b.checks.some((c) => c.id === 'customers-over-sales' && c.blocking), 'customers above the sales: it asks');
    if (id === 'e03') assert.equal(r.orders.length, 2, 'the two hidden orders are shown');
  });
}
