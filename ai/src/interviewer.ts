// The question that is worth asking. The engine chooses it: it tries the low and the high value of every field that nobody gave, and asks the one that
// moves the result most. Code words it. No model takes part, neither in the question nor in the answer.

import { ALL_KEYS, buildCompany, type Answer, type AnyKey as FieldKey, type AnyUnit as FieldUnit, type BuildOptions, type Built } from './build-company.ts';
import type { EnginePort } from './engine-port.ts';
import { currencyAt } from './currency.ts';
import { decimalStyle, detectLang, fold, numbersIn, periodNear, periodsIn, type Reading } from './quotes.ts';
import type { Draft, Lang, WriteLang } from './types.ts';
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
}

export interface AskState { asked: FieldKey[]; lang?: WriteLang }

/** The next question, or null when nothing left moves the result by two points or six were asked. */
export async function nextField(draft: Draft, options: BuildOptions, engine: EnginePort, state: AskState): Promise<Effect | null> {
  if (state.asked.length >= MAX_QUESTIONS) return null;
  const next = (await effects(draft, options, engine)).find((e) => !state.asked.includes(e.key));
  return next && next.points >= MIN_EFFECT - 1e-12 ? next : null;
}

export async function nextQuestion(draft: Draft, options: BuildOptions, engine: EnginePort, state: AskState): Promise<Question | null> {
  const e = await nextField(draft, options, engine, state), lang = state.lang ?? 'en';
  return e && { key: e.key, unit: e.unit, points: e.points, text: QUESTIONS[lang][e.key], why: WHY[lang].replace('{{P}}', String(Math.round(e.points * 100))) };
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

// ---- the questions, in the two languages in which the page writes ------------------------------------------------------------------

const WHY: Record<WriteLang, string> = { en: 'This answer can move your result by {{P}} points.', es: 'Esta respuesta puede mover su resultado {{P}} puntos.' };
export const QUESTIONS: Record<WriteLang, Record<FieldKey, string>> = {
  en: {
    sales: 'How much do you sell, and is that per week, per month or per year?', cash: 'How much money does the business have available today?', payroll: 'How much do wages cost you each month, with social security and taxes?', rent: 'How much rent do you pay each month?',
    other_fixed: 'How much are your other fixed costs each month, such as insurance, utilities and services?', owner: 'How much do you take for yourself each month?', inputs: 'What part of your sales goes into goods and materials?',
    customers_pay_days: 'How many days do your customers usually take to pay?', suppliers_paid_days: 'How many days do you usually take to pay your suppliers?', biggest_customer: 'What part of your sales comes from your largest customer?',
    main_supplier_stops: 'If your main supplier could not deliver, what part of your sales would stop?', loan_payment: 'How much do you pay each month for loans?', line_limit: 'What is the limit of your credit line or overdraft, if you have one?',
    key_person_share: 'If the most important person in the business left, what part of your sales would you lose?', systems_share: 'If your computers or internet stopped, what part of your sales would stop?', premises_share: 'If you could not use your premises, what part of your sales would stop?',
    tax_year: 'How much tax on profits did the company pay last year?', taxes_owed: 'How much sales tax and wage tax have you collected and still owe today?', stock_days: 'How many days do your goods or materials usually wait before you sell them?', payroll_with_customer: 'If your largest customer left, what part of your wages would stop with it?', line_drawn: 'How much of your credit line are you using today?', equipment_year: 'How much do you spend in a normal year on machines, vehicles and works?',
  },
  es: {
    sales: '¿Cuánto vende, y es por semana, por mes o por año?', cash: '¿Cuánto dinero tiene disponible hoy el negocio?', payroll: '¿Cuánto le cuestan los sueldos cada mes, con seguridad social e impuestos?', rent: '¿Cuánto paga de alquiler cada mes?',
    other_fixed: '¿Cuánto suman sus otros gastos fijos del mes, como seguros, servicios y contratos?', owner: '¿Cuánto retira para usted cada mes?', inputs: '¿Qué parte de sus ventas se va en mercancía y materiales?',
    customers_pay_days: '¿Cuántos días suelen tardar sus clientes en pagarle?', suppliers_paid_days: '¿Cuántos días suele tardar en pagar a sus proveedores?', biggest_customer: '¿Qué parte de sus ventas viene de su cliente más grande?',
    main_supplier_stops: 'Si su proveedor principal no pudiera entregar, ¿qué parte de sus ventas se detendría?', loan_payment: '¿Cuánto paga cada mes por préstamos?', line_limit: '¿Cuál es el límite de su línea de crédito o sobregiro, si tiene?',
    key_person_share: 'Si se fuera la persona más importante del negocio, ¿qué parte de sus ventas perdería?', systems_share: 'Si dejaran de funcionar las computadoras o internet, ¿qué parte de sus ventas se detendría?', premises_share: 'Si no pudiera usar el local, ¿qué parte de sus ventas se detendría?',
    tax_year: '¿Cuánto impuesto sobre las ganancias pagó la empresa el año pasado?', taxes_owed: '¿Cuánto impuesto de ventas y de nómina ya cobró y todavía debe hoy?', stock_days: '¿Cuántos días esperan sus mercancías o materiales antes de venderse?', payroll_with_customer: 'Si se fuera su cliente más grande, ¿qué parte de los sueldos se iría con él?', line_drawn: '¿Cuánto de su línea de crédito está usando hoy?', equipment_year: '¿Cuánto gasta en un año normal en máquinas, vehículos y obras?',
  },
};
