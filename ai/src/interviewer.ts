// Job 2: ask only what changes the answer. Code picks the field by its effect on survival; the model may
// only word the question, and a question with a figure in it is replaced by the one written by hand.

import { ALL_KEYS, buildCompany, type Answer, type AnyKey as FieldKey, type AnyUnit as FieldUnit, type BuildOptions, type Built } from './build-company.ts';
import type { EnginePort } from './engine-port.ts';
import { forbiddenClaims } from './claims.ts';
import { numberRule } from './number-rule.ts';
import { PROMPTS } from './prompts.ts';
import { currencyAt } from './currency.ts';
import { decimalStyle, detectLang, fold, numbersIn, periodNear, periodsIn, type Reading } from './quotes.ts';
import type { Draft, Lang, Message, Provider } from './types.ts';
import { DAYS, MONTH } from './units.ts';
import { flawOf } from './whole.ts';

export const MAX_QUESTIONS = 6;
export const MIN_EFFECT = 0.02;              // two points of survival
const PATHS = 400, SEED = 1;

export interface Effect { key: FieldKey; unit: FieldUnit; points: number; at: { value: number; survival: number }[] }

/** How far the survival moves between the low and the high value of every field nobody has filled. Same luck in every run. */
export async function effects(draft: Draft, options: BuildOptions, engine: EnginePort): Promise<Effect[]> {
  const run = (key?: FieldKey, value?: number) => {
    const b = buildCompany(draft, key ? { ...options, assume: { ...options.assume, [key]: value } } : options);
    return engine.survival(b.company, b.context, { paths: PATHS, seed: SEED });
  };
  const base = buildCompany(draft, options);
  const now = await engine.survival(base.company, base.context, { paths: PATHS, seed: SEED });
  const out: Effect[] = [];
  for (const f of base.open) {
    const at = [{ value: f.low, survival: await run(f.key, f.low) }, { value: f.typical, survival: now }, { value: f.high, survival: await run(f.key, f.high) }];
    const s = at.map((x) => x.survival);
    out.push({ key: f.key, unit: f.unit, points: Math.max(...s) - Math.min(...s), at });
  }
  // biggest effect first; the order of ALL_KEYS settles a draw, so that the same company gets the same questions
  return out.sort((a, b) => b.points - a.points || ALL_KEYS.indexOf(a.key) - ALL_KEYS.indexOf(b.key));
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

export type AnswerProblem = 'no-number' | 'two-numbers' | 'out-of-range' | 'negative' | 'unclear' | 'other-currency';
/** `say`: what the page can put beside the box, in English. */
export type AnswerResult = { ok: true; answer: Answer; assumedPeriod: boolean } | { ok: false; reason: AnswerProblem; say: string };
const SAY: Record<AnswerProblem, string> = {
  'no-number': 'A number is needed. «None» also works.', 'two-numbers': 'There are two numbers there. Leave one.', 'out-of-range': 'That number is out of range.', negative: 'That number is under zero. Write how much it is, without a sign, or «none».',
  unclear: 'We are not sure how much that is. Write it whole, in plain digits, such as 1500000 or 40 %.', 'other-currency': 'That is in another currency. Write it in the currency of the company.',
};
const no = (reason: AnswerProblem): AnswerResult => ({ ok: false, reason, say: SAY[reason] });

const NOTHING = /^(?:no+|none|nobody|nothing|zero|nil|not (?:any|one|at all)|no one|nada|ningun[oa]?|nadie|cero|nao|nenhum[a]?|ninguem|non|aucune?|rien|personne|nein|keine?[nrs]?|niemand|nichts|nahi|nahin|koi nahi|koi nahin|kuch nahi|kuch nahin|\u0928\u0939\u0940\u0902|\u0915\u094b\u0908 \u0928\u0939\u0940\u0902|\u0915\u0941\u091b \u0928\u0939\u0940\u0902)(?![\p{L}\p{M}])/u;
/** «No idea» and «no sé» are not «none». */
const UNSURE = /(?<![\p{L}\p{M}])(?:idea|clue|sure|certain|know|remember|no (?:lo |la )?se|sabe\w*|seguro|segura|recuerdo|acuerdo|sei|certeza|lembro|ideia|sais|sait|pas sur|souviens|idee|weiss|ahnung|sicher|pata|maloom|malum|yaad|\u092a\u0924\u093e|\u092e\u093e\u0932\u0942\u092e|\u092f\u093e\u0926)(?![\p{L}\p{M}])/u;
/** «30-45 days», «20 or 30 %»: two figures, even if only one has the unit beside it. */
const OR = /^ ?(?:-|\/|to|or|and|a|o|u|y|hasta|ate|ou|e|bis|oder|und|a|et|se|ya|aur|\u0938\u0947|\u092f\u093e) ?$/u;

const POWERS: Record<string, string> = { '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9' };
/** «1e6», «1,5 x 10^6» and «10⁶» written out, and the wide letters of some keyboards as ours. What cannot be written out stays, and is then refused as not clear. */
function writtenOut(text: string): string {
  const s = text.replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, ' ');
  const out = (whole: string, base: string, power: string) => {
    const p = Number([...power].map((c) => POWERS[c] ?? c).join('')), v = Number(`${base.replace(',', '.')}e${p}`);
    return Number.isInteger(p) && p >= 0 && p <= 15 && Number.isFinite(v) ? String(Number(v.toPrecision(12))) : whole;
  };
  return s.replace(/(?<![\p{L}\p{N}.,])(\d+(?:[.,]\d+)?) ?[eE]\+?(\d{1,2})(?![\p{L}\p{N}.,]\d|\d)/gu, out)
    .replace(/(?<![\p{L}\p{N}.,])(\d+(?:[.,]\d+)?) ?[x\u00d7*\u00b7] ?10 ?(?:\^|\*\*) ?(\d{1,2})(?!\d)/giu, out)
    .replace(/(?<![\p{L}\p{N}.,])(\d+(?:[.,]\d+)?) ?[x\u00d7*\u00b7] ?10([\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+)/giu, out)
    .replace(/(?<![\p{L}\p{N}.,])10(?:\^|\*\*)(\d{1,2})(?!\d)/gu, (w, p) => out(w, '1', p)).replace(/(?<![\p{L}\p{N}.,])10([\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+)/gu, (w, p) => out(w, '1', p));
}

/** Reads the figure of an answer in the unit of the field: the whole of what was written, or a reason to ask again. No model takes part.
 *  `lang`: the language the person writes in, when it is known. `currency`: the one of the company; an answer in another one is not taken. */
export function readAnswer(text: string, unit: FieldUnit, salesPerDay = NaN, lang?: Lang, currency?: string): AnswerResult {
  const plain = writtenOut(text), likely = lang ?? detectLang(plain);
  // «1.250k» is 1,250 for some and 1,250,000 for others
  const two = /(?<![\d.,])\d{1,3}[.,]\d{3} ?(?:k|mil|mille|tsd|tausend|thousand|haza+r)(?![\p{L}])/iu.test(plain);
  if (two && !lang) return no('unclear');
  // An answer is short: when the likely language does not read it whole, the other five are tried.
  let first: AnswerResult | null = null;
  for (const l of new Set([likely, 'en', 'es', 'pt', 'fr', 'de', 'hi'] as Lang[])) {
    const r = readIn(plain, text, unit, salesPerDay, l, currency);
    if (r.ok) return r;
    if (!first || (first.ok === false && first.reason === 'no-number')) first = r;
    if (r.reason === 'negative' || r.reason === 'other-currency') return r;
    if (two || (lang === 'en' && /\d ?mil(?![\p{L}])/iu.test(plain))) break;                 // for some «5 mil» is five million
  }
  return first!;
}
function readIn(text: string, quote: string, unit: FieldUnit, salesPerDay: number, l: Lang, currency?: string): AnswerResult {
  const all = numbersIn(text, l === 'en' ? ['en'] : [l, 'en'], decimalStyle(text, l));
  const good = (v: number, assumedPeriod = false): AnswerResult => (Number.isFinite(v) && v >= 0 && v < 1e15 ? { ok: true, answer: { v, quote: quote.trim() }, assumedPeriod } : no('out-of-range'));
  const real = all.filter((r) => !r.weak && !r.people), plain = fold(text).s.trim();
  if (real.length === 0 && NOTHING.test(plain)) return UNSURE.test(plain) ? no('no-number') : good(0);
  const list = real.length > 0 ? real : all.filter((r) => !r.people);
  const one = (xs: Reading[]): Reading | AnswerResult => {
    if (xs.length === 0) return no('no-number');
    if (xs.length > 1) return no('two-numbers');
    const [r] = xs, kind = r.percent || unit === 'share' ? 'share' : r.span || unit === 'days' ? 'span' : 'money', near = all.some((x) => x !== r && !x.weak && (OR.test(fold(text.slice(x.end, r.start)).s) || OR.test(fold(text.slice(r.end, x.start)).s)) && (x.end <= r.start || r.end <= x.start));
    const flaw = flawOf(text, r.start, r.end, { kind, lang: l, alone: text.slice(0, r.start).replace(/[^\p{L}\p{N}]/gu, '') === '', below: true });
    if (flaw) return no(flaw === 'negative' ? 'negative' : 'unclear');
    if (near) return no('two-numbers');
    const said = currency && kind === 'money' ? currencyAt(text, r.start, r.end) : null;
    return said && !said.includes(currency!) ? no('other-currency') : r;
  };
  if (unit === 'days') {
    const spans = list.filter((r) => r.span);
    const r = one(spans.length > 0 ? spans : list.filter((x) => !x.percent));
    if ('ok' in r) return r;
    const days = Math.round(r.span ? (r.span.unit === 'months' ? r.span.v * MONTH : r.span.v) : r.v);
    return days <= 3650 ? good(days) : no('out-of-range');
  }
  if (unit === 'share') {
    const shares = list.filter((r) => r.percent);
    const r = one(shares.length > 0 ? shares : list.filter((x) => !x.span));
    if ('ok' in r) return r;
    if (!r.percent && r.v > 0 && r.v < 1) return no('unclear');                              // «0.4» is 40 % for some and less than one for others
    return r.v <= 100 ? good(r.v / 100) : no('out-of-range');
  }
  const amounts = list.filter((r) => !r.span && !r.percent);
  if (amounts.length === 0 && (unit === 'money_month' || unit === 'money_year')) {
    const r = one(list.filter((x) => x.percent));             // «a tenth of what I sell»
    if ('ok' in r) return r;
    return good((r.v / 100) * salesPerDay * (unit === 'money_year' ? DAYS.year : MONTH));
  }
  const r = one(amounts);
  if ('ok' in r) return r;
  if (unit === 'money') return good(r.v);
  if (unit === 'money_year') { const p = periodNear(text, r, periodsIn(text, all)); return good(p ? (r.v / DAYS[p]) * DAYS.year : r.v, p === null); }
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
  sales: 'total sales of the business and per what period', cash: 'money available today', payroll: 'wages and salaries per month, with social security and wage taxes included', rent: 'rent per month', other_fixed: 'other fixed costs per month (insurance, utilities, services)',
  owner: 'what the owner takes for themselves per month', inputs: 'what goods and materials cost as a share of sales', customers_pay_days: 'how long customers usually take to pay', suppliers_paid_days: 'how long the business takes to pay its suppliers',
  biggest_customer: 'share of sales that goes to the largest customer', main_supplier_stops: 'share of sales that would stop if the main supplier could not deliver', loan_payment: 'loan payments per month', line_limit: 'limit of the credit line or overdraft',
  key_person_share: 'share of sales that would be lost without the most important person', systems_share: 'share of sales that stops when computers or internet stop', premises_share: 'share of sales that stops if the premises cannot be used',
  tax_year: 'tax on profits that the company paid last year', taxes_owed: 'sales tax and wage tax already collected and still owed today', stock_days: 'how many days goods and materials wait before they are sold', payroll_with_customer: 'share of the wages that would stop if the largest customer left',
  line_drawn: 'how much of the credit line is in use today', equipment_year: 'what the company spends in a normal year on machines, vehicles and works',
};
export const QUESTIONS: Record<Lang, Record<FieldKey, string>> = {
  en: {
    sales: 'How much do you sell, and is that per week, per month or per year?', cash: 'How much money does the business have available today?', payroll: 'How much do wages cost you each month, with social security and taxes?', rent: 'How much rent do you pay each month?',
    other_fixed: 'How much are your other fixed costs each month, such as insurance, utilities and services?', owner: 'How much do you take for yourself each month?', inputs: 'What part of your sales goes into goods and materials?',
    customers_pay_days: 'How many days do your customers usually take to pay?', suppliers_paid_days: 'How many days do you usually take to pay your suppliers?', biggest_customer: 'What part of your sales comes from your largest customer?',
    main_supplier_stops: 'If your main supplier could not deliver, what part of your sales would stop?', loan_payment: 'How much do you pay each month for loans?', line_limit: 'What is the limit of your credit line or overdraft, if you have one?',
    key_person_share: 'If the most important person in the business left, what part of your sales would you lose?', systems_share: 'If your computers or internet stopped, what part of your sales would stop?', premises_share: 'If you could not use your premises, what part of your sales would stop?',
    tax_year: 'How much tax on profits did the company pay last year?', taxes_owed: 'How much sales tax and wage tax have you collected and still owe today?', stock_days: 'How many days do your goods or materials usually wait before you sell them?', payroll_with_customer: 'If your largest customer left, what part of your wages would stop with it?', line_drawn: 'How much of your credit line are you using today?', equipment_year: 'How much do you spend in a normal year on machines, vehicles and works?',
  },
  es: {
    sales: '¿Cuánto vendes, y es por semana, por mes o por año?', cash: '¿Cuánto dinero tiene disponible hoy el negocio?', payroll: '¿Cuánto te cuestan los sueldos cada mes, con seguridad social e impuestos?', rent: '¿Cuánto pagas de arriendo cada mes?',
    other_fixed: '¿Cuánto suman tus otros gastos fijos del mes, como seguros, servicios y contratos?', owner: '¿Cuánto retiras para ti cada mes?', inputs: '¿Qué parte de tus ventas se va en mercancía y materiales?',
    customers_pay_days: '¿Cuántos días suelen tardar tus clientes en pagarte?', suppliers_paid_days: '¿Cuántos días sueles tardar en pagar a tus proveedores?', biggest_customer: '¿Qué parte de tus ventas viene de tu cliente más grande?',
    main_supplier_stops: 'Si tu proveedor principal no pudiera entregar, ¿qué parte de tus ventas se detendría?', loan_payment: '¿Cuánto pagas cada mes por préstamos?', line_limit: '¿Cuál es el límite de tu línea de crédito o sobregiro, si tienes?',
    key_person_share: 'Si se fuera la persona más importante del negocio, ¿qué parte de tus ventas perderías?', systems_share: 'Si se cayeran los computadores o internet, ¿qué parte de tus ventas se detendría?', premises_share: 'Si no pudieras usar el local, ¿qué parte de tus ventas se detendría?',
    tax_year: '¿Cuánto impuesto a las ganancias pagó la empresa el año pasado?', taxes_owed: '¿Cuánto impuesto de ventas y de nómina ya cobraste y todavía debes hoy?', stock_days: '¿Cuántos días esperan tus mercancías o materiales antes de venderse?', payroll_with_customer: 'Si se fuera tu cliente más grande, ¿qué parte de los sueldos se iría con él?', line_drawn: '¿Cuánto de tu línea de crédito estás usando hoy?', equipment_year: '¿Cuánto gastas en un año normal en máquinas, vehículos y obras?',
  },
  pt: {
    sales: 'Quanto vende, e é por semana, por mês ou por ano?', cash: 'Quanto dinheiro o negócio tem disponível hoje?', payroll: 'Quanto custam os salários por mês, com segurança social e impostos?', rent: 'Quanto paga de aluguel por mês?',
    other_fixed: 'Quanto somam os outros custos fixos do mês, como seguros, luz e serviços?', owner: 'Quanto retira para si por mês?', inputs: 'Que parte das vendas vai para mercadorias e materiais?',
    customers_pay_days: 'Quantos dias os clientes costumam demorar a pagar?', suppliers_paid_days: 'Quantos dias costuma demorar a pagar aos fornecedores?', biggest_customer: 'Que parte das vendas vem do seu maior cliente?',
    main_supplier_stops: 'Se o seu principal fornecedor não pudesse entregar, que parte das vendas pararia?', loan_payment: 'Quanto paga por mês de empréstimos?', line_limit: 'Qual é o limite da sua linha de crédito, se tiver?',
    key_person_share: 'Se a pessoa mais importante do negócio saísse, que parte das vendas perderia?', systems_share: 'Se os computadores ou a internet parassem, que parte das vendas pararia?', premises_share: 'Se não pudesse usar o local, que parte das vendas pararia?',
    tax_year: 'Quanto imposto sobre o lucro a empresa pagou no ano passado?', taxes_owed: 'Quanto imposto de vendas e de salários já cobrou e ainda deve hoje?', stock_days: 'Quantos dias as mercadorias ou os materiais esperam antes de serem vendidos?', payroll_with_customer: 'Se o seu maior cliente saísse, que parte dos salários acabaria com ele?', line_drawn: 'Quanto da sua linha de crédito está a usar hoje?', equipment_year: 'Quanto gasta num ano normal em máquinas, veículos e obras?',
  },
  fr: {
    sales: 'Combien vendez-vous, et est-ce par semaine, par mois ou par an ?', cash: "De combien d'argent l'entreprise dispose-t-elle aujourd'hui ?", payroll: 'Combien vous coûtent les salaires chaque mois, charges sociales et impôts compris ?', rent: 'Combien payez-vous de loyer chaque mois ?',
    other_fixed: 'Combien coûtent vos autres charges fixes par mois, comme les assurances, les énergies et les services ?', owner: 'Combien prenez-vous pour vous chaque mois ?', inputs: 'Quelle part de vos ventes part en marchandises et en matières ?',
    customers_pay_days: 'Combien de jours vos clients mettent-ils à payer ?', suppliers_paid_days: 'Combien de jours mettez-vous à payer vos fournisseurs ?', biggest_customer: 'Quelle part de vos ventes vient de votre plus gros client ?',
    main_supplier_stops: "Si votre fournisseur principal s'arrêtait, quelle part de vos ventes s'arrêterait ?", loan_payment: 'Combien remboursez-vous chaque mois pour vos emprunts ?', line_limit: 'Quelle est la limite de votre découvert ou ligne de crédit, si vous en avez ?',
    key_person_share: "Si la personne la plus importante partait, quelle part de vos ventes perdriez-vous ?", systems_share: "Si vos ordinateurs ou internet s'arrêtaient, quelle part de vos ventes s'arrêterait ?", premises_share: "Si vous ne pouviez plus utiliser vos locaux, quelle part de vos ventes s'arrêterait ?",
    tax_year: 'Combien d\'impôt sur les bénéfices l\'entreprise a-t-elle payé l\'année dernière ?', taxes_owed: 'Combien de TVA et de charges avez-vous encaissées ou retenues et devez-vous encore aujourd\'hui ?', stock_days: 'Combien de jours vos marchandises ou matières attendent-elles avant d\'être vendues ?', payroll_with_customer: 'Si votre plus gros client partait, quelle part des salaires s\'arrêterait avec lui ?', line_drawn: 'Quelle somme utilisez-vous aujourd\'hui sur votre ligne de crédit ?', equipment_year: 'Combien dépensez-vous dans une année normale en machines, véhicules et travaux ?',
  },
  de: {
    sales: 'Wie viel verkaufen Sie, und gilt das pro Woche, pro Monat oder pro Jahr?', cash: 'Wie viel Geld hat der Betrieb heute verfügbar?', payroll: 'Was kosten Sie die Löhne im Monat, mit Sozialabgaben und Steuern?', rent: 'Wie viel Miete zahlen Sie im Monat?',
    other_fixed: 'Wie hoch sind Ihre übrigen festen Kosten im Monat, etwa Versicherungen, Energie und Dienste?', owner: 'Wie viel entnehmen Sie selbst im Monat?', inputs: 'Welcher Teil Ihres Umsatzes geht in Waren und Material?',
    customers_pay_days: 'Wie viele Tage brauchen Ihre Kunden meist, um zu zahlen?', suppliers_paid_days: 'Nach wie vielen Tagen zahlen Sie meist Ihre Lieferanten?', biggest_customer: 'Welcher Teil Ihres Umsatzes kommt von Ihrem größten Kunden?',
    main_supplier_stops: 'Wenn Ihr wichtigster Lieferant ausfiele, welcher Teil Ihres Umsatzes würde stillstehen?', loan_payment: 'Wie viel zahlen Sie im Monat für Kredite?', line_limit: 'Wie hoch ist Ihr Kreditrahmen, falls Sie einen haben?',
    key_person_share: 'Wenn die wichtigste Person im Betrieb ginge, welchen Teil Ihres Umsatzes würden Sie verlieren?', systems_share: 'Wenn Computer oder Internet ausfielen, welcher Teil Ihres Umsatzes würde stillstehen?', premises_share: 'Wenn Sie Ihre Räume nicht nutzen könnten, welcher Teil Ihres Umsatzes würde stillstehen?',
    tax_year: 'Wie viel Steuer auf den Gewinn hat der Betrieb im letzten Jahr gezahlt?', taxes_owed: 'Wie viel Umsatzsteuer und Lohnsteuer haben Sie eingenommen und schulden Sie heute noch?', stock_days: 'Wie viele Tage liegen Waren oder Material, bevor Sie sie verkaufen?', payroll_with_customer: 'Wenn Ihr größter Kunde ginge, welcher Teil der Löhne würde mit ihm wegfallen?', line_drawn: 'Wie viel von Ihrem Kreditrahmen nutzen Sie heute?', equipment_year: 'Wie viel geben Sie in einem normalen Jahr für Maschinen, Fahrzeuge und Umbauten aus?',
  },
  hi: {
    sales: 'आपकी बिक्री कितनी है, और वह हर हफ्ते, हर महीने या हर साल की है?', cash: 'आज कारोबार के पास कितना पैसा उपलब्ध है?', payroll: 'वेतन पर हर महीने कुल कितना खर्च आता है, भविष्य निधि और टैक्स मिलाकर?', rent: 'आप हर महीने कितना किराया देते हैं?',
    other_fixed: 'बीमा, बिजली और सेवाओं जैसे बाकी तय खर्च हर महीने कितने हैं?', owner: 'आप हर महीने अपने लिए कितना निकालते हैं?', inputs: 'बिक्री का कितना हिस्सा माल और सामग्री में जाता है?',
    customers_pay_days: 'ग्राहक आम तौर पर कितने दिन में पैसे देते हैं?', suppliers_paid_days: 'आप सप्लायर को आम तौर पर कितने दिन में पैसे देते हैं?', biggest_customer: 'सबसे बड़े ग्राहक से बिक्री का कितना हिस्सा आता है?',
    main_supplier_stops: 'अगर मुख्य सप्लायर बंद हो जाए तो बिक्री का कितना हिस्सा रुक जाएगा?', loan_payment: 'आप हर महीने कर्ज की कितनी किस्त देते हैं?', line_limit: 'अगर आपके पास क्रेडिट लाइन है तो उसकी सीमा कितनी है?',
    key_person_share: 'अगर सबसे जरूरी व्यक्ति चला जाए तो बिक्री का कितना हिस्सा जाएगा?', systems_share: 'अगर कंप्यूटर या इंटरनेट बंद हो जाए तो बिक्री का कितना हिस्सा रुक जाएगा?', premises_share: 'अगर आप अपनी जगह इस्तेमाल न कर सकें तो बिक्री का कितना हिस्सा रुक जाएगा?',
    tax_year: 'पिछले साल कंपनी ने मुनाफे पर कितना टैक्स दिया?', taxes_owed: 'ग्राहकों और वेतन से काटा हुआ कितना टैक्स आज भी देना बाकी है?', stock_days: 'माल या सामग्री बिकने से पहले आम तौर पर कितने दिन पड़ी रहती है?', payroll_with_customer: 'अगर सबसे बड़ा ग्राहक चला जाए तो वेतन का कितना हिस्सा उसके साथ रुक जाएगा?', line_drawn: 'आज आप अपनी क्रेडिट लाइन का कितना हिस्सा इस्तेमाल कर रहे हैं?', equipment_year: 'एक सामान्य साल में मशीनों, गाड़ियों और निर्माण पर कितना खर्च होता है?',
  },
};
