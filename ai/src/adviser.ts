// Job 4: the summary for the owner and the letters that start the plan. The model writes the words, the
// facts put the figures; a text that breaks the number rule twice gives way to one written by hand.

import { fill, numberRule, type Breach, type Fact, type Filled } from './number-rule.ts';
import { forbiddenClaims } from './claims.ts';
import { PROMPTS } from './prompts.ts';
import { ProviderError } from './providers.ts';
import { LANGUAGE } from './interviewer.ts';
import { wrongMeaning } from './meaning.ts';
import type { Draft, Lang, Message, Provider } from './types.ts';

export type { Fact } from './number-rule.ts';
export type LetterId = 'bank_credit_line' | 'customer_shorter_terms' | 'second_supplier' | 'insurance_quote' | 'landlord_terms' | 'supplier_longer_terms';
export type TaskId = 'summary' | LetterId;

/** The facts of core/src/facts.ts, and a few that only the person can give. */
export const FACT_MEANING: Record<string, string> = {
  S1: 'simulated years the company gets through as it is today, such as «71 of 100»', S2: 'day of the year on which it usually runs out of cash, when it does', S3: 'blow most often behind the years that run out',
  S4: 'simulated years it would get through with the plan', S5: 'price of the plan in the first year', S6: 'first measure of the plan: a whole sentence, to put after a colon', PLAN: 'what the plan holds', PRICE_NEXT: 'price of the plan in each following year', READY: 'days until the whole plan is in place', APART: 'money borrowed and kept apart as a reserve, besides the price of the plan',
  AVERAGE_DATE: 'date on which cash runs out if nothing changes and no blow falls', SET_DATE: 'date on which cash runs out with the likeliest set of blows',
  COMPANY: 'name of the company', CUSTOMER: 'name of the customer', SUPPLIER: 'name of the supplier', INPUT: 'what is bought', LIMIT: 'amount of the credit line', DAYS_NOW: 'days the customer takes to pay today', DAYS_WANTED: 'days of payment asked of the customer',
  SUPPLIER_DAYS_NOW: 'days the company takes to pay the supplier today', SUPPLIER_DAYS_WANTED: 'days asked of the supplier',
  DISCOUNT: 'discount offered for paying early', COVER: 'what the insurance should cover', AMOUNT: 'amount to be insured', BOUGHT: 'what is bought from them per month', RENT: 'rent per month',
};
/** Each text sees only the facts that belong to it: the days of the customer have no place in the letter to the supplier. */
export const FACTS_OF: Record<TaskId, string[]> = {
  summary: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'APART', 'AVERAGE_DATE', 'SET_DATE', 'READY', 'PRICE_NEXT'],
  bank_credit_line: ['COMPANY', 'LIMIT', 'S1', 'S4'], customer_shorter_terms: ['COMPANY', 'CUSTOMER', 'DAYS_NOW', 'DAYS_WANTED', 'DISCOUNT'], second_supplier: ['COMPANY', 'INPUT', 'BOUGHT'],
  insurance_quote: ['COMPANY', 'COVER', 'AMOUNT'], landlord_terms: ['COMPANY', 'RENT'], supplier_longer_terms: ['COMPANY', 'SUPPLIER', 'SUPPLIER_DAYS_NOW', 'SUPPLIER_DAYS_WANTED', 'BOUGHT'],
};
const TASKS: Record<TaskId, string> = {
  summary: 'summary for the owner: how many simulated years the company gets through, what most often makes it run out of cash, what the plan changes and what to do first',
  bank_credit_line: 'letter to the bank asking for a credit line agreed now, while the company does not need it',
  customer_shorter_terms: 'letter to a customer asking them to pay sooner, with something offered in return if the facts have it',
  second_supplier: 'letter to a possible second supplier asking for prices, terms and how fast they could deliver',
  insurance_quote: 'letter to an insurer or broker asking for a quote',
  landlord_terms: 'letter to the landlord asking to agree in writing what happens to the rent if the premises cannot be used or sales stop',
  supplier_longer_terms: 'letter to a supplier asking for more time to pay',
};

export interface Advice extends Filled { by: 'model' | 'hand'; provider: string; tries: number; breaches: Breach[][]; note: string }

const ENGLISH = /(?<![\p{L}\p{M}])(?:the|and|your|with|when|which|most|this|that|would|years?|\p{L}{3,}ly)(?![\p{L}\p{M}])/iu;
const CONTACT = /https?:|www\.|\S@\S|<[a-z/!]/i;

/** The checks every text of the model goes through before anybody sees it. */
export function checkText(text: string, facts: Fact[], lang: Lang, task: TaskId): Breach[] {
  const r = numberRule(text, facts, lang);
  const out = [...r.breaches];
  const contact = CONTACT.exec(text);
  // small models slip into English in the middle of a sentence («lo que más frequently provoca»)
  const slip = lang === 'en' || lang === 'hi' ? null : ENGLISH.exec(text.replace(/\{\{.*?\}\}/g, ' '));
  if (slip) out.push({ what: 'other-language', piece: slip[0] });
  for (const w of forbiddenClaims(text, lang)) out.push({ what: 'forbidden-word', piece: w });
  for (const w of wrongMeaning(text, lang)) out.push({ what: 'wrong-meaning', piece: w });
  if (contact) out.push({ what: 'no-text', piece: `link or address: ${contact[0]}` });
  if (text.length > 1400) out.push({ what: 'no-text', piece: 'too long' });
  if (task === 'summary' && facts.length > 0 && r.used.length === 0) out.push({ what: 'no-text', piece: 'no fact was used' });
  return out;
}

export async function advise(task: TaskId, facts: Fact[], provider: Provider, lang: Lang = 'en', signal?: AbortSignal): Promise<Advice> {
  const known = sane(task, facts.filter((f) => FACTS_OF[task].includes(f.id))).map((f) => ({ ...f, value: ofHundred(f.value, lang) }));
  const breaches: Breach[][] = [];
  const note = NOTE[lang];
  let tries = 0;
  if (provider.where !== 'none') {
    let withValues = true;
    while (tries < 2) {
      const vars: AdviceVars = { task, lang, facts: known.map((f) => ({ id: f.id, ...(withValues ? { value: f.value } : {}) })), ...(breaches.length > 0 ? { refused: breaches[breaches.length - 1].slice(0, 6) } : {}) };
      let text: string;
      try { text = tidyText(await provider.ask(adviceMessages(vars), { maxTokens: 500, signal, job: { name: 'advise', vars } })); }
      catch (e) {
        // Nobody agreed to send figures of the company: the text can be written without seeing them.
        if (withValues && e instanceof ProviderError && (e.code === 'consent' || /consent/.test(e.message))) { withValues = false; continue; }
        // The hosted function runs the same checks and sends back what it refused instead of the text.
        if (e instanceof ProviderError && e.code === 'refused-text') { tries++; breaches.push(e.refused as Breach[]); continue; }
        break;
      }
      tries++;
      const bad = checkText(text, known, lang, task);
      if (bad.length === 0) return { ...fill(text, known), by: 'model', provider: provider.id, tries, breaches, note };
      breaches.push(bad);
    }
  }
  return { ...byHand(task, known, lang), by: 'hand', provider: 'none', tries, breaches, note };
}

/** The model gets the verb as well: left alone, a small one says «reaches» or «meets», which means nothing here. */
const SAY_S1: Record<Lang, string> = {
  en: 'gets through {{S1}} simulated years', es: 'supera {{S1}} años simulados', pt: 'supera {{S1}} anos simulados', fr: 'traverse {{S1}} années simulées', de: 'übersteht {{S1}} simulierten Jahren', hi: 'बनाए गए सालों में से {{S1}} पार कर लेता है',
};

export interface AdviceVars { task: TaskId; lang: Lang; facts: { id: string; value?: string }[]; refused?: Breach[] }
export const tidyText = (s: string): string => s.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

/** The meaning of each fact is ours: only its id and its value travel. */
export function adviceMessages({ task, lang, facts, refused }: AdviceVars): Message[] {
  const carries: Message['carries'] = facts.some((f) => f.value !== undefined) ? ['company'] : [];
  return [
    { role: 'system', content: PROMPTS.adviser },
    { role: 'user', content: JSON.stringify({ language: LANGUAGE[lang], task: TASKS[task], ...(facts.some((f) => f.id === 'S1') ? { say_S1_with_these_words: SAY_S1[lang] } : {}), facts: facts.map((f) => ({ id: f.id, means: FACT_MEANING[f.id], ...(f.value !== undefined ? { value: f.value } : {}) })) }), carries },
    ...(refused ? [{ role: 'user' as const, content: `The program refused a first text: ${refused.map((b) => `${b.what} «${b.piece}»`).join('; ')}. Write it without that. Figures only as ids between double braces.` }] : []),
  ];
}

/** «71 of 100» in the language of the text; core writes its values in English. */
function ofHundred(value: string, lang: Lang): string {
  const m = /^([\d.,]+) of ([\d.,]+)$/.exec(value);
  if (!m || lang === 'en') return value;
  return lang === 'hi' ? `${m[2]} \u092e\u0947\u0902 \u0938\u0947 ${m[1]}` : `${m[1]} ${{ es: 'de', pt: 'de', fr: 'sur', de: 'von' }[lang]} ${m[2]}`;
}

const ARTICLE = /^(?:the|a|an|our|my|el|la|los|las|un|una|mi|nuestr[oa]|o|os|as|um|uma|le|les|une|notre|mon|ma|der|die|das|ein|eine|unser|unsere|mein|meine) /i;
/** What each supplier sells, by its id in the Company: the page puts it in `context.buys`, and core makes the fact INPUT of it. */
export function buysOf(draft: Draft, company: { suppliers: { id: string; name: string }[] }): Record<string, string> {
  return Object.fromEntries(company.suppliers.flatMap((s) => { const what = draft.suppliers.find((d) => d.name === s.name)?.what; return what ? [[s.id, what]] : []; }));
}

/** A letter that asks for more time cannot ask for fewer days: terms that point the wrong way are left out. */
function sane(task: TaskId, all: Fact[]): Fact[] {
  // «The butcher» describes somebody, it is not a name to greet with
  const facts = all.filter((f) => !((f.id === 'CUSTOMER' || f.id === 'SUPPLIER') && ARTICLE.test(f.value)));
  const days = (id: string) => Number(/\d+/.exec(facts.find((f) => f.id === id)?.value ?? '')?.[0] ?? NaN);
  if (task === 'supplier_longer_terms' && days('SUPPLIER_DAYS_WANTED') <= days('SUPPLIER_DAYS_NOW')) return facts.filter((f) => f.id !== 'SUPPLIER_DAYS_WANTED');
  if (task === 'customer_shorter_terms' && days('DAYS_WANTED') >= days('DAYS_NOW')) return facts.filter((f) => f.id !== 'DAYS_WANTED');
  return facts;
}

/** The text written by hand. A sentence whose facts are missing is left out. */
export function byHand(task: TaskId, facts: Fact[], lang: Lang = 'en'): Filled {
  const ids = new Set(facts.map((f) => f.id));
  const lines = task === 'summary' ? SUMMARY[lang] : (LETTERS[lang] ?? LETTERS.en!)[task];
  // without a name, the greeting that serves for anybody
  const greeting = task !== 'summary' && lines[0].includes('{{') && !ids.has(/\{\{(\w+)\}\}/.exec(lines[0])![1]) ? [(LETTERS[lang] ?? LETTERS.en!).second_supplier[0], ...lines.slice(1)] : lines;
  const text = greeting.map((l) => l.split(' ~ ').filter((s) => [...s.matchAll(/\{\{(\w+)\}\}/g)].every((m) => ids.has(m[1]))).join(' ')).filter((l) => l !== '');
  return fill(text.join(task === 'summary' ? ' ' : '\n\n'), facts);
}

const NOTE: Record<Lang, string> = {
  en: 'This is a simulation, not a forecast and not financial advice. You decide.', es: 'Es una simulación, no un pronóstico ni asesoría financiera. Tú decides.', pt: 'É uma simulação, não uma previsão nem aconselhamento financeiro. A decisão é sua.',
  fr: "C'est une simulation, pas une prévision ni un conseil financier. C'est vous qui décidez.", de: 'Das ist eine Simulation, keine Vorhersage und keine Finanzberatung. Sie entscheiden.', hi: 'यह एक सिमुलेशन है, भविष्यवाणी या वित्तीय सलाह नहीं। फैसला आपका है।',
};

// Sentences are separated by « ~ » so that each one can be left out by itself.
const SUMMARY: Record<Lang, string[]> = {
  en: ['As it is today, the company gets through {{S1}} simulated years. ~ When it runs out of cash, it is usually around day {{S2}}. ~ What most often makes it run out of cash is this: {{S3}}. ~ With the plan below it would get through {{S4}}. ~ The plan costs about {{S5}} in the first year. ~ It also keeps {{APART}} apart as a reserve. ~ Start with this: {{S6}}.', 'Look first at the figures marked as typical: changing them for yours makes the result more accurate.'],
  es: ['Tal como está hoy, la empresa supera {{S1}} años simulados. ~ Cuando se queda sin caja, suele ser hacia el día {{S2}}. ~ Lo que más veces la deja sin caja es esto: {{S3}}. ~ Con el plan de abajo superaría {{S4}}. ~ El plan cuesta cerca de {{S5}} el primer año. ~ Además guarda {{APART}} aparte como reserva. ~ Empieza por esto: {{S6}}.', 'Revisa primero las cifras marcadas como típicas: al cambiarlas por las tuyas, el resultado mejora.'],
  pt: ['Como está hoje, a empresa supera {{S1}} anos simulados. ~ Quando fica sem caixa, costuma ser por volta do dia {{S2}}. ~ O que mais vezes a deixa sem caixa é isto: {{S3}}. ~ Com o plano abaixo superaria {{S4}}. ~ O plano custa cerca de {{S5}} no primeiro ano. ~ Além disso, guarda {{APART}} à parte como reserva. ~ Comece por isto: {{S6}}.', 'Veja primeiro os números marcados como típicos: ao trocá-los pelos seus, o resultado melhora.'],
  fr: ["Telle qu'elle est aujourd'hui, l'entreprise traverse {{S1}} années simulées. ~ Quand elle se retrouve sans argent, c'est en général vers le jour {{S2}}. ~ Ce qui la laisse le plus souvent sans argent : {{S3}}. ~ Avec le plan ci-dessous, elle en traverserait {{S4}}. ~ Le plan coûte environ {{S5}} la première année. ~ Il garde aussi {{APART}} de côté comme réserve. ~ Commencez par ceci : {{S6}}.", "Regardez d'abord les chiffres marqués comme typiques : en mettant les vôtres, le résultat devient plus juste."],
  de: ['So wie er heute dasteht, übersteht der Betrieb {{S1}} simulierten Jahren. ~ Wenn ihm das Geld ausgeht, dann meist um Tag {{S2}}. ~ Am häufigsten geht ihm deshalb das Geld aus: {{S3}}. ~ Mit dem Plan unten würde er {{S4}} überstehen. ~ Der Plan kostet im ersten Jahr etwa {{S5}}. ~ Außerdem legt er {{APART}} als Reserve zur Seite. ~ Beginnen Sie damit: {{S6}}.', 'Sehen Sie zuerst die als typisch markierten Zahlen an: Mit Ihren eigenen wird das Ergebnis genauer.'],
  hi: ['आज की हालत में कारोबार बनाए गए सालों में से {{S1}} पार कर लेता है। ~ जब पैसा खत्म होता है, तो आम तौर पर दिन {{S2}} के आसपास। ~ सबसे ज्यादा बार पैसा खत्म होने की वजह यह है: {{S3}}। ~ नीचे की योजना के साथ यह {{S4}} पार कर लेता। ~ योजना का पहले साल का खर्च करीब {{S5}} है। ~ इसके अलावा {{APART}} रिजर्व के तौर पर अलग रखा जाता है। ~ यहां से शुरू करें: {{S6}}।', 'पहले वे आंकड़े देखें जिन पर सामान्य लिखा है: अपने आंकड़े डालने से नतीजा ज्यादा सही होता है।'],
};

const LETTERS: Partial<Record<Lang, Record<LetterId, string[]>>> = {
  en: {
    bank_credit_line: ['Dear Sir or Madam,', 'We would like to agree a credit line for our business now, while we do not need it, so that a bad month does not catch us without cash. ~ The amount we have in mind is {{LIMIT}}.', 'We have run a stress test of the company and can share it with you. ~ As it is today, it gets through {{S1}} simulated years. ~ With the line and the rest of the plan it would get through {{S4}}.', 'Could you tell us the conditions, the yearly cost of keeping the line open, and the papers you need?', 'Kind regards,\n{{COMPANY}}'],
    customer_shorter_terms: ['Dear {{CUSTOMER}},', 'Thank you for working with us. We are putting our cash in order and would like to talk about the time our invoices take to be paid. ~ Today that is about {{DAYS_NOW}} days. ~ We would like to propose {{DAYS_WANTED}} days for the next orders.', 'In return we can offer a discount of {{DISCOUNT}} on invoices paid within that time.', 'If this suits you, we can start with the next invoice. If another way works better for you, we would be glad to hear it.', 'Kind regards,\n{{COMPANY}}'],
    second_supplier: ['Dear Sir or Madam,', 'We are looking for a second supplier so that we do not depend on only one. ~ What we buy is {{INPUT}}. ~ We buy about {{BOUGHT}} a month.', 'Could you send us your prices, the smallest order you accept, your payment terms, and how soon you could deliver if we needed it at short notice?', 'We would start with a small regular order, so that both sides know each other before there is a hurry.', 'Kind regards,\n{{COMPANY}}'],
    insurance_quote: ['Dear Sir or Madam,', 'We would like a quote for insurance for our business. ~ What we want to cover is {{COVER}}. ~ The amount we have in mind is {{AMOUNT}}.', 'Please tell us the yearly price, what is left out, how long we would wait before the first payment, and what papers you would ask for in a claim.', 'We are comparing several offers and will decide soon.', 'Kind regards,\n{{COMPANY}}'],
    landlord_terms: ['Dear Sir or Madam,', 'We value the premises and want to stay. We are preparing the business for a bad year and would like to agree with you, in writing and in advance, what would happen if the premises could not be used. ~ Our rent today is {{RENT}} a month.', 'Our proposal is that the rent stops while the premises cannot be used, and that in a serious fall of sales part of it can be moved to later months.', 'Could we meet to talk about it?', 'Kind regards,\n{{COMPANY}}'],
    supplier_longer_terms: ['Dear {{SUPPLIER}},', 'We are happy with your service and want to keep buying from you. To keep our cash steady, we would like to have more time to pay. ~ Today we pay in {{SUPPLIER_DAYS_NOW}} days. ~ We would like to move to {{SUPPLIER_DAYS_WANTED}} days.', 'We can commit to regular orders in exchange. ~ We buy about {{BOUGHT}} a month from you.', 'Please tell us whether this is possible, or what would make it possible.', 'Kind regards,\n{{COMPANY}}'],
  },
  es: {
    bank_credit_line: ['Buenos días:', 'Queremos acordar una línea de crédito para el negocio ahora, cuando no la necesitamos, para que un mal mes no nos encuentre sin caja. ~ El monto que tenemos en mente es {{LIMIT}}.', 'Hicimos una prueba de resistencia de la empresa y podemos compartirla. ~ Tal como está hoy, supera {{S1}} años simulados. ~ Con la línea y el resto del plan superaría {{S4}}.', '¿Nos pueden indicar las condiciones, lo que cuesta al año mantener la línea abierta y los papeles que necesitan?', 'Cordialmente,\n{{COMPANY}}'],
    customer_shorter_terms: ['Buenos días, {{CUSTOMER}}:', 'Gracias por trabajar con nosotros. Estamos ordenando la caja y queremos hablar del tiempo en que se pagan nuestras facturas. ~ Hoy son unos {{DAYS_NOW}} días. ~ Queremos proponerles {{DAYS_WANTED}} días para los próximos pedidos.', 'A cambio podemos ofrecer un descuento de {{DISCOUNT}} en las facturas pagadas en ese plazo.', 'Si les parece bien, empezamos con la próxima factura. Si les conviene otra forma, con gusto la escuchamos.', 'Cordialmente,\n{{COMPANY}}'],
    second_supplier: ['Buenos días:', 'Buscamos otro proveedor para no depender de uno solo. ~ Lo que compramos es {{INPUT}}. ~ Compramos cerca de {{BOUGHT}} al mes.', '¿Nos pueden enviar sus precios, el pedido mínimo, sus condiciones de pago y en cuánto tiempo podrían entregar si lo necesitáramos con urgencia?', 'Empezaríamos con un pedido pequeño y regular, para conocernos antes de que haya prisa.', 'Cordialmente,\n{{COMPANY}}'],
    insurance_quote: ['Buenos días:', 'Queremos cotizar un seguro para el negocio. ~ Lo que queremos cubrir es {{COVER}}. ~ El monto que tenemos en mente es {{AMOUNT}}.', 'Por favor indíquennos el precio al año, lo que queda por fuera, cuánto se espera hasta el primer pago y qué papeles piden en un reclamo.', 'Estamos comparando varias ofertas y decidiremos pronto.', 'Cordialmente,\n{{COMPANY}}'],
    landlord_terms: ['Buenos días:', 'El local nos sirve y queremos seguir en él. Estamos preparando el negocio para un año malo y nos gustaría acordar por escrito, desde ahora, qué pasaría si el local no se pudiera usar. ~ Hoy el arriendo es de {{RENT}} al mes.', 'Proponemos que el arriendo se detenga mientras el local no se pueda usar y que, si las ventas caen mucho, una parte pueda pasar a meses posteriores.', '¿Podemos reunirnos para hablarlo?', 'Cordialmente,\n{{COMPANY}}'],
    supplier_longer_terms: ['Buenos días, {{SUPPLIER}}:', 'Estamos contentos con su servicio y queremos seguir comprándoles. Para mantener la caja estable, nos gustaría tener más tiempo para pagar. ~ Hoy pagamos a {{SUPPLIER_DAYS_NOW}} días. ~ Nos gustaría pasar a {{SUPPLIER_DAYS_WANTED}} días.', 'A cambio podemos comprometernos con pedidos regulares. ~ Les compramos cerca de {{BOUGHT}} al mes.', 'Cuéntennos si es posible, o qué lo haría posible.', 'Cordialmente,\n{{COMPANY}}'],
  },
  pt: {
    bank_credit_line: ['Bom dia,', 'Queremos acordar uma linha de crédito para o negócio agora, enquanto não precisamos dela, para que um mês fraco não nos apanhe sem caixa. ~ O valor em que pensamos é {{LIMIT}}.', 'Fizemos um teste de resistência da empresa e podemos partilhá-lo. ~ Como está hoje, supera {{S1}} anos simulados. ~ Com a linha e o resto do plano superaria {{S4}}.', 'Podem indicar-nos as condições, o custo por ano de manter a linha aberta e os documentos de que precisam?', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
    customer_shorter_terms: ['Bom dia, {{CUSTOMER}},', 'Obrigado por trabalhar conosco. Estamos a organizar a nossa caixa e gostaríamos de falar sobre o prazo em que as nossas faturas são pagas. ~ Hoje são cerca de {{DAYS_NOW}} dias. ~ Gostaríamos de propor {{DAYS_WANTED}} dias para as próximas encomendas.', 'Em troca, podemos oferecer um desconto de {{DISCOUNT}} nas faturas pagas dentro desse prazo.', 'Se concordarem, começamos com a próxima fatura. Se outra forma for melhor para vocês, teremos gosto em ouvi-la.', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
    second_supplier: ['Bom dia,', 'Procuramos outro fornecedor para não depender de um só. ~ O que compramos é {{INPUT}}. ~ Compramos cerca de {{BOUGHT}} por mês.', 'Podem enviar-nos os preços, a encomenda mínima, as condições de pagamento e em quanto tempo poderiam entregar se precisássemos com urgência?', 'Começaríamos com uma encomenda pequena e regular, para nos conhecermos antes de haver pressa.', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
    insurance_quote: ['Bom dia,', 'Gostaríamos de pedir uma cotação de seguro para o negócio. ~ O que queremos cobrir é: {{COVER}}. ~ O valor em que pensamos é {{AMOUNT}}.', 'Indiquem, por favor, o preço por ano, o que fica de fora, quanto se espera até ao primeiro pagamento e que documentos pedem numa participação.', 'Estamos a comparar várias propostas e decidiremos em breve.', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
    landlord_terms: ['Bom dia,', 'O espaço serve-nos bem e queremos continuar nele. Estamos a preparar o negócio para um ano difícil e gostaríamos de acordar por escrito, desde já, o que aconteceria se o espaço não pudesse ser usado. ~ Hoje a renda é de {{RENT}} por mês.', 'Propomos que a renda pare enquanto o espaço não puder ser usado e que, se as vendas caírem muito, uma parte possa passar para meses seguintes.', 'Podemos reunir-nos para falar sobre isto?', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
    supplier_longer_terms: ['Bom dia, {{SUPPLIER}},', 'Estamos satisfeitos com o vosso serviço e queremos continuar a comprar-vos. Para manter a caixa estável, gostaríamos de ter mais tempo para pagar. ~ Hoje pagamos a {{SUPPLIER_DAYS_NOW}} dias. ~ Gostaríamos de passar para {{SUPPLIER_DAYS_WANTED}} dias.', 'Em troca, podemos comprometer-nos com encomendas regulares. ~ Compramos-vos cerca de {{BOUGHT}} por mês.', 'Digam-nos, por favor, se é possível, ou o que o tornaria possível.', 'Com os melhores cumprimentos,\n{{COMPANY}}'],
  },
  fr: {
    bank_credit_line: ['Madame, Monsieur,', "Nous souhaitons convenir d'une ligne de crédit pour l'entreprise dès maintenant, alors que nous n'en avons pas besoin, afin qu'un mauvais mois ne nous surprenne pas sans trésorerie. ~ Le montant envisagé est de {{LIMIT}}.", "Nous avons fait un test de résistance de l'entreprise et pouvons vous le transmettre. ~ Telle qu'elle est aujourd'hui, elle traverse {{S1}} années simulées. ~ Avec la ligne et le reste du plan, elle en traverserait {{S4}}.", "Pourriez-vous nous indiquer les conditions, le coût annuel pour garder la ligne ouverte et les documents nécessaires ?", 'Cordialement,\n{{COMPANY}}'],
    customer_shorter_terms: ['Bonjour {{CUSTOMER}},', 'Merci de travailler avec nous. Nous mettons notre trésorerie en ordre et aimerions parler du délai de paiement de nos factures. ~ Il est aujourd\'hui de {{DAYS_NOW}} jours environ. ~ Nous aimerions vous proposer {{DAYS_WANTED}} jours pour les prochaines commandes.', 'En échange, nous pouvons offrir une remise de {{DISCOUNT}} sur les factures payées dans ce délai.', 'Si cela vous convient, nous pouvons commencer dès la prochaine facture. Si une autre solution vous va mieux, nous serons heureux de la connaître.', 'Cordialement,\n{{COMPANY}}'],
    second_supplier: ['Madame, Monsieur,', "Nous cherchons un autre fournisseur afin de ne pas dépendre d'un seul. ~ Ce que nous achetons : {{INPUT}}. ~ Nous achetons environ {{BOUGHT}} par mois.", 'Pourriez-vous nous envoyer vos prix, la commande minimale, vos conditions de paiement et le délai de livraison en cas de besoin urgent ?', "Nous commencerions par une petite commande régulière, pour nous connaître avant que cela ne presse.", 'Cordialement,\n{{COMPANY}}'],
    insurance_quote: ['Madame, Monsieur,', "Nous souhaitons un devis d'assurance pour l'entreprise. ~ Ce que nous voulons couvrir : {{COVER}}. ~ Le montant envisagé est de {{AMOUNT}}.", "Merci de nous indiquer le prix par an, ce qui n'est pas couvert, le délai avant le premier versement et les documents demandés en cas de sinistre.", 'Nous comparons plusieurs offres et déciderons bientôt.', 'Cordialement,\n{{COMPANY}}'],
    landlord_terms: ['Madame, Monsieur,', "Les locaux nous conviennent et nous voulons y rester. Nous préparons l'entreprise à une mauvaise année et aimerions convenir par écrit, dès maintenant, de ce qui se passerait si les locaux ne pouvaient pas être utilisés. ~ Le loyer est aujourd'hui de {{RENT}} par mois.", "Nous proposons que le loyer s'arrête tant que les locaux ne peuvent pas être utilisés et qu'en cas de forte baisse des ventes une partie puisse être reportée aux mois suivants.", 'Pourrions-nous nous rencontrer pour en parler ?', 'Cordialement,\n{{COMPANY}}'],
    supplier_longer_terms: ['Bonjour {{SUPPLIER}},', 'Nous sommes contents de votre service et voulons continuer à acheter chez vous. Pour garder une trésorerie stable, nous aimerions avoir plus de temps pour payer. ~ Aujourd\'hui, nous payons à {{SUPPLIER_DAYS_NOW}} jours. ~ Nous aimerions passer à {{SUPPLIER_DAYS_WANTED}} jours.', 'En échange, nous pouvons nous engager sur des commandes régulières. ~ Nous vous achetons environ {{BOUGHT}} par mois.', 'Dites-nous si cela est possible, ou ce qui le rendrait possible.', 'Cordialement,\n{{COMPANY}}'],
  },
  de: {
    bank_credit_line: ['Sehr geehrte Damen und Herren,', 'wir möchten jetzt einen Kreditrahmen für unseren Betrieb vereinbaren, solange wir ihn nicht brauchen, damit uns ein schwacher Monat nicht ohne Geld trifft. ~ Wir denken an {{LIMIT}}.', 'Wir haben einen Belastungstest des Betriebs gemacht und können ihn gern zeigen. ~ So wie er heute dasteht, übersteht er {{S1}} simulierten Jahren. ~ Mit dem Kreditrahmen und dem übrigen Plan würde er {{S4}} überstehen.', 'Können Sie uns die Bedingungen nennen, die jährlichen Kosten für die Bereitstellung und die Unterlagen, die Sie brauchen?', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
    customer_shorter_terms: ['Guten Tag, {{CUSTOMER}},', 'vielen Dank für die Zusammenarbeit. Wir ordnen gerade unsere Kasse und möchten über das Zahlungsziel unserer Rechnungen sprechen. ~ Heute sind es etwa {{DAYS_NOW}} Tage. ~ Für die nächsten Aufträge möchten wir {{DAYS_WANTED}} Tage vorschlagen.', 'Dafür können wir einen Nachlass von {{DISCOUNT}} auf Rechnungen anbieten, die in dieser Zeit bezahlt werden.', 'Wenn es Ihnen passt, beginnen wir mit der nächsten Rechnung. Wenn für Sie ein anderer Weg besser ist, hören wir ihn gern.', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
    second_supplier: ['Sehr geehrte Damen und Herren,', 'wir suchen einen weiteren Lieferanten, um nicht von einem einzigen abzuhängen. ~ Wir kaufen: {{INPUT}}. ~ Im Monat kaufen wir für etwa {{BOUGHT}}.', 'Können Sie uns Ihre Preise, die kleinste Bestellmenge, Ihre Zahlungsbedingungen und die Lieferzeit im Eilfall nennen?', 'Wir würden mit einer kleinen, regelmäßigen Bestellung beginnen, damit wir uns kennen, bevor es eilt.', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
    insurance_quote: ['Sehr geehrte Damen und Herren,', 'wir möchten ein Angebot für eine Versicherung unseres Betriebs. ~ Versichern möchten wir: {{COVER}}. ~ Wir denken an eine Summe von {{AMOUNT}}.', 'Bitte nennen Sie uns den Preis im Jahr, was nicht versichert ist, wie lange es bis zur ersten Zahlung dauert und welche Unterlagen Sie im Schadenfall brauchen.', 'Wir vergleichen mehrere Angebote und entscheiden bald.', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
    landlord_terms: ['Sehr geehrte Damen und Herren,', 'die Räume passen gut zu uns, und wir möchten bleiben. Wir bereiten den Betrieb auf ein schlechtes Jahr vor und möchten schon jetzt schriftlich vereinbaren, was gilt, wenn die Räume nicht genutzt werden können. ~ Unsere Miete beträgt heute {{RENT}} im Monat.', 'Unser Vorschlag: Die Miete ruht, solange die Räume nicht genutzt werden können, und bei einem starken Rückgang des Umsatzes kann ein Teil in spätere Monate verschoben werden.', 'Können wir uns dazu treffen?', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
    supplier_longer_terms: ['Guten Tag, {{SUPPLIER}},', 'wir sind mit Ihnen zufrieden und möchten weiter bei Ihnen kaufen. Damit unsere Kasse ruhig bleibt, hätten wir gern mehr Zeit zum Zahlen. ~ Heute zahlen wir nach {{SUPPLIER_DAYS_NOW}} Tagen. ~ Wir möchten auf {{SUPPLIER_DAYS_WANTED}} Tage gehen.', 'Dafür können wir regelmäßige Bestellungen zusagen. ~ Im Monat kaufen wir bei Ihnen für etwa {{BOUGHT}}.', 'Bitte sagen Sie uns, ob das möglich ist oder was es möglich machen würde.', 'Mit freundlichen Grüßen\n{{COMPANY}}'],
  },
};
/** Languages with letters written by hand; the others fall back on English. */
export const LETTER_LANGS = Object.keys(LETTERS) as Lang[];
