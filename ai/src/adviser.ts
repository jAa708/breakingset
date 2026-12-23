// Job 4: the summary for the owner and the letters that start the plan.
// A letter goes to somebody else and may commit the owner: who asks for what, the figures and the offers are written by hand (letters.ts),
// and a model may only write one paragraph, without figures, names or promises, that is shown as its own. The summary is for the owner, who
// has the figures in front: the model may write it whole, with the figures as marks that code fills in. Both have checks behind them. The
// checks are lists of rules and of words: they stop what they know, they do not certify a text.

import { fill, numberRule, sameFigures, type Breach, type Fact, type Filled } from './number-rule.ts';
import { forbiddenClaims } from './claims.ts';
import { LANGUAGE } from './interviewer.ts';
import { BRIDGE_MEANING, bridgeSaid } from './bridge.ts';
import { letterLines, NOTE, SUMMARY, type LetterId, type TaskId } from './letters.ts';
import { wrongMeaning } from './meaning.ts';
import { PROMPTS } from './prompts.ts';
import { ProviderError } from './providers.ts';
import { fold } from './quotes.ts';
import type { Draft, Lang, Message, Provider } from './types.ts';

export type { Fact } from './number-rule.ts';
export { LETTER_LANGS, type LetterId, type TaskId } from './letters.ts';

/** The facts of core/src/facts.ts that the texts use, and a few that only the person can give. */
export const FACT_MEANING: Record<string, string> = {
  ...BRIDGE_MEANING,
  S1: 'simulated years the company gets through as it is today, such as «71 of 100»', S2: 'day of the year on which it usually runs out of cash, when it does', S3: 'blow most often behind the years that run out',
  S4: 'simulated years it would get through with the plan', S5: 'price of the plan in the first year', S6: 'first thing to ask about: a whole sentence, to put after a colon', PRICE_NEXT: 'price of the plan in each following year', READY: 'days until the whole plan is in place',
  APART: 'money kept apart every month as a reserve, besides the price of the plan', APART_MONTHS: 'months until the reserve is full', HOLE: 'what is missing on the worst day of the set of blows shown first', HOLE_DAYS: 'days without money in that set', GAP: 'money missing every month of a normal year',
  COMPANY: 'name of the company', CUSTOMER: 'name of the customer', SUPPLIER: 'name of the supplier', INPUT: 'what is bought', LIMIT: 'amount of the credit line', DAYS_NOW: 'days the customer takes to pay today', DAYS_WANTED: 'days of payment asked of the customer',
  SUPPLIER_DAYS_NOW: 'days the company takes to pay the supplier today', SUPPLIER_DAYS_WANTED: 'days asked of the supplier', DISCOUNT: 'discount for paying early, only when the plan has it', DISCOUNT_DAYS: 'days within which that discount is given', COVER: 'what the insurance should cover',
  AMOUNT: 'amount to be insured', INSURED: 'customers to insure: name, sales a year, days they take to pay', BOUGHT: 'what is bought from them per month', RENT: 'rent per month', SALES_MONTH: 'average sales a month',
};
const BRIDGE_FACTS = ['COMPANY', 'BRIDGE', 'BRIDGE_DAYS', 'BRIDGE_FROM', 'BRIDGE_TO', 'BRIDGE_CUTS', 'TESTED'];
/** Each text sees only the facts that belong to it. */
export const FACTS_OF: Record<TaskId, string[]> = {
  summary: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'APART', 'APART_MONTHS', 'HOLE', 'HOLE_DAYS', 'GAP', 'READY', 'PRICE_NEXT'],
  bank_credit_line: ['COMPANY', 'LIMIT', 'S1', 'S4'], customer_shorter_terms: ['COMPANY', 'CUSTOMER', 'DAYS_NOW', 'DAYS_WANTED', 'DISCOUNT', 'DISCOUNT_DAYS'], invoice_finance: ['COMPANY', 'SALES_MONTH', 'INSURED'], second_supplier: ['COMPANY', 'INPUT', 'BOUGHT'],
  insurance_quote: ['COMPANY', 'COVER', 'AMOUNT', 'INSURED', 'SALES_MONTH'], landlord_terms: ['COMPANY', 'RENT'], supplier_longer_terms: ['COMPANY', 'SUPPLIER', 'SUPPLIER_DAYS_NOW', 'SUPPLIER_DAYS_WANTED', 'BOUGHT'],
  bridge_bank: [...BRIDGE_FACTS, 'BACK'], bridge_customer: [...BRIDGE_FACTS, 'CUSTOMER'], bridge_supplier: [...BRIDGE_FACTS, 'BACK', 'SUPPLIER'],
};
/** Facts that hold names or words of the owner. They are put in here: a model gets to know that they exist, never what they say. */
export const NEVER_SENT = new Set(['COMPANY', 'CUSTOMER', 'SUPPLIER', 'INPUT', 'INSURED', 'COVER', 'S3', 'S6']);

const TASKS: Record<TaskId, string> = {
  summary: 'summary for the owner: how many simulated years the company gets through, what is most often behind the years in which it runs out of cash, what the plan changes and what to ask about first',
  bank_credit_line: 'asks the bank about a credit line, to have it agreed before it is needed', customer_shorter_terms: 'asks a customer whether they could pay sooner', invoice_finance: 'asks a finance company about an advance on invoices',
  second_supplier: 'asks a possible second supplier for prices and terms', insurance_quote: 'asks an insurer or broker for a quote', landlord_terms: 'asks the landlord what would happen with the rent if the premises could not be used',
  supplier_longer_terms: 'asks a supplier whether the company could have more time to pay', bridge_bank: 'asks the bank whether money for a short time could be agreed before it is needed',
  bridge_customer: 'asks a customer whether part of its invoices could still be paid on the usual date if its payments had to wait', bridge_supplier: 'asks a supplier whether it would accept a later payment for a while in a hard year, agreed before it is needed',
};

export interface Advice extends Filled {
  /** 'model' = the summary, or the marked paragraph of a letter; the rest of a letter is always by hand */
  by: 'model' | 'hand'; provider: string; tries: number; breaches: Breach[][]; note: string;
  paragraph?: string;                  // what the model wrote in a letter; its part in `parts` says by: 'model'
}

const ENGLISH = /(?<![\p{L}\p{M}])(?:the|and|your|with|when|which|most|this|that|would|years?|\p{L}{3,}ly)(?![\p{L}\p{M}])/iu;
const CONTACT = /https?:|www\.|\S@\S|<[a-z/!]/i;
const W = (words: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}\\p{M}])`, 'u');
/** What commits somebody (approvals, agreements, payments, offers, threats) or tells as true of this company what nobody said (it already has,
 *  it renews, since years). By language: «pago» is paid in one and a payment in another. */
const COMMITS: Record<Lang, RegExp> = {
  en: W("approv\\w*|agreed|accept(?:ed|s)?|sign(?:ed|s|ing)?|contracts?|promis\\w*|undertak\\w*|commit\\w*|owe[sd]?|owing|debts?|paid|will pay|pay you|refund\\w*|discounts?|free of charge|for free|deadline|legal\\w*|lawyers?|court|sue|confirm\\w*|granted|offer(?:s|ed)?|ordered|bought|purchased|cancel\\w*|" +
    'already|renew\\w*|currently|recently|last (?:year|month|week|season)|for years|over the years|since|until now|so far|as always'),
  es: W('aprob\\w*|acordad\\w*|acordamos|acept\\w*|firm(?:ad[oa]|amos|ar|aron)|contratos?|promet\\w*|compromet\\w*|debemos|deuda\\w*|pagamos|pagaremos|pagado|reembols\\w*|descuento\\w*|gratis|plazo limite|legal\\w*|abogad\\w*|confirm\\w*|concedi\\w*|ofrecemos|ofrecieron|encargamos|compramos|cancel\\w*|' +
    'ya|renov\\w*|actualmente|recientemente|el (?:ano|mes) pasado|desde hace|hasta ahora|como siempre'),
  pt: W('aprov\\w*|acordad\\w*|acordamos|aceit\\w*|assinad\\w*|assinamos|contratos?|promet\\w*|compromet\\w*|devemos|divida\\w*|pago|paga|pagamos|pagaremos|reembols\\w*|descontos?|gratis|gratuit\\w*|legal\\w*|advogad\\w*|confirm\\w*|concedi\\w*|oferecemos|encomendamos|compramos|cancel\\w*|' +
    'ja|renov\\w*|atualmente|recentemente|no (?:ano|mes) passado|desde|ate agora|como sempre'),
  fr: W("approuv\\w*|accorde\\w*|accept\\w*|sign(?:e|ee|ons)|contrats?|promett\\w*|promis|engageons|engagement\\w*|devons|dettes?|paye|payee|paierons|rembours\\w*|remises?|gratuit\\w*|juridique\\w*|avocat\\w*|confirm\\w*|offrons|commandons|achetons|annul\\w*|" +
    "deja|renouvel\\w*|actuellement|recemment|l'an(?:nee)? (?:dernier|derniere|passee?)|depuis|jusqu'ici|comme toujours"),
  de: W('genehmigt|bewilligt|vereinbart|akzeptier\\w*|unterschr\\w*|vertrag\\w*|versprech\\w*|verspricht|verpflicht\\w*|schulden|schuldet|bezahlt|zahlen werden|erstatt\\w*|rabatt\\w*|nachlass|kostenlos|rechtlich\\w*|anwalt\\w*|bestatig\\w*|gewahrt|bestellt|gekauft|kundig\\w*|' +
    'bereits|schon|erneuer\\w*|verlanger\\w*|derzeit|kurzlich|letztes jahr|letzten monat|seit|bisher|wie immer'),
  hi: W('manzoor|manjoor|mana liya|vaada|wada|karz|udhaar|chhoot|muft|vakil|pehle se|abhi tak|pichle (?:saal|mahine)|hamesha|\u092e\u0902\u091c\u0942\u0930|\u0935\u093e\u0926\u093e|\u0915\u0930\u094d\u091c|\u0909\u0927\u093e\u0930|\u091b\u0942\u091f|\u092e\u0941\u092b\u094d\u0924|\u0935\u0915\u0940\u0932|\u0938\u094d\u0935\u0940\u0915\u093e\u0930|\u092a\u0939\u0932\u0947 \u0938\u0947|\u0905\u092c \u0924\u0915|\u092a\u093f\u091b\u0932\u0947 (?:\u0938\u093e\u0932|\u092e\u0939\u0940\u0928\u0947)|\u0939\u092e\u0947\u0936\u093e'),
};

function common(text: string, facts: Fact[], lang: Lang): Breach[] {
  const out = [...numberRule(text, facts, lang).breaches];
  // small models slip into English in the middle of a sentence («lo que más frequently provoca»)
  const slip = lang === 'en' || lang === 'hi' ? null : ENGLISH.exec(text.replace(/\{\{.*?\}\}/g, ' '));
  if (slip) out.push({ what: 'other-language', piece: slip[0] });
  for (const w of forbiddenClaims(text, lang)) out.push({ what: 'forbidden-word', piece: w });
  const contact = CONTACT.exec(text);
  if (contact) out.push({ what: 'no-text', piece: `link or address: ${contact[0]}` });
  const plain = fold(text.replace(/\{\{.*?\}\}/g, ' ')).s, commits = COMMITS[lang].exec(plain) ?? (lang === 'hi' ? COMMITS.en.exec(plain) : null);
  if (commits) out.push({ what: 'commitment', piece: commits[0] });
  return out;
}

/** The checks of what a model wrote: the whole summary, or the paragraph of a letter, which may hold no fact at all. */
export function checkText(text: string, facts: Fact[], lang: Lang, task: TaskId): Breach[] {
  if (task !== 'summary') {
    const out = common(text, [], lang);
    if (text.length < 30 || text.length > 420 || /\n/.test(text)) out.push({ what: 'no-text', piece: 'one paragraph of two sentences' });
    return out;
  }
  const out = common(text, facts, lang);
  for (const w of wrongMeaning(text, lang)) out.push({ what: 'wrong-meaning', piece: w });
  if (text.length > 1400) out.push({ what: 'no-text', piece: 'too long' });
  if (facts.length > 0 && numberRule(text, facts, lang).used.length === 0) out.push({ what: 'no-text', piece: 'no fact was used' });
  // the text as it will be read: its figures are those of the facts, one by one
  if (out.length === 0 && facts.every((f) => f.value !== '') && !sameFigures(fill(text, facts))) out.push({ what: 'digit', piece: 'the figures change when they are put in' });
  return out;
}

/** `sector` helps the model to choose its words; it is one of the twelve of the list. */
export async function advise(task: TaskId, facts: Fact[], provider: Provider, lang: Lang = 'en', signal?: AbortSignal, sector?: string): Promise<Advice> {
  // The first step of a plan that advances the invoices is not a discount: a sentence about another action than the chosen one is left out.
  const other = (f: Fact) => f.id === 'S6' && facts.some((x) => x.id === 'ADVANCE') && /discount/i.test(f.value);
  const known = sane(task, facts.filter((f) => FACTS_OF[task].includes(f.id) && !other(f)).filter((f, i, all) => all.findIndex((x) => x.id === f.id) === i)).map((f) => ({ ...f, value: bridgeSaid({ ...f, value: ofHundred(f.value, lang) }, lang) }));
  const breaches: Breach[][] = [], note = NOTE[lang];
  let tries = 0;
  if (provider.where !== 'none') {
    let withValues = task === 'summary';
    while (tries < 2) {
      const vars: AdviceVars = {
        task, lang, ...(sector ? { sector } : {}),
        facts: task === 'summary' ? known.map((f) => ({ id: f.id, ...(withValues && !NEVER_SENT.has(f.id) ? { value: f.value } : {}) })) : [], ...(breaches.length > 0 ? { refused: breaches[breaches.length - 1].slice(0, 6) } : {}),
      };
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
      if (bad.length === 0) {
        const about = { by: 'model' as const, provider: provider.id, tries, breaches, note };
        return task === 'summary' ? { ...fill(text, known), ...about } : { ...byHand(task, known, lang, letterLines(task, lang).own ? text : undefined), ...about, paragraph: text };
      }
      breaches.push(bad);
    }
  }
  return { ...byHand(task, known, lang), by: 'hand', provider: 'none', tries, breaches, note };
}

/** The model gets the verb as well: left alone, a small one says «reaches» or «meets», which means nothing here. */
const SAY_S1: Record<Lang, string> = {
  en: 'gets through {{S1}} simulated years', es: 'supera {{S1}} años simulados', pt: 'supera {{S1}} anos simulados', fr: 'traverse {{S1}} années simulées', de: 'übersteht {{S1}} simulierten Jahren', hi: 'बनाए गए सालों में से {{S1}} पार कर लेता है',
};

export interface AdviceVars { task: TaskId; lang: Lang; sector?: string; facts: { id: string; value?: string }[]; refused?: Breach[] }
export const tidyText = (s: string): string => s.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

/** The meaning of each fact is ours: only its id and its value travel, and no value of NEVER_SENT. */
export function adviceMessages({ task, lang, sector, facts, refused }: AdviceVars): Message[] {
  const carries: Message['carries'] = facts.some((f) => f.value !== undefined) ? ['company'] : [];
  const about = task === 'summary'
    ? { ...(facts.some((f) => f.id === 'S1') ? { say_S1_with_these_words: SAY_S1[lang] } : {}), facts: facts.map((f) => ({ id: f.id, means: FACT_MEANING[f.id], ...(f.value !== undefined ? { value: f.value } : {}) })) } : {};
  return [
    { role: 'system', content: task === 'summary' ? PROMPTS.adviser : PROMPTS['adviser-letter'] },
    { role: 'user', content: JSON.stringify({ language: LANGUAGE[lang], ...(task === 'summary' ? { task: TASKS[task] } : { the_letter: TASKS[task] }), ...(sector ? { sector } : {}), ...about }), carries },
    ...(refused ? [{ role: 'user' as const, content: `The program refused a first text: ${refused.map((b) => (b.piece ? `${b.what} «${b.piece}»` : b.what)).join('; ')}. Write it without that.${task === 'summary' ? ' Figures only as ids between double braces.' : ''}` }] : []),
  ];
}

/** What a request of this kind takes out of the computer, in plain words, for the notice of the page. */
export function whatIsSent(task: TaskId, facts: Fact[]): string[] {
  if (task !== 'summary') return ['the kind of letter', 'the language', 'the sector'];
  return ['the language', 'the sector', ...facts.filter((f) => FACTS_OF.summary.includes(f.id) && !NEVER_SENT.has(f.id)).map((f) => `${FACT_MEANING[f.id].replace(/[,:] (?:such as|a whole).*$/, '')}: ${f.value}`)];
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

/** A letter that asks for more time cannot ask for fewer days: terms that point the wrong way are left out. A customer that already pays within the
 *  days of the discount gets neither its name in the letter nor an offer: there is nothing to ask of it. */
function sane(task: TaskId, all: Fact[]): Fact[] {
  // «The butcher» describes somebody, it is not a name to greet with
  const facts = all.filter((f) => !((f.id === 'CUSTOMER' || f.id === 'SUPPLIER') && ARTICLE.test(f.value)));
  // Money that comes, or goes, before the invoice is written with a minus: «-30»
  const days = (id: string) => { const m = /([-\u2212]?)(\d[\d,]*)/.exec(facts.find((f) => f.id === id)?.value ?? ''); return m ? Number(m[2].replace(/,/g, '')) * (m[1] ? -1 : 1) : NaN; };
  if (task === 'supplier_longer_terms' && days('SUPPLIER_DAYS_NOW') < 0) return facts.filter((f) => !f.id.startsWith('SUPPLIER_DAYS'));
  if (task === 'supplier_longer_terms' && days('SUPPLIER_DAYS_WANTED') <= days('SUPPLIER_DAYS_NOW')) return facts.filter((f) => f.id !== 'SUPPLIER_DAYS_WANTED');
  if (task === 'customer_shorter_terms' && (days('DISCOUNT_DAYS') >= days('DAYS_NOW') || days('DAYS_WANTED') >= days('DAYS_NOW') || days('DAYS_NOW') <= 0)) return facts.filter((f) => f.id === 'COMPANY');
  return facts;
}

/** The text written by hand. A sentence whose facts are missing is left out. `paragraph`: the only words of a model that a letter may hold. */
export function byHand(task: TaskId, facts: Fact[], lang: Lang = 'en', paragraph?: string): Filled {
  const ids = new Set(facts.map((f) => f.id));
  const { lines, anybody } = task === 'summary' ? { lines: SUMMARY[lang], anybody: '' } : letterLines(task, lang);
  // without a name, the greeting that serves for anybody
  const greeting = task !== 'summary' && lines[0].includes('{{') && !ids.has(/\{\{(\w+)\}\}/.exec(lines[0])![1]) ? [anybody, ...lines.slice(1)] : lines;
  const parts: Filled['parts'] = [];
  for (const l of greeting) {
    const text = l === '¶' ? paragraph ?? '' : l.split(' ~ ').filter((s) => [...s.matchAll(/\{\{(\w+)\}\}/g)].every((m) => ids.has(m[1]))).join(' ');
    if (text === '') continue;
    if (parts.length > 0) parts.push({ text: task === 'summary' ? ' ' : '\n\n' });
    if (l === '¶') parts.push({ text, by: 'model' }); else parts.push(...fill(text, facts).parts);
  }
  return { text: parts.map((p) => ('fact' in p ? p.fact.value : p.text)).join(''), parts };
}
