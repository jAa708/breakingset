// Second measure, next to grade.py: does each field hold the right figure, whatever the quote says?
// grade.py also asks for a literal quote that covers the author's; that is what our rule is about, so
// comparing only with it would favour us. Here only value and unit count.
//
//   node ai/measure.ts --key <folder> --out <folder> [--list]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fold } from './src/quotes.ts';
import { DAYS } from './src/units.ts';

type Flat = Map<string, unknown>;
const isNum = (x: any): boolean => typeof x === 'object' && x !== null && 'v' in x;

export function flat(draft: Record<string, unknown>): Flat {
  const out: Flat = new Map();
  const walk = (x: any, path: string) => {
    if (x === undefined || x === null) return;
    if (isNum(x)) { out.set(path, x); return; }
    if (Array.isArray(x)) {
      if (x.length > 0 && typeof x[0] === 'object') x.forEach((y, i) => walk(y, `${path}/${fold(String(y?.name ?? y?.id ?? i)).s.trim()}`));
      else if (x.length > 0) out.set(path, x);
      return;
    }
    if (typeof x === 'object') { for (const [k, y] of Object.entries(x)) walk(y, path ? `${path}.${k}` : k); return; }
    if (!path.endsWith('.quote')) out.set(path, x);
  };
  // a protection is measured by its id; the words that prove it are the business of grade.py
  for (const [k, v] of Object.entries(draft)) if (!['missing', 'traps', 'conflicts'].includes(k)) walk(v, k);
  return out;
}

/** Same amount: 120,000 a year is 10,000 a month; two months are sixty days. */
function amount(n: any): [string, number] {
  const v = Number(n.v), u = String(n.unit);
  if (u in DAYS) return ['flow', v / DAYS[u as keyof typeof DAYS]];
  if (u === 'days') return ['span', v];
  if (u === 'months') return ['span', v * 30];
  return [u, v];
}
export function equal(a: any, b: any): boolean {
  if (isNum(a) && isNum(b)) {
    const [ka, va] = amount(a), [kb, vb] = amount(b);
    return ka === kb && Math.abs(va - vb) <= 0.02 * Math.abs(va);
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x) => b.includes(x));
  return fold(String(a)).s.trim() === fold(String(b)).s.trim();
}

if (import.meta.main) {
  const { values: arg } = parseArgs({ options: { key: { type: 'string' }, out: { type: 'string' }, list: { type: 'boolean', default: false } } });
  let expected = 0, right = 0, wrong = 0, invented = 0, given = 0;
  for (const f of readdirSync(arg.key!).filter((x) => x.endsWith('.json')).sort()) {
    const key = flat(JSON.parse(readFileSync(join(arg.key!, f), 'utf8')));
    const path = join(arg.out!, f);
    const got = flat(existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});
    expected += key.size; given += got.size;
    const say = (what: string, p: string) => { if (arg.list) console.log(f.slice(0, -5), what, p, JSON.stringify(key.get(p)), '<>', JSON.stringify(got.get(p))); };
    for (const [p, v] of key) {
      if (!got.has(p)) say('missing', p); else if (equal(v, got.get(p))) right++; else { wrong++; say('wrong', p); }
    }
    for (const p of got.keys()) if (!key.has(p)) { invented++; say('invented', p); }
  }
  const pc = (a: number, b: number) => (b === 0 ? 'n/a' : `${((100 * a) / b).toFixed(1)} %`);
  console.log(`expected ${expected} | right ${right} (${pc(right, expected)}) | wrong ${wrong} | missing ${expected - right - wrong} | invented ${invented} of ${given} (${pc(invented, given)})`);
}
