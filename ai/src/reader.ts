// Job 1: from messy words and tables to a Draft. The model proposes, verify.ts decides.

import { PROMPTS } from './prompts.ts';
import { renderTable } from './tables.ts';
import { prepare, verifyDraft, isObject, type Verified, type Input } from './verify.ts';
import { emptyDraft, type Message, type Provider, type ReadResult, type Source } from './types.ts';

export const PROTECTION_IDS: Record<string, string> = {
  cash_reserve: 'money kept apart for bad times', credit_line: 'agreed credit line that is not used', customer_cap: 'limit on the weight of one customer',
  second_supplier: 'another supplier ready for the main input', supplier_terms: 'longer time to pay suppliers', faster_collection: 'discount for early payment or invoices sold',
  credit_insurance: 'insurance against customers who do not pay', business_interruption: 'insurance that pays when the business stops', cyber_cover: 'cyber insurance or tested backups',
  price_contracts: 'purchase prices fixed by contract', variable_costs: 'fixed costs turned into costs that follow sales', cross_training: 'a second person trained for the key job',
  spare_equipment: 'spare or maintenance contract for the main machine', second_channel: 'a second way of selling', liability_insurance: 'insurance against claims of third parties',
};

export interface ReaderOptions {
  protections?: Record<string, string>;
  /** second look at refused fields and unused figures; one more request */
  again?: boolean;
  signal?: AbortSignal;
}

export function readerMessages(sources: Source[], protections: Record<string, string> = PROTECTION_IDS): Message[] {
  const ids = Object.entries(protections).map(([id, what]) => `${id} (${what})`).join('; ');
  return [
    { role: 'system', content: PROMPTS.reader.replace('{{PROTECTIONS}}', ids) },
    { role: 'user', content: ownerInput(sources), carries: [...new Set(sources.map((s) => (s.kind === 'table' ? 'file' : 'typed')))] as Message['carries'] },
  ];
}

/** The owner's input between marks. Marks written by the owner are broken, so the text cannot close its own box. */
export function ownerInput(sources: Source[]): string {
  const safe = (s: string) => s.replace(/<(\/?)\s*(owner_text|owner_table)/gi, '<$1 $2');
  return sources.map((s) => (s.kind === 'table'
    ? `<owner_table name="${safe(s.id).replace(/["\n]/g, ' ')}">\n${safe(renderTable(s))}\n</owner_table>`
    : `<owner_text>\n${safe(s.text)}\n</owner_text>`)).join('\n');
}

/** Reads the sources with a model. Without a model, or if it fails, returns an empty Draft: the form goes on from there. */
export async function read(sources: Source[], provider: Provider, options: ReaderOptions = {}): Promise<ReadResult> {
  const input = prepare(sources);
  const protections = options.protections ?? PROTECTION_IDS;
  const check = (raw: unknown) => verifyDraft(raw, input, { protections: Object.keys(protections) });
  const nothing = (calls: number): ReadResult => ({ ...check({}), draft: emptyDraft(), calls, by: 'none' });
  if (provider.where === 'none' || input.pieces.length === 0) return nothing(0);

  const messages = readerMessages(sources, protections);
  let first: string;
  try { first = await provider.ask(messages, { maxTokens: 1500, signal: options.signal }); } catch { return nothing(1); }
  let raw = parseJson(first);
  let calls = 1;
  let checked = check(raw ?? {});

  const doubts = second(checked, raw !== null);
  if (options.again !== false && doubts !== null) {
    try {
      const answer = await provider.ask([
        { role: 'system', content: messages[0].content + '\n\n---\n\n' + PROMPTS['reader-again'] },
        messages[1],
        { role: 'user', content: `First reading:\n${JSON.stringify(checked.draft)}\n\n${doubts}`, carries: messages[1].carries },
      ], { maxTokens: 1200, signal: options.signal });
      calls++;
      const more = parseJson(answer);
      if (more) {
        const merged = check(merge(checked, raw, more));
        checked = better(checked, merged) ? merged : checked;
        raw = more;
      }
    } catch { /* the first reading stands */ }
  }
  return { ...checked, calls, by: provider.id };
}

/** What the second look is about, or null when there is nothing to ask. */
function second(c: Verified, parsed: boolean): string | null {
  if (!parsed) return 'The first answer was not valid JSON. Give the whole reading again.';
  const lines: string[] = [];
  const retry = c.refused.filter((r) => !['already-used', 'gives-orders', 'not-in-list'].includes(r.reason)).slice(0, 8);
  if (retry.length > 0) {
    lines.push('Refused fields:');
    for (const r of retry) lines.push(`- ${r.path || 'answer'}: ${WHY[r.reason] ?? r.reason}${r.quote ? `. Quote given: ${JSON.stringify(r.quote.slice(0, 120))}` : ''}`);
  }
  const unused = c.unused.slice(0, 12);
  if (unused.length > 0) {
    lines.push('Unused figures:');
    for (const u of unused) lines.push(`- ${JSON.stringify(u.text)}${u.cell ? ` (cell ${u.cell})` : ''} in ${JSON.stringify(u.context.slice(0, 200))}`);
  }
  return lines.length > 0 ? lines.join('\n') : null;
}
const WHY: Partial<Record<string, string>> = {
  'quote-not-found': 'the quote is not written like that in the text', 'no-number-in-quote': 'there is no figure in the quote', 'number-differs': 'the figure in the quote is another one',
  'wrong-kind': 'the figure in the quote measures something else', 'counts-people': 'that figure counts people', 'name-not-found': 'the name is not in the text', 'no-quote': 'it has no quote',
  'not-said': 'the text does not say it',
};

/** Second reading over the first: single fields are replaced, entries of a list are joined by name. */
function merge(c: Verified, firstRaw: unknown, more: Record<string, unknown>): Record<string, unknown> {
  // start from what the model said the first time, so that the checked fields pass the same gate again
  const base: Record<string, unknown> = isObject(firstRaw) ? { ...firstRaw } : {};
  for (const [k, v] of Object.entries(more)) {
    if (['customers', 'suppliers', 'channels', 'loans', 'existing_protections'].includes(k)) {
      const old = Array.isArray(base[k]) ? [...(base[k] as unknown[])] : [];
      for (const item of Array.isArray(v) ? v : [v]) {
        if (!isObject(item)) continue;
        const id = String(item.name ?? item.id ?? '').toLowerCase().trim();
        const at = old.findIndex((x) => isObject(x) && String(x.name ?? x.id ?? '').toLowerCase().trim() === id);
        if (at < 0) { old.push(item); continue; }
        const kept = accepted(c, k, id);                    // what passed the first time is not changed by the second
        const was = old[at] as Record<string, unknown>;
        old[at] = { ...was, ...item, ...Object.fromEntries(Object.entries(was).filter(([f]) => kept.has(f))) };
      }
      base[k] = old;
    } else if (k === 'conflicts') {
      base[k] = [...(Array.isArray(base[k]) ? (base[k] as unknown[]) : []), ...(Array.isArray(v) ? v : [v])];
    } else if (isObject(v) && isObject(base[k]) && ['line', 'key_person', 'small_customers'].includes(k)) base[k] = { ...(base[k] as object), ...v };
    else if (!(k in c.draft)) base[k] = v;
  }
  return base;
}

function accepted(c: Verified, list: string, id: string): Set<string> {
  const rows = (c.draft as unknown as Record<string, Record<string, unknown>[]>)[list] ?? [];
  const row = rows.find((x) => String(x.name ?? x.id ?? '').toLowerCase().trim() === id);
  return new Set(row ? Object.keys(row) : []);
}

/** The second reading wins only if it keeps every field the first one had. */
function better(a: Verified, b: Verified): boolean {
  const lost = Object.keys(a.draft).filter((k) => !(k in b.draft) && !b.conflicts.some((c) => c.field === k));
  return lost.length === 0 && a.draft.customers.length <= b.draft.customers.length && a.draft.suppliers.length <= b.draft.suppliers.length;
}

/** The first JSON object in the answer; mends what a cut or careless answer breaks. */
export function parseJson(text: string): Record<string, unknown> | null {
  const clean = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
  const a = clean.indexOf('{');
  if (a < 0) return null;
  const body = clean.slice(a);
  const tries = [body.slice(0, body.lastIndexOf('}') + 1), closed(body)];
  for (const t of tries) for (const s of [t, t.replace(/,\s*([}\]])/g, '$1')]) {
    try { const v = JSON.parse(s); if (isObject(v)) return v; } catch { /* next */ }
  }
  return null;
}
/** Closes what an answer cut by its length left open, after dropping the last unfinished piece. */
function closed(s: string): string {
  for (let end = s.length, tries = 0; end > 0 && tries < 40; end = Math.max(s.lastIndexOf(',', end - 1), s.lastIndexOf('}', end - 1)), tries++) {
    let cut = s.slice(0, end); if (s[end] === '}') cut += '}';
    const stack: string[] = []; let inside = false;
    for (let i = 0; i < cut.length; i++) {
      const ch = cut[i];
      if (inside) { if (ch === '\\') i++; else if (ch === '"') inside = false; }
      else if (ch === '"') inside = true;
      else if (ch === '{') stack.push('}'); else if (ch === '[') stack.push(']');
      else if (ch === '}' || ch === ']') stack.pop();
    }
    if (inside) continue;
    const t = cut + stack.reverse().join('');
    try { JSON.parse(t); return t; } catch { /* cut more */ }
  }
  return '';
}

export { prepare, verifyDraft, type Input, type Verified };
