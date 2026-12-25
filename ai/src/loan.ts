// What a longer loan costs. The engine says what the payment has to go down to (the gap of the month) and plays the year with it; this says for how many months, and how much more in all.
// It needs an interest rate. When the balance is less than the payments that are left, the interest is inside the owner's own figures and the rate comes out of them. When the balance is
// just «payment x months», which is what the page writes if nobody gave it, there is no interest in those figures: it is said, and a rate of our own is used, with its name of guess.

import type { Company } from './engine-port.ts';
import type { WriteLang } from './types.ts';
import { money } from './words.ts';

/** Our guess for a small company, a year. */
export const GUESSED_RATE = 0.06;
/** More months than these are not a loan that a bank would give. */
const MOST_MONTHS = 240;

/** What a payment every month for some months is worth today, at a rate by month. */
const worth = (payment: number, months: number, r: number): number => (r < 1e-9 ? payment * months : (payment * (1 - (1 + r) ** -months)) / r);

/** The yearly rate that is inside a payment, some months and a balance. null: there is no interest in them. */
export function rateInside(payment: number, months: number, balance: number): number | null {
  if (!(payment > 0) || !(months > 1) || !(balance > 0) || balance >= 0.995 * payment * months) return null;
  let low = 0, high = 0.2;                                                     // by month
  if (worth(payment, months, high) > balance) return null;                     // more than any loan charges: the figures do not belong together
  for (let i = 0; i < 80; i++) { const mid = (low + high) / 2; if (worth(payment, months, mid) > balance) low = mid; else high = mid; }
  return high * 12;
}
export interface Longer { from: number; to: number; months: number; more: number; rate: number; guessed: boolean }
/** One loan, with a smaller payment, to its end. null: that payment does not even cover the interest, or it would take more than twenty years. */
export function longer({ payment, months, balance }: { payment: number; months: number; balance: number }, to: number, guess = GUESSED_RATE): Longer | null {
  const inside = rateInside(payment, months, balance), rate = inside ?? guess, r = rate / 12, owed = inside === null ? worth(payment, months, r) : balance;
  if (!(to > owed * r * 1.0001) || !(to < payment)) return null;
  const exact = r < 1e-9 ? owed / to : -Math.log(1 - (owed * r) / to) / Math.log(1 + r);
  if (!Number.isFinite(exact) || exact > MOST_MONTHS) return null;
  // the last payment is only what is left: nobody pays a whole one for it
  return { from: payment, to, months: Math.ceil(exact - 1e-9), more: Math.max(0, to * exact - payment * months), rate, guessed: inside === null };
}

/** The loans of a company with `gap` less to pay every month among all of them, each one in its part. */
export function longerLoans(company: Pick<Company, 'loans'>, gap: number, guess = GUESSED_RATE): Longer | null {
  const loans = company.loans.filter((l) => l.payment_month > 0 && l.months_left > 1), from = loans.reduce((s, l) => s + l.payment_month, 0), to = from - gap;
  if (loans.length === 0 || !(gap > 0) || !(to > 0)) return null;
  const each = loans.map((l) => longer({ payment: l.payment_month, months: l.months_left, balance: l.balance }, (l.payment_month * to) / from, guess));
  if (each.some((x) => x === null)) return null;
  const all = each as Longer[], owed = loans.map((l, i) => (all[i].guessed ? worth(l.payment_month, l.months_left, all[i].rate / 12) : l.balance)), total = owed.reduce((s, x) => s + x, 0);
  return { from, to, months: Math.max(...all.map((x) => x.months)), more: all.reduce((s, x) => s + x.more, 0), rate: all.reduce((s, x, i) => s + (x.rate * owed[i]) / total, 0), guessed: all.some((x) => x.guessed) };
}

/** What the interest alone is today, a month, of all the loans. */
export function interestOnly(company: Pick<Company, 'loans'>, guess = GUESSED_RATE): { month: number; rate: number; guessed: boolean } {
  const all = company.loans.filter((l) => l.payment_month > 0 && l.months_left > 1).map((l) => { const inside = rateInside(l.payment_month, l.months_left, l.balance), rate = inside ?? guess; return { owed: inside === null ? worth(l.payment_month, l.months_left, rate / 12) : l.balance, rate, guessed: inside === null }; }), total = all.reduce((s, x) => s + x.owed, 0);
  return { month: all.reduce((s, x) => s + (x.owed * x.rate) / 12, 0), rate: total > 0 ? all.reduce((s, x) => s + x.rate * x.owed, 0) / total : guess, guessed: all.some((x) => x.guessed) };
}

/** What the page, the report and a letter say of it, instead of the sentence of the engine. */
export function longerLoanText(company: Company, gap: number, lang: WriteLang = 'en'): string {
  const x = longerLoans(company, gap), en = lang === 'en', cash = (n: number) => money(n, company.currency, lang), many = company.loans.filter((l) => l.payment_month > 0 && l.months_left > 1).length > 1;
  const say = (r: number) => (Math.round(r * 1000) / 10).toLocaleString(en ? 'en-US' : 'es-ES'), least = interestOnly(company), from = company.loans.filter((l) => l.payment_month > 0 && l.months_left > 1).reduce((s, l) => s + l.payment_month, 0);
  if (!x && from - gap <= least.month * 1.0001) return en ? `A longer loan is not enough. Even paying only the interest for a time, about ${cash(least.month)} a month at ${say(least.rate)}% a year${least.guessed ? ', our guess,' : ''} instead of ${cash(from)}, does not close the ${cash(gap)} that is missing each month.`
    : `Un préstamo más largo no alcanza. Ni pagando solo los intereses por un tiempo, unos ${cash(least.month)} al mes al ${say(least.rate)} % anual${least.guessed ? ', que es una suposición nuestra,' : ''} en vez de ${cash(from)}, se cubren los ${cash(gap)} que faltan cada mes.`;
  if (!x) return en ? `A longer loan does not bring the payment down by the ${cash(gap)} that is missing each month: with the interest, it would not end in twenty years.` : `Un préstamo más largo no baja la cuota en los ${cash(gap)} que faltan cada mes: con los intereses, no terminaría en veinte años.`;
  const rate = say(x.rate);
  const goes = en ? `The payment${many ? 's go' : ' goes'} from ${cash(x.from)} to ${cash(x.to)} a month${many ? ' in all' : ''}, for ${many ? 'up to ' : ''}about ${x.months} months.` : `${many ? 'Las cuotas pasan' : 'La cuota pasa'} de ${cash(x.from)} a ${cash(x.to)} al mes${many ? ' en total' : ''}, durante ${many ? 'hasta ' : ''}unos ${x.months} meses.`;
  return x.guessed ? `${goes} ${en ? `What it costs depends on your rate: at ${rate}% a year, our guess, about ${cash(x.more)} more until the end of the loan${many ? 's' : ''}.` : `Lo que cuesta depende de su interés: al ${rate} % anual, que es una suposición nuestra, unos ${cash(x.more)} más hasta el final ${many ? 'de los préstamos' : 'del préstamo'}.`}`
    : `${goes} ${en ? `At the ${rate}% a year that your own figures say, it costs about ${cash(x.more)} more until the end of the loan${many ? 's' : ''}.` : `Al ${rate} % anual que dicen sus propias cifras, cuesta unos ${cash(x.more)} más hasta el final ${many ? 'de los préstamos' : 'del préstamo'}.`}`;
}
