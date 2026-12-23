// The letters that start a plan or ask for a bridge, and the summary for the owner. All of it is written here, by code, from the result of core, in
// English and in Spanish. A letter says only what is so: the line that exists today, money, dates, and the reason with its figures; when the hole is in
// a normal year, it says that. It never tells a bank how many simulated years out of a hundred. They ask: they never order, buy or accept.
// A model takes no part: adviser.ts may suggest one paragraph apart, that goes in when the person says so.

import type { Company, EventType } from './engine-port.ts';
import type { WriteLang } from './types.ts';
import { and, bought, capital, count, dateIn, firstStep, holds, ifIt, money, named, nameOfBlow, percent, type Happened, type Voice } from './words.ts';

export type LetterId = 'bank_credit_line' | 'customer_shorter_terms' | 'invoice_finance' | 'second_supplier' | 'insurance_quote' | 'landlord_terms' | 'supplier_longer_terms' | 'bridge_bank' | 'bridge_customer' | 'bridge_supplier';

export const LETTER_IDS: readonly LetterId[] = ['bank_credit_line', 'customer_shorter_terms', 'invoice_finance', 'second_supplier', 'insurance_quote', 'landlord_terms', 'supplier_longer_terms', 'bridge_bank', 'bridge_customer', 'bridge_supplier'];

// What is read from the StressResult of core/src/types.ts, and nothing else. A field with «?» may still be missing in it: then its sentence is left out.
interface Hole { days: number; from_date: string; recovers?: number | null; recovers_date: string | null; deepest: number; dates?: { first_short: { date: string; missing: number } | null; worst: { date: string; missing: number } | null } }
interface Waits { from_date: string; owner: number; machines: number; tax_owed: number }
interface Bridge { amount: number; days: number; from_date: string; to_date: string; ask?: ('bank' | 'another-bank' | 'supplier' | 'customer')[] }
interface Played { type: EventType; target: string | null; size: number; duration: number; share: number; day: number }
interface SetOf { events: { blow: number; day: number; size: number; duration: number; share: number; also?: Played }[]; hole: Hole & { waits?: Waits | null }; bridge: Bridge | null }
interface Item { protection: string; level: number; what: string; monday: string; amount: number | null }
interface PlanOf { items: Item[]; price: number; price_next: number; kept_apart: { month: number; months: number } | null; back?: number; lost?: number; credit?: { more: number; owed: number; interest_year?: number } | null }
export interface ForLetters {
  company: Company; context: { buys?: Record<string, string>; channels?: { id: string; name: string; share: number }[] };
  library: { id: string; type: EventType; target: string | null }[];
  average: { ran_out_date: string | null; hole: Hole | null; waits?: Waits | null; bridge: Bridge | null; repair: { gap_month: number } | null } | null;
  years: { of_100: number; n: number } | null; why: { own: boolean; behind: { blow: number | null; share: number }[] } | null;
  blows: { sets: SetOf[]; main: number | null } | null; plans: { plans: PlanOf[] } | null;
}
export interface LetterOptions { lang?: WriteLang }
export interface Letter {
  task: LetterId; title: string;                 // title: for the list of the page, in English
  text: string;
  check: string;                                 // to print above the letter, always
  warn: string | null;                           // to print above it as well: what the owner should think about before sending this one
  draft: string | null;                          // the language has not been read by anybody who speaks it
}

// ---- who, and what would have to happen ------------------------------------------------------------------------------------------------------

/** «The butcher» and «Your suppliers» describe somebody: they are not a name to greet with. */
const DESCRIBED = /^(?:the|a|an|our|your|my|some|several|many|all|other|others|two|three|\w+ty|el|la|los|las|un|una|unos|unas|mi|mis|su|sus|tu|tus|nuestr[oa]s?|vari[oa]s|otr[oa]s?|\d+)(?: |$)/i;
/** «Timber yard» is not one either: in a name the long words begin with a capital letter. */
const isName = (name: string | null | undefined): name is string => !!name && !DESCRIBED.test(name.trim()) && name.trim().split(/\s+/).every((w) => w.length < 4 || !/^\p{Ll}/u.test(w));
const total = (c: Company) => c.customers.reduce((t, k) => t + k.share, 0) || 1;
const largest = (c: Company) => c.customers.filter((k) => !k.crowd && k.share > 0).sort((a, b) => b.share - a.share);
const owes = (c: Company, k: Company['customers'][number]) => (k.share / total(c)) * c.revenue_per_day * Math.max(0, k.pays_in_days);

/** In a letter, a customer is «our largest customer»: its name is nobody else's business. */
function roleOf(r: ForLetters, type: EventType, target: string | null, voice: Voice, o: LetterOptions): string | null {
  if (target === null) return null;
  const en = (o.lang ?? 'en') === 'en', we = voice === 'we', c = r.company, k = c.customers.find((x) => x.id === target), s = c.suppliers.find((x) => x.id === target), ch = r.context.channels?.find((x) => x.id === target), name = (k ?? s ?? ch)?.name;
  if (voice === 'you' && name) return named(name, o.lang ?? 'en');
  if (type === 'channel_closed') return ch ? (en ? `the platform that makes ${percent(ch.share, 'en')} of ${we ? 'our' : 'your'} sales` : `la plataforma que hace el ${percent(ch.share, 'es', c.currency)} de ${we ? 'nuestras' : 'sus'} ventas`) : null;
  if (k) {
    if (k.crowd) return en ? `the group of ${we ? 'our' : 'your'} small customers` : `el grupo de ${we ? 'nuestros' : 'sus'} clientes pequeños`;
    const first = largest(c)[0]?.id === target;
    return en ? (first ? `${we ? 'our' : 'your'} largest customer` : `one of ${we ? 'our' : 'your'} large customers`) : first ? `${we ? 'nuestro' : 'su'} cliente más grande` : `uno de ${we ? 'nuestros' : 'sus'} clientes grandes`;
  }
  if (!s) return null;
  const main = [...c.suppliers].sort((a, b) => b.cost_rate - a.cost_rate)[0].id === target;
  return en ? (main ? `${we ? 'our' : 'your'} main supplier` : `one of ${we ? 'our' : 'your'} suppliers`) : main ? `${we ? 'nuestro' : 'su'} proveedor principal` : `uno de ${we ? 'nuestros' : 'sus'} proveedores`;
}
function eventsOf(r: ForLetters, set: SetOf): (Played & { id: string })[] {
  return set.events.flatMap((e) => { const b = r.library[e.blow]; return [{ ...e, type: b.type, target: b.target, id: b.id }, ...(e.also ? [{ ...e.also, id: b.id }] : [])]; });
}
/** «If our largest customer paid us 47 days later than usual and, in the same year, our bank cancelled our credit line». `named`: a customer that the
 *  sentence before has just named: «If it paid us…». */
function ifAll(r: ForLetters, set: SetOf, voice: Voice, o: LetterOptions, named: string | null = null): string {
  const lang = o.lang ?? 'en', c = r.company;
  const it_ = (i: number) => (lang === 'en' ? (i === 0 ? 'it' : 'that customer') : i === 0 ? '' : 'ese cliente');
  const said = eventsOf(r, set).map((e, i) => {
    const away = e.type === 'supplier_fails' ? Math.max(e.duration, c.suppliers.find((s) => s.id === e.target)?.replace_days ?? 0) : e.duration;
    const it: Happened = { id: e.id, type: e.type, who: e.target !== null && e.target === named ? it_(i) : roleOf(r, e.type, e.target, voice, o) ?? (e.type === 'supplier_fails' ? (lang === 'en' ? 'a key supplier' : 'un proveedor clave') : e.type.startsWith('customer') ? (lang === 'en' ? 'a large customer' : 'un cliente grande') : null), size: e.size, duration: e.day + away >= 365 ? 365 : away, share: e.share, amount: e.type === 'lawsuit' ? e.size * c.revenue_per_day : null };
    return ifIt(it, voice, lang, c.currency).trim();
  });
  return (lang === 'en' ? 'If ' : 'Si ') + said.join(lang === 'en' ? ' and, in the same year, ' : ' y, en el mismo año, ');
}

// ---- the hole, in dates and money ------------------------------------------------------------------------------------------------------------

/** «the first payment that we could not make in full would be on 1 March, with £9,000 missing. On the worst day, 28 April, …». `sure`: in a normal year it is not «would». */
function shortOf(r: ForLetters, hole: Hole, voice: Voice, lang: WriteLang, sure: boolean): string[] {
  const cash = (x: number) => money(x, r.company.currency, lang), day = (d: string) => dateIn(d, lang), we = voice === 'we', first = hole.dates?.first_short ?? { date: hole.from_date, missing: 0 }, worst = hole.dates?.worst ?? null, deep = worst?.missing ?? hole.deepest;
  const same = worst !== null && worst.date === first.date, some = first.missing > 0 && !same;
  // A first shortfall of a few hundred beside a hole of many thousands says nothing: then only since when, and the worst day.
  const slight = some && first.missing < 0.1 * deep, atLast = hole.recovers_date !== null && (hole.recovers ?? 0) >= 350;      // back on its feet only when the year ends
  if (lang === 'en') {
    const we_ = we ? 'we' : 'you', out = [`the first payment that ${we_} ${sure ? 'cannot' : 'could not'} make in full ${sure ? 'is' : 'would be'} on ${day(first.date)}${same ? `, with ${cash(deep)} missing` : some ? `, with ${cash(first.missing)} missing` : ''}`];
    if (slight) out.splice(0, 1, `${we_} ${sure ? 'are' : 'would be'} short of money from ${day(first.date)}, and on the worst day${worst ? `, ${day(worst.date)},` : ''} about ${cash(deep)} ${sure ? 'is' : 'would be'} missing`);
    else if (!same) out.push(`On the worst day${worst ? `, ${day(worst.date)},` : ''} about ${cash(deep)} ${sure ? 'is' : 'would be'} missing`);
    out.push(atLast ? `Only in the last days of the year ${sure ? 'do' : 'would'} ${we_} have money of ${we ? 'our' : 'your'} own again` : hole.recovers_date ? `From ${day(hole.recovers_date)} ${we_} ${sure ? 'have' : 'would have'} money of ${we ? 'our' : 'your'} own again` : `${capital(we_)} ${sure ? 'do' : 'would'} not recover before the end of the year`);
    return out;
  }
  const out = [`el primer pago que no ${we ? (sure ? 'podemos' : 'podríamos') : sure ? 'puede' : 'podría'} hacer completo ${sure ? 'es' : 'sería'} el ${day(first.date)}${same ? `, y ${sure ? 'faltan' : 'faltarían'} ${cash(deep)}` : some ? `, y ${sure ? 'faltan' : 'faltarían'} ${cash(first.missing)}` : ''}`];
  if (slight) out.splice(0, 1, `${we ? 'nos' : 'le'} ${sure ? 'falta' : 'faltaría'} dinero desde el ${day(first.date)}, y el peor día${worst ? `, el ${day(worst.date)},` : ''} ${sure ? 'faltan' : 'faltarían'} unos ${cash(deep)}`);
  else if (!same) out.push(`El peor día${worst ? `, el ${day(worst.date)},` : ''} ${sure ? 'faltan' : 'faltarían'} unos ${cash(deep)}`);
  out.push(atLast ? `Solo en los últimos días del año ${we ? (sure ? 'volvemos' : 'volveríamos') : sure ? 'vuelve' : 'volvería'} a tener dinero propio` : hole.recovers_date ? `Desde el ${day(hole.recovers_date)} ${we ? (sure ? 'volvemos' : 'volveríamos') : sure ? 'vuelve' : 'volvería'} a tener dinero propio` : `${we ? (sure ? 'No nos recuperamos' : 'No nos recuperaríamos') : sure ? 'No se recupera' : 'No se recuperaría'} antes de fin de año`);
  return out;
}
/** At what price the year goes on: a bank that is asked for money has to know it. */
function counts(r: ForLetters, w: Waits | null | undefined, lang: WriteLang): string | null {
  if (!w) return null;
  const cash = (x: number) => money(x, r.company.currency, lang), en = lang === 'en';
  const what = [w.owner > 0 ? (en ? `${cash(w.owner)} not paid to the owners` : `que los dueños dejen de recibir ${cash(w.owner)}`) : '', w.machines > 0 ? (en ? 'no machines being bought' : 'que no se compren máquinas') : '', w.tax_owed > 0 ? (en ? `${cash(w.tax_owed)} of tax still owed at the end of the year` : `que a fin de año se deban todavía ${cash(w.tax_owed)} de impuestos`) : ''].filter(Boolean);
  return what.length === 0 ? null : en ? `This assumes that costs are cut from ${dateIn(w.from_date, lang)}, with ${and(what, lang)}.` : `Este cálculo supone recortar costos desde el ${dateIn(w.from_date, lang)}: ${and(what, lang)}.`;
}
/** Why a bank is asked: the normal year when the hole is there, else the set of blows of the page. One in which the bank itself cuts the line is no reason to give to it. */
function reasonFor(r: ForLetters, set: SetOf | null, o: LetterOptions): string | null {
  const lang = o.lang ?? 'en', en = lang === 'en', c = r.company, cash = (x: number) => money(x, c.currency, lang), a = r.average;
  if (a?.hole) {
    const [first, ...rest] = shortOf(r, a.hole, 'we', lang, true), gap = a.repair && a.repair.gap_month > 0 && !a.hole.recovers_date ? (en ? `In a normal year about ${cash(a.repair.gap_month)} more goes out than comes in every month. A credit does not correct that by itself, so we would like to look at both things with you.` : `En un año normal salen cada mes unos ${cash(a.repair.gap_month)} más de los que entran. Un crédito no lo corrige por sí solo, así que nos gustaría ver las dos cosas con ustedes.`) : null;
    return [en ? 'The reason is our normal year, with our usual sales, and not an accident.' : 'La razón es nuestro año normal, con las ventas de siempre, y no un imprevisto.', capital(first) + '.', ...rest.map((x) => x + '.'), gap, counts(r, a.waits, lang)].filter(Boolean).join(' ');
  }
  if (!set) return null;
  const big = eventsOf(r, set).map((e) => c.customers.find((k) => k.id === e.target && !k.crowd)).find((k) => k !== undefined);
  const weighs = big ? `${capital(roleOf(r, 'customer_lost', big.id, 'we', { lang })!)} ${en ? `is ${percent(big.share / total(c), lang)} of our sales` : `hace el ${percent(big.share / total(c), lang, c.currency)} de nuestras ventas`}${owes(c, big) > 0 ? (en ? ` and usually owes us about ${cash(owes(c, big))}` : ` y suele debernos unos ${cash(owes(c, big))}`) : ''}.` : null;
  const [first, ...rest] = shortOf(r, set.hole, 'we', lang, false);
  return [en ? 'The reason is what could happen in a hard year.' : 'La razón es lo que podría pasar en un año difícil.', weighs, `${ifAll(r, set, 'we', o, weighs ? big!.id : null)}, ${first}.`, ...rest.map((x) => x + '.'), counts(r, set.hole.waits, lang), en ? 'We have worked this out day by day on a model of the company, and we can show it to you.' : 'Lo calculamos día por día con un modelo de la empresa y podemos mostrárselo.'].filter(Boolean).join(' ');
}

// ---- the figures of a measure --------------------------------------------------------------------------------------------------------------------

const figure = (i: Item | undefined, re: RegExp): number | null => { const m = i ? re.exec(i.what) : null; return m ? Number(m[1]) : null; };
interface About { r: ForLetters; plan: PlanOf | null; item: Item | null; lang: WriteLang; en: boolean; cash(x: number): string; set: SetOf | null; o: LetterOptions }
type Written = { body: (string | null)[]; to?: string | null; warn?: string | null; title: string } | null;

const YOURS = { en: 'Kind regards,', es: 'Cordialmente,' }, DEAR = { en: 'Dear Sir or Madam,', es: 'Estimados señores:' };
const dear = (name: string | null | undefined, lang: WriteLang) => (isName(name) ? (lang === 'en' ? `Dear ${name},` : `Estimados señores de ${name}:`) : DEAR[lang]);

const TERMS = { en: 'Could you tell us how much you would consider, the fee to open it, the charge on the part we do not use, the interest, what you would ask as security, how often it is reviewed, when it can be cut, and the papers you need?', es: '¿Nos podrían indicar cuánto considerarían, la comisión de apertura, el cobro por la parte que no usemos, el interés, qué respaldo pedirían, cada cuánto se revisa, cuándo podrían recortarla y qué papeles necesitan?' };
const WRITE: Record<LetterId, (a: About) => Written> = {
  bank_credit_line({ r, plan, item, lang, en, cash, o }) {
    const { limit: now, drawn } = r.company.line, wanted = item?.amount ?? 0, credit = plan?.credit;
    if (!(wanted > now)) return null;
    // The set of the page, or another just as small: first one that the line is enough for, and of those one with the largest customer in it, that is what a
    // bank asks about. Never one in which the bank itself cuts the line.
    const all = r.blows?.sets ?? [], main = r.blows?.main != null ? all[r.blows.main] : null, big = largest(r.company)[0];
    const fit = [...(main ? [main] : []), ...all].filter((s) => s.events.length <= (main ?? s).events.length && !eventsOf(r, s).some((e) => e.type === 'credit_cut')), enough = fit.filter((s) => s.hole.deepest <= wanted - now);
    const of = enough.length > 0 ? enough : fit.length > 0 ? fit : all.filter((s) => !eventsOf(r, s).some((e) => e.type === 'credit_cut')), set = (big && big.share / total(r.company) >= 0.2 ? of.find((s) => eventsOf(r, s).some((e) => e.target === big.id)) : undefined) ?? of[0] ?? null;
    const ask = now > 0
      ? en ? `Today we have a credit line of ${cash(now)}${drawn > 0 ? `, and we are using ${cash(drawn)} of it` : ''}. We would like to ask about raising it to ${cash(wanted)}, to have it agreed before we need it.` : `Hoy tenemos una línea de crédito de ${cash(now)}${drawn > 0 ? `, de la que estamos usando ${cash(drawn)}` : ''}. Queremos preguntar si sería posible subirla a ${cash(wanted)} y dejarla acordada antes de necesitarla.`
      : en ? `We would like to ask about a credit line of ${cash(wanted)}, to have it agreed before we need it.` : `Queremos preguntar por una línea de crédito de ${cash(wanted)}, para dejarla acordada antes de necesitarla.`;
    return {
      title: 'To the bank, about a credit line', body: [
        ask + (en ? ' You may see the amount differently.' : ' Quizá ustedes vean el monto de otra manera.'), reasonFor(r, set, o),
        credit && credit.owed > 0 ? (en ? `In the hard years that we tested and in which the line is enough, we would usually still owe about ${cash(credit.owed)} at the end of the year. We would like to talk about how that would be paid.` : `En los años difíciles que probamos y en los que la línea alcanza, a fin de año todavía deberíamos por lo general unos ${cash(credit.owed)}. También nos gustaría hablar de cómo se pagaría.`) : null,
        TERMS[lang],
      ],
    };
  },
  bridge_bank({ r, lang, en, cash, set, o }) {
    const b = (r.average?.hole ? r.average.bridge : set?.bridge) ?? null;
    if (!b) return null;
    const cut = !!set && !r.average?.hole && eventsOf(r, set).some((e) => e.type === 'credit_cut'), other = b.ask ? b.ask.includes('another-bank') && !b.ask.includes('bank') : cut;
    if (b.ask && !b.ask.includes('bank') && !b.ask.includes('another-bank')) return null;
    return {
      title: other ? 'To another bank, about a bridge' : 'To the bank, about a bridge', warn: other ? 'Send this one to another bank, not to the one that gives you the credit line today: in this story that bank cuts it.' : null,
      body: [
        (en ? `We would like to ask about a short credit of ${cash(b.amount)}, to have it agreed before we need it. It would be for ${b.days} days, from ${dateIn(b.from_date, lang)} to ${dateIn(b.to_date, lang)}.` : `Queremos preguntar por un crédito de corto plazo de ${cash(b.amount)}, para dejarlo acordado antes de necesitarlo. Sería por ${b.days} días, del ${dateIn(b.from_date, lang)} al ${dateIn(b.to_date, lang)}.`)
          + (other ? (en ? ' We are writing to you because we do not want to depend only on the bank that gives us our credit line today.' : ' Les escribimos porque no queremos depender solo del banco que hoy nos da la línea de crédito.') : ''),
        reasonFor(r, set, o),
        en ? 'Could you tell us whether you would agree it beforehand, up to what amount and for how long, what it costs to have it ready and what it costs if we use it, what you would ask as security, and the papers you need?' : '¿Nos podrían indicar si lo acordarían de antemano, hasta qué monto y por cuánto tiempo, cuánto cuesta tenerlo listo y cuánto si lo usamos, qué respaldo pedirían y qué papeles necesitan?',
      ],
    };
  },
  bridge_customer({ r, en, cash, set }) {
    const b = r.average?.hole ? null : set?.bridge, late = set ? eventsOf(r, set).find((e) => e.type === 'customer_late') : undefined, who = r.company.customers.find((k) => k.id === late?.target && !k.crowd);
    if (!b || !who || (b.ask ? !b.ask.includes('customer') : owes(r.company, who) < b.amount)) return null;
    return {
      title: 'To the customer that owes, about a bridge', to: who.name, warn: 'Think twice before you send this one: it tells your customer that you depend on its payments. It may be better to say it in person.',
      body: [
        en ? 'Thank you for working with us. We are going over how our company would get through a hard year, and we would like to ask you something now, while nobody needs it.' : 'Gracias por trabajar con nosotros. Estamos revisando cómo pasaría nuestra empresa un año difícil y queremos preguntarles algo ahora, cuando nadie lo necesita.',
        en ? `If your payments ever had to wait, could part of what is already invoiced still be paid on its usual date? In the year that we tested, ${cash(b.amount)} would be enough. It would not be an extra cost for you: it would be taken off those same invoices.` : `Si algún día sus pagos tuvieran que esperar, ¿podría pagarse en su fecha de siempre una parte de lo ya facturado? En el año que probamos bastarían ${cash(b.amount)}. No sería un costo más para ustedes: se descontaría de esas mismas facturas.`,
        en ? 'It is a simulation, and it says nothing about you. If another way is better for you, we would be glad to hear it.' : 'Es una simulación y no dice nada de ustedes. Si les conviene otra forma, con gusto la escuchamos.',
      ],
    };
  },
  bridge_supplier({ r, lang, en, cash, set }) {
    const normal = !!r.average?.hole, b = normal ? r.average!.bridge : set?.bridge, events = set && !normal ? eventsOf(r, set) : [], who = [...r.company.suppliers].sort((x, y) => y.cost_rate - x.cost_rate)[0];
    const stops = events.some((e) => ['premises_stop', 'cyberattack', 'channel_closed', 'key_person', 'supplier_fails'].includes(e.type)), buys = who ? who.cost_rate * r.company.revenue_per_day : 0;
    if (!b || !who || (b.ask ? !b.ask.includes('supplier') : stops) || events.some((e) => e.target === who.id) || buys * b.days < b.amount) return null;
    const dates = [dateIn(b.from_date, lang), dateIn(b.to_date, lang)];
    return {
      title: 'To the supplier, about a bridge', to: who.name, warn: 'Think twice before you send this one: it tells your supplier that you may be short of money for some weeks.',
      body: [
        en ? `We buy about ${cash(buys * 30.4375)} a month from you. We would like to ask you something now, before we need it.` : `Les compramos cerca de ${cash(buys * 30.4375)} al mes. Queremos preguntarles algo ahora, antes de necesitarlo.`,
        normal ? (en ? `In a normal year our sales are slow for a time, and we are short of money from ${dates[0]} to ${dates[1]}. Could we pay you later in those weeks? It would be up to ${cash(b.amount)}, for ${b.days} days at most.` : `En un año normal nuestras ventas son flojas por un tiempo y nos falta dinero del ${dates[0]} al ${dates[1]}. ¿Podríamos pagarles más tarde en esas semanas? Serían hasta ${cash(b.amount)}, por ${b.days} días como máximo.`)
          : en ? `If a hard year came, could we pay you later for a while? In the year that we tested it would be up to ${cash(b.amount)}, for ${b.days} days at most, from ${dates[0]} to ${dates[1]}.` : `Si llegara un año difícil, ¿podríamos pagarles más tarde por un tiempo? En el año que probamos serían hasta ${cash(b.amount)}, por ${b.days} días como máximo, del ${dates[0]} al ${dates[1]}.`,
        en ? 'Please tell us whether this is possible, up to what amount, and what it would cost.' : 'Cuéntennos, por favor, si es posible, hasta qué monto y cuánto costaría.',
      ],
    };
  },
  customer_shorter_terms({ r, item, lang, en }) {
    const within = figure(item ?? undefined, /in (\d+) days/), off = figure(item ?? undefined, /^(\d+)% off/), who = largest(r.company).find((k) => k.pays_in_days > Math.max(12, within ?? 10));
    if (!within || !off || !who) return null;
    return {
      title: 'To the customer, about paying sooner', to: who.name, body: [
        en ? `Thank you for working with us. We would like to talk about the time our invoices take to be paid. Today that is about ${Math.round(who.pays_in_days)} days.` : `Gracias por trabajar con nosotros. Queremos hablar del tiempo en que se pagan nuestras facturas. Hoy son unos ${Math.round(who.pays_in_days)} días.`,
        en ? `Would ${within} days be possible for the next orders? We could take ${percent(off / 100, lang)} off each invoice paid within that time.` : `¿Serían posibles ${within} días para los próximos pedidos? Podríamos descontar un ${percent(off / 100, lang, r.company.currency)} de cada factura que se pague en ese plazo.`,
        en ? 'Would this work for you? If another way is better, we would be glad to hear it.' : '¿Les parece posible? Si les conviene otra forma, con gusto la escuchamos.',
      ],
    };
  },
  invoice_finance({ r, lang, en, cash }) {
    return {
      title: 'To an invoice finance company', body: [
        (en ? `We would like to ask about having part of our invoices paid in advance. We sell about ${cash(r.company.revenue_per_day * 30.4375)} a month.` : `Queremos preguntar por el anticipo de una parte de nuestras facturas. Vendemos cerca de ${cash(r.company.revenue_per_day * 30.4375)} al mes.`) + credits(r, lang, cash),
        en ? 'Could you tell us what part of each invoice you advance, the yearly cost with everything included, whether you would take one customer alone, and who bears the loss if a customer does not pay?' : '¿Nos podrían indicar qué parte de cada factura anticipan, cuánto cuesta al año con todo incluido, si tomarían a un solo cliente y quién asume la pérdida si un cliente no paga?',
      ],
    };
  },
  second_supplier({ r, lang, en, cash }) {
    const who = [...r.company.suppliers].sort((a, b) => b.stops_share - a.stops_share)[0], said = who ? r.context.buys?.[who.id] : undefined, what = said && bought(said, lang);
    if (!who) return null;
    const month = cash(who.cost_rate * r.company.revenue_per_day * 30.4375);
    return {
      title: 'To a second supplier', body: [
        en ? `We are looking for a second supplier, so that we do not depend on only one.${what ? ` What we buy is this: ${what}.` : ''} We buy about ${month} a month.` : `Buscamos un segundo proveedor para no depender de uno solo.${what ? ` Lo que compramos es esto: ${what}.` : ''} Compramos cerca de ${month} al mes.`,
        en ? 'Could you tell us your prices, the smallest order you accept, your payment terms, and how soon you could deliver if we needed it at short notice?' : '¿Nos podrían indicar sus precios, el pedido mínimo, sus condiciones de pago y en cuánto tiempo podrían entregar si lo necesitáramos con urgencia?',
      ],
    };
  },
  insurance_quote({ r, item, lang, en, cash }) {
    const kind = item?.protection as keyof typeof COVER | undefined, c = r.company;
    if (!kind || !Object.hasOwn(COVER, kind)) return null;
    const income = Math.max(0, 1 - c.other_variable_rate - c.suppliers.reduce((t, s) => t + s.cost_rate, 0)) * c.revenue_per_day * 365, owed = c.customers.reduce((t, k) => t + (k.pays_in_days >= 7 ? owes(c, k) : 0), 0);
    const amount = kind === 'credit_insurance' ? owed : kind === 'business_interruption' ? income * ([0.5, 0.8, 1][(item?.level ?? 1) - 1] ?? 1) : 0, w = COVER[kind];
    return {
      title: w.title, body: [
        `${en ? 'We would like to ask for a quote for insurance. What we would like to cover is this:' : 'Queremos pedir una cotización de seguro. Lo que nos gustaría cubrir es esto:'} ${w[lang][0]}.${amount > 0 ? (en ? ` The amount to be insured is about ${cash(amount)}.` : ` El monto por asegurar es de unos ${cash(amount)}.`) : ''} ${en ? `We sell about ${cash(c.revenue_per_day * 30.4375)} a month.` : `Vendemos cerca de ${cash(c.revenue_per_day * 30.4375)} al mes.`}${kind === 'credit_insurance' ? credits(r, lang, cash) : ''}`,
        w[lang][1], en ? 'If you need our accounts, our past losses or anything else to quote, please tell us.' : 'Si necesitan nuestras cuentas, las pérdidas pasadas u otro dato para cotizar, por favor díganos.',
      ],
    };
  },
  landlord_terms({ r, en, cash }) {
    if (!(r.company.rent_month > 0)) return null;
    return {
      title: 'To the landlord', body: [
        en ? `We would like to talk about what would happen if the premises could not be used, and to have it in writing before anything happens. Our rent today is ${cash(r.company.rent_month)} a month.` : `Queremos hablar de qué pasaría si el local no se pudiera usar y dejarlo por escrito antes de que ocurra algo. Hoy el alquiler es de ${cash(r.company.rent_month)} al mes.`,
        en ? 'Would you consider that the rent stops while the premises cannot be used, and that in a serious fall of sales part of it can be moved to later months?' : '¿Considerarían que el alquiler se detenga mientras el local no se pueda usar y que, si las ventas bajan mucho, una parte pase a los meses siguientes?',
        en ? 'Could we meet to talk about it?' : '¿Podríamos reunirnos para hablarlo?',
      ],
    };
  },
  supplier_longer_terms({ r, item, en, cash }) {
    const who = [...r.company.suppliers].sort((a, b) => b.cost_rate - a.cost_rate)[0], more = figure(item ?? undefined, /pay (\d+) days later/);
    if (!who || !more) return null;
    const now = Math.round(who.paid_in_days), month = cash(who.cost_rate * r.company.revenue_per_day * 30.4375);
    return {
      title: 'To the supplier, about more time to pay', to: who.name, body: [
        en ? `We buy about ${month} a month from you${now > 0 ? `, and today we pay in ${now} days` : ''}. We would like to ask whether we could have more time to pay${now >= 0 ? `: would ${now + more} days be possible?` : '.'}` : `Les compramos cerca de ${month} al mes${now > 0 ? ` y hoy pagamos a ${now} días` : ''}. Queremos preguntar si podríamos tener más tiempo para pagar${now >= 0 ? `: ¿serían posibles ${now + more} días?` : '.'}`,
        en ? 'Please tell us whether this is possible, whether it would change your prices, or what would make it possible.' : 'Cuéntennos, por favor, si es posible, si cambiaría sus precios o qué lo haría posible.',
      ],
    };
  },
};
/** The large customers on credit, for who insures or advances their invoices: that one needs who, how much a year and how many days. */
function credits(r: ForLetters, lang: WriteLang, cash: (x: number) => string): string {
  const c = r.company, all = largest(c).filter((k) => k.share / total(c) >= 0.05 && k.pays_in_days >= 7), year = (k: Company['customers'][number]) => cash((k.share / total(c)) * c.revenue_per_day * 365);
  if (all.length === 0) return '';
  return lang === 'en' ? ` These are our large customers on credit, with what they buy in a year and the days they take to pay: ${all.map((k) => `${named(k.name, lang)}, ${year(k)}, ${Math.round(k.pays_in_days)} days`).join('; ')}.` : ` Estos son nuestros clientes grandes a crédito, con lo que compran al año y los días que tardan en pagar: ${all.map((k) => `${named(k.name, lang)}, ${year(k)}, ${Math.round(k.pays_in_days)} días`).join('; ')}.`;
}
const COVER = {
  credit_insurance: { title: 'To an insurer, about unpaid invoices', en: ['what our customers owe us, in case they do not pay', 'Could you tell us the yearly price for all our customers and for the largest one alone, what is left out, the part of each loss that stays with us, how long we would wait for a payment, and in which cases you could withdraw the cover?'], es: ['lo que nos deben nuestros clientes, por si no pagan', '¿Nos podrían indicar el precio al año para todos nuestros clientes y para el más grande solo, qué queda por fuera, qué parte de cada pérdida queda a nuestro cargo, cuánto se espera un pago y en qué casos podrían retirar la cobertura?'] },
  business_interruption: { title: 'To an insurer, about days closed', en: ['the income we would lose while the premises cannot be used', 'Could you tell us the yearly price, how many days pass before it pays, for how many months it pays, what is left out, and what we would have to prove?'], es: ['los ingresos que perderíamos mientras no se pueda usar el local', '¿Nos podrían indicar el precio al año, cuántos días pasan antes de que pague, durante cuántos meses paga, qué queda por fuera y qué tendríamos que demostrar?'] },
  cyber_cover: { title: 'To an insurer, about a cyberattack', en: ['the cost of a cyberattack and of the days it stops us', 'Could you tell us the yearly price, whether it pays the recovery and also the income lost, what you ask us to have in place, and what is left out?'], es: ['el costo de un ataque informático y de los días que nos detenga', '¿Nos podrían indicar el precio al año, si paga la recuperación y también los ingresos perdidos, qué nos piden tener instalado y qué queda por fuera?'] },
  liability_insurance: { title: 'To an insurer, about claims', en: ['claims that other people may bring against us', 'Could you tell us the yearly price for different limits, what is left out, and the part of each claim that stays with us?'], es: ['las reclamaciones que otras personas puedan hacernos', '¿Nos podrían indicar el precio al año para distintos límites, qué queda por fuera y qué parte de cada reclamación queda a nuestro cargo?'] },
} satisfies Record<string, { title: string; en: string[]; es: string[] }>;

const CHECK = { en: 'Check that everything is true before you sign it.', es: 'Revise que todo sea cierto antes de firmarla.' }, FALSE = { en: ' Something untrue in a letter that asks for credit or insurance can have serious consequences.', es: ' Un dato falso en una carta que pide crédito o seguro puede tener consecuencias graves.' };
/** A language stays here until somebody who speaks it, and works with companies, has read its letters. */
const UNREAD: Record<WriteLang, string | null> = { en: null, es: 'Draft: have somebody who speaks Spanish read it.' };
const LETTER_OF: Record<string, (level: number) => LetterId> = {
  credit_line: () => 'bank_credit_line', faster_collection: (level) => (level > 1 ? 'invoice_finance' : 'customer_shorter_terms'), supplier_terms: () => 'supplier_longer_terms', second_supplier: () => 'second_supplier',
  credit_insurance: () => 'insurance_quote', business_interruption: () => 'insurance_quote', cyber_cover: () => 'insurance_quote', liability_insurance: () => 'insurance_quote', variable_costs: () => 'landlord_terms',
};

/** Every letter that this result has something to ask with: first the ones of the plan on the screen (position in plans.plans, 0 or null = none), then the
 *  ones of the bridge. In a year that is short with no blow, the bridge is the one of that year. */
export function lettersFor(r: ForLetters, plan: number | null, o: LetterOptions = {}): Letter[] {
  const lang = o.lang ?? 'en', at = plan ? r.plans?.plans[plan] ?? null : null, set = r.blows?.main != null ? r.blows.sets[r.blows.main] ?? null : null, cash = (x: number) => money(x, r.company.currency, lang);
  const wanted: [LetterId, Item | null][] = [...(at?.items ?? []).flatMap((i): [LetterId, Item][] => (Object.hasOwn(LETTER_OF, i.protection) ? [[LETTER_OF[i.protection](i.level), i]] : [])), ['bridge_bank', null], ['bridge_supplier', null], ['bridge_customer', null]];
  return wanted.flatMap(([task, item]) => {
    const w = WRITE[task]({ r, plan: at, item, lang, en: lang === 'en', cash, set, o });
    if (!w) return [];
    const text = [dear(w.to, lang), ...w.body.filter((x): x is string => !!x), `${YOURS[lang]}\n${DESCRIBED.test(r.company.name) || !r.company.name.trim() ? (lang === 'en' ? '[your name and the name of your company]' : '[su nombre y el de su empresa]') : r.company.name}`].join('\n\n'), lends = ['bank_credit_line', 'bridge_bank', 'invoice_finance', 'insurance_quote'].includes(task);
    return [{ task, title: w.title, text, check: CHECK[lang] + (lends ? FALSE[lang] : ''), warn: w.warn ?? null, draft: UNREAD[lang] }];
  });
}
/** Puts a suggested paragraph in a letter, also in one that the person has changed by hand: after its first paragraph. Only when the person asks for it. */
export function addParagraph(letter: string, paragraph: string): string {
  const parts = letter.split(/\n[ \t]*\n/), at = Math.min(2, Math.max(parts.length - 1, 1));
  return [...parts.slice(0, at), paragraph.trim(), ...parts.slice(at)].join('\n\n');
}

// ---- the summary for the owner --------------------------------------------------------------------------------------------------------------------

export const NOTE: Record<WriteLang, string> = {
  en: 'This is a simulation, not a forecast and not financial advice. Discuss it with your bank, your broker or your accountant. You decide.',
  es: 'Es una simulación: no dice lo que va a pasar ni es asesoría financiera. Háblelo con su banco, su corredor de seguros o su contador. Usted decide.',
};
/** What the owner should read first, in dates and money: how it stands today, the first cause, the story, the plan with its debt beside its price, and where to start. */
export function summaryFor(r: ForLetters, plan: number | null, o: LetterOptions = {}): { text: string; note: string; draft: string | null } {
  const lang = o.lang ?? 'en', en = lang === 'en', cash = (x: number) => money(x, r.company.currency, lang), many = (x: number) => count(x, r.company.currency, lang), out: (string | null)[] = [], a = r.average, at = plan ? r.plans?.plans[plan] ?? null : null, set = r.blows?.main != null ? r.blows.sets[r.blows.main] ?? null : null;
  if (r.years) out.push(en ? `As it is today, your company gets through ${r.years.of_100} of 100 simulated years.` : `Como está hoy, su empresa supera ${r.years.of_100} de cada 100 años simulados.`);
  if (a?.hole) {
    const [first, ...rest] = shortOf(r, a.hole, 'you', lang, true);
    out.push([en ? 'Its normal year already has a hole of its own, without any blow.' : 'Su año normal ya tiene un hueco propio, sin ningún golpe.', capital(first) + '.', ...rest.map((x) => x + '.'), a.repair && a.repair.gap_month > 0 ? (en ? `Every month about ${cash(a.repair.gap_month)} more goes out than comes in.` : `Cada mes salen unos ${cash(a.repair.gap_month)} más de los que entran.`) : '', en ? 'Talk about it with your accountant this week.' : 'Háblelo esta semana con su contador.'].filter(Boolean).join(' '));
  }
  const behind = (r.why?.behind ?? []).filter((x) => x.share >= 0.05 && !(x.blow === null && r.why!.own)).sort((x, y) => y.share - x.share).slice(0, 2).map((x) => {
    const b = x.blow === null ? null : r.library[x.blow], name = b ? nameOfBlow(b, roleOf(r, b.type, b.target, 'you', o), lang) : en ? 'weak sales, without any blow' : 'las ventas flojas, sin ningún golpe';
    return { name, share: percent(x.share, lang, r.company.currency) };
  });
  if (behind.length > 0 && !a?.hole) out.push(en ? `What is most often behind the years in which it runs out of cash is ${behind[0].name}: ${behind[0].share} of them.${behind[1] ? ` After that comes ${behind[1].name}: ${behind[1].share}.` : ''}` : `La causa que más se repite en los años en que se queda sin caja: ${behind[0].name} (${behind[0].share} de ellos).${behind[1] ? ` La segunda: ${behind[1].name} (${behind[1].share}).` : ''}`);
  if (set && !a?.hole) {
    const [first, ...rest] = shortOf(r, set.hole, 'you', lang, false);
    const b = set.bridge;
    out.push(`${en ? 'The story on the screen:' : 'La historia de la pantalla:'} ${ifAll(r, set, 'you', o).replace(/^./, (x) => x.toLowerCase())}, ${first}. ${rest.map((x) => x + '.').join(' ')}${b ? (en ? ` A bridge of ${cash(b.amount)} from ${dateIn(b.from_date, lang)} to ${dateIn(b.to_date, lang)} would close that hole: ask for it before you need it.` : ` Un crédito puente de ${cash(b.amount)}, del ${dateIn(b.from_date, lang)} al ${dateIn(b.to_date, lang)}, cerraría ese hueco: pídalo antes de necesitarlo.`) : ''}`);
  }
  if (at && at.items.length > 0) {
    const all = at.items.map((i) => holds(i, lang)).filter((x) => x !== null), c = at.credit;
    out.push([
      `${en ? 'The plan on the screen:' : 'El plan de la pantalla:'} ${all.join('; ')}.`,
      en ? `It costs about ${cash(at.price)} in the first year${at.price_next !== at.price ? ` and ${cash(at.price_next)} in each of the next` : ''}${c && c.more > 0 ? `, and it needs your bank to agree to ${cash(c.more)} more credit${c.owed > 0 ? `: in the years that it saves, you usually end the year owing about ${cash(c.owed)}${c.interest_year ? `, with about ${cash(c.interest_year)} a year of interest` : ''}` : ''}` : ''}.`
        : `Cuesta unos ${cash(at.price)} el primer año${at.price_next !== at.price ? ` y ${cash(at.price_next)} cada año siguiente` : ''}${c && c.more > 0 ? `, y necesita que su banco le dé ${cash(c.more)} más de crédito${c.owed > 0 ? `: en los años que salva, usted suele terminar el año debiendo unos ${cash(c.owed)}${c.interest_year ? `, con unos ${cash(c.interest_year)} de intereses al año` : ''}` : ''}` : ''}.`,
      at.price > 0 ? (en ? 'These are published prices, not quotes: ask for yours.' : 'Son precios publicados, no cotizaciones: pida los suyos.') : '',
      at.kept_apart ? (en ? `It also keeps ${cash(at.kept_apart.month)} of your own money apart every month, for ${at.kept_apart.months} month${at.kept_apart.months === 1 ? '' : 's'}.` : `Además aparta cada mes ${cash(at.kept_apart.month)} de su propio dinero, durante ${at.kept_apart.months} ${at.kept_apart.months === 1 ? 'mes' : 'meses'}.`) : '',
      at.back !== undefined && at.lost !== undefined && r.years ? (en ? `Of ${many(r.years.n)} simulated years, it saves ${many(at.back)}${at.lost > 0 ? ` and loses ${many(at.lost)}, because it has a price` : ''}.` : `De ${many(r.years.n)} años simulados, salva ${many(at.back)}${at.lost > 0 ? ` y pierde ${many(at.lost)}, porque tiene un precio` : ''}.`) : '',
    ].filter(Boolean).join(' '));
    const step = firstStep(at.items[0], lang);
    if (step) out.push(en ? `Where to start: ${step}.` : `Por dónde empezar: ${step}.`);
  }
  out.push(en ? 'Look first at the figures that we guessed: with yours in their place, the result is about your company.' : 'Revise primero las cifras que supusimos: con las suyas en su lugar, el resultado habla de su empresa.');
  return { text: out.filter(Boolean).join('\n\n'), note: NOTE[lang], draft: UNREAD[lang] };
}
