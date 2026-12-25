// The letters that start a plan or ask for a bridge, and the summary for the owner. All of it is written here, by code, from the result of core, in
// English and in Spanish; no model takes part. Four rules. A letter that asks for money tells a hard year that the money closes, with every payment made, and
// when there is none it is not written: notWritten() says why. It hides nothing: what is owed today, and what is not counted. It gives no dates of a year that
// has not happened. And what we do not know is a marked blank: [date]. They ask: they never order, buy or accept.

import type { Company, EventType } from './engine-port.ts';
import { rateInside } from './loan.ts';
import type { Draft, WriteLang } from './types.ts';
import { and, around, bought, capital, count, dateIn, firstStep, holds, ifIt, lasting, money, named, nameOfBlow, ofOurs, percent, taxName, type Happened, type Voice } from './words.ts';

export type LetterId = 'bank_credit_line' | 'bridge_bank' | 'customer_on_time' | 'customer_shorter_terms' | 'supplier_longer_terms' | 'bridge_supplier' | 'bridge_customer' | 'invoice_finance' | 'second_supplier' | 'insurance_quote' | 'landlord_terms';

// What is read from the StressResult of core/src/types.ts, and nothing else. A field with «?» may still be missing in it: then its sentence is left out.
interface Waits { from_date: string; owner: number; machines: number; tax_owed: number; tax_covered?: boolean }
interface Hole { from?: number; days?: number; from_date: string; recovers?: number | null; recovers_date: string | null; deepest: number; dates?: { first_short: { date: string; missing: number } | null; worst: { date: string; missing: number } | null }; waits?: Waits | null }
interface Bridge { amount: number; days: number; from_date: string; to_date: string; ask?: ('bank' | 'another-bank' | 'supplier' | 'customer')[] }
interface Played { type: EventType; target: string | null; size: number; duration: number; share: number; day: number }
interface Year { events: { blow: number; day: number; size: number; duration: number; share: number; also?: Played }[]; hole: Hole; came?: number; came_of?: number;
  /** Of `came`, in how many years every blow was at least as strong as here. */
  came_as_hard?: number }
interface SetOf extends Year { bridge: Bridge | null; money?: ArrayLike<number>; ends?: { cash: number; owed: number } }
/** A hard year that the plan closes with every payment covered. `hole`: that year without the plan. `with_plan`: money and unused credit left on its worst day; owed on the line, and in the bank, on its last day. */
export interface Closes extends Year { with_plan: { lowest: number; owed: number; cash: number } }
interface Item { protection: string; level: number; what: string; monday: string; amount: number | null }
interface PlanOf {
  items: Item[]; price: number; price_next: number; kept_apart: { month: number; months: number } | null; back?: number; lost?: number; late?: number; ready_in?: number; saved_short?: number;
  credit?: { more: number; owed: number; owed_years?: number; usually?: boolean; interest_year?: number } | null; closes?: Closes | null;
}
export interface ForLetters {
  company: Company; context: { buys?: Record<string, string>; channels?: { id: string; name: string; share: number }[]; country?: string; taxes_owed?: number };
  library: { id: string; type: EventType; target: string | null }[];
  /** Paths of the figures that nobody gave («loans.0.months_left»), as the page has them. None: every figure is given, as in the examples. And what core filled in by itself. */
  guessed?: string[]; filled?: { field: string; value: unknown; assumption: boolean }[];
  average: { money?: ArrayLike<number>; ran_out_date: string | null; hole: Hole | null; bridge: Bridge | null; repair: { gap_month: number } | null; accounts?: { sales: number; profit: number } } | null;
  years: { of_100: number; n: number; got_through?: number; all_paid?: number } | null; why: { own: boolean; behind: { blow: number | null; share: number }[] } | null;
  blows: { sets: SetOf[]; main: number | null } | null; plans: { plans: PlanOf[]; final?: boolean } | null;         // final: false while core is still trying pairs: nothing is said then of what a plan does not close
}
export interface LetterOptions { lang?: WriteLang }
export interface Letter {
  task: LetterId; title: string;                 // title: for the list of the page, in English
  text: string;                                  // with its blanks between square brackets: BLANKS finds them
  check: string;                                 // to print above the letter, always. This and the next three are in the language of the letter
  warn: string | null;                           // to print above it as well: what the owner should think about before sending this one
  story: string | null;                          // to print above it: it tells another hard year than the page, and why
  draft: string | null;                          // nobody who speaks the language has read it yet
}
export interface NotWritten { task: LetterId; title: string; why: string }
export const BLANKS = /\[[^\]\n]+\]/g;

// ---- who, and what would have to happen ------------------------------------------------------------------------------------------------------

/** «The butcher» and «Your suppliers» describe somebody: they are not a name to greet with. */
const DESCRIBED = /^(?:the|a|an|our|your|my|some|several|many|all|other|others|two|three|\w+ty|el|la|los|las|un|una|unos|unas|mi|mis|su|sus|tu|tus|nuestr[oa]s?|vari[oa]s|otr[oa]s?|\d+)(?: |$)/i;
/** «Timber yard» is not one either: in a name the long words begin with a capital letter. */
const isName = (name: string | null | undefined): name is string => !!name && !DESCRIBED.test(name.trim()) && name.trim().split(/\s+/).every((w) => w.length < 4 || !/^\p{Ll}/u.test(w));
/** One line for all the suppliers says nothing of what is bought from the one that gets the letter. */
const GROUP = /suppliers|providers|vendors|others|rest|everybody|proveedores|otros|demas|resto|todos/i;
const total = (c: Company) => c.customers.reduce((t, k) => t + k.share, 0) || 1;
const largest = (c: Company) => c.customers.filter((k) => !k.crowd && k.share > 0).sort((a, b) => b.share - a.share);
const owes = (c: Company, k: Company['customers'][number]) => (k.share / total(c)) * c.revenue_per_day * Math.max(0, k.pays_in_days);

/** In a letter, a customer is «our largest customer»: its name is nobody else's business. */
function roleOf(r: ForLetters, type: EventType, target: string | null, voice: Voice, o: LetterOptions): string | null {
  if (target === null) return null;
  const en = (o.lang ?? 'en') === 'en', we = voice === 'we', c = r.company, k = c.customers.find((x) => x.id === target), s = c.suppliers.find((x) => x.id === target), ch = r.context.channels?.find((x) => x.id === target), name = (k ?? s ?? ch)?.name;
  if (voice === 'you' && name) return named(name, o.lang ?? 'en');
  if (type === 'channel_closed') { const part = !ch ? '' : (we && isGuess(r, `context.channels.${r.context.channels!.indexOf(ch)}.share`) ? toConfirm(percent(ch.share, en ? 'en' : 'es', c.currency), en ? 'en' : 'es') : percent(ch.share, en ? 'en' : 'es', c.currency)); return ch ? (en ? `the platform that makes ${part} of ${we ? 'our' : 'your'} sales` : `la plataforma que hace el ${part} de ${we ? 'nuestras' : 'sus'} ventas`) : null; }
  if (k) {
    if (k.crowd) return en ? `the group of ${we ? 'our' : 'your'} small customers` : `el grupo de ${we ? 'nuestros' : 'sus'} clientes pequeños`;
    const first = largest(c)[0]?.id === target;
    return en ? (first ? `${we ? 'our' : 'your'} largest customer` : `one of ${we ? 'our' : 'your'} large customers`) : first ? `${we ? 'nuestro' : 'su'} cliente más grande` : `uno de ${we ? 'nuestros' : 'sus'} clientes grandes`;
  }
  if (!s) return null;
  const main = [...c.suppliers].sort((a, b) => b.cost_rate - a.cost_rate)[0].id === target;
  return en ? (main ? `${we ? 'our' : 'your'} main supplier` : `one of ${we ? 'our' : 'your'} suppliers`) : main ? `${we ? 'nuestro' : 'su'} proveedor principal` : `uno de ${we ? 'nuestros' : 'sus'} proveedores`;
}
function eventsOf(r: ForLetters, set: Year): (Played & { id: string })[] {
  return set.events.flatMap((e) => { const b = r.library[e.blow]; return [{ ...e, type: b.type, target: b.target, id: b.id }, ...(e.also ? [{ ...e.also, id: b.id }] : [])]; });
}
/** «If our largest customer paid us 47 days later than usual and, in the same year, our bank cancelled our credit line». `told`: a customer that the
 *  sentence before has just named: «If it paid us…». */
function ifAll(r: ForLetters, set: Year, voice: Voice, o: LetterOptions, told: string | null = null): string {
  const lang = o.lang ?? 'en', c = r.company, it_ = (i: number) => (lang === 'en' ? (i === 0 ? 'it' : 'that customer') : i === 0 ? '' : 'ese cliente');
  const said = eventsOf(r, set).map((e, i) => {
    const away = e.type === 'supplier_fails' ? Math.max(e.duration, c.suppliers.find((s) => s.id === e.target)?.replace_days ?? 0) : e.duration;
    const it: Happened = { id: e.id, type: e.type, who: e.target !== null && e.target === told ? it_(i) : roleOf(r, e.type, e.target, voice, o) ?? (e.type === 'supplier_fails' ? (lang === 'en' ? 'a key supplier' : 'un proveedor clave') : e.type.startsWith('customer') ? (lang === 'en' ? 'a large customer' : 'un cliente grande') : null), size: e.size, duration: e.day + away >= 365 ? 365 : away, share: e.share, amount: e.type === 'lawsuit' ? e.size * c.revenue_per_day : null };
    return ifIt(it, voice, lang, c.currency).trim();
  });
  return (lang === 'en' ? 'If ' : 'Si ') + said.join(lang === 'en' ? ' and, in the same year, ' : ' y, en el mismo año, ').replace(/credit line/g, lineName(r, 'en', false));
}

// ---- the parts of a letter that asks for money -----------------------------------------------------------------------------------------------------

interface About { r: ForLetters; plan: PlanOf | null; item: Item | null; lang: WriteLang; en: boolean; cash(x: number): string; set: SetOf | null; o: LetterOptions }
/** «My company» is what the page writes when nobody gave a name: in a letter that is a blank. */
const signedBy = (r: ForLetters, lang: WriteLang): string => (DESCRIBED.test(r.company.name.trim()) || !r.company.name.trim() ? (lang === 'en' ? '[name of your company]' : '[nombre de su empresa]') : r.company.name.trim());
/** «Overdraft» where it is called that. */
const lineName = (r: ForLetters, lang: WriteLang, one = true): string => (lang === 'es' ? `${one ? 'una ' : ''}línea de crédito` : r.company.currency === 'GBP' || ['GB', 'IE'].includes(r.context.country ?? '') ? `${one ? 'an ' : ''}overdraft` : `${one ? 'a ' : ''}credit line`);

// A figure that nobody gave is never told as a fact in a letter that somebody signs. One that is a guess itself goes as a blank; one that is worked out from a guess is told as an estimate, between brackets too, so that it is seen.
const unsaid = (r: ForLetters): Set<string> => new Set([...(r.guessed ?? []), ...(r.guessed ? (r.filled ?? []).filter((f) => f.assumption && f.value !== 0).map((f) => f.field) : [])]);
const isGuess = (r: ForLetters, ...paths: (string | RegExp)[]): boolean => { const all = unsaid(r); return paths.some((p) => (typeof p === 'string' ? all.has(p) : [...all].some((x) => p.test(x)))); };
const toConfirm = (text: string, lang: WriteLang): string => `[${text}, ${lang === 'en' ? 'to be confirmed' : 'por confirmar'}]`;
const how = (what: 'many' | 'much', lang: WriteLang): string => (lang === 'en' ? `[how ${what}]` : what === 'many' ? '[cuántos]' : '[cuánto]');
const at = (r: ForLetters, kind: 'customers' | 'suppliers' | 'loans', id: string): string => `${kind}.${(r.company[kind] as { id: string }[]).findIndex((x) => x.id === id)}`;
/** The guesses on which the test of the years rests, in the words of a letter: the ones of money first, four at most. */
const RESTS: [RegExp, string, string][] = [
  [/^revenue_per_day$/, 'what we sell', 'lo que vendemos'], [/^cash$/, 'the money in the bank', 'el dinero en el banco'], [/^payroll_month$/, 'the wages', 'los sueldos'], [/^rent_month$/, 'the rent', 'el alquiler'], [/^other_fixed_month$/, 'the other bills of the month', 'las otras cuentas del mes'], [/^owner_month$/, 'what the owner takes', 'lo que se lleva el dueño'],
  [/^suppliers\.\d+\.cost_rate$/, 'what we buy', 'lo que compramos'], [/^other_variable_rate$/, 'the other costs of each sale', 'los otros costos de cada venta'], [/^loans\.\d+\.(?:months_left|payment_month)$/, 'how long a loan still lasts', 'cuánto le queda a un préstamo'], [/^customers\.\d+\.pays_in_days$/, 'the days in which some customers pay', 'los días en que pagan algunos clientes'],
  [/^suppliers\.\d+\.paid_in_days$/, 'the days in which we pay some suppliers', 'los días en que pagamos a algunos proveedores'], [/^context\.equipment_year$/, 'the machines and vehicles bought in a year', 'las máquinas y los vehículos que se compran al año'], [/^season$/, 'which months are strong and which are slow', 'qué meses son fuertes y cuáles flojos'], [/^context\.(?:systems|key_person|premises)_share$/, 'how much of our sales depends on the computers, on one person or on the premises', 'cuánto de las ventas depende de los sistemas, de una persona o del local'],
];
function restsOn(r: ForLetters, lang: WriteLang): string {
  const all = RESTS.filter(([re]) => isGuess(r, re)).map(([, en, es]) => (lang === 'en' ? en : es)).slice(0, 4);
  return all.length === 0 ? '' : lang === 'en' ? ` That test counts on some estimates of ours, still to be confirmed: ${all.join('; ')}.` : ` Esa prueba cuenta con algunas estimaciones nuestras, todavía por confirmar: ${all.join('; ')}.`;
}
/** A bank would ask it: one customer that weighs over a quarter, when the owner said how much. */
function weighsMost({ r, lang, en }: About, told: string | null): string {
  const c = r.company, k = largest(c)[0], share = k ? k.share / total(c) : 0;
  return !k || share <= 0.25 || k.id === told || isGuess(r, `${at(r, 'customers', k.id)}.share`) ? '' : en ? ` Our largest customer is ${percent(share, lang)} of our sales.` : ` Nuestro cliente más grande hace el ${percent(share, lang, c.currency)} de nuestras ventas.`;
}
/** The interest of a loan is in these accounts only when its balance was given: otherwise the whole payment is still to be taken off. */
const beforeLoans = (c: Company, en: boolean): string => (c.loans.length === 0 ? '' : c.loans.every((l) => rateInside(l.payment_month, l.months_left, l.balance) !== null) ? (en ? ' and before paying back what we borrowed' : ' y antes de devolver lo que nos prestaron') : c.loans.length === 1 ? (en ? ' and before the payments of our loan' : ' y antes de las cuotas de nuestro préstamo') : en ? ' and before the payments of our loans' : ' y antes de las cuotas de nuestros préstamos');
const EARNS = [/^revenue_per_day$/, /^payroll_month$/, /^rent_month$/, /^other_fixed_month$/, /^owner_month$/, /^suppliers\.\d+\.cost_rate$/, /^other_variable_rate$/, /^context\.equipment_year$/];

/** What is good, first: who it is, what it sells and earns, what it has. A loss is said too. `told`: the customer whose weight the letter already says. */
function whoWeAre(about: About, own: boolean, told: string | null = null): string {
  const { r, lang, en } = about, cash = (x: number, ...from: (string | RegExp)[]) => (isGuess(r, ...from) ? toConfirm(about.cash(x), lang) : about.cash(x));
  const a = r.average?.accounts, c = r.company, y = r.years, tax = taxName(c.currency, lang), n = (x: number) => count(x, c.currency, lang), sales = a?.sales ?? c.revenue_per_day * 365, back = beforeLoans(c, en), earns = c.line.drawn > 0 ? [...EARNS, 'line.rate_year'] : EARNS, paid = y?.all_paid !== undefined ? Math.round((y.all_paid / y.n) * 100) : null;
  return [
    en ? `We are ${signedBy(r, lang)}${own ? ', and we have been with you for [how many] years' : ''}. We sell about ${cash(sales, 'revenue_per_day')} a year, without ${tax}${a ? (a.profit > 0 ? `, and in a normal year we earn about ${cash(a.profit, ...earns)} before tax${back}` : `, and in a normal year we lose about ${cash(-a.profit, ...earns)} before tax${back}`) : ''}. Today we have ${cash(c.cash, 'cash')} in the bank.${weighsMost(about, told)}`
      : `Somos ${signedBy(r, lang)}${own ? ' y trabajamos con ustedes desde hace [cuántos] años' : ''}. Vendemos unos ${cash(sales, 'revenue_per_day')} al año, sin ${tax}${a ? (a.profit > 0 ? `, y en un año normal ganamos unos ${cash(a.profit, ...earns)} antes de impuestos${back}` : `, y en un año normal perdemos unos ${cash(-a.profit, ...earns)} antes de impuestos${back}`) : ''}. Hoy tenemos ${cash(c.cash, 'cash')} en el banco.${weighsMost(about, told)}`,
    // with a hole in the normal year this count says nothing good, and the letter tells the hole itself
    y && !r.average?.hole ? (en ? `We have tested the company against ${n(y.n)} possible years: as it is today it gets through ${y.of_100} of every 100${paid !== null && paid < y.of_100 ? `, and in ${paid} it does not miss a single payment` : ''}.${restsOn(r, lang)}` : `Probamos la empresa con ${n(y.n)} años posibles: como está hoy supera ${y.of_100} de cada 100${paid !== null && paid < y.of_100 ? `, y en ${paid} no se atrasa en ningún pago` : ''}.${restsOn(r, lang)}`) : '',
  ].filter(Boolean).join(' ');
}
/** Every debt that we know, and what the figures leave out. */
function whatIsOwed({ r, lang, en, cash }: About, own: boolean, lineSaid = false): string {
  const sure = r.guessed === undefined, noLine = isGuess(r, 'line.limit') && r.company.line.limit === 0;      // nobody said that there is none: that is a guess too
  const { line, loans, currency } = r.company, all: string[] = [], tax = taxName(currency, lang), late = r.context.taxes_owed ?? 0;
  const drawn = isGuess(r, 'line.drawn') ? how('much', lang) : cash(line.drawn), some = line.drawn > 0 || isGuess(r, 'line.drawn');
  if (line.limit > 0 && !lineSaid) all.push(en ? `${lineName(r, lang)} of ${cash(line.limit)}${own ? '' : ' with another bank'}, ${some ? `with ${drawn} of it in use` : 'not in use today'}` : `una línea de crédito de ${cash(line.limit)}${own ? '' : ' con otro banco'}, ${some ? `de la que usamos ${drawn}` : 'que hoy no usamos'}`);
  if (noLine && !lineSaid) all.push(en ? '[say whether you have a credit line, and how much of it you use]' : '[diga si tiene una línea de crédito y cuánto usa]');
  for (const l of loans) { const p = at(r, 'loans', l.id), pays = isGuess(r, `${p}.payment_month`) ? how('much', lang) : cash(l.payment_month), left = isGuess(r, `${p}.months_left`) ? how('many', lang) : String(l.months_left); all.push(en ? `a loan of ${pays} a month, with ${left} months left` : `un préstamo de ${pays} al mes, al que le quedan ${left} meses`); }
  if (loans.length === 0 && !sure) all.push(en ? '[say whether you have any loan: what you pay a month, and for how long]' : '[diga si tiene algún préstamo: cuánto paga al mes y por cuánto tiempo]');
  if (late > 0) all.push(en ? `${cash(late)} of taxes that we have collected and not paid yet` : `${cash(late)} de impuestos ya cobrados y todavía sin pagar`);
  return (all.length > 0 ? (en ? `${lineSaid ? 'Besides that, today we have' : 'What we owe or have agreed today'}: ${all.join('; ')}.` : `${lineSaid ? 'Además de eso, hoy tenemos' : 'Lo que hoy debemos o tenemos acordado'}: ${all.join('; ')}.`) : lineSaid ? (en ? 'We have no other loans.' : 'No tenemos otros préstamos.') : en ? 'Today we have no loans and no credit line.' : 'Hoy no tenemos préstamos ni línea de crédito.')
    + (en ? ` These figures are without ${tax}, and the payments of ${tax} and of wage taxes are not counted in them.` : ` Estas cifras van sin ${tax}, y no cuentan los pagos de ${tax} ni los de impuestos sobre los sueldos.`);
}
/** How long a hole lasts, without a date: that year has not happened. */
function howLong(h: Hole, days: number | null, lang: WriteLang): string {
  const n = days ?? (h.recovers != null && h.from !== undefined ? h.recovers - h.from : null);
  // the days without money are often not in a row: the page counts them, and so does the letter
  if (n !== null && n < 300 && h.days !== undefined && h.days < 0.9 * n) { const span = n < 60 ? String(Math.round(n)) : `${lang === 'en' ? 'about' : 'unos'} ${Math.round(n / 30.4375)} ${lang === 'en' ? 'months' : 'meses'}`; return lang === 'en' ? `on ${h.days} ${h.days === 1 ? 'day' : 'days'} within ${span}` : `en ${h.days} ${h.days === 1 ? 'día' : 'días'} de un tramo de ${span}`; }
  return n === null || n >= 300 ? (lang === 'en' ? 'for the rest of that year' : 'el resto de ese año') : lasting(n, lang);
}
/** How strong it was the times that it came, with the same rule as the page (`came_text` of core): a customer that leaves is always as strong, because all of its sales go. Nothing, when it is not known. */
function strength({ came = 0 }: Year, hard: number | undefined, lang: WriteLang, n: (x: number) => string): string {
  if (hard === undefined) return '';
  const en = lang === 'en';
  return hard >= came ? (en ? ', always as strong as this' : ', siempre con la misma fuerza') : hard === 0 ? (en ? ', always weaker than this' : ', siempre con menos fuerza') : hard <= came / 10 ? (en ? ', almost always weaker than this' : ', casi siempre con menos fuerza') : en ? `, and as strong as this in ${n(hard)} of them` : `, y en ${n(hard)} de ellos con la misma fuerza`;
}
/** The large customer that a hard year is about. */
const bigOf = (r: ForLetters, y: Year) => eventsOf(r, y).map((e) => r.company.customers.find((k) => k.id === e.target && !k.crowd)).find((k) => k !== undefined);
/** The hard year: whom it hangs on, what would happen, how long and how deep, that it has not happened, and how often it came. */
function hardYear(a: About, y: Year, days: number | null): string {
  const { r, lang, en, cash, o } = a, c = r.company, events = eventsOf(r, y), big = bigOf(r, y), two = events.length > 1;
  const p = big ? at(r, 'customers', big.id) : '', share = big ? percent(big.share / total(c), lang, c.currency) : '', weight = isGuess(r, `${p}.share`) ? toConfirm(share, lang) : share, debt = big ? (isGuess(r, `${p}.share`, `${p}.pays_in_days`, 'revenue_per_day') ? toConfirm(cash(owes(c, big)), lang) : cash(owes(c, big))) : '';
  const weighs = big ? `${capital(roleOf(r, 'customer_lost', big.id, 'we', { lang })!)} ${en ? `is ${weight} of our sales` : `hace el ${weight} de nuestras ventas`}${owes(c, big) > 0 ? (en ? ` and usually owes us about ${debt}` : ` y suele debernos unos ${debt}`) : ''}.` : '';
  // so few times say that it is rare, and nothing of how strong it usually is
  const n = (x: number) => count(x, c.currency, lang), hard = y.came_as_hard ?? r.blows?.sets.find((s) => sameYear(s, y) && s.came === y.came)?.came_as_hard;      // the year of a plan does not carry it: its set does
  const often = y.came === undefined || !y.came_of ? '' : y.came < 10 ? (en ? `In our test ${two ? 'both came together' : 'it came'} in fewer than 10 of ${n(y.came_of)} years.` : `En nuestra prueba ${two ? 'las dos cosas pasaron juntas' : 'eso pasó'} en menos de 10 de ${n(y.came_of)} años.`)
    : en ? `In our test ${two ? 'both came' : 'it came'} in ${n(y.came)} of ${n(y.came_of)} years${strength(y, hard, lang, n)}.` : `En nuestra prueba ${two ? 'las dos cosas pasaron' : 'eso pasó'} en ${n(y.came)} de ${n(y.came_of)} años${strength(y, hard, lang, n)}.`, cuts = y.hole.waits ? (en ? ', even after cutting our own costs' : ', incluso después de recortar nuestros propios costos') : '';
  return [weighs, en ? `${ifAll(r, y, 'we', o, big ? big.id : null)}, we would be short of money ${howLong(y.hole, days, lang)}: up to ${cash(y.hole.deepest)}, tax included${cuts}. This has not happened.` : `${ifAll(r, y, 'we', o, big ? big.id : null)}, nos faltaría dinero ${howLong(y.hole, days, lang)}: hasta ${cash(y.hole.deepest)}, impuestos incluidos${cuts}. Esto no ha pasado.`, often].filter(Boolean).join(' ');
}
/** The hole of the normal year does come: there the time of the year is said, and only about when. */
function normalYear({ r, lang, en, cash }: About): string {
  const h = r.average!.hole!;
  return en ? `The reason is our normal year: our slow months leave us short from about ${around(h.from_date, lang)} to ${around(h.recovers_date ?? h.from_date, lang)}, up to ${cash(h.deepest)} on the worst day, tax included.` : `La razón es nuestro año normal: los meses flojos nos dejan sin dinero suficiente desde ${around(h.from_date, lang)} hasta ${around(h.recovers_date ?? h.from_date, lang)}, y el peor día faltan hasta ${cash(h.deepest)}, impuestos incluidos.`;
}
/** The large customers on credit, for who insures or advances their invoices: that one needs who, how much a year and how many days. */
function credits({ r, lang, en, cash }: About): string {
  const c = r.company, all = largest(c).filter((k) => k.share / total(c) >= 0.05 && k.pays_in_days >= 7), list = all.map((k) => { const p = at(r, 'customers', k.id), buys = cash((k.share / total(c)) * c.revenue_per_day * 365); return `${named(k.name, lang)}, ${isGuess(r, `${p}.share`, 'revenue_per_day') ? toConfirm(buys, lang) : buys}, ${isGuess(r, `${p}.pays_in_days`) ? how('many', lang) : Math.round(k.pays_in_days)} ${en ? 'days' : 'días'}`; }).join('; ');
  return all.length === 0 ? '' : en ? ` Our large customers on credit, with what they buy in a year and the days they take to pay: ${list}.` : ` Nuestros clientes grandes a crédito, con lo que compran al año y los días que tardan en pagar: ${list}.`;
}

// ---- the letters ---------------------------------------------------------------------------------------------------------------------------------------

const figure = (i: Item | null, re: RegExp): number | null => { const m = i ? re.exec(i.what) : null; return m ? Number(m[1]) : null; };
/** The supplier that sells the most, and what is bought from it: a blank when one line stands for several. */
function mainSupplier({ r, en, cash }: About) {
  const who = [...r.company.suppliers].sort((a, b) => b.cost_rate - a.cost_rate)[0], known = who !== undefined && r.company.suppliers.length > 1 && !GROUP.test(who.name) && !isGuess(r, `${at(r, 'suppliers', who.id)}.cost_rate`), buys = who ? who.cost_rate * r.company.revenue_per_day * 30.4375 : 0;
  return who && { who, buys, known, days: known && !isGuess(r, `${at(r, 'suppliers', who.id)}.paid_in_days`), month: known ? cash(buys) : en ? '[what you buy from them]' : '[lo que le compra a este proveedor]' };
}
type Written = { body: string[]; to?: string; bank?: boolean; warn?: string | null; title: string; tells?: Year } | null;
const ASK_LINE = { en: 'Could you tell us what it costs to have it and to use it, what you would ask as security, when you could cut it, and which papers you need?', es: '¿Nos podrían indicar cuánto cuesta tenerla y usarla, qué respaldo pedirían, cuándo podrían recortarla y qué papeles necesitan?' };
/** What the plan holds besides the credit, said by the company. */
const theRest = (plan: PlanOf, lang: WriteLang): string => { const all = plan.items.filter((i) => i.protection !== 'credit_line').map((i) => holds(i, lang)).filter((x) => x !== null).map((x) => ofOurs(x, lang)); return all.length === 0 ? '' : lang === 'en' ? ` and the other steps that we want to take (${all.join('; ')}),` : ` y las otras medidas que queremos tomar (${all.join('; ')}),`; };

/** From the first day without money, the days until this credit could be paid back: a day on which the money of that year pays it with no more of the line in use than today. null: there is none in the year, or it is not known, and then no letter promises it. */
function paidBack(r: ForLetters, hole: Hole, money: ArrayLike<number> | undefined, year: Year | null): number | null {
  // in a year in which the bank cuts the line, what it takes away is not in `money` any more: there, what is left is the company's own that much sooner
  const { limit, drawn } = r.company.line, cuts = year ? eventsOf(r, year).filter((e) => e.type === 'credit_cut') : [], today = (d: number) => Math.max(0, limit * (1 - Math.min(1, Math.max(0, ...cuts.filter((e) => e.day <= d).map((e) => e.size)))) - drawn);
  if (!money || hole.recovers == null || hole.from === undefined) return null;
  // `money` is what is in the bank and what is left of the line: it has to be the second, whole, before the first is of the company
  for (let d = hole.recovers; d < money.length; d++) if (money[d] >= today(d) - 1e-6) return d - hole.from;
  return null;
}

/** The length of a credit, that is counted from the day on which it is taken: never «the rest of the year», which is what lasting() says of a long blow. */
function span(days: number, lang: WriteLang): string {
  const en = lang === 'en', months = days >= 60, n = Math.max(1, Math.round(months ? days / 30.4375 : days));
  return months ? (en ? `about ${n} months` : `unos ${n} meses`) : en ? `${n} day${n === 1 ? '' : 's'}` : `${n} ${n === 1 ? 'día' : 'días'}`;
}
const WRITE: Record<LetterId, (a: About) => Written> = {
  bank_credit_line(a) {
    const { r, plan, item, lang, en, cash } = a, { limit: now, drawn } = r.company.line, uses = isGuess(r, 'line.drawn') ? how('much', lang) : cash(drawn), some = drawn > 0 || isGuess(r, 'line.drawn'), wanted = item?.amount ?? 0, y = plan?.closes;
    if (!(wanted > now) || !y) return null;
    const { lowest, owed, cash: left } = y.with_plan;
    return {
      title: 'To the bank, about a credit line', bank: true, tells: y, body: [
        whoWeAre(a, true, bigOf(r, y)?.id ?? null),
        now > 0 ? (en ? `Today we have ${lineName(r, lang)} of ${cash(now)} with you${some ? `, and we use ${uses} of it` : ''}. We would like to ask about raising it to ${cash(wanted)}, to have it agreed before we need it.` : `Hoy tenemos con ustedes una línea de crédito de ${cash(now)}${some ? `, de la que usamos ${uses}` : ''}. Queremos preguntar si sería posible subirla a ${cash(wanted)}, para dejarla acordada antes de necesitarla.`)
          : en ? `We would like to ask about ${lineName(r, lang)} of ${cash(wanted)}, to have it agreed before we need it.` : `Queremos preguntar por una línea de crédito de ${cash(wanted)}, para dejarla acordada antes de necesitarla.`,
        `${hardYear(a, y, null)} ${en ? `With ${cash(wanted)} agreed beforehand${theRest(plan!, lang)} every payment of that year would be made on its day, and on the worst one we would still have ${cash(lowest)} within reach. At the end of that year we would owe ${owed > 0 ? `${cash(owed)} on the line` : 'nothing on the line'}, with ${cash(Math.max(0, left))} in the bank.` : `Con ${cash(wanted)} acordados de antemano${theRest(plan!, lang)} ese año haríamos cada pago en su día, y el peor de todos todavía tendríamos ${cash(lowest)} a mano. Al final de ese año ${owed > 0 ? `deberíamos ${cash(owed)} de la línea` : 'no deberíamos nada de la línea'}, con ${cash(Math.max(0, left))} en el banco.`}`,
        whatIsOwed(a, true, now > 0), ASK_LINE[lang],
      ],
    };
  },
  bridge_bank(a) {
    const { r, lang, en, cash, set } = a, normal = !!r.average?.hole, b = (normal ? r.average!.bridge : set?.bridge) ?? null;
    if (!b || (b.ask && !b.ask.includes('bank') && !b.ask.includes('another-bank'))) return null;
    const cut = !!set && !normal && eventsOf(r, set).some((e) => e.type === 'credit_cut'), other = b.ask ? !b.ask.includes('bank') : cut, hole = normal ? r.average!.hole! : set!.hole, back = paidBack(r, hole, normal ? r.average!.money : set!.money, normal ? null : set!), long = back === null ? '' : ` ${en ? 'for' : 'durante'} ${span(back, lang)}`, ends = normal ? undefined : set!.ends, line = r.company.line.limit > 0 && ends && ends.owed > 0;
    // The amount covers every day of that year with the cuts of that year. A company that has the money and waits to cut would need more: the bank is told.
    const estimate = hole.waits ? (en ? 'The amount counts on us cutting our own costs as early as in that test, and it is our estimate, before your fees and interest.' : 'El monto cuenta con que recortemos nuestros propios costos tan pronto como en esa prueba, y es nuestra estimación, sin sus comisiones ni sus intereses.') : en ? 'The amount is our estimate, before your fees and interest.' : 'El monto es nuestra estimación, sin sus comisiones ni sus intereses.';
    return {
      title: other ? 'To another bank, about a bridge' : 'To the bank, about a bridge', bank: !other, warn: other ? (en ? 'Send this one to another bank, not to the one that gives you the credit line today: in this story that bank cuts it.' : 'Envíe esta a otro banco, no al que hoy le da la línea de crédito: en esta historia ese banco la corta.') : null,
      ...(normal ? {} : { tells: set! }), body: [
        whoWeAre(a, !other, normal ? null : bigOf(r, set!)?.id ?? null),
        normal ? (en ? `We would like to ask about a credit of ${cash(b.amount)}${long}, for the slow months of the year.` : `Queremos preguntar por un crédito de ${cash(b.amount)}${long}, para los meses flojos del año.`)
          : en ? `We would like to ask whether you could agree beforehand a credit of ${cash(b.amount)}${long}, to use only if it were ever needed.` : `Queremos preguntar si podrían acordar de antemano un crédito de ${cash(b.amount)}${long}, para usarlo solo si alguna vez hiciera falta.`,
        `${normal ? normalYear(a) : hardYear(a, set!, b.days)} ${back !== null ? (en ? `We could pay it back with money of our own ${span(back, lang)} after taking it, without using more of any credit line than today.` : `Podríamos devolverlo con dinero propio ${span(back, lang)} después de tomarlo, sin usar más línea de crédito que hoy.`)
          : (en ? `After that time we could pay our bills again, but not pay this credit back with money of our own before the end of that year${line ? `, when we would owe ${cash(ends!.owed)} on our ${lineName(r, lang, false)}, with ${cash(Math.max(0, ends!.cash))} in the bank` : ''}. We would need [how long you would need] to pay it back.` : `Pasado ese tiempo podríamos volver a pagar nuestras cuentas, pero no devolver este crédito con dinero propio antes del final de ese año${line ? `, cuando deberíamos ${cash(ends!.owed)} de la línea de crédito, con ${cash(Math.max(0, ends!.cash))} en el banco` : ''}. Para devolverlo necesitaríamos [cuánto tiempo necesitaría].`)} ${estimate}`,
        whatIsOwed(a, !other), en ? 'Could you tell us whether you would agree it, what it costs to have it ready and to use it, what you would ask as security, and which papers you need?' : '¿Nos podrían indicar si lo acordarían, cuánto cuesta tenerlo listo y usarlo, qué respaldo pedirían y qué papeles necesitan?',
      ],
    };
  },
  invoice_finance(a) {
    const { en } = a;
    return {
      title: 'To an invoice finance company', body: [
        whoWeAre(a, false), (en ? 'We would like to ask about having part of our invoices paid in advance.' : 'Queremos preguntar por el anticipo de una parte de nuestras facturas.') + credits(a), whatIsOwed(a, false),
        en ? 'Could you tell us what part of each invoice you advance, the yearly cost with everything included, whether you would take one customer alone, and who bears the loss if a customer does not pay?' : '¿Nos podrían indicar qué parte de cada factura anticipan, cuánto cuesta al año con todo incluido, si tomarían a un solo cliente y quién asume la pérdida si un cliente no paga?',
      ],
    };
  },
  customer_on_time({ r, plan, en }) {
    const who = largest(r.company)[0];
    // with a discount in the plan, the letter to that customer is the one of the discount
    if (!who || !(who.pays_in_days > 35) || plan?.items.some((i) => i.protection === 'faster_collection')) return null;
    const days = isGuess(r, `${at(r, 'customers', who.id)}.pays_in_days`) ? how('many', en ? 'en' : 'es') : Math.round(who.pays_in_days);
    return {
      title: 'To your largest customer, about paying sooner', to: who.name, body: [
        en ? `Thank you for working with us. Today you pay our invoices in about ${days} days, and we pay the wages of that work long before.` : `Gracias por trabajar con nosotros. Hoy ustedes pagan nuestras facturas a unos ${days} días, y nosotros pagamos los sueldos de ese trabajo mucho antes.`,
        en ? 'We would like to ask you for one of these two things in the next orders: to pay at 30 days, or to pay [a half] on delivery and the rest as until now. Which one would be easier for you?' : 'Queremos pedirles una de estas dos cosas para los próximos pedidos: pagar a 30 días, o pagar [la mitad] a la entrega y el resto como hasta ahora. ¿Cuál les resultaría más fácil?',
        en ? 'If another way is better for you, we would be glad to hear it.' : 'Si les conviene otra forma, con gusto la escuchamos.',
      ],
    };
  },
  customer_shorter_terms({ r, item, lang, en }) {
    const within = figure(item, /in (\d+) days/), off = figure(item, /^(\d+)% off/), who = largest(r.company).find((k) => k.pays_in_days > Math.max(12, within ?? 10));
    if (!within || !off || !who) return null;
    const days = isGuess(r, `${at(r, 'customers', who.id)}.pays_in_days`) ? how('many', lang) : Math.round(who.pays_in_days);
    return {
      title: 'To the customer, about paying sooner', to: who.name, body: [
        en ? `Thank you for working with us. Today you pay our invoices in about ${days} days.` : `Gracias por trabajar con nosotros. Hoy ustedes pagan nuestras facturas a unos ${days} días.`,
        en ? `Would ${within} days be possible for the next orders? We could take ${percent(off / 100, lang)} off each invoice paid within that time.` : `¿Serían posibles ${within} días para los próximos pedidos? Podríamos descontar un ${percent(off / 100, lang, r.company.currency)} de cada factura que se pague en ese plazo.`,
        en ? 'If another way is better for you, we would be glad to hear it.' : 'Si les conviene otra forma, con gusto la escuchamos.',
      ],
    };
  },
  bridge_customer({ r, en, cash, set }) {
    const b = r.average?.hole ? null : set?.bridge, late = set ? eventsOf(r, set).find((e) => e.type === 'customer_late') : undefined, who = r.company.customers.find((k) => k.id === late?.target && !k.crowd);
    if (!b || !who || (b.ask ? !b.ask.includes('customer') : owes(r.company, who) < b.amount)) return null;
    return {
      title: 'To the customer that owes, about a bridge', to: who.name, warn: en ? 'Think twice before you send this one: it tells your customer that you depend on its payments. It may be better to say it in person.' : 'Piénselo dos veces antes de enviar esta: le dice a su cliente que usted depende de sus pagos. Quizá sea mejor decírselo en persona.',
      body: [
        en ? 'Thank you for working with us. We are going over how our company would get through a hard year, and we would like to ask you something now, while nobody needs it.' : 'Gracias por trabajar con nosotros. Estamos revisando cómo pasaría nuestra empresa un año difícil y queremos preguntarles algo ahora, cuando nadie lo necesita.',
        en ? `If your payments ever had to wait, could part of what is already invoiced, up to ${cash(b.amount)}, still be paid on its usual date? It would not be an extra cost for you: it would be taken off those same invoices.` : `Si algún día sus pagos tuvieran que esperar, ¿podría pagarse en su fecha de siempre una parte de lo ya facturado, hasta ${cash(b.amount)}? No sería un costo más para ustedes: se descontaría de esas mismas facturas.`,
        en ? 'It is a simulation, and it says nothing about you.' : 'Es una simulación y no dice nada de ustedes.',
      ],
    };
  },
  supplier_longer_terms(a) {
    const { item, en } = a, s = mainSupplier(a), more = figure(item, /pay (\d+) days later/);
    if (!s || !more) return null;
    const now = s.days ? Math.round(s.who.paid_in_days) : null, days = now === null ? (en ? '[how many]' : '[cuántos]') : String(now), wanted = now === null ? days : String(now + more);
    return {
      title: 'To the supplier, about more time to pay', to: s.who.name, body: [
        en ? `We buy about ${s.month} a month from you${now === null || now > 0 ? `, and today we pay in ${days} days` : ''}. We would like to ask whether we could have more time to pay${now === null || now >= 0 ? `: would ${wanted} days be possible?` : '.'}` : `Les compramos cerca de ${s.month} al mes${now === null || now > 0 ? ` y hoy pagamos a ${days} días` : ''}. Queremos preguntar si podríamos tener más tiempo para pagar${now === null || now >= 0 ? `: ¿serían posibles ${wanted} días?` : '.'}`,
        en ? 'In return we can offer you [what you can offer: for example, to buy from you for the next twelve months].' : 'A cambio podemos ofrecerles [lo que usted pueda ofrecer: por ejemplo, comprarles durante los próximos doce meses].',
        en ? 'Please tell us whether this is possible, or what would make it possible.' : 'Cuéntennos, por favor, si es posible o qué lo haría posible.',
      ],
    };
  },
  bridge_supplier(a) {
    const { r, lang, en, cash, set } = a, normal = !!r.average?.hole, b = normal ? r.average!.bridge : set?.bridge, events = set && !normal ? eventsOf(r, set) : [], s = mainSupplier(a);
    const back = b ? paidBack(r, normal ? r.average!.hole! : set!.hole, normal ? r.average!.money : set!.money, normal ? null : set!) : null, backIn = back === null ? (en ? 'for [how long you would need]' : 'durante [cuánto tiempo necesitaría]') : `${en ? 'for' : 'durante'} ${span(back, lang)}`;
    const stops = events.some((e) => ['premises_stop', 'cyberattack', 'channel_closed', 'key_person', 'supplier_fails'].includes(e.type));
    // of a supplier that stands for several, nobody knows whether it sells enough for the bridge
    if (!b || !s?.known || (b.ask ? !b.ask.includes('supplier') : stops) || events.some((e) => e.target === s.who.id) || (s.buys / 30.4375) * b.days < b.amount) return null;
    return {
      title: 'To the supplier, about a bridge', to: s.who.name, warn: en ? 'Think twice before you send this one: it tells your supplier that you may be short of money for some weeks.' : 'Piénselo dos veces antes de enviar esta: le dice a su proveedor que a usted le puede faltar dinero durante unas semanas.',
      body: [
        en ? `We buy about ${s.month} a month from you, and we would like to ask you something now, before we need it.` : `Les compramos cerca de ${s.month} al mes y queremos preguntarles algo ahora, antes de necesitarlo.`,
        normal ? (en ? `Our slow months go from about ${around(b.from_date, lang)} to ${around(b.to_date, lang)}. Could we pay you later in that time, up to ${cash(b.amount)}?` : `Nuestros meses flojos van desde ${around(b.from_date, lang)} hasta ${around(b.to_date, lang)}. ¿Podríamos pagarles más tarde en ese tiempo, hasta ${cash(b.amount)}?`)
          : en ? `If a hard year came, could we pay you later for a while: up to ${cash(b.amount)}, ${backIn} at most? This has not happened.` : `Si llegara un año difícil, ¿podríamos pagarles más tarde por un tiempo: hasta ${cash(b.amount)}, ${backIn} como máximo? Esto no ha pasado.`,
        en ? 'Please tell us whether this is possible, up to what amount, and what it would cost.' : 'Cuéntennos, por favor, si es posible, hasta qué monto y cuánto costaría.',
      ],
    };
  },
  second_supplier({ r, lang, en }) {
    const who = [...r.company.suppliers].sort((a, b) => b.stops_share - a.stops_share)[0], said = who ? r.context.buys?.[who.id] : undefined, what = said ? bought(said, lang) : en ? '[what you buy]' : '[lo que compra]';
    return !who ? null : {
      title: 'To a second supplier', body: [
        en ? `We are looking for a second supplier, so that we do not depend on only one. What we buy is this: ${what}, about [how much] a month.` : `Buscamos un segundo proveedor para no depender de uno solo. Lo que compramos es esto: ${what}, cerca de [cuánto] al mes.`,
        en ? 'Could you tell us your prices, the smallest order you accept, your payment terms, and how soon you could deliver if we needed it at short notice?' : '¿Nos podrían indicar sus precios, el pedido mínimo, sus condiciones de pago y en cuánto tiempo podrían entregar si lo necesitáramos con urgencia?',
      ],
    };
  },
  insurance_quote(a) {
    const { r, item, lang, en, cash } = a, kind = item?.protection as keyof typeof COVER | undefined, c = r.company;
    if (!kind || !Object.hasOwn(COVER, kind)) return null;
    const income = Math.max(0, 1 - c.other_variable_rate - c.suppliers.reduce((t, s) => t + s.cost_rate, 0)) * c.revenue_per_day * 365, owed = c.customers.reduce((t, k) => t + (k.pays_in_days >= 7 ? owes(c, k) : 0), 0);
    const amount = kind === 'credit_insurance' ? owed : kind === 'business_interruption' ? income * ([0.5, 0.8, 1][(item?.level ?? 1) - 1] ?? 1) : 0, w = COVER[kind];
    const sells = isGuess(r, 'revenue_per_day') ? toConfirm(cash(c.revenue_per_day * 30.4375), lang) : cash(c.revenue_per_day * 30.4375), sum = (kind === 'credit_insurance' ? isGuess(r, 'revenue_per_day', /^customers\.\d+\.pays_in_days$/) : isGuess(r, 'revenue_per_day', 'other_variable_rate', /^suppliers\.\d+\.cost_rate$/)) ? toConfirm(cash(amount), lang) : cash(amount);
    return {
      title: w.title, body: [
        `${en ? 'We would like to ask for a quote for insurance. What we would like to cover is this:' : 'Queremos pedir una cotización de seguro. Lo que nos gustaría cubrir es esto:'} ${w[lang][0]}.${amount > 0 ? (en ? ` The amount to be insured is about ${sum}.` : ` El monto por asegurar es de unos ${sum}.`) : ''} ${en ? `We sell about ${sells} a month.` : `Vendemos cerca de ${sells} al mes.`}${kind === 'credit_insurance' ? credits(a) : ''}`,
        en ? 'In the last [how many] years we have had these losses or claims: [none, or which].' : 'En los últimos [cuántos] años tuvimos estas pérdidas o reclamaciones: [ninguna, o cuáles].', w[lang][1],
      ],
    };
  },
  landlord_terms({ r, lang, en, cash }) {
    if (!(r.company.rent_month > 0)) return null;
    const rent = isGuess(r, 'rent_month') ? how('much', lang) : cash(r.company.rent_month);
    return {
      title: 'To the landlord', body: [
        en ? `We have rented [the address] from you for [how many] years, and today we pay ${rent} a month. We would like to talk about what would happen if it could not be used, and to have it in writing before anything happens.` : `Alquilamos [la dirección] desde hace [cuántos] años y hoy pagamos ${rent} al mes. Queremos hablar de qué pasaría si el local no se pudiera usar y dejarlo por escrito antes de que ocurra algo.`,
        en ? 'Would you consider that the rent stops while the premises cannot be used, and that in a serious fall of sales part of it can be moved to later months?' : '¿Considerarían que el alquiler se detenga mientras el local no se pueda usar y que, si las ventas bajan mucho, una parte pase a los meses siguientes?',
      ],
    };
  },
};
const COVER = {
  credit_insurance: { title: 'To an insurer, about unpaid invoices', en: ['what our customers owe us, in case they do not pay', 'Could you tell us the yearly price for all our customers and for the largest one alone, what is left out, the part of each loss that stays with us, how long we would wait for a payment, and in which cases you could withdraw the cover?'], es: ['lo que nos deben nuestros clientes, por si no pagan', '¿Nos podrían indicar el precio al año para todos nuestros clientes y para el más grande solo, qué queda por fuera, qué parte de cada pérdida queda a nuestro cargo, cuánto se espera un pago y en qué casos podrían retirar la cobertura?'] },
  business_interruption: { title: 'To an insurer, about days closed', en: ['the income we would lose while the premises cannot be used', 'Could you tell us the yearly price, how many days pass before it pays, for how many months it pays, what is left out, and what we would have to prove?'], es: ['los ingresos que perderíamos mientras no se pueda usar el local', '¿Nos podrían indicar el precio al año, cuántos días pasan antes de que pague, durante cuántos meses paga, qué queda por fuera y qué tendríamos que demostrar?'] },
  cyber_cover: { title: 'To an insurer, about a cyberattack', en: ['the cost of a cyberattack and of the days it stops us', 'Could you tell us the yearly price, whether it pays the recovery and also the income lost, what you ask us to have in place, and what is left out?'], es: ['el costo de un ataque informático y de los días que nos detenga', '¿Nos podrían indicar el precio al año, si paga la recuperación y también los ingresos perdidos, qué nos piden tener instalado y qué queda por fuera?'] },
  liability_insurance: { title: 'To an insurer, about claims', en: ['claims that other people may bring against us', 'Could you tell us the yearly price for different limits, what is left out, and the part of each claim that stays with us?'], es: ['las reclamaciones que otras personas puedan hacernos', '¿Nos podrían indicar el precio al año para distintos límites, qué queda por fuera y qué parte de cada reclamación queda a nuestro cargo?'] },
} satisfies Record<string, { title: string; en: string[]; es: string[] }>;

// ---- around a letter -------------------------------------------------------------------------------------------------------------------------------------

const CHECK = { en: 'Check that everything is true, and fill in the blanks, before you sign it.', es: 'Revise que todo sea cierto, y llene los espacios, antes de firmarla.' }, FALSE = { en: ' Something untrue in a letter that asks for credit or insurance can have serious consequences.', es: ' Un dato falso en una carta que pide crédito o seguro puede tener consecuencias graves.' };
const LENDERS: LetterId[] = ['bank_credit_line', 'bridge_bank', 'invoice_finance'], ACCOUNTANT = { en: 'Show it to your accountant first.', es: 'Muéstresela antes a su contador.' };
const reviews = (line: string, lang: WriteLang) => (lang === 'en' ? `Your bank can also use this letter to review the ${line} that you have.` : `Su banco también puede usar esta carta para revisar la ${line} que usted tiene.`);
/** A language stays here until somebody who speaks it, and works with companies, has read its letters. */
const UNREAD: Record<WriteLang, string | null> = { en: null, es: 'Borrador: ninguna persona que hable español la ha revisado todavía.' };
const LETTER_OF: Record<string, (level: number) => LetterId> = {
  credit_line: () => 'bank_credit_line', faster_collection: (level) => (level > 1 ? 'invoice_finance' : 'customer_shorter_terms'), supplier_terms: () => 'supplier_longer_terms', second_supplier: () => 'second_supplier',
  credit_insurance: () => 'insurance_quote', business_interruption: () => 'insurance_quote', cyber_cover: () => 'insurance_quote', liability_insurance: () => 'insurance_quote', variable_costs: () => 'landlord_terms',
};
const mainSet = (r: ForLetters): SetOf | null => (r.blows?.main != null ? r.blows.sets[r.blows.main] ?? null : null);
const planAt = (r: ForLetters, plan: number | null): PlanOf | null => (plan ? r.plans?.plans[plan] ?? null : null);
const sameYear = (x: Year, y: Year | null) => !!y && x.events.length === y.events.length && x.events.every((e) => y.events.some((f) => f.blow === e.blow));

/** Every letter that this result has something true to ask with: the ones of the plan on the screen (position in plans.plans, 0 or null = none), the one to the
 *  largest customer when it pays late, and the ones of the bridge. Nobody gets two: with a letter of the plan to the bank, to a supplier or to a customer there is none about a bridge. */
export function lettersFor(r: ForLetters, plan: number | null, o: LetterOptions = {}): Letter[] {
  const lang = o.lang ?? 'en', en = lang === 'en', at = planAt(r, plan), set = mainSet(r), cash = (x: number) => money(x, r.company.currency, lang), out: Letter[] = [], written = new Set<string>();
  const wanted: [LetterId, Item | null][] = [...(at?.items ?? []).flatMap((i): [LetterId, Item][] => (Object.hasOwn(LETTER_OF, i.protection) ? [[LETTER_OF[i.protection](i.level), i]] : [])), ['customer_on_time', null], ['bridge_bank', null], ['bridge_supplier', null], ['bridge_customer', null]];
  for (const [task, item] of wanted) {
    const w = WRITE[task]({ r, plan: at, item, lang, en, cash, set, o });
    const whom = w && (w.bank ? 'bank' : w.to);
    if (!w || (whom && written.has(whom))) continue;
    if (whom) written.add(whom);
    const to = isName(w.to) ? (en ? `Dear ${w.to},` : `Estimados señores de ${w.to}:`) : w.to !== undefined ? (en ? 'Dear [name],' : 'Estimados señores de [nombre]:') : w.bank ? (en ? 'Dear [name of your contact at the bank],' : 'Estimados señores de [nombre del banco]:') : en ? 'Dear Sir or Madam,' : 'Estimados señores:';
    const signed = signedBy(r, lang), lends = LENDERS.includes(task);
    const text = [en ? '[date]' : '[fecha]', to, ...w.body.filter(Boolean), en ? `Kind regards,\n[your name and position]\n${signed}\n[telephone] · [company number]` : `Cordialmente,\n[su nombre y cargo]\n${signed}\n[teléfono] · [número fiscal de la empresa]`].join('\n\n');
    const warn = [w.warn, w.bank && r.company.line.limit > 0 ? reviews(lineName(r, lang, false), lang) : null, lends ? ACCOUNTANT[lang] : null].filter(Boolean).join(' ') || null;
    const names = w.tells && !sameYear(w.tells, set) ? and(eventsOf(r, w.tells).map((e) => nameOfBlow(e, roleOf(r, e.type, e.target, 'you', o), lang)), lang) : null;
    out.push({
      task, title: w.title, text, check: CHECK[lang] + (lends || task === 'insurance_quote' ? FALSE[lang] : ''), warn, draft: UNREAD[lang],
      story: names && (en ? `This letter tells another hard year than the one of the page: ${names}. It is one that this amount closes, with every payment made on its day.` : `Esta carta cuenta otro año difícil que el de la página: ${names}. Es uno que este monto resuelve, con cada pago hecho en su día.`),
    });
  }
  return out;
}
/** The letter that this plan would need and that is not written, and why: what it would say is not so. */
export function notWritten(r: ForLetters, plan: number | null, o: LetterOptions = {}): NotWritten[] {
  const at = planAt(r, plan), en = (o.lang ?? 'en') === 'en';
  if (!at || !at.items.some((i) => i.protection === 'credit_line') || at.closes !== null) return [];
  const h = r.average?.hole, bridge = !!r.average?.bridge, why = h
    ? en ? `There is no letter for this credit: your normal year is already short of money, and a larger credit line delays that and does not solve it.${bridge ? ' The letter to use is the one about a bridge, for the slow months.' : ''}` : `No hay carta para este crédito: a su año normal ya le falta dinero, y una línea más grande lo aplaza y no lo resuelve.${bridge ? ' La carta que sirve es la del crédito puente, para los meses flojos.' : ''}`
    : r.plans?.final === false ? (en ? 'The letter for this credit is not ready: we are still trying every pair of blows on every date.' : 'La carta para este crédito no está lista: todavía estamos probando cada par de golpes en cada fecha.')
      : en ? 'There is no letter for this credit: we did not find a hard year that comes often enough and that this credit closes with every payment made on its day, on every date that we tried. A letter that asked for it would tell your bank what is not so.' : 'No hay carta para este crédito: no encontramos un año difícil que ocurra con suficiente frecuencia y que este crédito resuelva con cada pago hecho en su día, en todas las fechas que probamos. Una carta que lo pidiera le diría a su banco algo que no es cierto.';
  return [{ task: 'bank_credit_line', title: 'To the bank, about a credit line', why }];
}

/** One free thing to do on Monday under each fear. */
const MONDAY: Record<EventType, Record<WriteLang, string>> = {
  customer_lost: { en: 'Call your next three customers and ask what else they would buy from you.', es: 'Llame a los tres clientes que siguen y pregunte qué más le comprarían.' }, customer_late: { en: 'Send your largest customer the letter that asks for payment at 30 days, or a part on delivery.', es: 'Envíe a su cliente más grande la carta que pide pagar a 30 días, o una parte a la entrega.' },
  demand_fall: { en: 'Write down which costs you could stop in a month with fewer sales, and how soon each one stops.', es: 'Escriba qué gastos podría detener en un mes con menos ventas, y en cuánto tiempo se detiene cada uno.' }, supplier_fails: { en: 'Ask another supplier for a price and a delivery time, without buying yet.', es: 'Pida precio y tiempo de entrega a otro proveedor, sin comprar todavía.' },
  input_price: { en: 'Ask your main supplier until when it can keep the price of today.', es: 'Pregunte a su proveedor principal hasta cuándo puede mantener el precio de hoy.' }, cyberattack: { en: 'Restore one important file from your backup, and turn on two-step login for the bank and the email.', es: 'Recupere un archivo importante desde su copia de seguridad y active la clave en dos pasos del banco y del correo.' },
  key_person: { en: 'Ask the person that you most depend on to write down how the tasks are done that nobody else can do.', es: 'Pida a la persona de la que más depende que escriba cómo se hacen las tareas que nadie más sabe hacer.' }, credit_cut: { en: 'Ask your bank when it reviews your credit line and how much notice it gives.', es: 'Pregunte a su banco cuándo revisa su línea de crédito y con cuánto tiempo avisa.' },
  rates_up: { en: 'Look up which of your loans can change its rate, and when.', es: 'Mire cuál de sus préstamos puede cambiar de tasa, y cuándo.' }, premises_stop: { en: 'Ask two businesses near you whether you could work in their place for a week.', es: 'Pregunte a dos negocios cercanos si podría trabajar en su local durante una semana.' },
  lawsuit: { en: 'Read what your policy pays if a customer is hurt, and what it leaves out.', es: 'Lea qué paga su póliza si un cliente se lastima, y qué deja por fuera.' }, channel_closed: { en: 'Write down how your customers would find you if that platform closed your account.', es: 'Escriba cómo lo encontrarían sus clientes si esa plataforma cerrara su cuenta.' },
  staff_cost: { en: 'Work out what one hour of work costs you today, with its taxes.', es: 'Calcule cuánto le cuesta hoy una hora de trabajo, con sus impuestos.' }, currency: { en: 'Ask your supplier abroad whether it would invoice you in your own currency.', es: 'Pregunte a su proveedor del exterior si le facturaría en la moneda de usted.' },
};
export const onMonday = (type: EventType, lang: WriteLang = 'en'): string => MONDAY[type][lang];
/** What each supplier sells, by its id in the Company: the page puts it in `context.buys`, and the letter to a second supplier says it. */
export function buysOf(draft: Draft, company: { suppliers: { id: string; name: string }[] }): Record<string, string> {
  return Object.fromEntries(company.suppliers.flatMap((s) => { const what = draft.suppliers.find((d) => d.name === s.name)?.what; return what ? [[s.id, what]] : []; }));
}

// ---- the summary for the owner --------------------------------------------------------------------------------------------------------------------

export const NOTE: Record<WriteLang, string> = {
  en: 'This is a simulation, not a forecast and not financial advice. Discuss it with your bank, your broker or your accountant. You decide.',
  es: 'Es una simulación: no dice lo que va a pasar ni es asesoría financiera. Háblelo con su banco, su corredor de seguros o su contador. Usted decide.',
};
/** Whether «most» is true of what is still owed: in more than half of the years that the plan saves. */
const mostly = (p: PlanOf): boolean => p.credit?.usually ?? (p.credit?.owed_years === undefined || !p.back || p.credit.owed_years * 2 > p.back);
/** The hole in dates, for the owner: «the first payment that you could not make in full would be on 1 March, with £9,000 missing». `sure`: in a normal year it is not «would». */
function shortOf(r: ForLetters, hole: Hole, lang: WriteLang, sure: boolean): string[] {
  const cash = (x: number) => money(x, r.company.currency, lang), day = (d: string) => dateIn(d, lang), first = hole.dates?.first_short ?? { date: hole.from_date, missing: 0 }, worst = hole.dates?.worst ?? null, deep = worst?.missing ?? hole.deepest, same = worst !== null && worst.date === first.date, some = first.missing > 0 && !same;
  // A first shortfall of a few hundred beside a hole of many thousands says nothing: then only since when, and the worst day. Back on its feet when the year ends is said as that.
  const slight = some && first.missing < 0.1 * deep, atLast = hole.recovers_date !== null && (hole.recovers ?? 0) >= 350, on = worst ? (lang === 'en' ? `, ${day(worst.date)},` : `, el ${day(worst.date)},`) : '';
  if (lang === 'en') {
    const is = sure ? 'is' : 'would be', out = [slight ? `you ${sure ? 'are' : 'would be'} short of money from ${day(first.date)}, and on the worst day${on} about ${cash(deep)} ${is} missing, tax included` : `the first payment that you ${sure ? 'cannot' : 'could not'} make in full ${is} on ${day(first.date)}${same ? `, with ${cash(deep)} missing, tax included` : some ? `, with ${cash(first.missing)} missing` : ''}`];
    if (!slight && !same) out.push(`On the worst day${on} about ${cash(deep)} ${is} missing, tax included`);
    out.push(atLast ? `Only in the last days of the year ${sure ? 'do' : 'would'} you have money of your own again` : hole.recovers_date ? `From ${day(hole.recovers_date)} you ${sure ? 'have' : 'would have'} money of your own again` : `You ${sure ? 'do' : 'would'} not recover before the end of the year`);
    return out;
  }
  const lack = sure ? 'faltan' : 'faltarían', out = [slight ? `le ${sure ? 'falta' : 'faltaría'} dinero desde el ${day(first.date)}, y el peor día${on} ${lack} unos ${cash(deep)}, impuestos incluidos` : `el primer pago que no ${sure ? 'puede' : 'podría'} hacer completo ${sure ? 'es' : 'sería'} el ${day(first.date)}${same ? `, y ${lack} ${cash(deep)}, impuestos incluidos` : some ? `, y ${lack} ${cash(first.missing)}` : ''}`];
  if (!slight && !same) out.push(`El peor día${on} ${lack} unos ${cash(deep)}, impuestos incluidos`);
  out.push(atLast ? `Solo en los últimos días del año ${sure ? 'vuelve' : 'volvería'} a tener dinero propio` : hole.recovers_date ? `Desde el ${day(hole.recovers_date)} ${sure ? 'vuelve' : 'volvería'} a tener dinero propio` : `No se ${sure ? 'recupera' : 'recuperaría'} antes de fin de año`);
  return out;
}
/** What the owner should read first, in dates and money: how it stands today by both counts, the first cause, the hard year, the plan with its debt first, and where to start. */
export function summaryFor(r: ForLetters, plan: number | null, o: LetterOptions = {}): { text: string; note: string; draft: string | null } {
  const lang = o.lang ?? 'en', en = lang === 'en', cash = (x: number) => money(x, r.company.currency, lang), many = (x: number) => count(x, r.company.currency, lang), out: (string | null)[] = [], a = r.average, at = planAt(r, plan), set = mainSet(r), y = r.years;
  if (y) {
    // two counts, always together: never ten days in a row without money, and not one payment missed
    const paid = y.all_paid !== undefined ? Math.round((y.all_paid / y.n) * 100) : null;
    out.push(en ? `As it is today, your company gets through ${y.of_100} of 100 simulated years${paid === null ? '' : paid < y.of_100 ? `, and in ${paid} it does not miss a single payment. In the others that it gets through it misses some, never for ten days in a row` : ' without missing a payment'}.` : `Como está hoy, su empresa supera ${y.of_100} de cada 100 años simulados${paid === null ? '' : paid < y.of_100 ? `, y en ${paid} no se atrasa en ningún pago. En los demás que supera le falta para alguno, nunca diez días seguidos` : ' sin atrasarse en ningún pago'}.`);
  }
  if (a?.hole) {
    const [first, ...rest] = shortOf(r, a.hole, lang, true);
    out.push([en ? 'Its normal year already has a hole of its own, without any blow.' : 'Su año normal ya tiene un hueco propio, sin ningún golpe.', capital(first) + '.', ...rest.map((x) => x + '.'), a.repair && a.repair.gap_month > 0 ? (en ? `Every month about ${cash(a.repair.gap_month)} more goes out than comes in.` : `Cada mes salen unos ${cash(a.repair.gap_month)} más de los que entran.`) : '', en ? 'Talk about it with your accountant this week.' : 'Háblelo esta semana con su contador.'].filter(Boolean).join(' '));
  }
  const behind = (r.why?.behind ?? []).filter((x) => x.share >= 0.05 && !(x.blow === null && r.why!.own)).sort((x, z) => z.share - x.share).slice(0, 2).map((x) => {
    const b = x.blow === null ? null : r.library[x.blow], name = b ? nameOfBlow(b, roleOf(r, b.type, b.target, 'you', o), lang) : en ? 'weak sales, without any blow' : 'las ventas flojas, sin ningún golpe';
    return { name, share: percent(x.share, lang, r.company.currency) };
  });
  if (behind.length > 0 && !a?.hole) out.push(en ? `What is most often behind the years in which it runs out of cash is ${behind[0].name}: ${behind[0].share} of them.${behind[1] ? ` After that comes ${behind[1].name}: ${behind[1].share}.` : ''}` : `La causa que más se repite en los años en que se queda sin caja: ${behind[0].name} (${behind[0].share} de ellos).${behind[1] ? ` La segunda: ${behind[1].name} (${behind[1].share}).` : ''}`);
  if (set && !a?.hole) {
    const [first, ...rest] = shortOf(r, set.hole, lang, false), b = set.bridge, w = set.hole.waits;
    out.push([`${en ? 'A hard year:' : 'Un año difícil:'} ${ifAll(r, set, 'you', o).replace(/^./, (x) => x.toLowerCase())}, ${first}.`, ...rest.map((x) => x + '.'),
      b ? (en ? `A bridge of about ${cash(b.amount)} from ${dateIn(b.from_date, lang)} to ${dateIn(b.to_date, lang)}, before fees and interest, would close that hole: ask for it before you need it.` : `Un crédito puente de unos ${cash(b.amount)}, del ${dateIn(b.from_date, lang)} al ${dateIn(b.to_date, lang)}, sin contar comisiones ni intereses, cerraría ese hueco: pídalo antes de necesitarlo.`) : '',
      w && w.tax_owed > 0 ? (en ? `${cash(w.tax_owed)} of tax would have waited: pay it first, as soon as there is money again.` : `Habrían quedado esperando ${cash(w.tax_owed)} de impuestos: páguelos primero, en cuanto vuelva a haber dinero.`) : ''].filter(Boolean).join(' '));
  }
  if (at && at.items.length > 0) {
    const all = at.items.map((i) => holds(i, lang)).filter((x) => x !== null), c = at.credit?.more ? at.credit : null, usual = mostly(at);
    out.push([
      `${en ? 'The plan:' : 'El plan:'} ${all.join('; ')}.`,
      // the decision is the debt; what it costs to have it comes after
      c ? (en ? `It means ${cash(c.more)} more credit, if your bank says yes.${c.owed > 0 ? ` In ${usual ? 'most' : 'some'} of the years that it saves you end the year owing money, about ${cash(c.owed)} on average${c.interest_year ? `, with about ${cash(c.interest_year)} a year of interest` : ''}.` : ''}` : `Son ${cash(c.more)} más de crédito, si su banco dice que sí.${c.owed > 0 ? ` En ${usual ? 'la mayoría' : 'algunos'} de los años que salva, usted termina el año debiendo dinero, unos ${cash(c.owed)} en promedio${c.interest_year ? `, con unos ${cash(c.interest_year)} de intereses al año` : ''}.` : ''}`) : '',
      c && at.closes === null && r.plans?.final !== false ? (en ? 'It buys time more than it solves: we did not find a hard year that comes often enough and that it closes with every payment made on its day.' : 'Da tiempo más de lo que resuelve: no encontramos un año difícil que ocurra con suficiente frecuencia y que cierre con cada pago hecho en su día.') : '',
      en ? `It costs about ${cash(at.price)} in the first year${at.price_next !== at.price ? ` and ${cash(at.price_next)} in each of the next` : ''}.${at.price > 0 ? ' These are published prices, not quotes: ask for yours.' : ''}` : `Cuesta unos ${cash(at.price)} el primer año${at.price_next !== at.price ? ` y ${cash(at.price_next)} cada año siguiente` : ''}.${at.price > 0 ? ' Son precios publicados, no cotizaciones: pida los suyos.' : ''}`,
      at.kept_apart ? (en ? `It also keeps ${cash(at.kept_apart.month)} of your own money apart every month, for ${at.kept_apart.months} month${at.kept_apart.months === 1 ? '' : 's'}.` : `Además aparta cada mes ${cash(at.kept_apart.month)} de su propio dinero, durante ${at.kept_apart.months} ${at.kept_apart.months === 1 ? 'mes' : 'meses'}.`) : '',
      at.back !== undefined && at.lost !== undefined && y ? (en ? `Of ${many(y.n)} simulated years, it saves ${many(at.back)}${at.lost > 0 ? ` and loses ${many(at.lost)}, because it has a price` : ''}.` : `De ${many(y.n)} años simulados, salva ${many(at.back)}${at.lost > 0 ? ` y pierde ${many(at.lost)}, porque tiene un precio` : ''}.`) : '',
      at.saved_short ? (en ? `Of the ones that it saves, ${many(at.saved_short)} still miss a payment on some day.` : `De los que salva, en ${many(at.saved_short)} todavía falta dinero para algún pago.`) : '',
      at.late && at.ready_in ? (en ? `It takes about ${at.ready_in} days to have it: ${many(at.late)} more would run short before that, and are not counted.` : `Tarda unos ${at.ready_in} días en estar listo: en ${many(at.late)} más el dinero faltaría antes, y no se cuentan.`) : '',
    ].filter(Boolean).join(' '));
    const step = firstStep(at.items[0], lang);
    if (step) out.push(en ? `Where to start: ${step}.` : `Por dónde empezar: ${step}.`);
  }
  out.push(en ? 'Look first at the figures that we guessed: with yours in their place, the result is about your company.' : 'Revise primero las cifras que supusimos: con las suyas en su lugar, el resultado habla de su empresa.');
  return { text: out.filter(Boolean).join('\n\n'), note: NOTE[lang], draft: UNREAD[lang] };
}
