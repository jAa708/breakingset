// From a checked Draft to the Company of the engine. All of it is arithmetic: periods to days, shares,
// the crowd of small customers, and the typical values of the sector for what nobody said.
// Every number of the Company leaves with its origin.

import type { Company, CompanyContext } from './engine-port.ts';
import { fold, periodsIn } from './quotes.ts';
import type { Draft, Evidence, Num, Origin, Origins, ReadResult } from './types.ts';
import { MONTH, inDays, inMonths, isPeriod, perDay } from './units.ts';

// ---- data/sectors.json --------------------------------------------------------------------------

export interface Typical { typical: number; low: number; high: number; source?: string; assumption?: boolean; how?: string; range?: string }
export interface SectorData {
  label: string;
  inputs: Typical; payroll: Typical; owner: Typical; rent: Typical; other: Typical; other_variable_part: Typical;
  customers_pay_days: Typical; suppliers_paid_days: Typical; stock_days: Typical; cash_days: Typical; monthly_variation: Typical;
  season: { typical: number[]; source?: string; assumption?: boolean; how?: string; hemisphere?: string | null };
}
export interface SectorsFile { sources: Record<string, { title: string; publisher: string; url: string; year: number; geography: string }>; sectors: Record<string, SectorData> }

// ---- what may be asked, answered or tried -----------------------------------------------------------

export const FIELD_KEYS = [
  'sales', 'cash', 'payroll', 'rent', 'other_fixed', 'owner', 'inputs', 'customers_pay_days', 'suppliers_paid_days', 'biggest_customer',
  'main_supplier_stops', 'loan_payment', 'line_limit', 'key_person_share', 'systems_share', 'premises_share',
] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];

/** money_month and money are in the company's currency, share is 0..1, days are days. */
export type FieldUnit = 'money_month' | 'money' | 'share' | 'days';
export interface OpenField { key: FieldKey; unit: FieldUnit; typical: number; low: number; high: number }

export interface Answer { v: number; quote: string }

export interface BuildOptions {
  sectors: SectorsFile;
  name?: string;
  today?: Date;
  south?: boolean;                                   // seasons of the southern half of the world
  read?: Pick<ReadResult, 'evidence' | 'conflicts' | 'mentioned' | 'people'>;
  answers?: Partial<Record<FieldKey, Answer>>;       // what the person answered to the interviewer
  assume?: Partial<Record<FieldKey, number>>;        // another typical value, to measure what it changes
  edits?: Record<string, number>;                    // by path of the Company: the last word is the person's
}

export type CheckId = 'customers-over-sales' | 'costs-over-sales' | 'two-figures' | 'period-assumed' | 'drawn-over-limit' | 'no-amounts' | 'channels-over-sales' | 'figure-read-again';
/** Something the person should look at. `blocking`: the result would mislead without an answer. */
export interface Check { id: CheckId; blocking: boolean; fields: string[]; text: string; quotes?: string[] }

export interface Built { company: Company; context: CompanyContext; origins: Origins; checks: Check[]; open: OpenField[] }

const PURCHASES = /(?:what (?:i|we) (?:buy|purchase)|purchases|supplies|inputs|materials|compras|insumos|materiales|materia prima|achats|approvisionnement|fournitures|einkauf|einkaufe|material|kharid|kachcha maal|\u0916\u0930\u0940\u0926|\u0915\u091a\u094d\u091a\u093e)/;
const LED = "(?:(?:all|total|the|our|my|todas?|todos|los|las|mis|nuestr[oa]s|os|as|meus|minhas|nossos|nossas|les|mes|nos|tous|toutes|alle|die|der|unsere|meine|saare|hamare)(?: (?:the|our|my|los|las|mis|os|as|les|nos|mes|unsere))? )?";
/** A row that is everything bought and not one supplier among others: «Purchases», «Suppliers», «Costo de ventas», «Wareneinsatz». */
const ALL_BOUGHT = new RegExp(`^${LED}(?:purchases|purchasing|suppliers|vendors|cost of (?:goods(?: sold)?|sales|materials)|cogs|compras|proveedores|cost[oe] de (?:las )?(?:ventas|mercanc\\p{L}*|mercader\\p{L}*)|fornecedores|custo (?:das|de) (?:vendas|mercadorias\\p{L}*)|achats|fournisseurs|cout des (?:ventes|marchandises\\p{L}*)|einkauf|einkaufe|wareneinkauf|wareneinsatz|lieferanten|kharid|kharidari|\u0916\u0930\u0940\u0926|\u0938\u092a\u094d\u0932\u093e\u092f\u0930\u094b\u0902)(?: total(?:es)?)?$`, 'u');
/** The same when it stands alone; beside other rows it is one more of them. */
const ALL_IF_ALONE = new RegExp(`^${LED}(?:goods|materials?|raw materials?|supplies|inputs|merchandise|stock|insumos|materiales|materias? primas?|mercanc\\p{L}*|mercader\\p{L}*|materiais|mercadorias|marchandises|matieres(?: premieres)?|approvisionnements?|waren|material(?:ien|kosten)?|rohstoffe|maal|kachcha maal|\u0915\u091a\u094d\u091a\u093e \u092e\u093e\u0932|\u092e\u093e\u0932)$`, 'u');
/** «The others»: with this row, all that is bought has been said. */
const THE_OTHERS = new RegExp(`^${LED}(?:(?:other|remaining)(?: (?:suppliers|purchases|vendors))?|others|rest|everyone else|otr[oa]s|demas|resto|restantes?|outr[oa]s|autres|reste|ubrigen?|anderen?|sonstigen?|baaki|\u092c\u093e\u0915\u0940)(?: (?:suppliers|purchases|proveedores|compras|fornecedores|fournisseurs|achats|lieferanten|einkaufe))?$`, 'u');
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const finite = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;

export function draftToCompany(draft: Draft, options: BuildOptions): Built {
  const { sectors, answers = {}, assume = {} } = options;
  const evidence = options.read?.evidence ?? {};
  const known = draft.sector !== undefined && Object.hasOwn(sectors.sectors, draft.sector);
  const sector = known ? draft.sector! : 'professional services';
  const s = sectors.sectors[sector];
  const origins: Origins = {};
  const checks: Check[] = [];
  const open: OpenField[] = [];

  // ---- origins ----
  const said = (path: string, n: Num, note?: string): Origin => {
    const e: Evidence | undefined = evidence[path];
    if (e?.cell) return { from: 'file', quote: n.quote, file: e.source, cell: e.cell, ...(note ? { note } : {}) };
    return { from: 'said', quote: n.quote, ...(note ? { note } : {}) };
  };
  const typical = (t: Typical, note?: string): Origin => {
    const src = t.source ? sectors.sources[t.source] : undefined;
    return {
      from: 'typical', source: src ? `${src.publisher}, ${src.geography}, ${src.year}: ${t.how ?? src.title}` : t.how ?? 'our assumption', ...(src ? { url: src.url } : {}),
      assumption: !src, low: t.low, high: t.high, ...(note || !known ? { note: [note, known ? '' : 'the sector is not known yet'].filter(Boolean).join('; ') } : {}),
    };
  };
  const guess = (how: string, low?: number, high?: number, note?: string): Origin =>
    ({ from: 'typical', source: how, assumption: true, ...(low !== undefined ? { low } : {}), ...(high !== undefined ? { high } : {}), ...(note ? { note } : {}) });
  /** Answer of the person, else the Draft, else the value being tried, else the typical one. */
  const settle = (key: FieldKey, unit: FieldUnit, fromDraft: { v: number; o: Origin } | undefined, t: { typical: number; low: number; high: number }, o: Origin): { v: number; o: Origin; own: boolean } => {
    const a = answers[key];
    if (a && finite(a.v)) return { v: a.v, o: { from: 'said', quote: a.quote }, own: true };
    if (fromDraft && finite(fromDraft.v)) return { ...fromDraft, own: true };
    open.push({ key, unit, typical: t.typical, low: Math.min(t.low, t.typical), high: Math.max(t.high, t.typical) });
    return { v: finite(assume[key]) ? assume[key]! : t.typical, o, own: false };
  };
  const scaled = (t: Typical, k: number): Typical => ({ ...t, typical: t.typical * k, low: t.low * k, high: t.high * k });

  // ---- sales: said, or worked out from another amount ----
  const amount = (n?: Num) => (n && isPeriod(n.unit) ? perDay(n) : undefined);
  // All that is bought, when it came as one figure: said apart, or as a row that is not one supplier. The named ones are inside it.
  const rows = draft.suppliers.map((x, i) => ({ x, i, name: fold(x.name).s.trim() })), alls = rows.filter((r) => ALL_BOUGHT.test(r.name) || (rows.length === 1 && ALL_IF_ALONE.test(r.name)));
  const row = !draft.purchases && alls.length === 1 && (alls[0].x.amount.unit === 'percent' || (amount(alls[0].x.amount) ?? 0) >= sum(rows.filter((r) => r !== alls[0]).map((r) => amount(r.x.amount) ?? 0))) ? alls[0] : undefined;
  const bought = draft.purchases ? { n: draft.purchases, path: 'purchases' } : row ? { n: row.x.amount, path: `suppliers.${row.i}.amount` } : undefined, single = rows.filter((r) => r !== row);
  const fromPayroll = amount(draft.payroll), fromRent = amount(draft.rent), fromInputs = Math.max(amount(bought?.n) ?? 0, sum(single.map(({ x }) => amount(x.amount) ?? 0)));
  const customersMoney = sum(draft.customers.map((c) => amount(c.amount) ?? 0)) + (amount(draft.small_customers?.amount) ?? 0);
  let perDaySales: number, salesOrigin: Origin, basis = '';
  const saidSales = answers.sales ? answers.sales.v / MONTH : amount(draft.sales);
  if (saidSales && saidSales > 0) {
    perDaySales = saidSales;
    salesOrigin = answers.sales ? { from: 'said', quote: answers.sales.quote } : said('sales', draft.sales!);
  } else {
    if (fromPayroll) { perDaySales = fromPayroll / s.payroll.typical; basis = 'your payroll'; }
    else if (fromInputs > 0) { perDaySales = fromInputs / (s.inputs.typical || 0.3); basis = 'what you pay your suppliers'; }
    else if (fromRent) { perDaySales = fromRent / s.rent.typical; basis = 'your rent'; }
    else if (customersMoney > 0) { perDaySales = customersMoney / 0.6; basis = 'what your customers buy'; }
    else if (draft.cash && draft.cash.v > 0) { perDaySales = draft.cash.v / s.cash_days.typical; basis = 'your cash'; }
    else { perDaySales = 1000; basis = ''; }
    perDaySales = Math.max(perDaySales, customersMoney);
    const month = perDaySales * MONTH;
    open.push({ key: 'sales', unit: 'money_month', typical: month, low: month * 0.6, high: month * 1.7 });
    if (finite(assume.sales) && assume.sales! > 0) perDaySales = assume.sales! / MONTH;
    salesOrigin = basis === ''
      ? guess('No amount was given: the sales of a day are set to 1,000 and everything else is a share of them')
      : guess(`worked out from ${basis} with the typical share of the sector`, month * 0.6, month * 1.7);
    if (basis === '') checks.push({ id: 'no-amounts', blocking: false, fields: ['sales'], text: 'You have not given any amount yet. The days it lasts can be read, the money cannot: sales are set to 1,000 a day.' });
  }
  origins.revenue_per_day = salesOrigin;
  const S = perDaySales;
  const share = (n: Num): number => (n.unit === 'percent' ? n.v / 100 : (amount(n) ?? NaN) / S);

  // ---- customers ----
  const customers: Company['customers'] = [];
  const named = draft.customers.map((c, i) => ({ c, i, share: share(c.amount) })).filter((x) => finite(x.share) && x.share > 0);
  const B2B: Typical = { ...s.customers_pay_days, typical: Math.max(30, s.customers_pay_days.typical), source: undefined, how: 'usual terms between companies' };
  for (const { c, i, share: sh } of named) {
    const id = `c${customers.length + 1}`, at = `customers.${customers.length}`;
    origins[`${at}.share`] = said(`customers.${i}.amount`, c.amount, isPeriod(c.amount.unit) ? 'divided by your sales' : undefined);
    const days = c.pays_in ? inDays(c.pays_in) : B2B.typical;
    origins[`${at}.pays_in_days`] = c.pays_in ? said(`customers.${i}.pays_in`, c.pays_in) : typical(B2B);
    customers.push({ id, name: c.name, share: sh, pays_in_days: days, crowd: false });
  }
  if (named.length === 0) {
    const big = settle('biggest_customer', 'share', undefined, { typical: 0, low: 0, high: 0.35 }, guess('no large customer was named'));
    if (big.v > 0) {
      origins['customers.0.share'] = big.o; origins['customers.0.pays_in_days'] = typical(B2B);
      customers.push({ id: 'c1', name: 'Your largest customer', share: Math.min(1, big.v), pays_in_days: B2B.typical, crowd: false });
    }
  }
  const namedShare = sum(customers.map((c) => c.share));
  const small = draft.small_customers?.amount ? share(draft.small_customers.amount) : undefined;
  if (namedShare + (small ?? 0) > 1.02) {
    checks.push({
      id: 'customers-over-sales', blocking: true, fields: ['sales', ...named.map((x) => `customers.${x.i}.amount`)],
      text: `The customers you named add up to ${Math.round((namedShare + (small ?? 0)) * 100)} % of your sales. One of the figures cannot be right: which one?`,
      quotes: [...(draft.sales ? [draft.sales.quote] : []), ...named.map((x) => x.c.amount.quote), ...(small && draft.small_customers?.amount ? [draft.small_customers.amount.quote] : [])],
    });
  }
  const rest = Math.max(0, 1 - namedShare);
  if (rest > 0.0005 || customers.length === 0) {
    const at = `customers.${customers.length}`;
    const pays = settle('customers_pay_days', 'days', draft.small_customers?.pays_in ? { v: inDays(draft.small_customers.pays_in), o: said('small_customers.pays_in', draft.small_customers.pays_in) } : undefined, s.customers_pay_days, typical(s.customers_pay_days));
    origins[`${at}.share`] = small !== undefined && draft.small_customers?.amount && Math.abs(small - rest) < 0.02
      ? said('small_customers.amount', draft.small_customers.amount)
      : { from: 'typical', source: customers.length > 0 ? 'the rest of your sales, after the customers you named' : 'all your sales: no customer was named', assumption: customers.length === 0 };
    origins[`${at}.pays_in_days`] = pays.o;
    customers.push({ id: 'crowd', name: customers.length > 0 ? 'Other customers' : 'All customers', share: rest, pays_in_days: Math.round(pays.v), crowd: true });
  } else if (namedShare > 1) for (const c of customers) c.share /= namedShare;

  // ---- costs as shares of sales: what was said first, then the typical ones, squeezed if they do not fit ----
  const part = (n?: Num) => (n ? share(n) : undefined);
  const supplierRates = single.map(({ x }) => {
    if (x.amount.unit !== 'percent') return share(x.amount);
    return PURCHASES.test(fold(x.amount.quote).s) ? (x.amount.v / 100) * s.inputs.typical : x.amount.v / 100;
  });
  const namedInputs = sum(supplierRates.filter(finite));
  const saidPayroll = answers.payroll ? answers.payroll.v / MONTH / S : part(draft.payroll);
  const saidRent = answers.rent ? answers.rent.v / MONTH / S : part(draft.rent);
  const saidOther = answers.other_fixed ? answers.other_fixed.v / MONTH / S : part(draft.other_fixed);
  const saidOwner = answers.owner ? answers.owner.v / MONTH / S : part(draft.owner);
  const all = bought && finite(share(bought.n)) ? { v: Math.max(share(bought.n), namedInputs), o: said(bought.path, bought.n, bought.n.unit === 'percent' ? undefined : 'all that you buy, divided by your sales') }
    : single.length > 0 && single.some((r) => THE_OTHERS.test(r.name)) ? { v: namedInputs, o: said(`suppliers.${single[0].i}.amount`, single[0].x.amount, 'the suppliers you named and the others') } : undefined;
  const saidInputs = answers.inputs ? Math.max(answers.inputs.v, namedInputs) : all?.v;
  const otherFixed = s.other.typical * (1 - s.other_variable_part.typical), otherVariable = s.other.typical * s.other_variable_part.typical;
  const told = (saidInputs ?? namedInputs) + (saidPayroll ?? 0) + (saidRent ?? 0) + (saidOther ?? 0) + (saidOwner ?? 0);
  const untold = (saidInputs === undefined ? Math.max(0, s.inputs.typical - namedInputs) : 0) + (saidPayroll === undefined ? s.payroll.typical : 0) +
    (saidRent === undefined ? s.rent.typical : 0) + (saidOther === undefined ? otherFixed : 0) + (saidOwner === undefined ? s.owner.typical : 0) + otherVariable;
  const room = 1 - Math.min(0.05, Math.max(0.02, 1 - (s.inputs.typical + s.payroll.typical + s.rent.typical + s.other.typical + s.owner.typical))) - told;
  const k = untold > 0 ? clamp(room / untold, 0.25, 1) : 1;
  const squeezed = k < 0.999 ? `lowered from the typical value so that all the costs fit in your sales (x ${k.toFixed(2)})` : undefined;
  if (told > 1) checks.push({ id: 'costs-over-sales', blocking: false, fields: ['sales', 'payroll', 'rent', 'suppliers'], text: `With what you told us, costs are ${Math.round(told * 100)} % of sales: the company loses money every month. Is that right?` });

  const S_MONTH = S * MONTH;
  const cost = (key: 'payroll' | 'rent' | 'other_fixed' | 'owner', t: Typical, n: Num | undefined) => {
    const m = scaled(t, k * S_MONTH);
    return settle(key, 'money_month', n ? { v: share(n) * S_MONTH, o: said(key, n) } : undefined, m, { ...(typical(m, squeezed) as object), } as Origin);
  };
  const payroll = cost('payroll', s.payroll, draft.payroll);
  const rent = cost('rent', s.rent, draft.rent);
  const other = cost('other_fixed', scaled(s.other, 1 - s.other_variable_part.typical), draft.other_fixed);
  const owner = cost('owner', s.owner, draft.owner);
  origins.payroll_month = payroll.o; origins.rent_month = rent.o; origins.other_fixed_month = other.o; origins.owner_month = owner.o;
  origins.other_variable_rate = typical({ ...s.other, typical: otherVariable * k, low: 0, high: s.other.high * s.other_variable_part.high, assumption: true }, squeezed ?? 'the part that moves with sales is our assumption');

  // ---- suppliers ----
  const suppliers: Company['suppliers'] = [];
  const paid = settle('suppliers_paid_days', 'days', row?.x.paid_in ? { v: inDays(row.x.paid_in), o: said(`suppliers.${row.i}.paid_in`, row.x.paid_in) } : undefined, s.suppliers_paid_days, typical(s.suppliers_paid_days));
  const REPLACE = { typical: 30, low: 7, high: 120 };
  const inputsTotal = Math.max(namedInputs, saidInputs ?? s.inputs.typical * k, 0.0001);
  single.forEach(({ x, i }, n) => {
    const rate = supplierRates[n];
    if (!finite(rate)) return;
    const at = `suppliers.${suppliers.length}`;
    const weight = clamp(rate / inputsTotal, 0, 1);
    const stops = x.only_source === true ? Math.max(0.5, weight) : x.only_source === false ? weight * 0.1 : weight * 0.4;
    origins[`${at}.cost_rate`] = said(`suppliers.${i}.amount`, x.amount, x.amount.unit === 'percent' ? undefined : 'divided by your sales');
    origins[`${at}.paid_in_days`] = x.paid_in ? said(`suppliers.${i}.paid_in`, x.paid_in) : paid.o;
    origins[`${at}.stops_share`] = guess(x.only_source === true ? 'nobody else can supply it: at least half of the sales stop' : x.only_source === false ? 'you have another supplier: a tenth of its weight stops' : 'four tenths of its weight among your purchases', 0, 1);
    origins[`${at}.buffer_days`] = typical(s.stock_days);
    origins[`${at}.replace_days`] = x.replace_in ? said(`suppliers.${i}.replace_in`, x.replace_in) : guess('one month to change supplier', REPLACE.low, REPLACE.high);
    suppliers.push({
      id: `s${suppliers.length + 1}`, name: x.name, cost_rate: rate, paid_in_days: x.paid_in ? inDays(x.paid_in) : Math.round(paid.v),
      stops_share: stops, buffer_days: s.stock_days.typical, replace_days: x.replace_in ? inDays(x.replace_in) : REPLACE.typical,
    });
  });
  const inputs = scaled(s.inputs, k);
  const inputsNow = settle('inputs', 'share', all, { typical: inputs.typical, low: Math.max(inputs.low, namedInputs), high: Math.max(inputs.high, namedInputs) }, typical(inputs, squeezed));
  const restInputs = Math.max(0, inputsNow.v - namedInputs);
  if (restInputs > 0.0005 || suppliers.length === 0) {
    const at = `suppliers.${suppliers.length}`;
    const stops = suppliers.length > 0 ? { v: 0, o: guess('many small suppliers: none of them stops the sales') as Origin }
      : settle('main_supplier_stops', 'share', undefined, { typical: 0.1, low: 0, high: 0.6 }, guess('no supplier was named', 0, 0.6));
    origins[`${at}.cost_rate`] = suppliers.length > 0 && !inputsNow.own ? typical(inputs, ['what is left after the suppliers you named', squeezed].filter(Boolean).join('; ')) : inputsNow.o;
    origins[`${at}.paid_in_days`] = paid.o; origins[`${at}.stops_share`] = stops.o;
    origins[`${at}.buffer_days`] = typical(s.stock_days); origins[`${at}.replace_days`] = guess('one month to change supplier', REPLACE.low, REPLACE.high);
    suppliers.push({ id: 'rest', name: suppliers.length > 0 ? 'Other suppliers' : 'Your suppliers', cost_rate: restInputs, paid_in_days: Math.round(paid.v), stops_share: stops.v, buffer_days: s.stock_days.typical, replace_days: REPLACE.typical });
  }

  // ---- loans and line ----
  const loans: Company['loans'] = [];
  draft.loans.forEach((l, i) => {
    const pay = l.payment.unit === 'percent' ? (l.payment.v / 100) * S_MONTH : perDay(l.payment) * MONTH;
    if (!finite(pay) || pay === 0) return;
    const at = `loans.${loans.length}`;
    const months = l.months_left ? inMonths(l.months_left) : l.balance ? Math.max(1, Math.ceil(l.balance.v / pay)) : 24;
    const balance = l.balance ? l.balance.v : pay * months;
    origins[`${at}.payment_month`] = said(`loans.${i}.payment`, l.payment);
    origins[`${at}.months_left`] = l.months_left ? said(`loans.${i}.months_left`, l.months_left) : l.balance ? said(`loans.${i}.balance`, l.balance, 'balance divided by the payment') : guess('two years left', 6, 60);
    origins[`${at}.balance`] = l.balance ? said(`loans.${i}.balance`, l.balance) : { ...said(`loans.${i}.payment`, l.payment, 'payment times the months left') };
    loans.push({ id: `l${loans.length + 1}`, balance, payment_month: pay, months_left: months });
  });
  if (loans.length === 0) {
    const pay = settle('loan_payment', 'money_month', undefined, { typical: 0, low: 0, high: 0.06 * S_MONTH }, guess('no loan was mentioned'));
    if (pay.v > 0) {
      origins['loans.0.payment_month'] = pay.o; origins['loans.0.months_left'] = guess('two years left', 6, 60); origins['loans.0.balance'] = guess('payment times the months left');
      loans.push({ id: 'l1', balance: pay.v * 24, payment_month: pay.v, months_left: 24 });
    }
  }
  const limit = settle('line_limit', 'money', draft.line?.limit ? { v: draft.line.limit.v, o: said('line.limit', draft.line.limit) } : draft.line?.drawn ? { v: draft.line.drawn.v, o: said('line.drawn', draft.line.drawn, 'the limit was not said: what is drawn') } : undefined,
    { typical: 0, low: 0, high: S_MONTH }, guess('no credit line was mentioned'));
  const drawn = draft.line?.drawn?.v ?? 0;
  if (drawn > limit.v * 1.001) checks.push({ id: 'drawn-over-limit', blocking: false, fields: ['line.limit', 'line.drawn'], text: 'You use more of the credit line than its limit allows. We took the limit up to what you use.' });
  let rate = draft.line?.rate ? draft.line.rate.v / 100 : 0.12;
  let rateNote: string | undefined;
  if (draft.line?.rate && periodsIn(draft.line.rate.quote)[0]?.period === 'month') { rate *= 12; rateNote = 'monthly rate times twelve'; }
  origins['line.limit'] = limit.o;
  origins['line.drawn'] = draft.line?.drawn ? said('line.drawn', draft.line.drawn) : guess('nothing was said to be in use');
  origins['line.rate_year'] = draft.line?.rate ? said('line.rate', draft.line.rate, rateNote) : guess('usual rate of a small business line', 0.06, 0.25);

  // ---- cash ----
  const spend = S * (Math.max(inputsNow.v, namedInputs) + otherVariable * k) + (payroll.v + rent.v + other.v + owner.v + sum(loans.map((l) => l.payment_month))) / MONTH;
  const cash = settle('cash', 'money', draft.cash ? { v: draft.cash.v, o: said('cash', draft.cash) } : undefined, scaled(s.cash_days, spend), {
    ...(typical(scaled(s.cash_days, spend), `${s.cash_days.typical} days of what the company spends`) as object) } as Origin);
  origins.cash = cash.o;

  // ---- season and day of start ----
  const today = options.today ?? new Date();
  const start = clamp(Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(today.getFullYear(), 0, 1)) / 864e5), 0, 364);
  origins.start_day = { from: 'typical', source: 'the date of today', assumption: false };
  let season = [...s.season.typical];
  if (options.south && s.season.hemisphere) season = season.map((_, m) => s.season.typical[(m + 6) % 12]);
  const best = draft.best_months ?? [], worst = draft.worst_months ?? [];
  const seasonSource = s.season.source ? sectors.sources[s.season.source] : undefined;
  if (best.length > 0 || worst.length > 0) {
    const hi = Math.max(1.2, ...season), lo = Math.min(0.8, ...season);
    season = season.map((x, m) => (best.includes(m + 1) ? hi : worst.includes(m + 1) ? lo : clamp(x, lo * 1.05, hi * 0.95)));
  }
  const mean = sum(season) / 12;
  season = season.map((x) => x / mean);
  origins.season = {
    from: 'typical', source: seasonSource ? `${seasonSource.publisher}, ${seasonSource.geography}, ${s.season.how}` : s.season.how ?? 'our assumption', ...(seasonSource ? { url: seasonSource.url } : {}), assumption: !seasonSource,
    ...(best.length + worst.length > 0 ? { note: 'the best and worst months are the ones you named; how far they move is typical' } : {}),
  };

  // ---- what management can do, and insurance already in place ----
  const inPlace = draft.existing_protections.map((p) => p.id);
  const has = (id: string) => draft.existing_protections.find((p) => p.id === id);
  origins['can_cut.payroll'] = guess('a fifth of the payroll', 0, 0.4); origins['can_cut.other'] = guess('three tenths of the other fixed costs', 0, 0.5); origins['can_cut.lag_days'] = guess('one month to decide and do it', 7, 90);
  const cover = (path: string, id: string, v: number) => {
    const p = has(id);
    origins[path] = p ? { ...(guess('usual cover of a policy', 0.5, 1) as object), note: `you said you have it: «${p.quote}»` } as Origin : guess('no insurance was mentioned');
    return p ? v : 0;
  };
  const insurance = {
    credit_cover: cover('insurance.credit_cover', 'credit_insurance', 0.85), interruption_cover: cover('insurance.interruption_cover', 'business_interruption', 0.8),
    interruption_wait_days: 3, cyber_cover: cover('insurance.cyber_cover', 'cyber_cover', 0.8),
  };
  origins['insurance.interruption_wait_days'] = guess('usual waiting time of a policy', 1, 14);

  const company: Company = {
    name: options.name ?? 'Your company', sector, currency: draft.currency ?? '', start_day: start, revenue_per_day: S, season, cash: cash.v, customers, suppliers,
    other_variable_rate: otherVariable * k, payroll_month: payroll.v, rent_month: rent.v, other_fixed_month: other.v, owner_month: owner.v, loans,
    line: { limit: Math.max(limit.v, drawn), drawn, rate_year: rate }, can_cut: { payroll: 0.2, other: 0.3, lag_days: 30 }, insurance,
  };

  // ---- context for the library of blows ----
  const context: CompanyContext = { channels: [], in_place: inPlace };
  draft.channels.forEach((c, i) => {
    const sh = share(c.share);
    if (!finite(sh)) return;
    origins[`context.channels.${context.channels.length}.share`] = said(`channels.${i}.share`, c.share);
    context.channels.push({ id: `ch${context.channels.length + 1}`, name: c.name, share: Math.min(1, sh) });
  });
  if (sum(context.channels.map((c) => c.share)) > 1.02) checks.push({ id: 'channels-over-sales', blocking: false, fields: ['channels'], text: 'The channels you named add up to more than all your sales. Please check their shares.' });
  const dependence = (key: 'systems_share' | 'key_person_share' | 'premises_share', path: string, n: Num | undefined, t: { typical: number; low: number; high: number }) => {
    const x = settle(key, 'share', n ? { v: share(n), o: said(path, n) } : undefined, t, guess('typical value of the library of blows', t.low, t.high));
    if (x.own || finite(assume[key])) context[key] = clamp(x.v, 0, 1);
    origins[`context.${key}`] = x.o;
  };
  dependence('systems_share', 'systems_share', draft.systems_share, { typical: 0.4, low: 0.1, high: 0.9 });
  dependence('key_person_share', 'key_person.share', draft.key_person?.share, { typical: 0.15, low: 0, high: 0.5 });
  dependence('premises_share', 'premises_share', draft.premises_share, { typical: 0.6, low: 0.1, high: 1 });
  if (draft.key_person?.replace_in) { context.key_person_days = inDays(draft.key_person.replace_in); origins['context.key_person_days'] = said('key_person.replace_in', draft.key_person.replace_in); }

  if (options.read?.people) { context.people = options.read.people.v; origins['context.people'] = { from: 'said', quote: options.read.people.quote }; }

  // ---- doubts left by the reading ----
  for (const c of options.read?.conflicts ?? []) {
    checks.push({
      id: 'two-figures', blocking: c.settled === undefined, fields: [c.field], quotes: c.quotes,
      text: c.settled === undefined ? `You gave two different figures for ${WORDS[c.field] ?? c.field}. Which one is right?` : `You gave two figures for ${WORDS[c.field] ?? c.field}; we took the one you said is right.`,
    });
  }
  for (const [path, e] of Object.entries(evidence)) {
    if (e.period === 'assumed' && !e.cell) checks.push({ id: 'period-assumed', blocking: false, fields: [path], quotes: [e.quote], text: `You wrote «${e.number}» without saying per what. Please check the period.` });
    else if (e.period === 'assumed') checks.push({ id: 'period-assumed', blocking: false, fields: [path], quotes: [e.quote], text: `Cell ${e.cell} does not say per what. Please check the period.` });
    if (e.corrected) checks.push({ id: 'figure-read-again', blocking: false, fields: [path], quotes: [e.quote], text: `We read «${e.number}» in your words. Please check that the figure is right.` });
  }

  for (const [path, v] of Object.entries(options.edits ?? {})) if (finite(v) && setPath(path.startsWith('context.') ? { context } : company, path, v)) origins[path] = { from: 'edited' };
  return { company, context, origins, checks, open };
}

const WORDS: Record<string, string> = { sales: 'your sales', payroll: 'your payroll', rent: 'the rent', other_fixed: 'the other fixed costs', owner: 'what you take for yourself', cash: 'the cash you have' };

function sum(xs: number[]): number { return xs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0); }

/** Changes a number that already exists; anything else is ignored. */
function setPath(root: any, path: string, v: number): boolean {
  const keys = path.split('.');
  let o = root;
  for (const key of keys.slice(0, -1)) { if (o === null || typeof o !== 'object' || !Object.hasOwn(o, key)) return false; o = o[key]; }
  const last = keys[keys.length - 1];
  if (o === null || typeof o !== 'object' || (!Object.hasOwn(o, last) && !path.startsWith('context.')) || (Object.hasOwn(o, last) && typeof o[last] !== 'number')) return false;
  o[last] = v;
  return true;
}

/** Paths of every number of a Company and its context: each one must have an origin. */
export function numberPaths(company: Company, context: CompanyContext): string[] {
  const out: string[] = [];
  const walk = (x: unknown, path: string) => {
    if (typeof x === 'number') out.push(path);
    else if (path === 'season') out.push(path);
    else if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${path}.${i}`));
    else if (typeof x === 'object' && x !== null) for (const [key, y] of Object.entries(x)) walk(y, path ? `${path}.${key}` : key);
  };
  walk(company, '');
  walk({ channels: context.channels, systems_share: context.systems_share, key_person_share: context.key_person_share, key_person_days: context.key_person_days, premises_share: context.premises_share, people: context.people }, 'context');
  return out;
}
