// Job 4: the summary for the owner and the letters that start the plan. The model writes the words, the
// facts put the figures; a text that breaks the number rule twice gives way to one written by hand.

import { fill, numberRule, type Breach, type Fact, type Filled } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { ProviderError } from './providers.ts';
import { LANGUAGE } from './interviewer.ts';
import type { Lang, Message, Provider } from './types.ts';

export type { Fact } from './number-rule.ts';
export type LetterId = 'bank_credit_line' | 'customer_shorter_terms' | 'second_supplier' | 'insurance_quote' | 'landlord_terms' | 'supplier_longer_terms';
export type TaskId = 'summary' | LetterId;

/** Ids the hand-written texts know. Any other fact may be given as well: the model can use it. */
export const FACT_MEANING: Record<string, string> = {
  S1: 'share of simulated years the company survives as it is today', S2: 'day of the year on which it usually runs out of money when it fails', S3: 'what most often brings it down',
  S4: 'share of simulated years it would survive with the plan', S5: 'cost of the plan per year', S6: 'first measure of the plan',
  COMPANY: 'name of the company', CUSTOMER: 'name of the customer', SUPPLIER: 'name of the supplier', INPUT: 'what is bought', LIMIT: 'amount of the credit line', DAYS_NOW: 'days of payment today', DAYS_WANTED: 'days of payment asked for',
  DISCOUNT: 'discount offered for paying early', COVER: 'what the insurance should cover', AMOUNT: 'amount to be insured or bought', RENT: 'rent per month',
};
const TASKS: Record<TaskId, string> = {
  summary: 'summary for the owner: how much the company withstands, what brings it down first, what the plan changes and what to do first',
  bank_credit_line: 'letter to the bank asking for a credit line agreed now, while the company does not need it',
  customer_shorter_terms: 'letter to a customer asking them to pay sooner, with something offered in return if the facts have it',
  second_supplier: 'letter to a possible second supplier asking for prices, terms and how fast they could deliver',
  insurance_quote: 'letter to an insurer or broker asking for a quote',
  landlord_terms: 'letter to the landlord asking to agree in writing what happens to the rent if the premises cannot be used or sales stop',
  supplier_longer_terms: 'letter to a supplier asking for more time to pay',
};

export interface Advice extends Filled { by: 'model' | 'hand'; provider: string; tries: number; breaches: Breach[][]; note: string }

const PROMISE = /guarant|garanti|garantiz|garantid|garantiert|\u0917\u093e\u0930\u0902\u091f\u0940|\u0917\u093e\u0930\u0928\u094d\u091f\u0940|risk[- ]free|sin riesgo|sem risco|sans risque|risikofrei/i;
const CONTACT = /https?:|www\.|\S@\S|<[a-z/!]/i;

/** The checks every text of the model goes through before anybody sees it. */
export function checkText(text: string, facts: Fact[], lang: Lang, task: TaskId): Breach[] {
  const r = numberRule(text, facts, lang);
  const out = [...r.breaches];
  const promise = PROMISE.exec(text), contact = CONTACT.exec(text);
  if (promise) out.push({ what: 'no-text', piece: `promise: ${promise[0]}` });
  if (contact) out.push({ what: 'no-text', piece: `link or address: ${contact[0]}` });
  if (text.length > 1400) out.push({ what: 'no-text', piece: 'too long' });
  if (task === 'summary' && facts.length > 0 && r.used.length === 0) out.push({ what: 'no-text', piece: 'no fact was used' });
  return out;
}

export async function advise(task: TaskId, facts: Fact[], provider: Provider, lang: Lang = 'en', signal?: AbortSignal): Promise<Advice> {
  const known = facts.filter((f) => /^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(f.id));
  const breaches: Breach[][] = [];
  const note = NOTE[lang];
  let tries = 0;
  if (provider.where !== 'none') {
    let withValues = true;
    const messages = (): Message[] => [
      { role: 'system', content: PROMPTS.adviser },
      { role: 'user', content: JSON.stringify({ language: LANGUAGE[lang], task: TASKS[task], facts: known.map((f) => ({ id: f.id, means: f.text, ...(withValues ? { value: f.value } : {}) })) }), carries: withValues ? ['company'] : [] },
    ];
    let last = '';
    while (tries < 2) {
      const again: Message[] = last === '' ? [] : [
        { role: 'assistant', content: last, carries: withValues ? ['company'] : [] },
        { role: 'user', content: `The program refused that text: ${breaches[breaches.length - 1].slice(0, 6).map((b) => `${b.what} «${b.piece}»`).join('; ')}. Write it again. Figures only as ids between double braces.` },
      ];
      try { last = (await provider.ask([...messages(), ...again], { maxTokens: 500, signal })).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); }
      catch (e) {
        // Nobody agreed to send figures of the company: the text can be written without seeing them.
        if (withValues && e instanceof ProviderError && (e.code === 'consent' || /consent/.test(e.message))) { withValues = false; continue; }
        break;
      }
      tries++;
      const bad = checkText(last, known, lang, task);
      if (bad.length === 0) return { ...fill(last, known), by: 'model', provider: provider.id, tries, breaches, note };
      breaches.push(bad);
    }
  }
  return { ...byHand(task, known, lang), by: 'hand', provider: 'none', tries, breaches, note };
}

/** The text written by hand. A sentence whose facts are missing is left out. */
export function byHand(task: TaskId, facts: Fact[], lang: Lang = 'en'): Filled {
  const ids = new Set(facts.map((f) => f.id));
  const lines = task === 'summary' ? SUMMARY[lang] : (LETTERS[lang] ?? LETTERS.en!)[task];
  const text = lines.map((l) => l.split(' ~ ').filter((s) => [...s.matchAll(/\{\{(\w+)\}\}/g)].every((m) => ids.has(m[1]))).join(' ')).filter((l) => l !== '');
  return fill(text.join(task === 'summary' ? ' ' : '\n\n'), facts);
}

const NOTE: Record<Lang, string> = {
  en: 'This is a simulation, not a forecast and not financial advice. You decide.', es: 'Es una simulación, no un pronóstico ni asesoría financiera. Tú decides.', pt: 'É uma simulação, não uma previsão nem aconselhamento financeiro. A decisão é sua.',
  fr: "C'est une simulation, pas une prévision ni un conseil financier. C'est vous qui décidez.", de: 'Das ist eine Simulation, keine Vorhersage und keine Finanzberatung. Sie entscheiden.', hi: 'यह एक सिमुलेशन है, भविष्यवाणी या वित्तीय सलाह नहीं। फैसला आपका है।',
};

// Sentences are separated by « ~ » so that each one can be left out by itself.
const SUMMARY: Record<Lang, string[]> = {
  en: ['As it is today, the company gets through {{S1}} of the bad years we simulated. ~ When it fails, it usually runs out of money around day {{S2}}. ~ What most often brings it down is {{S3}}. ~ With the plan below it would get through {{S4}}. ~ The plan costs about {{S5}} a year. ~ Start with this: {{S6}}.', 'Look at the figures marked as typical first: changing them for yours makes the result more accurate.'],
  es: ['Tal como está hoy, la empresa supera {{S1}} de los años malos que simulamos. ~ Cuando no aguanta, suele quedarse sin dinero hacia el día {{S2}}. ~ Lo que más veces la tumba es {{S3}}. ~ Con el plan de abajo superaría {{S4}}. ~ El plan cuesta cerca de {{S5}} al año. ~ Empieza por esto: {{S6}}.', 'Revisa primero las cifras marcadas como típicas: al cambiarlas por las tuyas, el resultado mejora.'],
  pt: ['Como está hoje, a empresa supera {{S1}} dos anos ruins que simulámos. ~ Quando não aguenta, costuma ficar sem dinheiro por volta do dia {{S2}}. ~ O que mais vezes a derruba é {{S3}}. ~ Com o plano abaixo superaria {{S4}}. ~ O plano custa cerca de {{S5}} por ano. ~ Comece por isto: {{S6}}.', 'Veja primeiro os números marcados como típicos: ao trocá-los pelos seus, o resultado melhora.'],
  fr: ["Dans son état actuel, l'entreprise traverse {{S1}} des mauvaises années simulées. ~ Quand elle ne tient pas, elle se retrouve en général sans argent vers le jour {{S2}}. ~ Ce qui la fait tomber le plus souvent : {{S3}}. ~ Avec le plan ci-dessous, elle en traverserait {{S4}}. ~ Le plan coûte environ {{S5}} par an. ~ Commencez par ceci : {{S6}}.", 'Regardez d\'abord les chiffres marqués comme typiques : en mettant les vôtres, le résultat devient plus juste.'],
  de: ['So wie er heute dasteht, übersteht der Betrieb {{S1}} der simulierten schlechten Jahre. ~ Wenn er es nicht schafft, geht ihm das Geld meist um Tag {{S2}} aus. ~ Am häufigsten bringt ihn das zu Fall: {{S3}}. ~ Mit dem Plan unten würde er {{S4}} überstehen. ~ Der Plan kostet etwa {{S5}} im Jahr. ~ Beginnen Sie damit: {{S6}}.', 'Sehen Sie zuerst die als typisch markierten Zahlen an: Mit Ihren eigenen wird das Ergebnis genauer.'],
  hi: ['आज की हालत में कारोबार हमारे बनाए बुरे सालों में से {{S1}} पार कर लेता है। ~ जब नहीं टिकता, तो पैसा आम तौर पर दिन {{S2}} के आसपास खत्म होता है। ~ सबसे ज्यादा बार इसे गिराने वाली वजह है: {{S3}}। ~ नीचे की योजना के साथ यह {{S4}} पार कर लेता। ~ योजना का सालाना खर्च करीब {{S5}} है। ~ यहां से शुरू करें: {{S6}}।', 'पहले वे आंकड़े देखें जिन पर सामान्य लिखा है: अपने आंकड़े डालने से नतीजा ज्यादा सही होता है।'],
};

const LETTERS: Partial<Record<Lang, Record<LetterId, string[]>>> = {
  en: {
    bank_credit_line: ['Dear Sir or Madam,', 'We would like to agree a credit line for our business now, while we do not need it, so that a bad month does not catch us without cash. ~ The amount we have in mind is {{LIMIT}}.', 'We have run a stress test of the company and can share it with you. ~ As it is today, the company gets through {{S1}} of the bad years simulated. ~ With the line and the rest of the plan it would get through {{S4}}.', 'Could you tell us the conditions, the yearly cost of keeping the line open, and the papers you need?', 'Kind regards,\n{{COMPANY}}'],
    customer_shorter_terms: ['Dear {{CUSTOMER}},', 'Thank you for working with us. We are putting our cash in order and would like to talk about the time our invoices take to be paid. ~ Today that is about {{DAYS_NOW}} days. ~ We would like to propose {{DAYS_WANTED}} days for the next orders.', 'In return we can offer a discount of {{DISCOUNT}} on invoices paid within that time.', 'If this suits you, we can start with the next invoice. If another way works better for you, we would be glad to hear it.', 'Kind regards,\n{{COMPANY}}'],
    second_supplier: ['Dear Sir or Madam,', 'We are looking for a second supplier so that we do not depend on only one. ~ What we buy is {{INPUT}}. ~ We buy about {{AMOUNT}} a month.', 'Could you send us your prices, the smallest order you accept, your payment terms, and how soon you could deliver if we needed it at short notice?', 'We would start with a small regular order, so that both sides know each other before there is a hurry.', 'Kind regards,\n{{COMPANY}}'],
    insurance_quote: ['Dear Sir or Madam,', 'We would like a quote for insurance for our business. ~ What we want to cover is {{COVER}}. ~ The amount we have in mind is {{AMOUNT}}.', 'Please tell us the yearly price, what is left out, how long we would wait before the first payment, and what papers you would ask for in a claim.', 'We are comparing several offers and will decide soon.', 'Kind regards,\n{{COMPANY}}'],
    landlord_terms: ['Dear Sir or Madam,', 'We value the premises and want to stay. We are preparing the business for a bad year and would like to agree with you, in writing and in advance, what would happen if the premises could not be used. ~ Our rent today is {{RENT}} a month.', 'Our proposal is that the rent stops while the premises cannot be used, and that in a serious fall of sales part of it can be moved to later months.', 'Could we meet to talk about it?', 'Kind regards,\n{{COMPANY}}'],
    supplier_longer_terms: ['Dear {{SUPPLIER}},', 'We are happy with your service and want to keep buying from you. To keep our cash steady, we would like to have more time to pay. ~ Today we pay in {{DAYS_NOW}} days. ~ We would like to move to {{DAYS_WANTED}} days.', 'We can commit to regular orders in exchange. ~ We buy about {{AMOUNT}} a month from you.', 'Please tell us whether this is possible, or what would make it possible.', 'Kind regards,\n{{COMPANY}}'],
  },
  es: {
    bank_credit_line: ['Buenos días:', 'Queremos acordar una línea de crédito para el negocio ahora, cuando no la necesitamos, para que un mal mes no nos encuentre sin caja. ~ El monto que tenemos en mente es {{LIMIT}}.', 'Hicimos una prueba de resistencia de la empresa y podemos compartirla. ~ Tal como está hoy, la empresa supera {{S1}} de los años malos simulados. ~ Con la línea y el resto del plan superaría {{S4}}.', '¿Nos pueden indicar las condiciones, lo que cuesta al año mantener la línea abierta y los papeles que necesitan?', 'Cordialmente,\n{{COMPANY}}'],
    customer_shorter_terms: ['Buenos días, {{CUSTOMER}}:', 'Gracias por trabajar con nosotros. Estamos ordenando la caja y queremos hablar del tiempo en que se pagan nuestras facturas. ~ Hoy son unos {{DAYS_NOW}} días. ~ Queremos proponerles {{DAYS_WANTED}} días para los próximos pedidos.', 'A cambio podemos ofrecer un descuento de {{DISCOUNT}} en las facturas pagadas en ese plazo.', 'Si les parece bien, empezamos con la próxima factura. Si les conviene otra forma, con gusto la escuchamos.', 'Cordialmente,\n{{COMPANY}}'],
    second_supplier: ['Buenos días:', 'Buscamos otro proveedor para no depender de uno solo. ~ Lo que compramos es {{INPUT}}. ~ Compramos cerca de {{AMOUNT}} al mes.', '¿Nos pueden enviar sus precios, el pedido mínimo, sus condiciones de pago y en cuánto tiempo podrían entregar si lo necesitáramos con urgencia?', 'Empezaríamos con un pedido pequeño y regular, para conocernos antes de que haya prisa.', 'Cordialmente,\n{{COMPANY}}'],
    insurance_quote: ['Buenos días:', 'Queremos cotizar un seguro para el negocio. ~ Lo que queremos cubrir es {{COVER}}. ~ El monto que tenemos en mente es {{AMOUNT}}.', 'Por favor indíquennos el precio al año, lo que queda por fuera, cuánto se espera hasta el primer pago y qué papeles piden en un reclamo.', 'Estamos comparando varias ofertas y decidiremos pronto.', 'Cordialmente,\n{{COMPANY}}'],
    landlord_terms: ['Buenos días:', 'El local nos sirve y queremos seguir en él. Estamos preparando el negocio para un año malo y nos gustaría acordar por escrito, desde ahora, qué pasaría si el local no se pudiera usar. ~ Hoy el arriendo es de {{RENT}} al mes.', 'Proponemos que el arriendo se detenga mientras el local no se pueda usar y que, si las ventas caen mucho, una parte pueda pasar a meses posteriores.', '¿Podemos reunirnos para hablarlo?', 'Cordialmente,\n{{COMPANY}}'],
    supplier_longer_terms: ['Buenos días, {{SUPPLIER}}:', 'Estamos contentos con su servicio y queremos seguir comprándoles. Para mantener la caja estable, nos gustaría tener más tiempo para pagar. ~ Hoy pagamos a {{DAYS_NOW}} días. ~ Nos gustaría pasar a {{DAYS_WANTED}} días.', 'A cambio podemos comprometernos con pedidos regulares. ~ Les compramos cerca de {{AMOUNT}} al mes.', 'Cuéntennos si es posible, o qué lo haría posible.', 'Cordialmente,\n{{COMPANY}}'],
  },
};
/** Languages with letters written by hand; the others fall back on English. */
export const LETTER_LANGS = Object.keys(LETTERS) as Lang[];
