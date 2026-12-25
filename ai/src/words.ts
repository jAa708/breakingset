// The words that the letters and the summary use for what core gives as ids, days and amounts, in the two languages in which the page writes. A blow, a
// protection or a piece of advice is always said from here: core writes in English, and a Spanish letter may not hold a word of it.

import type { EventType } from './engine-port.ts';
import type { WriteLang } from './types.ts';

// ---- figures -------------------------------------------------------------------------------------------------------------------

/** In Spanish the thousands go with a comma in some countries and with a point in the others: the currency says in which. */
const COMMA = new Set(['MXN', 'USD', 'GTQ', 'HNL', 'NIO', 'PEN', 'DOP', 'PAB']);
const placeOf = (lang: WriteLang, currency: string) => (lang === 'en' || COMMA.has(currency) ? 'en-US' : 'de-DE');
/** Three figures that count, and the sign of the currency when everybody knows it: the same rounding as core. */
export function money(x: number, currency: string, lang: WriteLang): string {
  let sign = currency;
  try { sign = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value ?? currency; } catch { /* the code is enough */ }
  const k = x < 1000 ? 1 : 10 ** (Math.floor(Math.log10(x)) - 2);
  return (/^[$€£¥]$/.test(sign) ? sign : `${currency} `) + (Math.round(x / k) * k).toLocaleString(placeOf(lang, currency), { maximumFractionDigits: 0 });
}
export const count = (n: number, currency: string, lang: WriteLang): string => Math.round(n).toLocaleString(placeOf(lang, currency));
export function percent(x: number, lang: WriteLang, currency = 'EUR'): string {
  const v = x * 100, n = Math.abs(v) >= 1 || v === 0 ? Math.round(v) : Math.round(v * 10) / 10;
  return n.toLocaleString(placeOf(lang, currency)) + (lang === 'es' ? ' %' : '%');
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
/** «1 March» of core, in the language of the letter. */
export function dateIn(date: string, lang: WriteLang): string {
  const m = /^(\d{1,2}) (\p{L}+)$/u.exec(date), at = m ? MONTHS.indexOf(m[2]) : -1;
  return !m || at < 0 || lang === 'en' ? date : `${m[1]} de ${MESES[at]}`;
}
/** «the end of February»: core has a payday every 30 days, so a day of the month would say more than what is known. */
export function around(date: string, lang: WriteLang): string {
  const m = /^(\d{1,2}) (\p{L}+)$/u.exec(date), at = m ? MONTHS.indexOf(m[2]) : -1;
  if (!m || at < 0) return date;
  const part = Number(m[1]) <= 10 ? 0 : Number(m[1]) <= 20 ? 1 : 2;
  return lang === 'en' ? `the ${['beginning', 'middle', 'end'][part]} of ${MONTHS[at]}` : `${['comienzos', 'mediados', 'finales'][part]} de ${MESES[at]}`;
}
/** The tax on sales, as it is called with that currency. */
export function taxName(currency: string, lang: WriteLang): string {
  if (lang === 'es') return ({ PEN: 'IGV', DOP: 'ITBIS', PAB: 'ITBMS', USD: 'impuesto sobre las ventas' } as Record<string, string>)[currency] ?? 'IVA';
  return currency === 'USD' ? 'sales tax' : ['CAD', 'AUD', 'NZD', 'INR', 'SGD'].includes(currency) ? 'GST' : currency === 'JPY' ? 'consumption tax' : 'VAT';
}
/** «Paying your large suppliers 15 days later» said by the company: «paying our large suppliers 15 days later». */
export const ofOurs = (what: string, lang: WriteLang): string => (lang === 'en' ? what.replace(/\bwhat you take for yourself\b/, 'what the owners take').replace(/\byour\b/g, 'our').replace(/\byou\b/g, 'we') : what.replace(/lo que usted retira/, 'lo que retiran los dueños').replace(/lo que compra\b/, 'lo que compramos').replace(/\bsus proveedores\b/, 'nuestros proveedores').replace(/\bsus facturas\b/, 'nuestras facturas'));
/** «for 45 days», «for about 6 months», «for the rest of the year». */
export function lasting(days: number, lang: WriteLang): string {
  if (days >= 330) return lang === 'en' ? 'for the rest of the year' : 'el resto del año';
  const n = days >= 60 ? Math.round(days / 30.4375) : Math.round(days), months = days >= 60;
  return lang === 'en' ? `for ${months ? 'about ' : ''}${n} ${months ? 'month' : 'day'}${n === 1 ? '' : 's'}` : `durante ${months ? 'unos ' : ''}${n} ${months ? (n === 1 ? 'mes' : 'meses') : n === 1 ? 'día' : 'días'}`;
}
export const and = (all: string[], lang: WriteLang): string => { const s = [...all], last = s.pop() ?? ''; return s.length === 0 ? last : `${s.join(', ')}${lang === 'en' ? ' and ' : /^h?i(?!e)/i.test(last) ? ' e ' : ' y '}${last}`; };
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// ---- names -------------------------------------------------------------------------------------------------------------------

/** The six examples describe their customers and suppliers, and what they buy, in English: this is how a Spanish text says them. */
const IN_SPANISH: Record<string, string> = {
  'The supermarket': 'el supermercado', 'The fruit cooperative': 'la cooperativa de frutas', 'Forty small customers': 'los cuarenta clientes pequeños', 'The fuel company': 'la empresa de combustible', 'The truck workshop': 'el taller de camiones',
  'The hospital group': 'el grupo de hospitales', 'The university': 'la universidad', 'Seventy offices': 'las setenta oficinas', 'The cleaning products supplier': 'el proveedor de productos de limpieza',
  'The guests': 'los comensales', 'The market': 'el mercado', 'The butcher': 'la carnicería', 'The marketplace': 'la plataforma de ventas', 'Its own web shop': 'la tienda en línea propia', 'The lamp factory in Asia': 'la fábrica de lámparas en Asia', 'The freight and parcel company': 'la empresa de carga y paquetería',
  'The readers': 'los lectores', 'The city library': 'la biblioteca municipal', 'The book distributor': 'la distribuidora de libros', 'The stationery supplier': 'el proveedor de papelería',
  'The city council': 'el concejo municipal', 'The dairy group': 'el grupo lechero', 'Three hundred customers': 'los trescientos clientes', 'The reagents supplier': 'el proveedor de reactivos', 'The consumables supplier': 'el proveedor de insumos',
  diesel: 'diésel', 'repairs and spare parts for trucks': 'reparaciones y repuestos para camiones', 'cleaning products and paper': 'productos de limpieza y papel', 'vegetables, fruit and dry goods': 'verduras, frutas y abarrotes', meat: 'carne', lamps: 'lámparas', 'freight and parcels': 'carga y paquetería',
  books: 'libros', 'stationery and gifts': 'papelería y regalos', 'laboratory reagents': 'reactivos de laboratorio', 'laboratory consumables': 'insumos de laboratorio',
};
/** A name inside a sentence. In Spanish, the one of an example is said in Spanish, and any other goes as it was written, between «», without its English article. */
export function named(name: string, lang: WriteLang): string {
  const n = name.trim();
  if (lang === 'en') return n.replace(/^(The|A|An|Our|Your|My|El|La|Los|Las|Un|Una|Mi|Su) /, (w) => w.toLowerCase());
  return Object.hasOwn(IN_SPANISH, n) ? IN_SPANISH[n] : `«${n.replace(/^(?:the|an?) /i, '')}»`;
}
/** What is bought, in the words of the owner: a Spanish letter only changes the ones of the examples. */
export const bought = (what: string, lang: WriteLang): string => (lang === 'es' && Object.hasOwn(IN_SPANISH, what.trim()) ? IN_SPANISH[what.trim()] : what.trim());
const to = (who: string): string => (who.startsWith('el ') ? `al ${who.slice(3)}` : `a ${who}`);
/** «Los lectores compren», «el supermercado compre». */
const verb = (who: string, one: string, many: string): string => (/^l[oa]s /.test(who) ? many : one);

// ---- blows ---------------------------------------------------------------------------------------------------------------------

/** One event as the engine played it. `id`: entry of the library («customer_fails» does not pay what it owes; «customer_loss» does). */
export interface Happened { id: string; type: EventType; who: string | null; size: number; duration: number; share: number; amount: number | null }
/** Who speaks: the company in its letters («our sales»), or the page to its owner («your sales»). */
export type Voice = 'we' | 'you';

/** What would have to happen, to go after «if»: «our sales fell by 34% for the rest of the year». `who` is already in the words of the letter. */
export function ifIt(e: Happened, voice: Voice, lang: WriteLang, currency: string): string {
  const we = voice === 'we', pct = percent(e.size, lang, currency), long = lasting(e.duration, lang), days = Math.round(e.size), points = (Math.round(e.size * 1000) / 10).toLocaleString(placeOf(lang, currency)), sum = e.amount !== null ? money(e.amount, currency, lang) : '';
  if (lang === 'en') {
    const our = we ? 'our' : 'your', us = we ? 'us' : 'you', we_ = we ? 'we' : 'you', who = e.who ?? '';
    switch (e.type) {
      case 'customer_lost': return e.id === 'customer_fails' ? `${who} closed without paying what it owes ${us}` : `${who} stopped buying from ${us}`;
      case 'customer_late': return `${who} paid ${us} ${days} days later than usual`;
      case 'demand_fall': return e.who ? `${who} bought ${pct} less from ${us} ${long}` : `${our} sales fell by ${pct} ${long}`;
      case 'supplier_fails': return `${who} could not deliver ${long}`;
      case 'input_price': return e.who ? `what ${we_} buy from ${who} cost ${pct} more` : `what ${we_} buy cost ${pct} more`;
      case 'cyberattack': return `a cyberattack stopped ${our} systems ${long}`;
      case 'key_person': return `the person that ${our} business most depends on was missing ${long}`;
      case 'credit_cut': return e.size >= 0.99 ? `${our} bank cancelled ${our} credit line` : `${our} bank cut ${our} credit line by ${pct}`;
      case 'rates_up': return `interest rates rose by ${points} points`;
      case 'premises_stop': return `${we_} could not use ${our} premises ${long}`;
      case 'lawsuit': return `${we_} had to pay a claim or a fine${sum ? ` of about ${sum}` : ''}`;
      case 'channel_closed': return `${who || `a platform that ${we_} sell through`} closed ${our} account`;
      case 'staff_cost': return `${our} staff cost ${pct} more`;
      case 'currency': return `${our} currency fell and what ${we_} buy cost ${pct} more`;
    }
  }
  const who = e.who ?? '', nos = we ? 'nos' : 'le', su = we ? 'nuestra' : 'su', sus = we ? 'nuestras' : 'sus', sus_ = we ? 'nuestros' : 'sus';
  switch (e.type) {
    case 'customer_lost': return e.id === 'customer_fails' ? `${who} ${verb(who, 'cerrara', 'cerraran')} sin pagar lo que ${nos} ${verb(who, 'debe', 'deben')}` : `${who} ${verb(who, 'dejara', 'dejaran')} de ${we ? 'comprarnos' : 'comprarle'}`;
    case 'customer_late': return `${who} ${nos} ${verb(who, 'pagara', 'pagaran')} ${days} días más tarde de lo habitual`;
    case 'demand_fall': return e.who ? `${who} ${nos} ${verb(who, 'comprara', 'compraran')} un ${pct} menos ${long}` : `${sus} ventas bajaran un ${pct} ${long}`;
    case 'supplier_fails': return `${who} no ${verb(who, 'pudiera', 'pudieran')} entregar ${long}`;
    case 'input_price': return e.who ? `lo que ${we ? 'compramos' : 'compra'} ${to(who)} costara un ${pct} más` : `lo que ${we ? 'compramos' : 'compra'} costara un ${pct} más`;
    case 'cyberattack': return `un ataque informático detuviera ${sus_} sistemas ${long}`;
    case 'key_person': return `faltara ${long} la persona de la que más depende ${we ? 'nuestro' : 'su'} negocio`;
    case 'credit_cut': return e.size >= 0.99 ? `el banco cancelara ${su} línea de crédito` : `el banco recortara ${su} línea de crédito en un ${pct}`;
    case 'rates_up': return `los intereses subieran ${points} puntos`;
    case 'premises_stop': return `${we ? 'no pudiéramos' : 'no pudiera'} usar ${we ? 'nuestro' : 'su'} local ${long}`;
    case 'lawsuit': return `${we ? 'tuviéramos' : 'tuviera'} que pagar una demanda o una multa${sum ? ` de unos ${sum}` : ''}`;
    case 'channel_closed': return `${who || `una plataforma por la que ${we ? 'vendemos' : 'vende'}`} cerrara ${su} cuenta`;
    case 'staff_cost': return `${we ? 'nuestro' : 'su'} personal costara un ${pct} más`;
    case 'currency': return `bajara ${su} moneda y lo que ${we ? 'compramos' : 'compra'} costara un ${pct} más`;
  }
}

/** A blow by its name, to go inside a sentence: «the supermarket leaves», «se va el supermercado». For the owner, with the name of who does it. */
export function nameOfBlow(b: { id: string; type: EventType }, who: string | null, lang: WriteLang): string {
  const w = who ?? (lang === 'en' ? 'a large customer' : 'un cliente grande');
  if (lang === 'en') return ({
    customer_lost: b.id === 'customer_fails' ? `${w} closing without paying` : `${w} leaving`, customer_late: `${w} paying late`, demand_fall: who ? `${w} buying less` : 'a lasting fall in sales', supplier_fails: `${who ?? 'a key supplier'} not delivering`, input_price: `dearer purchases${who ? ` from ${who}` : ''}`, cyberattack: 'a cyberattack', key_person: 'a key person missing', credit_cut: 'the bank cutting the credit line',
    rates_up: 'dearer interest', premises_stop: 'the premises closed', lawsuit: 'a claim or a fine', channel_closed: `${who ?? 'a platform'} closing the account`, staff_cost: 'dearer staff', currency: 'a fall of the currency',
  } satisfies Record<EventType, string>)[b.type];
  return ({
    customer_lost: b.id === 'customer_fails' ? `que ${w} ${verb(w, 'cierre', 'cierren')} sin pagar` : `que ${w} se ${verb(w, 'vaya', 'vayan')}`, customer_late: `que ${w} ${verb(w, 'pague', 'paguen')} tarde`, demand_fall: who ? `que ${w} ${verb(w, 'compre', 'compren')} menos` : 'una baja larga de las ventas', supplier_fails: `que ${who ?? 'un proveedor clave'} no entregue`, input_price: `compras más caras${who ? ` ${to(who)}` : ''}`, cyberattack: 'un ataque informático', key_person: 'la falta de una persona clave', credit_cut: 'que el banco recorte la línea de crédito',
    rates_up: 'intereses más caros', premises_stop: 'el cierre del local', lawsuit: 'una demanda o una multa', channel_closed: `que ${who ?? 'una plataforma'} cierre la cuenta`, staff_cost: 'personal más caro', currency: 'una baja de la moneda',
  } satisfies Record<EventType, string>)[b.type];
}

// ---- protections ---------------------------------------------------------------------------------------------------------------

/** What a plan holds, by protection and level, in a few words. An id that is not here is said with the words of core, in English only. */
const HOLDS: Record<WriteLang, Record<string, string | string[]>> = {
  en: {
    cash_reserve: 'a reserve from what you take for yourself', credit_line: 'a larger credit line, agreed in advance', customer_cap: ['no customer above 40% of sales', 'no customer above 30% of sales', 'no customer above 20% of sales'], second_supplier: ['a second supplier with 10% of the purchases', 'a second supplier with 30% of the purchases', 'a second supplier with half of the purchases'],
    supplier_terms: ['paying your large suppliers 7 days later', 'paying your large suppliers 15 days later', 'paying your large suppliers 30 days later'], faster_collection: ['a discount for customers that pay sooner', 'part of your invoices paid in advance by a finance company', 'part of your invoices paid in advance by a finance company that keeps the loss'],
    credit_insurance: 'insurance for invoices that customers never pay', business_interruption: ['insurance for half of the income lost while closed', 'insurance for 80% of the income lost while closed', 'insurance for the income lost while closed'], cyber_cover: ['tested backups and two-step login', 'tested backups and insurance for the recovery', 'tested backups and insurance for a cyberattack'],
    price_contracts: ['a fixed price for 30% of what you buy', 'a fixed price for 60% of what you buy', 'a fixed price for 90% of what you buy'], variable_costs: ['10% of staff and other fixed costs paid by use', '20% of staff and other fixed costs paid by use', '40% of staff and other fixed costs paid by use'], cross_training: 'a second person trained for the key role',
    spare_equipment: ['regular maintenance of the key machine', 'a service contract for the key machine', 'a second machine ready'], second_channel: 'a second sales channel', liability_insurance: 'liability insurance',
  },
  es: {
    cash_reserve: 'una reserva con parte de lo que usted retira', credit_line: 'una línea de crédito más grande, acordada de antemano', customer_cap: ['ningún cliente por encima del 40 % de las ventas', 'ningún cliente por encima del 30 % de las ventas', 'ningún cliente por encima del 20 % de las ventas'], second_supplier: ['un segundo proveedor con el 10 % de las compras', 'un segundo proveedor con el 30 % de las compras', 'un segundo proveedor con la mitad de las compras'],
    supplier_terms: ['pagar 7 días más tarde a sus proveedores grandes', 'pagar 15 días más tarde a sus proveedores grandes', 'pagar 30 días más tarde a sus proveedores grandes'], faster_collection: ['un descuento para los clientes que paguen antes', 'una financiera que adelanta parte de sus facturas', 'una financiera que adelanta parte de sus facturas y asume la pérdida si no se pagan'],
    credit_insurance: 'un seguro para las facturas que un cliente no llegue a pagar', business_interruption: ['un seguro por la mitad de los ingresos que se pierden con el local cerrado', 'un seguro por el 80 % de los ingresos que se pierden con el local cerrado', 'un seguro por los ingresos que se pierden con el local cerrado'], cyber_cover: ['copias de seguridad probadas y clave en dos pasos', 'copias de seguridad probadas y un seguro que paga la recuperación', 'copias de seguridad probadas y un seguro contra ataques informáticos'],
    price_contracts: ['precio fijo para el 30 % de lo que compra', 'precio fijo para el 60 % de lo que compra', 'precio fijo para el 90 % de lo que compra'], variable_costs: ['el 10 % del personal y de otros costos fijos, pagado según el uso', 'el 20 % del personal y de otros costos fijos, pagado según el uso', 'el 40 % del personal y de otros costos fijos, pagado según el uso'], cross_training: 'una segunda persona preparada para el puesto clave',
    spare_equipment: ['mantenimiento regular de la máquina clave', 'un contrato de servicio para la máquina clave', 'una segunda máquina lista'], second_channel: 'un segundo canal de venta', liability_insurance: 'un seguro de responsabilidad civil',
  },
};
export function holds(i: { protection: string; level: number; what: string }, lang: WriteLang): string | null {
  const w = Object.hasOwn(HOLDS[lang], i.protection) ? HOLDS[lang][i.protection] : undefined;
  return Array.isArray(w) ? w[i.level - 1] ?? w[0] : w ?? (lang === 'en' ? i.what.charAt(0).toLowerCase() + i.what.slice(1) : null);
}

/** The first step of each protection, in Spanish. In English it is the one of data/protections.json, that comes with the plan. */
const FIRST_ES: Record<string, string | string[]> = {
  cash_reserve: 'abra una segunda cuenta de la empresa y programe el traslado de cada mes. Deje escrito quién puede usarla y para qué',
  credit_line: 'pregunte a su banco cuánto prestaría contra lo que le deben sus clientes, cuánto cuesta abrir la línea y tenerla sin usar, qué tiene que firmar y cuándo pueden recortarla',
  customer_cap: 'haga una lista de sus clientes por su parte de las ventas, ponga un tope del 20 % para cada uno y dedique una hora a la semana a conseguir clientes pequeños o a venderles más',
  second_supplier: 'elija el insumo que lo detendría en una semana y haga un pedido pequeño y real a otro proveedor',
  supplier_terms: 'pida a sus tres proveedores más grandes el plazo habitual de su sector y ofrezca a cambio un compromiso de compra más largo',
  faster_collection: ['ponga una línea en cada factura nueva: 2 % de descuento si se paga en 10 días', 'pida una cotización a una empresa que adelante facturas, con la lista de las que tiene por cobrar', 'pida una cotización a una empresa que adelante facturas sin recurso, con la lista de las que tiene por cobrar'],
  credit_insurance: 'envíe a un corredor de seguros de crédito la lista de sus clientes con el crédito que da a cada uno y pida dos cotizaciones',
  business_interruption: 'llame a la aseguradora de su local y pregunte cuánto costaría añadir 12 meses de ingresos perdidos y cuántas horas hay que esperar antes de que pague',
  cyber_cover: 'recupere hoy un archivo importante desde su copia de seguridad, active la clave en dos pasos en el correo y en el banco, y pida a su corredor una cotización contra ataques informáticos',
  price_contracts: 'tome el próximo contrato que se renueva, añada una frase que mueva su precio con un índice público, y pida a su proveedor principal un precio fijo por 12 meses',
  variable_costs: 'haga una lista de lo que tendría que pagar aunque no vendiera nada, marque los dos gastos más grandes que podría pagar por horas o por uso y pida una cotización de cada uno',
  cross_training: 'pida a la persona que nadie puede reemplazar que escriba sus diez tareas de la semana, y que otra persona haga tres de ellas esta semana mientras ella mira',
  spare_equipment: 'elija la máquina que detendría las ventas si se dañara hoy y pida a su fabricante y a un taller independiente un contrato anual con tiempo de respuesta por escrito',
  second_channel: 'ponga esta semana sus cinco productos más vendidos en un sitio donde hoy no vende: su propia tienda en línea, una plataforma o un distribuidor',
  liability_insurance: 'pregunte a su corredor de seguros qué paga su póliza si un cliente se lastima o un producto falla, y qué deja por fuera; pida una cotización con un límite más alto',
};
export function firstStep(i: { protection: string; level: number; monday: string }, lang: WriteLang): string | null {
  if (lang === 'en') return i.monday.charAt(0).toLowerCase() + i.monday.slice(1).replace(/\.$/, '');
  const w = Object.hasOwn(FIRST_ES, i.protection) ? FIRST_ES[i.protection] : null;
  return Array.isArray(w) ? w[i.level - 1] ?? w[0] : w;
}
