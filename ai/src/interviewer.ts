// Job 2: ask only what changes the answer. Code picks the field by its effect on survival; the model may
// only word the question, and a question with a figure in it is replaced by the one written by hand.

import { draftToCompany, FIELD_KEYS, type Answer, type BuildOptions, type Built, type FieldKey, type FieldUnit, type OpenField } from './draft-to-company.ts';
import type { EnginePort } from './engine-port.ts';
import { forbiddenClaims } from './claims.ts';
import { numberRule } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { decimalStyle, detectLang, fold, numbersIn, periodNear, periodsIn, type Reading } from './quotes.ts';
import type { Draft, Lang, Message, Provider } from './types.ts';
import { DAYS, MONTH } from './units.ts';

export const MAX_QUESTIONS = 6;
export const MIN_EFFECT = 0.02;              // two points of survival
const PATHS = 400, SEED = 1;

export interface Effect { key: FieldKey; unit: FieldUnit; points: number; at: { value: number; survival: number }[] }

/** How far the survival moves between the low and the high value of every field nobody has filled. Same luck in every run. */
export async function effects(draft: Draft, options: BuildOptions, engine: EnginePort): Promise<Effect[]> {
  const run = (key?: FieldKey, value?: number) => {
    const b = draftToCompany(draft, key ? { ...options, assume: { ...options.assume, [key]: value } } : options);
    return engine.survival(b.company, b.context, { paths: PATHS, seed: SEED });
  };
  const base = draftToCompany(draft, options);
  const now = await engine.survival(base.company, base.context, { paths: PATHS, seed: SEED });
  const out: Effect[] = [];
  for (const f of base.open as OpenField[]) {
    const at = [{ value: f.low, survival: await run(f.key, f.low) }, { value: f.typical, survival: now }, { value: f.high, survival: await run(f.key, f.high) }];
    const s = at.map((x) => x.survival);
    out.push({ key: f.key, unit: f.unit, points: Math.max(...s) - Math.min(...s), at });
  }
  // biggest effect first; the order of FIELD_KEYS settles a draw, so that the same company gets the same questions
  return out.sort((a, b) => b.points - a.points || FIELD_KEYS.indexOf(a.key) - FIELD_KEYS.indexOf(b.key));
}

export interface Question {
  key: FieldKey; unit: FieldUnit; points: number;
  text: string;                              // the question
  why: string;                               // «This answer can move your result by 14 points»
  by: 'model' | 'hand';
}

export interface AskState { asked: FieldKey[] }

/** The next question, or null when nothing left moves the result by two points or six were asked. */
export async function nextField(draft: Draft, options: BuildOptions, engine: EnginePort, state: AskState): Promise<Effect | null> {
  if (state.asked.length >= MAX_QUESTIONS) return null;
  const next = (await effects(draft, options, engine)).find((e) => !state.asked.includes(e.key));
  return next && next.points >= MIN_EFFECT - 1e-12 ? next : null;
}

export async function nextQuestion(draft: Draft, options: BuildOptions, engine: EnginePort, state: AskState, provider?: Provider, lang: Lang = 'en'): Promise<Question | null> {
  const e = await nextField(draft, options, engine, state);
  if (!e) return null;
  const hand = QUESTIONS[lang][e.key];
  const why = WHY[lang].replace('{{P}}', String(Math.round(e.points * 100)));
  const question = (text: string, by: 'model' | 'hand'): Question => ({ key: e.key, unit: e.unit, points: e.points, text, why, by });
  if (!provider || provider.where === 'none') return question(hand, 'hand');
  try {
    const vars: AskVars = { lang, key: e.key, ...(draft.sector ? { sector: draft.sector } : {}) };
    const text = tidyQuestion(await provider.ask(askMessages(vars), { maxTokens: 120, job: { name: 'ask', vars } }));
    return goodQuestion(text, lang) ? question(text, 'model') : question(hand, 'hand');
  } catch { return question(hand, 'hand'); }
}

export interface AskVars { lang: Lang; key: FieldKey; sector?: string }
export function askMessages({ lang, key, sector }: AskVars): Message[] {
  return [
    { role: 'system', content: PROMPTS.interviewer },
    { role: 'user', content: JSON.stringify({ language: LANGUAGE[lang], sector: sector ?? 'not known', asks_for: MEANING[key], question_by_hand: QUESTIONS[lang][key] }) },
  ];
}
export function tidyQuestion(s: string): string { return s.trim().replace(/^["«“]+|["»”]+$/g, '').replace(/\s+/g, ' ').trim(); }

/** One question, short, in one line, without any figure. */
export function goodQuestion(text: string, lang: Lang): boolean {
  if (text.length < 8 || text.length > 260 || /[{}<>\n]/.test(text)) return false;
  if ((text.match(/[?\uff1f]/g) ?? []).length !== 1 || !/[?\uff1f]$/.test(text)) return false;
  return numberRule(text, [], lang).ok && forbiddenClaims(text, lang).length === 0;
}

// ---- the answer, read by code -----------------------------------------------------------------------------

export type AnswerResult = { ok: true; answer: Answer; assumedPeriod: boolean } | { ok: false; reason: 'no-number' | 'two-numbers' | 'out-of-range' };

const NOTHING = /^(?:no+|none|nobody|nothing|zero|nil|not (?:any|one|at all)|no one|nada|ningun[oa]?|nadie|cero|nao|nenhum[a]?|ninguem|non|aucune?|rien|personne|nein|keine?[nrs]?|niemand|nichts|nahi|nahin|koi nahi|koi nahin|kuch nahi|kuch nahin|\u0928\u0939\u0940\u0902|\u0915\u094b\u0908 \u0928\u0939\u0940\u0902|\u0915\u0941\u091b \u0928\u0939\u0940\u0902)(?![\p{L}\p{M}])/u;

/** Reads the figure of an answer in the unit of the field. No model takes part. */
export function readAnswer(text: string, unit: FieldUnit, salesPerDay = NaN, lang?: Lang): AnswerResult {
  // An answer is short: when the likely language gives no number, the other five are tried.
  const likely = lang ?? detectLang(text);
  let all: Reading[] = [];
  for (const l of [likely, 'en', 'es', 'pt', 'fr', 'de', 'hi'] as Lang[]) {
    all = numbersIn(text, l === 'en' ? ['en'] : [l, 'en'], decimalStyle(text, l));
    if (all.some((r) => !r.weak)) break;
  }
  const good = (v: number, assumedPeriod = false): AnswerResult =>
    (Number.isFinite(v) && v >= 0 ? { ok: true, answer: { v, quote: text.trim() }, assumedPeriod } : { ok: false, reason: 'out-of-range' });
  const real = all.filter((r) => !r.weak && !r.people);
  if (real.length === 0 && NOTHING.test(fold(text).s.trim())) return good(0);
  const list = real.length > 0 ? real : all.filter((r) => !r.people);
  const one = <T>(xs: T[]): T | AnswerResult => (xs.length === 0 ? { ok: false, reason: 'no-number' } : xs.length > 1 ? { ok: false, reason: 'two-numbers' } : xs[0]);
  if (unit === 'days') {
    const spans = list.filter((r) => r.span);
    const r = one(spans.length > 0 ? spans : list.filter((x) => !x.percent));
    if ('ok' in r) return r;
    return good(Math.round(r.span ? (r.span.unit === 'months' ? r.span.v * MONTH : r.span.v) : r.v));
  }
  if (unit === 'share') {
    const shares = list.filter((r) => r.percent);
    const r = one(shares.length > 0 ? shares : list.filter((x) => !x.span));
    if ('ok' in r) return r;
    return r.v <= 100 ? good(r.v / 100) : { ok: false, reason: 'out-of-range' };
  }
  const amounts = list.filter((r) => !r.span && !r.percent);
  if (amounts.length === 0 && unit === 'money_month') {
    const r = one(list.filter((x) => x.percent));             // «a tenth of what I sell»
    if ('ok' in r) return r;
    return good((r.v / 100) * salesPerDay * MONTH);
  }
  const r = one(amounts);
  if ('ok' in r) return r;
  if (unit === 'money') return good(r.v);
  const said = periodNear(text, r, periodsIn(text, all));
  return good(said ? (r.v / DAYS[said]) * MONTH : r.v, said === null);
}

/** One full step: takes the answer in and gives back the options for the next build. */
export function withAnswer(options: BuildOptions, key: FieldKey, answer: Answer): BuildOptions {
  return { ...options, answers: { ...options.answers, [key]: answer } };
}
export type { Built };

// ---- questions written by hand, in the six languages ----------------------------------------------------------

export const LANGUAGE: Record<Lang, string> = { en: 'English', es: 'Spanish, neutral: no words or verb forms of one country', pt: 'Portuguese', fr: 'French', de: 'German', hi: 'Hindi, in the script the owner uses' };
const WHY: Record<Lang, string> = {
  en: 'This answer can move your result by {{P}} points.', es: 'Esta respuesta puede mover tu resultado {{P}} puntos.', pt: 'Esta resposta pode mudar o seu resultado em {{P}} pontos.',
  fr: 'Cette réponse peut déplacer votre résultat de {{P}} points.', de: 'Diese Antwort kann Ihr Ergebnis um {{P}} Punkte verschieben.', hi: 'इस जवाब से आपका नतीजा {{P}} अंक बदल सकता है।',
};
const MEANING: Record<FieldKey, string> = {
  sales: 'total sales of the business and per what period', cash: 'money available today', payroll: 'wages and salaries per month', rent: 'rent per month', other_fixed: 'other fixed costs per month (insurance, utilities, services)',
  owner: 'what the owner takes for themselves per month', inputs: 'what goods and materials cost as a share of sales', customers_pay_days: 'how long customers usually take to pay', suppliers_paid_days: 'how long the business takes to pay its suppliers',
  biggest_customer: 'share of sales that goes to the largest customer', main_supplier_stops: 'share of sales that would stop if the main supplier could not deliver', loan_payment: 'loan payments per month', line_limit: 'limit of the credit line or overdraft',
  key_person_share: 'share of sales that would be lost without the most important person', systems_share: 'share of sales that stops when computers or internet stop', premises_share: 'share of sales that stops if the premises cannot be used',
};
export const QUESTIONS: Record<Lang, Record<FieldKey, string>> = {
  en: {
    sales: 'How much do you sell, and is that per week, per month or per year?', cash: 'How much money does the business have available today?', payroll: 'How much do you pay in wages each month?', rent: 'How much rent do you pay each month?',
    other_fixed: 'How much are your other fixed costs each month, such as insurance, utilities and services?', owner: 'How much do you take for yourself each month?', inputs: 'What part of your sales goes into goods and materials?',
    customers_pay_days: 'How many days do your customers usually take to pay?', suppliers_paid_days: 'How many days do you usually take to pay your suppliers?', biggest_customer: 'What part of your sales comes from your largest customer?',
    main_supplier_stops: 'If your main supplier could not deliver, what part of your sales would stop?', loan_payment: 'How much do you pay each month for loans?', line_limit: 'What is the limit of your credit line or overdraft, if you have one?',
    key_person_share: 'If the most important person in the business left, what part of your sales would you lose?', systems_share: 'If your computers or internet stopped, what part of your sales would stop?', premises_share: 'If you could not use your premises, what part of your sales would stop?',
  },
  es: {
    sales: '¿Cuánto vendes, y es por semana, por mes o por año?', cash: '¿Cuánto dinero tiene disponible hoy el negocio?', payroll: '¿Cuánto pagas en sueldos cada mes?', rent: '¿Cuánto pagas de arriendo cada mes?',
    other_fixed: '¿Cuánto suman tus otros gastos fijos del mes, como seguros, servicios y contratos?', owner: '¿Cuánto retiras para ti cada mes?', inputs: '¿Qué parte de tus ventas se va en mercancía y materiales?',
    customers_pay_days: '¿Cuántos días suelen tardar tus clientes en pagarte?', suppliers_paid_days: '¿Cuántos días sueles tardar en pagar a tus proveedores?', biggest_customer: '¿Qué parte de tus ventas viene de tu cliente más grande?',
    main_supplier_stops: 'Si tu proveedor principal no pudiera entregar, ¿qué parte de tus ventas se detendría?', loan_payment: '¿Cuánto pagas cada mes por préstamos?', line_limit: '¿Cuál es el límite de tu línea de crédito o sobregiro, si tienes?',
    key_person_share: 'Si se fuera la persona más importante del negocio, ¿qué parte de tus ventas perderías?', systems_share: 'Si se cayeran los computadores o internet, ¿qué parte de tus ventas se detendría?', premises_share: 'Si no pudieras usar el local, ¿qué parte de tus ventas se detendría?',
  },
  pt: {
    sales: 'Quanto vende, e é por semana, por mês ou por ano?', cash: 'Quanto dinheiro o negócio tem disponível hoje?', payroll: 'Quanto paga em salários por mês?', rent: 'Quanto paga de aluguel por mês?',
    other_fixed: 'Quanto somam os outros custos fixos do mês, como seguros, luz e serviços?', owner: 'Quanto retira para si por mês?', inputs: 'Que parte das vendas vai para mercadorias e materiais?',
    customers_pay_days: 'Quantos dias os clientes costumam demorar a pagar?', suppliers_paid_days: 'Quantos dias costuma demorar a pagar aos fornecedores?', biggest_customer: 'Que parte das vendas vem do seu maior cliente?',
    main_supplier_stops: 'Se o seu principal fornecedor não pudesse entregar, que parte das vendas pararia?', loan_payment: 'Quanto paga por mês de empréstimos?', line_limit: 'Qual é o limite da sua linha de crédito, se tiver?',
    key_person_share: 'Se a pessoa mais importante do negócio saísse, que parte das vendas perderia?', systems_share: 'Se os computadores ou a internet parassem, que parte das vendas pararia?', premises_share: 'Se não pudesse usar o local, que parte das vendas pararia?',
  },
  fr: {
    sales: 'Combien vendez-vous, et est-ce par semaine, par mois ou par an ?', cash: "De combien d'argent l'entreprise dispose-t-elle aujourd'hui ?", payroll: 'Combien payez-vous en salaires chaque mois ?', rent: 'Combien payez-vous de loyer chaque mois ?',
    other_fixed: 'Combien coûtent vos autres charges fixes par mois, comme les assurances, les énergies et les services ?', owner: 'Combien prenez-vous pour vous chaque mois ?', inputs: 'Quelle part de vos ventes part en marchandises et en matières ?',
    customers_pay_days: 'Combien de jours vos clients mettent-ils à payer ?', suppliers_paid_days: 'Combien de jours mettez-vous à payer vos fournisseurs ?', biggest_customer: 'Quelle part de vos ventes vient de votre plus gros client ?',
    main_supplier_stops: "Si votre fournisseur principal s'arrêtait, quelle part de vos ventes s'arrêterait ?", loan_payment: 'Combien remboursez-vous chaque mois pour vos emprunts ?', line_limit: 'Quelle est la limite de votre découvert ou ligne de crédit, si vous en avez ?',
    key_person_share: "Si la personne la plus importante partait, quelle part de vos ventes perdriez-vous ?", systems_share: "Si vos ordinateurs ou internet s'arrêtaient, quelle part de vos ventes s'arrêterait ?", premises_share: "Si vous ne pouviez plus utiliser vos locaux, quelle part de vos ventes s'arrêterait ?",
  },
  de: {
    sales: 'Wie viel verkaufen Sie, und gilt das pro Woche, pro Monat oder pro Jahr?', cash: 'Wie viel Geld hat der Betrieb heute verfügbar?', payroll: 'Wie viel zahlen Sie im Monat an Löhnen?', rent: 'Wie viel Miete zahlen Sie im Monat?',
    other_fixed: 'Wie hoch sind Ihre übrigen festen Kosten im Monat, etwa Versicherungen, Energie und Dienste?', owner: 'Wie viel entnehmen Sie selbst im Monat?', inputs: 'Welcher Teil Ihres Umsatzes geht in Waren und Material?',
    customers_pay_days: 'Wie viele Tage brauchen Ihre Kunden meist, um zu zahlen?', suppliers_paid_days: 'Nach wie vielen Tagen zahlen Sie meist Ihre Lieferanten?', biggest_customer: 'Welcher Teil Ihres Umsatzes kommt von Ihrem größten Kunden?',
    main_supplier_stops: 'Wenn Ihr wichtigster Lieferant ausfiele, welcher Teil Ihres Umsatzes würde stillstehen?', loan_payment: 'Wie viel zahlen Sie im Monat für Kredite?', line_limit: 'Wie hoch ist Ihr Kreditrahmen, falls Sie einen haben?',
    key_person_share: 'Wenn die wichtigste Person im Betrieb ginge, welchen Teil Ihres Umsatzes würden Sie verlieren?', systems_share: 'Wenn Computer oder Internet ausfielen, welcher Teil Ihres Umsatzes würde stillstehen?', premises_share: 'Wenn Sie Ihre Räume nicht nutzen könnten, welcher Teil Ihres Umsatzes würde stillstehen?',
  },
  hi: {
    sales: 'आपकी बिक्री कितनी है, और वह हर हफ्ते, हर महीने या हर साल की है?', cash: 'आज कारोबार के पास कितना पैसा उपलब्ध है?', payroll: 'आप हर महीने वेतन में कितना देते हैं?', rent: 'आप हर महीने कितना किराया देते हैं?',
    other_fixed: 'बीमा, बिजली और सेवाओं जैसे बाकी तय खर्च हर महीने कितने हैं?', owner: 'आप हर महीने अपने लिए कितना निकालते हैं?', inputs: 'बिक्री का कितना हिस्सा माल और सामग्री में जाता है?',
    customers_pay_days: 'ग्राहक आम तौर पर कितने दिन में पैसे देते हैं?', suppliers_paid_days: 'आप सप्लायर को आम तौर पर कितने दिन में पैसे देते हैं?', biggest_customer: 'सबसे बड़े ग्राहक से बिक्री का कितना हिस्सा आता है?',
    main_supplier_stops: 'अगर मुख्य सप्लायर बंद हो जाए तो बिक्री का कितना हिस्सा रुक जाएगा?', loan_payment: 'आप हर महीने कर्ज की कितनी किस्त देते हैं?', line_limit: 'अगर आपके पास क्रेडिट लाइन है तो उसकी सीमा कितनी है?',
    key_person_share: 'अगर सबसे जरूरी व्यक्ति चला जाए तो बिक्री का कितना हिस्सा जाएगा?', systems_share: 'अगर कंप्यूटर या इंटरनेट बंद हो जाए तो बिक्री का कितना हिस्सा रुक जाएगा?', premises_share: 'अगर आप अपनी जगह इस्तेमाल न कर सकें तो बिक्री का कितना हिस्सा रुक जाएगा?',
  },
};
