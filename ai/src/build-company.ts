// From the Draft to the company of version 2. The part that turned a Draft into a Company for the sealed exam is frozen
// (draft-to-company.ts); this one puts on top what came later: the doubts of the step after the reader, and the inputs that nobody
// writes in a few words and that change the answer (taxes, stock, wages that go with a customer, the used part of the line, machines).
// The reader does not fill them: the interviewer and the form ask. What nobody says is left to core/, which fills it in with its source.

import {
  draftToCompany, FIELD_KEYS, type Answer, type BuildOptions as FirstOptions, type Built as FirstBuilt, type Check as FirstCheck, type FieldKey as FirstKey, type FieldUnit as FirstUnit, type SectorsFile, type Typical,
} from './draft-to-company.ts';
import { leaveOut } from './after-reader.ts';
import { currencyOfAnswer, meets, sayCurrency } from './currency.ts';
import type { Company, CompanyContext } from './engine-port.ts';
import type { Draft, Origin, Origins, ReadResult } from './types.ts';

export const NEW_KEYS = ['tax_year', 'taxes_owed', 'stock_days', 'payroll_with_customer', 'line_drawn', 'equipment_year'] as const;
export type NewKey = (typeof NEW_KEYS)[number];
export const ALL_KEYS = [...FIELD_KEYS, ...NEW_KEYS] as const;
export type AnyKey = FirstKey | NewKey;
/** money_year: an amount of a whole year. */
export type AnyUnit = FirstUnit | 'money_year';
export interface AnyField { key: AnyKey; unit: AnyUnit; typical: number; low: number; high: number }

export interface BuildOptions extends Omit<FirstOptions, 'answers' | 'assume' | 'read' | 'sectors'> {
  sectors: SectorsFile & { outside?: Record<string, { typical?: number; by_country?: Record<string, number> }> };
  /** answers to the interviewer, and what the form asks for, by the same names */
  answers?: Partial<Record<AnyKey, Answer>>;
  assume?: Partial<Record<AnyKey, number>>;
  /** chosen on the page when the words do not say it: core does not run a company without its currency */
  currency?: string;
  read?: Partial<Pick<ReadResult, 'evidence' | 'conflicts' | 'mentioned' | 'people' | 'doubts'>>;
}
export interface Check extends Omit<FirstCheck, 'id'> {
  id: FirstCheck['id'] | 'doubt' | 'no-currency' | 'no-sales';
  /** What settles it: a box whose answer goes, through readAnswer(), to `answers[key]`. Without it, the person confirms or corrects on the page. */
  ask?: { key: AnyKey; unit: AnyUnit };
}
/** Fields of the Draft that one answer can fill again. */
const ASK: Record<string, NonNullable<Check['ask']>> = {
  sales: { key: 'sales', unit: 'money_month' }, cash: { key: 'cash', unit: 'money' }, payroll: { key: 'payroll', unit: 'money_month' }, rent: { key: 'rent', unit: 'money_month' }, other_fixed: { key: 'other_fixed', unit: 'money_month' }, owner: { key: 'owner', unit: 'money_month' },
  'line.limit': { key: 'line_limit', unit: 'money' }, 'line.drawn': { key: 'line_drawn', unit: 'money' }, purchases: { key: 'inputs', unit: 'share' }, systems_share: { key: 'systems_share', unit: 'share' }, premises_share: { key: 'premises_share', unit: 'share' }, 'key_person.share': { key: 'key_person_share', unit: 'share' },
};
/** Without an answer to these the company would be another one: what the person wrote was left out, and a typical value took its place. */
const MUST = new Set(['negative', 'not-whole', 'in-thousands', 'other-currency']);
export interface Built extends Omit<FirstBuilt, 'open' | 'checks'> { company: Company; context: CompanyContext; origins: Origins; checks: Check[]; open: AnyField[] }

const isNew = (k: string): k is NewKey => (NEW_KEYS as readonly string[]).includes(k);
const good = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const YEAR = 365.25;

export function buildCompany(given: Draft, options: BuildOptions): Built {
  const old = <T>(all: Partial<Record<AnyKey, T>> | undefined) => Object.fromEntries(Object.entries(all ?? {}).filter(([k]) => !isNew(k))) as Partial<Record<FirstKey, T>>;
  const read = options.read;
  const people = read?.people ?? (read?.evidence?.people?.v !== undefined ? { v: read.evidence.people.v, quote: read.evidence.people.quote } : undefined);
  const said = Object.fromEntries(Object.entries(read?.evidence ?? {}).filter(([k]) => k !== 'people'));
  // One currency only. The figures of another one are left out and asked for: nobody adds dollars to euros.
  const money = given.currency || options.currency || undefined, told = Object.entries(said).filter(([, e]) => e.currency), base = money ? [money] : said.sales?.currency ?? told[0]?.[1].currency;
  const foreign = told.filter(([, e]) => base && !meets(e.currency!, base)), { draft, evidence } = leaveOut(given, said, foreign.map(([p]) => p));
  const strange = Object.entries(options.answers ?? {}).flatMap(([k, a]) => { const c = money && a ? currencyOfAnswer(a.quote) : null; return c && !c.includes(money!) ? [{ key: k as AnyKey, quote: a!.quote, currency: c }] : []; });
  const answers = Object.fromEntries(Object.entries(options.answers ?? {}).filter(([k]) => !strange.some((x) => x.key === k))) as NonNullable<BuildOptions['answers']>;
  const b = draftToCompany(draft, { ...options, answers: old(answers), assume: old(options.assume), read: { evidence, conflicts: read?.conflicts ?? [], mentioned: read?.mentioned ?? [], ...(people ? { people } : {}) } });
  const { company, context, origins } = b, open: AnyField[] = [...b.open], checks: Check[] = [...b.checks];
  if (!company.currency) company.currency = options.currency ?? '';
  const settled = (field: string) => ASK[field] !== undefined && answers[ASK[field].key] !== undefined;
  const doubt = (field: string, quote: string, why: Why, about?: string) => { checks.push({ id: 'doubt', blocking: MUST.has(why) && ASK[field] !== undefined, fields: [field], quotes: [quote], text: DOUBT[why](field, about), ...(MUST.has(why) && ASK[field] ? { ask: ASK[field] } : {}) }); };
  if (!company.currency) {
    const mixed = foreign.length > 0 ? [...new Set(told.map(([, e]) => sayCurrency(e.currency!)))] : [], two = read?.doubts?.find((d) => d.why === 'two-currencies');
    checks.push(mixed.length > 1 ? { id: 'no-currency', blocking: true, fields: ['currency'], quotes: told.map(([, e]) => e.quote), text: `You wrote figures in ${mixed.join(' and in ')}. In which currency is the company? The others will be asked for in it.` }
      : { id: 'no-currency', blocking: true, fields: ['currency'], ...(two ? { quotes: [two.quote] } : {}), text: two ? `You wrote about ${two.about}. In which currency are these figures?` : 'In which currency are these figures?' });
  } else for (const [path, e] of foreign) if (!settled(path)) doubt(path, e.quote, 'other-currency', `${sayCurrency(e.currency!)}|${company.currency}`);
  for (const x of strange) checks.push({ id: 'doubt', blocking: true, fields: [x.key], quotes: [x.quote], text: DOUBT['other-currency'](x.key, `${sayCurrency(x.currency)}|${company.currency}`), ask: Object.values(ASK).find((a) => a.key === x.key) ?? { key: x.key, unit: x.key.endsWith('_year') || x.key === 'tax_year' ? 'money_year' : 'money' } });
  // Sales of zero are what the person wrote: no figure is guessed in their place, and there is nothing to simulate until there is one.
  const zero = answers.sales ? (answers.sales.v === 0 ? answers.sales.quote : null) : draft.sales?.v === 0 ? draft.sales.quote : null;
  if (zero !== null) {
    company.revenue_per_day = 0; origins.revenue_per_day = { from: 'said', quote: zero };
    checks.splice(0, checks.length, ...checks.filter((c) => c.id !== 'no-amounts'), { id: 'no-sales', blocking: true, fields: ['sales'], quotes: [zero], text: 'You wrote sales of zero, and without sales there is nothing to test. How much does the company sell in a normal month?', ask: ASK.sales });
  }
  const edited = (path: string) => origins[path]?.from === 'edited';
  const month = (company.revenue_per_day * YEAR) / 12, year = company.revenue_per_day * YEAR;
  const sector = options.sectors.sectors[company.sector] as unknown as Record<string, Typical | undefined>;

  /** The answer, or the value being tried, or nothing: then core fills it in. */
  const ask = (key: NewKey, unit: AnyUnit, typical: number, low: number, high: number): { v: number; o: Origin } | null => {
    const a = answers[key];
    if (a && good(a.v)) return { v: a.v, o: { from: 'said', quote: a.quote } };
    open.push({ key, unit, typical, low: Math.min(low, typical), high: Math.max(high, typical) });
    const t = options.assume?.[key];
    return good(t) ? { v: t, o: { from: 'typical', source: 'a value being tried', assumption: true } } : null;
  };

  // Tax on profits: asked as what was paid last year, because everybody has that figure.
  const costs = company.suppliers.reduce((s, x) => s + x.cost_rate, 0) + company.other_variable_rate;
  const profit = Math.max(0, year * (1 - costs) - 12 * (company.payroll_month + company.rent_month + company.other_fixed_month + company.owner_month));
  const tax = ask('tax_year', 'money_year', profit * (options.sectors.outside?.tax_rate?.typical ?? 0.24), 0, profit * 0.4);
  if (tax) { company.tax_month = tax.v / 12; origins.tax_month = tax.o; }

  // Sales tax and wage tax already collected and not yet paid. Up to two months of a fifth of the sales.
  const owed = ask('taxes_owed', 'money', 0, 0, month * 0.4);
  if (owed) { context.taxes_owed = owed.v; origins['context.taxes_owed'] = owed.o; }

  // Days that goods wait before they are sold.
  if (costs > 0 && sector.stock_days) {
    const t = sector.stock_days, stock = ask('stock_days', 'days', t.typical, t.low, Math.max(t.high, 30));
    if (stock) company.suppliers.forEach((s, i) => {
      if (edited(`suppliers.${i}.stock_days`)) return;
      s.stock_days = Math.min(365, Math.round(stock.v)); origins[`suppliers.${i}.stock_days`] = stock.o;
      if (!edited(`suppliers.${i}.buffer_days`)) { s.buffer_days = s.stock_days; origins[`suppliers.${i}.buffer_days`] = stock.o; }
    });
  }

  // Wages that stop when the largest customer leaves: cleaners of a hospital, a crew on one site.
  const large = company.customers.map((c, i) => ({ c, i })).filter(({ c }) => !c.crowd && c.share >= 0.05).sort((x, y) => y.c.share - x.c.share)[0];
  if (large) {
    const goes = ask('payroll_with_customer', 'share', 0, 0, Math.min(1, large.c.share));
    if (goes) { large.c.payroll_share = Math.min(1, goes.v); origins[`customers.${large.i}.payroll_share`] = goes.o; }
  }

  // The part of the credit line in use. With no line there is nothing to ask.
  if (!draft.line?.drawn && company.line.limit > 0) {
    const used = ask('line_drawn', 'money', 0, 0, company.line.limit);
    if (used && !edited('line.drawn')) {
      company.line.drawn = used.v; origins['line.drawn'] = used.o;
      if (used.v > company.line.limit) { company.line.limit = used.v; checks.push({ id: 'drawn-over-limit', blocking: false, fields: ['line.limit', 'line.drawn'], text: 'You use more of the credit line than its limit allows. We took the limit up to what you use.' }); }
    }
  }

  // Machines, vehicles and works bought in a year.
  const e = sector.equipment;
  const machines = ask('equipment_year', 'money_year', (e?.typical ?? 0) * year, 0, Math.max(e?.high ?? 0, 0.05) * year);
  if (machines) { context.equipment_year = machines.v; origins['context.equipment_year'] = machines.o; }

  for (const d of read?.doubts ?? []) if (d.why !== 'two-currencies' && !(d.out && settled(d.field))) doubt(d.field, d.quote, d.why, d.about);
  return { company, context, origins, checks, open };
}

const NAME: Record<string, string> = {
  sales: 'your sales', cash: 'the cash you have', payroll: 'your wages', rent: 'the rent', owner: 'what you take for yourself', credit_insurance: 'insurance against customers who do not pay', business_interruption: 'insurance for the days you are closed',
  cyber_cover: 'insurance against a cyberattack', liability_insurance: 'insurance against claims', other_fixed: 'the other fixed costs', 'line.limit': 'the limit of the credit line', 'line.drawn': 'what you use of the credit line', 'line.rate': 'the interest of the credit line',
  purchases: 'what you buy', inputs: 'what you buy', systems_share: 'the sales that stop without computers', premises_share: 'the sales that need the premises', 'key_person.share': 'the sales that depend on one person', 'small_customers.amount': 'what your small customers buy',
  line_limit: 'the limit of the credit line', line_drawn: 'what you use of the credit line', tax_year: 'the tax on profits', taxes_owed: 'the taxes you owe', equipment_year: 'what you spend on machines', loan_payment: 'your loan payments',
};
const ROW: Record<string, string> = { 'customers.amount': 'what this customer buys', 'customers.pays_in': 'how long this customer takes to pay', 'suppliers.amount': 'what you buy from this supplier', 'suppliers.paid_in': 'when you pay this supplier', 'loans.payment': 'what you pay for this loan', 'loans.balance': 'what is left of this loan', 'channels.share': 'the sales through this channel' };
const name = (f: string) => NAME[f] ?? ROW[f.replace(/\.\d+\./, '.')] ?? f.replace(/_/g, ' ').replace(/\.\d+\./, ' ');
type Why = Exclude<NonNullable<ReadResult['doubts']>[number]['why'], 'two-currencies'> | 'other-currency';
const DOUBT: Record<Why, (field: string, about?: string) => string> = {
  denied: (f) => `These words seem to say that you do not have ${name(f)}: we did not count it. Is that right?`,
  'not-in-force': (f) => `These words speak of ${name(f)} as something for later: we did not count it. Do you have it today?`,
  'copies-are-not-a-policy': (f) => `This does not mention a policy, so nobody would pay you for it: we did not count ${name(f)}. Do you have one?`,
  'speaks-of-something-else': (f, about) => `This figure speaks of ${name(about ?? '')}, not of ${name(f)}. Please put ${name(f)} yourself.`,
  negative: (f) => `This figure is written as one under zero, so we left ${name(f)} empty. What is the right figure?`,
  'not-whole': (f) => `We could not read all of this figure safely, so we left ${name(f)} empty. How much is it, in plain digits?`,
  'in-thousands': (f) => `These figures are written in thousands or in millions, so we left ${name(f)} empty. How much is it, with all its zeros?`,
  'other-currency': (f, about) => { const [from, to] = about!.split('|'); return `You gave ${name(f)} in ${from}, and the company is in ${to}. How much is it in ${to}?`; },
  range: (f) => `You gave two figures, from one to another, and we took one of them for ${name(f)}. Is it the right one?`,
  old: (f) => `These words sound as if the figure for ${name(f)} were an old one. Is it still so?`,
};

/** What the page has to hand over to build: the whole reading, nothing left on the way. */
export const forBuild = (r: ReadResult): BuildOptions['read'] => ({ evidence: r.evidence, conflicts: r.conflicts, mentioned: r.mentioned, doubts: r.doubts, ...(r.people ? { people: r.people } : {}) });
export type { Answer };
