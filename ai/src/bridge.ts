// The letter for the bridge: money agreed before it is needed, for the days of a hole that closes by itself. Core works out the hole (BreakingSet.bridge,
// or average.bridge for a year with no blow); here it becomes the facts of the letter, and who can be asked. The texts are in letters.ts.

import type { EventType } from './engine-port.ts';
import type { Fact } from './number-rule.ts';
import type { Lang } from './types.ts';

export type BridgeId = 'bridge_bank' | 'bridge_customer' | 'bridge_supplier';

/** What is read from the result of core. `blows`: positions in `library`, as in BreakingSet; empty for the hole of a normal year. */
export interface BridgeCase {
  bridge: { amount: number; days: number; from_date: string; to_date: string; text: string } | null;
  blows: number[];
  library: { type: EventType; target: string | null; made_of?: { type: EventType; target: string | null }[] | null }[];
  company: {
    name: string; currency: string; revenue_per_day: number;
    customers: { id: string; name: string; share: number; pays_in_days: number; crowd: boolean }[]; suppliers: { id: string; name: string; cost_rate: number }[];
  };
}
export interface BridgeLetter { task: BridgeId; to: string | null; facts: Fact[] }

/** The same figures as core/src/format.ts: three that count, and the sign of the currency when everybody knows it. */
function money(x: number, currency: string): string {
  let sign = currency;
  try { sign = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value ?? currency; } catch { /* the code is enough */ }
  const k = x < 1000 ? 1 : 10 ** (Math.floor(Math.log10(x)) - 2);
  return (/^[$€£¥]$/.test(sign) ? sign : `${currency} `) + (Math.round(x / k) * k).toLocaleString('en-US', { maximumFractionDigits: 0 });
}
const STOPS: EventType[] = ['premises_stop', 'cyberattack', 'channel_closed', 'key_person', 'supplier_fails'];

/** Who can be asked for the bridge, in the order of core: the bank, a supplier, the customer that owes. The bank always; the others only when what the
 *  company buys from the one, or what the other owes on a normal day, is at least the bridge. Empty when the hole has none. */
export function bridgeLetters({ bridge, blows, library, company }: BridgeCase): BridgeLetter[] {
  if (!bridge) return [];
  const events = blows.flatMap((b) => library[b].made_of ?? [library[b]]), types = [...new Set(events.map((e) => e.type))];
  const cuts = /cutting costs on (\d{1,2} \p{L}+)/u.exec(bridge.text)?.[1], back = types.includes('customer_late') ? 'late' : types.some((t) => STOPS.includes(t)) ? 'stop' : 'sales';
  const common = ([['COMPANY', company.name], ['BRIDGE', money(bridge.amount, company.currency)], ['BRIDGE_DAYS', String(bridge.days)], ['BRIDGE_FROM', bridge.from_date], ['BRIDGE_TO', bridge.to_date], ['BRIDGE_CUTS', cuts ?? ''], ['TESTED', types.join('+') || 'season'], ['BACK', back]] as const)
    .filter(([, value]) => value !== '').map(([id, value]) => ({ id, text: BRIDGE_MEANING[id], value }));
  const out: BridgeLetter[] = [{ task: 'bridge_bank', to: null, facts: common }];
  const total = company.customers.reduce((t, c) => t + c.share, 0) || 1, day = company.revenue_per_day;
  // a stop leaves nothing to buy, and a supplier that is part of the trouble is not the one to ask
  const seller = [...company.suppliers].sort((a, b) => b.cost_rate - a.cost_rate)[0];
  if (seller && back !== 'stop' && !events.some((e) => e.target === seller.id) && seller.cost_rate * day * bridge.days >= bridge.amount) out.push({ task: 'bridge_supplier', to: seller.name, facts: [...common, { id: 'SUPPLIER', text: BRIDGE_MEANING.SUPPLIER, value: seller.name }] });
  const owes = company.customers.find((c) => !c.crowd && events.some((e) => e.type === 'customer_late' && e.target === c.id));
  if (owes && (owes.share / total) * day * owes.pays_in_days >= bridge.amount) out.push({ task: 'bridge_customer', to: owes.name, facts: [...common, { id: 'CUSTOMER', text: BRIDGE_MEANING.CUSTOMER, value: owes.name }] });
  return out;
}
export const BRIDGE_MEANING = {
  COMPANY: 'name of the company', CUSTOMER: 'name of the customer', SUPPLIER: 'name of the supplier', BRIDGE: 'amount of the bridge to ask for', BRIDGE_DAYS: 'days that the bridge is needed', BRIDGE_FROM: 'first day of the bridge', BRIDGE_TO: 'day on which the company has money of its own again',
  BRIDGE_CUTS: 'day on which costs are cut in that year, when the amount counts on it', TESTED: 'what goes wrong in the year that was tested', BACK: 'what pays the bridge back',
};

// ---- what code says in the language of the letter -------------------------------------------------------------------------------

const WENT: Record<EventType | 'season', Record<Lang, string>> = {
  customer_lost: { en: 'a large customer stops buying', es: 'un cliente grande deja de comprar', pt: 'um cliente grande deixa de comprar', fr: "un gros client cesse d'acheter", de: 'ein großer Kunde kauft nicht mehr', hi: 'एक बड़ा ग्राहक खरीदना बंद कर देता है' },
  customer_late: { en: 'a large customer pays late', es: 'un cliente grande paga tarde', pt: 'um cliente grande paga tarde', fr: 'un gros client paie en retard', de: 'ein großer Kunde zahlt spät', hi: 'एक बड़ा ग्राहक देर से भुगतान करता है' },
  demand_fall: { en: 'sales fall', es: 'las ventas bajan', pt: 'as vendas caem', fr: 'les ventes baissent', de: 'der Umsatz geht zurück', hi: 'बिक्री घट जाती है' },
  supplier_fails: { en: 'a supplier cannot deliver', es: 'un proveedor no puede entregar', pt: 'um fornecedor não consegue entregar', fr: 'un fournisseur ne peut pas livrer', de: 'ein Lieferant kann nicht liefern', hi: 'एक सप्लायर माल नहीं दे पाता' },
  input_price: { en: 'what we buy gets dearer', es: 'sube el precio de lo que compramos', pt: 'sobe o preço do que compramos', fr: 'le prix de nos achats augmente', de: 'unsere Einkäufe werden teurer', hi: 'हमारी खरीद महंगी हो जाती है' },
  cyberattack: { en: 'our computers stop', es: 'se detienen nuestros sistemas', pt: 'os nossos sistemas param', fr: "nos ordinateurs s'arrêtent", de: 'unsere Computer stehen still', hi: 'हमारे कंप्यूटर बंद हो जाते हैं' },
  key_person: { en: 'a person that we depend on is missing', es: 'falta una persona de la que dependemos', pt: 'falta uma pessoa de quem dependemos', fr: 'une personne dont nous dépendons est absente', de: 'eine Person, auf die wir angewiesen sind, fällt aus', hi: 'जिस व्यक्ति पर हम निर्भर हैं वह उपलब्ध नहीं रहता' },
  credit_cut: { en: 'the credit line that we have today is not available', es: 'la línea de crédito que tenemos hoy no está disponible', pt: 'a linha de crédito que temos hoje não está disponível', fr: "la ligne de crédit que nous avons aujourd'hui n'est pas disponible", de: 'der heutige Kreditrahmen steht nicht zur Verfügung', hi: 'आज की क्रेडिट लाइन उपलब्ध नहीं रहती' },
  rates_up: { en: 'interest rates rise', es: 'suben los intereses', pt: 'os juros sobem', fr: "les taux d'intérêt montent", de: 'die Zinsen steigen', hi: 'ब्याज दरें बढ़ जाती हैं' },
  premises_stop: { en: 'our premises cannot be used', es: 'el local no se puede usar', pt: 'o espaço não pode ser usado', fr: 'nos locaux ne peuvent pas être utilisés', de: 'unsere Räume können nicht genutzt werden', hi: 'हमारी जगह इस्तेमाल नहीं हो पाती' },
  lawsuit: { en: 'we have a claim to pay', es: 'tenemos que pagar una reclamación', pt: 'temos de pagar uma reclamação', fr: 'nous devons payer une réclamation', de: 'wir müssen eine Forderung bezahlen', hi: 'हमें एक दावे का भुगतान करना पड़ता है' },
  channel_closed: { en: 'a platform that we sell through closes our account', es: 'una plataforma por la que vendemos cierra nuestra cuenta', pt: 'uma plataforma por onde vendemos fecha a nossa conta', fr: 'une plateforme par laquelle nous vendons ferme notre compte', de: 'eine Plattform, über die wir verkaufen, schließt unser Konto', hi: 'जिस प्लेटफॉर्म से हम बेचते हैं वह हमारा खाता बंद कर देता है' },
  staff_cost: { en: 'wages rise', es: 'suben los sueldos', pt: 'os salários sobem', fr: 'les salaires augmentent', de: 'die Löhne steigen', hi: 'वेतन बढ़ जाते हैं' },
  currency: { en: 'our currency gets weaker and what we buy gets dearer', es: 'nuestra moneda se debilita y sube el precio de lo que compramos', pt: 'a nossa moeda enfraquece e sobe o preço do que compramos', fr: "notre monnaie s'affaiblit et nos achats coûtent plus cher", de: 'unsere Währung wird schwächer, und unsere Einkäufe werden teurer', hi: 'हमारी मुद्रा कमजोर होती है और खरीद महंगी हो जाती है' },
  season: { en: 'sales are those of a normal year, with its slow months', es: 'las ventas son las de un año normal, con sus meses flojos', pt: 'as vendas são as de um ano normal, com os seus meses fracos', fr: "les ventes sont celles d'une année normale, avec ses mois creux", de: 'der Umsatz ist der eines normalen Jahres, mit seinen schwachen Monaten', hi: 'बिक्री एक सामान्य साल जैसी है, उसके मंदे महीनों के साथ' },
};
const PAYS: Record<'late' | 'stop' | 'sales', Record<Lang, string>> = {
  late: { en: 'the invoices of our customers, which in that year come later but do come', es: 'las facturas de nuestros clientes, que ese año llegan más tarde pero llegan', pt: 'as faturas dos nossos clientes, que nesse ano chegam mais tarde mas chegam', fr: 'les factures de nos clients, qui cette année-là sont réglées plus tard mais le sont', de: 'den Rechnungen unserer Kunden, die in diesem Jahr später, aber doch bezahlt werden', hi: 'ग्राहकों के उन बिलों से, जो उस साल देर से मिलते हैं पर मिलते हैं,' },
  stop: { en: 'our sales once we are working again', es: 'las ventas desde que volvemos a trabajar', pt: 'as vendas a partir do momento em que voltamos a trabalhar', fr: 'les ventes dès la reprise du travail', de: 'den Verkäufen, sobald wir wieder arbeiten', hi: 'काम दोबारा शुरू होने के बाद की बिक्री से' },
  sales: { en: 'what our customers pay us over those months', es: 'lo que nos pagan nuestros clientes en esos meses', pt: 'o que os nossos clientes nos pagam nesses meses', fr: 'ce que nos clients nous paient pendant ces mois', de: 'dem, was unsere Kunden in diesen Monaten zahlen', hi: 'उन महीनों में ग्राहकों से मिलने वाले पैसे से' },
};
const AND: Record<Lang, string> = { en: ' and ', es: ' y ', pt: ' e ', fr: ' et ', de: ' und ', hi: ' और ' };
const IN_ENGLISH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS: Record<Exclude<Lang, 'en'>, string> = {
  es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', pt: 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro', fr: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
  de: 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember', hi: 'जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर',
};
/** «1 March» in the language of the letter. */
export function dateIn(date: string, lang: Lang): string {
  const m = /^(\d{1,2}) (\p{L}+)$/u.exec(date), at = m ? IN_ENGLISH.indexOf(m[2]) : -1;
  if (!m || at < 0 || lang === 'en') return date;
  const month = MONTHS[lang].split(' ')[at];
  return lang === 'es' || lang === 'pt' ? `${m[1]} de ${month}` : lang === 'de' ? `${m[1]}. ${month}` : lang === 'fr' && m[1] === '1' ? `1er ${month}` : `${m[1]} ${month}`;
}
/** The facts of the bridge travel as codes and are said here; any other value stays as it is. */
export function bridgeSaid(f: Fact, lang: Lang): string {
  if (f.id === 'BRIDGE_FROM' || f.id === 'BRIDGE_TO' || f.id === 'BRIDGE_CUTS') return dateIn(f.value, lang);
  if (f.id === 'BACK') return Object.hasOwn(PAYS, f.value) ? PAYS[f.value as keyof typeof PAYS][lang] : f.value;
  if (f.id !== 'TESTED' || !f.value.split('+').every((x) => Object.hasOwn(WENT, x))) return f.value;
  const all = f.value.split('+').map((x) => WENT[x as EventType][lang]), last = all.pop()!, said = all.length > 0 ? all.join(', ') + AND[lang] + last : last;
  return lang === 'de' ? said.charAt(0).toUpperCase() + said.slice(1) : said;                       // in German it follows a colon
}
